// A user's own files. Every query includes user_id, so nobody can reach another user's file.
import express from 'express';
import path from 'path';
import { query, queryOne } from '../db.js';
import { requireUser } from '../auth.js';
import { readDecrypted, sendFile, upload } from '../files.js';
import { HttpError, text } from '../middleware.js';
import { addLog } from '../logs.js';
import { addFile, deleteForever, replaceFile } from '../store.js';

export const fileRoutes = express.Router();
fileRoutes.use(requireUser);

async function ownFile(req) {
  const file = await queryOne('SELECT * FROM files WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!file) throw new HttpError(404, 'File not found');
  return file;
}

// Empty means "not in a folder"
async function ownFolder(req, id) {
  if (!id) return null;
  const folder = await queryOne('SELECT id FROM folders WHERE id = ? AND user_id = ?', [id, req.user.id]);
  if (!folder) throw new HttpError(404, 'Folder not found');
  return folder.id;
}

const ending = (name) => path.extname(name).toLowerCase();

fileRoutes.get('/', async (req, res) => {
  res.json(
    await query(
      `SELECT f.id, f.original_name AS name, f.size, f.created_at AS createdAt, f.folder_id AS folderId,
         f.starred, f.deleted_at AS deletedAt,
         (SELECT COUNT(*) FROM link_files l WHERE l.file_id = f.id) AS links
       FROM files f WHERE f.user_id = ? ORDER BY f.id DESC`,
      [req.user.id]
    )
  );
});

fileRoutes.post('/', upload, async (req, res) => {
  const folderId = await ownFolder(req, req.body?.folderId);
  res.status(201).json({ id: await addFile(req.user.id, req.file, folderId) });
});

fileRoutes.get('/:id/download', async (req, res) => {
  const file = await ownFile(req);
  const buffer = await readDecrypted(file.stored_name);
  // Looking at a preview is not recorded as a download
  if (!req.query.preview) await addLog(req, { userId: req.user.id, fileName: file.original_name, action: 'owner_download' });
  sendFile(res, file.original_name, buffer);
});

// Rename, star or move to a folder: send only what should change
fileRoutes.put('/:id', async (req, res) => {
  const file = await ownFile(req);
  const { name, starred, folderId } = req.body;

  if (name !== undefined) {
    const clean = text(name, 'Name', 1, 200);
    if (/[\\/:*?"<>|\x00-\x1f]/.test(clean)) throw new HttpError(400, 'A name cannot contain \\ / : * ? " < > |');
    // The ending must stay the same, so the allowed file types cannot be bypassed
    if (ending(clean) !== ending(file.original_name)) throw new HttpError(400, 'The file type cannot be changed');
    await query('UPDATE files SET original_name = ? WHERE id = ?', [clean, file.id]);
  }
  if (starred !== undefined) await query('UPDATE files SET starred = ? WHERE id = ?', [starred ? 1 : 0, file.id]);
  if (folderId !== undefined) await query('UPDATE files SET folder_id = ? WHERE id = ?', [await ownFolder(req, folderId), file.id]);
  res.json({ ok: true });
});

fileRoutes.post('/:id/replace', upload, async (req, res) => {
  const file = await ownFile(req);
  if (req.file && ending(req.file.originalname) !== ending(file.original_name))
    throw new HttpError(400, `Choose a ${ending(file.original_name)} file`);
  await replaceFile(file, req.file);
  res.json({ ok: true });
});

// Delete moves to the trash. Share links stop working until the file is restored.
fileRoutes.delete('/:id', async (req, res) => {
  const file = await ownFile(req);
  await query('UPDATE files SET deleted_at = UTC_TIMESTAMP() WHERE id = ?', [file.id]);
  res.json({ ok: true });
});

fileRoutes.post('/:id/restore', async (req, res) => {
  const file = await ownFile(req);
  await query('UPDATE files SET deleted_at = NULL WHERE id = ?', [file.id]);
  res.json({ ok: true });
});

fileRoutes.delete('/:id/forever', async (req, res) => {
  const file = await ownFile(req);
  if (!file.deleted_at) throw new HttpError(400, 'Move the file to the trash first');
  await deleteForever(file);
  res.json({ ok: true });
});
