import { useState } from 'react';
import { Mail, User } from 'lucide-react';
import { api } from '../../lib/api.js';
import { dateTime } from '../../lib/format.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field, PageHeader } from '../common/ui.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const { busy, error, done, run } = useAction();

  function submit(e) {
    e.preventDefault();
    run(async () => setUser((await api.put('/auth/profile', { name, email })).data), 'Profile saved');
  }

  return (
    <>
      <PageHeader title="Profile" subtitle="Your name and email address" />
      <form className="card narrow" onSubmit={submit}>
        <Alert error={error} done={done} />
        <Field label="Name" icon={User} required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Email" icon={Mail} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <p className="muted">Member since {dateTime(user.createdAt)}</p>
        <Button busy={busy}>Save changes</Button>
      </form>
    </>
  );
}
