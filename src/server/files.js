// Uploads and encrypted storage. Files are AES-256-GCM encrypted (iv + tag + data) and kept in the database.
import fs from 'fs/promises';
import path from 'path';
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'crypto';
import multer from 'multer';
import { query } from './db.js';
import { HttpError } from './middleware.js';

// Small pieces fit within MySQL's packet limit (only 1 MB in XAMPP)
const CHUNK = 512 * 1024;
// Where earlier versions kept the files
const OLD_DIR = path.resolve('uploads');

const ALLOWED = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf', 'txt', 'csv', 'md', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'mp3', 'mp4'];
const key = () => Buffer.from(process.env.FILE_KEY, 'hex');

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: (Number(process.env.MAX_FILE_MB) || 10) * 1024 * 1024, files: 1 },
  defParamCharset: 'utf8', // keeps non-English file names readable
  fileFilter: (req, file, done) =>
    ALLOWED.includes(path.extname(file.originalname).slice(1).toLowerCase())
      ? done(null, true)
      : done(new HttpError(400, `Allowed file types: ${ALLOWED.join(', ')}`)),
}).single('file');

async function saveChunks(name, bytes) {
  try {
    for (let seq = 0; seq * CHUNK < bytes.length; seq++) {
      await query('INSERT INTO file_chunks (name, seq, data) VALUES (?, ?, ?)', [name, seq, bytes.subarray(seq * CHUNK, (seq + 1) * CHUNK)]);
    }
  } catch (err) {
    await query('DELETE FROM file_chunks WHERE name = ?', [name]); // never leave half a file
    throw err;
  }
}

export async function saveEncrypted(buffer) {
  const name = randomUUID();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(buffer), cipher.final()]);
  await saveChunks(name, Buffer.concat([iv, cipher.getAuthTag(), data]));
  return name;
}

export async function readDecrypted(name) {
  const rows = await query('SELECT data FROM file_chunks WHERE name = ? ORDER BY seq', [name]);
  if (!rows.length) throw new HttpError(404, 'The file contents are missing');
  const stored = Buffer.concat(rows.map((row) => row.data));
  const decipher = createDecipheriv('aes-256-gcm', key(), stored.subarray(0, 12));
  decipher.setAuthTag(stored.subarray(12, 28)); // fails if the stored data was changed
  return Buffer.concat([decipher.update(stored.subarray(28)), decipher.final()]);
}

export async function removeStored(name) {
  await query('DELETE FROM file_chunks WHERE name = ?', [name]);
  await fs.rm(path.join(OLD_DIR, path.basename(name)), { force: true });
}

// Copies files saved on disk by an earlier version into the database. The disk copies are left alone.
export async function moveDiskFiles() {
  const missing = await query('SELECT stored_name FROM files f WHERE NOT EXISTS (SELECT 1 FROM file_chunks c WHERE c.name = f.stored_name)');
  let moved = 0;
  for (const { stored_name: name } of missing) {
    const bytes = await fs.readFile(path.join(OLD_DIR, path.basename(name))).catch(() => null);
    if (!bytes) console.warn(`Stored file ${name} was not found in uploads/`);
    else {
      await saveChunks(name, bytes);
      moved += 1;
    }
  }
  if (moved) console.log(`Copied ${moved} files from uploads/ into the database`);
}

// Always a download, never shown inside the browser
export function sendFile(res, fileName, buffer) {
  res.attachment(fileName);
  res.set({ 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.send(buffer);
}
