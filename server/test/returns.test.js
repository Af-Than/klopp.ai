import test from 'node:test';
import assert from 'node:assert/strict';
import { RETURN_REASONS, RETURN_WINDOW_DAYS, canRequestReturn } from '../src/lib/returns.js';

const createdAt = new Date('2026-01-01T12:00:00.000Z');
const deliveredAt = new Date(createdAt.getTime() + 15 * 60 * 1000);
const productId = 'aaaaaaaaaaaaaaaaaaaaaaaa';

const makeOrder = (overrides = {}) => ({
  _id: '0123456789abcdef01234567',
  createdAt,
  status: 'placed',
  items: [{ product: productId, name: 'Test Item', price: 500, quantity: 1 }],
  ...overrides,
});

test('returns are blocked before delivery and allowed on delivery', () => {
  assert.equal(canRequestReturn(makeOrder(), productId, new Date(deliveredAt.getTime() - 1)), false);
  assert.equal(canRequestReturn(makeOrder(), productId, deliveredAt), true);
});

test('returns are allowed up to 7 days after delivery and blocked after', () => {
  const windowEnd = new Date(deliveredAt.getTime() + RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  assert.equal(canRequestReturn(makeOrder(), productId, windowEnd), true);
  assert.equal(canRequestReturn(makeOrder(), productId, new Date(windowEnd.getTime() + 1)), false);
});

test('returns are allowed only once per item and never on cancelled orders', () => {
  const alreadyRequested = makeOrder({
    items: [
      {
        product: productId,
        name: 'Test Item',
        price: 500,
        quantity: 1,
        returnRequest: {
          status: 'requested',
          reason: RETURN_REASONS[0],
          requestedAt: deliveredAt,
        },
      },
    ],
  });

  assert.equal(canRequestReturn(alreadyRequested, productId, deliveredAt), false);
  assert.equal(canRequestReturn(makeOrder({ status: 'cancelled' }), productId, deliveredAt), false);
  assert.equal(canRequestReturn(makeOrder(), 'bbbbbbbbbbbbbbbbbbbbbbbb', deliveredAt), false);
});
