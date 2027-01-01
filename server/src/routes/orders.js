import { Router } from 'express';
import { z } from 'zod';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';

const router = Router();

const objectIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid order ID'),
});

const placeOrderSchema = z
  .object({
    shippingAddress: z
      .object({
        fullName: z.string().trim().min(2).max(100),
        line1: z.string().trim().min(3).max(200),
        city: z.string().trim().min(2).max(80),
        postalCode: z.string().trim().min(3).max(20),
      })
      .optional(),
  })
  .default({});

/**
 * Restores stock for items already decremented if a later item fails validation.
 */
async function rollbackStock(decremented) {
  await Promise.all(
    decremented.map(({ productId, quantity }) =>
      Product.findByIdAndUpdate(productId, { $inc: { stock: quantity } })
    )
  );
}

router.use(requireAuth);

router.post('/', validateBody(placeOrderSchema), async (req, res, next) => {
  const decremented = [];
  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty' });
    }

    const orderItems = [];
    let total = 0;

    for (const item of cart.items) {
      // Atomic conditional decrement prevents overselling under concurrent requests.
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        await rollbackStock(decremented);
        const existing = await Product.findById(item.product);
        if (!existing) {
          return res.status(400).json({ error: 'A product in your cart is no longer available' });
        }
        return res.status(400).json({
          error: `Insufficient stock for "${existing.name}" (available: ${existing.stock})`,
        });
      }

      decremented.push({ productId: updatedProduct._id, quantity: item.quantity });
      orderItems.push({
        product: updatedProduct._id,
        name: updatedProduct.name,
        price: updatedProduct.price,
        quantity: item.quantity,
        imageUrl: updatedProduct.imageUrl,
      });
      total += updatedProduct.price * item.quantity;
    }

    const order = await Order.create({
      user: req.user.id,
      items: orderItems,
      total,
      status: 'placed',
      ...(req.body.shippingAddress ? { shippingAddress: req.body.shippingAddress } : {}),
    });

    cart.items = [];
    await cart.save();

    return res.status(201).json({ order });
  } catch (error) {
    if (decremented.length > 0) {
      await rollbackStock(decremented).catch(() => {});
    }
    return next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({ orders });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', validateParams(objectIdParamsSchema), async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    return res.status(200).json({ order });
  } catch (error) {
    return next(error);
  }
});

export default router;
