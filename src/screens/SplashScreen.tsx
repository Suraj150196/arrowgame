import React, { useEffect, useState } from 'react';
import { BrandLogo } from '../components/Icons';
import { Button } from '../components/Button';

interface SplashScreenProps {
  progress: number;
  statusText: string;
  error: string | null;
  onRetry: () => void;
  onReady: () => void;
}

const LOADING_ARROWS = [
  { id: 'a1', left: '16%', delay: '0s', duration: '2.4s', color: '#38BDF8', height: 48, opacity: 0.42 },
  { id: 'a2', left: '34%', delay: '0.45s', duration: '2.7s', color: '#34D399', height: 60, opacity: 0.34 },
  { id: 'a3', left: '52%', delay: '0.9s', duration: '2.3s', color: '#FBBF24', height: 44, opacity: 0.36 },
  { id: 'a4', left: '70%', delay: '1.35s', duration: '2.6s', color: '#FB7185', height: 54, opacity: 0.34 },
  { id: 'a5', left: '84%', delay: '1.75s', duration: '2.5s', color: '#A78BFA', height: 46, opacity: 0.32 },
];

export const SplashScreen: React.FC<SplashScreenProps> = ({
  progress,
  statusText,
  error,
  onRetry,
  onReady,
}) => {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (progress < 100 || error) return;
    const tExit = window.setTimeout(() => setExiting(true), 240);
    const tDone = window.setTimeout(() => onReady(), 500);
    return () => {
      window.clearTimeout(tExit);
      window.clearTimeout(tDone);
    };
  }, [progress, error, onReady]);

  return (
    <div
      className={exiting ? 'screen-exit' : 'screen-enter'}
      style={{
        position: 'relative',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
        textAlign: 'center',
        overflow: 'hidden',
      }}
    >
      <style>{`
        @keyframes logoReveal {
          0% {
            opacity: 0;
            transform: translate3d(0, 16px, 0) scale(0.95);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
        @keyframes arrowRiseUp {
          0% {
            opacity: 0;
            transform: translate3d(0, 120px, 0);
          }
          16% {
            opacity: var(--arrow-op, 0.38);
          }
          82% {
            opacity: var(--arrow-op, 0.38);
          }
          100% {
            opacity: 0;
            transform: translate3d(0, -320px, 0);
          }
        }
        .splash-logo-reveal {
          will-change: transform, opacity;
          animation: logoReveal 0.72s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .splash-rising-arrow {
          position: absolute;
          bottom: -28px;
          pointer-events: none;
          will-change: transform, opacity;
          animation: arrowRiseUp var(--arrow-dur, 2.8s) linear infinite;
          animation-delay: var(--arrow-delay, 0s);
          opacity: 0;
        }
        @media (prefers-reduced-motion: reduce) {
          .splash-logo-reveal,
          .splash-rising-arrow {
            animation: none !important;
          }
          .splash-rising-arrow {
            display: none;
          }
        }
      `}</style>

      {/* Bottom-to-top sequential game arrows */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
          maskImage: 'linear-gradient(to top, transparent 0%, #000 18%, #000 78%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to top, transparent 0%, #000 18%, #000 78%, transparent 100%)',
        }}
      >
        {LOADING_ARROWS.map((arrow) => (
          <div
            key={arrow.id}
            className="splash-rising-arrow"
            style={
              {
                left: arrow.left,
                '--arrow-delay': arrow.delay,
                '--arrow-dur': arrow.duration,
                '--arrow-op': arrow.opacity,
              } as React.CSSProperties
            }
          >
            <svg width="24" height={arrow.height} viewBox="0 0 24 64" fill="none">
              <path
                d="M12 58V14"
                stroke={arrow.color}
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M4.5 19L12 7.5L19.5 19"
                stroke={arrow.color}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ))}
      </div>

      {/* Official Logo with subtle reveal */}
      <div
        className="splash-logo-reveal"
        style={{
          position: 'relative',
          zIndex: 2,
          marginBottom: 14,
        }}
      >
        <BrandLogo size={164} />
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: '0.24em',
          color: 'var(--text-secondary)',
          marginBottom: 36,
        }}
      >
        INFINITE • ADAPTIVE PUZZLES
      </div>

      {!error ? (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            width: '100%',
            maxWidth: 230,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div className="progress-track swoosh-loader-bar" style={{ width: '100%' }}>
            <div className="progress-fill" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
          <div
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 12,
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--text-secondary)',
              letterSpacing: '0.06em',
            }}
          >
            <span>{statusText}</span>
            <span className="font-mono-num" style={{ color: 'var(--theme-accent)', fontWeight: 700 }}>
              {Math.round(progress)}%
            </span>
          </div>
        </div>
      ) : (
        <div
          className="glass-surface"
          style={{
            position: 'relative',
            zIndex: 2,
            padding: '18px 20px',
            maxWidth: 300,
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: '#FB7185' }}>
            Initialization Issue
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {error}
          </div>
          <Button fullWidth size="sm" variant="primary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
    </div>
  );
};
