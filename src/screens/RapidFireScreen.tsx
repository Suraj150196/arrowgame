import React from 'react';
import { Button } from '../components/Button';
import { BackIcon, CoinIcon, FlameGlyphIcon, PlayIcon } from '../components/Icons';
import { getRapidFirePlaysToday, MAX_DAILY_RAPID_FIRE, PlayerSaveData } from '../storage/db';

interface RapidFireScreenProps {
  save: PlayerSaveData;
  onStartRapidFire: () => void;
  onBack: () => void;
}

export const RapidFireScreen: React.FC<RapidFireScreenProps> = ({
  save,
  onStartRapidFire,
  onBack,
}) => {
  const playsUsed = getRapidFirePlaysToday(save);
  const playsLeft = Math.max(0, MAX_DAILY_RAPID_FIRE - playsUsed);

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Rapid Fire</h2>
        <div className="coin-pill">
          <CoinIcon size={14} />
          <span>{save.coins}</span>
        </div>
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div
          style={{
            padding: '28px 4px 24px',
            textAlign: 'center',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <FlameGlyphIcon size={44} color="#FB7185" />
          </div>
          <div className="font-mono-num" style={{ fontSize: 12, fontWeight: 700, color: '#FB7185', letterSpacing: '0.16em' }}>
            30 SECONDS • {playsLeft} / {MAX_DAILY_RAPID_FIRE} DAILY LEFT
          </div>
          <h3 className="font-display" style={{ margin: '8px 0 10px', fontSize: 25, fontWeight: 900 }}>
            Rapid Fire Challenge
          </h3>
          <p style={{ margin: '0 0 20px', fontSize: 14, color: '#A1A1AA', lineHeight: 1.6 }}>
            Solve a large, densely nested puzzle within{' '}
            <strong style={{ color: '#FFFFFF' }}>30 seconds</strong> to win{' '}
            <strong style={{ color: '#FBBF24' }}>+10 Coins</strong>! ({MAX_DAILY_RAPID_FIRE} plays per day)
          </p>

          <div
            className="font-mono-num"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 99,
              background: '#111115',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: '#FBBF24',
              fontWeight: 700,
              fontSize: 13,
              marginBottom: 22,
            }}
          >
            <CoinIcon size={15} />
            <span>Win Reward: +10 Coins</span>
          </div>

          <Button fullWidth size="lg" variant={playsLeft > 0 ? 'primary' : 'glass'} disabled={playsLeft <= 0} onClick={onStartRapidFire}>
            <PlayIcon size={18} />
            <span>{playsLeft > 0 ? `Start Rapid Fire (30s)` : `Daily Limit Reached (${MAX_DAILY_RAPID_FIRE}/${MAX_DAILY_RAPID_FIRE})`}</span>
          </Button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 2px' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Rapid Fire Wins</div>
            <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>Complex boards cleared in 30s</div>
          </div>
          <div className="font-mono-num" style={{ fontSize: 24, fontWeight: 700, color: '#FB7185' }}>
            {save.stats.rapidFireCompleted ?? 0}
          </div>
        </div>
      </div>
    </div>
  );
};
