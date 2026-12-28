import path from 'node:path';
import fs from 'node:fs';
import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import {
  db,
  getUserUsedSeconds,
  serializeTrack,
  serializeUser,
  type TrackRow,
  type UserRow,
} from '../db.js';
import { optionalAuth, requireAuth } from '../auth.js';
import { inspectAudioFile, pickAccentColor } from '../audio.js';

const router = Router();

const ALLOWED_AUDIO_EXTS = new Set([
  '.mp3',
  '.wav',
  '.flac',
  '.m4a',
  '.aac',
  '.ogg',
  '.opus',
  '.aiff',
  '.aif',
  '.webm',
  '.mp4',
]);

const uploadStorage = multer.diskStorage({
  destination: (_req, file, cb) => {
    if (file.fieldname === 'cover') cb(null, config.coversDir);
    else cb(null, config.audioDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.fieldname === 'cover') {
      const safeImg = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
      cb(null, `${uuidv4()}${safeImg}`);
    } else {
      const safeAud = ALLOWED_AUDIO_EXTS.has(ext) ? ext : '.mp3';
      cb(null, `${uuidv4()}${safeAud}`);
    }
  },
});

const uploadFields = multer({
  storage: uploadStorage,
  limits: {
    fileSize: config.maxAudioFileBytes,
    files: 2,
  },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'audio') {
      const ext = path.extname(file.originalname).toLowerCase();
      if (file.mimetype.startsWith('audio/') || file.mimetype === 'video/mp4' || ALLOWED_AUDIO_EXTS.has(ext)) {
        cb(null, true);
      } else {
        cb(new Error('Format audio non supporté. Utilisez MP3, WAV, FLAC, M4A, AAC ou OGG.'));
      }
      return;
    }
    if (file.fieldname === 'cover') {
      if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) cb(null, true);
      else cb(new Error('Format d’image non supporté pour la pochette.'));
      return;
    }
    cb(null, false);
  },
});

function buildTrackSelect(currentUserId?: string) {
  return `
    SELECT
      t.*,
      u.username AS uploader_username,
      u.display_name AS uploader_display_name,
      u.avatar_filename AS uploader_avatar,
      (SELECT COUNT(*) FROM likes l WHERE l.track_id = t.id) AS likes_count,
      ${
        currentUserId
          ? `EXISTS(SELECT 1 FROM likes l2 WHERE l2.track_id = t.id AND l2.user_id = '${currentUserId.replace(/'/g, '')}') AS is_liked`
          : '0 AS is_liked'
      }
    FROM tracks t
    JOIN users u ON u.id = t.user_id
  `;
}

const MIME_BY_EXT: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.m4a': 'audio/mp4',
  '.mp4': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/opus',
  '.aiff': 'audio/aiff',
  '.aif': 'audio/aiff',
  '.webm': 'audio/webm',
};

function safeUnlink(filePath?: string | null) {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore cleanup errors
    }
  }
}

router.get('/home', optionalAuth, (req, res) => {
  const uid = req.user?.id;
  const select = buildTrackSelect(uid);

  const publicFilter = uid
    ? `(t.visibility = 'public' OR t.user_id = ?)`
    : `t.visibility = 'public'`;
  const params = uid ? [uid] : [];

  const topPicks = db
    .prepare(`${select} WHERE ${publicFilter} ORDER BY (t.plays_count * 2 + (SELECT COUNT(*) FROM likes l WHERE l.track_id = t.id) * 5) DESC, t.created_at DESC LIMIT 8`)
    .all(...params) as any[];

  const newReleases = db
    .prepare(`${select} WHERE ${publicFilter} ORDER BY t.created_at DESC LIMIT 18`)
    .all(...params) as any[];

  const trending = db
    .prepare(`${select} WHERE ${publicFilter} ORDER BY t.plays_count DESC, t.created_at DESC LIMIT 15`)
    .all(...params) as any[];

  let recentlyPlayed: any[] = [];
  if (uid) {
    recentlyPlayed = db
      .prepare(
        `SELECT
          t.*,
          u.username AS uploader_username,
          u.display_name AS uploader_display_name,
          u.avatar_filename AS uploader_avatar,
          (SELECT COUNT(*) FROM likes l WHERE l.track_id = t.id) AS likes_count,
          EXISTS(SELECT 1 FROM likes l2 WHERE l2.track_id = t.id AND l2.user_id = ?) AS is_liked,
          MAX(ph.played_at) AS last_played_at
        FROM play_history ph
        JOIN tracks t ON t.id = ph.track_id
        JOIN users u ON u.id = t.user_id
        WHERE ph.user_id = ? AND (t.visibility = 'public' OR t.user_id = ?)
        GROUP BY t.id
        ORDER BY last_played_at DESC
        LIMIT 12`
      )
      .all(uid, uid, uid) as any[];
  }

  const creators = db
    .prepare(
      `SELECT
        u.id,
        u.username,
        u.display_name AS displayName,
        u.bio,
        u.avatar_filename AS avatarFilename,
        u.plan,
        COUNT(t.id) AS tracksCount,
        COALESCE(SUM(t.plays_count), 0) AS totalPlays
      FROM users u
      JOIN tracks t ON t.user_id = u.id AND t.visibility = 'public'
      GROUP BY u.id
      ORDER BY totalPlays DESC, tracksCount DESC
      LIMIT 12`
    )
    .all()
    .map((c: any) => ({
      id: c.id,
      username: c.username,
      displayName: c.displayName,
      bio: c.bio,
      avatarUrl: c.avatarFilename ? `/api/media/avatars/${c.avatarFilename}` : null,
      isPro: c.plan === 'pro',
      tracksCount: c.tracksCount,
      totalPlays: c.totalPlays,
    }));

  const genres = db
    .prepare(
      `SELECT genre, COUNT(*) AS count
       FROM tracks
       WHERE visibility = 'public'
       GROUP BY genre
       ORDER BY count DESC`
    )
    .all();

  res.json({
    topPicks: topPicks.map(serializeTrack),
    recentlyPlayed: recentlyPlayed.map(serializeTrack),
    newReleases: newReleases.map(serializeTrack),
    trending: trending.map(serializeTrack),
    creators,
    genres,
  });
});

router.get('/', optionalAuth, (req, res) => {
  const uid = req.user?.id;
  const q = String(req.query.q || '').trim();
  const genre = String(req.query.genre || '').trim();
  const sort = String(req.query.sort || 'recent');
  const mine = req.query.mine === '1' || req.query.mine === 'true';
  const liked = req.query.liked === '1' || req.query.liked === 'true';
  const userId = String(req.query.userId || '').trim();
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)));
  const offset = Math.max(0, Number(req.query.offset || 0));

  const conditions: string[] = [];
  const params: any[] = [];

  if (mine) {
    if (!uid) {
      res.status(401).json({ error: 'Connexion requise.' });
      return;
    }
    conditions.push('t.user_id = ?');
    params.push(uid);
  } else if (liked) {
    if (!uid) {
      res.status(401).json({ error: 'Connexion requise.' });
      return;
    }
    conditions.push('EXISTS(SELECT 1 FROM likes lf WHERE lf.track_id = t.id AND lf.user_id = ?)');
    params.push(uid);
    conditions.push(`(t.visibility = 'public' OR t.user_id = ?)`);
    params.push(uid);
  } else if (userId) {
    conditions.push('t.user_id = ?');
    params.push(userId);
    if (uid !== userId) {
      conditions.push(`t.visibility = 'public'`);
    }
  } else {
    if (uid) {
      conditions.push(`(t.visibility = 'public' OR t.user_id = ?)`);
      params.push(uid);
    } else {
      conditions.push(`t.visibility = 'public'`);
    }
  }

  if (genre && genre !== 'Tous') {
    conditions.push('LOWER(t.genre) = LOWER(?)');
    params.push(genre);
  }

  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      '(t.title LIKE ? OR t.artist_name LIKE ? OR t.album_name LIKE ? OR t.genre LIKE ? OR t.tags LIKE ? OR u.username LIKE ?)'
    );
    params.push(pattern, pattern, pattern, pattern, pattern, pattern);
  }

  const orderBy =
    sort === 'popular' || sort === 'trending'
      ? 't.plays_count DESC, t.created_at DESC'
      : 't.created_at DESC';

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(`${buildTrackSelect(uid)} ${whereClause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as any[];

  res.json({ tracks: rows.map(serializeTrack) });
});

router.get('/:id', optionalAuth, (req, res) => {
  const uid = req.user?.id;
  const row = db
    .prepare(`${buildTrackSelect(uid)} WHERE t.id = ?`)
    .get(req.params.id) as any;

  if (!row || (row.visibility === 'private' && row.user_id !== uid)) {
    res.status(404).json({ error: 'Morceau introuvable.' });
    return;
  }

  res.json({ track: serializeTrack(row) });
});

router.post(
  '/',
  requireAuth,
  (req, res, next) => {
    uploadFields.fields([
      { name: 'audio', maxCount: 1 },
      { name: 'cover', maxCount: 1 },
    ])(req, res, (err) => {
      if (err) {
        const msg =
          err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
            ? `Fichier trop volumineux (max ${Math.round(config.maxAudioFileBytes / 1024 / 1024)} Mo).`
            : err.message || 'Erreur lors de l’envoi du fichier.';
        res.status(400).json({ error: msg });
        return;
      }
      next();
    });
  },
  async (req, res) => {
    const files = (req.files || {}) as Record<string, Express.Multer.File[]>;
    const audioFile = files.audio?.[0];
    const coverFile = files.cover?.[0];

    if (!audioFile) {
      safeUnlink(coverFile?.path);
      res.status(400).json({ error: 'Veuillez sélectionner un fichier audio.' });
      return;
    }

    try {
      const inspection = await inspectAudioFile(audioFile.path);
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as UserRow;

      // Enforce 45-minute free tier upload quota atomically
      if (user.plan !== 'pro') {
        const usedSeconds = getUserUsedSeconds(user.id);
        const remainingSeconds = Math.max(0, config.freeQuotaSeconds - usedSeconds);
        if (usedSeconds + inspection.durationSeconds > config.freeQuotaSeconds) {
          safeUnlink(audioFile.path);
          safeUnlink(coverFile?.path);
          res.status(402).json({
            code: 'QUOTA_EXCEEDED',
            error: `Limite gratuite de ${Math.round(config.freeQuotaSeconds / 60)} minutes atteinte. Passez à Ondza Pro (${config.proPriceEur.toFixed(2).replace('.', ',')} €/mois) pour uploader en illimité.`,
            quota: {
              usedSeconds,
              limitSeconds: config.freeQuotaSeconds,
              remainingSeconds,
              trackDurationSeconds: Math.round(inspection.durationSeconds),
              proPriceEur: config.proPriceEur,
            },
          });
          return;
        }
      }

      let coverFilename: string | null = coverFile ? coverFile.filename : null;

      // Auto-extract embedded cover art from ID3/MP4/FLAC tags if user didn't upload one
      if (!coverFilename && inspection.embeddedCover) {
        const ext = inspection.embeddedCover.format.includes('png') ? '.png' : '.jpg';
        const extractedName = `${uuidv4()}${ext}`;
        fs.writeFileSync(
          path.join(config.coversDir, extractedName),
          Buffer.from(inspection.embeddedCover.data)
        );
        coverFilename = extractedName;
      }

      const fallbackTitle = path
        .basename(audioFile.originalname, path.extname(audioFile.originalname))
        .replace(/[_-]+/g, ' ')
        .trim();

      const title = String(req.body.title || inspection.title || fallbackTitle || 'Sans titre')
        .trim()
        .slice(0, 120);
      const artistName = String(req.body.artistName || inspection.artist || user.display_name)
        .trim()
        .slice(0, 100);
      const albumName = String(req.body.albumName || inspection.album || '')
        .trim()
        .slice(0, 120);
      const genre = String(req.body.genre || inspection.genre || 'Électro')
        .trim()
        .slice(0, 50);
      const description = String(req.body.description || '').trim().slice(0, 4000);
      const lyrics = String(req.body.lyrics || '').trim().slice(0, 12000);
      const tags = String(req.body.tags || '').trim().slice(0, 300);
      const visibility = req.body.visibility === 'private' ? 'private' : 'public';
      const explicit = req.body.explicit === 'true' || req.body.explicit === '1' ? 1 : 0;
      const accentColor =
        typeof req.body.accentColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(req.body.accentColor)
          ? req.body.accentColor
          : pickAccentColor(`${title}:${artistName}`);

      const ext = path.extname(audioFile.filename).toLowerCase();
      const mime =
        MIME_BY_EXT[ext] ||
        (audioFile.mimetype.startsWith('audio/') ? audioFile.mimetype : 'audio/mpeg');

      const trackId = uuidv4();
      db.prepare(
        `INSERT INTO tracks (
          id, user_id, title, artist_name, album_name, genre, description, lyrics, tags,
          audio_filename, audio_mime, audio_size_bytes, duration_seconds,
          bitrate_kbps, sample_rate, codec, is_lossless, explicit,
          cover_filename, accent_color, waveform_json, visibility
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        trackId,
        user.id,
        title,
        artistName,
        albumName,
        genre,
        description,
        lyrics,
        tags,
        audioFile.filename,
        mime,
        audioFile.size,
        inspection.durationSeconds,
        inspection.bitrateKbps,
        inspection.sampleRate,
        inspection.codec,
        inspection.isLossless ? 1 : 0,
        explicit,
        coverFilename,
        accentColor,
        JSON.stringify(inspection.waveform),
        visibility
      );

      const created = db
        .prepare(`${buildTrackSelect(user.id)} WHERE t.id = ?`)
        .get(trackId) as any;
      const refreshedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as UserRow;

      res.status(201).json({
        track: serializeTrack(created),
        user: serializeUser(refreshedUser),
      });
    } catch (err: any) {
      safeUnlink(audioFile.path);
      safeUnlink(coverFile?.path);
      res.status(400).json({ error: err?.message || 'Impossible de traiter le fichier audio.' });
    }
  }
);

router.patch('/:id', requireAuth, (req, res) => {
  const track = db.prepare('SELECT * FROM tracks WHERE id = ?').get(req.params.id) as
    | TrackRow
    | undefined;
  if (!track) {
    res.status(404).json({ error: 'Morceau introuvable.' });
    return;
  }
  if (track.user_id !== req.user!.id && !req.user!.is_admin) {
    res.status(403).json({ error: 'Action non autorisée.' });
    return;
  }

  const title =
    typeof req.body.title === 'string' && req.body.title.trim()
      ? req.body.title.trim().slice(0, 120)
      : track.title;
  const artistName =
    typeof req.body.artistName === 'string' && req.body.artistName.trim()
      ? req.body.artistName.trim().slice(0, 100)
      : track.artist_name;
  const albumName =
    typeof req.body.albumName === 'string' ? req.body.albumName.trim().slice(0, 120) : track.album_name;
  const genre =
    typeof req.body.genre === 'string' && req.body.genre.trim()
      ? req.body.genre.trim().slice(0, 50)
      : track.genre;
  const description =
    typeof req.body.description === 'string'
      ? req.body.description.trim().slice(0, 4000)
      : track.description;
  const lyrics =
    typeof req.body.lyrics === 'string' ? req.body.lyrics.trim().slice(0, 12000) : track.lyrics;
  const visibility =
    req.body.visibility === 'private' || req.body.visibility === 'public'
      ? req.body.visibility
      : track.visibility;

  db.prepare(
    `UPDATE tracks
     SET title = ?, artist_name = ?, album_name = ?, genre = ?, description = ?, lyrics = ?, visibility = ?
     WHERE id = ?`
  ).run(title, artistName, albumName, genre, description, lyrics, visibility, track.id);

  const updated = db
    .prepare(`${buildTrackSelect(req.user!.id)} WHERE t.id = ?`)
    .get(track.id) as any;
  res.json({ track: serializeTrack(updated) });
});

router.delete('/:id', requireAuth, (req, res) => {
  const track = db.prepare('SELECT * FROM tracks WHERE id = ?').get(req.params.id) as
    | TrackRow
    | undefined;
  if (!track) {
    res.status(404).json({ error: 'Morceau introuvable.' });
    return;
  }
  if (track.user_id !== req.user!.id && !req.user!.is_admin) {
    res.status(403).json({ error: 'Action non autorisée.' });
    return;
  }

  db.prepare('DELETE FROM tracks WHERE id = ?').run(track.id);
  safeUnlink(path.join(config.audioDir, track.audio_filename));
  if (track.cover_filename) {
    safeUnlink(path.join(config.coversDir, track.cover_filename));
  }

  const refreshedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as UserRow;
  res.json({ ok: true, user: serializeUser(refreshedUser) });
});

// HTTP Range streaming (206 Partial Content — required for iOS Safari audio playback & seeking!)
router.get('/:id/stream', optionalAuth, (req, res) => {
  const track = db.prepare('SELECT * FROM tracks WHERE id = ?').get(req.params.id) as
    | TrackRow
    | undefined;
  if (!track || (track.visibility === 'private' && track.user_id !== req.user?.id)) {
    res.status(404).json({ error: 'Morceau introuvable.' });
    return;
  }

  const filePath = path.join(config.audioDir, track.audio_filename);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Fichier audio introuvable sur le serveur.' });
    return;
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const contentType = track.audio_mime || 'audio/mpeg';
  const rangeHeader = req.headers.range;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'private, no-store');

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader);
    if (!match || (!match[1] && !match[2])) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
      return;
    }

    const start = match[1] ? Number(match[1]) : Math.max(0, fileSize - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : fileSize - 1;

    if (isNaN(start) || isNaN(end) || start > end || start >= fileSize) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
      return;
    }

    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', String(chunkSize));

    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.status(200);
    res.setHeader('Content-Length', String(fileSize));
    fs.createReadStream(filePath).pipe(res);
  }
});

router.post('/:id/play', optionalAuth, (req, res) => {
  const track = db.prepare('SELECT id, visibility, user_id FROM tracks WHERE id = ?').get(req.params.id) as
    | { id: string; visibility: string; user_id: string }
    | undefined;
  if (!track || (track.visibility === 'private' && track.user_id !== req.user?.id)) {
    res.status(404).json({ error: 'Morceau introuvable.' });
    return;
  }

  db.prepare('UPDATE tracks SET plays_count = plays_count + 1 WHERE id = ?').run(track.id);
  if (req.user) {
    db.prepare('INSERT INTO play_history (user_id, track_id) VALUES (?, ?)').run(
      req.user.id,
      track.id
    );
  }
  res.json({ ok: true });
});

router.post('/:id/like', requireAuth, (req, res) => {
  const track = db.prepare("SELECT id FROM tracks WHERE id = ? AND (visibility = 'public' OR user_id = ?)").get(req.params.id, req.user!.id);
  if (!track) {
    res.status(404).json({ error: 'Morceau introuvable.' });
    return;
  }

  const existing = db
    .prepare('SELECT 1 FROM likes WHERE user_id = ? AND track_id = ?')
    .get(req.user!.id, req.params.id);

  let liked = false;
  if (existing) {
    db.prepare('DELETE FROM likes WHERE user_id = ? AND track_id = ?').run(
      req.user!.id,
      req.params.id
    );
    liked = false;
  } else {
    db.prepare('INSERT INTO likes (user_id, track_id) VALUES (?, ?)').run(
      req.user!.id,
      req.params.id
    );
    liked = true;
  }

  const count = (
    db.prepare('SELECT COUNT(*) AS c FROM likes WHERE track_id = ?').get(req.params.id) as {
      c: number;
    }
  ).c;

  res.json({ liked, likesCount: count });
});

export default router;
