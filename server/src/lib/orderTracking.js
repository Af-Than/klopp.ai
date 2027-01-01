import { CANCEL_WINDOW_HOURS } from './pricing.js';

const MINUTE = 60 * 1000;
const SHIPPING_AFTER = 5 * MINUTE;
const DELIVERY_AFTER = 15 * MINUTE;

const STAGES = [
  { name: 'Confirmed', elapsed: 0 },
  { name: 'Packed', elapsed: 2 * MINUTE },
  { name: 'Shipped', elapsed: SHIPPING_AFTER },
  { name: 'Out for delivery', elapsed: 10 * MINUTE },
  { name: 'Delivered', elapsed: DELIVERY_AFTER },
];

const COURIERS = ['Aarav Sharma', 'Diya Patel', 'Kabir Mehta'];

export function canCancelOrder(order, now = new Date()) {
  const createdAt = new Date(order.createdAt).getTime();
  const age = new Date(now).getTime() - createdAt;
  return (
    order.status === 'placed' &&
    age >= 0 &&
    age <= CANCEL_WINDOW_HOURS * 60 * MINUTE &&
    age < SHIPPING_AFTER
  );
}

export function getTracking(order, now = new Date()) {
  const createdAt = new Date(order.createdAt);
  const nowTime = new Date(now).getTime();
  const orderId = String(order._id);
  const courierIndex = [...orderId].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COURIERS.length;

  if (order.status === 'cancelled') {
    return {
      stage: 'Cancelled',
      timeline: [{ stage: 'Cancelled', timestamp: order.cancelledAt ?? new Date(nowTime) }],
      estimatedDelivery: null,
      courierName: COURIERS[courierIndex],
      trackingId: `SIM-${orderId.slice(-8).toUpperCase()}`,
      canCancel: false,
    };
  }

  const age = nowTime - createdAt.getTime();
  const currentStage = [...STAGES].reverse().find(({ elapsed }) => age >= elapsed)?.name ?? STAGES[0].name;

  return {
    stage: currentStage,
    timeline: STAGES.map(({ name, elapsed }) => ({
      stage: name,
      timestamp: new Date(createdAt.getTime() + elapsed),
    })),
    estimatedDelivery: new Date(createdAt.getTime() + DELIVERY_AFTER),
    courierName: COURIERS[courierIndex],
    trackingId: `SIM-${orderId.slice(-8).toUpperCase()}`,
    canCancel: canCancelOrder(order, now),
  };
}
