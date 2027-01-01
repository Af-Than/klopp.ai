import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/ProductCard.jsx';
import Button from '../components/Button.jsx';
import { apiFetch } from '../lib/api.js';

export default function ProductsPage({ onAddToCart, addingId }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'all';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'newest';

  const [priceMinInput, setPriceMinInput] = useState(minPrice);
  const [priceMaxInput, setPriceMaxInput] = useState(maxPrice);

  useEffect(() => {
    setPriceMinInput(minPrice);
    setPriceMaxInput(maxPrice);
  }, [minPrice, maxPrice]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (category && category !== 'all') params.set('category', category);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (sort) params.set('sort', sort);
        params.set('limit', '48');

        const data = await apiFetch(`/api/products?${params.toString()}`);
        if (active) {
          setProducts(data.products || []);
          setCategories(data.categories || []);
          setTotal(data.total ?? 0);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [q, category, minPrice, maxPrice, sort]);

  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  }

  function applyPriceFilter(e) {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (priceMinInput) next.set('minPrice', priceMinInput);
    else next.delete('minPrice');
    if (priceMaxInput) next.set('maxPrice', priceMaxInput);
    else next.delete('maxPrice');
    setSearchParams(next);
    setFiltersOpen(false);
  }

  function clearFilters() {
    setPriceMinInput('');
    setPriceMaxInput('');
    setSearchParams({});
    setFiltersOpen(false);
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Mobile filter toggle */}
      <div className="flex items-center justify-between lg:hidden">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setFiltersOpen((prev) => !prev)}
        >
          <SlidersHorizontal className="h-4 w-4" />
          {filtersOpen ? 'Hide Filters' : 'Filters'}
        </Button>
        <span className="text-xs text-slate-600">{total} results</span>
      </div>

      {/* Filter sidebar (collapsible on mobile) */}
      <aside
        className={`${
          filtersOpen ? 'block' : 'hidden'
        } w-full shrink-0 space-y-6 rounded-lg border border-slate-200 bg-white p-4 shadow-xs lg:block lg:w-64 lg:self-start`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900">
            Filters
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-teal-800 hover:underline cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="text-slate-400 hover:text-slate-700 lg:hidden cursor-pointer"
              aria-label="Close filters"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Category filter */}
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Category
          </h3>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => updateParam('category', 'all')}
              className={`block w-full rounded px-2.5 py-1.5 text-left text-sm cursor-pointer ${
                category === 'all'
                  ? 'bg-teal-50 font-semibold text-teal-900'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  updateParam('category', cat);
                  setFiltersOpen(false);
                }}
                className={`block w-full rounded px-2.5 py-1.5 text-left text-sm cursor-pointer ${
                  category === cat
                    ? 'bg-teal-50 font-semibold text-teal-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Price range filter */}
        <form onSubmit={applyPriceFilter} className="space-y-3 border-t border-slate-100 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Price (₹)
          </h3>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min"
              value={priceMinInput}
              onChange={(e) => setPriceMinInput(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-teal-700 focus:outline-none"
            />
            <span className="text-slate-400">–</span>
            <input
              type="number"
              min="0"
              placeholder="Max"
              value={priceMaxInput}
              onChange={(e) => setPriceMaxInput(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-teal-700 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" className="w-full">
            Apply Price
          </Button>
        </form>
      </aside>

      {/* Main results column */}
      <div className="flex-1 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="text-sm text-slate-700">
            {q ? (
              <>
                Results for <span className="font-semibold text-slate-900">"{q}"</span>
              </>
            ) : category !== 'all' ? (
              <span className="font-semibold text-slate-900">{category}</span>
            ) : (
              <span className="font-semibold text-slate-900">All Products</span>
            )}
            <span className="ml-2 text-xs text-slate-500">({total} items)</span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-medium text-slate-600">
              Sort by:
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-teal-700 focus:outline-none"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-lg border border-slate-200 bg-white"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
            <p className="text-base font-semibold text-slate-900">
              No products match your filters
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing your search or adjusting the price range.
            </p>
            <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
              Clear All Filters
            </Button>
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                adding={addingId === product._id}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
