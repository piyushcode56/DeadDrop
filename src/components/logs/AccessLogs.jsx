import { Download } from 'lucide-react';
import { api } from '../../lib/api.js';
import { downloadCsv } from '../../lib/download.js';
import { useAction } from '../../hooks/useAction.js';
import { dateTime } from '../../lib/format.js';
import { useFetch } from '../../hooks/useFetch.js';
import { Alert, Button, PageHeader, Table } from '../common/ui.jsx';

const ACTIONS = {
  view: 'Opened the link',
  download: 'Downloaded',
  wrong_password: 'Wrong password',
  blocked: 'Blocked (link not active)',
  owner_download: 'You downloaded',
  received: 'Received from an upload link',
};

export default function AccessLogs() {
  const { data, error, reload } = useFetch('/logs');
  const action = useAction();

  const exportCsv = () =>
    action.run(async () => {
      const { data: all } = await api.get('/logs?all=1');
      downloadCsv('deaddrop-activity.csv', [
        ['When', 'File', 'Link', 'Event', 'IP address', 'Device'],
        ...all.map((log) => [dateTime(log.createdAt), log.fileName, log.linkId ? `#${log.linkId}` : '', ACTIONS[log.action], log.ip, log.userAgent]),
      ]);
    });
  return (
    <>
      <PageHeader title="Access logs" subtitle="Who opened and downloaded your files (latest 200 events)">
        <div className="row">
          <button className="btn ghost" onClick={reload}>Refresh</button>
          <Button busy={action.busy} disabled={!data?.length} onClick={exportCsv}><Download size={14} /> Export CSV</Button>
        </div>
      </PageHeader>
      <div className="card">
        <Alert error={action.error} />
        <Table data={data} error={error} empty="No activity yet." headings={['When', 'File', 'Link', 'Event', 'IP address', 'Device']}
          row={(log) => (
            <tr key={log.id}>
              <td>{dateTime(log.createdAt)}</td>
              <td className="name">{log.fileName}</td>
              <td>{log.linkId ? `#${log.linkId}` : '—'}</td>
              <td><span className={`badge ${log.action === 'download' ? 'good' : ''}`}>{ACTIONS[log.action]}</span></td>
              <td>{log.ip}</td>
              <td className="clip" title={log.userAgent}>{log.userAgent}</td>
            </tr>
          )}
        />
      </div>
    </>
  );
}
