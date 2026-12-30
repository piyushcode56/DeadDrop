// Shows an image, PDF or text file without saving it.
import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { Alert, Spinner } from '../common/ui.jsx';

const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', pdf: 'application/pdf',
  txt: 'text/plain', csv: 'text/plain', md: 'text/plain' };
const typeOf = (name) => TYPES[name.split('.').pop().toLowerCase()];
export const canPreview = (name) => !!typeOf(name);

export default function FilePreview({ file }) {
  const [view, setView] = useState(null);
  const [error, setError] = useState('');
  const type = typeOf(file.name);

  useEffect(() => {
    let url;
    let closed = false;
    api
      .get(`/files/${file.id}/download?preview=1`, { responseType: 'blob' })
      .then(async ({ data }) => {
        // Text is shown as plain text, never as a web page
        if (type === 'text/plain') {
          const text = await data.slice(0, 100000).text();
          if (!closed) setView({ text });
        } else if (!closed) {
          url = URL.createObjectURL(new Blob([data], { type }));
          setView({ url });
        }
      })
      .catch((err) => setError(err.message));
    return () => {
      closed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file.id, type]);

  if (error) return <Alert error={error} />;
  if (!view) return <Spinner />;
  if (view.text !== undefined) return <pre className="preview">{view.text}</pre>;
  return type === 'application/pdf'
    ? <iframe className="preview" src={`${view.url}#toolbar=0&navpanes=0&view=FitH`} title={file.name} />
    : <img className="preview" src={view.url} alt={file.name} />;
}
