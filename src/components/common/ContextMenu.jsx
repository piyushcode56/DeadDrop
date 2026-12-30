// The right-click menu. It closes on any click elsewhere, Escape, scrolling or resizing.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export default function ContextMenu({ x, y, items, onClose }) {
  const menu = useRef(null);
  const [position, setPosition] = useState({ left: x, top: y });

  // Keep the whole menu on the screen
  useLayoutEffect(() => {
    const { width, height } = menu.current.getBoundingClientRect();
    setPosition({ left: Math.max(4, Math.min(x, window.innerWidth - width - 4)), top: Math.max(4, Math.min(y, window.innerHeight - height - 4)) });
    menu.current.querySelector('button:not(:disabled)')?.focus();
  }, [x, y]);

  useEffect(() => {
    const outside = (e) => !menu.current.contains(e.target) && onClose();
    const escape = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('mousedown', outside);
    window.addEventListener('keydown', escape);
    window.addEventListener('resize', onClose);
    window.addEventListener('scroll', onClose, true);
    return () => {
      window.removeEventListener('mousedown', outside);
      window.removeEventListener('keydown', escape);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('scroll', onClose, true);
    };
  }, [onClose]);

  return (
    <div className="menu" role="menu" ref={menu} style={position} onContextMenu={(e) => e.preventDefault()}>
      {items.map(({ label, Icon, run, disabled, red }) => (
        <button key={label} role="menuitem" className={red ? 'red' : ''} disabled={disabled} onClick={() => { onClose(); run(); }}>
          <Icon size={15} /> {label}
        </button>
      ))}
    </div>
  );
}
