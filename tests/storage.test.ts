import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  createDefaultSaveData,
  getDailyRewardState,
  loadSaveData,
  persistSaveData,
  recordLevelCompletion,
  resetSaveData,
} from '../src/storage/db';

describe('IndexedDB Persistence & Progression', () => {
  it('unlocks next level, awards stars/coins, and persists/restores state', async () => {
    await resetSaveData();
    const initial = createDefaultSaveData();
    expect(initial.highestUnlockedLevel).toBe(1);

    const { updated, coinsEarned } = recordLevelCompletion(initial, 1, 3, 14, 5, 5);
    expect(coinsEarned).toBeGreaterThan(0);
    expect(updated.highestUnlockedLevel).toBe(2);
    expect(updated.levelProgress[1].stars).toBe(3);
    expect(updated.levelProgress[1].completed).toBe(true);

    await persistSaveData(updated);
    const loaded = await loadSaveData();
    expect(loaded.highestUnlockedLevel).toBe(2);
    expect(loaded.coins).toBe(updated.coins);
    expect(loaded.levelProgress[1].bestTimeSec).toBe(14);
  });

  it('locks Forest by default and persists purchased/selected board themes', async () => {
    await resetSaveData();
    const initial = createDefaultSaveData();
    expect(initial.unlockedThemes).not.toContain('forest_canopy');
    expect(initial.unlockedThemes).not.toContain('ocean_abyss');
    expect(initial.unlockedThemes).not.toContain('volcano_magma');
    expect(initial.unlockedThemes).not.toContain('ice_kingdom');
    expect(initial.unlockedThemes).not.toContain('cosmic_galaxy');

    const withCoins = { ...initial, coins: 2000 };
    const afterPurchase = {
      ...withCoins,
      coins: withCoins.coins - 1200,
      unlockedThemes: [...withCoins.unlockedThemes, 'ocean_abyss'],
      activeThemeId: 'ocean_abyss',
    };
    await persistSaveData(afterPurchase);

    const reloaded = await loadSaveData();
    expect(reloaded.coins).toBe(800);
    expect(reloaded.unlockedThemes).toContain('ocean_abyss');
    expect(reloaded.activeThemeId).toBe('ocean_abyss');
  });

  it('calculates 7-day daily rewards strictly one day at a time', () => {
    const day1Before = getDailyRewardState(null, 0, '2026-12-08');
    expect(day1Before.canClaim).toBe(true);
    expect(day1Before.claimedCountInCycle).toBe(0);
    expect(day1Before.todayIndex).toBe(0);

    // Immediately after claiming Day 1: ONLY Day 1 should be claimed, Day 2 must stay locked
    const day1After = getDailyRewardState('2026-12-08', 1, '2026-12-08');
    expect(day1After.canClaim).toBe(false);
    expect(day1After.claimedCountInCycle).toBe(1);
    expect(day1After.todayIndex).toBe(-1);

    // Next calendar day: Day 1 claimed, Day 2 ready
    const day2Before = getDailyRewardState('2026-12-08', 1, '2026-12-09');
    expect(day2Before.canClaim).toBe(true);
    expect(day2Before.claimedCountInCycle).toBe(1);
    expect(day2Before.todayIndex).toBe(1);

    // Missing a day resets streak back to Day 1
    const missedDay = getDailyRewardState('2026-12-08', 4, '2026-12-10');
    expect(missedDay.canClaim).toBe(true);
    expect(missedDay.effectiveStreak).toBe(0);
    expect(missedDay.todayIndex).toBe(0);
  });
});
