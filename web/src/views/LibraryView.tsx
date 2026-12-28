import React, { useEffect, useState } from 'react';
import { api, formatPlays } from '../api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import type { Creator, Playlist, Track } from '../types';
import { Artwork } from '../components/Artwork';
import {
  ArtistIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  MusicNoteIcon,
  PlayIcon,
  PlaylistIcon,
  PlusIcon,
  ShuffleIcon,
  TrashIcon,
  UploadCloudIcon,
} from '../components/Icons';
import { TrackRow } from '../components/TrackRow';

type SubView =
  | { type: 'root' }
  | { type: 'playlists' }
  | { type: 'playlist-detail'; id: string }
  | { type: 'artists' }
  | { type: 'artist-detail'; username: string }
  | { type: 'uploads' }
  | { type: 'favorites' }
  | { type: 'songs' };

interface LibraryViewProps {
  externalArtistUsername?: string | null;
  onClearExternalArtist?: () => void;
  onOpenAccount: () => void;
  onTrackMore: (track: Track) => void;
  onToast: (msg: string) => void;
  refreshKey: number;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  externalArtistUsername,
  onClearExternalArtist,
  onOpenAccount,
  onTrackMore,
  onToast,
  refreshKey,
}) => {
  const { user } = useAuth();
  const { playTrack, playQueue } = usePlayer();

  const [subView, setSubView] = useState<SubView>({ type: 'root' });
  const [allTracks, setAllTracks] = useState<Track[]>([]);
  const [myTracks, setMyTracks] = useState<Track[]>([]);
  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [creators, setCreators] = useState<Creator[]>([]);

  const [activePlaylist, setActivePlaylist] = useState<{ playlist: Playlist; tracks: Track[] } | null>(null);
  const [activeArtist, setActiveArtist] = useState<{ artist: Creator; tracks: Track[] } | null>(null);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');

  useEffect(() => {
    if (externalArtistUsername) {
      setSubView({ type: 'artist-detail', username: externalArtistUsername });
    }
  }, [externalArtistUsername]);

  useEffect(() => {
    api.getTracks({ sort: 'recent', limit: 60 }).then((r) => setAllTracks(r.tracks)).catch(() => {});
    api.getPlaylists(false).then((r) => setPlaylists(r.playlists)).catch(() => {});
    api.getCreators().then((r) => setCreators(r.users)).catch(() => {});
    if (user) {
      api.getTracks({ mine: true, limit: 100 }).then((r) => setMyTracks(r.tracks)).catch(() => {});
      api.getTracks({ liked: true, limit: 100 }).then((r) => setLikedTracks(r.tracks)).catch(() => {});
    } else {
      setMyTracks([]);
      setLikedTracks([]);
    }
  }, [user?.id, refreshKey]);

  useEffect(() => {
    if (subView.type === 'playlist-detail') {
      api
        .getPlaylist(subView.id)
        .then((res) => setActivePlaylist(res))
        .catch(() => setSubView({ type: 'playlists' }));
    } else if (subView.type === 'artist-detail') {
      api
        .getArtist(subView.username)
        .then((res) => setActiveArtist(res))
        .catch(() => setSubView({ type: 'artists' }));
    }
  }, [subView, refreshKey]);

  const goBack = () => {
    if (subView.type === 'artist-detail' && externalArtistUsername && onClearExternalArtist) {
      onClearExternalArtist();
    }
    if (subView.type === 'playlist-detail') setSubView({ type: 'playlists' });
    else if (subView.type === 'artist-detail') setSubView({ type: 'artists' });
    else setSubView({ type: 'root' });
  };

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAccount();
      return;
    }
    if (!newPlaylistTitle.trim()) return;
    try {
      const res = await api.createPlaylist(newPlaylistTitle.trim());
      setPlaylists((prev) => [res.playlist, ...prev]);
      setNewPlaylistTitle('');
      onToast(`Playlist « ${res.playlist.title} » créée`);
    } catch (err: any) {
      onToast(err.message || 'Erreur');
    }
  };

  const handleDeletePlaylist = async (id: string) => {
    if (!window.confirm('Supprimer cette playlist ?')) return;
    try {
      await api.deletePlaylist(id);
      setPlaylists((prev) => prev.filter((p) => p.id !== id));
      onToast('Playlist supprimée');
      setSubView({ type: 'playlists' });
    } catch (err: any) {
      onToast(err.message || 'Erreur');
    }
  };

  const renderBackBar = (label: string) => (
    <div style={{ padding: '6px 12px 6px', display: 'flex', alignItems: 'center' }}>
      <button
        type="button"
        onClick={goBack}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 2,
          color: 'var(--am-red)',
          fontSize: 17,
          fontWeight: 500,
        }}
      >
        <ChevronLeftIcon size={22} />
        {label}
      </button>
    </div>
  );

  // Playlist Detail Subview (Apple Music Album/Playlist Layout)
  if (subView.type === 'playlist-detail' && activePlaylist) {
    const { playlist, tracks } = activePlaylist;
    const isOwner = user?.id === playlist.userId;
    return (
      <div>
        {renderBackBar('Playlists')}
        <div style={{ padding: '12px 24px 20px', textAlign: 'center' }}>
          <div
            style={{
              width: 224,
              height: 224,
              margin: '0 auto 16px',
              borderRadius: 14,
              overflow: 'hidden',
              boxShadow: '0 16px 40px rgba(0,0,0,0.34)',
            }}
          >
            <Artwork src={playlist.coverUrl} alt={playlist.title} />
          </div>
          <h1 style={{ margin: 0, fontSize: 23, fontWeight: 700, letterSpacing: '-0.02em' }}>
            {playlist.title}
          </h1>
          <div style={{ fontSize: 15, color: 'var(--am-red)', fontWeight: 500, marginTop: 4 }}>
            Par {playlist.ownerName}
          </div>
          {playlist.description && (
            <p style={{ fontSize: 14, color: 'var(--am-text-secondary)', margin: '8px 0 0' }}>
              {playlist.description}
            </p>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 18 }}>
            <button
              type="button"
              className="ios-btn-secondary"
              onClick={() => tracks.length > 0 && playQueue(tracks, 0, false)}
            >
              <PlayIcon size={17} />
              Lire
            </button>
            <button
              type="button"
              className="ios-btn-secondary"
              onClick={() => tracks.length > 0 && playQueue(tracks, 0, true)}
            >
              <ShuffleIcon size={17} />
              Aléatoire
            </button>
          </div>

          {isOwner && (
            <button
              type="button"
              onClick={() => handleDeletePlaylist(playlist.id)}
              style={{
                marginTop: 12,
                fontSize: 13.5,
                color: '#FF453A',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <TrashIcon size={15} />
              Supprimer la playlist
            </button>
          )}
        </div>

        <div>
          {tracks.length === 0 ? (
            <div style={{ padding: '24px 20px', textAlign: 'center', color: 'var(--am-text-secondary)' }}>
              Cette playlist est vide. Touchez ••• sur un morceau pour l’ajouter ici.
            </div>
          ) : (
            tracks.map((t, i) => (
              <TrackRow
                key={t.id}
                track={t}
                list={tracks}
                showDivider={i < tracks.length - 1}
                onMore={onTrackMore}
              />
            ))
          )}
        </div>
      </div>
    );
  }

  // Artist Detail Subview
  if (subView.type === 'artist-detail' && activeArtist) {
    const { artist, tracks } = activeArtist;
    return (
      <div>
        {renderBackBar('Artistes')}
        <div style={{ padding: '12px 24px 22px', textAlign: 'center' }}>
          <div className="am-artist-avatar" style={{ width: 136, height: 136, fontSize: 48, margin: '0 auto 14px' }}>
            {artist.avatarUrl ? (
              <img src={artist.avatarUrl} alt={artist.displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              artist.displayName.slice(0, 1).toUpperCase()
            )}
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>
              {artist.displayName}
            </h1>
            {artist.isPro && (
              <span style={{ padding: '2px 7px', borderRadius: 99, background: '#FA243C', color: '#fff', fontSize: 10.5, fontWeight: 700 }}>
                PRO
              </span>
            )}
          </div>
          <div style={{ fontSize: 14, color: 'var(--am-text-secondary)', marginTop: 4 }}>
            @{artist.username} · {artist.tracksCount} morceau{artist.tracksCount > 1 ? 'x' : ''} · {formatPlays(artist.totalPlays)} écoutes
          </div>
          {artist.bio && (
            <p style={{ fontSize: 14.5, color: 'var(--am-text-secondary)', margin: '10px auto 0', maxWidth: 380, lineHeight: 1.45 }}>
              {artist.bio}
            </p>
          )}

          {tracks.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 18 }}>
              <button type="button" className="ios-btn-secondary" onClick={() => playQueue(tracks, 0, false)}>
                <PlayIcon size={17} />
                Lire
              </button>
              <button type="button" className="ios-btn-secondary" onClick={() => playQueue(tracks, 0, true)}>
                <ShuffleIcon size={17} />
                Aléatoire
              </button>
            </div>
          )}
        </div>

        <section className="am-section" style={{ marginTop: 4 }}>
          <div className="am-section-header">
            <h2 className="am-section-title">Morceaux</h2>
          </div>
          {tracks.map((t, i) => (
            <TrackRow
              key={t.id}
              track={t}
              list={tracks}
              showDivider={i < tracks.length - 1}
              onMore={onTrackMore}
            />
          ))}
        </section>
      </div>
    );
  }

  // Playlists list
  if (subView.type === 'playlists') {
    return (
      <div>
        {renderBackBar('Bibliothèque')}
        <header className="am-page-header">
          <h1 className="am-large-title">Playlists</h1>
        </header>
        <form onSubmit={handleCreatePlaylist} style={{ padding: '0 20px 16px', display: 'flex', gap: 8 }}>
          <input
            className="ios-input"
            value={newPlaylistTitle}
            onChange={(e) => setNewPlaylistTitle(e.target.value)}
            placeholder="Créer une nouvelle playlist…"
          />
          <button
            type="submit"
            className="ios-btn-primary"
            style={{ width: 52, flexShrink: 0 }}
            aria-label="Créer"
          >
            <PlusIcon size={20} />
          </button>
        </form>

        <div className="am-grid-2">
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => setSubView({ type: 'playlist-detail', id: pl.id })}
              style={{ textAlign: 'left' }}
            >
              <div style={{ width: '100%', aspectRatio: '1', borderRadius: 11, overflow: 'hidden', background: 'var(--am-bg-elevated)' }}>
                <Artwork src={pl.coverUrl} alt={pl.title} />
              </div>
              <div className="am-square-title">{pl.title}</div>
              <div className="am-square-sub">
                {pl.ownerName} · {pl.trackCount} titre{pl.trackCount > 1 ? 's' : ''}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Artists list
  if (subView.type === 'artists') {
    return (
      <div>
        {renderBackBar('Bibliothèque')}
        <header className="am-page-header">
          <h1 className="am-large-title">Artistes</h1>
        </header>
        <div>
          {creators.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              className="am-lib-row"
              onClick={() => setSubView({ type: 'artist-detail', username: c.username })}
            >
              <div className="am-artist-avatar" style={{ width: 46, height: 46, fontSize: 18 }}>
                {c.avatarUrl ? (
                  <img src={c.avatarUrl} alt={c.displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  c.displayName.slice(0, 1).toUpperCase()
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 17, fontWeight: 500 }}>{c.displayName}</div>
                <div style={{ fontSize: 13.5, color: 'var(--am-text-secondary)' }}>
                  {c.tracksCount} son{c.tracksCount > 1 ? 's' : ''} · {formatPlays(c.totalPlays)} écoutes
                </div>
              </div>
              <ChevronRightIcon size={17} color="var(--am-text-tertiary)" />
              {idx < creators.length - 1 && <div className="am-lib-divider" style={{ left: 80 }} />}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Track list subviews (My Uploads / Favorites / All Songs)
  if (subView.type === 'uploads' || subView.type === 'favorites' || subView.type === 'songs') {
    const title =
      subView.type === 'uploads'
        ? 'Mes Uploads'
        : subView.type === 'favorites'
          ? 'Favoris'
          : 'Morceaux';
    const list =
      subView.type === 'uploads'
        ? myTracks
        : subView.type === 'favorites'
          ? likedTracks
          : allTracks;

    return (
      <div>
        {renderBackBar('Bibliothèque')}
        <header className="am-page-header">
          <h1 className="am-large-title">{title}</h1>
        </header>

        {list.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: '0 20px 14px' }}>
            <button type="button" className="ios-btn-secondary" onClick={() => playQueue(list, 0, false)}>
              <PlayIcon size={17} />
              Lire
            </button>
            <button type="button" className="ios-btn-secondary" onClick={() => playQueue(list, 0, true)}>
              <ShuffleIcon size={17} />
              Aléatoire
            </button>
          </div>
        )}

        {list.length === 0 ? (
          <div style={{ padding: '28px 20px', color: 'var(--am-text-secondary)', fontSize: 15 }}>
            {!user && subView.type !== 'songs'
              ? 'Connectez-vous pour accéder à cette section.'
              : 'Aucun morceau ici pour le moment.'}
          </div>
        ) : (
          list.map((t, i) => (
            <TrackRow
              key={t.id}
              track={t}
              list={list}
              showDivider={i < list.length - 1}
              onMore={onTrackMore}
            />
          ))
        )}
      </div>
    );
  }

  // Root Apple Music Library View
  const categories = [
    { id: 'playlists' as const, label: 'Playlists', icon: <PlaylistIcon size={22} />, count: playlists.length },
    { id: 'artists' as const, label: 'Artistes', icon: <ArtistIcon size={22} />, count: creators.length },
    { id: 'uploads' as const, label: 'Mes Uploads', icon: <UploadCloudIcon size={22} />, count: myTracks.length },
    { id: 'favorites' as const, label: 'Favoris', icon: <HeartIcon size={21} />, count: likedTracks.length },
    { id: 'songs' as const, label: 'Morceaux', icon: <MusicNoteIcon size={22} />, count: allTracks.length },
  ];

  return (
    <div>
      <header className="am-page-header">
        <h1 className="am-large-title">Bibliothèque</h1>
        <button
          type="button"
          className={`am-avatar-btn ${!user ? 'guest' : ''}`}
          onClick={onOpenAccount}
          aria-label="Compte"
        >
          {user ? user.displayName.slice(0, 1).toUpperCase() : <span style={{ fontSize: 13 }}>Moi</span>}
        </button>
      </header>

      {/* Apple Music Signature Category Rows */}
      <div style={{ borderTop: '0.5px solid var(--am-separator)', borderBottom: '0.5px solid var(--am-separator)' }}>
        {categories.map((cat, idx) => (
          <button
            key={cat.id}
            type="button"
            className="am-lib-row"
            onClick={() => setSubView({ type: cat.id })}
          >
            <span className="am-lib-row-icon">{cat.icon}</span>
            <span className="am-lib-row-label">{cat.label}</span>
            <span className="am-lib-row-count">{cat.count}</span>
            <ChevronRightIcon size={17} color="var(--am-text-tertiary)" />
            {idx < categories.length - 1 && <div className="am-lib-divider" />}
          </button>
        ))}
      </div>

      {/* Recently Added 2-Column Grid */}
      <section className="am-section">
        <div className="am-section-header">
          <h2 className="am-section-title">Ajoutés récemment</h2>
        </div>
        <div className="am-grid-2">
          {allTracks.slice(0, 12).map((track) => (
            <button
              key={track.id}
              type="button"
              onClick={() => playTrack(track, allTracks)}
              style={{ textAlign: 'left' }}
            >
              <div
                style={{
                  width: '100%',
                  aspectRatio: '1',
                  borderRadius: 10,
                  overflow: 'hidden',
                  background: 'var(--am-bg-elevated)',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
                }}
              >
                <Artwork src={track.coverUrl} alt={track.title} accent={track.accentColor} />
              </div>
              <div className="am-square-title">{track.title}</div>
              <div className="am-square-sub">{track.artistName}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
