import { useState } from 'react';
import { Calendar, Download, Lock } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field, Modal } from '../common/ui.jsx';

// The date input wants local time written as 2026-12-31T18:30
const toInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function EditLinkModal({ link, onClose, onSaved }) {
  const [form, setForm] = useState({ password: '', removePassword: false, expiresAt: toInput(link.expiresAt), maxDownloads: link.maxDownloads || '' });
  const { busy, error, run } = useAction();
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  function submit(e) {
    e.preventDefault();
    run(async () => {
      const expiresAt = form.expiresAt && new Date(form.expiresAt).toISOString();
      await api.put(`/links/${link.id}`, { ...form, expiresAt });
      await onSaved();
      onClose();
    });
  }

  return (
    <Modal title={`Edit link to ${link.fileName}`} onClose={onClose}>
      <form onSubmit={submit}>
        <Alert error={error} />
        {!form.removePassword && (
          <Field label={link.hasPassword ? 'New password (empty keeps the current one)' : 'Password (optional)'} icon={Lock} type="password"
            minLength={4} maxLength={72} autoComplete="new-password" {...bind('password')} />
        )}
        {link.hasPassword && (
          <label className="row field">
            <input type="checkbox" checked={form.removePassword} onChange={(e) => setForm({ ...form, removePassword: e.target.checked })} />
            Remove the password
          </label>
        )}
        <Field label="Expires at (empty means never)" icon={Calendar} type="datetime-local" {...bind('expiresAt')} />
        <Field label="Maximum downloads (empty means no limit)" icon={Download} type="number" min={1} max={1000000} {...bind('maxDownloads')} />
        <p className="muted">Downloaded {link.downloads} times so far.</p>
        <Button busy={busy}>Save changes</Button>
      </form>
    </Modal>
  );
}
