import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { Spinner } from './components/common/ui.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import AuthPage from './components/auth/AuthPage.jsx';
import Explorer from './components/files/Explorer.jsx';
import SharedLinks from './components/shared/SharedLinks.jsx';
import AccessLogs from './components/logs/AccessLogs.jsx';
import Profile from './components/profile/Profile.jsx';
import Security from './components/settings/Security.jsx';
import ForgotPassword from './components/auth/ForgotPassword.jsx';
import ResetPassword from './components/auth/ResetPassword.jsx';
import VerifyEmail from './components/auth/VerifyEmail.jsx';
import UploadPage from './components/public/UploadPage.jsx';
import Admin from './components/admin/Admin.jsx';
import SharePage from './components/public/SharePage.jsx';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;

  return (
    <Routes>
      <Route path="/s/:token" element={<SharePage />} />
      <Route path="/u/:token" element={<UploadPage />} />
      <Route path="/forgot" element={<ForgotPassword />} />
      <Route path="/reset/:token" element={<ResetPassword />} />
      <Route path="/verify/:token" element={<VerifyEmail />} />
      {user ? (
        <Route element={<AppLayout />}>
          <Route path="/" element={<Explorer />} />
          <Route path="/shared" element={<SharedLinks />} />
          <Route path="/logs" element={<AccessLogs />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/security" element={<Security />} />
          {user.isAdmin && <Route path="/admin" element={<Admin />} />}
        </Route>
      ) : (
        <>
          <Route path="/login" element={<AuthPage key="login" />} />
          <Route path="/register" element={<AuthPage key="register" register />} />
        </>
      )}
      <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
    </Routes>
  );
}
