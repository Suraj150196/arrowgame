import React from 'react';
import { soundManager } from '../audio/soundManager';
import { Button } from '../components/Button';
import { BackIcon, CoinIcon } from '../components/Icons';
import { ACHIEVEMENTS } from '../data/achievements';
import {
  getChapterCompletedCount,
  getCompletedLevelCount,
  PlayerSaveData,
} from '../storage/db';

interface AchievementsScreenProps {
  save: PlayerSaveData;
  onClaimAchievement: (achievementId: string, coins: number) => void;
  onBack: () => void;
}

export function getAchievementProgress(save: PlayerSaveData, id: string): number {
  switch (id) {
    case 'first_escape':
      return Math.min(1, getCompletedLevelCount(save));
    case 'perfectionist_10':
      return Math.min(10, save.stats.perfectLevels);
    case 'chapter_1_clear':
      return getChapterCompletedCount(save, 1);
    case 'chapter_2_clear':
      return getChapterCompletedCount(save, 2);
    case 'chapter_3_clear':
      return getChapterCompletedCount(save, 3);
    case 'chapter_4_clear':
      return getChapterCompletedCount(save, 4);
    case 'grandmaster_500':
      return getCompletedLevelCount(save);
    case 'daily_warrior':
      return Math.min(3, save.stats.dailyChallengesCompleted);
    case 'collector':
      return save.unlockedThemes.length > 1 || save.unlockedSkins.length > 1 ? 1 : 0;
    default:
      return 0;
  }
}

export const AchievementsScreen: React.FC<AchievementsScreenProps> = ({
  save,
  onClaimAchievement,
  onBack,
}) => {
  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Achievements</h2>
        <div className="coin-pill">
          <CoinIcon size={15} />
          <span>{save.coins}</span>
        </div>
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {ACHIEVEMENTS.map((ach) => {
          const prog = getAchievementProgress(save, ach.id);
          const completed = prog >= ach.target;
          const claimed = save.claimedAchievements.includes(ach.id);
          const pct = Math.min(100, Math.round((prog / ach.target) * 100));

          return (
            <div key={ach.id} className="glass-card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 14,
                    background: 'rgba(56, 189, 248, 0.14)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 24,
                    flexShrink: 0,
                  }}
                >
                  {ach.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 800 }}>{ach.title}</div>
                  <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>{ach.description}</div>
                </div>
              </div>

              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>
                    {prog} / {ach.target}
                  </div>
                </div>

                {claimed ? (
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#34D399' }}>Claimed ✓</span>
                ) : completed ? (
                  <Button
                    size="sm"
                    variant="amber"
                    onClick={() => {
                      soundManager.playCoin();
                      onClaimAchievement(ach.id, ach.rewardCoins);
                    }}
                  >
                    +{ach.rewardCoins} 🪙
                  </Button>
                ) : (
                  <span style={{ fontSize: 12, color: '#FDE68A', fontWeight: 700 }}>
                    +{ach.rewardCoins} 🪙
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
