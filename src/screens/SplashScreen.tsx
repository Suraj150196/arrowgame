import React, { useEffect, useState } from 'react';
import { BrandLogo } from '../components/Icons';

interface SplashScreenProps {
  onReady: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onReady }) => {
  const [progress, setProgress] = useState(12);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setProgress(55), 380);
    const t2 = window.setTimeout(() => setProgress(88), 1050);
    const t3 = window.setTimeout(() => setProgress(100), 1600);
    const t4 = window.setTimeout(() => setExiting(true), 1780);
    const t5 = window.setTimeout(() => onReady(), 2000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
    };
  }, [onReady]);

  return (
    <div
      className={exiting ? 'screen-exit' : 'screen-enter'}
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
      <div
        style={{
          marginBottom: 24,
          filter: 'drop-shadow(0 20px 40px rgba(255,255,255,0.08))',
        }}
      >
        <BrandLogo size={96} />
      </div>
      <h1
        className="font-display"
        style={{
          margin: '0 0 8px',
          fontSize: 30,
          fontWeight: 900,
          letterSpacing: '-0.03em',
          color: '#FFFFFF',
          lineHeight: 1.05,
        }}
      >
        ARROW ESCAPE
      </h1>
      <div
        style={{
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: '0.26em',
          color: '#A1A1AA',
          marginBottom: 44,
        }}
      >
        INFINITE • ADAPTIVE PUZZLES
      </div>
      <div className="progress-track swoosh-loader-bar" style={{ width: 200 }}>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <p
        className="font-mono-num"
        style={{ marginTop: 14, fontSize: 11, fontWeight: 600, color: '#71717A', letterSpacing: '0.08em' }}
      >
        LOADING {progress}%
      </p>
    </div>
  );
};
