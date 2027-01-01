import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import Button from './Button.jsx';
import Price from './Price.jsx';
import { Deal, Rating } from './Deal.jsx';
import WishlistButton from './WishlistButton.jsx';

export default function ProductCard({ product, onAddToCart, adding = false }) {
  const inStock = product.stock > 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <div className="relative flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
      <WishlistButton productId={product._id} className="absolute right-2 top-2 z-10" />
      <Link
        to={`/products/${product._id}`}
        className="block aspect-[4/3] w-full overflow-hidden bg-slate-100"
      >
        <img
          src={
            product.imageUrl ||
            `https://placehold.co/600x450/f1f5f9/0f172a?text=${encodeURIComponent(
              product.name
            )}`
          }
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-200 hover:scale-105"
        />
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-xs font-medium uppercase tracking-wide text-teal-700">
          {product.category}
        </span>

        <Link
          to={`/products/${product._id}`}
          className="mt-1 line-clamp-2 min-h-[2.75rem] text-sm font-semibold text-slate-900 hover:text-teal-800"
        >
          {product.name}
        </Link>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <Price amount={product.price} className="text-lg" />
          {!inStock ? (
            <span className="text-xs font-medium text-red-600">Out of stock</span>
          ) : lowStock ? (
            <span className="text-xs font-medium text-amber-700">
              Only {product.stock} left
            </span>
          ) : (
            <span className="text-xs font-medium text-emerald-700">In stock</span>
          )}
        </div>

        <div className="mt-1 space-y-1">
          <Deal product={product} />
          <Rating product={product} />
        </div>

        <div className="mt-auto pt-3">
          <Button
            variant="primary"
            size="sm"
            className="w-full"
            disabled={!inStock || adding}
            onClick={() => onAddToCart?.(product)}
          >
            <ShoppingCart className="h-4 w-4" />
            {!inStock ? 'Out of stock' : adding ? 'Adding...' : 'Add to Cart'}
          </Button>
        </div>
      </div>
    </div>
  );
}
