const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export default function Price({ amount, className = '' }) {
  const value = Number(amount) || 0;
  return (
    <span className={`font-semibold text-slate-900 ${className}`}>
      ₹{inrFormatter.format(value)}
    </span>
  );
}
