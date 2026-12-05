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
    expect(initial.highestUnlockedLevel).toBe(500);

    const { updated, coinsEarned } = recordLevelCompletion(initial, 1, 3, 14, 5, 5);
    expect(coinsEarned).toBeGreaterThan(0);
    expect(updated.highestUnlockedLevel).toBe(500);
    expect(updated.levelProgress[1].stars).toBe(3);
    expect(updated.levelProgress[1].completed).toBe(true);

    await persistSaveData(updated);
    const loaded = await loadSaveData();
    expect(loaded.highestUnlockedLevel).toBe(500);
    expect(loaded.coins).toBe(updated.coins);
    expect(loaded.levelProgress[1].bestTimeSec).toBe(14);
  });
});
