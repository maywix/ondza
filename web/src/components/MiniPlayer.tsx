import React from 'react';
import { usePlayer } from '../context/PlayerContext';
import { Artwork } from './Artwork';
import { NextIcon, PauseIcon, PlayIcon } from './Icons';

export const MiniPlayer: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    togglePlay,
    next,
    setNowPlayingOpen,
  } = usePlayer();

  if (!currentTrack) return null;

  const total = duration || currentTrack.durationSeconds || 1;
  const pct = Math.min(100, Math.max(0, (currentTime / total) * 100));

  return (
    <div
      className="am-mini-player"
      role="region"
      aria-label="Lecteur audio"
      onClick={() => setNowPlayingOpen(true)}
    >
      <div className="am-mini-art">
        <Artwork src={currentTrack.coverUrl} alt={currentTrack.title} accent={currentTrack.accentColor} />
      </div>

      <div className="am-mini-info">
        <div className="am-mini-title">{currentTrack.title}</div>
        <div className="am-mini-artist">{currentTrack.artistName}</div>
      </div>

      <div className="am-mini-controls" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="am-mini-btn"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Mettre en pause' : 'Lire'}
        >
          {isPlaying ? <PauseIcon size={21} /> : <PlayIcon size={21} />}
        </button>
        <button
          type="button"
          className="am-mini-btn"
          onClick={next}
          aria-label="Morceau suivant"
        >
          <NextIcon size={23} />
        </button>
      </div>

      <div className="am-mini-progress">
        <div className="am-mini-progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};
