import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/Button.jsx';
import { apiFetch } from '../lib/api.js';

function parsePolicySections(markdown) {
  const lines = markdown.split(/\r?\n/);
  const sections = [];
  let current = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('# ')) continue;
    if (line.startsWith('## ')) {
      current = { title: line.slice(3).trim(), items: [] };
      sections.push(current);
    } else if (current) {
      current.items.push(line.replace(/^- /, ''));
    }
  }

  return sections;
}

function renderBoldText(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-teal-900">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export default function HelpPage() {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadPolicies() {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/policies');
      setContent(data.content || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPolicies();
  }, []);

  const sections = useMemo(() => parsePolicySections(content), [content]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Help &amp; Store Policies</h1>
          <p className="mt-1 text-sm text-slate-600">
            Delivery, cancellation, return, coupon, and order limit rules on KLOPP.
          </p>
        </div>
        <Link to="/orders">
          <Button variant="outline" size="sm">
            My Orders
          </Button>
        </Link>
      </div>

      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-lg border border-slate-200 bg-white" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={loadPolicies}>
            Try Again
          </Button>
        </div>
      )}

      {!loading && !error && sections.length === 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No policies available.
        </div>
      )}

      {!loading &&
        !error &&
        sections.map((section) => (
          <section
            key={section.title}
            className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs"
          >
            <h2 className="text-lg font-bold text-teal-900">{section.title}</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-700">
              {section.items.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                  <span>{renderBoldText(item)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}
