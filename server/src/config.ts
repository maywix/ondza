import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(projectRoot, '.env') });
dotenv.config();

const rawDataDir = process.env.DATA_DIR || path.join(projectRoot, 'data');
const dataDir = path.isAbsolute(rawDataDir)
  ? rawDataDir
  : path.resolve(projectRoot, rawDataDir);

export const config = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  publicUrl: (process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/+$/, ''),
  projectRoot,
  webDistDir: path.join(projectRoot, 'web', 'dist'),
  dataDir,
  dbPath: path.join(dataDir, fs.existsSync(path.join(dataDir, 'trucwax.sqlite')) ? 'trucwax.sqlite' : 'ondza.sqlite'),
  audioDir: path.join(dataDir, 'audio'),
  coversDir: path.join(dataDir, 'covers'),
  avatarsDir: path.join(dataDir, 'avatars'),
  jwtSecret: process.env.JWT_SECRET || 'ondza-dev-secret-change-in-production',
  freeQuotaSeconds: Number(process.env.FREE_QUOTA_SECONDS || 2700), // 45 minutes
  proPriceEur: Number(process.env.PRO_PRICE_EUR || 5.99),
  maxAudioFileBytes: Number(process.env.MAX_AUDIO_FILE_MB || 250) * 1024 * 1024,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripePriceId: process.env.STRIPE_PRICE_ID || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  allowDemoUpgrade: process.env.NODE_ENV !== 'production' &&
    process.env.ALLOW_DEMO_UPGRADE === 'true' && !process.env.STRIPE_SECRET_KEY,
  seedDemoData: process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO_DATA === 'true',
};

if (config.isProd && (!process.env.JWT_SECRET || config.jwtSecret.trim().length < 32 ||
    config.jwtSecret.startsWith('changez-moi') || config.jwtSecret.endsWith('-dev-secret-change-in-production'))) {
  throw new Error('Définissez JWT_SECRET avec openssl rand -hex 32 avant le démarrage.');
}

for (const dir of [config.dataDir, config.audioDir, config.coversDir, config.avatarsDir]) {
  fs.mkdirSync(dir, { recursive: true });
}
