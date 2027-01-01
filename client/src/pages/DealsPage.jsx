import { useEffect, useState } from 'react';
import ProductCard from '../components/ProductCard.jsx';
import { apiFetch } from '../lib/api.js';

export default function DealsPage({ onAddToCart, addingId }) {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('Loading deals...');

  useEffect(() => {
    apiFetch('/api/products?deals=true&limit=48')
      .then((data) => {
        setProducts(data.products);
        setStatus(data.products.length ? '' : 'No deals right now.');
      })
      .catch((err) => setStatus(err.message));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Offers</h1>
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
        <p><b>KLOPP10</b>: 10% off orders of ₹999 or more (max ₹500)</p>
        <p><b>WELCOME100</b>: ₹100 off your first order of ₹499 or more</p>
      </div>
      {status && <p className="text-sm text-slate-600">{status}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p._id} product={p} onAddToCart={onAddToCart} adding={addingId === p._id} />
        ))}
      </div>
    </div>
  );
}
