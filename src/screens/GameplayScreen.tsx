import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { haptics } from '../audio/haptics';
import { soundManager } from '../audio/soundManager';
import {
  BrokenHeartIcon,
  HeartIcon,
  HintIcon,
  PauseIcon,
  RestartIcon,
  UndoIcon,
} from '../components/Icons';
import { GameSession } from '../engine/gameSession';
import { LevelDef } from '../engine/types';
import { ArrowEscapeScene } from '../phaser/ArrowEscapeScene';
import { PhaserGameView } from '../phaser/PhaserGameView';
import { admobService } from '../services/admobService';
import { getRapidFirePlaysToday, MAX_DAILY_RAPID_FIRE, PlayerSaveData } from '../storage/db';
import { LevelCompleteModal } from './LevelCompleteModal';
import { PauseModal } from './PauseModal';

interface GameplayScreenProps {
  level: LevelDef;
  isDailyChallenge?: boolean;
  isRapidFire?: boolean;
  save: PlayerSaveData;
  onUpdateSettings: (partial: Partial<PlayerSaveData['settings']>) => void;
  onLevelCompleted: (stats: {
    stars: 1 | 2 | 3;
    timeSec: number;
    timeLeftSec: number;
    timeLimitSec: number;
    moves: number;
    mistakes: number;
    hintsUsed: number;
    undoCount: number;
    arrowsCleared: number;
  }) => { coinsEarned: number; unlockedAchievementTitle: string | null };
  onLevelFailed?: () => void;
  onConsumeRapidFirePlay?: () => boolean;
  onNextLevel: () => void;
  onExitToMenu: () => void;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  level,
  isDailyChallenge = false,
  isRapidFire = false,
  save,
  onUpdateSettings,
  onLevelCompleted,
  onLevelFailed,
  onConsumeRapidFirePlay,
  onNextLevel,
  onExitToMenu,
}) => {
  const session = useMemo(() => new GameSession(level), [level]);
  const sceneRef = useRef<ArrowEscapeScene | null>(null);
  const completionTriggeredRef = useRef(false);
  const nextTriggeredRef = useRef(false);
  const halfwayShownRef = useRef(false);
  const failureReportedRef = useRef(false);
  const undoCountRef = useRef(0);

  const timeLimitSec = isRapidFire ? 30 : (level.timeLimitSec ?? 30);

  const [remainingArrows, setRemainingArrows] = useState(() => session.getRemainingArrows());
  const [moves, setMoves] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [canUndo, setCanUndo] = useState(false);
  const [timeLeft, setTimeLeft] = useState(timeLimitSec);
  const [freeHintsLeft, setFreeHintsLeft] = useState(3);
  const [freeExtraTimeUsed, setFreeExtraTimeUsed] = useState(0);
  const [watchingAd, setWatchingAd] = useState(false);
  const [dummyAd, setDummyAd] = useState<{ rewardType: 'hint' | 'time' | 'heart'; secondsLeft: number } | null>(null);
  const [boardPlayable, setBoardPlayable] = useState(false);
  const [paused, setPaused] = useState(false);
  const [completionResult, setCompletionResult] = useState<{
    stars: 1 | 2 | 3;
    coinsEarned: number;
    unlockedAchievementTitle: string | null;
  } | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  useEffect(() => {
    completionTriggeredRef.current = false;
    nextTriggeredRef.current = false;
    halfwayShownRef.current = false;
    failureReportedRef.current = false;
    undoCountRef.current = 0;
    setRemainingArrows(session.getRemainingArrows());
    setMoves(0);
    setHearts(3);
    setCanUndo(false);
    setTimeLeft(timeLimitSec);
    setFreeHintsLeft(3);
    setFreeExtraTimeUsed(0);
    setWatchingAd(false);
    setDummyAd(null);
    setBoardPlayable(false);
    setPaused(false);
    setCompletionResult(null);
    setStatusBanner(null);
  }, [session, timeLimitSec]);

  // Countdown timer: starts only after board assembly finishes, pauses on pause/ad/end
  useEffect(() => {
    if (!boardPlayable || paused || watchingAd || dummyAd || completionResult || hearts <= 0 || timeLeft <= 0) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          soundManager.playBuzzer();
          haptics.blocked();
          if (!failureReportedRef.current) {
            failureReportedRef.current = true;
            onLevelFailed?.();
          }
          return 0;
        }
        const warnAt = 12;
        if (next <= warnAt) {
          soundManager.playTick(1 - next / warnAt);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [boardPlayable, paused, watchingAd, dummyAd, completionResult, hearts, timeLeft, onLevelFailed]);

  const showBanner = useCallback((msg: string, durationMs = 1500) => {
    setStatusBanner(msg);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, durationMs);
  }, []);

  const grantAdReward = useCallback(
    (reward: 'hint' | 'time' | 'heart') => {
      if (reward === 'hint') {
        soundManager.playHint();
        haptics.tap();
        setFreeHintsLeft((c) => c + 1);
        showBanner('Ad Reward: +1 Extra Hint Added!');
      } else if (reward === 'time') {
        soundManager.playCoin();
        haptics.success();
        setTimeLeft(20);
        showBanner('Ad Reward: +20s Extra Time!');
      } else {
        soundManager.playCoin();
        haptics.success();
        setHearts(1);
        showBanner('Ad Reward: +1 Heart Restored!');
      }
    },
    [showBanner]
  );

  const launchRewardedAd = useCallback(
    async (rewardType: 'hint' | 'time' | 'heart') => {
      if (watchingAd) return;
      soundManager.playButton();
      if (admobService.isNative()) {
        setWatchingAd(true);
        showBanner('Loading AdMob Rewarded Ad...');
        try {
          const { shown, rewarded, error } = await admobService.showRewarded();
          if (shown) {
            if (rewarded) {
              grantAdReward(rewardType);
            } else {
              showBanner('Watch the full ad to earn your reward!');
            }
          } else {
            showBanner(error ?? 'Ad not ready yet. Check internet & try again.');
          }
        } finally {
          setWatchingAd(false);
        }
        return;
      }
      setDummyAd({ rewardType, secondsLeft: 3 });
    },
    [grantAdReward, showBanner, watchingAd]
  );

  // Dummy Ad 3-second countdown (web preview / offline fallback)
  useEffect(() => {
    if (!dummyAd) return;
    if (dummyAd.secondsLeft <= 0) {
      const reward = dummyAd.rewardType;
      setDummyAd(null);
      grantAdReward(reward);
      return;
    }

    const adTimer = window.setTimeout(() => {
      setDummyAd((curr) => (curr ? { ...curr, secondsLeft: curr.secondsLeft - 1 } : null));
    }, 1000);
    return () => window.clearTimeout(adTimer);
  }, [dummyAd, grantAdReward]);

  const handleArrowTap = useCallback(
    (arrowId: string) => {
      if (!boardPlayable || paused || dummyAd || completionResult || hearts <= 0 || timeLeft <= 0) return;
      if (completionTriggeredRef.current) return;
      soundManager.unlockAudio();

      const targetArrow = session.getRemainingArrows().find((a) => a.id === arrowId);
      if (!targetArrow) return;

      const result = session.attemptMove(arrowId);
      setMoves(session.getMoves());
      setCanUndo(session.canUndo());

      if (result.success) {
        if (save.activeSkinId === 'snake_viper') {
          soundManager.playSnakeHiss();
        } else if (save.activeSkinId === 'spider_widow') {
          soundManager.playSpiderScurry();
        } else if (save.activeSkinId === 'scorpion_sting') {
          soundManager.playScorpionSnap();
        } else {
          soundManager.playArrowSlide();
        }
        haptics.tap();
        const nextArrows = session.getRemainingArrows();
        setRemainingArrows(nextArrows);

        if (!result.completed && !halfwayShownRef.current) {
          const pct = Math.round(
            ((level.arrows.length - nextArrows.length) / Math.max(1, level.arrows.length)) * 100
          );
          if (pct >= 50) {
            halfwayShownRef.current = true;
            showBanner('🎉 50% Completed! Awesome!', 2200);
          }
        }

        if (result.completed) {
          completionTriggeredRef.current = true;
        }

        sceneRef.current?.animateArrowExit(arrowId, targetArrow, () => {
          if (result.completed) {
            soundManager.playLevelComplete();
            haptics.success();
            const stars = session.calculateStars();
            const timeUsed = Math.max(1, timeLimitSec - timeLeft);
            const { coinsEarned, unlockedAchievementTitle } = onLevelCompleted({
              stars,
              timeSec: timeUsed,
              timeLeftSec: timeLeft,
              timeLimitSec,
              moves: session.getMoves(),
              mistakes: session.getMistakes(),
              hintsUsed: session.getHintsUsed(),
              undoCount: undoCountRef.current,
              arrowsCleared: level.arrows.length,
            });
            setCompletionResult({ stars, coinsEarned, unlockedAchievementTitle });
          }
        });
      } else {
        soundManager.playBlocked();
        haptics.blocked();
        setHearts((h) => {
          const nextH = Math.max(0, h - 1);
          if (nextH <= 0 && !failureReportedRef.current) {
            failureReportedRef.current = true;
            onLevelFailed?.();
          }
          return nextH;
        });
        sceneRef.current?.animateArrowBlocked(arrowId, targetArrow, result.validation);
        showBanner(
          result.validation.blockedByObstacle
            ? 'Blocked by stone! -1 Heart'
            : 'Path blocked! -1 Heart'
        );
      }
    },
    [
      boardPlayable,
      paused,
      dummyAd,
      completionResult,
      hearts,
      timeLeft,
      timeLimitSec,
      session,
      save.activeSkinId,
      level.arrows.length,
      onLevelCompleted,
      showBanner,
    ]
  );

  const handleUndo = () => {
    if (!boardPlayable || paused || dummyAd || completionResult || hearts <= 0 || timeLeft <= 0) return;
    const snap = session.undo();
    if (!snap) return;
    undoCountRef.current += 1;
    soundManager.playButton();
    haptics.tap();
    const nextArrows = session.getRemainingArrows();
    setRemainingArrows(nextArrows);
    setMoves(session.getMoves());
    setCanUndo(session.canUndo());
    sceneRef.current?.syncRemainingArrows(nextArrows);
  };

  const handleRestart = () => {
    if (isRapidFire && (hearts <= 0 || timeLeft <= 0 || completionResult)) {
      if (onConsumeRapidFirePlay && !onConsumeRapidFirePlay()) {
        onExitToMenu();
        return;
      }
    }
    completionTriggeredRef.current = false;
    nextTriggeredRef.current = false;
    halfwayShownRef.current = false;
    failureReportedRef.current = false;
    undoCountRef.current = 0;
    session.restart();
    soundManager.playButton();
    const nextArrows = session.getRemainingArrows();
    setRemainingArrows(nextArrows);
    setMoves(0);
    setHearts(3);
    setCanUndo(false);
    setTimeLeft(timeLimitSec);
    setFreeHintsLeft(3);
    setFreeExtraTimeUsed(0);
    setWatchingAd(false);
    setDummyAd(null);
    setPaused(false);
    setCompletionResult(null);
    sceneRef.current?.syncRemainingArrows(nextArrows);
  };

  const handleHint = () => {
    if (!boardPlayable || paused || watchingAd || dummyAd || completionResult || hearts <= 0 || timeLeft <= 0) return;
    if (freeHintsLeft > 0) {
      const hintId = session.getHint(true);
      if (!hintId) return;
      soundManager.playHint();
      haptics.tap();
      setFreeHintsLeft((c) => Math.max(0, c - 1));
      const arrow = session.getRemainingArrows().find((a) => a.id === hintId);
      if (arrow) {
        sceneRef.current?.showHint(arrow);
        showBanner('Highlighted a clear arrow!');
      }
    } else {
      // > 3 hints requires watching a rewarded ad
      launchRewardedAd('hint');
    }
  };

  const progressPct = Math.round(
    ((level.arrows.length - remainingArrows.length) / Math.max(1, level.arrows.length)) * 100
  );

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const timeUsedFormatted = formatTime(Math.max(1, timeLimitSec - timeLeft));
  const timerUrgent = timeLeft <= 6 && timeLeft > 0;
  const timerWarn = timeLeft > 6 && timeLeft <= 12;

  return (
    <div className="screen-enter" style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Screen-edge yellow/red urgency glow as countdown runs low */}
      {boardPlayable && !completionResult && hearts > 0 && (timerWarn || timerUrgent) && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 30,
            boxShadow: timerUrgent
              ? 'inset 0 0 90px rgba(239, 68, 68, 0.58), inset 0 0 28px rgba(251, 113, 133, 0.45)'
              : 'inset 0 0 75px rgba(251, 191, 36, 0.36)',
            background: timerUrgent
              ? 'radial-gradient(circle at 50% 50%, transparent 52%, rgba(239, 68, 68, 0.22) 100%)'
              : 'radial-gradient(circle at 50% 50%, transparent 58%, rgba(251, 191, 36, 0.14) 100%)',
            transition: 'all 0.35s ease',
          }}
        />
      )}

      {/* Top HUD */}
      <div className="top-bar" style={{ paddingBottom: 8 }}>
        <button
          className="icon-circle-btn"
          onClick={() => setPaused(true)}
          aria-label="Pause"
        >
          <PauseIcon size={18} />
        </button>

        <div style={{ textAlign: 'center', minWidth: 0 }}>
          <div className="font-display" style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-0.02em' }}>
            {isDailyChallenge ? 'Daily Challenge' : isRapidFire ? 'Rapid Fire' : `Level ${level.id}`}
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, color: isRapidFire ? '#FB7185' : '#A1A1AA' }}>
            {isDailyChallenge
              ? 'Special Puzzle'
              : isRapidFire
              ? `30s Complex • ${level.cols}×${level.rows}`
              : `${level.difficulty} • ${level.cols}×${level.rows}`}
          </div>
        </div>

        <div
          className="font-mono-num"
          aria-label="Countdown timer"
          style={{
            padding: '6px 12px',
            borderRadius: 999,
            border: `1px solid ${
              timerUrgent
                ? 'rgba(251, 113, 133, 0.7)'
                : timerWarn
                ? 'rgba(251, 191, 36, 0.5)'
                : 'rgba(255, 255, 255, 0.14)'
            }`,
            background: timerUrgent ? 'rgba(251, 113, 133, 0.14)' : '#0D0D11',
            fontSize: 13,
            fontWeight: 700,
            color: timerUrgent ? '#FB7185' : timerWarn ? '#FBBF24' : '#FFFFFF',
            transition: 'color 0.2s ease, border-color 0.2s ease',
          }}
        >
          {formatTime(timeLeft)}
        </div>
      </div>

      {/* Metrics Strip */}
      <div style={{ padding: '8px 18px 6px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
            color: '#71717A',
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          <span>
            Moves <strong className="font-mono-num" style={{ color: '#FFFFFF', marginLeft: 3 }}>{moves}</strong>
          </span>
          <span
            aria-label={`Hearts: ${hearts} of 3`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            {[1, 2, 3].map((idx) => (
              <HeartIcon key={idx} size={15} active={idx <= hearts} />
            ))}
          </span>
          <span className="font-mono-num">
            <strong style={{ color: '#FFFFFF' }}>{remainingArrows.length}</strong> / {level.arrows.length}
          </span>
          <span className="font-mono-num" style={{ color: '#A1A1AA', fontWeight: 700 }}>{progressPct}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Toast Banner */}
      <div style={{ height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {statusBanner && (
          <div
            style={{
              padding: '3px 12px',
              borderRadius: 99,
              background: '#141418',
              border: '1px solid rgba(251, 191, 36, 0.45)',
              color: '#FDE68A',
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            {statusBanner}
          </div>
        )}
      </div>

      {/* Phaser 3D Board */}
      <div style={{ flex: 1, minHeight: 240, position: 'relative' }}>
        <PhaserGameView
          level={level}
          remainingArrows={remainingArrows}
          themeId={save.activeThemeId}
          skinId={save.activeSkinId}
          highQuality={save.settings.highQualityEffects}
          onArrowTap={handleArrowTap}
          onBoardReady={() => setBoardPlayable(true)}
          sceneRef={sceneRef}
        />
      </div>

      {/* Bottom Gameplay Controls */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 10,
          padding: '10px 18px 18px',
          flexShrink: 0,
        }}
      >
        <button
          className="btn-3d btn-glass"
          disabled={!canUndo || !boardPlayable}
          onClick={handleUndo}
          style={{ padding: '12px 10px', fontSize: 13, minHeight: 48 }}
        >
          <UndoIcon size={17} />
          <span>Undo</span>
        </button>

        <button
          className="btn-3d btn-amber"
          disabled={!boardPlayable}
          onClick={handleHint}
          style={{ padding: '12px 10px', fontSize: 13, minHeight: 48 }}
        >
          <HintIcon size={17} />
          <span>{freeHintsLeft > 0 ? `Hint (${freeHintsLeft})` : 'Hint (Ad)'}</span>
        </button>

        <button
          className="btn-3d btn-glass"
          disabled={!boardPlayable}
          onClick={handleRestart}
          style={{ padding: '12px 10px', fontSize: 13, minHeight: 48 }}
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

      {/* Dummy Ad Modal (for Hint > 3 or Extra Time > 2) */}
      {dummyAd && (
        <div className="modal-backdrop">
          <div className="mono-panel modal-panel" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#FBBF24', letterSpacing: '0.18em' }}>
              SPONSORED REWARD (DEMO AD)
            </div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>
              {dummyAd.rewardType === 'hint'
                ? 'Unlocking +1 Free Hint'
                : dummyAd.rewardType === 'time'
                ? 'Unlocking +20s Extra Time'
                : 'Unlocking +1 Heart'}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#A1A1AA' }}>
              Reward will be granted automatically in{' '}
              <strong className="font-mono-num" style={{ color: '#FFFFFF' }}>{dummyAd.secondsLeft}s</strong>...
            </p>
            <div className="progress-track swoosh-loader-bar" style={{ width: '100%', height: 6 }}>
              <div
                className="progress-fill"
                style={{
                  width: `${((3 - dummyAd.secondsLeft) / 3) * 100}%`,
                  background: '#FBBF24',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Time's Up / Level Failed Modal */}
      {timeLeft <= 0 && !dummyAd && !completionResult && hearts > 0 && (
        <div className="modal-backdrop">
          <div className="mono-panel modal-panel" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: '#FB7185',
                letterSpacing: '0.18em',
              }}
            >
              TIME&apos;S UP
            </div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 25, fontWeight: 900 }}>
              Need More Time?
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#A1A1AA', lineHeight: 1.5 }}>
              Countdown ended with{' '}
              <strong className="font-mono-num" style={{ color: '#FFFFFF' }}>{remainingArrows.length}</strong>{' '}
              arrows remaining.
            </p>

            {!isRapidFire && freeExtraTimeUsed < 2 ? (
              <button
                className="btn-3d btn-emerald"
                onClick={() => {
                  soundManager.playButton();
                  haptics.tap();
                  setFreeExtraTimeUsed((c) => c + 1);
                  setTimeLeft(15);
                  showBanner(`+15s Added (${2 - freeExtraTimeUsed - 1} free left)`);
                }}
                style={{ padding: '14px 16px', fontSize: 15, minHeight: 50 }}
              >
                +15s Extra Time ({2 - freeExtraTimeUsed} Free Left)
              </button>
            ) : (
              <button
                className="btn-3d btn-amber"
                onClick={() => launchRewardedAd('time')}
                style={{ padding: '14px 16px', fontSize: 15, minHeight: 50 }}
              >
                Watch Ad for +20s Time
              </button>
            )}

            <button
              className="btn-3d btn-primary"
              onClick={handleRestart}
              style={{ padding: '13px 16px', fontSize: 15, minHeight: 48 }}
            >
              Retry Level
            </button>
            <button
              className="btn-3d btn-glass"
              onClick={onExitToMenu}
              style={{ padding: '12px 16px', fontSize: 14, minHeight: 46 }}
            >
              Main Menu
            </button>
          </div>
        </div>
      )}

      {/* Out of Hearts Modal */}
      {hearts <= 0 && !dummyAd && !completionResult && (
        <div className="modal-backdrop">
          <div className="mono-panel modal-panel" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <BrokenHeartIcon size={48} />
            </div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 23, fontWeight: 800 }}>Out of Hearts!</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#A1A1AA', lineHeight: 1.5 }}>
              All 3 hearts used! Watch a short ad to restore +1 Heart and continue, or restart for free.
            </p>
            <button
              className="btn-3d btn-amber"
              onClick={() => launchRewardedAd('heart')}
              style={{ padding: '13px 16px', fontSize: 15, minHeight: 48 }}
            >
              Watch Ad for +1 Heart
            </button>
            <button
              className="btn-3d btn-primary"
              onClick={handleRestart}
              style={{ padding: '13px 16px', fontSize: 15, minHeight: 48 }}
            >
              Restart Level
            </button>
            <button
              className="btn-3d btn-glass"
              onClick={onExitToMenu}
              style={{ padding: '12px 16px', fontSize: 14, minHeight: 46 }}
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
          isRapidFire={isRapidFire}
          stars={completionResult.stars}
          coinsEarned={completionResult.coinsEarned}
          unlockedAchievementTitle={completionResult.unlockedAchievementTitle}
          moves={moves}
          timeFormatted={timeUsedFormatted}
          hasNextLevel={
            !isDailyChallenge &&
            (!isRapidFire || MAX_DAILY_RAPID_FIRE - getRapidFirePlaysToday(save) > 0)
          }
          onNextLevel={() => {
            if (nextTriggeredRef.current) return;
            nextTriggeredRef.current = true;
            onNextLevel();
          }}
          onReplay={handleRestart}
          onMenu={onExitToMenu}
        />
      )}
    </div>
  );
};
