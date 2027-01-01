// All money rules live here so the cart preview and the order always agree.
export const MAX_PER_ITEM = 5;
export const FREE_DELIVERY_OVER = 499;
export const DELIVERY_FEE = 49;
export const CANCEL_WINDOW_HOURS = 24;

export const COUPONS = {
  KLOPP10: { label: '10% off orders over ₹999 (max ₹500)', minSubtotal: 999, percent: 10, maxOff: 500 },
  WELCOME100: { label: '₹100 off your first order over ₹499', minSubtotal: 499, flat: 100, firstOrderOnly: true },
};

export function priceOrder({ subtotal, code = '', isFirstOrder = false }) {
  const key = code.trim().toUpperCase();
  let discount = 0;
  let couponError = '';

  if (key) {
    const coupon = Object.hasOwn(COUPONS, key) ? COUPONS[key] : null;
    if (!coupon) couponError = 'That coupon code does not exist';
    else if (subtotal < coupon.minSubtotal) couponError = `Needs a subtotal of at least ₹${coupon.minSubtotal}`;
    else if (coupon.firstOrderOnly && !isFirstOrder) couponError = 'Valid on your first order only';
    else if (coupon.flat) discount = coupon.flat;
    else discount = Math.min(Math.round((subtotal * coupon.percent) / 100), coupon.maxOff);
  }

  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE;
  return {
    subtotal,
    discount,
    deliveryFee,
    total: subtotal - discount + deliveryFee,
    coupon: discount > 0 ? key : '',
    couponError,
  };
}
