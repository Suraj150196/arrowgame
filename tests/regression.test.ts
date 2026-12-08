import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/phaser/PhaserGameView', () => ({
  PhaserGameView: () => React.createElement('div', { 'data-testid': 'phaser-mock' }),
}));
import {
  createDefaultSaveData,
  getCoinAdsWatchedToday,
  getRapidFirePlaysToday,
  getTodayDateStr,
  MAX_DAILY_COIN_ADS,
  MAX_DAILY_RAPID_FIRE,
} from '../src/storage/db';
import { generateProceduralLevel } from '../src/engine/levelGenerator';
import { OnboardingScreen } from '../src/screens/OnboardingScreen';
import { MainMenuScreen } from '../src/screens/MainMenuScreen';
import { GameplayScreen } from '../src/screens/GameplayScreen';
import { ThemeShopScreen } from '../src/screens/ThemeShopScreen';
import { DailyChallengeScreen } from '../src/screens/DailyChallengeScreen';
import { RapidFireScreen } from '../src/screens/RapidFireScreen';
import { RewardsScreen } from '../src/screens/RewardsScreen';
import { AchievementsScreen } from '../src/screens/AchievementsScreen';
import { StatsScreen } from '../src/screens/StatsScreen';
import { SettingsScreen } from '../src/screens/SettingsScreen';
import { ProfileScreen } from '../src/screens/ProfileScreen';
import { HowToPlayScreen } from '../src/screens/HowToPlayScreen';
import { ADMOB_TEST_IDS } from '../src/services/admobService';

describe('UI Screen Render Regression Suite', () => {
  const save = createDefaultSaveData();
  const level1 = generateProceduralLevel(1);
  const noop = () => {};

  it('renders every screen cleanly without runtime or TDZ errors', () => {
    const screens = [
      React.createElement(OnboardingScreen, { onComplete: noop }),
      React.createElement(MainMenuScreen, {
        save,
        onContinueGame: noop,
        onNavigate: noop,
      }),
      React.createElement(GameplayScreen, {
        level: level1,
        save,
        onUpdateSettings: noop,
        onLevelCompleted: () => ({ coinsEarned: 5, unlockedAchievementTitle: null }),
        onNextLevel: noop,
        onExitToMenu: noop,
      }),
      React.createElement(ThemeShopScreen, {
        save,
        onUnlockTheme: noop,
        onSelectTheme: noop,
        onUnlockSkin: noop,
        onSelectSkin: noop,
        onBack: noop,
      }),
      React.createElement(DailyChallengeScreen, {
        save,
        onStartDaily: noop,
        onBack: noop,
      }),
      React.createElement(RapidFireScreen, {
        save,
        onStartRapidFire: noop,
        onBack: noop,
      }),
      React.createElement(RewardsScreen, {
        save,
        onClaimDailyLogin: noop,
        onBack: noop,
      }),
      React.createElement(AchievementsScreen, {
        save,
        onClaimAchievement: noop,
        onClaimAllAchievements: noop,
        onBack: noop,
      }),
      React.createElement(StatsScreen, {
        save,
        onBack: noop,
      }),
      React.createElement(SettingsScreen, {
        save,
        onUpdateSettings: noop,
        onResetProgress: noop,
        onBack: noop,
      }),
      React.createElement(ProfileScreen, {
        save,
        onUpdateName: noop,
        onUpdatePrivacy: noop,
        onUnlockAvatar: noop,
        onSelectAvatar: noop,
        onDeleteAllData: noop,
        onBack: noop,
      }),
      React.createElement(HowToPlayScreen, {
        onBack: noop,
      }),
    ];

    for (const element of screens) {
      const html = renderToString(element);
      expect(html.length).toBeGreaterThan(20);
    }
  });

  it('uses the exact Google AdMob test unit IDs', () => {
    expect(ADMOB_TEST_IDS.INTERSTITIAL).toBe('ca-app-pub-3940256099942544/1033173712');
    expect(ADMOB_TEST_IDS.REWARDED).toBe('ca-app-pub-3940256099942544/5224354917');
    expect(ADMOB_TEST_IDS.BANNER).toBe('ca-app-pub-3940256099942544/9214589741');
  });

  it('tracks Rapid Fire daily limit of 4 plays per day and coin ads 2 per day', () => {
    const fresh = createDefaultSaveData();
    expect(MAX_DAILY_RAPID_FIRE).toBe(4);
    expect(MAX_DAILY_COIN_ADS).toBe(2);
    expect(getRapidFirePlaysToday(fresh)).toBe(0);
    expect(getCoinAdsWatchedToday(fresh)).toBe(0);
    const todaySave = {
      ...fresh,
      rapidFirePlayedDate: getTodayDateStr(),
      rapidFirePlayedCountToday: 4,
      coinAdWatchedDate: getTodayDateStr(),
      coinAdWatchedCountToday: 2,
    };
    expect(getRapidFirePlaysToday(todaySave)).toBe(4);
    expect(getCoinAdsWatchedToday(todaySave)).toBe(2);
  });
});
