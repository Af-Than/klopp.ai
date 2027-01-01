import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { DELIVERY_AFTER } from '../lib/orderTracking.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';

const router = Router({ mergeParams: true });

const paramsSchema = z.object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid product ID') });
const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).default(''),
});

router.get('/', validateParams(paramsSchema), async (req, res, next) => {
  try {
    const reviews = await Review.find({ product: req.params.id })
      .select('userName rating comment createdAt')
      .sort({ createdAt: -1 })
      .limit(50);
    return res.json({ reviews });
  } catch (error) {
    return next(error);
  }
});

// Only customers who bought the product may review it. Posting again edits the review.
router.post('/', requireAuth, validateParams(paramsSchema), validateBody(reviewSchema), async (req, res, next) => {
  try {
    const productId = new mongoose.Types.ObjectId(req.params.id);
    const bought = await Order.exists({
      user: req.user.id,
      status: 'placed',
      'items.product': productId,
      createdAt: { $lte: new Date(Date.now() - DELIVERY_AFTER) },
    });
    if (!bought) {
      return res.status(403).json({ error: 'You can review this product after it has been delivered to you' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ error: 'User not found' });

    await Review.findOneAndUpdate(
      { product: productId, user: req.user.id },
      { ...req.body, userName: user.name },
      { upsert: true, runValidators: true }
    );

    const [stats] = await Review.aggregate([
      { $match: { product: productId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await Product.findByIdAndUpdate(productId, {
      ratingAvg: Math.round(stats.avg * 10) / 10,
      ratingCount: stats.count,
    });

    return res.status(201).json({ message: 'Review saved' });
  } catch (error) {
    return next(error);
  }
});

export default router;
