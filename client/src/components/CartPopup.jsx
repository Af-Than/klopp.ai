import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, ShoppingCart, X } from 'lucide-react';
import Price from './Price.jsx';

/**
 * Floating side pop-up showing add-to-cart progress and confirmation.
 */
export default function CartPopup({ popup, onClose }) {
  useEffect(() => {
    if (!popup || popup.status === 'adding') return undefined;
    const timer = setTimeout(() => {
      onClose?.();
    }, 3500);
    return () => clearTimeout(timer);
  }, [popup, onClose]);

  if (!popup) return null;

  const { status, productName, quantity = 1, cartCount = 0, subtotal = 0, message } = popup;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-24 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg"
    >
      <div className="flex items-start gap-3 p-3.5">
        <div className="mt-0.5 shrink-0">
          {status === 'adding' && (
            <Loader2 className="h-5 w-5 animate-spin text-teal-700" />
          )}
          {status === 'added' && (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          )}
          {status === 'error' && (
            <AlertCircle className="h-5 w-5 text-red-600" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          {status === 'adding' && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                Adding to cart...
              </p>
              <p className="mt-0.5 truncate text-sm font-medium text-slate-900">
                {productName}
              </p>
            </>
          )}

          {status === 'added' && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Added to cart ({quantity}×)
              </p>
              <p className="mt-0.5 truncate text-sm font-medium text-slate-900">
                {productName}
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-600">
                <span>
                  {cartCount} {cartCount === 1 ? 'item' : 'items'} ·{' '}
                  <Price amount={subtotal} className="text-xs" />
                </span>
                <Link
                  to="/cart"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:underline"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  View Cart
                </Link>
              </div>
            </>
          )}

          {status === 'error' && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                Could not update cart
              </p>
              <p className="mt-0.5 text-sm text-slate-700">{message}</p>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Progress bar: indeterminate pulse while adding, countdown shrink when done */}
      {status === 'adding' ? (
        <div className="h-1 w-full bg-slate-100">
          <div className="h-full w-1/2 animate-pulse bg-teal-700" />
        </div>
      ) : (
        <div className="h-1 w-full bg-slate-100">
          <div
            key={`${status}-${productName}-${cartCount}-${message || ''}`}
            className={`h-full w-full animate-klopp-progress ${
              status === 'error' ? 'bg-red-500' : 'bg-amber-600'
            }`}
          />
        </div>
      )}
    </div>
  );
}
