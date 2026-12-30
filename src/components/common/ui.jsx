// Small pieces used on many pages.
import { useEffect, useId, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';

export const Spinner = () => <div className="spinner" role="status" aria-label="Loading" />;

export function Alert({ error, done }) {
  if (error) return <p className="alert error" role="alert">{error}</p>;
  if (done) return <p className="alert success" role="status">{done}</p>;
  return null;
}

export function Button({ busy, children, className = '', ...props }) {
  return (
    <button {...props} className={`btn ${className}`} disabled={busy || props.disabled}>
      {busy ? 'Please wait…' : children}
    </button>
  );
}

// A labelled input. Password fields get an eye button to show what was typed.
export function Field({ label, icon: Icon, type = 'text', hint, ...props }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const secret = type === 'password';

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="control">
        {Icon && <Icon size={16} />}
        <input id={id} type={secret && show ? 'text' : type} {...props} />
        {secret && (
          <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {hint && <small className="hint">{hint}</small>}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
      </div>
      {children}
    </header>
  );
}

export function Modal({ title, onClose, wide, children }) {
  useEffect(() => {
    const escape = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose]);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal card ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="row between">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Shows a spinner, an error, an "empty" text or the table, depending on the data
export function Table({ data, error, empty, headings, row }) {
  if (error) return <Alert error={error} />;
  if (!data) return <Spinner />;
  if (!data.length) return <p className="empty">{empty}</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{headings.map((h, i) => <th key={i}>{h}</th>)}</tr>
        </thead>
        <tbody>{data.map(row)}</tbody>
      </table>
    </div>
  );
}
