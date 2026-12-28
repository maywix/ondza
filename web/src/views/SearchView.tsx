import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Track } from '../types';
import { CloseIcon, SearchIcon } from '../components/Icons';
import { TrackRow } from '../components/TrackRow';

interface SearchViewProps {
  onOpenAccount: () => void;
  onTrackMore: (track: Track) => void;
}

const BROWSE_CATEGORIES = [
  { name: 'Électro', gradient: 'linear-gradient(135deg, #FA243C, #8E1B6A)' },
  { name: 'Rap / Hip-Hop', gradient: 'linear-gradient(135deg, #0A84FF, #3B28CC)' },
  { name: 'R&B / Soul', gradient: 'linear-gradient(135deg, #FF6B35, #D90429)' },
  { name: 'Pop', gradient: 'linear-gradient(135deg, #AF52DE, #FF375F)' },
  { name: 'Lo-Fi', gradient: 'linear-gradient(135deg, #FF9F0A, #D64933)' },
  { name: 'Ambient', gradient: 'linear-gradient(135deg, #30D158, #0077B6)' },
  { name: 'House', gradient: 'linear-gradient(135deg, #5E5CE6, #00B4D8)' },
  { name: 'Rock', gradient: 'linear-gradient(135deg, #FF453A, #3A0CA3)' },
];

export const SearchView: React.FC<SearchViewProps> = ({ onOpenAccount, onTrackMore }) => {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [activeGenre, setActiveGenre] = useState<string | null>(null);
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed && !activeGenre) {
      setResults([]);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(true);
      api
        .getTracks({
          q: trimmed || undefined,
          genre: activeGenre || undefined,
          limit: 50,
        })
        .then((res) => setResults(res.tracks))
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 180);

    return () => clearTimeout(timer);
  }, [query, activeGenre]);

  const showingResults = Boolean(query.trim() || activeGenre);

  return (
    <div>
      <header className="am-page-header">
        <h1 className="am-large-title">Rechercher</h1>
        <button
          type="button"
          className={`am-avatar-btn ${!user ? 'guest' : ''}`}
          onClick={onOpenAccount}
          aria-label="Compte"
        >
          {user ? user.displayName.slice(0, 1).toUpperCase() : <span style={{ fontSize: 13 }}>Moi</span>}
        </button>
      </header>

      <div className="ios-search-wrap">
        <div className="ios-search-box">
          <SearchIcon size={17} color="var(--am-text-secondary)" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (activeGenre) setActiveGenre(null);
            }}
            placeholder="Artistes, morceaux, tags, genres…"
            autoCorrect="off"
          />
          {(query || activeGenre) && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveGenre(null);
              }}
              aria-label="Effacer"
              style={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                background: 'var(--am-text-tertiary)',
                color: 'var(--am-bg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CloseIcon size={13} />
            </button>
          )}
        </div>
      </div>

      {!showingResults ? (
        <section className="am-section" style={{ marginTop: 10 }}>
          <div className="am-section-header">
            <h2 className="am-section-title">Explorer par catégorie</h2>
          </div>
          <div className="am-grid-2">
            {BROWSE_CATEGORIES.map((cat) => (
              <button
                key={cat.name}
                type="button"
                className="am-genre-tile"
                style={{ background: cat.gradient }}
                onClick={() => setActiveGenre(cat.name)}
              >
                <span>{cat.name}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="am-section" style={{ marginTop: 8 }}>
          {activeGenre && (
            <div className="am-section-header">
              <h2 className="am-section-title">{activeGenre}</h2>
              <button
                type="button"
                className="am-section-link"
                onClick={() => setActiveGenre(null)}
              >
                Tout voir
              </button>
            </div>
          )}

          {loading ? (
            <div style={{ padding: '24px 20px', color: 'var(--am-text-secondary)' }}>Recherche…</div>
          ) : results.length === 0 ? (
            <div style={{ padding: '32px 20px', textAlign: 'center', color: 'var(--am-text-secondary)' }}>
              Aucun résultat pour « {query || activeGenre} ».
            </div>
          ) : (
            <div>
              {results.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  list={results}
                  showDivider={idx < results.length - 1}
                  onMore={onTrackMore}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
