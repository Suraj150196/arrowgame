import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundManager } from '../audio/soundManager';
import { haptics } from '../audio/haptics';
import { Button } from '../components/Button';
import {
  CheckBadgeIcon,
  HeartIcon,
  HintIcon,
  PlayIcon,
  RestartIcon,
  UndoIcon,
} from '../components/Icons';
import { GameSession } from '../engine/gameSession';
import {
  processTutorialArrowTap,
  processTutorialHintTap,
  TUTORIAL_DEMO_LEVEL,
  TutorialStep,
} from '../engine/tutorialFlow';
import { ArrowEscapeScene } from '../phaser/ArrowEscapeScene';
import { PhaserGameView } from '../phaser/PhaserGameView';

interface OnboardingScreenProps {
  themeId?: string;
  skinId?: string;
  highQuality?: boolean;
  isReplay?: boolean;
  onComplete: () => void;
}

const PointerHand: React.FC<{ label?: string }> = ({ label }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      pointerEvents: 'none',
      animation: 'handBounce 0.85s ease-in-out infinite',
    }}
  >
    <svg width="38" height="38" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <circle cx="15" cy="9" r="7" fill="rgba(56,189,248,0.28)" />
      <path
        d="M15 6v13m0-13a2.5 2.5 0 0 1 5 0v9.5a2 2 0 0 1 4 0v1.5a2 2 0 0 1 4 0v5.5a7 7 0 0 1-7 7h-3a7 7 0 0 1-6.2-3.8l-3.3-6.4a2.2 2.2 0 0 1 3.7-2.4L12.5 21V6a2.5 2.5 0 0 1 2.5 0z"
        fill="#FFFFFF"
        stroke="#000000"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
    {label && (
      <span
        style={{
          marginTop: 2,
          padding: '2px 8px',
          borderRadius: 99,
          background: 'var(--theme-accent)',
          color: '#09090B',
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: '0.04em',
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </span>
    )}
  </div>
);

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  themeId = 'midnight_sapphire',
  skinId = 'prism_gloss',
  highQuality = true,
  isReplay = false,
  onComplete,
}) => {
  const session = useMemo(() => new GameSession(TUTORIAL_DEMO_LEVEL), []);
  const sceneRef = useRef<ArrowEscapeScene | null>(null);
  const handTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const [remainingArrows, setRemainingArrows] = useState(() => session.getRemainingArrows());
  const [moves, setMoves] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [boardReady, setBoardReady] = useState(false);
  const [demoStep, setDemoStep] = useState<TutorialStep>('tap_up');
  const [handPos, setHandPos] = useState<{ xPct: number; yPct: number } | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const showTempBanner = useCallback((msg: string, ms = 1900) => {
    setBanner(msg);
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setBanner(null);
      bannerTimerRef.current = null;
    }, ms);
  }, []);

  const updateHandToArrow = useCallback((arrowId: string) => {
    if (handTimerRef.current !== null) {
      window.clearTimeout(handTimerRef.current);
    }
    handTimerRef.current = window.setTimeout(() => {
      const pos = sceneRef.current?.getArrowViewportPercent(arrowId);
      if (pos) setHandPos(pos);
      handTimerRef.current = null;
    }, 60);
  }, []);

  useEffect(() => {
    return () => {
      if (handTimerRef.current !== null) window.clearTimeout(handTimerRef.current);
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!boardReady) return;
    if (demoStep === 'tap_up') {
      const a = session.getRemainingArrows().find((x) => x.id === 'demo_up');
      if (a) sceneRef.current?.showHint(a);
      updateHandToArrow('demo_up');
    } else if (demoStep === 'tap_right') {
      const a = session.getRemainingArrows().find((x) => x.id === 'demo_right');
      if (a) sceneRef.current?.showHint(a);
      updateHandToArrow('demo_right');
    } else if (demoStep === 'tap_hint') {
      sceneRef.current?.clearHint();
      setHandPos(null);
    } else if (demoStep === 'tap_left') {
      const a = session.getRemainingArrows().find((x) => x.id === 'demo_left');
      if (a) sceneRef.current?.showHint(a);
      updateHandToArrow('demo_left');
    } else {
      sceneRef.current?.clearHint();
      setHandPos(null);
    }
  }, [boardReady, demoStep, session, updateHandToArrow]);

  const handleArrowTap = useCallback(
    (arrowId: string) => {
      if (!boardReady || demoStep === 'done') return;
      soundManager.unlockAudio();

      const targetArrow = session.getRemainingArrows().find((a) => a.id === arrowId);
      if (!targetArrow) return;

      const outcome = processTutorialArrowTap(session, demoStep, arrowId);
      setMoves(session.getMoves());

      if (outcome.accepted) {
        soundManager.playArrowSlide();
        haptics.tap();
        setRemainingArrows(session.getRemainingArrows());

        sceneRef.current?.animateArrowExit(arrowId, targetArrow, () => {
          if (outcome.completed) {
            soundManager.playLevelComplete();
            haptics.success();
          }
          setDemoStep(outcome.nextStep);
        });
        return;
      }

      if (outcome.blocked) {
        soundManager.playBlocked();
        haptics.blocked();
        setHearts((h) => Math.max(1, h - 1));
        if (outcome.validation) {
          sceneRef.current?.animateArrowBlocked(arrowId, targetArrow, outcome.validation);
        }
      } else {
        soundManager.playButton();
      }

      if (outcome.banner) {
        showTempBanner(outcome.banner);
      }
    },
    [boardReady, demoStep, session, showTempBanner]
  );

  const handleHintClick = () => {
    if (demoStep !== 'tap_hint') return;
    const { nextStep, hintArrowId } = processTutorialHintTap(session, demoStep);
    soundManager.playHint();
    haptics.tap();
    if (hintArrowId) {
      const arrow = session.getRemainingArrows().find((a) => a.id === hintArrowId);
      if (arrow) sceneRef.current?.showHint(arrow);
    }
    setDemoStep(nextStep);
  };

  const stepInfo = (() => {
    switch (demoStep) {
      case 'tap_up':
        return {
          badge: 'DEMO • 1 / 4',
          title: 'Tap the Clear Arrow',
          desc: 'Follow the hand and tap the green UP arrow — its path to the edge is open!',
        };
      case 'tap_right':
        return {
          badge: 'DEMO • 2 / 4 • HEARTS & TIMER',
          title: 'Watch Hearts & Timer',
          desc: 'Blocked taps cost 1 Heart (3 max). Top-right Timer (00:30) counts down! Now tap the cyan RIGHT arrow.',
        };
      case 'tap_hint':
        return {
          badge: 'DEMO • 3 / 4 • HINTS',
          title: 'Try the Hint Button',
          desc: 'Stuck? Tap Hint (3 free per level) at the bottom-center to highlight a safe arrow!',
        };
      case 'tap_left':
        return {
          badge: 'DEMO • 4 / 4',
          title: 'Clear the Final Arrow',
          desc: 'Hint highlighted the purple LEFT arrow! Tap it to finish the demo.',
        };
      case 'done':
        return {
          badge: 'DEMO COMPLETE',
          title: 'You Are Ready!',
          desc: isReplay
            ? 'Great refresher! Head back to your puzzle whenever you are ready.'
            : 'Use Undo/Restart anytime at the bottom. Let’s start Level 1!',
        };
    }
  })();

  const progressPct = Math.round(((3 - remainingArrows.length) / 3) * 100);

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <style>{`
        @keyframes handBounce {
          0%, 100% { transform: translate(-50%, 0px) scale(1); }
          50% { transform: translate(-50%, -8px) scale(0.95); }
        }
      `}</style>

      {/* Top HUD */}
      <div className="top-bar" style={{ paddingBottom: 8 }}>
        <div
          style={{
            padding: '6px 12px',
            borderRadius: 999,
            background: 'rgba(var(--theme-accent-rgb), 0.14)',
            border: '1px solid rgba(var(--theme-accent-rgb), 0.35)',
            fontSize: 11,
            fontWeight: 800,
            color: 'var(--theme-accent)',
          }}
        >
          DEMO
        </div>

        <div style={{ textAlign: 'center' }}>
          <div className="font-display" style={{ fontSize: 16, fontWeight: 800 }}>Guided Tutorial</div>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>Practice Board</div>
        </div>

        <button
          onClick={() => {
            soundManager.playButton();
            onComplete();
          }}
          style={{
            background: 'var(--theme-glass-bg)',
            border: '1px solid var(--theme-glass-border)',
            borderRadius: 999,
            padding: '6px 12px',
            minHeight: 36,
            color: 'var(--text-secondary)',
            fontWeight: 700,
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          Skip
        </button>
      </div>

      {/* Metrics Strip */}
      <div
        style={{
          padding: '6px 18px 8px',
          borderBottom: '1px solid var(--theme-glass-border)',
          background: demoStep === 'tap_right' ? 'rgba(251, 191, 36, 0.08)' : 'transparent',
          transition: 'background 0.25s ease',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
            color: 'var(--text-muted)',
            fontWeight: 600,
            marginBottom: 7,
          }}
        >
          <span>
            Moves <strong className="font-mono-num" style={{ color: '#FFFFFF', marginLeft: 3 }}>{moves}</strong>
          </span>
          <span
            aria-label="Hearts"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: demoStep === 'tap_right' ? '2px 8px' : '0',
              borderRadius: 99,
              border: demoStep === 'tap_right' ? '1px solid rgba(251,113,133,0.6)' : '1px solid transparent',
            }}
          >
            {[1, 2, 3].map((idx) => (
              <HeartIcon key={idx} size={15} active={idx <= hearts} />
            ))}
          </span>
          <span
            className="font-mono-num"
            style={{
              color: demoStep === 'tap_right' ? '#FBBF24' : '#FFFFFF',
              fontWeight: 700,
            }}
          >
            00:30
          </span>
          <span className="font-mono-num" style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>{progressPct}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Guided Instruction Banner */}
      <div style={{ padding: '10px 18px 4px', textAlign: 'center' }}>
        <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.16em', color: 'var(--theme-accent)', marginBottom: 4 }}>
          {stepInfo.badge}
        </div>
        <div className="font-display" style={{ fontSize: 17, fontWeight: 800, marginBottom: 3 }}>
          {stepInfo.title}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          {stepInfo.desc}
        </div>
        <div style={{ height: 20, marginTop: 4 }}>
          {banner && (
            <span style={{ fontSize: 11, fontWeight: 700, color: '#FB7185' }}>{banner}</span>
          )}
        </div>
      </div>

      {/* Actual Phaser 3D Board + Animated Pointing Hand */}
      <div style={{ flex: 1, minHeight: 220, position: 'relative' }}>
        <PhaserGameView
          level={TUTORIAL_DEMO_LEVEL}
          remainingArrows={remainingArrows}
          themeId={themeId}
          skinId={skinId}
          highQuality={highQuality}
          onArrowTap={handleArrowTap}
          onBoardReady={() => setBoardReady(true)}
          sceneRef={sceneRef}
        />

        {handPos && demoStep !== 'done' && (
          <div
            style={{
              position: 'absolute',
              left: `${handPos.xPct}%`,
              top: `${handPos.yPct}%`,
              marginTop: -6,
              zIndex: 20,
              pointerEvents: 'none',
            }}
          >
            <PointerHand label="TAP HERE" />
          </div>
        )}

        {demoStep === 'done' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
              padding: 24,
              background: 'rgba(0,0,0,0.72)',
              backdropFilter: 'blur(6px)',
            }}
          >
            <CheckBadgeIcon size={56} color="#34D399" />
            <div className="font-display" style={{ fontSize: 22, fontWeight: 900 }}>Demo Completed!</div>
            <Button fullWidth size="lg" variant="primary" onClick={onComplete} style={{ maxWidth: 280 }}>
              <PlayIcon size={18} />
              <span>{isReplay ? 'Continue' : 'Start Level 1'}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 10,
          padding: '10px 18px 18px',
          flexShrink: 0,
        }}
      >
        <button className="btn-3d btn-glass" disabled style={{ padding: '12px 10px', fontSize: 13, minHeight: 48 }}>
          <UndoIcon size={17} />
          <span>Undo</span>
        </button>

        <div style={{ position: 'relative' }}>
          <button
            className="btn-3d btn-amber"
            onClick={handleHintClick}
            style={{
              width: '100%',
              padding: '12px 10px',
              fontSize: 13,
              minHeight: 48,
              boxShadow: demoStep === 'tap_hint' ? '0 0 24px rgba(251, 191, 36, 0.7)' : undefined,
            }}
          >
            <HintIcon size={17} />
            <span>Hint (3)</span>
          </button>

          {demoStep === 'tap_hint' && (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: -42,
                zIndex: 25,
                pointerEvents: 'none',
              }}
            >
              <PointerHand label="TAP HINT" />
            </div>
          )}
        </div>

        <button className="btn-3d btn-glass" disabled style={{ padding: '12px 10px', fontSize: 13, minHeight: 48 }}>
          <RestartIcon size={17} />
          <span>Restart</span>
        </button>
      </div>
    </div>
  );
};
