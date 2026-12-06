import React from 'react';
import { soundManager } from '../audio/soundManager';
import { Button } from '../components/Button';
import { AchievementGlyph, BackIcon, CheckBadgeIcon, CoinIcon } from '../components/Icons';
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
        <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Achievements</h2>
        <div className="coin-pill">
          <CoinIcon size={14} />
          <span>{save.coins}</span>
        </div>
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column' }}>
        {(save.dynamicAchievements ?? []).length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.16em', color: '#FBBF24', padding: '8px 4px' }}>
              SPEED ACHIEVEMENTS
            </div>
            {(save.dynamicAchievements ?? []).map((dyn) => (
              <div
                key={dyn.id}
                className="hairline-row"
                style={{ cursor: 'default', padding: '14px 4px' }}
              >
                <div>
                  <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#FFFFFF' }}>
                    {dyn.title}
                  </div>
                  <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>{dyn.description}</div>
                </div>
                <CheckBadgeIcon size={16} color="#34D399" />
              </div>
            ))}
          </div>
        )}

        {ACHIEVEMENTS.map((ach, idx) => {
          const prog = getAchievementProgress(save, ach.id);
          const completed = prog >= ach.target;
          const claimed = save.claimedAchievements.includes(ach.id);
          const pct = Math.min(100, Math.round((prog / ach.target) * 100));

          return (
            <div
              key={ach.id}
              className="hairline-row stagger-item"
              style={{
                animationDelay: `${idx * 0.03}s`,
                flexDirection: 'column',
                alignItems: 'stretch',
                gap: 10,
                padding: '16px 4px',
                cursor: 'default',
              }}
            >
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <AchievementGlyph id={ach.id} size={23} />
                <div style={{ flex: 1 }}>
                  <div className="font-display" style={{ fontSize: 15, fontWeight: 800 }}>{ach.title}</div>
                  <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>{ach.description}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="font-mono-num" style={{ fontSize: 11, color: '#71717A', marginTop: 4 }}>
                    {prog} / {ach.target}
                  </div>
                </div>

                {claimed ? (
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#34D399', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <CheckBadgeIcon size={14} color="#34D399" />
                    <span>Claimed</span>
                  </span>
                ) : completed ? (
                  <Button
                    size="sm"
                    variant="amber"
                    onClick={() => {
                      soundManager.playCoin();
                      onClaimAchievement(ach.id, ach.rewardCoins);
                    }}
                  >
                    <span>+{ach.rewardCoins}</span>
                    <CoinIcon size={13} />
                  </Button>
                ) : (
                  <span className="font-mono-num" style={{ fontSize: 12, color: '#FBBF24', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <span>+{ach.rewardCoins}</span>
                    <CoinIcon size={13} />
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
