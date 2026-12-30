import { useState } from 'react';
import { api } from '../../lib/api.js';
import { useAction } from '../../hooks/useAction.js';
import { Alert, Button, Field, Modal } from '../common/ui.jsx';

export default function RenameModal({ file, onClose, onRenamed }) {
  const dot = file.name.lastIndexOf('.');
  const extension = file.name.slice(dot);
  const [name, setName] = useState(file.name.slice(0, dot));
  const { busy, error, run } = useAction();

  function submit(e) {
    e.preventDefault();
    run(async () => {
      await api.put(`/files/${file.id}`, { name: name.trim() + extension });
      await onRenamed();
      onClose();
    });
  }

  return (
    <Modal title="Rename file" onClose={onClose}>
      <form onSubmit={submit}>
        <Alert error={error} />
        <Field label="Name" required maxLength={200 - extension.length} autoFocus value={name}
          onFocus={(e) => e.target.select()} onChange={(e) => setName(e.target.value)} hint="" />
        <p className="muted">The file type stays <strong>{extension}</strong></p>
        <Button busy={busy}>Rename</Button>
      </form>
    </Modal>
  );
}
