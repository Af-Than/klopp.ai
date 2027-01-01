import test from 'node:test';
import assert from 'node:assert/strict';
import { canCancelOrder, getTracking } from '../src/lib/orderTracking.js';

const createdAt = new Date('2026-01-01T12:00:00.000Z');
const order = (overrides = {}) => ({
  _id: '0123456789abcdef01234567',
  createdAt,
  status: 'placed',
  ...overrides,
});

test('tracking advances through each simulated stage at its scheduled time', () => {
  const cases = [
    [0, 'Confirmed'],
    [2, 'Packed'],
    [5, 'Shipped'],
    [10, 'Out for delivery'],
    [15, 'Delivered'],
  ];

  for (const [minutes, expected] of cases) {
    const tracking = getTracking(order(), new Date(createdAt.getTime() + minutes * 60 * 1000));
    assert.equal(tracking.stage, expected);
    assert.equal(tracking.timeline.length, 5);
  }
});

test('cancelled orders expose only the cancelled timeline stage', () => {
  const tracking = getTracking(
    order({ status: 'cancelled', cancelledAt: new Date(createdAt.getTime() + 60_000) }),
    new Date(createdAt.getTime() + 2 * 60_000)
  );

  assert.equal(tracking.stage, 'Cancelled');
  assert.deepEqual(tracking.timeline.map(({ stage }) => stage), ['Cancelled']);
  assert.equal(tracking.estimatedDelivery, null);
});

test('cancellation is allowed only before shipping', () => {
  assert.equal(canCancelOrder(order(), new Date(createdAt.getTime() + 4 * 60_000)), true);
  assert.equal(canCancelOrder(order(), new Date(createdAt.getTime() + 5 * 60_000)), false);
  assert.equal(canCancelOrder(order(), new Date(createdAt.getTime() + 24 * 60 * 60 * 1000)), false);
  assert.equal(canCancelOrder(order(), new Date(createdAt.getTime() + 24 * 60 * 60 * 1000 + 1)), false);
  assert.equal(canCancelOrder(order({ status: 'cancelled' }), new Date(createdAt.getTime() + 60_000)), false);
});

test('cancellation closes the moment an order ships', () => {
  assert.equal(canCancelOrder(order(), new Date(createdAt.getTime() + 5 * 60_000 - 1)), true);
  assert.equal(getTracking(order(), new Date(createdAt.getTime() + 5 * 60_000)).canCancel, false);
});
