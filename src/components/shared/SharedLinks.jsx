import { useState } from 'react';
import { api } from '../../lib/api.js';
import { dateTime, shareUrl } from '../../lib/format.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Modal, PageHeader, Table } from '../common/ui.jsx';
import CopyButton from '../common/CopyButton.jsx';
import QrCode from '../common/QrCode.jsx';
import UploadRequests from './UploadRequests.jsx';
import EditLinkModal from './EditLinkModal.jsx';

export default function SharedLinks() {
  const { data, error, reload } = useFetch('/links');
  const action = useAction();
  const [editing, setEditing] = useState(null);
  const [qr, setQr] = useState(null);

  function revoke(link) {
    if (!window.confirm(`Turn off this link to ${link.fileName}? This cannot be undone.`)) return;
    action.run(async () => {
      await api.post(`/links/${link.id}/revoke`);
      await reload();
    });
  }

  return (
    <>
      <PageHeader title="Shared links" subtitle="See every link you created and turn any of them off" />
      <div className="card">
        <Alert error={action.error} />
        <Table data={data} error={error} empty="Nothing shared yet. Use the share button on a file."
          headings={['File', 'Link', 'Protection', 'Expires', 'Downloads', 'Status', 'Actions']}
          row={(l) => (
            <tr key={l.id}>
              <td className="name">{l.fileName}</td>
              <td>#{l.id}</td>
              <td>{[l.hasPassword && 'Password', l.needsCode && 'Email code'].filter(Boolean).join(' + ') || 'None'}</td>
              <td>{dateTime(l.expiresAt)}</td>
              <td>{l.downloads}{l.maxDownloads ? ` / ${l.maxDownloads}` : ''}</td>
              <td><span className={`badge ${l.status === 'active' ? 'good' : ''}`}>{l.status}</span></td>
              <td className="actions">
                {l.status === 'active' && (
                  <>
                    <CopyButton className="small ghost" text={shareUrl(l.token)} />
                    <button className="btn small ghost" onClick={() => setQr(l)}>QR</button>
                  </>
                )}
                {l.status !== 'revoked' && (
                  <>
                    <button className="btn small ghost" onClick={() => setEditing(l)}>Edit</button>
                    <button className="btn small red" disabled={action.busy} onClick={() => revoke(l)}>Revoke</button>
                  </>
                )}
              </td>
            </tr>
          )}
        />
      </div>
      <UploadRequests />
      {qr && (
        <Modal title={`QR code for ${qr.fileName}`} onClose={() => setQr(null)}>
          <QrCode text={shareUrl(qr.token)} />
        </Modal>
      )}
      {editing && <EditLinkModal link={editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </>
  );
}
