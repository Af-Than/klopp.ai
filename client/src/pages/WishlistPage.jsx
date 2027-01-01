import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';

export default function WishlistPage({ onAddToCart, addingId }) {
  const { user } = useAuth();
  const { products } = useWishlist();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Wishlist</h1>
      {!user && (
        <p className="text-sm">
          <Link to="/login" className="font-semibold text-teal-800 underline">Log in</Link> to see your wishlist.
        </p>
      )}
      {user && products.length === 0 && <p className="text-sm text-slate-600">Nothing saved yet.</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p._id} product={p} onAddToCart={onAddToCart} adding={addingId === p._id} />
        ))}
      </div>
    </div>
  );
}
