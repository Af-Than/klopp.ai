import { Router } from 'express';
import { z } from 'zod';
import { Product } from '../models/Product.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';

const router = Router();

const objectIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid product ID'),
});

const listQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'name_asc']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  deals: z.enum(['true', 'false']).optional(),
});

const createProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(2000),
  category: z.string().trim().min(2).max(80),
  price: z.coerce.number().min(0),
  stock: z.coerce.number().int().min(0),
  mrp: z.coerce.number().min(0).optional(),
  imageUrl: z.string().trim().url().or(z.literal('')).default(''),
});

const updateProductSchema = createProductSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field is required to update' }
);

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function generateUniqueSlug(name, excludeId = null) {
  const base = slugify(name) || 'product';
  let candidate = base;
  let counter = 1;

  while (true) {
    const query = excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate };
    const exists = await Product.exists(query);
    if (!exists) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 },
  name_asc: { name: 1 },
};

router.get('/', validateQuery(listQuerySchema), async (req, res, next) => {
  try {
    const { q, category, minPrice, maxPrice, sort, page, limit, deals } = req.query;
    const filter = {};

    if (category && category.toLowerCase() !== 'all') {
      filter.category = category;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = minPrice;
      if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }

    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
    }

    if (deals === 'true') {
      filter.$expr = { $gt: ['$mrp', '$price'] };
    }

    const skip = (page - 1) * limit;
    const [products, total, categories] = await Promise.all([
      Product.find(filter).sort(SORT_MAP[sort]).skip(skip).limit(limit),
      Product.countDocuments(filter),
      Product.distinct('category'),
    ]);

    return res.status(200).json({
      products,
      categories: categories.sort(),
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Product.distinct('category');
    return res.status(200).json({ categories: categories.sort() });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id/related', validateParams(objectIdParamsSchema), async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const products = await Product.find({ category: product.category, _id: { $ne: product._id } }).limit(4);
    return res.json({ products });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', validateParams(objectIdParamsSchema), async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    return res.status(200).json({ product });
  } catch (error) {
    return next(error);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validateBody(createProductSchema),
  async (req, res, next) => {
    try {
      const slug = await generateUniqueSlug(req.body.name);
      const product = await Product.create({ ...req.body, slug });
      return res.status(201).json({ product });
    } catch (error) {
      return next(error);
    }
  }
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(objectIdParamsSchema),
  validateBody(updateProductSchema),
  async (req, res, next) => {
    try {
      const updates = { ...req.body };
      if (updates.name) {
        updates.slug = await generateUniqueSlug(updates.name, req.params.id);
      }

      const product = await Product.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
      });

      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      return res.status(200).json({ product });
    } catch (error) {
      return next(error);
    }
  }
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(objectIdParamsSchema),
  async (req, res, next) => {
    try {
      const product = await Product.findByIdAndDelete(req.params.id);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      return res.status(200).json({ message: 'Product deleted' });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
