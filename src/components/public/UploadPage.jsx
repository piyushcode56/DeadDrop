// Where someone sends files through a request link. No account needed.
// Choosing files only lists them; nothing is sent until the Upload button is pressed.
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { FilePlus, Lock, UploadCloud, X } from 'lucide-react';
import { dateTime, fileSize } from '../../lib/format.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useUpload } from '../../hooks/useUpload.js';
import { Alert, Spinner } from '../common/ui.jsx';
import ThemeToggle from '../common/ThemeToggle.jsx';
import UploadList from '../files/UploadList.jsx';

export default function UploadPage() {
  const { token } = useParams();
  const url = `/public/request/${encodeURIComponent(token)}`;
  const { data, error, reload } = useFetch(url);
  const uploads = useUpload(reload, { url });
  const [chosen, setChosen] = useState([]);

  const sent = uploads.items.some((item) => item.state === 'done');
  const tooMany = data && chosen.length > data.filesLeft;
  const count = `${chosen.length} ${chosen.length === 1 ? 'file' : 'files'}`;

  function choose(e) {
    const added = [...e.target.files]; // copy before clearing the input
    setChosen((list) => [...list, ...added]);
    e.target.value = '';
    uploads.clear();
  }

  function send() {
    uploads.upload(chosen);
    setChosen([]);
  }

  return (
    <div className="center-page">
      <ThemeToggle className="corner" />
      <div className="card narrow">
        <div className="brand"><span className="logo"><Lock size={17} /></span> DeadDrop</div>
        {/* The link closes itself when its last file arrives: that is not an error for the sender */}
        {error && !sent && <Alert error={error} />}
        {error && sent && !uploads.busy && <Alert done="Your files were sent. This link is now closed." />}
        {!error && !data && <Spinner />}
        {data && !error && (
          <>
            <h1 className="name">{data.title}</h1>
            <p className="muted">{data.owner} asked you for files · {data.filesLeft} more allowed · until {dateTime(data.expiresAt)}</p>
            <label className="btn ghost block">
              <FilePlus size={16} /> {chosen.length ? 'Add more files' : 'Choose files'}
              <input type="file" multiple hidden disabled={uploads.busy} onChange={choose} />
            </label>

            {chosen.length > 0 && (
              <>
                <ul className="picked">
                  {chosen.map((file, i) => (
                    <li key={i}>
                      <span className="name">{file.name}</span>
                      <small className="muted">{fileSize(file.size)}</small>
                      <button type="button" className="icon-btn" onClick={() => setChosen(chosen.filter((_, n) => n !== i))} aria-label={`Remove ${file.name}`}>
                        <X size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
                <Alert error={tooMany && `You can send ${data.filesLeft} more. Remove some files.`} />
              </>
            )}

            <button type="button" className="btn block" disabled={!chosen.length || tooMany || uploads.busy} onClick={send}>
              <UploadCloud size={16} /> {uploads.busy ? 'Uploading…' : chosen.length ? `Upload ${count}` : 'Upload'}
            </button>
          </>
        )}
        <UploadList items={uploads.items} busy={uploads.busy} onClear={uploads.clear} />
      </div>
    </div>
  );
}
