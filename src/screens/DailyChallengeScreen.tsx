import React from 'react';
import { Button } from '../components/Button';
import { BackIcon, CoinIcon, PlayIcon } from '../components/Icons';
import { getTodayDateStr, PlayerSaveData } from '../storage/db';

interface DailyChallengeScreenProps {
  save: PlayerSaveData;
  onStartDaily: (levelId: number) => void;
  onBack: () => void;
}

export function getDailyLevelId(dateStr: string): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return (hash % 400) + 101; // Picks a rich Easy..Expert puzzle (101..500)
}

export const DailyChallengeScreen: React.FC<DailyChallengeScreenProps> = ({
  save,
  onStartDaily,
  onBack,
}) => {
  const today = getTodayDateStr();
  const dailyLevelId = getDailyLevelId(today);
  const completedToday = save.completedDailyDates.includes(today);

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Daily Challenge</h2>
        <div style={{ width: 42 }} />
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          className="glass-card"
          style={{
            padding: 24,
            textAlign: 'center',
            background: 'linear-gradient(145deg, rgba(124, 58, 237, 0.25), rgba(20, 29, 60, 0.9))',
            borderColor: 'rgba(167, 139, 250, 0.4)',
          }}
        >
          <div style={{ fontSize: 44, marginBottom: 10 }}>{completedToday ? '🏆' : '📅'}</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#A78BFA', letterSpacing: '0.14em' }}>
            {today}
          </div>
          <h3 style={{ margin: '8px 0 8px', fontSize: 22, fontWeight: 800 }}>
            {completedToday ? 'Challenge Completed!' : "Today's Featured Puzzle"}
          </h3>
          <p style={{ margin: '0 0 18px', fontSize: 14, color: '#CBD5E1', lineHeight: 1.5 }}>
            {completedToday
              ? 'You conquered today’s puzzle and claimed the bonus reward. Come back tomorrow for a fresh challenge!'
              : `Solve Matrix #${dailyLevelId} today to earn a +75 Coin bonus and boost your Daily Challenger streak.`}
          </p>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 99,
              background: 'rgba(251, 191, 36, 0.15)',
              color: '#FDE68A',
              fontWeight: 700,
              fontSize: 14,
              marginBottom: 20,
            }}
          >
            <CoinIcon size={16} />
            <span>Bonus: +75 Coins</span>
          </div>

          <Button
            fullWidth
            size="lg"
            variant={completedToday ? 'glass' : 'violet'}
            onClick={() => onStartDaily(dailyLevelId)}
          >
            <PlayIcon size={18} />
            <span>{completedToday ? 'Replay Daily Puzzle' : 'Play Daily Puzzle'}</span>
          </Button>
        </div>

        <div className="glass-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>Daily Challenge Stats</div>
          <div style={{ fontSize: 13, color: '#94A3B8' }}>
            Total Daily Puzzles Solved:{' '}
            <strong style={{ color: '#F8FAFC' }}>{save.stats.dailyChallengesCompleted}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};
