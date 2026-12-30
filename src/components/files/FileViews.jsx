// The same files as a list (table) or a grid of tiles
import { ArrowDown, ArrowUp, Star } from 'lucide-react';
import { dateTime, fileSize } from '../../lib/format.js';
import { kindOf } from '../../lib/kinds.js';
import { Table } from '../common/ui.jsx';
import FilePreview from './FilePreview.jsx';

// Mouse actions shared by both views
const handlers = (file, { ids, setIds, toggle, onOpen, onMenu }) => ({
  onClick: (e) => (e.ctrlKey || e.metaKey ? toggle(file.id) : setIds([file.id])),
  onDoubleClick: () => onOpen(file),
  onContextMenu: (e) => {
    e.preventDefault();
    if (!ids.includes(file.id)) setIds([file.id]);
    onMenu({ x: e.clientX, y: e.clientY });
  },
});

function Tick({ file, ids, toggle }) {
  return (
    <span className="tick" onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      <input type="checkbox" checked={ids.includes(file.id)} onChange={() => toggle(file.id)} aria-label={`Select ${file.name}`} />
    </span>
  );
}

export function FileGrid({ files, ...select }) {
  return (
    <ul className="grid">
      {files.map((file) => {
        const { Icon, color, id } = kindOf(file.name);
        return (
          <li key={file.id} className={select.ids.includes(file.id) ? 'selected' : ''} {...handlers(file, select)}>
            <Tick file={file} {...select} />
            {!!file.starred && <Star size={14} className="star" aria-label="Starred" />}
            <div className="picture">{id === 'images' ? <FilePreview file={file} /> : <Icon size={40} color={color} />}</div>
            <button className="file" title={file.name}>{file.name}</button>
            <small className="muted">{fileSize(file.size)}</small>
          </li>
        );
      })}
    </ul>
  );
}

export function FileTable({ files, error, empty, sort, onSort, pageTicked, togglePage, ...select }) {
  const heading = (by, label) => (
    <button className="sort" onClick={() => onSort(by)}>
      {label}
      {sort.by === by && (sort.down ? <ArrowDown size={13} aria-label="descending" /> : <ArrowUp size={13} aria-label="ascending" />)}
    </button>
  );

  return (
    <Table data={files} error={error} empty={empty}
      headings={[
        <input type="checkbox" checked={pageTicked} onChange={togglePage} aria-label="Select all files on this page" />,
        heading('name', 'Name'), heading('size', 'Size'), heading('createdAt', 'Uploaded'),
      ]}
      row={(file) => {
        const { Icon, color } = kindOf(file.name);
        return (
          <tr key={file.id} className={select.ids.includes(file.id) ? 'selected' : ''} {...handlers(file, select)}>
            <td className="tick"><Tick file={file} {...select} /></td>
            <td className="name">
              <button className="file" aria-pressed={select.ids.includes(file.id)}>
                <Icon size={17} color={color} /> {file.name}
                {!!file.starred && <Star size={13} className="star" aria-label="Starred" />}
              </button>
            </td>
            <td>{fileSize(file.size)}</td>
            <td>{dateTime(file.createdAt)}</td>
          </tr>
        );
      }}
    />
  );
}
