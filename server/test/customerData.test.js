import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Order } from '../src/models/Order.js';
import { Product } from '../src/models/Product.js';
import { getMyOrders, getOrderTracking, getPolicies } from '../src/services/customerData.js';

test('customerData enforces ownership, strips sensitive fields, and blocks cross-user reads', async () => {
  await connectDB(env.MONGODB_URI);
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  const suffix = Date.now();
  const emailA = `isoA_${suffix}@klopp.local`;
  const emailB = `isoB_${suffix}@klopp.local`;
  let userA;
  let userB;
  let orderA;

  try {
    const resA = await fetch(`${base}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alice Iso', email: emailA, password: 'password123' }),
    });
    userA = (await resA.json()).user;

    const resB = await fetch(`${base}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bob Iso', email: emailB, password: 'password123' }),
    });
    const cookieB = resB.headers.get('set-cookie')?.split(';')[0];
    userB = (await resB.json()).user;

    const product = await Product.findOne().lean();
    assert.ok(product, 'Seeded product required for test');

    orderA = await Order.create({
      user: userA.id,
      items: [
        {
          product: product._id,
          name: product.name,
          price: product.price,
          quantity: 1,
          imageUrl: product.imageUrl,
        },
      ],
      subtotal: product.price,
      discount: 0,
      deliveryFee: 0,
      total: product.price,
      shippingAddress: {
        fullName: 'Secret Name',
        line1: '123 Secret Street',
        city: 'Secret City',
        postalCode: '560001',
      },
    });

    const ordersA = await getMyOrders(userA.id);
    assert.equal(ordersA.length, 1);
    assert.equal(ordersA[0].shippingAddress, undefined);
    assert.equal(ordersA[0].user, undefined);
    assert.equal(ordersA[0].tracking.stage, 'Confirmed');

    const ordersB = await getMyOrders(userB.id);
    assert.equal(ordersB.length, 0);

    const crossService = await getOrderTracking(userB.id, orderA._id.toString());
    assert.equal(crossService, null);

    const crossHttp = await fetch(`${base}/api/orders/${orderA._id}`, {
      headers: { Cookie: cookieB },
    });
    assert.equal(crossHttp.status, 404);

    const policies = await getPolicies();
    assert.ok(policies.content.includes('KLOPP10'));
  } finally {
    if (orderA) await Order.deleteOne({ _id: orderA._id });
    if (userA) await User.deleteOne({ _id: userA.id });
    if (userB) await User.deleteOne({ _id: userB.id });
    server.close();
    await mongoose.disconnect();
  }
});
