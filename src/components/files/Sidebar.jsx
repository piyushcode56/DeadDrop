// The left pane: views, file types, folders and storage
import { Files, Folder, FolderPlus, Pencil, Star, Trash2 } from 'lucide-react';
import { fileSize } from '../../lib/format.js';
import { KINDS, kindOf } from '../../lib/kinds.js';

// Which files belong to a view: 'all', 'starred', 'trash', a kind of file or 'folder:12'
export function inView(file, view) {
  if (view === 'trash') return !!file.deletedAt;
  if (file.deletedAt) return false;
  if (view === 'all') return true;
  if (view === 'starred') return !!file.starred;
  if (view.startsWith('folder:')) return file.folderId === Number(view.slice(7));
  return kindOf(file.name).id === view;
}

export default function Sidebar({ view, onView, files, folders, stats, onNewFolder, onRenameFolder, onDeleteFolder }) {
  const item = (id, label, Icon, color) => (
    <button key={id} className={view === id ? 'active' : ''} onClick={() => onView(id)}>
      <Icon size={16} color={color} /> {label}
      <span className="muted">{files.filter((f) => inView(f, id)).length}</span>
    </button>
  );
  const folder = folders.find((f) => view === `folder:${f.id}`);

  return (
    <nav className="tree" aria-label="Views and folders">
      {item('all', 'All files', Files)}
      {item('starred', 'Starred', Star)}
      {KINDS.map((k) => item(k.id, k.label, k.Icon, k.color))}
      <h3>Folders</h3>
      {folders.map((f) => item(`folder:${f.id}`, f.name, Folder, '#c99400'))}
      <button onClick={onNewFolder}><FolderPlus size={16} /> New folder</button>
      {folder && (
        <div className="row">
          <button onClick={() => onRenameFolder(folder)}><Pencil size={14} /> Rename</button>
          <button onClick={() => onDeleteFolder(folder)}><Trash2 size={14} /> Remove</button>
        </div>
      )}
      <h3>Other</h3>
      {item('trash', 'Trash', Trash2)}
      {stats && (
        <div className="space">
          <progress max={stats.limit} value={stats.bytes} aria-label="Storage used" />
          <small className="muted">{fileSize(stats.bytes)} of {fileSize(stats.limit)} used</small>
        </div>
      )}
    </nav>
  );
}
