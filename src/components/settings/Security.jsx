import { useState } from 'react';
import { Lock } from 'lucide-react';
import { api, setToken } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field, PageHeader } from '../common/ui.jsx';

const EMPTY = { currentPassword: '', newPassword: '', confirm: '' };

export default function Security() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const password = useAction();
  const notify = useAction();
  const mismatch = form.confirm && form.confirm !== form.newPassword;
  const bind = (key) => ({ type: 'password', icon: Lock, required: true, maxLength: 72, value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  function changePassword(e) {
    e.preventDefault();
    if (form.newPassword !== form.confirm) return;
    password.run(async () => {
      setToken((await api.put('/auth/password', form)).data.token);
      setForm(EMPTY);
    }, 'Password changed. Other devices were logged out.');
  }

  const toggle = (e) => {
    const notifyDownloads = e.target.checked;
    notify.run(async () => setUser((await api.put('/auth/notifications', { notifyDownloads })).data));
  };

  return (
    <>
      <PageHeader title="Security settings" subtitle="Password and email alerts" />
      <div className="columns">
      <form className="card narrow" onSubmit={changePassword}>
        <h2>Change password</h2>
        <Alert error={password.error} done={password.done} />
        <Field label="Current password" autoComplete="current-password" {...bind('currentPassword')} />
        <Field label="New password" autoComplete="new-password" minLength={8} {...bind('newPassword')} />
        <Field label="Confirm new password" autoComplete="new-password" {...bind('confirm')} hint={mismatch ? 'Passwords do not match' : ''} />
        <Button busy={password.busy}>Change password</Button>
      </form>
      <div className="card narrow">
        <h2>Notifications</h2>
        <Alert error={notify.error} />
        <label className="row">
          <input type="checkbox" checked={user.notifyDownloads} disabled={notify.busy} onChange={toggle} />
          Email me when someone downloads my file
        </label>
      </div>
      </div>
    </>
  );
}
