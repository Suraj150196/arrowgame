import React from 'react';
import { soundManager } from '../audio/soundManager';
import { Button } from '../components/Button';
import { BackIcon, CheckBadgeIcon, CoinIcon } from '../components/Icons';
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
        <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Daily Rewards</h2>
        <div className="coin-pill">
          <CoinIcon size={14} />
          <span>{save.coins}</span>
        </div>
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ padding: '12px 2px 6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div className="font-display" style={{ fontSize: 18, fontWeight: 800 }}>7-Day Login Streak</div>
            <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>
              Log in daily to claim escalating coin bonuses
            </div>
          </div>
          <span className="font-mono-num" style={{ fontSize: 13, fontWeight: 700, color: '#38BDF8' }}>
            {save.dailyLoginStreak}D
          </span>
        </div>

        <div>
          {DAILY_REWARDS.map((amount, idx) => {
            const claimed = idx < currentDayIndex || (idx === currentDayIndex && !canClaim);
            const isToday = idx === currentDayIndex && canClaim;

            return (
              <div
                key={idx}
                className="hairline-row stagger-item"
                style={{
                  animationDelay: `${idx * 0.03}s`,
                  cursor: 'default',
                  padding: '14px 4px',
                  borderColor: isToday ? 'rgba(255, 255, 255, 0.25)' : undefined,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="font-mono-num" style={{ fontSize: 12, fontWeight: 700, color: isToday ? '#FFFFFF' : '#71717A', width: 48 }}>
                    DAY {idx + 1}
                  </span>
                  <span className="font-mono-num" style={{ fontSize: 16, fontWeight: 700, color: '#FBBF24', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <CoinIcon size={14} /> +{amount}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: claimed ? '#34D399' : isToday ? '#FFFFFF' : '#52525B',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  {claimed && <CheckBadgeIcon size={14} color="#34D399" />}
                  <span>{claimed ? 'Claimed' : isToday ? 'Ready' : 'Locked'}</span>
                </div>
              </div>
            );
          })}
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
