// Login tokens (JWT) and the "who is allowed in" checks.
import jwt from 'jsonwebtoken';
import { queryOne } from './db.js';
import { HttpError } from './middleware.js';

export const signToken = (user) => jwt.sign({ id: user.id, v: user.token_version }, process.env.JWT_SECRET, { expiresIn: '7d' });

// The admin is the account whose confirmed email is ADMIN_EMAIL in .env
export const isAdmin = (user) => !!user.email_verified && user.email === (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

export async function requireUser(req, res, next) {
  let payload;
  try {
    payload = jwt.verify(req.headers.authorization?.replace('Bearer ', '') || '', process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Please log in');
  }
  const user = await queryOne('SELECT * FROM users WHERE id = ?', [payload.id]);
  if (!user || user.is_blocked || user.token_version !== payload.v) throw new HttpError(401, 'Please log in');
  req.user = user;
  next();
}

export function requireAdmin(req, res, next) {
  if (!isAdmin(req.user)) throw new HttpError(403, 'Only the administrator can do this');
  next();
}

// The parts of a user that are safe to send to the browser
export const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  notifyDownloads: !!u.notify_downloads,
  emailVerified: !!u.email_verified,
  isAdmin: isAdmin(u),
  createdAt: u.created_at,
});
