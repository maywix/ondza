export interface UserQuota {
  usedSeconds: number;
  limitSeconds: number | null;
  remainingSeconds: number | null;
  percentUsed: number;
  trackCount: number;
  proPriceEur: number;
}

export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  plan: 'free' | 'pro';
  isPro: boolean;
  isAdmin: boolean;
  createdAt: string;
  quota: UserQuota;
}

export interface TrackUploader {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface Track {
  id: string;
  userId: string;
  title: string;
  artistName: string;
  albumName: string;
  genre: string;
  description: string;
  lyrics: string;
  tags: string[];
  streamUrl: string;
  coverUrl: string | null;
  accentColor: string;
  audioMime: string;
  audioSizeBytes: number;
  durationSeconds: number;
  bitrateKbps: number | null;
  sampleRate: number | null;
  codec: string | null;
  isLossless: boolean;
  explicit: boolean;
  waveform: number[];
  visibility: 'public' | 'private';
  playsCount: number;
  likesCount: number;
  isLiked: boolean;
  createdAt: string;
  uploader: TrackUploader;
}

export interface Creator {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  isPro: boolean;
  tracksCount: number;
  totalPlays: number;
  createdAt?: string;
}

export interface Playlist {
  id: string;
  userId: string;
  title: string;
  description: string;
  isPublic: boolean;
  coverUrl: string | null;
  trackCount: number;
  ownerName: string;
  ownerUsername: string;
  createdAt: string;
}

export interface HomeData {
  topPicks: Track[];
  recentlyPlayed: Track[];
  newReleases: Track[];
  trending: Track[];
  creators: Creator[];
  genres: { genre: string; count: number }[];
}

export interface BillingInfo {
  stripeConfigured: boolean;
  allowDemoUpgrade: boolean;
  proPriceEur: number;
  freeQuotaMinutes: number;
}

export type AppTab = 'home' | 'new' | 'upload' | 'library' | 'search';
