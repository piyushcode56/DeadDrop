// Switches between light and dark. The choice is remembered in the browser.
import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle({ className = '' }) {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');

  function toggle() {
    const theme = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
    setDark(!dark);
  }

  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button type="button" className={`icon-btn ${className}`} onClick={toggle} title={label} aria-label={label}>
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
