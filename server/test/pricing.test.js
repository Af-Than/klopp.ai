import test from 'node:test';
import assert from 'node:assert/strict';
import { priceOrder } from '../src/lib/pricing.js';

test('charges delivery below the free threshold', () => {
  assert.equal(priceOrder({ subtotal: 400 }).total, 449);
  assert.equal(priceOrder({ subtotal: 499 }).total, 499);
});

test('caps the percentage coupon', () => {
  assert.equal(priceOrder({ subtotal: 2000, code: 'klopp10' }).discount, 200);
  assert.equal(priceOrder({ subtotal: 20000, code: 'KLOPP10' }).discount, 500);
});

test('rejects coupons that do not apply', () => {
  assert.ok(priceOrder({ subtotal: 500, code: 'KLOPP10' }).couponError);
  assert.ok(priceOrder({ subtotal: 600, code: 'WELCOME100', isFirstOrder: false }).couponError);
  assert.ok(priceOrder({ subtotal: 600, code: 'NOPE' }).couponError);
  assert.ok(priceOrder({ subtotal: 600, code: 'constructor' }).couponError);
});

test('applies the first-order coupon once eligible', () => {
  assert.equal(priceOrder({ subtotal: 600, code: 'WELCOME100', isFirstOrder: true }).total, 500);
});
