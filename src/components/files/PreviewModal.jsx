// Large viewer for one file, with its own header instead of the browser's PDF toolbar.
import { Download } from 'lucide-react';
import { dateTime, fileSize } from '../../lib/format.js';
import { Modal } from '../common/ui.jsx';
import FilePreview from './FilePreview.jsx';

export default function PreviewModal({ file, busy, onDownload, onClose }) {
  return (
    <Modal title={file.name} onClose={onClose} wide>
      <div className="viewer-bar">
        <span className="muted">{fileSize(file.size)} · uploaded {dateTime(file.createdAt)}</span>
        <button className="btn small" disabled={busy} onClick={onDownload}><Download size={14} /> Download</button>
      </div>
      <div className="viewer"><FilePreview file={file} /></div>
    </Modal>
  );
}
