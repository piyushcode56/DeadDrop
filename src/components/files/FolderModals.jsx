// Create or rename a folder, and move files into one.
import { useState } from 'react';
import { api } from '../../lib/api.js';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field, Modal } from '../common/ui.jsx';

export function FolderModal({ folder, onClose, onSaved }) {
  const [name, setName] = useState(folder?.name || '');
  const { busy, error, run } = useAction();

  function submit(e) {
    e.preventDefault();
    run(async () => {
      if (folder) await api.put(`/folders/${folder.id}`, { name });
      else await api.post('/folders', { name });
      await onSaved();
      onClose();
    });
  }

  return (
    <Modal title={folder ? 'Rename folder' : 'New folder'} onClose={onClose}>
      <form onSubmit={submit}>
        <Alert error={error} />
        <Field label="Folder name" required maxLength={100} autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        <Button busy={busy}>{folder ? 'Rename' : 'Create'}</Button>
      </form>
    </Modal>
  );
}

export function MoveModal({ files, folders, onClose, onMoved }) {
  const [folderId, setFolderId] = useState('');
  const { busy, error, run } = useAction();

  function submit(e) {
    e.preventDefault();
    run(async () => {
      for (const file of files) await api.put(`/files/${file.id}`, { folderId: folderId || null });
      await onMoved();
      onClose();
    });
  }

  return (
    <Modal title={files.length === 1 ? `Move ${files[0].name}` : `Move ${files.length} files`} onClose={onClose}>
      <form onSubmit={submit}>
        <Alert error={error} />
        <label className="field">
          <span>Move to</span>
          <select className="input" value={folderId} onChange={(e) => setFolderId(e.target.value)}>
            <option value="">No folder</option>
            {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>
        <Button busy={busy}>Move</Button>
      </form>
    </Modal>
  );
}
