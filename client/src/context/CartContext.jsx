import { createContext, useCallback, useContext, useEffect, useState } from 'react';

// Other open tabs listen here and reload their cart.
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('klopp-cart') : null;
const announce = () => channel?.postMessage('changed');
import { apiFetch } from '../lib/api.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

const EMPTY_CART = { items: [], itemCount: 0, subtotal: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshCart = useCallback(async ({ silent = false } = {}) => {
    if (!user) {
      setCart(EMPTY_CART);
      return;
    }
    if (!silent) setCartLoading(true);
    try {
      const data = await apiFetch('/api/cart');
      setCart(data);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setCartLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  // Keeps the cart live: other tabs, window focus, and stock or price changes.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') refreshCart({ silent: true });
    };
    const onMessage = () => refreshCart({ silent: true });
    channel?.addEventListener('message', onMessage);
    window.addEventListener('focus', refresh);
    const timer = setInterval(refresh, 20000);
    return () => {
      channel?.removeEventListener('message', onMessage);
      window.removeEventListener('focus', refresh);
      clearInterval(timer);
    };
  }, [refreshCart]);

  async function addToCart(productId, quantity = 1) {
    const data = await apiFetch('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    });
    setCart(data);
    announce();
    return data;
  }

  async function updateQuantity(productId, quantity) {
    const data = await apiFetch(`/api/cart/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    setCart(data);
    announce();
    return data;
  }

  async function removeItem(productId) {
    const data = await apiFetch(`/api/cart/items/${productId}`, {
      method: 'DELETE',
    });
    setCart(data);
    announce();
    return data;
  }

  function clearLocalCart() {
    setCart(EMPTY_CART);
    announce();
  }

  return (
    <CartContext.Provider
      value={{
        cart,
        cartLoading,
        drawerOpen,
        setDrawerOpen,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearLocalCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
