import ThemeToggle from '../common/ThemeToggle.jsx';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Link2, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field } from '../common/ui.jsx';

const FEATURES = [
  [ShieldCheck, 'Encrypted storage', 'Every file is encrypted before it is saved'],
  [Link2, 'Private share links', 'Add a password and a download limit'],
  [Clock, 'You stay in control', 'Set expiry, revoke anytime, see who downloaded'],
];

export default function AuthPage({ register }) {
  const { login } = useAuth();
  const { busy, error, run } = useAction();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }), required: true });
  const mismatch = register && form.confirm && form.confirm !== form.password;

  function submit(e) {
    e.preventDefault();
    run(async () => {
      if (register && form.password !== form.confirm) throw new Error('Passwords do not match');
      await login(register ? '/auth/register' : '/auth/login', form);
    });
  }

  return (
    <div className="center-page">
      <ThemeToggle className="corner" />
      <div className="auth">
        <aside className="hero">
          <div className="brand"><span className="logo"><Lock size={17} /></span> DeadDrop</div>
          <h2>Share files securely, on your terms.</h2>
          {FEATURES.map(([Icon, title, text]) => (
            <div className="feature" key={title}>
              <span><Icon size={16} /></span>
              <div><strong>{title}</strong><small>{text}</small></div>
            </div>
          ))}
        </aside>
        <form onSubmit={submit}>
          <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
          <p className="muted">{register ? 'It takes less than a minute.' : 'Log in to manage your files.'}</p>
          <Alert error={error} />
          {register && <Field label="Name" icon={User} placeholder="Your name" {...bind('name')} minLength={2} autoComplete="name" />}
          <Field label="Email" type="email" icon={Mail} placeholder="you@example.com" {...bind('email')} autoComplete="email" />
          <Field label="Password" type="password" icon={Lock} placeholder={register ? 'At least 8 characters' : 'Your password'}
            {...bind('password')} minLength={register ? 8 : 1} maxLength={72} autoComplete={register ? 'new-password' : 'current-password'} />
          {register && (
            <Field label="Confirm password" type="password" icon={Lock} placeholder="Type it again" {...bind('confirm')} maxLength={72}
              autoComplete="new-password" hint={mismatch ? 'Passwords do not match' : ''} />
          )}
          {!register && <p className="forgot"><Link to="/forgot">Forgot password?</Link></p>}
          <Button busy={busy} className="block">{register ? 'Sign up' : 'Log in'}</Button>
          <p className="muted switch">
            {register ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}
          </p>
        </form>
      </div>
    </div>
  );
}
