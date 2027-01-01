import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  User,
  Package,
  LogIn,
  UserPlus,
  LayoutGrid,
  ChevronDown,
  LogOut,
} from 'lucide-react';

const DEFAULT_CATEGORIES = [
  'Books',
  'Electronics',
  'Fashion',
  'Home & Kitchen',
  'Sports & Fitness',
  'Stationery',
];

export default function Header({
  categories = DEFAULT_CATEGORIES,
  cartCount = 0,
  user = null,
  onLogout,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (location.pathname === '/products') {
      setQuery(searchParams.get('q') || '');
      setCategory(searchParams.get('category') || 'all');
    }
  }, [location.pathname, searchParams]);

  function handleSearch(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (category && category !== 'all') params.set('category', category);
    navigate(`/products${params.toString() ? `?${params.toString()}` : ''}`);
  }

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      {/* Main dark teal header */}
      <div className="bg-teal-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          {/* Brand wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2 rounded-md px-2 py-1 text-xl font-bold tracking-wider text-white hover:bg-teal-800/70"
          >
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />
            KLOPP
          </Link>

          {/* Wide search bar with category select */}
          <form
            onSubmit={handleSearch}
            className="order-3 flex w-full flex-1 overflow-hidden rounded-md bg-white text-slate-900 shadow-xs focus-within:ring-2 focus-within:ring-amber-500 md:order-2 md:w-auto"
          >
            <select
              aria-label="Search category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="hidden border-r border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none sm:block"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products on KLOPP..."
              className="w-full px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="flex items-center justify-center bg-amber-600 px-4 text-white transition-colors hover:bg-amber-700 cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Navigation buttons & account menu */}
          <nav className="order-2 ml-auto flex items-center gap-1.5 text-sm md:order-3 md:ml-0">
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-teal-50 transition-colors hover:bg-teal-800 hover:text-white"
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="hidden sm:inline">Browse</span>
            </Link>

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-teal-800/80 px-2.5 py-1.5 text-xs font-medium text-teal-50 transition-colors hover:bg-teal-800 cursor-pointer"
                >
                  <User className="h-4 w-4" />
                  <span className="max-w-24 truncate">{user.name}</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {menuOpen && (
                  <div
                    onMouseLeave={() => setMenuOpen(false)}
                    className="absolute right-0 mt-1.5 w-48 rounded-md border border-slate-200 bg-white py-1 text-slate-800 shadow-lg"
                  >
                    <div className="border-b border-slate-100 px-3 py-2">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                    </div>
                    <Link
                      to="/orders"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-slate-50"
                    >
                      <Package className="h-3.5 w-3.5 text-teal-700" />
                      My Orders
                    </Link>
                    <Link
                      to="/cart"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-slate-50"
                    >
                      <ShoppingCart className="h-3.5 w-3.5 text-teal-700" />
                      My Cart ({cartCount})
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout?.();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-teal-50 transition-colors hover:bg-teal-800 hover:text-white"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Login</span>
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1 rounded-md border border-teal-700 px-2.5 py-1.5 text-teal-50 transition-colors hover:bg-teal-800 hover:text-white"
                >
                  <UserPlus className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign Up</span>
                </Link>
              </>
            )}

            <Link
              to="/orders"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-teal-50 transition-colors hover:bg-teal-800 hover:text-white"
            >
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">Orders</span>
            </Link>

            <Link
              to="/cart"
              className="relative inline-flex items-center gap-1.5 rounded-md bg-teal-800 px-3 py-1.5 font-medium text-white transition-colors hover:bg-teal-700"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-600 px-1.5 py-0.5 text-xs font-bold leading-none text-white">
                {cartCount}
              </span>
            </Link>
          </nav>
        </div>
      </div>

      {/* Slim category bar */}
      <div className="bg-teal-800 text-teal-50">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 text-xs font-medium">
          <Link
            to="/deals"
            className="shrink-0 rounded px-2.5 py-1 font-bold text-amber-300 hover:bg-teal-700"
          >
            Offers
          </Link>
          <Link
            to="/wishlist"
            className="shrink-0 rounded px-2.5 py-1 hover:bg-teal-700"
          >
            Wishlist
          </Link>
          <Link
            to="/products"
            className="shrink-0 rounded px-2.5 py-1 transition-colors hover:bg-teal-700 hover:text-white"
          >
            All Products
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat}
              to={`/products?category=${encodeURIComponent(cat)}`}
              className="shrink-0 rounded px-2.5 py-1 transition-colors hover:bg-teal-700 hover:text-white"
            >
              {cat}
            </Link>
          ))}
          <Link
            to="/help"
            className="ml-auto shrink-0 rounded px-2.5 py-1 text-teal-100 transition-colors hover:bg-teal-700 hover:text-white"
          >
            Help &amp; Policies
          </Link>
        </div>
      </div>
    </header>
  );
}
