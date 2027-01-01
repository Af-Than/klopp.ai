import { useCallback, useEffect, useState } from 'react';
import Button from './Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../lib/api.js';

export default function Reviews({ productId, onSaved }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    apiFetch(`/api/products/${productId}/reviews`)
      .then((data) => setReviews(data.reviews))
      .catch((err) => setMessage(err.message));
  }, [productId]);

  useEffect(() => {
    setMessage('');
    setComment('');
    load();
  }, [load]);

  async function submit(e) {
    e.preventDefault();
    try {
      await apiFetch(`/api/products/${productId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      setMessage('Review saved.');
      load();
      onSaved?.();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold">Customer reviews</h2>

      {user && (
        <form onSubmit={submit} className="space-y-2 border-b border-slate-100 pb-4">
          <select
            aria-label="Rating"
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{'★'.repeat(n)}</option>
            ))}
          </select>
          <textarea
            value={comment}
            maxLength={1000}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience (after delivery)"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <Button type="submit" variant="secondary" size="sm">Submit review</Button>
          {message && <p className="text-xs text-slate-600">{message}</p>}
        </form>
      )}

      {reviews.length === 0 && <p className="text-sm text-slate-500">No reviews yet.</p>}
      {reviews.map((r) => (
        <div key={r._id} className="text-sm">
          <p className="font-medium">
            <span className="text-amber-500">{'★'.repeat(r.rating)}</span> {r.userName}
            <span className="ml-2 text-xs text-emerald-700">Verified buyer</span>
          </p>
          <p className="text-slate-700">{r.comment}</p>
        </div>
      ))}
    </section>
  );
}
