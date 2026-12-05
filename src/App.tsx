import React, { useCallback, useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { haptics } from './audio/haptics';
import { soundManager } from './audio/soundManager';
import { BOARD_THEMES } from './data/themes';
import levelsData from './data/levels.json';
import { LevelDef } from './engine/types';
import { AppScreen, MainMenuScreen } from './screens/MainMenuScreen';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ChapterSelectScreen } from './screens/ChapterSelectScreen';
import { LevelSelectScreen } from './screens/LevelSelectScreen';
import { GameplayScreen } from './screens/GameplayScreen';
import { DailyChallengeScreen } from './screens/DailyChallengeScreen';
import { RewardsScreen } from './screens/RewardsScreen';
import { AchievementsScreen } from './screens/AchievementsScreen';
import { StatsScreen } from './screens/StatsScreen';
import { ThemeShopScreen } from './screens/ThemeShopScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { HowToPlayScreen } from './screens/HowToPlayScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import {
  appendActivityLog,
  getTodayDateStr,
  loadSaveData,
  persistSaveData,
  PlayerSaveData,
  recordLevelCompletion,
  resetSaveData,
} from './storage/db';

const ALL_LEVELS = levelsData as LevelDef[];

export const App: React.FC = () => {
  const [save, setSave] = useState<PlayerSaveData | null>(null);
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [activeLevelId, setActiveLevelId] = useState(1);
  const [isDailyMode, setIsDailyMode] = useState(false);

  // Load IndexedDB save on mount
  useEffect(() => {
    loadSaveData().then((loaded) => {
      setSave(loaded);
      soundManager.configure(loaded.settings.soundEnabled, loaded.settings.musicEnabled);
      haptics.setEnabled(loaded.settings.hapticsEnabled);
    });

    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  }, []);

  // Sync audio/haptics & persist whenever save changes
  const updateSave = useCallback((updater: (prev: PlayerSaveData) => PlayerSaveData) => {
    setSave((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      soundManager.configure(next.settings.soundEnabled, next.settings.musicEnabled);
      haptics.setEnabled(next.settings.hapticsEnabled);
      persistSaveData(next);
      return next;
    });
  }, []);

  // Handle Android hardware back button & app pause
  useEffect(() => {
    const backSub = CapApp.addListener('backButton', () => {
      setScreen((curr) => {
        if (curr === 'gameplay') return isDailyMode ? 'daily' : 'levels';
        if (curr === 'levels') return 'chapters';
        if (
          curr === 'chapters' ||
          curr === 'daily' ||
          curr === 'rewards' ||
          curr === 'achievements' ||
          curr === 'stats' ||
          curr === 'shop' ||
          curr === 'settings' ||
          curr === 'howtoplay' ||
          curr === 'profile'
        ) {
          return 'menu';
        }
        return curr;
      });
    });

    const stateSub = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        soundManager.stopMusic();
      } else if (save?.settings.musicEnabled) {
        soundManager.startMusic();
      }
    });

    return () => {
      backSub.then((h) => h.remove()).catch(() => {});
      stateSub.then((h) => h.remove()).catch(() => {});
    };
  }, [isDailyMode, save?.settings.musicEnabled]);

  const activeTheme =
    BOARD_THEMES.find((t) => t.id === save?.activeThemeId) ?? BOARD_THEMES[0];

  const activeLevel =
    ALL_LEVELS.find((l) => l.id === activeLevelId) ?? ALL_LEVELS[0];

  const handleSplashReady = useCallback(() => {
    if (!save) return;
    setScreen(save.onboardingCompleted ? 'menu' : 'onboarding');
  }, [save]);

  const handleStartLevel = (levelId: number, daily = false) => {
    setActiveLevelId(levelId);
    setIsDailyMode(daily);
    setScreen('gameplay');
  };

  return (
    <div
      className="app-shell"
      style={{
        background: `linear-gradient(180deg, ${activeTheme.bgTop} 0%, ${activeTheme.bgBottom} 100%)`,
      }}
    >
      <div className="ambient-bg">
        <div className="ambient-grid" />
        <div className="ambient-orb orb-1" />
        <div className="ambient-orb orb-2" />
      </div>

      <div className="mobile-viewport">
        {(!save || screen === 'splash') && (
          <SplashScreen onReady={handleSplashReady} />
        )}

        {save && screen === 'onboarding' && (
          <OnboardingScreen
            onComplete={() => {
              updateSave((s) => ({ ...s, onboardingCompleted: true }));
              setScreen('menu');
            }}
          />
        )}

        {save && screen === 'menu' && (
          <MainMenuScreen
            save={save}
            onContinueGame={() => handleStartLevel(save.currentLevel, false)}
            onNavigate={(next) => setScreen(next)}
          />
        )}

        {save && screen === 'chapters' && (
          <ChapterSelectScreen
            save={save}
            onSelectChapter={(ch) => {
              setSelectedChapter(ch);
              setScreen('levels');
            }}
            onBack={() => setScreen('menu')}
          />
        )}

        {save && screen === 'levels' && (
          <LevelSelectScreen
            chapterId={selectedChapter}
            save={save}
            onSelectLevel={(id) => handleStartLevel(id, false)}
            onBack={() => setScreen('chapters')}
          />
        )}

        {save && screen === 'gameplay' && activeLevel && (
          <GameplayScreen
            key={`${activeLevel.id}-${isDailyMode ? 'daily' : 'main'}`}
            level={activeLevel}
            isDailyChallenge={isDailyMode}
            save={save}
            onUpdateSettings={(partial) =>
              updateSave((s) => ({ ...s, settings: { ...s.settings, ...partial } }))
            }
            onSpendCoins={(amount) => {
              let ok = false;
              updateSave((s) => {
                if (s.coins < amount) return s;
                ok = true;
                return { ...s, coins: s.coins - amount };
              });
              return ok;
            }}
            onLevelCompleted={({ stars, timeSec, moves, arrowsCleared }) => {
              let earned = 0;
              updateSave((s) => {
                if (isDailyMode) {
                  const today = getTodayDateStr();
                  const firstDailyToday = !s.completedDailyDates.includes(today);
                  earned = firstDailyToday ? 75 : 15;
                  return {
                    ...s,
                    coins: s.coins + earned,
                    completedDailyDates: firstDailyToday
                      ? [...s.completedDailyDates, today]
                      : s.completedDailyDates,
                    activityLog: appendActivityLog(s.activityLog, {
                      type: 'daily',
                      title: 'Daily Challenge Solved',
                      detail: `Matrix #${activeLevel.id} • ${stars}/3 Stars`,
                      coinsDelta: earned,
                    }),
                    stats: {
                      ...s.stats,
                      totalMoves: s.stats.totalMoves + moves,
                      totalArrowsCleared: s.stats.totalArrowsCleared + arrowsCleared,
                      totalTimePlayedSec: s.stats.totalTimePlayedSec + timeSec,
                      dailyChallengesCompleted: firstDailyToday
                        ? s.stats.dailyChallengesCompleted + 1
                        : s.stats.dailyChallengesCompleted,
                    },
                  };
                }
                const res = recordLevelCompletion(
                  s,
                  activeLevel.id,
                  stars,
                  timeSec,
                  moves,
                  arrowsCleared
                );
                earned = res.coinsEarned;
                return res.updated;
              });
              return earned;
            }}
            onNextLevel={() => {
              const nextId = Math.min(500, activeLevel.id + 1);
              setActiveLevelId(nextId);
            }}
            onExitToMenu={() => setScreen('menu')}
          />
        )}

        {save && screen === 'daily' && (
          <DailyChallengeScreen
            save={save}
            onStartDaily={(id) => handleStartLevel(id, true)}
            onBack={() => setScreen('menu')}
          />
        )}

        {save && screen === 'rewards' && (
          <RewardsScreen
            save={save}
            onClaimDailyLogin={(coins) => {
              const today = getTodayDateStr();
              updateSave((s) => ({
                ...s,
                coins: s.coins + coins,
                lastDailyLoginDate: today,
                dailyLoginStreak: s.dailyLoginStreak + 1,
                activityLog: appendActivityLog(s.activityLog, {
                  type: 'reward',
                  title: 'Daily Reward Claimed',
                  detail: `Day ${s.dailyLoginStreak + 1} login streak`,
                  coinsDelta: coins,
                }),
              }));
            }}
            onBack={() => setScreen('menu')}
          />
        )}

        {save && screen === 'achievements' && (
          <AchievementsScreen
            save={save}
            onClaimAchievement={(id, coins) => {
              updateSave((s) => ({
                ...s,
                coins: s.coins + coins,
                claimedAchievements: [...s.claimedAchievements, id],
                activityLog: appendActivityLog(s.activityLog, {
                  type: 'achievement',
                  title: 'Achievement Claimed',
                  detail: id.replace(/_/g, ' '),
                  coinsDelta: coins,
                }),
              }));
            }}
            onBack={() => setScreen('menu')}
          />
        )}

        {save && screen === 'stats' && (
          <StatsScreen save={save} onBack={() => setScreen('menu')} />
        )}

        {save && screen === 'shop' && (
          <ThemeShopScreen
            save={save}
            onUnlockTheme={(themeId, price) => {
              updateSave((s) => {
                if (s.coins < price || s.unlockedThemes.includes(themeId)) return s;
                return {
                  ...s,
                  coins: s.coins - price,
                  unlockedThemes: [...s.unlockedThemes, themeId],
                  activeThemeId: themeId,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'shop',
                    title: 'Board Theme Unlocked',
                    detail: themeId.replace(/_/g, ' '),
                    coinsDelta: -price,
                  }),
                };
              });
            }}
            onSelectTheme={(themeId) => {
              updateSave((s) => ({ ...s, activeThemeId: themeId }));
            }}
            onUnlockSkin={(skinId, price) => {
              updateSave((s) => {
                if (s.coins < price || s.unlockedSkins.includes(skinId)) return s;
                return {
                  ...s,
                  coins: s.coins - price,
                  unlockedSkins: [...s.unlockedSkins, skinId],
                  activeSkinId: skinId,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'shop',
                    title: 'Arrow Skin Unlocked',
                    detail: skinId.replace(/_/g, ' '),
                    coinsDelta: -price,
                  }),
                };
              });
            }}
            onSelectSkin={(skinId) => {
              updateSave((s) => ({ ...s, activeSkinId: skinId }));
            }}
            onBack={() => setScreen('menu')}
          />
        )}

        {save && screen === 'settings' && (
          <SettingsScreen
            save={save}
            onUpdateSettings={(partial) =>
              updateSave((s) => ({ ...s, settings: { ...s.settings, ...partial } }))
            }
            onResetProgress={() => {
              resetSaveData().then((fresh) => {
                setSave(fresh);
                setScreen('menu');
              });
            }}
            onBack={() => setScreen('menu')}
          />
        )}

        {save && screen === 'howtoplay' && (
          <HowToPlayScreen onBack={() => setScreen('menu')} />
        )}

        {save && screen === 'profile' && (
          <ProfileScreen save={save} onBack={() => setScreen('menu')} />
        )}
      </div>
    </div>
  );
};
