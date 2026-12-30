import { query } from './db.js';

export const addLog = (req, { userId, linkId = null, fileName, action }) =>
  query('INSERT INTO access_logs (user_id, link_id, file_name, action, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?)', [
    userId,
    linkId,
    fileName,
    action,
    req.ip || '',
    (req.headers['user-agent'] || '').slice(0, 255),
  ]);
