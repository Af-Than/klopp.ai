import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';

export default function WishlistButton({ productId, className = '' }) {
  const { user } = useAuth();
  const { has, toggle } = useWishlist();
  const navigate = useNavigate();
  const saved = has(productId);

  return (
    <button
      type="button"
      aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-pressed={saved}
      onClick={() => (user ? toggle(productId).catch((e) => alert(e.message)) : navigate('/login'))}
      className={`rounded-full border border-slate-200 bg-white p-2 shadow-xs cursor-pointer ${className}`}
    >
      <Heart className={`h-4 w-4 ${saved ? 'fill-red-500 text-red-500' : 'text-slate-500'}`} />
    </button>
  );
}
