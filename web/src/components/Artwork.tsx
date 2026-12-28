import React from 'react';
import { MusicNoteIcon } from './Icons';

interface ArtworkProps {
  src?: string | null;
  alt: string;
  accent?: string;
  size?: number | string;
  className?: string;
}

export const Artwork: React.FC<ArtworkProps> = ({
  src,
  alt,
  accent = '#FA243C',
  className,
}) => {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={className}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        }}
      />
    );
  }

  return (
    <div
      className={className}
      style={{
        width: '100%',
        height: '100%',
        background: `linear-gradient(135deg, ${accent}, #1C1C22)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'rgba(255,255,255,0.85)',
      }}
    >
      <MusicNoteIcon size={28} />
    </div>
  );
};
