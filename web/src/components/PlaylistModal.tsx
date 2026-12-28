import React, { useEffect, useState } from 'react';
import { api } from '../api';
import type { Playlist, Track } from '../types';
import { Artwork } from './Artwork';
import { PlusIcon } from './Icons';

interface PlaylistModalProps {
  track: Track | null;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({ track, onClose, onToast }) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!track) return;
    api
      .getPlaylists(true)
      .then((res) => setPlaylists(res.playlists))
      .catch(() => {});
  }, [track]);

  if (!track) return null;

  const handleAdd = async (playlist: Playlist) => {
    try {
      await api.addTrackToPlaylist(playlist.id, track.id);
      onToast(`Ajouté à « ${playlist.title} »`);
      onClose();
    } catch (err: any) {
      onToast(err.message || 'Erreur');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const res = await api.createPlaylist(newTitle.trim());
      await api.addTrackToPlaylist(res.playlist.id, track.id);
      onToast(`Playlist « ${res.playlist.title} » créée et morceau ajouté`);
      setNewTitle('');
      onClose();
    } catch (err: any) {
      onToast(err.message || 'Erreur');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="ios-modal-overlay" onClick={onClose}>
      <div className="ios-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="ios-sheet-header">
          <span className="ios-sheet-title">Ajouter à une playlist</span>
          <button type="button" className="ios-done-btn" onClick={onClose}>
            Annuler
          </button>
        </div>

        <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form onSubmit={handleCreate} style={{ display: 'flex', gap: 8 }}>
            <input
              className="ios-input"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Nouvelle playlist…"
            />
            <button
              type="submit"
              className="ios-btn-primary"
              style={{ width: 52, flexShrink: 0 }}
              disabled={creating || !newTitle.trim()}
              aria-label="Créer"
            >
              <PlusIcon size={20} />
            </button>
          </form>

          {playlists.length > 0 && (
            <div className="ios-card">
              {playlists.map((pl, idx) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => handleAdd(pl)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '11px 14px',
                    textAlign: 'left',
                    borderBottom:
                      idx < playlists.length - 1 ? '0.5px solid var(--am-separator)' : 'none',
                  }}
                >
                  <div style={{ width: 42, height: 42, borderRadius: 7, overflow: 'hidden', flexShrink: 0 }}>
                    <Artwork src={pl.coverUrl} alt={pl.title} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 16, fontWeight: 600 }}>{pl.title}</div>
                    <div style={{ fontSize: 13, color: 'var(--am-text-secondary)' }}>
                      {pl.trackCount} morceau{pl.trackCount > 1 ? 'x' : ''}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
