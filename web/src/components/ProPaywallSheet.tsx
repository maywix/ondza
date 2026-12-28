import React, { useEffect, useState } from 'react';
import { api, formatMinutesPrecise } from '../api';
import { useAuth } from '../context/AuthContext';
import type { BillingInfo } from '../types';
import { CheckIcon, SparkleCrownIcon } from './Icons';

interface ProPaywallSheetProps {
  open: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const ProPaywallSheet: React.FC<ProPaywallSheetProps> = ({ open, onClose, onToast }) => {
  const { user, setUser } = useAuth();
  const [billing, setBilling] = useState<BillingInfo | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    api
      .getBillingStatus()
      .then((res) => {
        setUser(res.user);
        setBilling(res.billing);
      })
      .catch(() => {});
  }, [open, user?.id]);

  if (!open) return null;

  const price = (billing?.proPriceEur ?? user?.quota.proPriceEur ?? 5.99)
    .toFixed(2)
    .replace('.', ',');

  const handleCheckout = async () => {
    setBusy(true);
    try {
      const res = await api.createCheckout();
      if (res.url) {
        window.location.href = res.url;
      }
    } catch (err: any) {
      onToast(err.message || 'Stripe non configuré');
    } finally {
      setBusy(false);
    }
  };

  const handlePortal = async () => {
    setBusy(true);
    try {
      const res = await api.openBillingPortal();
      if (res.url) window.location.href = res.url;
    } catch (err: any) {
      onToast(err.message || 'Portail indisponible');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoToggle = async (plan: 'pro' | 'free') => {
    setBusy(true);
    try {
      const res = await api.demoUpgrade(plan);
      setUser(res.user);
      onToast(
        plan === 'pro'
          ? 'Trucwax Pro activé ! Uploads illimités débloqués.'
          : 'Retour au plan Gratuit (45 min).'
      );
      onClose();
    } catch (err: any) {
      onToast(err.message || 'Action impossible');
    } finally {
      setBusy(false);
    }
  };

  const perks = [
    'Minutes d’upload 100 % illimitées (au lieu de 45 min)',
    'Upload audio sans perte (FLAC, WAV, ALAC, M4A, MP3)',
    'Streaming public illimité pour toute la communauté',
    'Badge créateur PRO sur votre profil et vos morceaux',
    'Sans engagement — résiliable en 1 clic à tout moment',
  ];

  return (
    <div className="ios-modal-overlay" onClick={onClose}>
      <div className="ios-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="ios-sheet-header">
          <span className="ios-sheet-title">Trucwax Pro</span>
          <button type="button" className="ios-done-btn" onClick={onClose}>
            Fermer
          </button>
        </div>

        <div style={{ padding: '20px 20px 8px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Hero Apple Music Promo Banner */}
          <div
            style={{
              borderRadius: 18,
              padding: '26px 20px',
              background: 'linear-gradient(145deg, #FA243C 0%, #D91445 55%, #5E17EB 100%)',
              color: '#FFFFFF',
              textAlign: 'center',
              boxShadow: '0 14px 36px rgba(250, 36, 60, 0.34)',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 11px', borderRadius: 99, background: 'rgba(255,255,255,0.2)', fontSize: 12, fontWeight: 700, marginBottom: 10 }}>
              <SparkleCrownIcon size={14} />
              TRUCWAX PRO
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.12 }}>
              Uploadez sans limite.
            </div>
            <div style={{ fontSize: 15, opacity: 0.9, marginTop: 8 }}>
              Dépassez les 45 minutes gratuites et partagez toute votre discographie.
            </div>
            <div style={{ marginTop: 16, fontSize: 34, fontWeight: 800, letterSpacing: '-0.03em' }}>
              {price} €<span style={{ fontSize: 15, fontWeight: 500, opacity: 0.85 }}> / mois</span>
            </div>
          </div>

          {user && !user.isPro && (
            <div className="ios-card" style={{ padding: 14, fontSize: 13.5, color: 'var(--am-text-secondary)' }}>
              Votre utilisation actuelle :{' '}
              <strong style={{ color: 'var(--am-text)' }}>
                {formatMinutesPrecise(user.quota.usedSeconds)} / 45 min
              </strong>
            </div>
          )}

          {/* Perks List */}
          <div className="ios-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {perks.map((perk) => (
              <div key={perk} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 15 }}>
                <span style={{ color: '#FA243C', marginTop: 2, flexShrink: 0 }}>
                  <CheckIcon size={17} />
                </span>
                <span>{perk}</span>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          {user?.isPro ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ textAlign: 'center', color: '#30D158', fontWeight: 700, fontSize: 15 }}>
                ✓ Votre abonnement Trucwax Pro est actif
              </div>
              {billing?.stripeConfigured && (
                <button type="button" className="ios-btn-secondary" onClick={handlePortal} disabled={busy}>
                  Gérer ma facturation Stripe
                </button>
              )}
              {billing?.allowDemoUpgrade && (
                <button
                  type="button"
                  className="ios-btn-secondary"
                  style={{ color: 'var(--am-text-secondary)' }}
                  onClick={() => handleDemoToggle('free')}
                  disabled={busy}
                >
                  Revenir en mode Gratuit (Démo)
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {billing?.stripeConfigured && (
                <button type="button" className="ios-btn-primary" onClick={handleCheckout} disabled={busy}>
                  {busy ? 'Redirection vers Stripe…' : `S’abonner · ${price} €/mois`}
                </button>
              )}

              {billing?.allowDemoUpgrade && (
                <button
                  type="button"
                  className={billing?.stripeConfigured ? 'ios-btn-secondary' : 'ios-btn-primary'}
                  onClick={() => handleDemoToggle('pro')}
                  disabled={busy}
                >
                  {busy
                    ? 'Activation…'
                    : billing?.stripeConfigured
                      ? 'Activer Pro en mode démo (Test)'
                      : `Activer Trucwax Pro · ${price} €/mois (Mode Démo)`}
                </button>
              )}

              {!billing?.stripeConfigured && (
                <div style={{ fontSize: 12, color: 'var(--am-text-secondary)', textAlign: 'center', lineHeight: 1.4 }}>
                  Stripe prêt à être activé : renseignez <code>STRIPE_SECRET_KEY</code> et{' '}
                  <code>STRIPE_PRICE_ID</code> dans le <code>.env</code> du serveur.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
