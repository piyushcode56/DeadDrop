// Asks for a click, so that mail scanners opening the link do not use it up.
import { useParams } from 'react-router-dom';
import { api, getToken } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button } from '../common/ui.jsx';
import AuthCard from './AuthCard.jsx';

export default function VerifyEmail() {
  const { token } = useParams();
  const { setUser } = useAuth();
  const { busy, error, done, run } = useAction();

  const confirm = () =>
    run(async () => {
      await api.post('/auth/verify', { token });
      if (getToken()) setUser((await api.get('/auth/me')).data);
    }, 'Your email is confirmed.');

  return (
    <AuthCard title="Confirm your email">
      <Alert error={error} done={done} />
      {!done && <Button busy={busy} className="block" onClick={confirm}>Confirm email</Button>}
    </AuthCard>
  );
}
