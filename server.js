// DeadDrop server: the file that starts everything. Run with `npm run dev`.
// One server gives you the website and the API (/api).
import 'dotenv/config';
import path from 'path';
import http from 'http';
import express from 'express';

const isProduction = process.argv.includes('--production');
const PORT = Number(process.env.PORT) || 4100;

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing. Copy .env.example to .env and fill it in.');
  if (!/^[0-9a-f]{64}$/i.test(process.env.FILE_KEY || '')) throw new Error('FILE_KEY in .env must be 64 hex characters');

  // Imported here so they read the settings only after .env is loaded and checked
  const { initDb } = await import('./src/server/db.js');
  const { createApp } = await import('./src/server/app.js');

  await initDb(); // create the database and tables
  const { moveDiskFiles } = await import('./src/server/files.js');
  await moveDiskFiles(); // files saved on disk by an earlier version
  const { runJobs } = await import('./src/server/jobs.js');
  runJobs(); // empty old trash, send expiry reminders
  setInterval(runJobs, 60 * 60 * 1000);
  const app = createApp();
  const server = http.createServer(app);

  if (isProduction) {
    // Serve the files made by `npm run build`
    const dist = path.resolve('dist');
    app.use(express.static(dist));
    app.use((req, res) => res.sendFile(path.join(dist, 'index.html')));
  } else {
    // Development: Vite compiles the React code on the fly
    const { createServer } = await import('vite');
    const vite = await createServer({ configLoader: 'native', server: { middlewareMode: true, ws: { server } }, appType: 'spa' });
    app.use(vite.middlewares);
  }

  server.listen(PORT, () => console.log(`DeadDrop is running on http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error('Failed to start:', err.message || err.code || err);
  process.exit(1);
});
