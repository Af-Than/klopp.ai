import { Router } from 'express';
import { z } from 'zod';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { MAX_PER_ITEM } from '../lib/pricing.js';
import { getMyCart } from '../services/customerData.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';

const router = Router();

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const addItemSchema = z.object({
  productId: z.string().regex(objectIdRegex, 'Invalid product ID'),
  quantity: z.coerce.number().int().min(1).max(MAX_PER_ITEM).default(1),
});

const updateItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(MAX_PER_ITEM),
});

const productIdParamSchema = z.object({
  productId: z.string().regex(objectIdRegex, 'Invalid product ID'),
});

/**
 * Loads the user's cart, prunes deleted products, and calculates totals on the server.
 */
async function buildCartResponse(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart) {
    return { items: [], itemCount: 0, subtotal: 0 };
  }

  const validItems = cart.items.filter((item) => Boolean(item.product));
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((item) => ({
      product: item.product._id,
      quantity: item.quantity,
    }));
    await cart.save();
  }

  let itemCount = 0;
  let subtotal = 0;

  const items = validItems.map((item) => {
    const product = item.product;
    const lineTotal = product.price * item.quantity;
    itemCount += item.quantity;
    subtotal += lineTotal;

    return {
      product: {
        id: product._id.toString(),
        name: product.name,
        slug: product.slug,
        category: product.category,
        price: product.price,
        stock: product.stock,
        imageUrl: product.imageUrl,
      },
      quantity: item.quantity,
      lineTotal,
    };
  });

  return { items, itemCount, subtotal };
}

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    await buildCartResponse(req.user.id); // prunes deleted products
    const data = await getMyCart(req.user.id);
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
});

router.post('/items', validateBody(addItemSchema), async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
      cart = new Cart({ user: req.user.id, items: [] });
    }

    const existingIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId
    );
    const currentQty = existingIndex >= 0 ? cart.items[existingIndex].quantity : 0;
    const nextQty = currentQty + quantity;

    if (nextQty > MAX_PER_ITEM) {
      return res.status(400).json({ error: `Limit of ${MAX_PER_ITEM} per product` });
    }

    if (nextQty > product.stock) {
      return res.status(400).json({
        error: `Only ${product.stock} unit(s) available in stock`,
      });
    }

    if (existingIndex >= 0) {
      cart.items[existingIndex].quantity = nextQty;
    } else {
      cart.items.push({ product: productId, quantity });
    }

    await cart.save();
    const data = await buildCartResponse(req.user.id);
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
});

router.patch(
  '/items/:productId',
  validateParams(productIdParamSchema),
  validateBody(updateItemSchema),
  async (req, res, next) => {
    try {
      const { productId } = req.params;
      const { quantity } = req.body;

      const cart = await Cart.findOne({ user: req.user.id });
      if (!cart) {
        return res.status(404).json({ error: 'Cart not found' });
      }

      const itemIndex = cart.items.findIndex(
        (item) => item.product.toString() === productId
      );
      if (itemIndex === -1) {
        return res.status(404).json({ error: 'Item not found in cart' });
      }

      if (quantity === 0) {
        cart.items.splice(itemIndex, 1);
      } else {
        const product = await Product.findById(productId);
        if (!product) {
          cart.items.splice(itemIndex, 1);
          await cart.save();
          return res.status(404).json({ error: 'Product no longer exists' });
        }
        if (quantity > cart.items[itemIndex].quantity && quantity > product.stock) {
          return res.status(400).json({
            error: `Only ${product.stock} unit(s) available in stock`,
          });
        }
        cart.items[itemIndex].quantity = quantity;
      }

      await cart.save();
      const data = await buildCartResponse(req.user.id);
      return res.status(200).json(data);
    } catch (error) {
      return next(error);
    }
  }
);

router.delete(
  '/items/:productId',
  validateParams(productIdParamSchema),
  async (req, res, next) => {
    try {
      const { productId } = req.params;
      const cart = await Cart.findOne({ user: req.user.id });
      if (!cart) {
        return res.status(200).json({ items: [], itemCount: 0, subtotal: 0 });
      }

      cart.items = cart.items.filter(
        (item) => item.product.toString() !== productId
      );
      await cart.save();
      const data = await buildCartResponse(req.user.id);
      return res.status(200).json(data);
    } catch (error) {
      return next(error);
    }
  }
);

router.delete('/', async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate(
      { user: req.user.id },
      { $set: { items: [] } }
    );
    return res.status(200).json({ items: [], itemCount: 0, subtotal: 0 });
  } catch (error) {
    return next(error);
  }
});

export default router;
