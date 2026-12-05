import React from 'react';
import { Button } from '../components/Button';
import { CoinIcon, PlayIcon, StarIcon } from '../components/Icons';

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
        className="mono-panel modal-panel"
        style={{
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            color: '#34D399',
            letterSpacing: '0.18em',
          }}
        >
          {isDailyChallenge ? 'DAILY CHALLENGE CLEARED' : `LEVEL ${levelId} COMPLETE`}
        </div>

        <h2 className="font-display" style={{ margin: 0, fontSize: 27, fontWeight: 900, letterSpacing: '-0.02em' }}>
          {stars === 3 ? 'Flawless Escape!' : stars === 2 ? 'Great Job!' : 'Level Cleared!'}
        </h2>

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

        {/* Summary Metrics (Borderless Monochrome) */}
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
