import Database from 'better-sqlite3';
import { config } from './config.js';

export const db = new Database(config.dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '',
    avatar_filename TEXT,
    plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    pro_expires_at TEXT,
    is_admin INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tracks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    artist_name TEXT NOT NULL,
    album_name TEXT NOT NULL DEFAULT '',
    genre TEXT NOT NULL DEFAULT 'Autre',
    description TEXT NOT NULL DEFAULT '',
    lyrics TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '',
    audio_filename TEXT NOT NULL,
    audio_mime TEXT NOT NULL,
    audio_size_bytes INTEGER NOT NULL,
    duration_seconds REAL NOT NULL,
    bitrate_kbps INTEGER,
    sample_rate INTEGER,
    codec TEXT,
    is_lossless INTEGER NOT NULL DEFAULT 0,
    explicit INTEGER NOT NULL DEFAULT 0,
    cover_filename TEXT,
    accent_color TEXT NOT NULL DEFAULT '#FA243C',
    waveform_json TEXT NOT NULL DEFAULT '[]',
    visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
    plays_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_tracks_user_id ON tracks(user_id);
  CREATE INDEX IF NOT EXISTS idx_tracks_visibility_created ON tracks(visibility, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_tracks_plays ON tracks(plays_count DESC);
  CREATE INDEX IF NOT EXISTS idx_tracks_genre ON tracks(genre);

  CREATE TABLE IF NOT EXISTS likes (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    track_id TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, track_id)
  );

  CREATE TABLE IF NOT EXISTS playlists (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    cover_filename TEXT,
    is_public INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS playlist_tracks (
    playlist_id TEXT NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
    track_id TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    added_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (playlist_id, track_id)
  );

  CREATE TABLE IF NOT EXISTS play_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    track_id TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    played_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_play_history_user_time ON play_history(user_id, played_at DESC);
`);

export interface UserRow {
  id: string;
  email: string;
  username: string;
  display_name: string;
  password_hash: string;
  bio: string;
  avatar_filename: string | null;
  plan: 'free' | 'pro';
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  pro_expires_at: string | null;
  is_admin: number;
  created_at: string;
}

export interface TrackRow {
  id: string;
  user_id: string;
  title: string;
  artist_name: string;
  album_name: string;
  genre: string;
  description: string;
  lyrics: string;
  tags: string;
  audio_filename: string;
  audio_mime: string;
  audio_size_bytes: number;
  duration_seconds: number;
  bitrate_kbps: number | null;
  sample_rate: number | null;
  codec: string | null;
  is_lossless: number;
  explicit: number;
  cover_filename: string | null;
  accent_color: string;
  waveform_json: string;
  visibility: 'public' | 'private';
  plays_count: number;
  created_at: string;
}

export function getUserUsedSeconds(userId: string): number {
  const row = db
    .prepare('SELECT COALESCE(SUM(duration_seconds), 0) AS total FROM tracks WHERE user_id = ?')
    .get(userId) as { total: number };
  return Math.round(row.total * 10) / 10;
}

export function getUserTrackCount(userId: string): number {
  const row = db
    .prepare('SELECT COUNT(*) AS count FROM tracks WHERE user_id = ?')
    .get(userId) as { count: number };
  return row.count;
}

export function serializeUser(user: UserRow) {
  const usedSeconds = getUserUsedSeconds(user.id);
  const trackCount = getUserTrackCount(user.id);
  const isPro = user.plan === 'pro';
  const limitSeconds = isPro ? null : config.freeQuotaSeconds;
  const remainingSeconds = isPro ? null : Math.max(0, config.freeQuotaSeconds - usedSeconds);

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.display_name,
    bio: user.bio,
    avatarUrl: user.avatar_filename ? `/api/media/avatars/${user.avatar_filename}` : null,
    plan: user.plan,
    isPro,
    isAdmin: Boolean(user.is_admin),
    createdAt: user.created_at,
    quota: {
      usedSeconds,
      limitSeconds,
      remainingSeconds,
      percentUsed: isPro
        ? 0
        : Math.min(100, Math.round((usedSeconds / config.freeQuotaSeconds) * 1000) / 10),
      trackCount,
      proPriceEur: config.proPriceEur,
    },
  };
}

export function serializeTrack(
  row: TrackRow & {
    uploader_username?: string;
    uploader_display_name?: string;
    uploader_avatar?: string | null;
    likes_count?: number;
    is_liked?: number;
  }
) {
  let waveform: number[] = [];
  try {
    waveform = JSON.parse(row.waveform_json);
  } catch {
    waveform = [];
  }

  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    artistName: row.artist_name,
    albumName: row.album_name,
    genre: row.genre,
    description: row.description,
    lyrics: row.lyrics,
    tags: row.tags
      ? row.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [],
    streamUrl: `/api/tracks/${row.id}/stream`,
    coverUrl: row.cover_filename ? `/api/media/covers/${row.cover_filename}` : null,
    accentColor: row.accent_color || '#FA243C',
    audioMime: row.audio_mime,
    audioSizeBytes: row.audio_size_bytes,
    durationSeconds: row.duration_seconds,
    bitrateKbps: row.bitrate_kbps,
    sampleRate: row.sample_rate,
    codec: row.codec,
    isLossless: Boolean(row.is_lossless),
    explicit: Boolean(row.explicit),
    waveform,
    visibility: row.visibility,
    playsCount: row.plays_count,
    likesCount: row.likes_count ?? 0,
    isLiked: Boolean(row.is_liked),
    createdAt: row.created_at,
    uploader: {
      id: row.user_id,
      username: row.uploader_username || '',
      displayName: row.uploader_display_name || row.artist_name,
      avatarUrl: row.uploader_avatar ? `/api/media/avatars/${row.uploader_avatar}` : null,
    },
  };
}
