import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { admobService } from './services/admobService';
import { WebBannerAd, WebInterstitialModal } from './components/WebAdPreview';
import { haptics } from './audio/haptics';
import { soundManager } from './audio/soundManager';
import { BOARD_THEMES, getThemeCssVars } from './data/themes';
import { PlayerSetupModal } from './components/PlayerSetupModal';
import { ThemeBackdropEffects } from './components/ThemeBackdropEffects';
import { generateProceduralLevel } from './engine/levelGenerator';
import { LevelDef } from './engine/types';
import { AppScreen, MainMenuScreen } from './screens/MainMenuScreen';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { GameplayScreen } from './screens/GameplayScreen';
import { DailyChallengeScreen } from './screens/DailyChallengeScreen';
import { RapidFireScreen } from './screens/RapidFireScreen';
import { RewardsScreen } from './screens/RewardsScreen';
import { AchievementsScreen } from './screens/AchievementsScreen';
import { StatsScreen } from './screens/StatsScreen';
import { ThemeShopScreen } from './screens/ThemeShopScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { HowToPlayScreen } from './screens/HowToPlayScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import {
  appendActivityLog,
  getCoinAdsWatchedToday,
  getDailyRewardState,
  getRapidFirePlaysToday,
  getTodayDateStr,
  loadSaveData,
  MAX_DAILY_COIN_ADS,
  MAX_DAILY_RAPID_FIRE,
  persistSaveData,
  PlayerSaveData,
  recordLevelCompletion,
  recordLevelFailure,
  resetSaveData,
} from './storage/db';

export const App: React.FC = () => {
  const [save, setSave] = useState<PlayerSaveData | null>(null);
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [initProgress, setInitProgress] = useState(15);
  const [initStatus, setInitStatus] = useState('Initializing engine...');
  const [initError, setInitError] = useState<string | null>(null);
  const [isTutorialReplay, setIsTutorialReplay] = useState(false);
  const [showPlayerSetup, setShowPlayerSetup] = useState(false);
  const [activeLevelId, setActiveLevelId] = useState(1);
  const [isDailyMode, setIsDailyMode] = useState(false);
  const [isRapidFireMode, setIsRapidFireMode] = useState(false);
  const [rapidFireSeed, setRapidFireSeed] = useState(1);
  const [showWebInterstitial, setShowWebInterstitial] = useState(false);
  const pendingNextLevelRef = useRef<(() => void) | null>(null);
  const levelCacheRef = useRef<Map<number, LevelDef>>(new Map());
  const seenSignaturesRef = useRef<Set<string>>(new Set());

  const initializeApp = useCallback(async () => {
    setInitError(null);
    setInitProgress(20);
    setInitStatus('Loading saved progress...');
    try {
      const loaded = await loadSaveData();
      setInitProgress(70);
      setInitStatus('Applying theme & audio...');
      soundManager.configure(
        loaded.settings.soundEnabled,
        loaded.settings.musicEnabled,
        loaded.activeThemeId
      );
      haptics.setEnabled(loaded.settings.hapticsEnabled);
      await StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      setSave(loaded);
      setInitProgress(100);
      setInitStatus('Ready');
    } catch (err) {
      setInitError(err instanceof Error ? err.message : 'Failed to load local storage.');
    }
  }, []);

  // Load IndexedDB save & initialize AdMob on mount
  useEffect(() => {
    initializeApp();
    admobService.initialize().catch(() => {});
  }, [initializeApp]);

  const showBannerArea = Boolean(
    save?.onboardingCompleted && screen !== 'splash' && screen !== 'onboarding'
  );

  // Show Inline Adaptive Banner on all post-onboarding screens including every gameplay level
  useEffect(() => {
    if (!showBannerArea) {
      admobService.hideBanner().catch(() => {});
    } else {
      admobService.showAdaptiveBanner().catch(() => {});
    }
  }, [showBannerArea]);

  // Sync audio/haptics & persist whenever save changes
  const updateSave = useCallback((updater: (prev: PlayerSaveData) => PlayerSaveData) => {
    setSave((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      soundManager.configure(next.settings.soundEnabled, next.settings.musicEnabled, next.activeThemeId);
      haptics.setEnabled(next.settings.hapticsEnabled);
      persistSaveData(next);
      return next;
    });
  }, []);

  // Handle Android hardware back button & app pause
  useEffect(() => {
    const backSub = CapApp.addListener('backButton', () => {
      setScreen((curr) => {
        if (curr === 'gameplay') return isDailyMode ? 'daily' : isRapidFireMode ? 'rapidfire' : 'menu';
        if (
          curr === 'daily' ||
          curr === 'rapidfire' ||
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
  }, [isDailyMode, isRapidFireMode, save?.settings.musicEnabled]);

  const activeTheme =
    BOARD_THEMES.find((t) => t.id === save?.activeThemeId) ?? BOARD_THEMES[0];
  const themeCssVars = useMemo(() => getThemeCssVars(activeTheme), [activeTheme]);

  const activeLevel = useMemo(() => {
    if (isRapidFireMode) {
      const rfId = 5000 + rapidFireSeed;
      const cached = levelCacheRef.current.get(rfId);
      if (cached) return cached;
      const rfProfile = {
        ...(save?.skillProfile ?? {
          recentRecords: [],
          recentSolvingTimes: [],
          avgSolvingSpeedSecPerArrow: 1.4,
          adaptiveDifficultyScore: 78,
          bestSolvingTimeSec: null,
          recentFailureCount: 0,
          playerSkillRating: 1200,
          lastScenario: 'fast' as const,
        }),
        adaptiveDifficultyScore: Math.max(76, save?.skillProfile?.adaptiveDifficultyScore ?? 76),
      };
      const generated = generateProceduralLevel(rfId, seenSignaturesRef.current, rfProfile);
      generated.timeLimitSec = 40;
      levelCacheRef.current.set(rfId, generated);
      return generated;
    }
    const cached = levelCacheRef.current.get(activeLevelId);
    if (cached) return cached;
    const generated = generateProceduralLevel(
      activeLevelId,
      seenSignaturesRef.current,
      save?.skillProfile
    );
    levelCacheRef.current.set(activeLevelId, generated);
    return generated;
  }, [activeLevelId, isRapidFireMode, rapidFireSeed, save?.skillProfile]);

  const handleSplashReady = useCallback(() => {
    if (!save) return;
    setScreen(save.onboardingCompleted ? 'menu' : 'onboarding');
  }, [save]);

  const handleStartLevel = (levelId: number, daily = false, rapidFire = false) => {
    if (rapidFire && save) {
      const usedToday = getRapidFirePlaysToday(save);
      if (usedToday >= MAX_DAILY_RAPID_FIRE) return;
      const today = getTodayDateStr();
      updateSave((s) => ({
        ...s,
        rapidFirePlayedDate: today,
        rapidFirePlayedCountToday: (s.rapidFirePlayedDate === today ? (s.rapidFirePlayedCountToday ?? 0) : 0) + 1,
      }));
    }
    setActiveLevelId(levelId);
    setIsDailyMode(daily);
    setIsRapidFireMode(rapidFire);
    if (rapidFire) {
      setRapidFireSeed((n) => n + 1);
    }
    setScreen('gameplay');
  };

  return (
    <div
      className="app-shell"
      style={{
        ...(themeCssVars as React.CSSProperties),
        background: `linear-gradient(180deg, ${activeTheme.bgTop} 0%, ${activeTheme.bgBottom} 100%)`,
      }}
    >
      <div className="ambient-bg">
        <div className="ambient-grid" />
        <div className="ambient-orb orb-1" />
        <div className="ambient-orb orb-2" />
      </div>
      <ThemeBackdropEffects
        themeId={activeTheme.id}
        enabled={save?.settings.highQualityEffects ?? true}
      />

      <div
        className="mobile-viewport"
        style={{
          paddingBottom: admobService.isNative() && showBannerArea ? 58 : 0,
        }}
      >
        {(!save || screen === 'splash') && (
          <SplashScreen
            progress={initProgress}
            statusText={initStatus}
            error={initError}
            onRetry={initializeApp}
            onReady={handleSplashReady}
          />
        )}

        {save && screen === 'onboarding' && (
          <>
            <OnboardingScreen
              themeId={activeTheme.id}
              skinId={save.activeSkinId}
              highQuality={save.settings.highQualityEffects}
              isReplay={isTutorialReplay}
              onComplete={() => {
                if (isTutorialReplay) {
                  setIsTutorialReplay(false);
                  setScreen('menu');
                } else {
                  setShowPlayerSetup(true);
                }
              }}
            />
            {showPlayerSetup && (
              <PlayerSetupModal
                initialName={save.playerName}
                initialAvatarId={save.activeAvatarId ?? 'arrow_scout'}
                onConfirm={(name, avatarId) => {
                  updateSave((s) => ({
                    ...s,
                    playerName: name,
                    activeAvatarId: avatarId,
                    onboardingCompleted: true,
                  }));
                  setShowPlayerSetup(false);
                  handleStartLevel(save.currentLevel, false);
                }}
              />
            )}
          </>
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
            key={`${activeLevel.id}-${isDailyMode ? 'daily' : isRapidFireMode ? `rf-${rapidFireSeed}` : 'main'}`}
            level={activeLevel}
            isDailyChallenge={isDailyMode}
            isRapidFire={isRapidFireMode}
            save={save}
            onUpdateSettings={(partial) =>
              updateSave((s) => ({ ...s, settings: { ...s.settings, ...partial } }))
            }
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
                  earned = firstDailyToday ? 10 : 0;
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
                if (isRapidFireMode) {
                  earned = 10;
                  return {
                    ...s,
                    coins: s.coins + earned,
                    activityLog: appendActivityLog(s.activityLog, {
                      type: 'daily',
                      title: 'Rapid Fire Cleared!',
                      detail: `30s Complex Board • ${moves} moves`,
                      coinsDelta: earned,
                    }),
                    stats: {
                      ...s.stats,
                      totalMoves: s.stats.totalMoves + moves,
                      totalArrowsCleared: s.stats.totalArrowsCleared + arrowsCleared,
                      totalTimePlayedSec: s.stats.totalTimePlayedSec + timeSec,
                      rapidFireCompleted: (s.stats.rapidFireCompleted ?? 0) + 1,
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
              if (!isDailyMode && !isRapidFireMode) {
                updateSave((s) => recordLevelFailure(s));
              }
            }}
            onConsumeRapidFirePlay={() => {
              if (!save) return false;
              const used = getRapidFirePlaysToday(save);
              if (used >= MAX_DAILY_RAPID_FIRE) return false;
              const today = getTodayDateStr();
              updateSave((s) => ({
                ...s,
                rapidFirePlayedDate: today,
                rapidFirePlayedCountToday: getRapidFirePlaysToday(s) + 1,
              }));
              return true;
            }}
            onNextLevel={async () => {
              const advance = () => {
                if (isRapidFireMode) {
                  if (!save || getRapidFirePlaysToday(save) >= MAX_DAILY_RAPID_FIRE) {
                    setScreen('rapidfire');
                    return;
                  }
                  const today = getTodayDateStr();
                  updateSave((s) => ({
                    ...s,
                    rapidFirePlayedDate: today,
                    rapidFirePlayedCountToday: getRapidFirePlaysToday(s) + 1,
                  }));
                  setRapidFireSeed((n) => n + 1);
                } else {
                  setActiveLevelId((curr) => curr + 1);
                }
              };
              const shouldShowInterstitial =
                !isRapidFireMode && !isDailyMode && activeLevelId > 0 && activeLevelId % 10 === 0;
              if (!shouldShowInterstitial) {
                advance();
                return;
              }
              if (admobService.isNative()) {
                await admobService.showInterstitial().catch(() => {});
                advance();
              } else {
                pendingNextLevelRef.current = advance;
                setShowWebInterstitial(true);
              }
            }}
            onExitToMenu={() => setScreen('menu')}
          />
        )}

        {save && screen === 'daily' && (
          <DailyChallengeScreen
            save={save}
            onStartDaily={(id) => handleStartLevel(id, true, false)}
            onEarnAdCoins={(coins) => {
              const today = getTodayDateStr();
              updateSave((s) => {
                if (getCoinAdsWatchedToday(s) >= MAX_DAILY_COIN_ADS) return s;
                return {
                  ...s,
                  coins: s.coins + coins,
                  coinAdWatchedDate: today,
                  coinAdWatchedCountToday: getCoinAdsWatchedToday(s) + 1,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'reward',
                    title: 'Rewarded Ad Bonus',
                    detail: 'Watched rewarded ad for extra coins',
                    coinsDelta: coins,
                  }),
                };
              });
            }}
            onBack={() => setScreen('menu')}
          />
        )}

        {save && screen === 'rapidfire' && (
          <RapidFireScreen
            save={save}
            onStartRapidFire={() => handleStartLevel(save.currentLevel, false, true)}
            onEarnAdCoins={(coins) => {
              const today = getTodayDateStr();
              updateSave((s) => {
                if (getCoinAdsWatchedToday(s) >= MAX_DAILY_COIN_ADS) return s;
                return {
                  ...s,
                  coins: s.coins + coins,
                  coinAdWatchedDate: today,
                  coinAdWatchedCountToday: getCoinAdsWatchedToday(s) + 1,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'reward',
                    title: 'Rewarded Ad Bonus',
                    detail: 'Watched rewarded ad for extra coins',
                    coinsDelta: coins,
                  }),
                };
              });
            }}
            onBack={() => setScreen('menu')}
          />
        )}

        {save && screen === 'rewards' && (
          <RewardsScreen
            save={save}
            onClaimDailyLogin={(coins) => {
              const today = getTodayDateStr();
              updateSave((s) => {
                if (s.lastDailyLoginDate === today) return s;
                const { effectiveStreak } = getDailyRewardState(
                  s.lastDailyLoginDate,
                  s.dailyLoginStreak,
                  today
                );
                const nextStreak = effectiveStreak + 1;
                return {
                  ...s,
                  coins: s.coins + coins,
                  lastDailyLoginDate: today,
                  dailyLoginStreak: nextStreak,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'reward',
                    title: 'Daily Reward Claimed',
                    detail: `Day ${nextStreak} login streak`,
                    coinsDelta: coins,
                  }),
                };
              });
            }}
            onEarnAdCoins={(coins) => {
              const today = getTodayDateStr();
              updateSave((s) => {
                if (getCoinAdsWatchedToday(s) >= MAX_DAILY_COIN_ADS) return s;
                return {
                  ...s,
                  coins: s.coins + coins,
                  coinAdWatchedDate: today,
                  coinAdWatchedCountToday: getCoinAdsWatchedToday(s) + 1,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'reward',
                    title: 'Rewarded Ad Bonus',
                    detail: 'Watched rewarded ad for extra coins',
                    coinsDelta: coins,
                  }),
                };
              });
            }}
            onBack={() => setScreen('menu')}
          />
        )}

        {save && screen === 'achievements' && (
          <AchievementsScreen
            save={save}
            onClaimAchievement={(id, coins) => {
              updateSave((s) => {
                if (s.claimedAchievements.includes(id)) return s;
                return {
                  ...s,
                  coins: s.coins + coins,
                  claimedAchievements: [...s.claimedAchievements, id],
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'achievement',
                    title: 'Achievement Claimed',
                    detail: id.replace(/_/g, ' '),
                    coinsDelta: coins,
                  }),
                };
              });
            }}
            onClaimAllAchievements={(items) => {
              updateSave((s) => {
                const eligible = items.filter((item) => !s.claimedAchievements.includes(item.id));
                if (eligible.length === 0) return s;
                const totalCoins = eligible.reduce((sum, item) => sum + item.coins, 0);
                const newIds = eligible.map((item) => item.id);
                return {
                  ...s,
                  coins: s.coins + totalCoins,
                  claimedAchievements: [...s.claimedAchievements, ...newIds],
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'achievement',
                    title: `Collected ${eligible.length} Achievements`,
                    detail: `${eligible.length} milestone rewards claimed`,
                    coinsDelta: totalCoins,
                  }),
                };
              });
            }}
            onEarnAdCoins={(coins) => {
              const today = getTodayDateStr();
              updateSave((s) => {
                if (getCoinAdsWatchedToday(s) >= MAX_DAILY_COIN_ADS) return s;
                return {
                  ...s,
                  coins: s.coins + coins,
                  coinAdWatchedDate: today,
                  coinAdWatchedCountToday: getCoinAdsWatchedToday(s) + 1,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'reward',
                    title: 'Rewarded Ad Bonus',
                    detail: 'Watched rewarded ad for extra coins',
                    coinsDelta: coins,
                  }),
                };
              });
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
            onEarnCoins={(coins) => {
              const today = getTodayDateStr();
              updateSave((s) => {
                if (getCoinAdsWatchedToday(s) >= MAX_DAILY_COIN_ADS) return s;
                return {
                  ...s,
                  coins: s.coins + coins,
                  coinAdWatchedDate: today,
                  coinAdWatchedCountToday: getCoinAdsWatchedToday(s) + 1,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'reward',
                    title: 'Rewarded Ad Bonus',
                    detail: 'Watched rewarded ad in Theme Shop',
                    coinsDelta: coins,
                  }),
                };
              });
            }}
            onOpenRewards={() => setScreen('rewards')}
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
            onEarnAdCoins={(coins) => {
              const today = getTodayDateStr();
              updateSave((s) => {
                if (getCoinAdsWatchedToday(s) >= MAX_DAILY_COIN_ADS) return s;
                return {
                  ...s,
                  coins: s.coins + coins,
                  coinAdWatchedDate: today,
                  coinAdWatchedCountToday: getCoinAdsWatchedToday(s) + 1,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'reward',
                    title: 'Rewarded Ad Bonus',
                    detail: 'Watched rewarded ad for extra coins',
                    coinsDelta: coins,
                  }),
                };
              });
            }}
            onBack={() => setScreen('menu')}
          />
        )}

        {save && screen === 'howtoplay' && (
          <HowToPlayScreen
            onReplayTutorial={() => {
              setIsTutorialReplay(true);
              setScreen('onboarding');
            }}
            onBack={() => setScreen('menu')}
          />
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
                    analyticsEnabled: true,
                    crashDiagnostics: true,
                  }),
                  ...partial,
                },
              }))
            }
            onUnlockAvatar={(avatarId, price) => {
              updateSave((s) => {
                const owned = s.unlockedAvatars ?? ['arrow_scout', 'prism_pilot'];
                if (s.coins < price || owned.includes(avatarId)) return s;
                return {
                  ...s,
                  coins: s.coins - price,
                  unlockedAvatars: [...owned, avatarId],
                  activeAvatarId: avatarId,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'shop',
                    title: 'Avatar Unlocked',
                    detail: avatarId.replace(/_/g, ' '),
                    coinsDelta: -price,
                  }),
                };
              });
            }}
            onSelectAvatar={(avatarId) => {
              updateSave((s) => ({ ...s, activeAvatarId: avatarId }));
            }}
            onOpenRewards={() => setScreen('rewards')}
            onDeleteAllData={() => {
              resetSaveData().then((fresh) => {
                levelCacheRef.current.clear();
                seenSignaturesRef.current.clear();
                setSave(fresh);
                setActiveLevelId(1);
                setIsTutorialReplay(false);
                setScreen('onboarding');
              });
            }}
            onEarnAdCoins={(coins) => {
              const today = getTodayDateStr();
              updateSave((s) => {
                if (getCoinAdsWatchedToday(s) >= MAX_DAILY_COIN_ADS) return s;
                return {
                  ...s,
                  coins: s.coins + coins,
                  coinAdWatchedDate: today,
                  coinAdWatchedCountToday: getCoinAdsWatchedToday(s) + 1,
                  activityLog: appendActivityLog(s.activityLog, {
                    type: 'reward',
                    title: 'Rewarded Ad Bonus',
                    detail: 'Watched rewarded ad for extra coins',
                    coinsDelta: coins,
                  }),
                };
              });
            }}
            onBack={() => setScreen('menu')}
          />
        )}

        {!admobService.isNative() && showBannerArea && <WebBannerAd />}

        {showWebInterstitial && (
          <WebInterstitialModal
            onClose={() => {
              setShowWebInterstitial(false);
              const fn = pendingNextLevelRef.current;
              pendingNextLevelRef.current = null;
              fn?.();
            }}
          />
        )}
      </div>
    </div>
  );
};
