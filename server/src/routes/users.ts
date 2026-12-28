import { Router } from 'express';
import { db, serializeTrack } from '../db.js';
import { optionalAuth } from '../auth.js';

const router = Router();

router.get('/', (_req, res) => {
  const rows = db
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
      LEFT JOIN tracks t ON t.user_id = u.id AND t.visibility = 'public'
      GROUP BY u.id
      HAVING tracksCount > 0
      ORDER BY totalPlays DESC, tracksCount DESC
      LIMIT 50`
    )
    .all();

  res.json({
    users: rows.map((u: any) => ({
      id: u.id,
      username: u.username,
      displayName: u.displayName,
      bio: u.bio,
      avatarUrl: u.avatarFilename ? `/api/media/avatars/${u.avatarFilename}` : null,
      isPro: u.plan === 'pro',
      tracksCount: u.tracksCount,
      totalPlays: u.totalPlays,
    })),
  });
});

router.get('/:username', optionalAuth, (req, res) => {
  const uid = req.user?.id;
  const user = db
    .prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?)')
    .get(req.params.username) as any;

  if (!user) {
    res.status(404).json({ error: 'Artiste introuvable.' });
    return;
  }

  const visibilitySql = uid === user.id ? '' : `AND t.visibility = 'public'`;
  const tracks = db
    .prepare(
      `SELECT
        t.*,
        u.username AS uploader_username,
        u.display_name AS uploader_display_name,
        u.avatar_filename AS uploader_avatar,
        (SELECT COUNT(*) FROM likes l WHERE l.track_id = t.id) AS likes_count,
        ${
          uid
            ? `EXISTS(SELECT 1 FROM likes l2 WHERE l2.track_id = t.id AND l2.user_id = '${uid.replace(/'/g, '')}') AS is_liked`
            : '0 AS is_liked'
        }
      FROM tracks t
      JOIN users u ON u.id = t.user_id
      WHERE t.user_id = ? ${visibilitySql}
      ORDER BY t.created_at DESC`
    )
    .all(user.id) as any[];

  const totalPlays = tracks.reduce((sum, t) => sum + (t.plays_count || 0), 0);

  res.json({
    artist: {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      bio: user.bio,
      avatarUrl: user.avatar_filename ? `/api/media/avatars/${user.avatar_filename}` : null,
      isPro: user.plan === 'pro',
      tracksCount: tracks.length,
      totalPlays,
      createdAt: user.created_at,
    },
    tracks: tracks.map(serializeTrack),
  });
});

export default router;
