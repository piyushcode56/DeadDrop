// Upload request links: the owner creates them, other people use them (see public.js).
import express from 'express';
import { randomBytes } from 'crypto';
import { query } from '../db.js';
import { requireUser } from '../auth.js';
import { HttpError, text } from '../middleware.js';

export const requestRoutes = express.Router();
requestRoutes.use(requireUser);

const whole = (value, label, max) => {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > max) throw new HttpError(400, `${label} must be 1 to ${max}`);
  return number;
};

requestRoutes.get('/', async (req, res) => {
  res.json(
    await query(
      `SELECT id, token, title, expires_at AS expiresAt, max_files AS maxFiles, file_count AS fileCount,
         (closed_at IS NULL AND expires_at > UTC_TIMESTAMP() AND file_count < max_files) AS open
       FROM upload_requests WHERE user_id = ? ORDER BY id DESC`,
      [req.user.id]
    )
  );
});

requestRoutes.post('/', async (req, res) => {
  if (!req.user.email_verified) throw new HttpError(403, 'Confirm your email address first');
  const title = text(req.body.title, 'Title', 2, 100);
  const days = whole(req.body.days || 7, 'Days', 90);
  const maxFiles = whole(req.body.maxFiles || 10, 'Number of files', 100);
  const token = randomBytes(32).toString('base64url');
  await query(
    'INSERT INTO upload_requests (user_id, token, title, max_files, expires_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP() + INTERVAL ? DAY)',
    [req.user.id, token, title, maxFiles, days]
  );
  res.status(201).json({ token });
});

requestRoutes.post('/:id/close', async (req, res) => {
  const result = await query('UPDATE upload_requests SET closed_at = UTC_TIMESTAMP() WHERE id = ? AND user_id = ?', [
    req.params.id,
    req.user.id,
  ]);
  if (!result.affectedRows) throw new HttpError(404, 'Request not found');
  res.json({ ok: true });
});
