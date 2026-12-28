import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import type { Track } from '../types';

export type RepeatMode = 'off' | 'all' | 'one';

interface PlayerContextValue {
  currentTrack: Track | null;
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  isNowPlayingOpen: boolean;
  setNowPlayingOpen: (open: boolean) => void;
  playTrack: (track: Track, list?: Track[]) => void;
  playQueue: (tracks: Track[], startIndex?: number, shuffled?: boolean) => void;
  playNextInQueue: (track: Track) => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  patchTrack: (trackId: string, patch: Partial<Track>) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastRecordedIdRef = useRef<string | null>(null);

  const [queue, setQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [isNowPlayingOpen, setNowPlayingOpen] = useState(false);

  const queueRef = useRef(queue);
  const indexRef = useRef(currentIndex);
  const shuffleRef = useRef(shuffle);
  const repeatRef = useRef(repeatMode);

  queueRef.current = queue;
  indexRef.current = currentIndex;
  shuffleRef.current = shuffle;
  repeatRef.current = repeatMode;

  const currentTrack = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'metadata';
      (audio as any).playsInline = true;
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const startPlayback = useCallback(
    (track: Track) => {
      const audio = getAudio();
      const targetSrc = new URL(track.streamUrl, window.location.origin).href;
      if (audio.src !== targetSrc) {
        audio.src = track.streamUrl;
        setCurrentTime(0);
        setDuration(track.durationSeconds || 0);
      }
      setIsLoading(true);
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsLoading(false);
          if (lastRecordedIdRef.current !== track.id) {
            lastRecordedIdRef.current = track.id;
            api.recordPlay(track.id).catch(() => {});
          }
        })
        .catch(() => {
          setIsPlaying(false);
          setIsLoading(false);
        });
    },
    [getAudio]
  );

  const next = useCallback(() => {
    const list = queueRef.current;
    const idx = indexRef.current;
    if (list.length === 0) return;

    let nextIdx = idx + 1;
    if (shuffleRef.current && list.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * list.length);
      } while (nextIdx === idx);
    } else if (nextIdx >= list.length) {
      if (repeatRef.current === 'all') {
        nextIdx = 0;
      } else {
        setIsPlaying(false);
        return;
      }
    }

    setCurrentIndex(nextIdx);
    startPlayback(list[nextIdx]);
  }, [startPlayback]);

  const prev = useCallback(() => {
    const audio = getAudio();
    const list = queueRef.current;
    const idx = indexRef.current;
    if (list.length === 0) return;

    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    const prevIdx = idx > 0 ? idx - 1 : repeatRef.current === 'all' ? list.length - 1 : 0;
    setCurrentIndex(prevIdx);
    startPlayback(list[prevIdx]);
  }, [getAudio, startPlayback]);

  useEffect(() => {
    const audio = getAudio();

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onPlaying = () => {
      setIsPlaying(true);
      setIsLoading(false);
    };
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsLoading(true);
    const onEnded = () => {
      if (repeatRef.current === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        next();
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('ended', onEnded);
    };
  }, [getAudio, next]);

  // iOS Lock Screen & Dynamic Island Media Session integration
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;

    const artworkUrl = currentTrack.coverUrl
      ? new URL(currentTrack.coverUrl, window.location.origin).href
      : new URL('/icons/icon.svg', window.location.origin).href;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artistName,
      album: currentTrack.albumName || 'Trucwax',
      artwork: [
        { src: artworkUrl, sizes: '512x512', type: artworkUrl.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg' },
      ],
    });

    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

    const audio = getAudio();
    try {
      navigator.mediaSession.setActionHandler('play', () => audio.play().catch(() => {}));
      navigator.mediaSession.setActionHandler('pause', () => audio.pause());
      navigator.mediaSession.setActionHandler('nexttrack', () => next());
      navigator.mediaSession.setActionHandler('previoustrack', () => prev());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          audio.currentTime = details.seekTime;
          setCurrentTime(details.seekTime);
        }
      });
    } catch {
      // Some browsers restrict certain handlers
    }
  }, [currentTrack, isPlaying, getAudio, next, prev]);

  const playTrack = useCallback(
    (track: Track, list?: Track[]) => {
      const nextList = list && list.length > 0 ? list : [track];
      const foundIdx = nextList.findIndex((t) => t.id === track.id);
      const targetIdx = foundIdx >= 0 ? foundIdx : 0;
      const finalList = foundIdx >= 0 ? nextList : [track, ...nextList];
      setQueue(finalList);
      setCurrentIndex(targetIdx);
      lastRecordedIdRef.current = null;
      startPlayback(track);
    },
    [startPlayback]
  );

  const playQueue = useCallback(
    (tracks: Track[], startIndex = 0, shuffled = false) => {
      if (tracks.length === 0) return;
      let finalTracks = [...tracks];
      let idx = startIndex;
      if (shuffled) {
        for (let i = finalTracks.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [finalTracks[i], finalTracks[j]] = [finalTracks[j], finalTracks[i]];
        }
        idx = 0;
        setShuffle(true);
      }
      setQueue(finalTracks);
      setCurrentIndex(idx);
      lastRecordedIdRef.current = null;
      startPlayback(finalTracks[idx]);
    },
    [startPlayback]
  );

  const playNextInQueue = useCallback(
    (track: Track) => {
      setQueue((prevQ) => {
        if (prevQ.length === 0) {
          setCurrentIndex(0);
          startPlayback(track);
          return [track];
        }
        const copy = [...prevQ];
        const insertAt = Math.min(copy.length, indexRef.current + 1);
        copy.splice(insertAt, 0, track);
        return copy;
      });
    },
    [startPlayback]
  );

  const addToQueue = useCallback(
    (track: Track) => {
      setQueue((prevQ) => {
        if (prevQ.length === 0) {
          setCurrentIndex(0);
          startPlayback(track);
          return [track];
        }
        return [...prevQ, track];
      });
    },
    [startPlayback]
  );

  const removeFromQueue = useCallback((index: number) => {
    setQueue((prevQ) => {
      if (index < 0 || index >= prevQ.length || index === indexRef.current) return prevQ;
      const copy = [...prevQ];
      copy.splice(index, 1);
      if (index < indexRef.current) {
        setCurrentIndex((i) => Math.max(0, i - 1));
      }
      return copy;
    });
  }, []);

  const togglePlay = useCallback(() => {
    const audio = getAudio();
    if (!currentTrack) return;
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [currentTrack, getAudio]);

  const seek = useCallback(
    (seconds: number) => {
      const audio = getAudio();
      const clamped = Math.max(0, Math.min(seconds, duration || currentTrack?.durationSeconds || 0));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
    },
    [getAudio, duration, currentTrack]
  );

  const setVolume = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      const audio = getAudio();
      audio.volume = clamped;
      setVolumeState(clamped);
    },
    [getAudio]
  );

  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeat = useCallback(
    () => setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off')),
    []
  );

  const patchTrack = useCallback((trackId: string, patch: Partial<Track>) => {
    setQueue((prevQ) => prevQ.map((t) => (t.id === trackId ? { ...t, ...patch } : t)));
  }, []);

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        currentIndex,
        isPlaying,
        isLoading,
        currentTime,
        duration,
        volume,
        shuffle,
        repeatMode,
        isNowPlayingOpen,
        setNowPlayingOpen,
        playTrack,
        playQueue,
        playNextInQueue,
        addToQueue,
        removeFromQueue,
        togglePlay,
        next,
        prev,
        seek,
        setVolume,
        toggleShuffle,
        cycleRepeat,
        patchTrack,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
