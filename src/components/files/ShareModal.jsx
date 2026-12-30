import { useState } from 'react';
import { Calendar, Download, Lock, Mail, Users } from 'lucide-react';
import { api } from '../../lib/api.js';
import { shareUrl } from '../../lib/format.js';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field, Modal } from '../common/ui.jsx';
import QrCode from '../common/QrCode.jsx';
import CopyButton from '../common/CopyButton.jsx';

export default function ShareModal({ files, onClose, onShared }) {
  const [form, setForm] = useState({ password: '', expiresAt: '', maxDownloads: '', recipient: '', message: '', allowedEmails: '' });
  const [result, setResult] = useState(null);
  const { busy, error, run } = useAction();
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  function submit(e) {
    e.preventDefault();
    run(async () => {
      // The date input gives local time; the server wants an exact moment
      const expiresAt = form.expiresAt && new Date(form.expiresAt).toISOString();
      const { data } = await api.post('/links', { ...form, expiresAt, fileIds: files.map((f) => f.id) });
      setResult(data);
      onShared();
    });
  }

  return (
    <Modal title={files.length === 1 ? `Share ${files[0].name}` : `Share ${files.length} files with one link`} onClose={onClose}>
      {result ? (
        <>
          <Field label="Share link" readOnly value={shareUrl(result.token)} onFocus={(e) => e.target.select()} />
          {form.recipient && (
            <Alert done={result.emailed && `Emailed to ${form.recipient}`}
              error={!result.emailed && 'The email was not sent. Copy the link and send it yourself.'} />
          )}
          <CopyButton text={shareUrl(result.token)} />
          <QrCode text={shareUrl(result.token)} />
        </>
      ) : (
        <form onSubmit={submit}>
          <Alert error={error} />
          {files.length > 1 && <p className="muted">The recipient gets all the files as one ZIP.</p>}
          <Field label="Password (optional)" icon={Lock} type="password" minLength={4} maxLength={72} autoComplete="new-password" {...bind('password')} />
          <Field label="Expires at (optional)" icon={Calendar} type="datetime-local" {...bind('expiresAt')} />
          <Field label="Maximum downloads (optional)" icon={Download} type="number" min={1} max={1000000} {...bind('maxDownloads')} />
          <Field label="Only these people (optional, emails separated by commas)" icon={Users} {...bind('allowedEmails')} />
          <Field label="Email the link to (optional)" icon={Mail} type="email" {...bind('recipient')} />
          <label className="field">
            <span>Message (optional)</span>
            <textarea className="input" rows={2} maxLength={500} {...bind('message')} />
          </label>
          <Button busy={busy}>Create link</Button>
        </form>
      )}
    </Modal>
  );
}
