// The API. One route file per topic in ./routes
import express from 'express';
import { errorHandler, HttpError } from './middleware.js';
import { authRoutes } from './routes/auth.js';
import { fileRoutes } from './routes/files.js';
import { linkRoutes } from './routes/links.js';
import { publicRoutes } from './routes/public.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { folderRoutes } from './routes/folders.js';
import { requestRoutes } from './routes/requests.js';
import { adminRoutes } from './routes/admin.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    // no-referrer keeps share tokens from leaking to other sites
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' });
    next();
  });
  app.use(express.json({ limit: '10kb' }));
  app.use((req, res, next) => {
    req.body ||= {};
    next();
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/files', fileRoutes);
  app.use('/api/links', linkRoutes);
  app.use('/api/folders', folderRoutes);
  app.use('/api/requests', requestRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api', dashboardRoutes);
  app.use('/api', () => {
    throw new HttpError(404, 'Not found');
  });
  app.use(errorHandler);

  return app;
}
