import { api } from '../../lib/api.js';
import { useAction } from '../../hooks/useAction.js';

export default function VerifyBanner() {
  const { busy, error, done, run } = useAction();
  return (
    <div className="banner" role="status">
      <span>{error || done || 'Confirm your email to share files. Check your inbox for the link.'}</span>
      <button className="btn ghost small" disabled={busy} onClick={() => run(() => api.post('/auth/resend-verification'), 'A new link was sent.')}>
        Send again
      </button>
    </div>
  );
}
