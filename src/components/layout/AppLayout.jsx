import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ChartColumn, History, HardDrive, Link2, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button, Modal } from '../common/ui.jsx';
import ThemeToggle from '../common/ThemeToggle.jsx';
import VerifyBanner from './VerifyBanner.jsx';

const LINKS = [
  ['/', 'My drive', HardDrive],
  ['/shared', 'Shared links', Link2],
  ['/logs', 'Activity', History],
  ['/security', 'Security', ShieldCheck],
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [asking, setAsking] = useState(false);
  return (
    <div className="window">
      <header className="titlebar">
        <Link to="/" className="brand" title="Go to dashboard"><span className="logo"><Lock size={14} /></span> DeadDrop</Link>
        <nav>
          {[...LINKS, ...(user.isAdmin ? [['/admin', 'Admin', ChartColumn]] : [])].map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} title={label}><Icon size={15} /><span>{label}</span></NavLink>
          ))}
        </nav>
        <NavLink to="/profile" className="user" title={`Profile: ${user.email}`}>
          <span className="avatar">{user.name[0].toUpperCase()}</span>
          <span>{user.name}</span>
        </NavLink>
        <ThemeToggle />
        <button className="icon-btn" onClick={() => setAsking(true)} title="Log out" aria-label="Log out"><LogOut size={16} /></button>
      </header>
      {!user.emailVerified && <VerifyBanner />}
      <main className="main"><Outlet /></main>
      {asking && (
        <Modal title="Log out?" onClose={() => setAsking(false)}>
          <p>Are you sure you want to log out of DeadDrop?</p>
          <div className="row end">
            <Button className="ghost" onClick={() => setAsking(false)}>Cancel</Button>
            <Button onClick={logout}>Log out</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
