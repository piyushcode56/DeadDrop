// Several files as one ZIP, and tables as CSV. Both are built in the browser.
import { zip } from 'fflate';
import { api } from './api.js';

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Two files can have the same name: the second becomes "report (2).pdf"
function freeName(name, taken) {
  const dot = name.lastIndexOf('.');
  let result = name;
  for (let n = 2; result.toLowerCase() in taken; n++) result = `${name.slice(0, dot)} (${n})${name.slice(dot)}`;
  return result;
}

export async function downloadZip(files, onProgress) {
  const entries = {};
  const taken = {};
  for (const [i, file] of files.entries()) {
    onProgress(`Adding ${i + 1} of ${files.length} to the ZIP: ${file.name}`);
    const { data } = await api.get(`/files/${file.id}/download`, { responseType: 'blob' });
    const name = freeName(file.name, taken);
    taken[name.toLowerCase()] = true;
    entries[name] = new Uint8Array(await data.arrayBuffer());
  }
  onProgress('Making the ZIP…');
  const bytes = await new Promise((resolve, reject) => zip(entries, (err, result) => (err ? reject(err) : resolve(result))));
  save(new Blob([bytes], { type: 'application/zip' }), 'deaddrop-files.zip');
}

export function downloadCsv(name, rows) {
  // A cell starting with = + - @ would run as a formula in Excel, so it gets a leading quote mark
  const cell = (value) => {
    const text = String(value ?? '');
    return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
  };
  const csv = rows.map((row) => row.map(cell).join(',')).join('\r\n');
  save(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), name); // the first mark tells Excel it is UTF-8
}
