import React, { useEffect, useState } from 'react';
import { BrandLogo } from '../components/Icons';

interface SplashScreenProps {
  onReady: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onReady }) => {
  const [progress, setProgress] = useState(15);

  useEffect(() => {
    const t1 = window.setTimeout(() => setProgress(65), 250);
    const t2 = window.setTimeout(() => setProgress(100), 650);
    const t3 = window.setTimeout(() => onReady(), 1050);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onReady]);

  return (
    <div
      className="screen-enter"
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
        textAlign: 'center',
      }}
    >
      <div style={{ marginBottom: 20, filter: 'drop-shadow(0 16px 32px rgba(56,189,248,0.35))' }}>
        <BrandLogo size={96} />
      </div>
      <h1 style={{ margin: '0 0 6px', fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>
        ARROW ESCAPE
      </h1>
      <div
        style={{
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: '0.24em',
          color: '#38BDF8',
          marginBottom: 36,
        }}
      >
        ULTIMATE • 500 LEVELS
      </div>
      <div className="progress-track" style={{ width: 200 }}>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <p style={{ marginTop: 14, fontSize: 12, color: '#94A3B8' }}>
        Initializing 3D Engine &amp; Puzzle Matrix...
      </p>
    </div>
  );
};
