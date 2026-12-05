import React from 'react';
import { Button } from '../components/Button';
import { CoinIcon, StarIcon } from '../components/Icons';

interface LevelCompleteModalProps {
  levelId: number;
  isDailyChallenge: boolean;
  stars: 1 | 2 | 3;
  coinsEarned: number;
  moves: number;
  timeFormatted: string;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onMenu: () => void;
}

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  levelId,
  isDailyChallenge,
  stars,
  coinsEarned,
  moves,
  timeFormatted,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onMenu,
}) => {
  return (
    <div className="modal-backdrop">
      <div
        className="glass-card modal-panel"
        style={{
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          background: 'linear-gradient(160deg, rgba(16, 26, 58, 0.96), rgba(11, 16, 33, 0.98))',
          borderColor: 'rgba(56, 189, 248, 0.4)',
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 800, color: '#34D399', letterSpacing: '0.16em' }}>
          {isDailyChallenge ? 'DAILY CHALLENGE CLEARED!' : `LEVEL ${levelId} COMPLETE`}
        </div>

        <h2 style={{ margin: 0, fontSize: 26, fontWeight: 900 }}>
          {stars === 3 ? 'Flawless Escape!' : stars === 2 ? 'Great Job!' : 'Level Cleared!'}
        </h2>

        {/* Animated Stars */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, padding: '6px 0' }}>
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
            background: 'rgba(15, 23, 42, 0.6)',
            padding: 12,
            borderRadius: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: '#94A3B8' }}>Time</div>
            <div style={{ fontSize: 16, fontWeight: 800 }}>{timeFormatted}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#94A3B8' }}>Moves</div>
            <div style={{ fontSize: 16, fontWeight: 800 }}>{moves}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#94A3B8' }}>Reward</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#FDE68A', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <CoinIcon size={15} /> +{coinsEarned}
            </div>
          </div>
        </div>

        {hasNextLevel && (
          <Button fullWidth size="lg" variant="emerald" onClick={onNextLevel}>
            Next Level →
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
