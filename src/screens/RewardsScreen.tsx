import React from 'react';
import { soundManager } from '../audio/soundManager';
import { Button } from '../components/Button';
import { BackIcon, CoinIcon } from '../components/Icons';
import { getTodayDateStr, PlayerSaveData } from '../storage/db';

interface RewardsScreenProps {
  save: PlayerSaveData;
  onClaimDailyLogin: (coins: number) => void;
  onBack: () => void;
}

const DAILY_REWARDS = [25, 40, 60, 80, 100, 130, 200];

export const RewardsScreen: React.FC<RewardsScreenProps> = ({
  save,
  onClaimDailyLogin,
  onBack,
}) => {
  const today = getTodayDateStr();
  const canClaim = save.lastDailyLoginDate !== today;
  const currentDayIndex = save.dailyLoginStreak % 7;
  const todayReward = DAILY_REWARDS[currentDayIndex];

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Daily Rewards</h2>
        <div className="coin-pill">
          <CoinIcon size={15} />
          <span>{save.coins}</span>
        </div>
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="glass-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>7-Day Login Bonus</div>
          <div style={{ fontSize: 13, color: '#94A3B8', marginBottom: 14 }}>
            Current Streak: <strong style={{ color: '#38BDF8' }}>{save.dailyLoginStreak} days</strong>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {DAILY_REWARDS.map((amount, idx) => {
              const claimed = idx < currentDayIndex || (idx === currentDayIndex && !canClaim);
              const isToday = idx === currentDayIndex && canClaim;

              return (
                <div
                  key={idx}
                  style={{
                    padding: '12px 6px',
                    borderRadius: 14,
                    textAlign: 'center',
                    background: isToday
                      ? 'rgba(56, 189, 248, 0.22)'
                      : claimed
                      ? 'rgba(52, 211, 153, 0.14)'
                      : 'rgba(15, 23, 42, 0.55)',
                    border: isToday
                      ? '1.5px solid #38BDF8'
                      : '1px solid rgba(148, 163, 184, 0.18)',
                    gridColumn: idx === 6 ? 'span 2' : undefined,
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>Day {idx + 1}</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#FDE68A', margin: '4px 0' }}>
                    +{amount}
                  </div>
                  <div style={{ fontSize: 11, color: claimed ? '#34D399' : isToday ? '#38BDF8' : '#64748B' }}>
                    {claimed ? 'Claimed' : isToday ? 'Ready!' : 'Locked'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <Button
          fullWidth
          size="lg"
          variant={canClaim ? 'amber' : 'glass'}
          disabled={!canClaim}
          onClick={() => {
            soundManager.playCoin();
            onClaimDailyLogin(todayReward);
          }}
        >
          {canClaim ? `Claim +${todayReward} Coins` : 'Already Claimed Today'}
        </Button>
      </div>
    </div>
  );
};
