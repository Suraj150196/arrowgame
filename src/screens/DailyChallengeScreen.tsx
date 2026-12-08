import React from 'react';
import { Button } from '../components/Button';
import { BackIcon, CalendarDailyIcon, CoinIcon, PlayIcon, TrophyIcon } from '../components/Icons';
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
  return (hash % 400) + 101;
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
        <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Daily Challenge</h2>
        <div style={{ width: 42 }} />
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
            {completedToday ? <TrophyIcon size={40} color="#FBBF24" /> : <CalendarDailyIcon size={40} color="#A78BFA" />}
          </div>
          <div className="font-mono-num" style={{ fontSize: 12, fontWeight: 700, color: '#A78BFA', letterSpacing: '0.16em' }}>
            {today}
          </div>
          <h3 className="font-display" style={{ margin: '8px 0 10px', fontSize: 25, fontWeight: 900 }}>
            {completedToday ? 'Challenge Completed!' : "Today's Featured Puzzle"}
          </h3>
          <p style={{ margin: '0 0 20px', fontSize: 14, color: '#A1A1AA', lineHeight: 1.6 }}>
            {completedToday
              ? 'You conquered today’s puzzle and claimed the +10 Coin reward. Replaying does not grant extra coins — come back tomorrow for a fresh challenge!'
              : `Solve Matrix #${dailyLevelId} today to earn a +10 Coin bonus and boost your Daily Challenger streak.`}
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
            <span>{completedToday ? 'Reward Claimed (+10 Coins)' : 'Bonus: +10 Coins'}</span>
          </div>

          <Button
            fullWidth
            size="lg"
            variant={completedToday ? 'glass' : 'primary'}
            onClick={() => onStartDaily(dailyLevelId)}
          >
            <PlayIcon size={18} />
            <span>{completedToday ? 'Replay Daily Puzzle' : 'Play Daily Puzzle'}</span>
          </Button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 2px' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Daily Challenge Stats</div>
            <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>Total Daily Puzzles Solved</div>
          </div>
          <div className="font-mono-num" style={{ fontSize: 24, fontWeight: 700, color: '#FFFFFF' }}>
            {save.stats.dailyChallengesCompleted}
          </div>
        </div>
      </div>
    </div>
  );
};
