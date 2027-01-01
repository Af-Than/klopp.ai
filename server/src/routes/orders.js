import { Router } from 'express';
import { z } from 'zod';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { CANCEL_WINDOW_HOURS, MAX_PER_ITEM, priceOrder } from '../lib/pricing.js';
import { getTracking } from '../lib/orderTracking.js';
import { RETURN_REASONS, evaluateReturnEligibility } from '../lib/returns.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';

const router = Router();
const SHIPPING_AFTER_MS = 5 * 60 * 1000;

const objectIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid order ID'),
});

const returnParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid order ID'),
  productId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid product ID'),
});

const returnBodySchema = z.object({
  reason: z.enum(RETURN_REASONS),
});

const placeOrderSchema = z.object({
  shippingAddress: z.object({
    fullName: z.string().trim().min(2).max(100),
    line1: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(80),
    postalCode: z.string().trim().regex(/^[A-Za-z0-9 -]{3,10}$/, 'Invalid postal code'),
  }),
  couponCode: z.string().trim().max(20).default(''),
});

const quoteSchema = z.object({ couponCode: z.string().trim().max(20).default('') });

// Counts cancelled orders too, so cancel-and-reorder cannot reuse a first-order coupon.
async function isFirstOrder(userId) {
  return !(await Order.exists({ user: userId }));
}

/**
 * Restores stock when an order fails part-way or is cancelled.
 */
async function restoreStock(items) {
  await Promise.all(
    items.map(({ product, quantity }) => Product.findByIdAndUpdate(product, { $inc: { stock: quantity } }))
  );
}

router.use(requireAuth);

// Price preview for the cart page. The order recalculates everything again.
router.post('/quote', validateBody(quoteSchema), async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    const subtotal = (cart?.items ?? [])
      .filter((item) => item.product)
      .reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const firstOrder = await isFirstOrder(req.user.id);
    return res.json(priceOrder({ subtotal, code: req.body.couponCode, isFirstOrder: firstOrder }));
  } catch (error) {
    return next(error);
  }
});

router.post('/', validateBody(placeOrderSchema), async (req, res, next) => {
  const reserved = [];
  let claimed = null;
  let created = false;

  // Puts stock and cart back if the order does not go through.
  async function undo() {
    await restoreStock(reserved);
    if (claimed) await Cart.updateOne({ _id: claimed._id }, { $set: { items: claimed.items } });
  }

  try {
    // Empty the cart and read it in one step, so a double-click cannot order it twice.
    claimed = await Cart.findOneAndUpdate(
      { user: req.user.id, 'items.0': { $exists: true } },
      { $set: { items: [] } }
    ); // returns the cart as it was before the update
    if (!claimed) return res.status(400).json({ error: 'Your cart is empty' });

    const orderItems = [];
    let subtotal = 0;

    for (const item of claimed.items) {
      if (item.quantity > MAX_PER_ITEM) {
        await undo();
        return res.status(400).json({ error: `Limit of ${MAX_PER_ITEM} per product` });
      }

      // Atomic conditional decrement prevents overselling under concurrent requests.
      const product = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!product) {
        await undo();
        const existing = await Product.findById(item.product);
        return res.status(400).json({
          error: existing
            ? `Insufficient stock for "${existing.name}" (available: ${existing.stock})`
            : 'A product in your cart is no longer available',
        });
      }

      reserved.push({ product: product._id, quantity: item.quantity });
      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        imageUrl: product.imageUrl,
      });
      subtotal += product.price * item.quantity;
    }

    const price = priceOrder({
      subtotal,
      code: req.body.couponCode,
      isFirstOrder: await isFirstOrder(req.user.id),
    });
    if (price.couponError) {
      await undo();
      return res.status(400).json({ error: price.couponError });
    }

    const { couponError, ...amounts } = price;
    const order = await Order.create({
      user: req.user.id,
      items: orderItems,
      ...amounts,
      shippingAddress: req.body.shippingAddress,
    });
    created = true;

    return res.status(201).json({ order });
  } catch (error) {
    if (!created) await undo().catch((e) => console.error('Order rollback failed:', e));
    return next(error);
  }
});

router.post('/:id/cancel', validateParams(objectIdParamsSchema), async (req, res, next) => {
  try {
    const now = new Date();
    const cutoff = new Date(now.getTime() - CANCEL_WINDOW_HOURS * 60 * 60 * 1000);
    const shippingCutoff = new Date(now.getTime() - SHIPPING_AFTER_MS);
    // Matching on status makes a second cancel a no-op, so stock is restored once.
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id,
        status: 'placed',
        createdAt: { $gte: cutoff, $gt: shippingCutoff },
      },
      { status: 'cancelled', cancelledAt: new Date() },
      { new: true }
    );
    if (!order) {
      return res.status(400).json({
        error: `Only your own orders from the last ${CANCEL_WINDOW_HOURS} hours can be cancelled before shipping`,
      });
    }
    await restoreStock(order.items);
    return res.json({ order, tracking: getTracking(order) });
  } catch (error) {
    return next(error);
  }
});

router.post(
  '/:id/items/:productId/return',
  validateParams(returnParamsSchema),
  validateBody(returnBodySchema),
  async (req, res, next) => {
    try {
      const now = new Date();
      const existing = await Order.findOne({ _id: req.params.id, user: req.user.id });
      if (!existing) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const check = evaluateReturnEligibility(existing, req.params.productId, now);
      if (!check.allowed) {
        return res.status(400).json({ error: check.reason });
      }

      // Atomic guard ensures a concurrent request cannot create a duplicate return.
      const order = await Order.findOneAndUpdate(
        {
          _id: req.params.id,
          user: req.user.id,
          status: 'placed',
          items: {
            $elemMatch: {
              product: req.params.productId,
              'returnRequest.status': { $exists: false },
            },
          },
        },
        {
          $set: {
            'items.$.returnRequest': {
              status: 'requested',
              reason: req.body.reason,
              requestedAt: now,
            },
          },
        },
        { new: true }
      );

      if (!order) {
        return res.status(400).json({ error: 'Return already requested for this item' });
      }

      return res.json({ order, tracking: getTracking(order, now) });
    } catch (error) {
      return next(error);
    }
  }
);

router.get('/', async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({
      orders: orders.map((order) => ({
        ...order.toObject(),
        tracking: getTracking(order),
      })),
    });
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
