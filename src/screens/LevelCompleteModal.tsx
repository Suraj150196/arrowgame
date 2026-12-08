import React, { useEffect, useRef } from 'react';
import { Button } from '../components/Button';
import { CoinIcon, PlayIcon, StarIcon } from '../components/Icons';

interface LevelCompleteModalProps {
  levelId: number;
  isDailyChallenge: boolean;
  isRapidFire?: boolean;
  stars: 1 | 2 | 3;
  coinsEarned: number;
  unlockedAchievementTitle?: string | null;
  moves: number;
  timeFormatted: string;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onMenu: () => void;
}

const CELEBRATION_MESSAGES = [
  '🎉 Awesome!',
  '🏆 Excellent!',
  '🔥 Amazing!',
  '⭐ Great Job!',
  '🚀 Fantastic!',
  '💯 Perfect!',
];

const NEON_COLORS = ['#38BDF8', '#34D399', '#FBBF24', '#FB7185', '#A78BFA', '#FFFFFF'];

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  levelId,
  isDailyChallenge,
  isRapidFire = false,
  stars,
  coinsEarned,
  unlockedAchievementTitle,
  moves,
  timeFormatted,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onMenu,
}) => {
  const confettiRef = useRef<HTMLCanvasElement | null>(null);
  const headline = CELEBRATION_MESSAGES[(levelId - 1) % CELEBRATION_MESSAGES.length];

  useEffect(() => {
    const canvas = confettiRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);

    // Dual Party Popper cannons from bottom-left and bottom-right + center burst
    const particles = Array.from({ length: 96 }, (_, idx) => {
      const origin = idx % 3;
      const startX = origin === 0 ? w * 0.12 : origin === 1 ? w * 0.88 : w * 0.5;
      const startY = origin === 2 ? h * 0.35 : h * 0.78;
      const vx =
        origin === 0
          ? Math.random() * 9 + 3
          : origin === 1
          ? -(Math.random() * 9 + 3)
          : (Math.random() - 0.5) * 14;
      const vy = origin === 2 ? -Math.random() * 10 - 3 : -(Math.random() * 14 + 8);
      return {
        x: startX,
        y: startY,
        vx,
        vy,
        size: Math.random() * 6 + 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        color: NEON_COLORS[Math.floor(Math.random() * NEON_COLORS.length)],
        alpha: 1,
      };
    });

    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.vx *= 0.99;
        p.rot += p.vRot;
        p.alpha -= 0.011;
        if (p.alpha <= 0) continue;
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      if (alive) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="modal-backdrop">
      <canvas
        ref={confettiRef}
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 10,
        }}
      />

      <div
        className="mono-panel modal-panel"
        style={{
          position: 'relative',
          zIndex: 1,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ fontSize: 42, lineHeight: 1 }} aria-hidden="true">🎉</div>

        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            color: '#34D399',
            letterSpacing: '0.18em',
          }}
        >
          {isDailyChallenge
            ? 'DAILY CHALLENGE CLEARED'
            : isRapidFire
            ? 'RAPID FIRE CLEARED'
            : `LEVEL ${levelId} COMPLETE`}
        </div>

        <h2 className="font-display" style={{ margin: 0, fontSize: 28, fontWeight: 900, letterSpacing: '-0.02em' }}>
          {headline}
        </h2>

        {unlockedAchievementTitle && (
          <div
            style={{
              padding: '7px 12px',
              borderRadius: 12,
              background: 'rgba(251, 191, 36, 0.14)',
              border: '1px solid rgba(251, 191, 36, 0.36)',
              color: '#FDE68A',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            Achievement Unlocked: {unlockedAchievementTitle}
          </div>
        )}

        {/* Animated Stars */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, padding: '4px 0' }}>
          {[1, 2, 3].map((s, idx) => (
            <div
              key={s}
              className="star-pop"
              style={{ animationDelay: `${idx * 0.14}s` }}
            >
              <StarIcon size={44} filled={stars >= s} />
            </div>
          ))}
        </div>

        {/* Summary Metrics */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 8,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            padding: '14px 4px',
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: '#71717A', fontWeight: 600, marginBottom: 4 }}>TIME</div>
            <div className="font-mono-num" style={{ fontSize: 16, fontWeight: 700 }}>{timeFormatted}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#71717A', fontWeight: 600, marginBottom: 4 }}>MOVES</div>
            <div className="font-mono-num" style={{ fontSize: 16, fontWeight: 700 }}>{moves}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#71717A', fontWeight: 600, marginBottom: 4 }}>REWARD</div>
            <div className="font-mono-num" style={{ fontSize: 16, fontWeight: 700, color: '#FBBF24', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <CoinIcon size={14} /> +{coinsEarned}
            </div>
          </div>
        </div>

        {hasNextLevel && (
          <Button fullWidth size="lg" variant="primary" onClick={onNextLevel}>
            <PlayIcon size={18} />
            <span>Next Level</span>
          </Button>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Button variant="glass" onClick={onReplay}>
            Replay
          </Button>
          <Button variant="glass" onClick={onMenu}>
            Menu
          </Button>
        </div>
      </div>
    </div>
  );
};
