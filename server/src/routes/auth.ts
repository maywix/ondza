import path from 'node:path';
import fs from 'node:fs';
import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import { db, serializeUser, type UserRow } from '../db.js';
import {
  clearAuthCookie,
  hashPassword,
  optionalAuth,
  requireAuth,
  setAuthCookie,
  signAuthToken,
  verifyPassword,
} from '../auth.js';

const router = Router();

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.avatarsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `${uuidv4()}${safeExt}`);
  },
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Format image invalide pour l’avatar.'));
  },
});

router.post('/register', (req, res) => {
  const { email, username, displayName, password } = req.body ?? {};

  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUsername = String(username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
  const cleanDisplayName = String(displayName || username || '').trim();
  const rawPassword = String(password || '');

  if (!cleanEmail || !cleanEmail.includes('@')) {
    res.status(400).json({ error: 'Adresse e-mail invalide.' });
    return;
  }
  if (cleanUsername.length < 2 || cleanUsername.length > 30) {
    res.status(400).json({ error: 'Le nom d’utilisateur doit contenir entre 2 et 30 caractères.' });
    return;
  }
  if (rawPassword.length < 6) {
    res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM users WHERE email = ? OR username = ?')
    .get(cleanEmail, cleanUsername);
  if (existing) {
    res.status(409).json({ error: 'Cet e-mail ou ce nom d’utilisateur est déjà utilisé.' });
    return;
  }

  const id = uuidv4();
  const passwordHash = hashPassword(rawPassword);
  const count = (db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number }).c;
  const isAdmin = count === 0 ? 1 : 0;

  db.prepare(
    `INSERT INTO users (id, email, username, display_name, password_hash, is_admin)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, cleanEmail, cleanUsername, cleanDisplayName || cleanUsername, passwordHash, isAdmin);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow;
  const token = signAuthToken(user.id);
  setAuthCookie(res, token);

  res.status(201).json({
    token,
    user: serializeUser(user),
  });
});

router.post('/login', (req, res) => {
  const { identifier, email, password } = req.body ?? {};
  const lookup = String(identifier || email || '').trim().toLowerCase();
  const rawPassword = String(password || '');

  if (!lookup || !rawPassword) {
    res.status(400).json({ error: 'Identifiant et mot de passe requis.' });
    return;
  }

  const user = db
    .prepare('SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(username) = ?')
    .get(lookup, lookup) as UserRow | undefined;

  if (!user || !verifyPassword(rawPassword, user.password_hash)) {
    res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
    return;
  }

  const token = signAuthToken(user.id);
  setAuthCookie(res, token);

  res.json({
    token,
    user: serializeUser(user),
  });
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', optionalAuth, (req, res) => {
  if (!req.user) {
    res.json({ user: null });
    return;
  }
  res.json({ user: serializeUser(req.user) });
});

router.patch('/profile', requireAuth, uploadAvatar.single('avatar'), (req, res) => {
  const user = req.user!;
  const displayName =
    typeof req.body.displayName === 'string' && req.body.displayName.trim()
      ? req.body.displayName.trim().slice(0, 60)
      : user.display_name;
  const bio =
    typeof req.body.bio === 'string' ? req.body.bio.trim().slice(0, 400) : user.bio;

  let avatarFilename = user.avatar_filename;
  if (req.file) {
    if (user.avatar_filename) {
      const oldPath = path.join(config.avatarsDir, user.avatar_filename);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    avatarFilename = req.file.filename;
  }

  db.prepare(
    `UPDATE users SET display_name = ?, bio = ?, avatar_filename = ? WHERE id = ?`
  ).run(displayName, bio, avatarFilename, user.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as UserRow;
  res.json({ user: serializeUser(updated) });
});

export default router;
