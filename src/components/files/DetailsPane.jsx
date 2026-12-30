// The right-hand pane: preview and facts about the selected file
import { X } from 'lucide-react';
import { dateTime, fileSize } from '../../lib/format.js';
import { kindOf } from '../../lib/kinds.js';
import FilePreview, { canPreview } from './FilePreview.jsx';

export default function DetailsPane({ file, count, size, onClose }) {
  if (count > 1) {
    return (
      <aside className="details empty-pane">
        <div><h2>{count} files selected</h2><p className="muted">{fileSize(size)} in total</p></div>
      </aside>
    );
  }
  if (!file) return <aside className="details empty-pane"><p className="muted">Select a file to see its details.</p></aside>;
  const { Icon, color, label } = kindOf(file.name);

  return (
    <aside className="details">
      <button className="icon-btn close" onClick={onClose} aria-label="Close details"><X size={16} /></button>
      <div className="thumb">
        {canPreview(file.name) ? <FilePreview key={file.id} file={file} /> : <Icon size={56} color={color} />}
      </div>
      <h2 className="name">{file.name}</h2>
      <dl>
        <dt>Type</dt><dd>{label}</dd>
        <dt>Size</dt><dd>{fileSize(file.size)}</dd>
        <dt>Uploaded</dt><dd>{dateTime(file.createdAt)}</dd>
        <dt>Share links</dt><dd>{file.links}</dd>
      </dl>
    </aside>
  );
}
