import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import './db.js';
import { seedDemoDataIfEmpty } from './seed.js';
import authRoutes from './routes/auth.js';
import tracksRoutes from './routes/tracks.js';
import playlistsRoutes from './routes/playlists.js';
import usersRoutes from './routes/users.js';
import billingRoutes, { handleStripeWebhook } from './routes/billing.js';

seedDemoDataIfEmpty();

const app = express();

app.set('trust proxy', 1);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(cookieParser());

// Stripe webhook MUST receive the raw Buffer body BEFORE express.json()
app.post(
  '/api/billing/webhook',
  express.raw({ type: 'application/json' }),
  handleStripeWebhook
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check for Docker / reverse proxy
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    name: 'Trucwax',
    freeQuotaMinutes: Math.round(config.freeQuotaSeconds / 60),
    proPriceEur: config.proPriceEur,
  });
});

// Serve covers & avatars with strong caching
app.use(
  '/api/media/covers',
  express.static(config.coversDir, {
    maxAge: '7d',
    immutable: true,
  })
);
app.use(
  '/api/media/avatars',
  express.static(config.avatarsDir, {
    maxAge: '7d',
    immutable: true,
  })
);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tracks', tracksRoutes);
app.use('/api/playlists', playlistsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/billing', billingRoutes);

// Serve built web app in production (or when web/dist exists)
if (fs.existsSync(config.webDistDir)) {
  app.use(express.static(config.webDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(config.webDistDir, 'index.html'));
  });
}

// Global error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[trucwax] Unhandled error:', err);
  res.status(err?.status || 500).json({
    error: err?.message || 'Erreur interne du serveur.',
  });
});

app.listen(config.port, '0.0.0.0', () => {
  console.log(`[trucwax] Server ready on http://0.0.0.0:${config.port}`);
  console.log(
    `[trucwax] Free upload quota: ${Math.round(config.freeQuotaSeconds / 60)} min | Pro: ${config.proPriceEur.toFixed(2)} €/mois`
  );
});
