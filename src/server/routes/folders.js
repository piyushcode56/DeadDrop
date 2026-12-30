// Folders (one level). Deleting a folder keeps its files: they move out of it.
import express from 'express';
import { query } from '../db.js';
import { requireUser } from '../auth.js';
import { HttpError, text } from '../middleware.js';

export const folderRoutes = express.Router();
folderRoutes.use(requireUser);

const duplicate = (err) => {
  if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'You already have a folder with this name');
  throw err;
};

folderRoutes.get('/', async (req, res) => {
  res.json(await query('SELECT id, name FROM folders WHERE user_id = ? ORDER BY name', [req.user.id]));
});

folderRoutes.post('/', async (req, res) => {
  const name = text(req.body.name, 'Folder name', 1, 100);
  const { insertId } = await query('INSERT INTO folders (user_id, name) VALUES (?, ?)', [req.user.id, name]).catch(duplicate);
  res.status(201).json({ id: insertId });
});

folderRoutes.put('/:id', async (req, res) => {
  const name = text(req.body.name, 'Folder name', 1, 100);
  const result = await query('UPDATE folders SET name = ? WHERE id = ? AND user_id = ?', [name, req.params.id, req.user.id]).catch(duplicate);
  if (!result.affectedRows) throw new HttpError(404, 'Folder not found');
  res.json({ ok: true });
});

folderRoutes.delete('/:id', async (req, res) => {
  const result = await query('DELETE FROM folders WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!result.affectedRows) throw new HttpError(404, 'Folder not found');
  res.json({ ok: true });
});
