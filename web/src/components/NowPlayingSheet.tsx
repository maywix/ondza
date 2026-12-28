import React, { useRef, useState } from 'react';
import { api, formatDuration, formatPlays } from '../api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types';
import { Artwork } from './Artwork';
import {
  EllipsisIcon,
  HeartIcon,
  LyricsIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  QueueIcon,
  RepeatIcon,
  ShareIcon,
  ShuffleIcon,
  VolumeHighIcon,
  VolumeLowIcon,
  WaveformIcon,
} from './Icons';

interface NowPlayingSheetProps {
  onOpenOptions: (track: Track) => void;
  onOpenArtist: (username: string) => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

type PanelMode = 'artwork' | 'lyrics' | 'queue';

export const NowPlayingSheet: React.FC<NowPlayingSheetProps> = ({
  onOpenOptions,
  onOpenArtist,
  onRequireAuth,
  onToast,
}) => {
  const { user } = useAuth();
  const {
    currentTrack,
    queue,
    currentIndex,
    isPlaying,
    currentTime,
    duration,
    volume,
    shuffle,
    repeatMode,
    isNowPlayingOpen,
    setNowPlayingOpen,
    togglePlay,
    next,
    prev,
    seek,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    playTrack,
    patchTrack,
  } = usePlayer();

  const [panelMode, setPanelMode] = useState<PanelMode>('artwork');
  const [showWaveform, setShowWaveform] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubVal, setScrubVal] = useState<number | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const touchStartY = useRef<number | null>(null);

  if (!isNowPlayingOpen || !currentTrack) return null;

  const total = duration || currentTrack.durationSeconds || 1;
  const displayTime = scrubVal !== null ? scrubVal : currentTime;
  const pct = Math.min(100, Math.max(0, (displayTime / total) * 100));
  const remaining = Math.max(0, total - displayTime);

  const computeSeekFromClientX = (clientX: number) => {
    const rect = scrubberRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return displayTime;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * total;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsScrubbing(true);
    setScrubVal(computeSeekFromClientX(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    setScrubVal(computeSeekFromClientX(e.clientX));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    const finalTime = computeSeekFromClientX(e.clientX);
    setIsScrubbing(false);
    setScrubVal(null);
    seek(finalTime);
  };

  const handleLike = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    try {
      const res = await api.toggleLike(currentTrack.id);
      patchTrack(currentTrack.id, { isLiked: res.liked, likesCount: res.likesCount });
      onToast(res.liked ? 'Ajouté aux favoris' : 'Retiré des favoris');
    } catch (err: any) {
      onToast(err.message || 'Erreur');
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?track=${currentTrack.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${currentTrack.title} — ${currentTrack.artistName}`,
          text: `Écoute "${currentTrack.title}" sur Trucwax`,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        onToast('Lien copié dans le presse-papiers');
      }
    } catch {
      // user cancelled share
    }
  };

  const qualityLabel = currentTrack.isLossless
    ? `LOSSLESS${currentTrack.codec ? ` · ${currentTrack.codec.toUpperCase()}` : ''}`
    : `${(currentTrack.codec || 'AUDIO').toUpperCase()}${currentTrack.bitrateKbps ? ` · ${currentTrack.bitrateKbps} KBPS` : ''}`;

  const upcoming = queue.slice(currentIndex + 1);

  return (
    <div
      className="am-nowplaying-backdrop"
      onTouchStart={(e) => {
        if (panelMode === 'artwork') touchStartY.current = e.touches[0].clientY;
      }}
      onTouchEnd={(e) => {
        if (touchStartY.current !== null) {
          const dy = e.changedTouches[0].clientY - touchStartY.current;
          if (dy > 95) setNowPlayingOpen(false);
        }
        touchStartY.current = null;
      }}
    >
      {/* Dynamic blurred artwork ambient mesh */}
      <div
        className="am-nowplaying-mesh"
        style={{
          backgroundImage: currentTrack.coverUrl
            ? `url(${currentTrack.coverUrl})`
            : `radial-gradient(circle at 30% 30%, ${currentTrack.accentColor}, #1b102c 60%, #050507)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div className="am-nowplaying-scrim" />

      <div className="am-nowplaying-content">
        {/* Top Grabber */}
        <button
          type="button"
          className="am-grabber-btn"
          onClick={() => setNowPlayingOpen(false)}
          aria-label="Fermer le lecteur"
        >
          <span className="am-grabber-pill" />
        </button>

        {/* Compact top header when in Lyrics or Queue mode */}
        {panelMode !== 'artwork' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 0 14px',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 9,
                overflow: 'hidden',
                flexShrink: 0,
                boxShadow: '0 4px 14px rgba(0,0,0,0.4)',
              }}
              onClick={() => setPanelMode('artwork')}
            >
              <Artwork
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                accent={currentTrack.accentColor}
              />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentTrack.title}
              </div>
              <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.7)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentTrack.artistName}
              </div>
            </div>
            <button
              type="button"
              className="am-np-pill-btn"
              onClick={() => onOpenOptions(currentTrack)}
              aria-label="Options"
            >
              <EllipsisIcon size={17} />
            </button>
          </div>
        )}

        {/* Main Center Stage: Artwork OR Lyrics/Notes OR Queue */}
        {panelMode === 'artwork' && (
          <div className="am-np-art-stage">
            <div className={`am-np-art-box ${!isPlaying ? 'paused' : ''}`}>
              <Artwork
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                accent={currentTrack.accentColor}
              />
            </div>
          </div>
        )}

        {panelMode === 'lyrics' && (
          <div
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              padding: '8px 2px 24px',
              maskImage: 'linear-gradient(180deg, transparent 0%, #000 6%, #000 90%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(180deg, transparent 0%, #000 6%, #000 90%, transparent 100%)',
            }}
          >
            {currentTrack.lyrics ? (
              <div
                style={{
                  fontSize: 26,
                  lineHeight: 1.42,
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: 'rgba(255,255,255,0.92)',
                  whiteSpace: 'pre-line',
                }}
              >
                {currentTrack.lyrics}
              </div>
            ) : (
              <div style={{ paddingTop: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.6, marginBottom: 10 }}>
                  À propos de ce morceau
                </div>
                <p style={{ fontSize: 18, lineHeight: 1.5, fontWeight: 500, opacity: 0.9, margin: 0 }}>
                  {currentTrack.description || 'Aucune parole ou description ajoutée par l’artiste.'}
                </p>
              </div>
            )}

            <div
              style={{
                marginTop: 28,
                padding: '14px 16px',
                borderRadius: 14,
                background: 'rgba(255,255,255,0.1)',
                fontSize: 13,
                color: 'rgba(255,255,255,0.78)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px 16px',
              }}
            >
              <span>Genre : {currentTrack.genre}</span>
              <span>Écoutes : {formatPlays(currentTrack.playsCount)}</span>
              <span>Favoris : {currentTrack.likesCount}</span>
              {currentTrack.tags.length > 0 && (
                <span>Tags : {currentTrack.tags.map((t) => `#${t}`).join(' ')}</span>
              )}
            </div>
          </div>
        )}

        {panelMode === 'queue' && (
          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <span style={{ fontSize: 15, fontWeight: 700 }}>File d’attente</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={toggleShuffle}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 10,
                    background: shuffle ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.14)',
                    color: shuffle ? '#111' : '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  <ShuffleIcon size={15} />
                  Aléatoire
                </button>
                <button
                  type="button"
                  onClick={cycleRepeat}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 10,
                    background:
                      repeatMode !== 'off' ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.14)',
                    color: repeatMode !== 'off' ? '#111' : '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  <RepeatIcon size={15} />
                  {repeatMode === 'one' ? '1' : repeatMode === 'all' ? 'Tout' : 'Répéter'}
                </button>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {upcoming.length === 0 ? (
                <div style={{ opacity: 0.62, fontSize: 14, padding: '20px 0' }}>
                  Aucun autre morceau dans la file d’attente.
                </div>
              ) : (
                upcoming.map((t, idx) => (
                  <button
                    key={`${t.id}-${idx}`}
                    type="button"
                    onClick={() => playTrack(t, queue)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 11,
                      padding: '7px 8px',
                      borderRadius: 11,
                      background: 'rgba(255,255,255,0.08)',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ width: 42, height: 42, borderRadius: 7, overflow: 'hidden', flexShrink: 0 }}>
                      <Artwork src={t.coverUrl} alt={t.title} accent={t.accentColor} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {t.title}
                      </div>
                      <div style={{ fontSize: 13, opacity: 0.72, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {t.artistName}
                      </div>
                    </div>
                    <span style={{ fontSize: 12, opacity: 0.6, fontVariantNumeric: 'tabular-nums' }}>
                      {formatDuration(t.durationSeconds)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Title & Artist Row (when in artwork view) */}
        {panelMode === 'artwork' && (
          <div className="am-np-header-row">
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="am-np-title">{currentTrack.title}</div>
              <button
                type="button"
                className="am-np-artist"
                onClick={() => {
                  if (currentTrack.uploader.username) {
                    setNowPlayingOpen(false);
                    onOpenArtist(currentTrack.uploader.username);
                  }
                }}
              >
                {currentTrack.artistName}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="am-np-pill-btn"
                onClick={handleLike}
                aria-label="Aimer"
                style={{ color: currentTrack.isLiked ? '#FA243C' : '#FFFFFF' }}
              >
                <HeartIcon size={17} filled={currentTrack.isLiked} />
              </button>
              <button
                type="button"
                className="am-np-pill-btn"
                onClick={() => onOpenOptions(currentTrack)}
                aria-label="Plus d'options"
              >
                <EllipsisIcon size={17} />
              </button>
            </div>
          </div>
        )}

        {/* Scrubber OR SoundCloud-style Waveform Scrubber */}
        <div className="am-scrubber-wrap">
          {showWaveform && currentTrack.waveform.length > 0 ? (
            <div
              ref={scrubberRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              style={{
                height: 36,
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                cursor: 'pointer',
                touchAction: 'none',
              }}
            >
              {currentTrack.waveform.map((amp, idx) => {
                const barPct = (idx / currentTrack.waveform.length) * 100;
                const played = barPct <= pct;
                return (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      height: `${Math.max(18, Math.round(amp * 100))}%`,
                      borderRadius: 99,
                      background: played ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.28)',
                      transition: 'background-color 0.1s linear',
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div
              ref={scrubberRef}
              className={`am-scrubber-track ${isScrubbing ? 'scrubbing' : ''}`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
            >
              <div className="am-scrubber-rail">
                <div className="am-scrubber-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )}

          <div className="am-scrubber-times">
            <span>{formatDuration(displayTime)}</span>
            <span className="am-lossless-badge">{qualityLabel}</span>
            <span>-{formatDuration(remaining)}</span>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="am-np-transport">
          <button
            type="button"
            className="am-np-transport-btn"
            onClick={prev}
            aria-label="Précédent"
          >
            <PrevIcon size={36} />
          </button>
          <button
            type="button"
            className="am-np-transport-btn play"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Lecture'}
          >
            {isPlaying ? <PauseIcon size={44} /> : <PlayIcon size={44} />}
          </button>
          <button
            type="button"
            className="am-np-transport-btn"
            onClick={next}
            aria-label="Suivant"
          >
            <NextIcon size={36} />
          </button>
        </div>

        {/* Volume Slider */}
        <div className="am-volume-row">
          <VolumeLowIcon size={15} />
          <input
            type="range"
            className="am-volume-slider"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            aria-label="Volume"
          />
          <VolumeHighIcon size={17} />
        </div>

        {/* Bottom Utility Bar: Lyrics, Waveform Toggle, Share, Queue */}
        <div className="am-np-footer-tools">
          <button
            type="button"
            className={`am-np-tool-btn ${panelMode === 'lyrics' ? 'active' : ''}`}
            onClick={() => setPanelMode((m) => (m === 'lyrics' ? 'artwork' : 'lyrics'))}
            aria-label="Paroles et notes"
          >
            <LyricsIcon size={21} />
          </button>
          <button
            type="button"
            className={`am-np-tool-btn ${showWaveform ? 'active' : ''}`}
            onClick={() => setShowWaveform((w) => !w)}
            aria-label="Afficher la forme d'onde"
          >
            <WaveformIcon size={21} />
          </button>
          <button
            type="button"
            className="am-np-tool-btn"
            onClick={handleShare}
            aria-label="Partager"
          >
            <ShareIcon size={20} />
          </button>
          <button
            type="button"
            className={`am-np-tool-btn ${panelMode === 'queue' ? 'active' : ''}`}
            onClick={() => setPanelMode((m) => (m === 'queue' ? 'artwork' : 'queue'))}
            aria-label="File d'attente"
          >
            <QueueIcon size={21} />
          </button>
        </div>
      </div>
    </div>
  );
};
