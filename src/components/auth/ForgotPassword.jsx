import { useState } from 'react';
import { Mail } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field } from '../common/ui.jsx';
import AuthCard from './AuthCard.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const { busy, error, done, run } = useAction();

  function submit(e) {
    e.preventDefault();
    run(() => api.post('/auth/forgot', { email }), 'If that account exists, a reset link is on its way.');
  }

  return (
    <AuthCard title="Forgot password">
      <p className="muted">Enter your email and we will send you a reset link.</p>
      <form onSubmit={submit}>
        <Alert error={error} done={done} />
        <Field label="Email" type="email" icon={Mail} required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Button busy={busy} className="block">Send reset link</Button>
      </form>
    </AuthCard>
  );
}
