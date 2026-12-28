import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { ThemeProvider } from './context/ThemeContext';
import type { AppTab, HomeData, Track } from './types';
import { TabBar } from './components/TabBar';
import { MiniPlayer } from './components/MiniPlayer';
import { NowPlayingSheet } from './components/NowPlayingSheet';
import { TrackActionSheet } from './components/TrackActionSheet';
import { AccountSheet } from './components/AccountSheet';
import { ProPaywallSheet } from './components/ProPaywallSheet';
import { PlaylistModal } from './components/PlaylistModal';
import {
  GridIcon,
  HomeIcon,
  LibraryIcon,
  SearchIcon,
  SparkleCrownIcon,
  UploadCloudIcon,
} from './components/Icons';
import { HomeView } from './views/HomeView';
import { NewView } from './views/NewView';
import { UploadView } from './views/UploadView';
import { LibraryView } from './views/LibraryView';
import { SearchView } from './views/SearchView';

const TAB_TITLES: Record<AppTab, string> = {
  home: 'Accueil',
  new: 'Nouveautés',
  upload: 'Uploader',
  library: 'Bibliothèque',
  search: 'Rechercher',
};

function AppShell() {
  const { user, refreshUser } = useAuth();
  const { currentTrack, playTrack } = usePlayer();

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [homeData, setHomeData] = useState<HomeData | null>(null);
  const [homeLoading, setHomeLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  const [accountOpen, setAccountOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [actionTrack, setActionTrack] = useState<Track | null>(null);
  const [playlistTrack, setPlaylistTrack] = useState<Track | null>(null);
  const [artistToOpen, setArtistToOpen] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const loadHome = useCallback(() => {
    setHomeLoading(true);
    api
      .getHome()
      .then((res) => setHomeData(res))
      .catch(() => {})
      .finally(() => setHomeLoading(false));
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome, refreshKey, user?.id]);

  // Handle deep links (?track=<id> or ?billing=success)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const trackId = params.get('track');
    const billing = params.get('billing');

    if (trackId) {
      api
        .getTrack(trackId)
        .then((res) => {
          playTrack(res.track, [res.track]);
          showToast(`Lecture : ${res.track.title}`);
        })
        .catch(() => {});
    }

    if (billing === 'success') {
      refreshUser();
      showToast('Merci ! Vérification de votre abonnement en cours.');
      window.history.replaceState({}, '', '/');
    } else if (billing === 'cancel') {
      showToast('Paiement annulé.');
      window.history.replaceState({}, '', '/');
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleOpenArtist = (username: string) => {
    setArtistToOpen(username);
    setActiveTab('library');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tab: AppTab) => {
    if (tab !== 'library') setArtistToOpen(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sidebarItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Accueil', icon: <HomeIcon size={20} filled={activeTab === 'home'} /> },
    { id: 'new', label: 'Nouveautés', icon: <GridIcon size={19} filled={activeTab === 'new'} /> },
    { id: 'upload', label: 'Uploader', icon: <UploadCloudIcon size={20} /> },
    { id: 'library', label: 'Bibliothèque', icon: <LibraryIcon size={20} filled={activeTab === 'library'} /> },
    { id: 'search', label: 'Rechercher', icon: <SearchIcon size={19} /> },
  ];

  return (
    <div className="app-shell">
      {/* Desktop Apple Music Sidebar (hidden on iPhone/mobile) */}
      <aside className="desktop-sidebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 10px 16px' }}>
          <img src="/icons/icon.svg" alt="Ondza" style={{ width: 32, height: 32, borderRadius: 8 }} />
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>Ondza</div>
            <div style={{ fontSize: 11.5, color: 'var(--am-text-secondary)' }}>Apple Music × Cloud</div>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {sidebarItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  padding: '10px 12px',
                  borderRadius: 10,
                  fontSize: 15,
                  fontWeight: active ? 600 : 500,
                  background: active ? 'var(--am-red-soft)' : 'transparent',
                  color: active ? 'var(--am-red)' : 'var(--am-text)',
                  textAlign: 'left',
                }}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(!user || !user.isPro) && (
            <button
              type="button"
              onClick={() => (user ? setPaywallOpen(true) : setAccountOpen(true))}
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: 'linear-gradient(135deg, #FA243C, #C71546)',
                color: '#fff',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700 }}>
                <SparkleCrownIcon size={14} />
                ONDZA PRO
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 3 }}>
                Uploads illimités · 5,99 €/mois
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 10px',
              borderRadius: 10,
              background: 'var(--am-bg-secondary)',
              textAlign: 'left',
            }}
          >
            <div className={`am-avatar-btn ${!user ? 'guest' : ''}`} style={{ width: 32, height: 32, fontSize: 13 }}>
              {user ? user.displayName.slice(0, 1).toUpperCase() : '?'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user ? user.displayName : 'Se connecter'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--am-text-secondary)' }}>
                {user ? (user.isPro ? 'Illimité (Pro)' : 'Plan 45 min') : 'Compte gratuit'}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`app-main ${!currentTrack ? 'no-player' : ''}`}>
        {/* Collapsing iOS Navigation Bar */}
        <div className={`ios-sticky-nav ${scrolled ? 'scrolled' : ''}`}>
          <span className="ios-inline-title">{TAB_TITLES[activeTab]}</span>
        </div>

        {activeTab === 'home' && (
          <HomeView
            data={homeData}
            loading={homeLoading}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenPaywall={() => setPaywallOpen(true)}
            onOpenArtist={handleOpenArtist}
            onTrackMore={setActionTrack}
            onGoToTab={handleSelectTab}
          />
        )}

        {activeTab === 'new' && (
          <NewView
            homeData={homeData}
            onOpenAccount={() => setAccountOpen(true)}
            onTrackMore={setActionTrack}
            refreshKey={refreshKey}
          />
        )}

        {activeTab === 'upload' && (
          <UploadView
            onOpenAccount={() => setAccountOpen(true)}
            onOpenPaywall={() => setPaywallOpen(true)}
            onUploaded={() => setRefreshKey((k) => k + 1)}
            onTrackMore={setActionTrack}
            onToast={showToast}
            refreshKey={refreshKey}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            externalArtistUsername={artistToOpen}
            onClearExternalArtist={() => setArtistToOpen(null)}
            onOpenAccount={() => setAccountOpen(true)}
            onTrackMore={setActionTrack}
            onToast={showToast}
            refreshKey={refreshKey}
          />
        )}

        {activeTab === 'search' && (
          <SearchView onOpenAccount={() => setAccountOpen(true)} onTrackMore={setActionTrack} />
        )}
      </main>

      {/* Docked Liquid Glass Mini Player + Floating Tab Bar */}
      <div className="am-bottom-dock">
        <MiniPlayer />
        <TabBar activeTab={activeTab} onSelect={handleSelectTab} />
      </div>

      {/* Full-Screen Apple Music Now Playing Sheet */}
      <NowPlayingSheet
        onOpenOptions={setActionTrack}
        onOpenArtist={handleOpenArtist}
        onRequireAuth={() => setAccountOpen(true)}
        onToast={showToast}
      />

      {/* Contextual Track Action Sheet */}
      <TrackActionSheet
        track={actionTrack}
        onClose={() => setActionTrack(null)}
        onAddToPlaylist={setPlaylistTrack}
        onOpenArtist={handleOpenArtist}
        onDeleted={() => setRefreshKey((k) => k + 1)}
        onRequireAuth={() => setAccountOpen(true)}
        onToast={showToast}
      />

      {/* Account / Auth Sheet */}
      <AccountSheet
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        onOpenPaywall={() => setPaywallOpen(true)}
        onToast={showToast}
      />

      {/* Pro Subscription Paywall Sheet (5,99 €/mois) */}
      <ProPaywallSheet
        open={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        onToast={showToast}
      />

      {/* Add to Playlist Sheet */}
      <PlaylistModal
        track={playlistTrack}
        onClose={() => setPlaylistTrack(null)}
        onToast={showToast}
      />

      {/* Apple Music HUD Toast */}
      {toast && <div className="am-toast">{toast}</div>}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PlayerProvider>
          <AppShell />
        </PlayerProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
