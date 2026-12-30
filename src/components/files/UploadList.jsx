// A progress bar for each file being uploaded
import { CheckCircle2, LoaderCircle, XCircle } from 'lucide-react';
import { fileSize } from '../../lib/format.js';

// After the last byte is sent, the server still has to encrypt and save the file
function label(item) {
  if (item.state === 'waiting') return 'Waiting…';
  if (item.state === 'done') return 'Uploaded';
  if (item.state === 'failed') return item.error;
  return item.percent < 100 ? `${item.percent}%` : 'Encrypting…';
}

export default function UploadList({ items, busy, onClear }) {
  if (!items.length) return null;
  return (
    <ul className="uploads" aria-live="polite">
      {items.map((item, index) => (
        <li key={index} className={item.state}>
          <div className="row">
            {item.state === 'done' && <CheckCircle2 size={16} />}
            {item.state === 'failed' && <XCircle size={16} />}
            {item.state === 'uploading' && <LoaderCircle size={16} className="spin" />}
            <strong>{item.name}</strong>
            <small className="muted">{fileSize(item.size)}</small>
            <span>{label(item)}</span>
          </div>
          <progress max="100" value={item.percent} aria-label={`Upload progress of ${item.name}`} />
        </li>
      ))}
      {!busy && <button className="btn ghost small" onClick={onClear}>Clear</button>}
    </ul>
  );
}
