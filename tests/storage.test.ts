import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  createDefaultSaveData,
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

  it('keeps Forest unlocked by default and persists purchased/selected board themes', async () => {
    await resetSaveData();
    const initial = createDefaultSaveData();
    expect(initial.unlockedThemes).toContain('forest_canopy');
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
});
