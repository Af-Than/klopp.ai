import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { getTracking } from '../lib/orderTracking.js';
import { canRequestReturn } from '../lib/returns.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const POLICIES_PATH = path.resolve(__dirname, '../data/policies.md');

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 },
  name_asc: { name: 1 },
};

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeOrder(order, now = new Date()) {
  const tracking = getTracking(order, now);
  return {
    _id: order._id,
    status: order.status,
    displayStatus: tracking.stage, // what the customer should be told
    subtotal: order.subtotal,
    discount: order.discount,
    deliveryFee: order.deliveryFee,
    coupon: order.coupon,
    total: order.total,
    createdAt: order.createdAt,
    cancelledAt: order.cancelledAt ?? null,
    items: (order.items ?? []).map((item) => ({
      product: item.product,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      imageUrl: item.imageUrl,
      returnRequest: item.returnRequest ?? null,
      canReturn: canRequestReturn(order, item.product, now),
    })),
    tracking,
  };
}

/**
 * Read-only: lists orders owned by userId with simulated tracking and no sensitive fields.
 */
export async function getMyOrders(userId, now = new Date()) {
  const orders = await Order.find({ user: userId })
    .select('-shippingAddress -user')
    .sort({ createdAt: -1 })
    .lean();

  return orders.map((order) => sanitizeOrder(order, now));
}

/**
 * Read-only: returns a single order and its simulated tracking only if owned by userId.
 */
export async function getOrderTracking(userId, orderId, now = new Date()) {
  const order = await Order.findOne({ _id: orderId, user: userId })
    .select('-shippingAddress -user')
    .lean();

  if (!order) return null;
  const sanitized = sanitizeOrder(order, now);
  return { order: sanitized, tracking: sanitized.tracking };
}

/**
 * Read-only: returns the user's cart with server-calculated line totals and subtotal.
 */
export async function getMyCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product').lean();
  if (!cart) {
    return { items: [], itemCount: 0, subtotal: 0 };
  }

  let itemCount = 0;
  let subtotal = 0;
  const items = [];

  for (const item of cart.items ?? []) {
    if (!item.product) continue;
    const product = item.product;
    const lineTotal = product.price * item.quantity;
    itemCount += item.quantity;
    subtotal += lineTotal;

    items.push({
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
    });
  }

  return { items, itemCount, subtotal };
}

/**
 * Read-only: searches and filters the product catalog.
 */
export async function searchProducts(filters = {}) {
  const {
    q,
    category,
    minPrice,
    maxPrice,
    sort = 'newest',
    page = 1,
    limit = 24,
    deals,
  } = filters;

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

  if (deals === 'true' || deals === true) {
    filter.$expr = { $gt: ['$mrp', '$price'] };
  }

  const skip = (page - 1) * limit;
  const [products, total, categories] = await Promise.all([
    Product.find(filter).sort(SORT_MAP[sort] ?? SORT_MAP.newest).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
    Product.distinct('category'),
  ]);

  return {
    products,
    categories: categories.sort(),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Read-only: loads the store policy markdown.
 */
export async function getPolicies() {
  const content = await fs.readFile(POLICIES_PATH, 'utf8');
  return { content };
}
