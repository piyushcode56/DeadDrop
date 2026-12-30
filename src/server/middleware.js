// Errors, input checks and rate limiting.

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(err, req, res, next) {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: `Files can be at most ${process.env.MAX_FILE_MB || 10} MB` });
  if (err.name === 'MulterError') return res.status(400).json({ error: 'Upload one file at a time' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
}

export function text(value, label, min = 1, max = 100) {
  const result = typeof value === 'string' ? value.trim() : '';
  if (result.length < min || result.length > max) throw new HttpError(400, `${label} must be ${min} to ${max} characters`);
  return result;
}

export function email(value) {
  const result = text(value, 'Email', 3, 190).toLowerCase();
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(result)) throw new HttpError(400, 'Enter a valid email address');
  return result;
}

// bcrypt only reads the first 72 bytes, so longer passwords are refused
export function password(value, min = 8) {
  if (typeof value !== 'string' || value.length < min || Buffer.byteLength(value) > 72)
    throw new HttpError(400, `Password must be ${min} to 72 characters`);
  return value;
}

// Allow `max` requests per 10 minutes for each key (slows down password guessing)
export function limit(max, keyOf = (req) => req.ip) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = keyOf(req);
    let entry = hits.get(key);
    if (!entry || entry.until < now) entry = { count: 0, until: now + 10 * 60 * 1000 };
    entry.count += 1;
    hits.set(key, entry);
    if (entry.count > max) throw new HttpError(429, 'Too many attempts. Try again in a few minutes.');
    next();
  };
}
