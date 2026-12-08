import React, { useEffect, useState } from 'react';
import { ADMOB_TEST_IDS } from '../services/admobService';

export const WebBannerAd: React.FC = () => {
  return (
    <div
      style={{
        width: '100%',
        minHeight: 54,
        background: 'linear-gradient(90deg, rgba(15, 23, 42, 0.96), rgba(30, 41, 59, 0.96))',
        borderTop: '1px solid rgba(56, 189, 248, 0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 14px',
        gap: 10,
        flexShrink: 0,
        zIndex: 20,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <span
          style={{
            fontSize: 9,
            fontWeight: 800,
            padding: '2px 6px',
            borderRadius: 4,
            background: '#FACC15',
            color: '#000000',
            letterSpacing: '0.06em',
            flexShrink: 0,
          }}
        >
          TEST AD
        </span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#F8FAFC', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Inline Adaptive Banner
          </div>
          <div style={{ fontSize: 9, color: '#94A3B8', fontFamily: 'monospace' }}>
            {ADMOB_TEST_IDS.BANNER}
          </div>
        </div>
      </div>
      <span
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: '#38BDF8',
          padding: '4px 8px',
          borderRadius: 999,
          border: '1px solid rgba(56, 189, 248, 0.35)',
          flexShrink: 0,
        }}
      >
        AdMob
      </span>
    </div>
  );
};

interface WebInterstitialModalProps {
  onClose: () => void;
}

export const WebInterstitialModal: React.FC<WebInterstitialModalProps> = ({ onClose }) => {
  const [secondsLeft, setSecondsLeft] = useState(3);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [secondsLeft]);

  return (
    <div className="modal-backdrop" style={{ zIndex: 100 }}>
      <div className="mono-panel modal-panel" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 800,
              padding: '3px 8px',
              borderRadius: 999,
              background: 'rgba(250, 204, 21, 0.16)',
              border: '1px solid rgba(250, 204, 21, 0.45)',
              color: '#FACC15',
            }}
          >
            TEST INTERSTITIAL AD
          </span>
          <button
            className="btn-3d btn-glass"
            disabled={secondsLeft > 0}
            onClick={onClose}
            style={{ padding: '6px 12px', fontSize: 12, minHeight: 34 }}
          >
            {secondsLeft > 0 ? `Close in ${secondsLeft}s` : 'Continue ✕'}
          </button>
        </div>

        <div
          style={{
            padding: '22px 14px',
            borderRadius: 16,
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9), rgba(15, 23, 42, 0.95))',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <div className="font-display" style={{ fontSize: 18, fontWeight: 800, color: '#FFFFFF', marginBottom: 6 }}>
            Google AdMob Test Interstitial
          </div>
          <div style={{ fontSize: 11, color: '#94A3B8', fontFamily: 'monospace' }}>
            {ADMOB_TEST_IDS.INTERSTITIAL}
          </div>
        </div>
      </div>
    </div>
  );
};
