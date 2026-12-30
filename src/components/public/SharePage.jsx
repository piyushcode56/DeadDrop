// What a recipient sees when they open a share link.
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Download, KeyRound, Lock, Mail } from 'lucide-react';
import { api, saveDownload } from '../../lib/api.js';
import { dateTime, fileSize } from '../../lib/format.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field, Spinner } from '../common/ui.jsx';
import ThemeToggle from '../common/ThemeToggle.jsx';

export default function SharePage() {
  const { token } = useParams();
  const url = `/public/${encodeURIComponent(token)}`;
  const { data: file, error } = useFetch(url);
  const [form, setForm] = useState({ password: '', email: '', code: '' });
  const action = useAction();
  const sending = useAction();
  const bind = (key) => ({ value: form[key], required: true, onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const sendCode = () =>
    sending.run(() => api.post(`${url}/code`, { email: form.email }), 'If this address was invited, a code is on its way.');

  function submit(e) {
    e.preventDefault();
    action.run(() => saveDownload(api.post(`${url}/download`, form, { responseType: 'blob' }), file.name), 'Download started');
  }

  return (
    <div className="center-page">
      <ThemeToggle className="corner" />
      <div className="card narrow">
        <div className="brand"><span className="logo"><Lock size={17} /></span> DeadDrop</div>
        {error && <Alert error={error} />}
        {!error && !file && <Spinner />}
        {file && (
          <form onSubmit={submit}>
            <h1 className="name">{file.files.length === 1 ? file.name : `${file.files.length} files`}</h1>
            <p className="muted">{fileSize(file.size)} · shared by {file.owner}</p>
            {file.message && <blockquote>{file.message}</blockquote>}
            {file.files.length > 1 && <ul className="names">{file.files.map((f, i) => <li key={i}>{f.name} ({fileSize(f.size)})</li>)}</ul>}
            {file.expiresAt && <p className="muted">Available until {dateTime(file.expiresAt)}</p>}
            {file.downloadsLeft !== null && <p className="muted">Download limit: {file.downloadsLeft} left when you opened this page</p>}
            <Alert error={action.error || sending.error} done={action.done || sending.done} />
            {file.needsCode && (
              <>
                <Field label="Your email" icon={Mail} type="email" {...bind('email')} />
                <button type="button" className="btn ghost block" disabled={sending.busy || !form.email} onClick={sendCode}>Email me a code</button>
                <Field label="6 digit code" icon={KeyRound} inputMode="numeric" maxLength={6} autoComplete="one-time-code" {...bind('code')} />
              </>
            )}
            {file.needsPassword && <Field label="This link needs a password" icon={Lock} type="password" {...bind('password')} />}
            <Button busy={action.busy} className="block"><Download size={16} /> Download</Button>
          </form>
        )}
      </div>
    </div>
  );
}
