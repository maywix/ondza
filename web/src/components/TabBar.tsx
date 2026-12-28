import React from 'react';
import type { AppTab } from '../types';
import {
  GridIcon,
  HomeIcon,
  LibraryIcon,
  SearchIcon,
  UploadCloudIcon,
} from './Icons';

interface TabBarProps {
  activeTab: AppTab;
  onSelect: (tab: AppTab) => void;
}

export const TabBar: React.FC<TabBarProps> = ({ activeTab, onSelect }) => {
  const mainTabs: { id: AppTab; label: string; icon: (active: boolean) => React.ReactNode }[] = [
    { id: 'home', label: 'Accueil', icon: (a) => <HomeIcon size={22} filled={a} /> },
    { id: 'new', label: 'Nouveautés', icon: (a) => <GridIcon size={21} filled={a} /> },
    { id: 'upload', label: 'Uploader', icon: () => <UploadCloudIcon size={23} /> },
    { id: 'library', label: 'Bibliothèque', icon: (a) => <LibraryIcon size={22} filled={a} /> },
  ];

  return (
    <nav className="am-tabbar-row" aria-label="Navigation principale">
      <div className="am-tabbar-pill">
        {mainTabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              className={`am-tab-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelect(t.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              {t.icon(isActive)}
              <span className="am-tab-label">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Apple Music iOS Liquid Glass isolated Search capsule */}
      <button
        type="button"
        className={`am-search-bubble ${activeTab === 'search' ? 'active' : ''}`}
        onClick={() => onSelect('search')}
        aria-label="Rechercher"
        aria-current={activeTab === 'search' ? 'page' : undefined}
      >
        <SearchIcon size={23} />
      </button>
    </nav>
  );
};
