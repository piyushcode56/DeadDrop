// The small centred card used by the email pages.
import ThemeToggle from '../common/ThemeToggle.jsx';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';

export default function AuthCard({ title, children }) {
  return (
    <div className="center-page">
      <ThemeToggle className="corner" />
      <div className="card narrow">
        <div className="brand"><span className="logo"><Lock size={17} /></span> DeadDrop</div>
        <h1>{title}</h1>
        {children}
        <p className="switch"><Link to="/">Back to DeadDrop</Link></p>
      </div>
    </div>
  );
}
