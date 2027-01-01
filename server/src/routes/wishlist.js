import { Router } from 'express';
import { z } from 'zod';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { validateParams } from '../middleware/validate.js';

const router = Router();
const paramsSchema = z.object({ productId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid product ID') });
const MAX_WISHLIST = 50;

async function wishlistFor(userId) {
  const user = await User.findById(userId).populate('wishlist');
  return { products: (user?.wishlist ?? []).filter(Boolean) };
}

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    return res.json(await wishlistFor(req.user.id));
  } catch (error) {
    return next(error);
  }
});

router.put('/:productId', validateParams(paramsSchema), async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!(await Product.exists({ _id: productId }))) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ error: 'User not found' });
    if (user.wishlist.length >= MAX_WISHLIST && !user.wishlist.some((id) => id.equals(productId))) {
      return res.status(400).json({ error: `Wishlist is limited to ${MAX_WISHLIST} items` });
    }
    await User.updateOne({ _id: req.user.id }, { $addToSet: { wishlist: productId } });
    return res.json(await wishlistFor(req.user.id));
  } catch (error) {
    return next(error);
  }
});

router.delete('/:productId', validateParams(paramsSchema), async (req, res, next) => {
  try {
    await User.updateOne({ _id: req.user.id }, { $pull: { wishlist: req.params.productId } });
    return res.json(await wishlistFor(req.user.id));
  } catch (error) {
    return next(error);
  }
});

export default router;
