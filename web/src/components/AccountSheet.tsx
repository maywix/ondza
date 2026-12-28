import React, { useState } from 'react';
import { api, formatMinutesPrecise } from '../api';
import { useAuth } from '../context/AuthContext';
import { useTheme, type ThemePreference } from '../context/ThemeContext';
import { SparkleCrownIcon } from './Icons';

interface AccountSheetProps {
  open: boolean;
  onClose: () => void;
  onOpenPaywall: () => void;
  onToast: (msg: string) => void;
}

export const AccountSheet: React.FC<AccountSheetProps> = ({
  open,
  onClose,
  onOpenPaywall,
  onToast,
}) => {
  const { user, setUser, logout } = useAuth();
  const { preference, setPreference } = useTheme();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await api.login(identifier, password);
        setUser(res.user);
        onToast(`Bienvenue, ${res.user.displayName}`);
        onClose();
      } else {
        const res = await api.register({
          email,
          username,
          displayName: displayName || username,
          password,
        });
        setUser(res.user);
        onToast('Compte créé ! Vous avez 45 min d’upload offerts.');
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    onToast('Déconnecté');
    onClose();
  };

  const themeOptions: { id: ThemePreference; label: string }[] = [
    { id: 'dark', label: 'Sombre' },
    { id: 'light', label: 'Clair' },
    { id: 'system', label: 'Système' },
  ];

  return (
    <div className="ios-modal-overlay" onClick={onClose}>
      <div className="ios-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="ios-sheet-header">
          <span className="ios-sheet-title">Compte</span>
          <button type="button" className="ios-done-btn" onClick={onClose}>
            OK
          </button>
        </div>

        <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {!user ? (
            <>
              <div style={{ textAlign: 'center', padding: '4px 8px' }}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 15,
                    margin: '0 auto 10px',
                    background: 'linear-gradient(145deg, #FC5C7D, #FA243C)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontSize: 26,
                    fontWeight: 800,
                    boxShadow: '0 8px 20px rgba(250,36,60,0.34)',
                  }}
                >
                  ♪
                </div>
                <div style={{ fontSize: 21, fontWeight: 700, letterSpacing: '-0.02em' }}>
                  Trucwax Musique
                </div>
                <div style={{ fontSize: 14, color: 'var(--am-text-secondary)', marginTop: 4 }}>
                  Connectez-vous pour uploader jusqu’à 45 min gratuitement, créer des playlists et sauvegarder vos favoris.
                </div>
              </div>

              <div className="ios-segmented">
                <button
                  type="button"
                  className={`ios-segment-btn ${mode === 'login' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                >
                  Connexion
                </button>
                <button
                  type="button"
                  className={`ios-segment-btn ${mode === 'register' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                >
                  Créer un compte
                </button>
              </div>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {mode === 'login' ? (
                  <div>
                    <label className="ios-field-label">E-mail ou pseudo</label>
                    <input
                      className="ios-input"
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="ex: korawave"
                      required
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="ios-field-label">Nom d’artiste affiché</label>
                      <input
                        className="ios-input"
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="ex: DJ Wax"
                        required
                      />
                    </div>
                    <div>
                      <label className="ios-field-label">Pseudo (@handle)</label>
                      <input
                        className="ios-input"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="ex: djwax"
                        required
                      />
                    </div>
                    <div>
                      <label className="ios-field-label">E-mail</label>
                      <input
                        className="ios-input"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="vous@exemple.fr"
                        required
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="ios-field-label">Mot de passe</label>
                  <input
                    className="ios-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="6 caractères minimum"
                    minLength={6}
                    required
                  />
                </div>

                {error && (
                  <div style={{ color: '#FF453A', fontSize: 13.5, fontWeight: 500 }}>{error}</div>
                )}

                <button type="submit" className="ios-btn-primary" disabled={busy}>
                  {busy
                    ? 'Chargement…'
                    : mode === 'login'
                      ? 'Se connecter'
                      : 'Créer mon compte gratuit'}
                </button>

                {mode === 'login' && (
                  <div style={{ fontSize: 12.5, color: 'var(--am-text-secondary)', textAlign: 'center', marginTop: 2 }}>
                    Compte démo : <strong>korawave</strong> / <strong>trucwax123</strong>
                  </div>
                )}
              </form>
            </>
          ) : (
            <>
              {/* Profile Card */}
              <div className="ios-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
                <div className="am-avatar-btn" style={{ width: 54, height: 54, fontSize: 21 }}>
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    user.displayName.slice(0, 1).toUpperCase()
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 18, fontWeight: 700 }}>{user.displayName}</span>
                    {user.isPro && (
                      <span
                        style={{
                          padding: '2px 7px',
                          borderRadius: 99,
                          background: 'linear-gradient(135deg, #FA243C, #FF6482)',
                          color: '#fff',
                          fontSize: 10.5,
                          fontWeight: 700,
                        }}
                      >
                        PRO
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 14, color: 'var(--am-text-secondary)' }}>
                    @{user.username} · {user.email}
                  </div>
                </div>
              </div>

              {/* Quota & Subscription Card */}
              <div className="ios-card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>Stockage d’upload</span>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: user.isPro ? '#30D158' : 'var(--am-red)' }}>
                    {user.isPro
                      ? 'Illimité (Pro)'
                      : `${formatMinutesPrecise(user.quota.usedSeconds)} / 45 min`}
                  </span>
                </div>

                {!user.isPro && (
                  <>
                    <div className="am-quota-bar-bg" style={{ marginBottom: 10 }}>
                      <div
                        className="am-quota-bar-fill"
                        style={{ width: `${Math.max(2, user.quota.percentUsed)}%` }}
                      />
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--am-text-secondary)', marginBottom: 14 }}>
                      Il vous reste{' '}
                      <strong>{formatMinutesPrecise(user.quota.remainingSeconds ?? 0)}</strong>{' '}
                      d’upload gratuit ({user.quota.trackCount} morceau{user.quota.trackCount > 1 ? 'x' : ''}).
                    </div>
                  </>
                )}

                <button
                  type="button"
                  className={user.isPro ? 'ios-btn-secondary' : 'ios-btn-primary'}
                  onClick={() => {
                    onClose();
                    onOpenPaywall();
                  }}
                >
                  <SparkleCrownIcon size={18} />
                  {user.isPro
                    ? 'Gérer mon abonnement Pro'
                    : `Passer à Illimité · ${user.quota.proPriceEur.toFixed(2).replace('.', ',')} €/mois`}
                </button>
              </div>
            </>
          )}

          {/* Appearance Picker */}
          <div className="ios-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>Apparence</div>
            <div className="ios-segmented">
              {themeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`ios-segment-btn ${preference === opt.id ? 'active' : ''}`}
                  onClick={() => setPreference(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {user && (
            <button
              type="button"
              className="ios-btn-secondary"
              style={{ color: '#FF453A' }}
              onClick={handleLogout}
            >
              Se déconnecter
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
