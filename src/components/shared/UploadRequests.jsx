// Links that let other people send files to you
import { useState } from 'react';
import { api } from '../../lib/api.js';
import { dateTime } from '../../lib/format.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field, Table } from '../common/ui.jsx';
import CopyButton from '../common/CopyButton.jsx';

export default function UploadRequests() {
  const { data, error, reload } = useFetch('/requests');
  const [form, setForm] = useState({ title: '', days: 7, maxFiles: 10 });
  const action = useAction();
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }), required: true });
  const url = (token) => `${window.location.origin}/u/${token}`;

  function submit(e) {
    e.preventDefault();
    action.run(async () => {
      await api.post('/requests', form);
      setForm({ ...form, title: '' });
      await reload();
    }, 'Link created. Copy it from the table and send it.');
  }

  const stop = (id) => action.run(async () => { await api.post(`/requests/${id}/close`); await reload(); });

  return (
    <div className="card">
      <h2>Ask for files</h2>
      <p className="muted">Create a link that lets someone without an account upload files to your drive.</p>
      <Alert error={action.error} done={action.done} />
      <form className="inline" onSubmit={submit}>
        <Field label="What is it for?" minLength={2} maxLength={100} placeholder="e.g. Project documents" {...bind('title')} />
        <Field label="Valid for (days)" type="number" min={1} max={90} {...bind('days')} />
        <Field label="Most files" type="number" min={1} max={100} {...bind('maxFiles')} />
        <Button busy={action.busy}>Create link</Button>
      </form>
      <Table data={data} error={error} empty="No upload links yet." headings={['Title', 'Received', 'Expires', 'Status', 'Actions']}
        row={(r) => (
          <tr key={r.id}>
            <td className="name">{r.title}</td>
            <td>{r.fileCount} / {r.maxFiles}</td>
            <td>{dateTime(r.expiresAt)}</td>
            <td><span className={`badge ${r.open ? 'good' : ''}`}>{r.open ? 'open' : 'closed'}</span></td>
            <td className="actions">
              {!!r.open && (
                <>
                  <CopyButton className="small ghost" text={url(r.token)} />
                  <button className="btn small red" disabled={action.busy} onClick={() => stop(r.id)}>Close</button>
                </>
              )}
            </td>
          </tr>
        )}
      />
    </div>
  );
}
