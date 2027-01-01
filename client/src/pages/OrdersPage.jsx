import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Price from '../components/Price.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../lib/api.js';

const RETURN_REASONS = [
  'Damaged or defective',
  'Wrong item received',
  'Missing parts or accessories',
  'Not as described',
  'No longer needed',
];

export default function OrdersPage() {
  const { user, authLoading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [returnTarget, setReturnTarget] = useState(null);
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [submittingReturn, setSubmittingReturn] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError('');
    apiFetch('/api/orders')
      .then((data) => {
        if (active) setOrders(data.orders || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  // Tracking moves with time, so re-read it while the page is open.
  useEffect(() => {
    if (!user) return undefined;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      apiFetch('/api/orders')
        .then((data) => setOrders(data.orders || []))
        .catch(() => {});
    };
    const timer = setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [user]);

  async function cancelOrder(id) {
    if (!window.confirm('Cancel this order?')) return;
    setError('');
    try {
      const { order } = await apiFetch(`/api/orders/${id}/cancel`, { method: 'POST' });
      setOrders((list) => list.map((o) => (o._id === id ? order : o)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function submitReturn(orderId, productId) {
    setSubmittingReturn(true);
    setError('');
    try {
      const { order } = await apiFetch(`/api/orders/${orderId}/items/${productId}/return`, {
        method: 'POST',
        body: JSON.stringify({ reason: returnReason }),
      });
      setOrders((list) => list.map((o) => (o._id === orderId ? order : o)));
      setReturnTarget(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingReturn(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-lg border border-slate-200 bg-white" />
        <div className="h-32 animate-pulse rounded-lg border border-slate-200 bg-white" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">My Orders</h1>
        <p className="mt-2 text-sm text-slate-600">
          Please log in to view your order history.
        </p>
        <Link to="/login" className="mt-4 inline-block">
          <Button variant="primary">Login</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!error && orders.length === 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center shadow-xs">
          <p className="text-base font-semibold text-slate-900">
            You haven&apos;t placed any orders yet
          </p>
          <Link to="/products" className="mt-4 inline-block">
            <Button variant="primary">Start Shopping</Button>
          </Link>
        </div>
      )}

      {orders.map((order) => (
        <div
          key={order._id}
          className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            <div className="flex flex-wrap gap-6">
              <div>
                <span className="block uppercase text-slate-400">Order Placed</span>
                <span className="font-medium text-slate-800">
                  {new Date(order.createdAt).toLocaleDateString('en-IN', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
              <div>
                <span className="block uppercase text-slate-400">Total</span>
                <Price amount={order.total} className="text-xs font-semibold" />
              </div>
              <div>
                <span className="block uppercase text-slate-400">Status</span>
                <span className="inline-block rounded bg-slate-200 px-2 py-0.5 font-semibold capitalize text-slate-800">
                  {order.displayStatus}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-slate-500">ID: {order._id}</span>
              {order.tracking?.canCancel && (
                <Button variant="outline" size="sm" onClick={() => cancelOrder(order._id)}>
                  Cancel order
                </Button>
              )}
            </div>
          </div>

          <div className="divide-y divide-slate-100 p-4">
            {order.items.map((item, idx) => {
              const isReturning =
                returnTarget?.orderId === order._id && returnTarget?.productId === item.product;

              return (
                <div key={`${order._id}-${idx}`} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          item.imageUrl ||
                          `https://placehold.co/160x120/f1f5f9/0f172a?text=${encodeURIComponent(
                            item.name
                          )}`
                        }
                        alt={item.name}
                        className="h-14 w-16 rounded border border-slate-100 bg-slate-100 object-cover"
                      />
                      <div>
                        <Link
                          to={`/products/${item.product}`}
                          className="text-sm font-semibold text-slate-900 hover:text-teal-800"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                        {item.returnRequest?.status && (
                          <span className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                            Return {item.returnRequest.status} · {item.returnRequest.reason}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {item.canReturn && !item.returnRequest?.status && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setReturnTarget({ orderId: order._id, productId: item.product });
                            setReturnReason(RETURN_REASONS[0]);
                          }}
                        >
                          Return item
                        </Button>
                      )}
                      <Price amount={item.price * item.quantity} className="text-sm" />
                    </div>
                  </div>

                  {isReturning && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-3">
                      <label className="text-xs font-medium text-slate-700">
                        Reason:
                        <select
                          value={returnReason}
                          onChange={(e) => setReturnReason(e.target.value)}
                          className="ml-2 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                        >
                          {RETURN_REASONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </label>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={submittingReturn}
                        onClick={() => submitReturn(order._id, item.product)}
                      >
                        {submittingReturn ? 'Submitting...' : 'Submit Return'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={submittingReturn}
                        onClick={() => setReturnTarget(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {order.tracking && (
            <section className="border-t border-slate-200 bg-slate-50 p-4" aria-label="Simulated order tracking">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Simulated tracking · {order.tracking.stage}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Courier: {order.tracking.courierName} · Tracking ID: {order.tracking.trackingId}
                  </p>
                  {order.tracking.estimatedDelivery && (
                    <p className="mt-1 text-xs text-slate-600">
                      {order.tracking.stage === 'Delivered' ? 'Delivered on' : 'Estimated delivery'}:{' '}
                      {new Date(order.tracking.estimatedDelivery).toLocaleString('en-IN')}
                    </p>
                  )}
                </div>
              </div>
              <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                {order.tracking.timeline.map(({ stage, timestamp }) => {
                  // Stages still ahead are greyed out and marked as expected.
                  const done = new Date(timestamp) <= new Date() || stage === order.tracking.stage;
                  return (
                    <li key={stage} className={`text-xs ${done ? 'text-slate-600' : 'text-slate-400'}`}>
                      <span className={`font-medium ${done ? 'text-slate-800' : ''}`}>
                        {done ? '✓ ' : ''}{stage}
                      </span>
                      <span className="ml-1">
                        {done ? '' : 'expected '}
                        {new Date(timestamp).toLocaleString('en-IN')}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      ))}
    </div>
  );
}
