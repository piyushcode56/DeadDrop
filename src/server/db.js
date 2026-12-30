// Database connection. Every query uses ? placeholders (prepared statements).
import fs from 'fs';
import mysql from 'mysql2/promise';

const config = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
};
// Cloud databases such as TiDB only accept encrypted connections; a local MySQL usually has none
if (process.env.MYSQL_SSL === 'true' || config.host.endsWith('.tidbcloud.com')) {
  config.ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
}
const database = process.env.MYSQL_DATABASE || 'deaddrop';

// All dates are stored and read as UTC
export const pool = mysql.createPool({ ...config, database, charset: 'utf8mb4', timezone: 'Z' });
pool.on('connection', (connection) => connection.query("SET time_zone = '+00:00'"));

// SELECT returns the rows; INSERT/UPDATE/DELETE return { insertId, affectedRows }
export async function query(sql, params = []) {
  const [result] = await pool.execute(sql, params);
  return result;
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0];
}

// Columns added after the first version: [table, column, what to add]
const NEW_COLUMNS = [
  ['users', 'email_verified', 'email_verified TINYINT(1) NOT NULL DEFAULT 1'],
  ['users', 'verify_hash', 'verify_hash CHAR(64) NULL'],
  ['users', 'reset_hash', 'reset_hash CHAR(64) NULL'],
  ['users', 'reset_expires', 'reset_expires DATETIME NULL'],
  ['users', 'is_blocked', 'is_blocked TINYINT(1) NOT NULL DEFAULT 0'],
  ['users', 'storage_mb', 'storage_mb INT NULL'],
  ['files', 'folder_id', 'folder_id INT NULL, ADD FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE SET NULL'],
  ['files', 'starred', 'starred TINYINT(1) NOT NULL DEFAULT 0'],
  ['files', 'deleted_at', 'deleted_at DATETIME NULL'],
  ['shared_links', 'message', 'message VARCHAR(500) NULL'],
  ['shared_links', 'allowed_emails', 'allowed_emails TEXT NULL'],
  ['shared_links', 'reminded', 'reminded TINYINT(1) NOT NULL DEFAULT 0'],
];

export async function initDb() {
  const connection = await mysql.createConnection({ ...config, multipleStatements: true });
  const name = mysql.escapeId(database);
  await connection.query(`CREATE DATABASE IF NOT EXISTS ${name} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
  await connection.query(`USE ${name}`);
  await connection.query(fs.readFileSync(new URL('../../schema.sql', import.meta.url), 'utf8'));

  // Databases made by an earlier version get the missing columns
  for (const [table, column, definition] of NEW_COLUMNS) {
    const [found] = await connection.query(`SHOW COLUMNS FROM ${table} LIKE '${column}'`);
    if (!found.length) await connection.query(`ALTER TABLE ${table} ADD ${definition}`);
  }
  // Links made before multi-file sharing
  await connection.query('INSERT IGNORE INTO link_files (link_id, file_id) SELECT id, file_id FROM shared_links');
  await connection.end();
}
