import React from 'react';
import { formatPlays } from '../api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import type { Creator, HomeData, Track } from '../types';
import { Artwork } from '../components/Artwork';
import { ChevronRightIcon, PlayIcon, SparkleCrownIcon } from '../components/Icons';
import { TrackRow } from '../components/TrackRow';

interface HomeViewProps {
  data: HomeData | null;
  loading: boolean;
  onOpenAccount: () => void;
  onOpenPaywall: () => void;
  onOpenArtist: (username: string) => void;
  onTrackMore: (track: Track) => void;
  onGoToTab: (tab: 'new' | 'upload' | 'library' | 'search') => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  data,
  loading,
  onOpenAccount,
  onOpenPaywall,
  onOpenArtist,
  onTrackMore,
  onGoToTab,
}) => {
  const { user } = useAuth();
  const { playTrack } = usePlayer();

  const renderAvatar = () => (
    <button
      type="button"
      className={`am-avatar-btn ${!user ? 'guest' : ''}`}
      onClick={onOpenAccount}
      aria-label="Compte"
    >
      {user ? (
        user.avatarUrl ? (
          <img src={user.avatarUrl} alt={user.displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          user.displayName.slice(0, 1).toUpperCase()
        )
      ) : (
        <span style={{ fontSize: 13, fontWeight: 700 }}>Moi</span>
      )}
    </button>
  );

  return (
    <div>
      <header className="am-page-header">
        <h1 className="am-large-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/icons/icon.svg" width="36" height="36" alt="" />Ondza
        </h1>
        {renderAvatar()}
      </header>

      {loading && !data ? (
        <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--am-text-secondary)' }}>
          Chargement de votre musique…
        </div>
      ) : (
        <>
          {/* Top Picks Editorial Carousel */}
          {data && data.topPicks.length > 0 && (
            <section className="am-section" style={{ marginTop: 6 }}>
              <div className="am-section-header">
                <h2 className="am-section-title">Meilleurs choix pour vous</h2>
              </div>
              <div className="am-hscroll">
                {data.topPicks.map((track, idx) => (
                  <button
                    key={track.id}
                    type="button"
                    className="am-top-pick-card"
                    onClick={() => playTrack(track, data.topPicks)}
                  >
                    <div className="am-top-pick-art">
                      <Artwork src={track.coverUrl} alt={track.title} accent={track.accentColor} />
                      <div
                        style={{
                          position: 'absolute',
                          right: 12,
                          bottom: 12,
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          background: 'rgba(20,20,24,0.62)',
                          backdropFilter: 'blur(16px)',
                          WebkitBackdropFilter: 'blur(16px)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff',
                        }}
                      >
                        <PlayIcon size={16} />
                      </div>
                    </div>
                    <div
                      className="am-top-pick-footer"
                      style={{
                        background: `linear-gradient(160deg, ${track.accentColor}EE, #18181D)`,
                      }}
                    >
                      <div className="am-top-pick-kicker">
                        {idx === 0 ? 'À la une' : track.genre}
                      </div>
                      <div className="am-top-pick-title">{track.title}</div>
                      <div className="am-top-pick-sub">
                        {track.artistName} · {formatPlays(track.playsCount)} écoutes
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Recently Played */}
          {data && data.recentlyPlayed.length > 0 && (
            <section className="am-section">
              <div className="am-section-header">
                <h2 className="am-section-title">Écoutés récemment</h2>
              </div>
              <div className="am-hscroll">
                {data.recentlyPlayed.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    className="am-square-card"
                    onClick={() => playTrack(track, data.recentlyPlayed)}
                  >
                    <div className="am-square-art">
                      <Artwork src={track.coverUrl} alt={track.title} accent={track.accentColor} />
                    </div>
                    <div className="am-square-title">{track.title}</div>
                    <div className="am-square-sub">{track.artistName}</div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Community New Releases */}
          {data && data.newReleases.length > 0 && (
            <section className="am-section">
              <div className="am-section-header">
                <button
                  type="button"
                  className="am-section-title"
                  onClick={() => onGoToTab('new')}
                >
                  Nouveautés de la communauté
                  <ChevronRightIcon size={19} color="var(--am-text-secondary)" />
                </button>
              </div>
              <div className="am-hscroll">
                {data.newReleases.slice(0, 10).map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    className="am-square-card"
                    onClick={() => playTrack(track, data.newReleases)}
                  >
                    <div className="am-square-art">
                      <Artwork src={track.coverUrl} alt={track.title} accent={track.accentColor} />
                    </div>
                    <div className="am-square-title">{track.title}</div>
                    <div className="am-square-sub">{track.artistName}</div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Creators Row */}
          {data && data.creators.length > 0 && (
            <section className="am-section">
              <div className="am-section-header">
                <h2 className="am-section-title">Créateurs à découvrir</h2>
              </div>
              <div className="am-hscroll">
                {data.creators.map((creator: Creator) => (
                  <button
                    key={creator.id}
                    type="button"
                    className="am-artist-card"
                    onClick={() => onOpenArtist(creator.username)}
                  >
                    <div className="am-artist-avatar">
                      {creator.avatarUrl ? (
                        <img
                          src={creator.avatarUrl}
                          alt={creator.displayName}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        creator.displayName.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <div className="am-artist-name">{creator.displayName}</div>
                    <div className="am-artist-meta">
                      {creator.tracksCount} son{creator.tracksCount > 1 ? 's' : ''}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Subtle Apple Music Pro Banner for Free / Guest users */}
          {(!user || !user.isPro) && (
            <section className="am-section" style={{ padding: '0 20px' }}>
              <div
                style={{
                  borderRadius: 16,
                  padding: '18px 18px',
                  background: 'linear-gradient(135deg, #FA243C 0%, #B81548 60%, #2C123F 100%)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                  boxShadow: '0 10px 28px rgba(250, 36, 60, 0.25)',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.9 }}>
                    <SparkleCrownIcon size={13} />
                    Partagez vos sons
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 700, marginTop: 3, letterSpacing: '-0.02em' }}>
                    45 min gratuits, ou Illimité à 5,99 €/mois
                  </div>
                  <div style={{ fontSize: 13, opacity: 0.88, marginTop: 3 }}>
                    Uploadez vos morceaux sur le serveur, accessibles à tout le monde.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => (user ? onOpenPaywall() : onGoToTab('upload'))}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 99,
                    background: '#FFFFFF',
                    color: '#FA243C',
                    fontSize: 13.5,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {user ? 'Voir Pro' : 'Uploader'}
                </button>
              </div>
            </section>
          )}

          {/* Trending Track Rows */}
          {data && data.trending.length > 0 && (
            <section className="am-section">
              <div className="am-section-header">
                <h2 className="am-section-title">Les plus écoutés</h2>
              </div>
              <div>
                {data.trending.slice(0, 6).map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    list={data.trending}
                    rank={idx + 1}
                    showDivider={idx < Math.min(data.trending.length, 6) - 1}
                    onMore={onTrackMore}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
