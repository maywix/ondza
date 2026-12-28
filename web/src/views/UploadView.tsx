import React, { useEffect, useRef, useState } from 'react';
import { ApiError, api, formatDuration, formatMinutesPrecise } from '../api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types';
import { MusicNoteIcon, SparkleCrownIcon, UploadCloudIcon } from '../components/Icons';
import { TrackRow } from '../components/TrackRow';

interface UploadViewProps {
  onOpenAccount: () => void;
  onOpenPaywall: () => void;
  onUploaded: (track: Track) => void;
  onTrackMore: (track: Track) => void;
  onToast: (msg: string) => void;
  refreshKey: number;
}

const GENRES = [
  'Électro',
  'Rap / Hip-Hop',
  'R&B / Soul',
  'Pop',
  'Lo-Fi',
  'Ambient',
  'House',
  'Rock',
  'Jazz',
  'Classique',
  'Autre',
];

export const UploadView: React.FC<UploadViewProps> = ({
  onOpenAccount,
  onOpenPaywall,
  onUploaded,
  onTrackMore,
  onToast,
  refreshKey,
}) => {
  const { user, setUser } = useAuth();
  const { playTrack } = usePlayer();

  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [detectedDuration, setDetectedDuration] = useState<number | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState(user?.displayName || '');
  const [albumName, setAlbumName] = useState('');
  const [genre, setGenre] = useState('Électro');
  const [tags, setTags] = useState('');
  const [description, setDescription] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [explicit, setExplicit] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [myTracks, setMyTracks] = useState<Track[]>([]);

  useEffect(() => {
    if (user && !artistName) {
      setArtistName(user.displayName);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setMyTracks([]);
      return;
    }
    api
      .getTracks({ mine: true, limit: 100 })
      .then((res) => setMyTracks(res.tracks))
      .catch(() => {});
  }, [user?.id, refreshKey]);

  const handleSelectAudio = (file: File | null) => {
    if (!file) return;
    setError('');
    setAudioFile(file);

    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    if (!title) setTitle(baseName);

    // Client-side preview duration detection
    const url = URL.createObjectURL(file);
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setDetectedDuration(probe.duration);
      }
      URL.revokeObjectURL(url);
    };
    probe.onerror = () => {
      setDetectedDuration(null);
      URL.revokeObjectURL(url);
    };
  };

  const handleSelectCover = (file: File | null) => {
    if (!file) return;
    setCoverFile(file);
    const url = URL.createObjectURL(file);
    setCoverPreview(url);
  };

  const willExceedQuota =
    Boolean(user && !user.isPro && detectedDuration !== null) &&
    (user!.quota.usedSeconds + (detectedDuration || 0) > (user!.quota.limitSeconds ?? 2700));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAccount();
      return;
    }
    if (!audioFile) {
      setError('Sélectionnez un fichier audio à uploader.');
      return;
    }

    setError('');
    setUploading(true);
    setProgress(0);

    try {
      const fd = new FormData();
      fd.append('audio', audioFile);
      if (coverFile) fd.append('cover', coverFile);
      fd.append('title', title.trim() || audioFile.name);
      fd.append('artistName', artistName.trim() || user.displayName);
      fd.append('albumName', albumName.trim());
      fd.append('genre', genre);
      fd.append('tags', tags.trim());
      fd.append('description', description.trim());
      fd.append('lyrics', lyrics.trim());
      fd.append('visibility', visibility);
      fd.append('explicit', explicit ? 'true' : 'false');

      const res = await api.uploadTrack(fd, (pct) => setProgress(pct));
      setUser(res.user);
      onUploaded(res.track);
      setMyTracks((prev) => [res.track, ...prev]);

      // Reset form
      setAudioFile(null);
      setDetectedDuration(null);
      setCoverFile(null);
      setCoverPreview(null);
      setTitle('');
      setAlbumName('');
      setTags('');
      setDescription('');
      setLyrics('');
      setExplicit(false);
      if (audioInputRef.current) audioInputRef.current.value = '';
      if (coverInputRef.current) coverInputRef.current.value = '';

      onToast(`« ${res.track.title} » est en ligne !`);
      playTrack(res.track, [res.track, ...myTracks]);
    } catch (err: any) {
      if (err instanceof ApiError && err.code === 'QUOTA_EXCEEDED') {
        setError(err.message);
        onOpenPaywall();
      } else {
        setError(err?.message || 'Erreur lors de l’upload.');
      }
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div>
      <header className="am-page-header">
        <h1 className="am-large-title">Uploader</h1>
        <button
          type="button"
          className={`am-avatar-btn ${!user ? 'guest' : ''}`}
          onClick={onOpenAccount}
          aria-label="Compte"
        >
          {user ? user.displayName.slice(0, 1).toUpperCase() : <span style={{ fontSize: 13 }}>Moi</span>}
        </button>
      </header>

      <div style={{ padding: '0 20px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Quota / Plan Card */}
        {user ? (
          <div className="ios-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: user.isPro ? '#30D158' : 'var(--am-red)' }}>
                  {user.isPro ? 'Ondza Pro · Illimité' : 'Plan Gratuit · 45 minutes'}
                </div>
                <div style={{ fontSize: 16, fontWeight: 600, marginTop: 3 }}>
                  {user.isPro
                    ? `${formatMinutesPrecise(user.quota.usedSeconds)} hébergés · Sans limite`
                    : `${formatMinutesPrecise(user.quota.usedSeconds)} / 45 min utilisés`}
                </div>
              </div>
              {!user.isPro && (
                <button
                  type="button"
                  onClick={onOpenPaywall}
                  style={{
                    padding: '8px 13px',
                    borderRadius: 99,
                    background: 'var(--am-red)',
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    flexShrink: 0,
                  }}
                >
                  <SparkleCrownIcon size={14} />
                  Illimité · 5,99 €
                </button>
              )}
            </div>

            {!user.isPro && (
              <>
                <div className="am-quota-bar-bg" style={{ marginTop: 12 }}>
                  <div
                    className="am-quota-bar-fill"
                    style={{ width: `${Math.max(2, user.quota.percentUsed)}%` }}
                  />
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--am-text-secondary)', marginTop: 7 }}>
                  Il vous reste <strong>{formatMinutesPrecise(user.quota.remainingSeconds ?? 0)}</strong>. Passez à Ondza Pro (5,99 €/mois) pour uploader sans limite.
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="ios-card" style={{ padding: 24, textAlign: 'center' }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: 'var(--am-red-soft)',
                color: 'var(--am-red)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
              }}
            >
              <UploadCloudIcon size={28} />
            </div>
            <div style={{ fontSize: 19, fontWeight: 700 }}>Partagez vos sons avec tout le monde</div>
            <p style={{ fontSize: 14.5, color: 'var(--am-text-secondary)', margin: '8px 0 18px', lineHeight: 1.45 }}>
              Créez un compte gratuit pour obtenir <strong>45 minutes d’upload</strong> sur le serveur, ou passez à <strong>5,99 €/mois</strong> pour l’illimité.
            </p>
            <button type="button" className="ios-btn-primary" onClick={onOpenAccount}>
              Se connecter ou créer un compte
            </button>
          </div>
        )}

        {/* Upload Studio Form */}
        {user && (
          <form onSubmit={handleSubmit} className="ios-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Dropzone / Audio File Picker */}
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*,.mp3,.wav,.flac,.m4a,.ogg,.aac,.aiff"
              style={{ display: 'none' }}
              onChange={(e) => handleSelectAudio(e.target.files?.[0] || null)}
            />
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleSelectAudio(e.dataTransfer.files?.[0] || null);
              }}
              style={{
                border: '1.5px dashed var(--am-red)',
                borderRadius: 14,
                padding: '22px 16px',
                background: 'var(--am-red-soft)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                textAlign: 'center',
              }}
            >
              <UploadCloudIcon size={30} color="var(--am-red)" />
              {audioFile ? (
                <>
                  <div style={{ fontSize: 15.5, fontWeight: 700 }}>{audioFile.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--am-text-secondary)' }}>
                    {(audioFile.size / (1024 * 1024)).toFixed(1)} Mo
                    {detectedDuration ? ` · Durée détectée : ${formatDuration(detectedDuration)}` : ''}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--am-red)' }}>
                    Choisir un fichier audio
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--am-text-secondary)' }}>
                    MP3, WAV, FLAC, M4A, AAC, OGG · depuis Fichiers iPhone ou glisser-déposer
                  </div>
                </>
              )}
            </button>

            {willExceedQuota && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'rgba(255, 69, 58, 0.14)',
                  border: '1px solid rgba(255, 69, 58, 0.35)',
                  fontSize: 13.5,
                  lineHeight: 1.4,
                }}
              >
                Ce morceau ({formatDuration(detectedDuration || 0)}) dépasse vos{' '}
                <strong>{formatMinutesPrecise(user.quota.remainingSeconds ?? 0)}</strong> restants.{' '}
                <button
                  type="button"
                  onClick={onOpenPaywall}
                  style={{ color: 'var(--am-red)', fontWeight: 700, textDecoration: 'underline' }}
                >
                  Débloquer l’illimité (5,99 €/mois)
                </button>
              </div>
            )}

            {/* Cover + Title Row */}
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => handleSelectCover(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                style={{
                  width: 92,
                  height: 92,
                  borderRadius: 12,
                  overflow: 'hidden',
                  flexShrink: 0,
                  background: 'var(--am-input-bg)',
                  border: '0.5px solid var(--am-separator)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  color: 'var(--am-text-secondary)',
                }}
              >
                {coverPreview ? (
                  <img src={coverPreview} alt="Pochette" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <>
                    <MusicNoteIcon size={22} color="var(--am-red)" />
                    <span style={{ fontSize: 11, fontWeight: 600 }}>Pochette</span>
                  </>
                )}
              </button>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <label className="ios-field-label">Titre du morceau</label>
                  <input
                    className="ios-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Minuit sur Périph"
                    required
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="ios-field-label">Artiste</label>
                <input
                  className="ios-input"
                  value={artistName}
                  onChange={(e) => setArtistName(e.target.value)}
                  placeholder="Votre nom d’artiste"
                />
              </div>
              <div>
                <label className="ios-field-label">Genre</label>
                <select
                  className="ios-select"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                >
                  {GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="ios-field-label">Album / EP (optionnel)</label>
                <input
                  className="ios-input"
                  value={albumName}
                  onChange={(e) => setAlbumName(e.target.value)}
                  placeholder="Single ou Album"
                />
              </div>
              <div>
                <label className="ios-field-label">Tags</label>
                <input
                  className="ios-input"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="rap, chill, 2026"
                />
              </div>
            </div>

            <div>
              <label className="ios-field-label">Visibilité</label>
              <div className="ios-segmented">
                <button
                  type="button"
                  className={`ios-segment-btn ${visibility === 'public' ? 'active' : ''}`}
                  onClick={() => setVisibility('public')}
                >
                  Public (tout le monde)
                </button>
                <button
                  type="button"
                  className={`ios-segment-btn ${visibility === 'private' ? 'active' : ''}`}
                  onClick={() => setVisibility('private')}
                >
                  Privé (moi seul)
                </button>
              </div>
            </div>

            <div>
              <label className="ios-field-label">Description</label>
              <textarea
                className="ios-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Parlez de votre son, vos crédits, liens…"
              />
            </div>

            <div>
              <label className="ios-field-label">Paroles (optionnel)</label>
              <textarea
                className="ios-textarea"
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                placeholder="Affichées dans le lecteur plein écran style Apple Music"
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14.5, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={explicit}
                onChange={(e) => setExplicit(e.target.checked)}
                style={{ width: 18, height: 18, accentColor: '#FA243C' }}
              />
              <span>Contenu explicite (badge E)</span>
            </label>

            {error && <div style={{ color: '#FF453A', fontSize: 14, fontWeight: 500 }}>{error}</div>}

            {uploading && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span>Envoi & analyse audio…</span>
                  <span>{progress}%</span>
                </div>
                <div className="am-quota-bar-bg">
                  <div className="am-quota-bar-fill" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="ios-btn-primary"
              disabled={uploading || !audioFile}
            >
              {uploading ? `Envoi en cours (${progress}%)…` : 'Publier le morceau'}
            </button>
          </form>
        )}
      </div>

      {/* My Uploads Section */}
      {user && myTracks.length > 0 && (
        <section className="am-section">
          <div className="am-section-header">
            <h2 className="am-section-title">Mes morceaux ({myTracks.length})</h2>
          </div>
          <div>
            {myTracks.map((t, idx) => (
              <TrackRow
                key={t.id}
                track={t}
                list={myTracks}
                showDivider={idx < myTracks.length - 1}
                onMore={onTrackMore}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
