import { useState } from 'react';
import { Copy } from 'lucide-react';

export default function CopyButton({ text, className = '' }) {
  const [label, setLabel] = useState('Copy link');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setLabel('Copied');
    } catch {
      window.prompt('Copy this link', text); // clipboard is blocked on plain http
    }
    setTimeout(() => setLabel('Copy link'), 1500);
  }

  return <button type="button" className={`btn ${className}`} onClick={copy}><Copy size={14} /> {label}</button>;
}
