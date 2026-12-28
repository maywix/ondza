import React from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types';
import { Artwork } from './Artwork';
import {
  ArtistIcon,
  HeartIcon,
  PlayIcon,
  PlaylistIcon,
  QueueIcon,
  ShareIcon,
  TrashIcon,
} from './Icons';

interface TrackActionSheetProps {
  track: Track | null;
  onClose: () => void;
  onAddToPlaylist: (track: Track) => void;
  onOpenArtist: (username: string) => void;
  onDeleted: (trackId: string) => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

export const TrackActionSheet: React.FC<TrackActionSheetProps> = ({
  track,
  onClose,
  onAddToPlaylist,
  onOpenArtist,
  onDeleted,
  onRequireAuth,
  onToast,
}) => {
  const { user, setUser } = useAuth();
  const { playNextInQueue, addToQueue, patchTrack } = usePlayer();

  if (!track) return null;

  const isOwner = Boolean(user && (user.id === track.userId || user.isAdmin));

  const handleLike = async () => {
    if (!user) {
      onClose();
      onRequireAuth();
      return;
    }
    try {
      const res = await api.toggleLike(track.id);
      patchTrack(track.id, { isLiked: res.liked, likesCount: res.likesCount });
      onToast(res.liked ? 'Ajouté aux favoris' : 'Retiré des favoris');
      onClose();
    } catch (err: any) {
      onToast(err.message || 'Erreur');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Supprimer "${track.title}" ? Cela libérera vos minutes d'upload.`)) return;
    try {
      const res = await api.deleteTrack(track.id);
      if (res.user) setUser(res.user);
      onDeleted(track.id);
      onToast('Morceau supprimé · Quota libéré');
      onClose();
    } catch (err: any) {
      onToast(err.message || 'Impossible de supprimer');
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/?track=${track.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: track.title, text: track.artistName, url });
      } else {
        await navigator.clipboard.writeText(url);
        onToast('Lien copié');
      }
    } catch {
      // cancelled
    }
    onClose();
  };

  const actions: {
    label: string;
    icon: React.ReactNode;
    danger?: boolean;
    onClick: () => void;
  }[] = [
    {
      label: 'Lire ensuite',
      icon: <PlayIcon size={18} />,
      onClick: () => {
        playNextInQueue(track);
        onToast('Sera lu ensuite');
        onClose();
      },
    },
    {
      label: 'Ajouter à la file d’attente',
      icon: <QueueIcon size={19} />,
      onClick: () => {
        addToQueue(track);
        onToast('Ajouté à la file d’attente');
        onClose();
      },
    },
    {
      label: track.isLiked ? 'Retirer des favoris' : 'Ajouter aux favoris',
      icon: <HeartIcon size={19} filled={track.isLiked} color={track.isLiked ? '#FA243C' : 'currentColor'} />,
      onClick: handleLike,
    },
    {
      label: 'Ajouter à une playlist…',
      icon: <PlaylistIcon size={19} />,
      onClick: () => {
        onClose();
        if (!user) onRequireAuth();
        else onAddToPlaylist(track);
      },
    },
    {
      label: `Voir l’artiste (${track.artistName})`,
      icon: <ArtistIcon size={19} />,
      onClick: () => {
        onClose();
        if (track.uploader.username) onOpenArtist(track.uploader.username);
      },
    },
    {
      label: 'Partager le morceau',
      icon: <ShareIcon size={19} />,
      onClick: handleShare,
    },
  ];

  if (isOwner) {
    actions.push({
      label: 'Supprimer ce morceau',
      icon: <TrashIcon size={19} color="#FF453A" />,
      danger: true,
      onClick: handleDelete,
    });
  }

  return (
    <div className="ios-modal-overlay" onClick={onClose}>
      <div className="ios-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '18px 20px 14px', borderBottom: '0.5px solid var(--am-separator)' }}>
          <div style={{ width: 52, height: 52, borderRadius: 9, overflow: 'hidden', flexShrink: 0 }}>
            <Artwork src={track.coverUrl} alt={track.title} accent={track.accentColor} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {track.title}
            </div>
            <div style={{ fontSize: 14, color: 'var(--am-text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {track.artistName} · {track.genre}
            </div>
          </div>
        </div>

        <div style={{ padding: '12px 16px 0' }}>
          <div className="ios-card">
            {actions.map((item, i) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  fontSize: 16,
                  fontWeight: 500,
                  color: item.danger ? '#FF453A' : 'var(--am-text)',
                  borderBottom:
                    i < actions.length - 1 ? '0.5px solid var(--am-separator)' : 'none',
                }}
              >
                <span>{item.label}</span>
                <span style={{ opacity: 0.85, display: 'flex' }}>{item.icon}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
