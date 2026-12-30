// The owner's share links: create, list, edit and revoke.
import express from 'express';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { query, queryOne } from '../db.js';
import { requireUser } from '../auth.js';
import { email, HttpError, limit, password } from '../middleware.js';
import { linkOptions } from '../linkOptions.js';
import { linkStatus } from '../status.js';
import { appUrl, sendMail } from '../mail.js';

export const linkRoutes = express.Router();
linkRoutes.use(requireUser);

async function ownLink(req) {
  const link = await queryOne('SELECT l.* FROM shared_links l JOIN files f ON f.id = l.file_id WHERE l.id = ? AND f.user_id = ?', [
    req.params.id,
    req.user.id,
  ]);
  if (!link) throw new HttpError(404, 'Link not found');
  return link;
}

// Create a link for one or more files. Everything except the files is optional.
linkRoutes.post('/', limit(30, (req) => req.user.id), async (req, res) => {
  if (!req.user.email_verified) throw new HttpError(403, 'Confirm your email address before sharing files');
  const body = req.body;

  const ids = [...new Set([].concat(body.fileIds || []).map(Number))];
  if (!ids.length || ids.length > 100 || !ids.every(Number.isInteger)) throw new HttpError(400, 'Choose 1 to 100 files');
  const files = await query(
    `SELECT id, original_name FROM files WHERE user_id = ? AND deleted_at IS NULL AND id IN (${ids.map(() => '?')})`,
    [req.user.id, ...ids]
  );
  if (files.length !== ids.length) throw new HttpError(404, 'File not found');

  const recipient = body.recipient ? email(body.recipient) : null;
  const allowed = String(body.allowedEmails || '').split(/[\s,;]+/).filter(Boolean).map(email);
  if (allowed.length > 20) throw new HttpError(400, 'At most 20 email addresses');
  const message = String(body.message || '').trim().slice(0, 500) || null;
  const hash = body.password ? await bcrypt.hash(password(body.password, 4), 10) : null;
  const { expiresAt, max } = linkOptions(body);

  const token = randomBytes(32).toString('base64url'); // 256 random bits: cannot be guessed
  const { insertId } = await query(
    'INSERT INTO shared_links (file_id, token, password_hash, expires_at, max_downloads, message, allowed_emails) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [ids[0], token, hash, expiresAt, max, message, allowed.join(',') || null]
  );
  for (const id of ids) await query('INSERT INTO link_files (link_id, file_id) VALUES (?, ?)', [insertId, id]);

  let emailed = false;
  if (recipient) {
    const what = files.length === 1 ? `"${files[0].original_name}"` : `${files.length} files`;
    const note = [message && `Message: ${message}`, hash && 'This link needs a password. Ask the sender for it.'].filter(Boolean).join('\n\n');
    emailed = await sendMail(recipient, `${req.user.name} shared ${what} with you`, `Download ${what}:\n${appUrl(`/s/${token}`)}\n\n${note}`);
  }
  res.status(201).json({ token, emailed });
});

linkRoutes.get('/', async (req, res) => {
  const rows = await query(
    `SELECT l.*,
       (SELECT GROUP_CONCAT(f.original_name SEPARATOR ', ') FROM link_files lf JOIN files f ON f.id = lf.file_id
         WHERE lf.link_id = l.id AND f.deleted_at IS NULL) AS names
     FROM shared_links l JOIN files main ON main.id = l.file_id
     WHERE main.user_id = ? ORDER BY l.id DESC`,
    [req.user.id]
  );
  res.json(
    rows.map((l) => ({
      id: l.id,
      token: l.token,
      fileName: l.names || '(in trash)',
      hasPassword: !!l.password_hash,
      needsCode: !!l.allowed_emails,
      expiresAt: l.expires_at,
      maxDownloads: l.max_downloads,
      downloads: l.download_count,
      createdAt: l.created_at,
      status: !l.names && !l.revoked_at ? 'in trash' : linkStatus(l),
    }))
  );
});

// Change expiry, download limit or password. An empty password keeps the old one.
linkRoutes.put('/:id', async (req, res) => {
  const link = await ownLink(req);
  if (link.revoked_at) throw new HttpError(400, 'A revoked link cannot be changed');

  const { expiresAt, max } = linkOptions(req.body);
  let hash = link.password_hash;
  if (req.body.removePassword) hash = null;
  else if (req.body.password) hash = await bcrypt.hash(password(req.body.password, 4), 10);

  await query('UPDATE shared_links SET expires_at = ?, max_downloads = ?, password_hash = ?, reminded = 0 WHERE id = ?', [
    expiresAt,
    max,
    hash,
    link.id,
  ]);
  res.json({ ok: true });
});

linkRoutes.post('/:id/revoke', async (req, res) => {
  const link = await ownLink(req);
  await query('UPDATE shared_links SET revoked_at = COALESCE(revoked_at, UTC_TIMESTAMP()) WHERE id = ?', [link.id]);
  res.json({ ok: true });
});
