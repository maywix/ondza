import React, { useEffect, useState } from 'react';
import { api, formatPlays } from '../api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import type { HomeData, Track } from '../types';
import { Artwork } from '../components/Artwork';
import { PlayIcon } from '../components/Icons';
import { TrackRow } from '../components/TrackRow';

interface NewViewProps {
  homeData: HomeData | null;
  onOpenAccount: () => void;
  onTrackMore: (track: Track) => void;
  refreshKey: number;
}

const GENRE_FILTERS = [
  'Tous',
  'Électro',
  'Rap / Hip-Hop',
  'R&B / Soul',
  'Pop',
  'Lo-Fi',
  'Ambient',
  'House',
  'Rock',
  'Autre',
];

export const NewView: React.FC<NewViewProps> = ({
  homeData,
  onOpenAccount,
  onTrackMore,
  refreshKey,
}) => {
  const { user } = useAuth();
  const { playTrack } = usePlayer();
  const [selectedGenre, setSelectedGenre] = useState('Tous');
  const [filteredTracks, setFilteredTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getTracks({
        genre: selectedGenre === 'Tous' ? undefined : selectedGenre,
        sort: 'recent',
        limit: 40,
      })
      .then((res) => setFilteredTracks(res.tracks))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedGenre, refreshKey]);

  const featured = homeData?.topPicks?.[0] || filteredTracks[0];
  const chartTracks = homeData?.trending || filteredTracks;

  return (
    <div>
      <header className="am-page-header">
        <h1 className="am-large-title">Nouveautés</h1>
        <button
          type="button"
          className={`am-avatar-btn ${!user ? 'guest' : ''}`}
          onClick={onOpenAccount}
          aria-label="Compte"
        >
          {user ? user.displayName.slice(0, 1).toUpperCase() : <span style={{ fontSize: 13 }}>Moi</span>}
        </button>
      </header>

      {/* Featured Editorial Card */}
      {featured && (
        <div style={{ padding: '4px 20px 6px' }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--am-red)' }}>
            En vedette sur Trucwax
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', marginTop: 2 }}>
            {featured.title}
          </div>
          <div style={{ fontSize: 16, color: 'var(--am-text-secondary)', marginBottom: 10 }}>
            {featured.artistName} · {featured.genre}
          </div>
          <button
            type="button"
            onClick={() => playTrack(featured, chartTracks)}
            style={{
              width: '100%',
              height: 210,
              borderRadius: 14,
              overflow: 'hidden',
              position: 'relative',
              display: 'block',
              textAlign: 'left',
              boxShadow: '0 12px 30px rgba(0,0,0,0.28)',
            }}
          >
            <Artwork src={featured.coverUrl} alt={featured.title} accent={featured.accentColor} />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(0,0,0,0.05) 35%, rgba(0,0,0,0.72) 100%)',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                padding: 16,
                color: '#fff',
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.8 }}>
                  {formatPlays(featured.playsCount)} écoutes · {featured.isLossless ? 'Lossless' : 'Streaming HD'}
                </div>
                <div style={{ fontSize: 15, fontWeight: 500, opacity: 0.92, marginTop: 2 }}>
                  {featured.description
                    ? featured.description.slice(0, 74) + (featured.description.length > 74 ? '…' : '')
                    : 'Écouter maintenant sur Trucwax'}
                </div>
              </div>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.24)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <PlayIcon size={18} color="#fff" />
              </div>
            </div>
          </button>
        </div>
      )}

      {/* Apple Music Signature 3-Row Horizontal Swipeable Charts */}
      {chartTracks.length > 0 && (
        <section className="am-section">
          <div className="am-section-header">
            <h2 className="am-section-title">Top Classement</h2>
          </div>
          <div className="am-chart-grid">
            {chartTracks.slice(0, 12).map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                list={chartTracks}
                rank={idx + 1}
                showDivider={(idx + 1) % 3 !== 0}
                onMore={onTrackMore}
              />
            ))}
          </div>
        </section>
      )}

      {/* Genre Pills + Latest Public Uploads */}
      <section className="am-section">
        <div className="am-section-header">
          <h2 className="am-section-title">Derniers uploads</h2>
        </div>

        <div className="am-hscroll" style={{ marginBottom: 12, gap: 8 }}>
          {GENRE_FILTERS.map((g) => {
            const active = selectedGenre === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGenre(g)}
                style={{
                  flex: '0 0 auto',
                  padding: '7px 14px',
                  borderRadius: 99,
                  fontSize: 14,
                  fontWeight: 600,
                  background: active ? 'var(--am-red)' : 'var(--am-bg-elevated)',
                  color: active ? '#FFFFFF' : 'var(--am-text)',
                  border: active ? 'none' : '0.5px solid var(--am-separator)',
                }}
              >
                {g}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div style={{ padding: '24px 20px', color: 'var(--am-text-secondary)', fontSize: 15 }}>
            Chargement…
          </div>
        ) : filteredTracks.length === 0 ? (
          <div style={{ padding: '28px 20px', color: 'var(--am-text-secondary)', fontSize: 15 }}>
            Aucun morceau dans le genre « {selectedGenre} » pour le moment.
          </div>
        ) : (
          <div>
            {filteredTracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                list={filteredTracks}
                showDivider={idx < filteredTracks.length - 1}
                onMore={onTrackMore}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
