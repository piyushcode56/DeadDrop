# DeadDrop

Secure file sharing: React, Node.js/Express, MySQL.

## Run it

1. Start MySQL (XAMPP is fine).
2. `npm install`
3. Copy `.env.example` to `.env` and fill in `JWT_SECRET` and `FILE_KEY`.
4. `npm run dev` and open http://localhost:4100

The database and tables are created on first start. Production: `npm run build`, then `npm start`.

## Layout

```
server.js              starts everything
schema.sql             tables: users, files, shared_links, access_logs
src/server/            API: routes/, auth, encrypted file storage, email
src/components/        React pages and reusable pieces
src/context, hooks, lib
file_chunks (table)    encrypted file contents (not readable without FILE_KEY)
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /api/auth/register, /login | Create account, log in |
| GET | /api/auth/me | Current user |
| POST | /api/auth/verify, /resend-verification, /forgot, /reset/check, /reset | Email confirmation and password reset |
| PUT | /api/links/:id | Edit a share link |
| PUT | /api/auth/profile, /password, /notifications | Settings |
| GET, POST | /api/files | List, upload |
| GET | /api/files/:id/download | Owner download |
| PUT | /api/files/:id | Rename |
| DELETE | /api/files/:id | Delete file and its links |
| POST | /api/files/:id/links | Create share link |
| GET | /api/links | List links |
| POST | /api/links/:id/revoke | Revoke |
| GET | /api/public/:token | Link details (no login) |
| POST | /api/public/:token/download | Download (no login) |
| GET | /api/stats, /api/logs | Dashboard, access history |

## Security notes

- Sign up needs email confirmation before files can be shared. Password reset links work once, for 30 minutes.
- Each user gets `USER_STORAGE_MB` (100 MB) of storage.
- Passwords are hashed with bcrypt. Logins are JWTs that expire after 7 days; changing the password ends them.
- Files are encrypted with AES-256-GCM. **Back up `FILE_KEY`.**
- File types are checked by extension, and every download is sent as an attachment.
- Share tokens have 256 random bits. They are stored as-is so owners can copy them again, so protect the database.
- Rate limits are kept in memory, so they reset on restart.
- Use HTTPS in production. Behind a reverse proxy, set Express `trust proxy` so IP addresses are right.

## Files, sharing and admin

- Folders (one level), starred files, grid view, replace a file (its links stay), and a trash that empties after 30 days. Trashed files still count towards storage.
- One link can share several files (downloaded as a ZIP), carry a message, and be limited to chosen email addresses with a one-time code.
- Upload request links (Shared links page) let people without an account send you files.
- The owner is emailed a day before a link expires. This check runs hourly while the server is on.
- The account whose confirmed email is `ADMIN_EMAIL` sees the Admin page: users, storage limits, block or delete, and a 14-day chart.
