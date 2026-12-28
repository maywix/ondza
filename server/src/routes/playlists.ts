import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db, serializeTrack } from '../db.js';
import { optionalAuth, requireAuth } from '../auth.js';

const router = Router();

function serializePlaylist(row: any) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    isPublic: Boolean(row.is_public),
    coverUrl: row.cover_filename
      ? `/api/media/covers/${row.cover_filename}`
      : row.first_track_cover
        ? `/api/media/covers/${row.first_track_cover}`
        : null,
    trackCount: row.track_count ?? 0,
    ownerName: row.owner_display_name || '',
    ownerUsername: row.owner_username || '',
    createdAt: row.created_at,
  };
}

router.get('/', optionalAuth, (req, res) => {
  const uid = req.user?.id;
  const mine = req.query.mine === '1';

  let where = 'p.is_public = 1';
  const params: any[] = [];
  if (mine) {
    if (!uid) {
      res.status(401).json({ error: 'Connexion requise.' });
      return;
    }
    where = 'p.user_id = ?';
    params.push(uid);
  } else if (uid) {
    where = '(p.is_public = 1 OR p.user_id = ?)';
    params.push(uid);
  }

  const rows = db
    .prepare(
      `SELECT
        p.*,
        u.display_name AS owner_display_name,
        u.username AS owner_username,
        (SELECT COUNT(*) FROM playlist_tracks pt JOIN tracks t ON t.id = pt.track_id WHERE pt.playlist_id = p.id AND (t.visibility = 'public' OR t.user_id = ?)) AS track_count,
        (SELECT t.cover_filename FROM playlist_tracks pt2 JOIN tracks t ON t.id = pt2.track_id WHERE pt2.playlist_id = p.id AND (t.visibility = 'public' OR t.user_id = ?) AND t.cover_filename IS NOT NULL ORDER BY pt2.position ASC LIMIT 1) AS first_track_cover
      FROM playlists p
      JOIN users u ON u.id = p.user_id
      WHERE ${where}
      ORDER BY p.created_at DESC`
    )
    .all(uid ?? null, uid ?? null, ...params);

  res.json({ playlists: rows.map(serializePlaylist) });
});

router.get('/:id', optionalAuth, (req, res) => {
  const uid = req.user?.id;
  const row = db
    .prepare(
      `SELECT
        p.*,
        u.display_name AS owner_display_name,
        u.username AS owner_username,
        (SELECT COUNT(*) FROM playlist_tracks pt JOIN tracks t ON t.id = pt.track_id WHERE pt.playlist_id = p.id AND (t.visibility = 'public' OR t.user_id = ?)) AS track_count,
        (SELECT t.cover_filename FROM playlist_tracks pt2 JOIN tracks t ON t.id = pt2.track_id WHERE pt2.playlist_id = p.id AND (t.visibility = 'public' OR t.user_id = ?) AND t.cover_filename IS NOT NULL ORDER BY pt2.position ASC LIMIT 1) AS first_track_cover
      FROM playlists p
      JOIN users u ON u.id = p.user_id
      WHERE p.id = ?`
    )
    .get(uid ?? null, uid ?? null, req.params.id) as any;

  if (!row || (!row.is_public && row.user_id !== uid)) {
    res.status(404).json({ error: 'Playlist introuvable.' });
    return;
  }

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
      FROM playlist_tracks pt
      JOIN tracks t ON t.id = pt.track_id
      JOIN users u ON u.id = t.user_id
      WHERE pt.playlist_id = ? AND (t.visibility = 'public' OR t.user_id = ?)
      ORDER BY pt.position ASC, pt.added_at ASC`
    )
    .all(row.id, uid || '') as any[];

  res.json({
    playlist: serializePlaylist(row),
    tracks: tracks.map(serializeTrack),
  });
});

router.post('/', requireAuth, (req, res) => {
  const title = String(req.body?.title || '').trim().slice(0, 100);
  const description = String(req.body?.description || '').trim().slice(0, 500);
  const isPublic = req.body?.isPublic === false ? 0 : 1;

  if (!title) {
    res.status(400).json({ error: 'Le nom de la playlist est requis.' });
    return;
  }

  const id = uuidv4();
  db.prepare(
    `INSERT INTO playlists (id, user_id, title, description, is_public) VALUES (?, ?, ?, ?, ?)`
  ).run(id, req.user!.id, title, description, isPublic);

  const created = db
    .prepare(
      `SELECT p.*, u.display_name AS owner_display_name, u.username AS owner_username, 0 AS track_count
       FROM playlists p JOIN users u ON u.id = p.user_id WHERE p.id = ?`
    )
    .get(id);

  res.status(201).json({ playlist: serializePlaylist(created) });
});

router.delete('/:id', requireAuth, (req, res) => {
  const row = db.prepare('SELECT user_id FROM playlists WHERE id = ?').get(req.params.id) as
    | { user_id: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Playlist introuvable.' });
    return;
  }
  if (row.user_id !== req.user!.id && !req.user!.is_admin) {
    res.status(403).json({ error: 'Action non autorisée.' });
    return;
  }
  db.prepare('DELETE FROM playlists WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/:id/tracks', requireAuth, (req, res) => {
  const trackId = String(req.body?.trackId || '').trim();
  const playlist = db.prepare('SELECT * FROM playlists WHERE id = ?').get(req.params.id) as any;
  if (!playlist || playlist.user_id !== req.user!.id) {
    res.status(404).json({ error: 'Playlist introuvable.' });
    return;
  }
  const track = db.prepare("SELECT id FROM tracks WHERE id = ? AND (visibility = 'public' OR user_id = ?)").get(trackId, req.user!.id);
  if (!track) {
    res.status(404).json({ error: 'Morceau introuvable.' });
    return;
  }
  const posRow = db
    .prepare('SELECT COALESCE(MAX(position), -1) + 1 AS nextPos FROM playlist_tracks WHERE playlist_id = ?')
    .get(playlist.id) as { nextPos: number };

  db.prepare(
    `INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)`
  ).run(playlist.id, trackId, posRow.nextPos);

  res.json({ ok: true });
});

router.delete('/:id/tracks/:trackId', requireAuth, (req, res) => {
  const playlist = db.prepare('SELECT * FROM playlists WHERE id = ?').get(req.params.id) as any;
  if (!playlist || playlist.user_id !== req.user!.id) {
    res.status(404).json({ error: 'Playlist introuvable.' });
    return;
  }
  db.prepare('DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?').run(
    playlist.id,
    req.params.trackId
  );
  res.json({ ok: true });
});

export default router;
