import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import Button from '../components/Button.jsx';
import Price from '../components/Price.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { apiFetch } from '../lib/api.js';

export default function CartPage() {
  const { user, authLoading } = useAuth();
  const { cart, cartLoading, updateQuantity, removeItem, clearLocalCart } = useCart();
  const navigate = useNavigate();

  const [busyId, setBusyId] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [quote, setQuote] = useState(null);
  const [address, setAddress] = useState({
    fullName: '',
    line1: '',
    city: '',
    postalCode: '',
  });

  // The server prices the order; this re-asks whenever the cart or coupon changes.
  useEffect(() => {
    if (!user || cart.items.length === 0) return;
    let active = true;
    setQuote(null);
    apiFetch('/api/orders/quote', { method: 'POST', body: JSON.stringify({ couponCode }) })
      .then((data) => active && setQuote(data))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [user, cart.subtotal, cart.itemCount, couponCode]);

  if (authLoading || cartLoading) {
    return (
      <div className="h-64 animate-pulse rounded-lg border border-slate-200 bg-white" />
    );
  }

  if (!user) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Your KLOPP Cart</h1>
        <p className="mt-2 text-sm text-slate-600">
          Please log in to view your saved cart and place orders.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link to="/login">
            <Button variant="primary">Login</Button>
          </Link>
          <Link to="/signup">
            <Button variant="outline">Create Account</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-10 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-slate-600">
          Browse our catalog to add items to your cart.
        </p>
        <Link to="/products" className="mt-5 inline-block">
          <Button variant="primary">Browse Products</Button>
        </Link>
      </div>
    );
  }

  async function handleQtyChange(productId, nextQty) {
    setBusyId(productId);
    setError('');
    try {
      await updateQuantity(productId, nextQty);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(productId) {
    setBusyId(productId);
    setError('');
    try {
      await removeItem(productId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    if (!quote) return; // otherwise an applied coupon would be dropped silently
    setPlacing(true);
    setError('');
    try {
      await apiFetch('/api/orders', {
        method: 'POST',
        // A coupon that no longer applies is shown as an error above and not sent.
        body: JSON.stringify({
          shippingAddress: address,
          couponCode: quote?.coupon ?? '',
        }),
      });
      clearLocalCart();
      navigate('/orders');
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Shopping Cart</h1>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cart items */}
        <div className="space-y-3 lg:col-span-8">
          {cart.items.map(({ product, quantity, lineTotal }) => (
            <div
              key={product.id}
              className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
            >
              <Link
                to={`/products/${product.id}`}
                className="h-24 w-28 shrink-0 overflow-hidden rounded-md bg-slate-100"
              >
                <img
                  src={
                    product.imageUrl ||
                    `https://placehold.co/300x225/f1f5f9/0f172a?text=${encodeURIComponent(
                      product.name
                    )}`
                  }
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="flex-1 space-y-1">
                <span className="text-xs font-medium text-teal-700">
                  {product.category}
                </span>
                <Link
                  to={`/products/${product.id}`}
                  className="block text-sm font-semibold text-slate-900 hover:text-teal-800"
                >
                  {product.name}
                </Link>
                <p className="text-xs text-slate-500">
                  Unit price: <Price amount={product.price} className="text-xs" />
                </p>
                {quantity > product.stock && (
                  <p className="text-xs font-medium text-red-600">
                    {product.stock === 0
                      ? 'Out of stock. Remove it to check out.'
                      : `Only ${product.stock} left. Lower the quantity to check out.`}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="inline-flex items-center rounded-md border border-slate-300 bg-white">
                  <button
                    type="button"
                    disabled={busyId === product.id}
                    onClick={() => handleQtyChange(product.id, quantity - 1)}
                    className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-8 text-center text-sm font-medium">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === product.id || quantity >= Math.min(product.stock, 5)}
                    onClick={() => handleQtyChange(product.id, quantity + 1)}
                    className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <Price amount={lineTotal} className="min-w-20 text-right text-base" />

                <button
                  type="button"
                  disabled={busyId === product.id}
                  onClick={() => handleRemove(product.id)}
                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order summary on the side */}
        <div className="lg:col-span-4">
          <form
            onSubmit={handlePlaceOrder}
            className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-xs"
          >
            <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>

            <div className="space-y-2 border-b border-slate-100 pb-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items ({cart.itemCount})</span>
                <Price amount={cart.subtotal} />
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span>{quote ? (quote.deliveryFee ? `₹${quote.deliveryFee}` : 'Free') : '...'}</span>
              </div>
              {quote?.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon {quote.coupon}</span>
                  <span>−₹{quote.discount}</span>
                </div>
              )}
            </div>

            <div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Coupon code"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault(); // Enter applies the coupon, it must not place the order
                    setCouponCode(couponInput.trim());
                  }}
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm uppercase"
                />
                <Button variant="outline" size="sm" onClick={() => setCouponCode(couponInput.trim())}>
                  Apply
                </Button>
              </div>
              {quote?.couponError && <p className="mt-1 text-xs text-red-600">{quote.couponError}</p>}
            </div>

            <div className="flex items-center justify-between text-base font-bold text-slate-900">
              <span>Order Total</span>
              <Price amount={quote?.total ?? cart.subtotal} className="text-xl" />
            </div>

            <div className="space-y-2.5 border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Shipping Address
              </p>
              <input
                required
                minLength={2}
                type="text"
                placeholder="Full name"
                value={address.fullName}
                onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-700 focus:outline-none"
              />
              <input
                required
                minLength={3}
                type="text"
                placeholder="Street address"
                value={address.line1}
                onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-700 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  minLength={2}
                  type="text"
                  placeholder="City"
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-700 focus:outline-none"
                />
                <input
                  required
                  minLength={3}
                  maxLength={10}
                  type="text"
                  placeholder="PIN code"
                  value={address.postalCode}
                  onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={placing || !quote}
            >
              {placing ? 'Placing Order...' : 'Place Order'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
