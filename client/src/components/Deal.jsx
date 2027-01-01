import Price from './Price.jsx';

export function discountPercent(product) {
  return product.mrp > product.price ? Math.round((1 - product.price / product.mrp) * 100) : 0;
}

export function Deal({ product }) {
  const off = discountPercent(product);
  if (!off) return null;
  return (
    <p className="text-xs text-slate-500">
      <span className="mr-1.5 rounded bg-red-600 px-1.5 py-0.5 font-bold text-white">{off}% off</span>
      M.R.P. <Price amount={product.mrp} className="!font-normal !text-slate-500 line-through" />
    </p>
  );
}

export function Rating({ product }) {
  if (!product.ratingCount) return <p className="text-xs text-slate-400">No reviews yet</p>;
  return (
    <p className="text-xs text-slate-600">
      <span className="text-amber-500">★</span> {product.ratingAvg} ({product.ratingCount})
    </p>
  );
}
