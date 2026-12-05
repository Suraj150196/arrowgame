import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { haptics } from '../audio/haptics';
import { soundManager } from '../audio/soundManager';
import {
  HintIcon,
  PauseIcon,
  RestartIcon,
  UndoIcon,
} from '../components/Icons';
import { CHAPTERS } from '../data/chapters';
import { GameSession } from '../engine/gameSession';
import { LevelDef } from '../engine/types';
import { ArrowEscapeScene } from '../phaser/ArrowEscapeScene';
import { PhaserGameView } from '../phaser/PhaserGameView';
import { PlayerSaveData } from '../storage/db';
import { LevelCompleteModal } from './LevelCompleteModal';
import { PauseModal } from './PauseModal';

interface GameplayScreenProps {
  level: LevelDef;
  isDailyChallenge?: boolean;
  save: PlayerSaveData;
  onUpdateSettings: (partial: Partial<PlayerSaveData['settings']>) => void;
  onSpendCoins: (amount: number) => boolean;
  onLevelCompleted: (stats: {
    stars: 1 | 2 | 3;
    timeSec: number;
    moves: number;
    arrowsCleared: number;
  }) => number; // returns coinsEarned
  onNextLevel: () => void;
  onExitToMenu: () => void;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  level,
  isDailyChallenge = false,
  save,
  onUpdateSettings,
  onSpendCoins,
  onLevelCompleted,
  onNextLevel,
  onExitToMenu,
}) => {
  const session = useMemo(() => new GameSession(level), [level]);
  const sceneRef = useRef<ArrowEscapeScene | null>(null);

  const [remainingArrows, setRemainingArrows] = useState(() => session.getRemainingArrows());
  const [moves, setMoves] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [canUndo, setCanUndo] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [completionResult, setCompletionResult] = useState<{
    stars: 1 | 2 | 3;
    coinsEarned: number;
  } | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Reset state whenever level changes
  useEffect(() => {
    setRemainingArrows(session.getRemainingArrows());
    setMoves(0);
    setHearts(3);
    setCanUndo(false);
    setElapsedSec(0);
    setPaused(false);
    setCompletionResult(null);
    setStatusBanner(null);
  }, [session]);

  // Timer
  useEffect(() => {
    if (paused || completionResult || hearts <= 0) return;
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paused, completionResult, hearts]);

  const showBanner = useCallback((msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 1500);
  }, []);

  const handleArrowTap = useCallback(
    (arrowId: string) => {
      if (paused || completionResult || hearts <= 0) return;
      soundManager.unlockAudio();

      const targetArrow = session.getRemainingArrows().find((a) => a.id === arrowId);
      if (!targetArrow) return;

      const result = session.attemptMove(arrowId);
      setMoves(session.getMoves());
      setCanUndo(session.canUndo());

      if (result.success) {
        soundManager.playArrowSlide();
        haptics.tap();
        const nextArrows = session.getRemainingArrows();
        setRemainingArrows(nextArrows);

        sceneRef.current?.animateArrowExit(arrowId, targetArrow, () => {
          if (result.completed) {
            soundManager.playLevelComplete();
            haptics.success();
            const stars = session.calculateStars();
            const coinsEarned = onLevelCompleted({
              stars,
              timeSec: elapsedSec,
              moves: session.getMoves(),
              arrowsCleared: level.arrows.length,
            });
            setCompletionResult({ stars, coinsEarned });
          }
        });
      } else {
        soundManager.playBlocked();
        haptics.blocked();
        setHearts((h) => Math.max(0, h - 1));
        sceneRef.current?.animateArrowBlocked(arrowId, targetArrow, result.validation);
        showBanner(
          result.validation.blockedByObstacle
            ? 'Blocked by stone! -1 Heart'
            : 'Path blocked! -1 Heart'
        );
      }
    },
    [paused, completionResult, hearts, session, elapsedSec, level.arrows.length, onLevelCompleted, showBanner]
  );

  const handleUndo = () => {
    const snap = session.undo();
    if (!snap) return;
    soundManager.playButton();
    haptics.tap();
    const nextArrows = session.getRemainingArrows();
    setRemainingArrows(nextArrows);
    setMoves(session.getMoves());
    setCanUndo(session.canUndo());
    sceneRef.current?.syncRemainingArrows(nextArrows);
  };

  const handleRestart = () => {
    session.restart();
    soundManager.playButton();
    const nextArrows = session.getRemainingArrows();
    setRemainingArrows(nextArrows);
    setMoves(0);
    setHearts(3);
    setCanUndo(false);
    setElapsedSec(0);
    setPaused(false);
    setCompletionResult(null);
    sceneRef.current?.syncRemainingArrows(nextArrows);
  };

  const handleHint = () => {
    const hintId = session.getHint(true);
    if (!hintId) return;
    soundManager.playHint();
    haptics.tap();
    const arrow = session.getRemainingArrows().find((a) => a.id === hintId);
    if (arrow) {
      sceneRef.current?.showHint(arrow);
      showBanner('Highlighted a clear arrow!');
    }
  };

  const chapter = CHAPTERS.find((c) => c.id === level.chapter) ?? CHAPTERS[0];
  const progressPct = Math.round(
    ((level.arrows.length - remainingArrows.length) / Math.max(1, level.arrows.length)) * 100
  );

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Top HUD */}
      <div className="top-bar" style={{ paddingBottom: 6 }}>
        <button
          className="icon-circle-btn"
          onClick={() => setPaused(true)}
          aria-label="Pause"
        >
          <PauseIcon size={18} />
        </button>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 16, fontWeight: 800 }}>
            {isDailyChallenge ? 'Daily Challenge' : `Level ${level.id}`}
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, color: chapter.accentColor }}>
            {isDailyChallenge ? 'Special Puzzle' : `${chapter.title} • ${level.difficulty}`}
          </div>
        </div>

        <div
          className="glass-card"
          style={{
            padding: '6px 12px',
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {formatTime(elapsedSec)}
        </div>
      </div>

      {/* Metrics Strip */}
      <div style={{ padding: '4px 16px 8px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 12,
            color: '#94A3B8',
            fontWeight: 600,
            marginBottom: 6,
          }}
        >
          <span>Moves: <strong style={{ color: '#F8FAFC' }}>{moves}</strong></span>
          <span aria-label="Hearts">
            {[1, 2, 3].map((idx) => (
              <span
                key={idx}
                style={{
                  marginRight: 2,
                  opacity: idx <= hearts ? 1 : 0.25,
                  filter: idx <= hearts ? 'none' : 'grayscale(1)',
                }}
              >
                ❤️
              </span>
            ))}
          </span>
          <span>
            <strong style={{ color: '#38BDF8' }}>{remainingArrows.length}</strong> / {level.arrows.length}
          </span>
          <span>{progressPct}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Toast Banner */}
      <div style={{ height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {statusBanner && (
          <div
            style={{
              padding: '3px 12px',
              borderRadius: 99,
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(251, 191, 36, 0.45)',
              color: '#FDE68A',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {statusBanner}
          </div>
        )}
      </div>

      {/* Phaser 3D Board */}
      <div style={{ flex: 1, minHeight: 260, position: 'relative' }}>
        <PhaserGameView
          level={level}
          remainingArrows={remainingArrows}
          themeId={save.activeThemeId}
          skinId={save.activeSkinId}
          highQuality={save.settings.highQualityEffects}
          onArrowTap={handleArrowTap}
          sceneRef={sceneRef}
        />
      </div>

      {/* Bottom Gameplay Controls */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 10,
          padding: '10px 16px 18px',
        }}
      >
        <button
          className="btn-3d btn-glass"
          disabled={!canUndo}
          onClick={handleUndo}
          style={{ padding: '12px 10px', fontSize: 13 }}
        >
          <UndoIcon size={17} />
          <span>Undo</span>
        </button>

        <button
          className="btn-3d btn-amber"
          onClick={handleHint}
          style={{ padding: '12px 10px', fontSize: 13 }}
        >
          <HintIcon size={17} />
          <span>Hint</span>
        </button>

        <button
          className="btn-3d btn-glass"
          onClick={handleRestart}
          style={{ padding: '12px 10px', fontSize: 13 }}
        >
          <RestartIcon size={17} />
          <span>Restart</span>
        </button>
      </div>

      {paused && (
        <PauseModal
          settings={save.settings}
          onResume={() => setPaused(false)}
          onRestart={handleRestart}
          onUpdateSettings={onUpdateSettings}
          onQuit={onExitToMenu}
        />
      )}

      {hearts <= 0 && !completionResult && (
        <div className="modal-backdrop">
          <div className="glass-card modal-panel" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 40 }}>💔</div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Out of Hearts!</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#94A3B8' }}>
              Refill all 3 hearts to continue this puzzle, or restart for free.
            </p>
            <button
              className="btn-3d btn-amber"
              disabled={save.coins < 50}
              onClick={() => {
                if (onSpendCoins(50)) {
                  soundManager.playCoin();
                  setHearts(3);
                }
              }}
              style={{ padding: '13px 16px', fontSize: 15 }}
            >
              Refill Hearts (50 🪙)
            </button>
            <button
              className="btn-3d btn-primary"
              onClick={handleRestart}
              style={{ padding: '13px 16px', fontSize: 15 }}
            >
              Restart Level
            </button>
            <button
              className="btn-3d btn-glass"
              onClick={onExitToMenu}
              style={{ padding: '12px 16px', fontSize: 14 }}
            >
              Main Menu
            </button>
          </div>
        </div>
      )}

      {completionResult && (
        <LevelCompleteModal
          levelId={level.id}
          isDailyChallenge={isDailyChallenge}
          stars={completionResult.stars}
          coinsEarned={completionResult.coinsEarned}
          moves={moves}
          timeFormatted={formatTime(elapsedSec)}
          hasNextLevel={!isDailyChallenge && level.id < 500}
          onNextLevel={onNextLevel}
          onReplay={handleRestart}
          onMenu={onExitToMenu}
        />
      )}
    </div>
  );
};
