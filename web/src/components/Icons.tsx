import React from 'react';

interface IconProps {
  size?: number;
  color?: string;
  filled?: boolean;
  className?: string;
}

export const HomeIcon: React.FC<IconProps> = ({ size = 23, color = 'currentColor', filled }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M3.5 10.6L12 3.5l8.5 7.1v9.4a1.5 1.5 0 01-1.5 1.5h-4.5v-6.2a1 1 0 00-1-1h-3a1 1 0 00-1 1v6.2H5a1.5 1.5 0 01-1.5-1.5v-9.4z"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={filled ? 1.5 : 1.9}
      strokeLinejoin="round"
    />
  </svg>
);

export const GridIcon: React.FC<IconProps> = ({ size = 22, color = 'currentColor', filled }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="3.5" y="3.5" width="7.2" height="7.2" rx="2" fill={filled ? color : 'none'} stroke={color} strokeWidth="1.9" />
    <rect x="13.3" y="3.5" width="7.2" height="7.2" rx="2" fill={filled ? color : 'none'} stroke={color} strokeWidth="1.9" />
    <rect x="3.5" y="13.3" width="7.2" height="7.2" rx="2" fill={filled ? color : 'none'} stroke={color} strokeWidth="1.9" />
    <rect x="13.3" y="13.3" width="7.2" height="7.2" rx="2" fill={filled ? color : 'none'} stroke={color} strokeWidth="1.9" />
  </svg>
);

export const UploadCloudIcon: React.FC<IconProps> = ({ size = 23, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M7.5 18.5h9.2a4.3 4.3 0 00.8-8.52A5.8 5.8 0 006.1 8.4a3.9 3.9 0 001.4 10.1z"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12 15.5V9.8m0 0l-2.4 2.4M12 9.8l2.4 2.4" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const LibraryIcon: React.FC<IconProps> = ({ size = 23, color = 'currentColor', filled }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="4" y="6.5" width="16" height="14" rx="2.5" fill={filled ? color : 'none'} stroke={color} strokeWidth="1.9" />
    <path d="M7 3.8h10" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
    <path
      d="M11 16.5v-5.2l4.2-.9v4.8"
      stroke={filled ? 'var(--am-bg)' : color}
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="9.8" cy="16.5" r="1.2" fill={filled ? 'var(--am-bg)' : color} />
    <circle cx="14" cy="15.4" r="1.2" fill={filled ? 'var(--am-bg)' : color} />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = ({ size = 21, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx="10.8" cy="10.8" r="6.8" stroke={color} strokeWidth="2.1" />
    <path d="M16 16l4.4 4.4" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const PlayIcon: React.FC<IconProps> = ({ size = 22, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M6.8 4.4c0-1.15 1.24-1.87 2.24-1.3l11.2 6.6c.98.58.98 2.02 0 2.6l-11.2 6.6c-1 .57-2.24-.15-2.24-1.3V4.4z" />
  </svg>
);

export const PauseIcon: React.FC<IconProps> = ({ size = 22, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <rect x="5.5" y="4" width="4.8" height="16" rx="1.6" />
    <rect x="13.7" y="4" width="4.8" height="16" rx="1.6" />
  </svg>
);

export const NextIcon: React.FC<IconProps> = ({ size = 24, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M4.2 6.4c0-.95 1.03-1.54 1.85-1.06l6.7 3.96V6.4c0-.95 1.03-1.54 1.85-1.06l7.5 4.43c.8.47.8 1.65 0 2.12l-7.5 4.43c-.82.48-1.85-.11-1.85-1.06v-2.9l-6.7 3.96c-.82.48-1.85-.11-1.85-1.06V6.4z" />
  </svg>
);

export const PrevIcon: React.FC<IconProps> = ({ size = 24, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color} style={{ transform: 'scaleX(-1)' }}>
    <path d="M4.2 6.4c0-.95 1.03-1.54 1.85-1.06l6.7 3.96V6.4c0-.95 1.03-1.54 1.85-1.06l7.5 4.43c.8.47.8 1.65 0 2.12l-7.5 4.43c-.82.48-1.85-.11-1.85-1.06v-2.9l-6.7 3.96c-.82.48-1.85-.11-1.85-1.06V6.4z" />
  </svg>
);

export const HeartIcon: React.FC<IconProps> = ({ size = 20, color = 'currentColor', filled }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'}>
    <path
      d="M12 20.4s-7.5-4.7-9.2-9.1C1.7 8.4 3.4 5 6.8 5c2 0 3.5 1.1 4.4 2.4h1.6C13.7 6.1 15.2 5 17.2 5c3.4 0 5.1 3.4 4 6.3-1.7 4.4-9.2 9.1-9.2 9.1z"
      stroke={color}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
  </svg>
);

export const EllipsisIcon: React.FC<IconProps> = ({ size = 20, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <circle cx="5.5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="18.5" cy="12" r="1.8" />
  </svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M9 5.5l6.5 6.5L9 18.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronLeftIcon: React.FC<IconProps> = ({ size = 20, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M15 5.5L8.5 12 15 18.5" stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ShuffleIcon: React.FC<IconProps> = ({ size = 19, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M16 4h4v4M4 17h3.2a3 3 0 002.4-1.2l4.8-6.6A3 3 0 0116.8 8H20M16 20h4v-4M4 7h3.2a3 3 0 012.4 1.2l1.2 1.6M13.2 14.2l1.2 1.6A3 3 0 0016.8 17H20"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const RepeatIcon: React.FC<IconProps> = ({ size = 19, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M17 3l3 3-3 3M20 6H8a4 4 0 00-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 004-4v-1"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const QueueIcon: React.FC<IconProps> = ({ size = 21, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M4 6h16M4 11h16M4 16h10M4 20h7" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <path d="M17.5 15v5.5l4-2.75-4-2.75z" fill={color} />
  </svg>
);

export const LyricsIcon: React.FC<IconProps> = ({ size = 21, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="3.5" y="4" width="17" height="14" rx="3.5" stroke={color} strokeWidth="1.9" />
    <path d="M8.5 18l-2 3 4.5-3" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7.5 9h9M7.5 13h6" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const WaveformIcon: React.FC<IconProps> = ({ size = 20, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"
      stroke={color}
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </svg>
);

export const ShareIcon: React.FC<IconProps> = ({ size = 20, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M12 3v12m0-12l-4 4m4-4l4 4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 11.5v7a2 2 0 002 2h10a2 2 0 002-2v-7" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const VolumeLowIcon: React.FC<IconProps> = ({ size = 15, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M4 9.5h4.2L13.5 5v14l-5.3-4.5H4a1 1 0 01-1-1v-3a1 1 0 011-1z" />
  </svg>
);

export const VolumeHighIcon: React.FC<IconProps> = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M3.5 9.5h4L12.5 5v14l-5-4.5h-4a1 1 0 01-1-1v-3a1 1 0 011-1z" fill={color} />
    <path d="M16 8.5a5 5 0 010 7M18.8 5.8a8.8 8.8 0 010 12.4" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const MusicNoteIcon: React.FC<IconProps> = ({ size = 22, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M9.5 18V6.2l9.5-2V16" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="7.2" cy="18" r="2.3" fill={color} />
    <circle cx="16.7" cy="16" r="2.3" fill={color} />
  </svg>
);

export const PlaylistIcon: React.FC<IconProps> = ({ size = 22, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M4 6h12M4 11h12M4 16h8" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <path d="M16 17v-5l4-1v4.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="14.7" cy="17" r="1.4" fill={color} />
    <circle cx="18.7" cy="15.8" r="1.4" fill={color} />
  </svg>
);

export const ArtistIcon: React.FC<IconProps> = ({ size = 22, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="8" r="4" stroke={color} strokeWidth="1.9" />
    <path d="M4.5 20c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const SparkleCrownIcon: React.FC<IconProps> = ({ size = 20, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M4 17.5L6 8l4.5 4L12 5.5 13.5 12 18 8l2 9.5H4z"
      fill={color}
      stroke={color}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const PlusIcon: React.FC<IconProps> = ({ size = 20, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M12 5v14M5 12h14" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const TrashIcon: React.FC<IconProps> = ({ size = 19, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M4.5 7h15M9.5 7V5a1 1 0 011-1h3a1 1 0 011 1v2M7 7l1 12.5a1.5 1.5 0 001.5 1.5h5a1.5 1.5 0 001.5-1.5L17 7" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M5 12.5l4.8 4.8L19 7.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);
