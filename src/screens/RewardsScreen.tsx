import React, { useEffect, useState } from 'react';
import { soundManager } from '../audio/soundManager';
import { Button } from '../components/Button';
import { BackIcon, CheckBadgeIcon, CoinIcon } from '../components/Icons';
import { admobService } from '../services/admobService';
import {
  getCoinAdsWatchedToday,
  getDailyRewardState,
  getTodayDateStr,
  MAX_DAILY_COIN_ADS,
  PlayerSaveData,
} from '../storage/db';

interface RewardsScreenProps {
  save: PlayerSaveData;
  onClaimDailyLogin: (coins: number) => void;
  onEarnAdCoins?: (coins: number) => void;
  onBack: () => void;
}

const DAILY_REWARDS = [25, 40, 60, 80, 100, 130, 200];

export const RewardsScreen: React.FC<RewardsScreenProps> = ({
  save,
  onClaimDailyLogin,
  onEarnAdCoins,
  onBack,
}) => {
  const today = getTodayDateStr();
  const { canClaim, effectiveStreak, claimedCountInCycle, todayIndex } =
    getDailyRewardState(save.lastDailyLoginDate, save.dailyLoginStreak, today);
  const todayReward = todayIndex >= 0 ? DAILY_REWARDS[todayIndex] : 0;
  const [adCountdown, setAdCountdown] = useState<number | null>(null);
  const [adNotice, setAdNotice] = useState<string | null>(null);
  const coinAdsLeft = Math.max(0, MAX_DAILY_COIN_ADS - getCoinAdsWatchedToday(save));

  useEffect(() => {
    if (adCountdown === null) return;
    if (adCountdown <= 0) {
      setAdCountdown(null);
      soundManager.playCoin();
      onEarnAdCoins?.(10);
      setAdNotice('+10 Coins earned from Rewarded Ad!');
      window.setTimeout(() => setAdNotice(null), 2000);
      return;
    }
    const t = window.setTimeout(() => setAdCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(t);
  }, [adCountdown, onEarnAdCoins]);

  const handleWatchCoinAd = async () => {
    if (coinAdsLeft <= 0 || adCountdown !== null) return;
    soundManager.playButton();
    if (admobService.isNative()) {
      setAdNotice('Loading AdMob Rewarded Ad...');
      const { shown, rewarded, error } = await admobService.showRewarded();
      if (shown) {
        if (rewarded) {
          soundManager.playCoin();
          onEarnAdCoins?.(10);
          setAdNotice('+10 Coins earned from Rewarded Ad!');
        } else {
          setAdNotice('Watch the full ad to earn +10 Coins!');
        }
      } else {
        setAdNotice(error ?? 'Ad not ready yet. Check internet & try again.');
      }
      window.setTimeout(() => setAdNotice(null), 2500);
      return;
    }
    setAdCountdown(3);
  };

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
            {effectiveStreak}D
          </span>
        </div>

        <div>
          {DAILY_REWARDS.map((amount, idx) => {
            const claimed = idx < claimedCountInCycle;
            const isToday = canClaim && idx === todayIndex;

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

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 16,
            background: 'rgba(251, 191, 36, 0.1)',
            border: '1px solid rgba(251, 191, 36, 0.3)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#FDE68A' }}>Earn +10 Extra Coins</div>
            <div style={{ fontSize: 11, color: '#A1A1AA', marginTop: 2 }}>
              {adNotice ??
                (coinAdsLeft > 0
                  ? `Watch rewarded ad for +10 coins (${coinAdsLeft}/${MAX_DAILY_COIN_ADS} left today)`
                  : `Daily limit reached (${MAX_DAILY_COIN_ADS}/${MAX_DAILY_COIN_ADS} watched today)`)}
            </div>
          </div>
          <Button
            size="sm"
            variant={coinAdsLeft > 0 ? 'amber' : 'glass'}
            disabled={coinAdsLeft <= 0 || adCountdown !== null}
            onClick={handleWatchCoinAd}
          >
            {coinAdsLeft > 0 ? (
              <>
                <span>+10</span>
                <CoinIcon size={12} />
                <span>Ad</span>
              </>
            ) : (
              <span>Limit {MAX_DAILY_COIN_ADS}/{MAX_DAILY_COIN_ADS}</span>
            )}
          </Button>
        </div>
      </div>

      {adCountdown !== null && (
        <div className="modal-backdrop">
          <div className="mono-panel modal-panel" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#FBBF24', letterSpacing: '0.18em' }}>
              REWARDED AD TEST
            </div>
            <h3 className="font-display" style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>
              Sponsor Break
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: '#A1A1AA' }}>
              Earning <strong style={{ color: '#FBBF24' }}>+10 Coins</strong>...
            </p>
            <div className="font-mono-num" style={{ fontSize: 38, fontWeight: 900, color: '#FFFFFF' }}>
              {adCountdown}s
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
