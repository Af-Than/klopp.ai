import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import Button from '../components/Button.jsx';
import { apiFetch } from '../lib/api.js';

export default function HomePage({ onAddToCart, addingId }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadProducts() {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/products?limit=48&sort=newest');
      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const byCategory = useMemo(() => {
    const groups = new Map();
    for (const p of products) {
      if (!groups.has(p.category)) groups.set(p.category, []);
      if (groups.get(p.category).length < 4) {
        groups.get(p.category).push(p);
      }
    }
    return Array.from(groups.entries());
  }, [products]);

  return (
    <div className="space-y-8">
      {/* Simple banner */}
      <section className="rounded-xl bg-gradient-to-r from-teal-900 to-teal-700 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              KLOPP Marketplace
            </p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              Practical goods for work, home, and study.
            </h1>
            <p className="mt-2 max-w-xl text-sm text-teal-100">
              Browse curated categories with transparent pricing in ₹ and live stock
              availability.
            </p>
          </div>
          <Link to="/products">
            <Button variant="primary" size="lg">
              Shop All Products
            </Button>
          </Link>
        </div>
      </section>

      {loading && (
        <div className="space-y-8">
          {[1, 2].map((row) => (
            <div key={row} className="space-y-3">
              <div className="h-6 w-40 animate-pulse rounded bg-slate-200" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((card) => (
                  <div
                    key={card}
                    className="h-80 animate-pulse rounded-lg border border-slate-200 bg-white"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={loadProducts}>
            Try Again
          </Button>
        </div>
      )}

      {!loading && !error && byCategory.length === 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No products available yet.
        </div>
      )}

      {!loading &&
        !error &&
        byCategory.map(([category, items]) => (
          <section key={category} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{category}</h2>
              <Link
                to={`/products?category=${encodeURIComponent(category)}`}
                className="text-sm font-medium text-teal-800 hover:underline"
              >
                See all →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  adding={addingId === product._id}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
