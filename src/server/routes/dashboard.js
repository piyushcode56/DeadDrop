// Dashboard numbers and the access history.
import express from 'express';
import { query, queryOne } from '../db.js';
import { requireUser } from '../auth.js';
import { storageLimit } from '../store.js';

export const dashboardRoutes = express.Router();

dashboardRoutes.get('/stats', requireUser, async (req, res) => {
  const id = req.user.id;
  const stats = await queryOne(
    `SELECT
       (SELECT COUNT(*) FROM files WHERE user_id = ? AND deleted_at IS NULL) AS files,
       (SELECT COALESCE(SUM(size), 0) FROM files WHERE user_id = ?) AS bytes,
       (SELECT COUNT(*) FROM shared_links l JOIN files f ON f.id = l.file_id
          WHERE f.user_id = ? AND l.revoked_at IS NULL
            AND (l.expires_at IS NULL OR l.expires_at > UTC_TIMESTAMP())
            AND (l.max_downloads IS NULL OR l.download_count < l.max_downloads)
            AND EXISTS (SELECT 1 FROM link_files lf JOIN files x ON x.id = lf.file_id WHERE lf.link_id = l.id AND x.deleted_at IS NULL)
       ) AS activeLinks,
       (SELECT COUNT(*) FROM access_logs WHERE user_id = ? AND action = 'download') AS downloads`,
    [id, id, id, id]
  );
  res.json({ ...stats, bytes: Number(stats.bytes), limit: storageLimit(req.user) });
});

// The newest 200 events, or everything for the CSV export (?all=1)
dashboardRoutes.get('/logs', requireUser, async (req, res) => {
  res.json(
    await query(
      `SELECT id, file_name AS fileName, link_id AS linkId, action, ip, user_agent AS userAgent, created_at AS createdAt
       FROM access_logs WHERE user_id = ? ORDER BY id DESC ${req.query.all ? '' : 'LIMIT 200'}`,
      [req.user.id]
    )
  );
});
