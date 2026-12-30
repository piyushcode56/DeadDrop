// What people without an account can do: open a share link, or send files through a request link.
import express from 'express';
import bcrypt from 'bcryptjs';
import { createHash, randomInt } from 'crypto';
import { zipSync } from 'fflate';
import { query, queryOne } from '../db.js';
import { readDecrypted, sendFile, upload } from '../files.js';
import { email, HttpError, limit } from '../middleware.js';
import { linkStatus } from '../status.js';
import { addLog } from '../logs.js';
import { sendMail } from '../mail.js';
import { addFile, checkUpload } from '../store.js';

export const publicRoutes = express.Router();

const GONE = {
  revoked: 'The owner has turned off this link',
  expired: 'This link has expired',
  'used up': 'This link has reached its download limit',
};
const sha256 = (value) => createHash('sha256').update(String(value || '')).digest('hex');

async function findLink(token) {
  const link = await queryOne(
    `SELECT l.*, f.user_id, u.name AS owner_name, u.email AS owner_email, u.notify_downloads
     FROM shared_links l JOIN files f ON f.id = l.file_id JOIN users u ON u.id = f.user_id
     WHERE l.token = ? AND u.is_blocked = 0`,
    [token]
  );
  if (!link) throw new HttpError(404, 'This link does not exist');

  link.files = await query(
    `SELECT f.original_name AS name, f.size, f.stored_name FROM link_files lf JOIN files f ON f.id = lf.file_id
     WHERE lf.link_id = ? AND f.deleted_at IS NULL ORDER BY f.id`,
    [link.id]
  );
  if (!link.files.length) throw new HttpError(410, 'The shared files are no longer available');
  const names = link.files.map((f) => f.name).join(', ');
  link.label = (link.files.length === 1 ? names : `${link.files.length} files: ${names}`).slice(0, 255);
  return link;
}

const log = (req, link, action) => addLog(req, { userId: link.user_id, linkId: link.id, fileName: link.label, action });
const allowedList = (link) => (link.allowed_emails ? link.allowed_emails.split(',') : []);

async function checkActive(req, link) {
  const status = linkStatus(link);
  if (status === 'active') return;
  await log(req, link, 'blocked');
  throw new HttpError(410, GONE[status]);
}

publicRoutes.get('/:token', limit(100), async (req, res) => {
  const link = await findLink(req.params.token);
  await checkActive(req, link);
  await log(req, link, 'view');
  const single = link.files.length === 1;
  res.json({
    name: single ? link.files[0].name : 'deaddrop-files.zip',
    size: link.files.reduce((sum, f) => sum + f.size, 0),
    files: link.files.map((f) => ({ name: f.name, size: f.size })),
    owner: link.owner_name,
    message: link.message,
    needsPassword: !!link.password_hash,
    needsCode: !!link.allowed_emails,
    expiresAt: link.expires_at,
    downloadsLeft: link.max_downloads ? link.max_downloads - link.download_count : null,
  });
});

// Emails a 6 digit code. The answer is the same for every address, so the list cannot be discovered.
publicRoutes.post('/:token/code', limit(5, (req) => `${req.ip} ${req.params.token}`), async (req, res) => {
  const link = await findLink(req.params.token);
  await checkActive(req, link);
  const address = email(req.body.email);
  if (allowedList(link).includes(address)) {
    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    await query(
      `INSERT INTO link_codes (link_id, email, code_hash, expires_at) VALUES (?, ?, ?, UTC_TIMESTAMP() + INTERVAL 10 MINUTE)
       ON DUPLICATE KEY UPDATE code_hash = VALUES(code_hash), expires_at = VALUES(expires_at), attempts = 0`,
      [link.id, address, sha256(code)]
    );
    sendMail(address, 'Your DeadDrop download code', `Your code is ${code}\nIt works for 10 minutes.`);
  }
  res.json({ ok: true });
});

async function checkCode(link, address, code) {
  // Count the try first: at most 5 guesses for each code
  const { affectedRows } = await query(
    'UPDATE link_codes SET attempts = attempts + 1 WHERE link_id = ? AND email = ? AND attempts < 5 AND expires_at > UTC_TIMESTAMP()',
    [link.id, address]
  );
  const row = affectedRows && (await queryOne('SELECT code_hash FROM link_codes WHERE link_id = ? AND email = ?', [link.id, address]));
  return !!row && row.code_hash === sha256(code);
}

publicRoutes.post('/:token/download', limit(15, (req) => `${req.ip} ${req.params.token}`), async (req, res) => {
  const link = await findLink(req.params.token);
  await checkActive(req, link);
  const address = String(req.body.email || '').trim().toLowerCase();

  if (link.password_hash && !(await bcrypt.compare(String(req.body.password || ''), link.password_hash))) {
    await log(req, link, 'wrong_password');
    throw new HttpError(403, 'Wrong password');
  }
  if (link.allowed_emails && !(await checkCode(link, address, req.body.code))) {
    await log(req, link, 'wrong_password');
    throw new HttpError(403, 'Wrong or expired code');
  }

  // One file is sent as it is; several are packed into one ZIP (no compression, so it is quick)
  let name = link.files[0].name;
  let buffer;
  if (link.files.length === 1) {
    buffer = await readDecrypted(link.files[0].stored_name);
  } else {
    const entries = {};
    for (const [i, file] of link.files.entries()) {
      const unique = entries[file.name] ? `${i + 1} - ${file.name}` : file.name;
      entries[unique] = await readDecrypted(file.stored_name);
    }
    name = 'deaddrop-files.zip';
    buffer = Buffer.from(zipSync(entries, { level: 0 }));
  }

  // Check and count in one statement, so two people cannot both take the last download
  const { affectedRows } = await query(
    `UPDATE shared_links SET download_count = download_count + 1
     WHERE id = ? AND revoked_at IS NULL
       AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP())
       AND (max_downloads IS NULL OR download_count < max_downloads)`,
    [link.id]
  );
  if (!affectedRows) throw new HttpError(410, 'This link is no longer available');
  if (link.allowed_emails) await query('DELETE FROM link_codes WHERE link_id = ? AND email = ?', [link.id, address]);

  await log(req, link, 'download');
  if (link.notify_downloads) {
    const who = link.allowed_emails ? address : req.ip;
    sendMail(link.owner_email, 'Your file was downloaded', `"${link.label}" was downloaded by ${who}.`);
  }
  sendFile(res, name, buffer);
});

// ---------- upload request links ----------
async function findRequest(token) {
  const request = await queryOne(
    `SELECT r.*, u.name AS owner_name, u.email AS owner_email,
       (r.closed_at IS NULL AND r.expires_at > UTC_TIMESTAMP() AND r.file_count < r.max_files) AS open
     FROM upload_requests r JOIN users u ON u.id = r.user_id WHERE r.token = ? AND u.is_blocked = 0`,
    [token]
  );
  if (!request) throw new HttpError(404, 'This link does not exist');
  if (!request.open) throw new HttpError(410, 'This upload link is closed');
  return request;
}

publicRoutes.get('/request/:token', limit(100), async (req, res) => {
  const request = await findRequest(req.params.token);
  res.json({ title: request.title, owner: request.owner_name, filesLeft: request.max_files - request.file_count, expiresAt: request.expires_at });
});

publicRoutes.post('/request/:token', limit(20), upload, async (req, res) => {
  const request = await findRequest(req.params.token);
  checkUpload(req.file);
  // Take a place first, so the file limit holds when several uploads arrive together
  const { affectedRows } = await query('UPDATE upload_requests SET file_count = file_count + 1 WHERE id = ? AND file_count < max_files', [
    request.id,
  ]);
  if (!affectedRows) throw new HttpError(410, 'This upload link is closed');
  try {
    await addFile(request.user_id, req.file);
  } catch (err) {
    await query('UPDATE upload_requests SET file_count = file_count - 1 WHERE id = ?', [request.id]);
    // Do not tell a stranger how full the owner's storage is
    throw err.status === 413 ? new HttpError(400, 'The file could not be accepted') : err;
  }
  await addLog(req, { userId: request.user_id, fileName: req.file.originalname, action: 'received' });
  sendMail(request.owner_email, 'You received a file', `"${req.file.originalname}" was uploaded to "${request.title}".`);
  res.status(201).json({ ok: true });
});
