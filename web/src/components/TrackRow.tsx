import React from 'react';
import { formatDuration } from '../api';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types';
import { Artwork } from './Artwork';
import { EllipsisIcon } from './Icons';

interface TrackRowProps {
  track: Track;
  list?: Track[];
  rank?: number;
  showDivider?: boolean;
  onMore?: (track: Track) => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  list,
  rank,
  showDivider = true,
  onMore,
}) => {
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayer();
  const isCurrent = currentTrack?.id === track.id;

  const handleClick = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, list);
    }
  };

  return (
    <div className="am-track-row">
      <button type="button" className="am-track-row-inner" onClick={handleClick}>
        {typeof rank === 'number' && <span className="am-track-rank">{rank}</span>}

        <div className="am-track-thumb">
          <Artwork src={track.coverUrl} alt={track.title} accent={track.accentColor} />
          {isCurrent && (
            <div className={`am-eq-overlay ${isPlaying ? 'playing' : ''}`}>
              <span className="am-eq-bar" />
              <span className="am-eq-bar" />
              <span className="am-eq-bar" />
              <span className="am-eq-bar" />
            </div>
          )}
        </div>

        <div className="am-track-meta">
          <div className="am-track-title-line">
            <span className={`am-track-title ${isCurrent ? 'active' : ''}`}>{track.title}</span>
            {track.explicit && <span className="am-badge-e">E</span>}
          </div>
          <div className="am-track-sub">
            {track.artistName}
            {track.albumName ? ` · ${track.albumName}` : ''}
            {' · '}
            {formatDuration(track.durationSeconds)}
          </div>
        </div>
      </button>

      {onMore && (
        <button
          type="button"
          className="am-track-more"
          aria-label="Options"
          onClick={(e) => {
            e.stopPropagation();
            onMore(track);
          }}
        >
          <EllipsisIcon size={18} />
        </button>
      )}

      {showDivider && <div className="am-track-divider" />}
    </div>
  );
};
