import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { haptics } from './audio/haptics';
import { soundManager } from './audio/soundManager';
import { BOARD_THEMES } from './data/themes';
import { generateProceduralLevel } from './engine/levelGenerator';
import { LevelDef } from './engine/types';
import { AppScreen, MainMenuScreen } from './screens/MainMenuScreen';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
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
  recordLevelFailure,
  resetSaveData,
} from './storage/db';

export const App: React.FC = () => {
  const [save, setSave] = useState<PlayerSaveData | null>(null);
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [activeLevelId, setActiveLevelId] = useState(1);
  const [isDailyMode, setIsDailyMode] = useState(false);
  const levelCacheRef = useRef<Map<number, LevelDef>>(new Map());
  const seenSignaturesRef = useRef<Set<string>>(new Set());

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
        if (curr === 'gameplay') return isDailyMode ? 'daily' : 'menu';
        if (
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

  const activeLevel = useMemo(() => {
    const cached = levelCacheRef.current.get(activeLevelId);
    if (cached) return cached;
    const generated = generateProceduralLevel(
      activeLevelId,
      seenSignaturesRef.current,
      save?.skillProfile
    );
    levelCacheRef.current.set(activeLevelId, generated);
    return generated;
  }, [activeLevelId, save?.skillProfile]);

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
              handleStartLevel(save.currentLevel, false);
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
            onLevelCompleted={({
              stars,
              timeSec,
              timeLeftSec,
              timeLimitSec,
              moves,
              mistakes,
              hintsUsed,
              undoCount,
              arrowsCleared,
            }) => {
              let earned = 5;
              let unlockedAchievementTitle: string | null = null;
              updateSave((s) => {
                if (isDailyMode) {
                  const today = getTodayDateStr();
                  const firstDailyToday = !s.completedDailyDates.includes(today);
                  earned = firstDailyToday ? 20 : 0;
                  return {
                    ...s,
                    coins: s.coins + earned,
                    completedDailyDates: firstDailyToday
                      ? [...s.completedDailyDates, today]
                      : s.completedDailyDates,
                    activityLog: appendActivityLog(s.activityLog, {
                      type: 'daily',
                      title: firstDailyToday ? 'Daily Challenge Solved' : 'Daily Challenge Replayed',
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
                  arrowsCleared,
                  timeLeftSec,
                  {
                    timeLimitSec,
                    estimatedSolveSec: activeLevel.estimatedSolveSec ?? 30,
                    mistakes,
                    hintsUsed,
                    undoCount,
                    complexityScore: activeLevel.complexity?.difficultyScore ?? 28,
                  }
                );
                earned = res.coinsEarned;
                unlockedAchievementTitle = res.unlockedSpeedAchievement?.title ?? null;
                return res.updated;
              });
              return { coinsEarned: earned, unlockedAchievementTitle };
            }}
            onLevelFailed={() => {
              if (!isDailyMode) {
                updateSave((s) => recordLevelFailure(s));
              }
            }}
            onNextLevel={() => {
              setActiveLevelId((curr) => curr + 1);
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
          <ProfileScreen
            save={save}
            onUpdateName={(name) =>
              updateSave((s) => ({ ...s, playerName: name.trim() || 'Player #001' }))
            }
            onUpdatePrivacy={(partial) =>
              updateSave((s) => ({
                ...s,
                privacyPreferences: {
                  ...(s.privacyPreferences ?? {
                    personalizedAds: false,
                    analyticsEnabled: true,
                    crashDiagnostics: true,
                  }),
                  ...partial,
                },
              }))
            }
            onDeleteAllData={() => {
              resetSaveData().then((fresh) => {
                levelCacheRef.current.clear();
                seenSignaturesRef.current.clear();
                setSave(fresh);
                setActiveLevelId(1);
                setScreen('onboarding');
              });
            }}
            onBack={() => setScreen('menu')}
          />
        )}
      </div>
    </div>
  );
};
