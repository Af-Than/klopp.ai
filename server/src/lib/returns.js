import { getTracking } from './orderTracking.js';

export const RETURN_WINDOW_DAYS = 7;

export const RETURN_REASONS = [
  'Damaged or defective',
  'Wrong item received',
  'Missing parts or accessories',
  'Not as described',
  'No longer needed',
];

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Checks whether a single item in an order is eligible for a return request.
 */
export function evaluateReturnEligibility(order, productId, now = new Date()) {
  if (!order || order.status !== 'placed') {
    return { allowed: false, reason: 'Only placed orders can be returned' };
  }

  const tracking = getTracking(order, now);
  if (tracking.stage !== 'Delivered' || !tracking.estimatedDelivery) {
    return { allowed: false, reason: 'Returns are available only after delivery' };
  }

  const deliveredAt = new Date(tracking.estimatedDelivery).getTime();
  const elapsedSinceDelivery = new Date(now).getTime() - deliveredAt;
  if (elapsedSinceDelivery < 0 || elapsedSinceDelivery > RETURN_WINDOW_DAYS * DAY_MS) {
    return {
      allowed: false,
      reason: `Return window of ${RETURN_WINDOW_DAYS} days after delivery has expired`,
    };
  }

  const item = order.items?.find((i) => String(i.product) === String(productId));
  if (!item) {
    return { allowed: false, reason: 'Item not found in this order' };
  }

  if (item.returnRequest?.status) {
    return { allowed: false, reason: 'Return already requested for this item' };
  }

  return { allowed: true, reason: '' };
}

export function canRequestReturn(order, productId, now = new Date()) {
  return evaluateReturnEligibility(order, productId, now).allowed;
}
