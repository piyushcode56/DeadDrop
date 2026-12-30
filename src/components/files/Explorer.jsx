// The home page: works like a file explorer. Click a file to select it, or tick several, then use the toolbar.
import { useCallback, useRef, useState } from 'react';
import { ArchiveRestore, Download, Eye, FileArchive, FolderInput, LayoutGrid, List, Pencil, RefreshCw, Search, Share2, Star, Trash2, Upload } from 'lucide-react';
import { api, saveDownload } from '../../lib/api.js';
import { downloadZip } from '../../lib/download.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAction } from '../../hooks/useAction.js';
import { useUpload } from '../../hooks/useUpload.js';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { Alert, Button, Modal } from '../common/ui.jsx';
import Pagination from '../common/Pagination.jsx';
import ContextMenu from '../common/ContextMenu.jsx';
import Sidebar, { inView } from './Sidebar.jsx';
import { FileGrid, FileTable } from './FileViews.jsx';
import { canPreview } from './FilePreview.jsx';
import PreviewModal from './PreviewModal.jsx';
import DetailsPane from './DetailsPane.jsx';
import ShareModal from './ShareModal.jsx';
import RenameModal from './RenameModal.jsx';
import { FolderModal, MoveModal } from './FolderModals.jsx';
import UploadList from './UploadList.jsx';

const SORTS = {
  name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }),
  size: (a, b) => a.size - b.size,
  createdAt: (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id,
};

export default function Explorer() {
  const files = useFetch('/files');
  const folders = useFetch('/folders');
  const stats = useFetch('/stats');
  const reload = () => Promise.all([files.reload(), folders.reload(), stats.reload()]);

  const [view, setView] = useState('all');
  const [layout, setLayout] = useState(localStorage.getItem('layout') || 'list');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState({ by: 'createdAt', down: true });
  const [ids, setIds] = useState([]); // the selected files
  const [dialog, setDialog] = useState(null); // { type, folder }
  const [menu, setMenu] = useState(null); // where the right-click menu is open
  const [progress, setProgress] = useState('');
  const [dragging, setDragging] = useState(false);
  const replaceInput = useRef(null);
  const action = useAction();
  const wide = useMediaQuery('(min-width: 901px)'); // room for the details pane
  const closeMenu = useCallback(() => setMenu(null), []);
  const uploads = useUpload(() => { setPage(1); reload(); }, { folderId: view.startsWith('folder:') ? view.slice(7) : null });

  const trash = view === 'trash';
  const all = files.data || [];
  const found = files.data?.filter((f) => inView(f, view) && f.name.toLowerCase().includes(search.toLowerCase()));
  found?.sort((a, b) => SORTS[sort.by](a, b) * (sort.down ? -1 : 1));
  const current = Math.min(page, Math.max(1, Math.ceil((found?.length || 0) / pageSize)));
  const shown = found?.slice((current - 1) * pageSize, current * pageSize);
  const chosen = all.filter((f) => ids.includes(f.id));
  const one = chosen.length === 1 ? chosen[0] : null;
  const many = chosen.length > 1;
  const pageTicked = !!shown?.length && shown.every((f) => ids.includes(f.id));

  const toggle = (id) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const togglePage = () => {
    const onPage = shown.map((f) => f.id);
    setIds(pageTicked ? ids.filter((id) => !onPage.includes(id)) : [...new Set([...ids, ...onPage])]);
  };
  const show = (change) => { change(); setPage(1); setIds([]); };
  const open = (type, extra) => setDialog({ type, ...extra });
  const close = () => setDialog(null);
  const preview = (file) => !trash && canPreview(file.name) && open('preview');

  // Does something for each selected file, one after another
  const each = (label, work) =>
    action.run(async () => {
      try {
        for (const [i, file] of chosen.entries()) {
          if (many) setProgress(`${label} ${i + 1} of ${chosen.length}: ${file.name}`);
          await work(file, i);
        }
      } finally {
        setProgress('');
      }
    });

  const download = () =>
    each('Downloading', async (file, i) => {
      await saveDownload(api.get(`/files/${file.id}/download`, { responseType: 'blob' }), file.name);
      if (i < chosen.length - 1) await new Promise((done) => setTimeout(done, 500));
    });
  const zip = () => action.run(async () => { try { await downloadZip(chosen, setProgress); } finally { setProgress(''); } });
  const star = async () => {
    const starred = !chosen.every((f) => f.starred);
    await each('Updating', (file) => api.put(`/files/${file.id}`, { starred }));
    await reload();
  };
  const restore = async () => {
    await each('Restoring', (file) => api.post(`/files/${file.id}/restore`));
    setIds([]);
    await reload();
  };
  const remove = async () => {
    await each('Deleting', (file) => api.delete(trash ? `/files/${file.id}/forever` : `/files/${file.id}`));
    setIds([]);
    close();
    await reload();
  };
  const replace = (e) => {
    const body = new FormData();
    body.append('file', e.target.files[0]);
    e.target.value = '';
    action.run(async () => {
      setProgress(`Replacing ${one.name}…`);
      try {
        await api.post(`/files/${one.id}/replace`, body);
        await reload();
      } finally {
        setProgress('');
      }
    });
  };
  const removeFolder = (folder) => {
    if (!window.confirm(`Remove the folder "${folder.name}"? Its files are kept.`)) return;
    action.run(async () => {
      await api.delete(`/folders/${folder.id}`);
      show(() => setView('all'));
      await reload();
    });
  };

  // One list for both the toolbar and the right-click menu
  const none = !chosen.length || action.busy;
  const actions = trash
    ? [
        { label: 'Restore', Icon: ArchiveRestore, run: restore, disabled: none },
        { label: 'Delete forever', Icon: Trash2, run: () => open('delete'), disabled: none, red: true },
      ]
    : [
        { label: 'Preview', Icon: Eye, run: () => open('preview'), disabled: !one || !canPreview(one.name) },
        { label: 'Download', Icon: Download, run: download, disabled: none },
        { label: 'ZIP', Icon: FileArchive, run: zip, disabled: none },
        { label: 'Share', Icon: Share2, run: () => open('share'), disabled: none },
        { label: chosen.length && chosen.every((f) => f.starred) ? 'Unstar' : 'Star', Icon: Star, run: star, disabled: none },
        { label: 'Move', Icon: FolderInput, run: () => open('move'), disabled: none },
        { label: 'Rename', Icon: Pencil, run: () => open('rename'), disabled: !one },
        { label: 'Replace', Icon: RefreshCw, run: () => replaceInput.current.click(), disabled: !one || action.busy },
        { label: 'Delete', Icon: Trash2, run: () => open('delete'), disabled: none, red: true },
      ];

  const select = { ids, setIds, toggle, onOpen: preview, onMenu: setMenu };
  const empty = trash ? 'The trash is empty.' : all.length ? 'No files here.' : 'No files yet. Drag files here or press Upload.';

  return (
    <div className="explorer">
      <div className="toolbar">
        {!trash && (
          <>
            <label className={`btn ${uploads.busy ? 'busy' : ''}`}>
              <Upload size={15} /> {uploads.busy ? 'Uploading…' : 'Upload'}
              <input type="file" multiple disabled={uploads.busy} onChange={(e) => { uploads.upload([...e.target.files]); e.target.value = ''; }} />
            </label>
            <span className="divider" />
          </>
        )}
        {actions.map(({ label, Icon, run, disabled, red }) => (
          <button key={label} className={`tool ${red ? 'red' : ''}`} disabled={disabled} onClick={run} title={label}>
            <Icon size={16} /><span>{label}</span>
          </button>
        ))}
        <input type="file" hidden ref={replaceInput} onChange={replace} accept={one ? `.${one.name.split('.').pop()}` : undefined} />
        <label className="finder">
          <Search size={15} />
          <input type="search" placeholder="Search files" value={search} onChange={(e) => show(() => setSearch(e.target.value))} />
        </label>
        <button className="icon-btn" title={layout === 'list' ? 'Grid view' : 'List view'} aria-label={layout === 'list' ? 'Grid view' : 'List view'}
          onClick={() => { const next = layout === 'list' ? 'grid' : 'list'; localStorage.setItem('layout', next); setLayout(next); }}>
          {layout === 'list' ? <LayoutGrid size={17} /> : <List size={17} />}
        </button>
      </div>

      <div className="panes">
        <Sidebar view={view} onView={(next) => show(() => setView(next))} files={all} folders={folders.data || []} stats={stats.data}
          onNewFolder={() => open('folder')} onRenameFolder={(folder) => open('folder', { folder })} onDeleteFolder={removeFolder} />

        <section className={`list ${dragging ? 'over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(!trash); }}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); if (!trash) uploads.upload([...e.dataTransfer.files]); }}>
          <Alert error={action.error || stats.error} />
          {trash && <p className="muted">Files are removed for good after 30 days. Until then they still use storage.</p>}
          {progress && <p className="alert info" role="status">{progress}</p>}
          <UploadList items={uploads.items} busy={uploads.busy} onClear={uploads.clear} />
          {layout === 'grid' && shown?.length ? (
            <FileGrid files={shown} {...select} />
          ) : (
            <FileTable files={shown} error={files.error} empty={empty} pageTicked={pageTicked} togglePage={togglePage} sort={sort}
              onSort={(by) => { setSort({ by, down: sort.by === by ? !sort.down : by !== 'name' }); setPage(1); }} {...select} />
          )}
          {found && (
            <Pagination page={current} pageSize={pageSize} total={found.length} onChange={setPage}
              onSizeChange={(size) => { setPageSize(size); setPage(1); }} />
          )}
        </section>

        {wide && <DetailsPane file={one} count={chosen.length} size={chosen.reduce((sum, f) => sum + f.size, 0)} onClose={() => setIds([])} />}
      </div>

      <footer className="statusbar">
        <span>{found?.length ?? 0} items</span>
        {chosen.length > 0 && <span>{chosen.length} selected</span>}
        <span className="right">{stats.data?.activeLinks ?? '…'} active links</span>
        <span>{stats.data?.downloads ?? '…'} downloads by others</span>
      </footer>

      {menu && chosen.length > 0 && <ContextMenu {...menu} items={actions} onClose={closeMenu} />}
      {dialog?.type === 'folder' && <FolderModal folder={dialog.folder} onClose={close} onSaved={reload} />}
      {dialog?.type === 'move' && chosen.length > 0 && <MoveModal files={chosen} folders={folders.data || []} onClose={close} onMoved={reload} />}
      {dialog?.type === 'share' && chosen.length > 0 && <ShareModal files={chosen} onClose={close} onShared={reload} />}
      {dialog?.type === 'preview' && one && <PreviewModal file={one} busy={action.busy} onDownload={download} onClose={close} />}
      {dialog?.type === 'rename' && one && <RenameModal file={one} onClose={close} onRenamed={reload} />}
      {dialog?.type === 'delete' && chosen.length > 0 && (
        <Modal title={trash ? 'Delete forever?' : 'Move to trash?'} onClose={close}>
          <p>
            <strong>{many ? `${chosen.length} files` : chosen[0].name}</strong>{' '}
            {trash ? 'will be removed for good.' : 'can be restored from the trash for 30 days. Share links pause meanwhile.'}
          </p>
          {many && <ul className="names">{chosen.map((f) => <li key={f.id}>{f.name}</li>)}</ul>}
          <div className="row end">
            <Button className="ghost" onClick={close}>Cancel</Button>
            <Button busy={action.busy} className="red" onClick={remove}>{trash ? 'Delete forever' : 'Delete'}</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
