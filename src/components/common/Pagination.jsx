import { ChevronLeft, ChevronRight } from 'lucide-react';

const SIZES = [10, 25, 50, 100];

export default function Pagination({ page, pageSize, total, onChange, onSizeChange }) {
  const pages = Math.ceil(total / pageSize);
  if (total <= SIZES[0]) return null; // everything fits on one page at any size

  // The first page, the last page and the ones next to the current page; "…" stands for the rest
  const numbers = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) numbers.push(n);
    else if (numbers.at(-1) !== '…') numbers.push('…');
  }

  return (
    <nav className="pagination" aria-label="Pages">
      <label className="page-size muted">
        Show
        <select value={pageSize} onChange={(e) => onSizeChange(Number(e.target.value))}>
          {SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
        files
      </label>
      <span className="muted count">Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</span>
      <button className="page" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
      {numbers.map((n, i) =>
        n === '…' ? <span key={`gap-${i}`} className="muted">…</span> : (
          <button key={n} className={`page ${n === page ? 'active' : ''}`} aria-current={n === page ? 'page' : undefined} onClick={() => onChange(n)}>{n}</button>
        )
      )}
      <button className="page" disabled={page === pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
    </nav>
  );
}
