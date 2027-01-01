import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.js';
import { useAuth } from './AuthContext.jsx';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let active = true;
    setProducts([]);
    if (user) {
      apiFetch('/api/wishlist')
        .then((data) => active && setProducts(data.products))
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [user]);

  const has = (id) => products.some((p) => p._id === id);

  async function toggle(id) {
    const data = await apiFetch(`/api/wishlist/${id}`, { method: has(id) ? 'DELETE' : 'PUT' });
    setProducts(data.products);
  }

  return (
    <WishlistContext.Provider value={{ products, has, toggle }}>{children}</WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);
