import { useState } from 'react';
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom';
import Header from './components/Header.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { CartProvider, useCart } from './context/CartContext.jsx';
import HomePage from './pages/HomePage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import CartPage from './pages/CartPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';

function AppShell() {
  const { user, logout } = useAuth();
  const { cart, addToCart } = useCart();
  const navigate = useNavigate();

  const [addingId, setAddingId] = useState(null);
  const [toast, setToast] = useState('');

  async function handleAddToCart(product, quantity = 1) {
    if (!user) {
      setToast('Please log in to add items to your cart.');
      navigate('/login');
      return false;
    }

    setAddingId(product._id);
    setToast('');
    try {
      await addToCart(product._id, quantity);
      setToast(`Added "${product.name}" to cart.`);
      return true;
    } catch (err) {
      setToast(err.message);
      return false;
    } finally {
      setAddingId(null);
    }
  }

  async function handleLogout() {
    await logout();
    setToast('You have been logged out.');
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Header cartCount={cart.itemCount} user={user} onLogout={handleLogout} />

      {toast && (
        <div className="mx-auto mt-4 max-w-7xl px-4">
          <div className="flex items-center justify-between rounded-md border border-teal-200 bg-teal-50 px-4 py-2 text-sm text-teal-900">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast('')}
              className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 pb-20">
        <Routes>
          <Route
            path="/"
            element={<HomePage onAddToCart={handleAddToCart} addingId={addingId} />}
          />
          <Route
            path="/products"
            element={<ProductsPage onAddToCart={handleAddToCart} addingId={addingId} />}
          />
          <Route
            path="/products/:id"
            element={
              <ProductDetailPage onAddToCart={handleAddToCart} addingId={addingId} />
            }
          />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
        </Routes>
      </main>

      {/* Reserved bottom-right slot for the Phase 3 AI assistant button */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-5 right-5 z-30"
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
