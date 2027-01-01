import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingCart } from 'lucide-react';
import Button from '../components/Button.jsx';
import Price from '../components/Price.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Reviews from '../components/Reviews.jsx';
import WishlistButton from '../components/WishlistButton.jsx';
import { Deal, Rating } from '../components/Deal.jsx';
import { apiFetch } from '../lib/api.js';

export default function ProductDetailPage({ onAddToCart, addingId }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [related, setRelated] = useState([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setQuantity(1);
    apiFetch(`/api/products/${id}`)
      .then((data) => {
        if (active) setProduct(data.product);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    setRelated([]);
    apiFetch(`/api/products/${id}/related`)
      .then((data) => {
        if (active) setRelated(data.products);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-6 rounded-lg border border-slate-200 bg-white p-6 lg:grid-cols-12">
        <div className="h-80 animate-pulse rounded-lg bg-slate-200 lg:col-span-5" />
        <div className="space-y-4 lg:col-span-4">
          <div className="h-6 w-3/4 animate-pulse rounded bg-slate-200" />
          <div className="h-24 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="h-56 animate-pulse rounded-lg bg-slate-200 lg:col-span-3" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-slate-900">
          {error || 'Product not found'}
        </p>
        <Link to="/products" className="mt-4 inline-block">
          <Button variant="outline" size="sm">
            Back to Products
          </Button>
        </Link>
      </div>
    );
  }

  const inStock = product.stock > 0;
  const maxQty = Math.min(product.stock, 5);

  async function handleBuyNow() {
    const ok = await onAddToCart(product, quantity);
    if (ok) navigate('/cart');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-slate-600">
        <Link to="/products" className="inline-flex items-center gap-1 hover:text-teal-800">
          <ArrowLeft className="h-3.5 w-3.5" />
          Products
        </Link>
        <span>/</span>
        <Link
          to={`/products?category=${encodeURIComponent(product.category)}`}
          className="hover:text-teal-800"
        >
          {product.category}
        </Link>
      </div>

      {/* Image left, details middle, buy box right */}
      <div className="grid grid-cols-1 gap-6 rounded-lg border border-slate-200 bg-white p-5 shadow-xs lg:grid-cols-12 lg:p-6">
        {/* Left: Image */}
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] overflow-hidden rounded-lg border border-slate-100 bg-slate-100">
            <img
              src={
                product.imageUrl ||
                `https://placehold.co/600x450/f1f5f9/0f172a?text=${encodeURIComponent(
                  product.name
                )}`
              }
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Middle: Details */}
        <div className="space-y-4 lg:col-span-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              {product.category}
            </span>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">{product.name}</h1>
            <div className="mt-2 flex items-center justify-between">
              <Rating product={product} />
              <WishlistButton productId={product._id} />
            </div>
          </div>

          <div className="border-y border-slate-100 py-3">
            <Price amount={product.price} className="text-2xl" />
            <Deal product={product} />
            <p className="mt-1 text-xs text-slate-500">Inclusive of all taxes</p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">About this item</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {product.description}
            </p>
          </div>
        </div>

        {/* Right: Buy box */}
        <div className="lg:col-span-3">
          <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <Price amount={product.price * quantity} className="text-xl" />

            <div>
              {inStock ? (
                <p className="text-sm font-semibold text-emerald-700">
                  In stock ({product.stock} available)
                </p>
              ) : (
                <p className="text-sm font-semibold text-red-600">Out of stock</p>
              )}
            </div>

            {inStock && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="detail-qty"
                  className="text-xs font-medium text-slate-700"
                >
                  Qty:
                </label>
                <select
                  id="detail-qty"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-teal-700 focus:outline-none"
                >
                  {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <Button
                variant="primary"
                className="w-full"
                disabled={!inStock || addingId === product._id}
                onClick={() => onAddToCart(product, quantity)}
              >
                <ShoppingCart className="h-4 w-4" />
                {addingId === product._id ? 'Adding...' : 'Add to Cart'}
              </Button>
              <Button
                variant="secondary"
                className="w-full"
                disabled={!inStock || addingId === product._id}
                onClick={handleBuyNow}
              >
                Buy Now
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Reviews
        key={product._id}
        productId={product._id}
        onSaved={() => apiFetch(`/api/products/${id}`).then((d) => setProduct(d.product))}
      />

      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Related products</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} onAddToCart={onAddToCart} adding={addingId === p._id} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
