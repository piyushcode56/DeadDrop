// The administrator's view: users and activity. File contents are never shown here.
import express from 'express';
import { query, queryOne } from '../db.js';
import { requireAdmin, requireUser } from '../auth.js';
import { HttpError } from '../middleware.js';
import { removeStored } from '../files.js';
import { storageLimit } from '../store.js';

export const adminRoutes = express.Router();
adminRoutes.use(requireUser, requireAdmin);

async function otherUser(req) {
  const user = await queryOne('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (!user) throw new HttpError(404, 'User not found');
  if (user.id === req.user.id) throw new HttpError(400, 'You cannot do this to your own account');
  return user;
}

adminRoutes.get('/users', async (req, res) => {
  const users = await query(
    `SELECT u.*, COUNT(f.id) AS files, COALESCE(SUM(f.size), 0) AS used
     FROM users u LEFT JOIN files f ON f.user_id = u.id GROUP BY u.id ORDER BY u.id`
  );
  res.json(
    users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      files: u.files,
      used: Number(u.used),
      limit: storageLimit(u),
      blocked: !!u.is_blocked,
      createdAt: u.created_at,
      self: u.id === req.user.id,
    }))
  );
});

// { storageMb } sets the limit (empty = default); { blocked } blocks or unblocks
adminRoutes.put('/users/:id', async (req, res) => {
  const { storageMb, blocked } = req.body;
  if (storageMb !== undefined) {
    const value = storageMb === '' ? null : Number(storageMb);
    if (value !== null && (!Number.isInteger(value) || value < 1 || value > 100000)) throw new HttpError(400, 'Storage must be 1 to 100000 MB');
    await query('UPDATE users SET storage_mb = ? WHERE id = ?', [value, req.params.id]);
  }
  if (blocked !== undefined) {
    const user = await otherUser(req);
    await query('UPDATE users SET is_blocked = ? WHERE id = ?', [blocked ? 1 : 0, user.id]);
  }
  res.json({ ok: true });
});

adminRoutes.delete('/users/:id', async (req, res) => {
  const user = await otherUser(req);
  const files = await query('SELECT stored_name FROM files WHERE user_id = ?', [user.id]);
  await query('DELETE FROM users WHERE id = ?', [user.id]); // files, links, folders and logs go with it
  for (const file of files) await removeStored(file.stored_name);
  res.json({ ok: true });
});

// Uploads and downloads for each of the last 14 days (UTC)
adminRoutes.get('/chart', async (req, res) => {
  const perDay = (table, where = '') =>
    query(`SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS total FROM ${table}
           WHERE created_at >= UTC_DATE() - INTERVAL 13 DAY ${where} GROUP BY day`);
  const [uploads, downloads] = await Promise.all([perDay('files'), perDay('access_logs', "AND action IN ('download', 'owner_download')")]);
  const total = (rows, day) => rows.find((r) => r.day === day)?.total || 0;
  res.json(
    Array.from({ length: 14 }, (_, i) => {
      const day = new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10);
      return { day, uploads: total(uploads, day), downloads: total(downloads, day) };
    })
  );
});
