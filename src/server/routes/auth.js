import express from 'express';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { query, queryOne } from '../db.js';
import { publicUser, requireUser, signToken } from '../auth.js';
import { email, HttpError, limit, password, text } from '../middleware.js';
import { appUrl, sendMail } from '../mail.js';

export const authRoutes = express.Router();
const guessLimit = limit(20);
const userById = (id) => queryOne('SELECT * FROM users WHERE id = ?', [id]);

// Only the hash of an emailed token is stored, so a leaked database cannot be used to open the links
const sha256 = (value) => createHash('sha256').update(String(value || '')).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

async function sendVerification(user) {
  const token = newToken();
  await query('UPDATE users SET verify_hash = ? WHERE id = ?', [sha256(token), user.id]);
  sendMail(user.email, 'Confirm your DeadDrop email', `Open this link to confirm your email address:\n${appUrl(`/verify/${token}`)}`);
}

authRoutes.post('/register', guessLimit, async (req, res) => {
  const name = text(req.body.name, 'Name', 2);
  const address = email(req.body.email);
  const hash = await bcrypt.hash(password(req.body.password), 12);
  try {
    const { insertId } = await query('INSERT INTO users (name, email, password_hash, email_verified) VALUES (?, ?, ?, 0)', [name, address, hash]);
    const user = await userById(insertId);
    await sendVerification(user);
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'This email is already registered');
    throw err;
  }
});

authRoutes.post('/login', guessLimit, async (req, res) => {
  const user = await queryOne('SELECT * FROM users WHERE email = ?', [email(req.body.email)]);
  const ok = user && (await bcrypt.compare(String(req.body.password || ''), user.password_hash));
  if (!ok) throw new HttpError(401, 'Wrong email or password');
  if (user.is_blocked) throw new HttpError(403, 'This account is blocked');
  res.json({ token: signToken(user), user: publicUser(user) });
});

authRoutes.get('/me', requireUser, (req, res) => res.json(publicUser(req.user)));

authRoutes.put('/profile', requireUser, async (req, res) => {
  const name = text(req.body.name, 'Name', 2);
  const address = email(req.body.email);
  const changed = address !== req.user.email;
  try {
    await query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, address, req.user.id]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'This email is already registered');
    throw err;
  }
  // A new address has to be confirmed again, and old reset links stop working
  if (changed) {
    await query('UPDATE users SET email_verified = 0, reset_hash = NULL WHERE id = ?', [req.user.id]);
    await sendVerification(await userById(req.user.id));
  }
  res.json(publicUser(await userById(req.user.id)));
});

authRoutes.post('/resend-verification', requireUser, limit(5, (req) => req.user.id), async (req, res) => {
  if (!req.user.email_verified) await sendVerification(req.user);
  res.json({ ok: true });
});

authRoutes.post('/verify', guessLimit, async (req, res) => {
  const { affectedRows } = await query('UPDATE users SET email_verified = 1, verify_hash = NULL WHERE verify_hash = ?', [sha256(req.body.token)]);
  if (!affectedRows) throw new HttpError(400, 'This link is not valid or was already used');
  res.json({ ok: true });
});

// The answer is the same whether or not the account exists, so nobody can probe for emails
authRoutes.post('/forgot', limit(5), async (req, res) => {
  const user = await queryOne('SELECT * FROM users WHERE email = ?', [email(req.body.email)]);
  if (user) {
    const token = newToken();
    await query('UPDATE users SET reset_hash = ?, reset_expires = UTC_TIMESTAMP() + INTERVAL 30 MINUTE WHERE id = ?', [sha256(token), user.id]);
    sendMail(user.email, 'Reset your DeadDrop password',
      `Open this link to choose a new password. It works once, for 30 minutes.\n${appUrl(`/reset/${token}`)}\n\nIf you did not ask for this, ignore this email.`);
  }
  res.json({ ok: true });
});

// Lets the reset page refuse an expired or used link before showing the form
authRoutes.post('/reset/check', limit(30), async (req, res) => {
  const user = await queryOne('SELECT id FROM users WHERE reset_hash = ? AND reset_expires > UTC_TIMESTAMP()', [sha256(req.body.token)]);
  if (!user) throw new HttpError(400, 'This link is not valid or has expired');
  res.json({ ok: true });
});

authRoutes.post('/reset', guessLimit, async (req, res) => {
  const hash = await bcrypt.hash(password(req.body.password), 12);
  // Opening the emailed link also proves the address, and every old login ends
  const { affectedRows } = await query(
    `UPDATE users SET password_hash = ?, token_version = token_version + 1, email_verified = 1,
       verify_hash = NULL, reset_hash = NULL, reset_expires = NULL
     WHERE reset_hash = ? AND reset_expires > UTC_TIMESTAMP()`,
    [hash, sha256(req.body.token)]
  );
  if (!affectedRows) throw new HttpError(400, 'This link is not valid or has expired');
  res.json({ ok: true });
});

authRoutes.put('/notifications', requireUser, async (req, res) => {
  await query('UPDATE users SET notify_downloads = ? WHERE id = ?', [req.body.notifyDownloads ? 1 : 0, req.user.id]);
  res.json(publicUser(await userById(req.user.id)));
});

// Changing the password logs out every other device
authRoutes.put('/password', requireUser, guessLimit, async (req, res) => {
  const ok = await bcrypt.compare(String(req.body.currentPassword || ''), req.user.password_hash);
  if (!ok) throw new HttpError(400, 'Current password is wrong');
  const hash = await bcrypt.hash(password(req.body.newPassword), 12);
  await query('UPDATE users SET password_hash = ?, token_version = token_version + 1, reset_hash = NULL WHERE id = ?', [hash, req.user.id]);
  sendMail(req.user.email, 'Your DeadDrop password was changed', 'If this was not you, contact your administrator right away.');
  res.json({ token: signToken(await userById(req.user.id)) });
});
