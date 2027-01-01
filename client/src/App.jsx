import { useCallback, useState } from 'react';
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom';
import Header from './components/Header.jsx';
import CartPopup from './components/CartPopup.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { CartProvider, useCart } from './context/CartContext.jsx';
import HomePage from './pages/HomePage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import CartPage from './pages/CartPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import HelpPage from './pages/HelpPage.jsx';
import DealsPage from './pages/DealsPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import { WishlistProvider } from './context/WishlistContext.jsx';

function AppShell() {
  const { user, logout } = useAuth();
  const { cart, addToCart } = useCart();
  const navigate = useNavigate();

  const [addingId, setAddingId] = useState(null);
  const [popup, setPopup] = useState(null);

  // Stable, so background re-renders do not restart the popup timer.
  const closePopup = useCallback(() => setPopup(null), []);

  async function handleAddToCart(product, quantity = 1) {
    if (!user) {
      setPopup({
        status: 'error',
        productName: product.name,
        message: 'Please log in to add items to your cart.',
      });
      navigate('/login');
      return false;
    }

    setAddingId(product._id);
    setPopup({
      status: 'adding',
      productName: product.name,
      quantity,
    });
    try {
      const updated = await addToCart(product._id, quantity);
      setPopup({
        status: 'added',
        productName: product.name,
        quantity,
        cartCount: updated.itemCount ?? 0,
        subtotal: updated.subtotal ?? 0,
      });
      return true;
    } catch (err) {
      setPopup({
        status: 'error',
        productName: product.name,
        message: err.message,
      });
      return false;
    } finally {
      setAddingId(null);
    }
  }

  async function handleLogout() {
    await logout();
    setPopup(null);
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Header cartCount={cart.itemCount} user={user} onLogout={handleLogout} />
      <CartPopup popup={popup} onClose={closePopup} />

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
          <Route path="/deals" element={<DealsPage onAddToCart={handleAddToCart} addingId={addingId} />} />
          <Route path="/wishlist" element={<WishlistPage onAddToCart={handleAddToCart} addingId={addingId} />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/help" element={<HelpPage />} />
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
          <WishlistProvider>
            <AppShell />
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
