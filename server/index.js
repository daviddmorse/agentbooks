import './polyfills.js';   // Must be first — pdfjs-dist needs DOMMatrix/Path2D
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import './db.js';
import transactionsRouter from './routes/transactions.js';
import plRouter from './routes/pl.js';
import dashboardRouter from './routes/dashboard.js';
import settingsRouter from './routes/settings.js';
import exportRouter from './routes/export.js';
import metaRouter from './routes/meta.js';
import uploadRouter from './routes/upload.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// API routes
app.use('/api/transactions', transactionsRouter);
app.use('/api/pl', plRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/export', exportRouter);
app.use('/api/meta', metaRouter);
app.use('/api/upload', uploadRouter);

app.get('/api/health', (req, res) => res.json({ ok: true }));

// In production, serve the built Vite client.
if (process.env.NODE_ENV === 'production') {
  const clientDist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(clientDist));
  // SPA fallback — serve index.html for any non-API route.
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[agentbooks] ${process.env.NODE_ENV === 'production' ? 'Production' : 'Dev'} server on http://localhost:${PORT}`);
});
