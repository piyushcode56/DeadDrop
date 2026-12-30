// Runs when the server starts and then every hour.
import { query } from './db.js';
import { appUrl, sendMail } from './mail.js';
import { deleteForever } from './store.js';

async function emptyOldTrash() {
  const old = await query('SELECT * FROM files WHERE deleted_at < UTC_TIMESTAMP() - INTERVAL 30 DAY');
  for (const file of old) await deleteForever(file);
}

// Tells the owner one day before a link stops working (not for links that live less than a day)
async function remindExpiring() {
  const links = await query(
    `SELECT l.id, l.token, l.expires_at, f.original_name, u.email
     FROM shared_links l JOIN files f ON f.id = l.file_id JOIN users u ON u.id = f.user_id
     WHERE l.reminded = 0 AND l.revoked_at IS NULL AND u.is_blocked = 0
       AND l.expires_at > UTC_TIMESTAMP() AND l.expires_at <= UTC_TIMESTAMP() + INTERVAL 1 DAY
       AND l.expires_at > l.created_at + INTERVAL 1 DAY`
  );
  for (const link of links) {
    await query('UPDATE shared_links SET reminded = 1 WHERE id = ?', [link.id]);
    await sendMail(link.email, 'A share link expires soon',
      `Your link to "${link.original_name}" expires on ${link.expires_at.toUTCString()}.\n${appUrl(`/s/${link.token}`)}\n\nYou can change the date on the Shared links page.`);
  }
}

export async function runJobs() {
  try {
    await emptyOldTrash();
    await remindExpiring();
  } catch (err) {
    console.error('Background job failed:', err.message);
  }
}
