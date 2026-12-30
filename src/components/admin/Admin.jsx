import { api } from '../../lib/api.js';
import { fileSize } from '../../lib/format.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAction } from '../../hooks/useAction.js';
import { Alert, PageHeader, Spinner, Table } from '../common/ui.jsx';
import ActivityChart from './ActivityChart.jsx';

export default function Admin() {
  const users = useFetch('/admin/users');
  const chart = useFetch('/admin/chart');
  const action = useAction();
  const change = (work) => action.run(async () => { await work(); await users.reload(); });

  function setLimit(user) {
    const value = window.prompt(`Storage for ${user.name} in MB (empty = default)`, Math.round(user.limit / 1024 / 1024));
    if (value !== null) change(() => api.put(`/admin/users/${user.id}`, { storageMb: value.trim() }));
  }
  function remove(user) {
    if (window.confirm(`Delete ${user.email} and all their files? This cannot be undone.`)) change(() => api.delete(`/admin/users/${user.id}`));
  }

  return (
    <>
      <PageHeader title="Admin" subtitle="Users, storage and activity. File contents stay private." />
      <div className="card">
        <h2>Uploads and downloads</h2>
        {chart.error ? <Alert error={chart.error} /> : chart.data ? <ActivityChart days={chart.data} /> : <Spinner />}
      </div>
      <div className="card">
        <h2>Users</h2>
        <Alert error={action.error} />
        <Table data={users.data} error={users.error} empty="No users." headings={['Name', 'Email', 'Files', 'Storage', 'Status', 'Actions']}
          row={(u) => (
            <tr key={u.id}>
              <td className="name">{u.name}{u.self && ' (you)'}</td>
              <td>{u.email}</td>
              <td>{u.files}</td>
              <td>{fileSize(u.used)} of {fileSize(u.limit)}</td>
              <td><span className={`badge ${u.blocked ? '' : 'good'}`}>{u.blocked ? 'blocked' : 'active'}</span></td>
              <td className="actions">
                <button className="btn small ghost" disabled={action.busy} onClick={() => setLimit(u)}>Storage</button>
                {!u.self && (
                  <>
                    <button className="btn small ghost" disabled={action.busy} onClick={() => change(() => api.put(`/admin/users/${u.id}`, { blocked: !u.blocked }))}>
                      {u.blocked ? 'Unblock' : 'Block'}
                    </button>
                    <button className="btn small red" disabled={action.busy} onClick={() => remove(u)}>Delete</button>
                  </>
                )}
              </td>
            </tr>
          )}
        />
      </div>
    </>
  );
}
