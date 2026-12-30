// Sends files one at a time and keeps the progress of each one
import { useState } from 'react';
import { api } from '../lib/api.js';

export function useUpload(onUploaded, { url = '/files', folderId } = {}) {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const update = (index, changes) => setItems((list) => list.map((item, i) => (i === index ? { ...item, ...changes } : item)));

  async function upload(files) {
    if (busy || !files.length) return;
    setBusy(true);
    setItems(files.map((file) => ({ name: file.name, size: file.size, percent: 0, state: 'waiting' })));

    for (const [index, file] of files.entries()) {
      const body = new FormData();
      if (folderId) body.append('folderId', folderId);
      body.append('file', file);
      update(index, { state: 'uploading' });
      try {
        await api.post(url, body, {
          onUploadProgress: (e) => update(index, { percent: Math.round((e.loaded / e.total) * 100) }),
        });
        update(index, { state: 'done', percent: 100 });
        onUploaded();
      } catch (err) {
        update(index, { state: 'failed', error: err.message });
      }
    }
    setBusy(false);
  }

  return { items, busy, upload, clear: () => setItems([]) };
}
