import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import Button from './Button.jsx';
import Price from './Price.jsx';
import { useCart } from '../context/CartContext.jsx';

const FREE_DELIVERY_OVER = 499; // display only; the server decides the fee

export default function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, removeItem } = useCart();

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDrawerOpen]);

  if (!drawerOpen) return null;
  const remaining = FREE_DELIVERY_OVER - cart.subtotal;
  const close = () => setDrawerOpen(false);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={close}>
      <aside
        role="dialog"
        aria-label="Your cart"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-sm flex-col bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <h2 className="font-bold">Your cart ({cart.itemCount})</h2>
          <button type="button" onClick={close} aria-label="Close cart" className="cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="bg-teal-50 px-4 py-2 text-xs text-teal-900">
          {remaining > 0 ? `Add ₹${remaining} more for free delivery` : 'You get free delivery'}
        </p>

        <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-4">
          {cart.items.map(({ product, quantity, lineTotal }) => (
            <li key={product.id} className="flex gap-3 py-3">
              <img src={product.imageUrl} alt="" className="h-14 w-16 rounded object-cover" />
              <div className="flex-1 text-sm">
                <p className="line-clamp-2 font-medium">{product.name}</p>
                <p className="text-xs text-slate-500">Qty {quantity}</p>
                <button
                  type="button"
                  onClick={() => removeItem(product.id)}
                  className="text-xs text-red-600 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
              <Price amount={lineTotal} className="text-sm" />
            </li>
          ))}
          {cart.items.length === 0 && (
            <li className="py-8 text-center text-sm text-slate-500">Your cart is empty</li>
          )}
        </ul>

        <div className="space-y-3 border-t border-slate-200 p-4">
          <div className="flex justify-between font-bold">
            <span>Subtotal</span>
            <Price amount={cart.subtotal} />
          </div>
          <Link to="/cart" onClick={close} className="block">
            <Button className="w-full">Go to checkout</Button>
          </Link>
        </div>
      </aside>
    </div>
  );
}
