import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { api, setToken } from '../../lib/api.js';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field, Spinner } from '../common/ui.jsx';
import AuthCard from './AuthCard.jsx';

export default function ResetPassword() {
  const { token } = useParams();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const { busy, error, run } = useAction();
  const [link, setLink] = useState({ checking: true, error: '' });

  useEffect(() => {
    api
      .post('/auth/reset/check', { token })
      .then(() => setLink({ checking: false, error: '' }))
      .catch((err) => setLink({ checking: false, error: err.message }));
  }, [token]);
  const bind = (key) => ({ type: 'password', icon: Lock, required: true, minLength: 8, maxLength: 72, autoComplete: 'new-password',
    value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  function submit(e) {
    e.preventDefault();
    run(async () => {
      if (form.password !== form.confirm) throw new Error('Passwords do not match');
      await api.post('/auth/reset', { token, password: form.password });
      setToken(null); // old logins no longer work
      window.location.assign('/login');
    });
  }

  if (link.checking) return <AuthCard title="Checking your link"><Spinner /></AuthCard>;
  if (link.error) {
    return (
      <AuthCard title="Link not available">
        <Alert error={link.error} />
        <Link className="btn block" to="/forgot">Request a new link</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={submit}>
        <Alert error={error} />
        <Field label="New password" {...bind('password')} />
        <Field label="Confirm new password" {...bind('confirm')} />
        <Button busy={busy} className="block">Save password and log in</Button>
      </form>
    </AuthCard>
  );
}
