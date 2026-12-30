// Adding and removing files: storage limit, database row and the encrypted file together.
import { pool, query } from './db.js';
import { removeStored, saveEncrypted } from './files.js';
import { HttpError } from './middleware.js';

export const storageLimit = (user) => (user.storage_mb || Number(process.env.USER_STORAGE_MB) || 100) * 1024 * 1024;

// Runs `change` only if `extra` more bytes fit. The user's row is locked, so two uploads cannot both take the last space.
async function withSpace(userId, extra, change) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[user]] = await connection.execute('SELECT * FROM users WHERE id = ? FOR UPDATE', [userId]);
    const [[{ used }]] = await connection.execute('SELECT COALESCE(SUM(size), 0) AS used FROM files WHERE user_id = ?', [userId]);
    if (extra > 0 && Number(used) + extra > storageLimit(user)) throw new HttpError(413, 'Not enough storage space');
    const result = await change(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export function checkUpload(file) {
  if (!file) throw new HttpError(400, 'Choose a file');
  if (file.originalname.length > 200) throw new HttpError(400, 'File name is too long');
}

export async function addFile(userId, file, folderId = null) {
  checkUpload(file);
  const stored = await saveEncrypted(file.buffer);
  try {
    return await withSpace(userId, file.size, async (db) => {
      const [result] = await db.execute('INSERT INTO files (user_id, original_name, stored_name, size, folder_id) VALUES (?, ?, ?, ?, ?)', [
        userId,
        file.originalname,
        stored,
        file.size,
        folderId,
      ]);
      return result.insertId;
    });
  } catch (err) {
    await removeStored(stored);
    throw err;
  }
}

// New content for an existing file. Its name and share links stay the same.
export async function replaceFile(old, upload) {
  checkUpload(upload);
  const stored = await saveEncrypted(upload.buffer);
  try {
    await withSpace(old.user_id, upload.size - old.size, (db) =>
      db.execute('UPDATE files SET stored_name = ?, size = ? WHERE id = ?', [stored, upload.size, old.id])
    );
  } catch (err) {
    await removeStored(stored);
    throw err;
  }
  await removeStored(old.stored_name);
}

export async function deleteForever(file) {
  // A link shared with other files too moves on to one of those, so it is not deleted with this one
  await query(
    `UPDATE shared_links l JOIN link_files other ON other.link_id = l.id AND other.file_id <> l.file_id
     SET l.file_id = other.file_id WHERE l.file_id = ?`,
    [file.id]
  );
  await query('DELETE FROM files WHERE id = ?', [file.id]);
  await removeStored(file.stored_name);
}
