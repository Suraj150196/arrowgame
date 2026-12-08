import {
  createInitialSkillProfile,
  evaluateAndAdaptSkillProfile,
  recordAdaptiveFailure,
} from '../engine/adaptiveDifficulty';
import { AdaptiveSkillProfile } from '../engine/types';

export interface LevelProgress {
  levelId: number;
  completed: boolean;
  stars: 1 | 2 | 3;
  bestTimeSec: number;
  bestMoves: number;
}

export interface PlayerSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
  highQualityEffects: boolean;
}

export interface PlayerStats {
  totalMoves: number;
  totalArrowsCleared: number;
  totalTimePlayedSec: number;
  dailyChallengesCompleted: number;
  rapidFireCompleted?: number;
  perfectLevels: number;
}

export interface ActivityLogEntry {
  id: string;
  type: 'level' | 'daily' | 'reward' | 'achievement' | 'shop';
  title: string;
  detail: string;
  coinsDelta?: number;
  timestamp: number;
}

export interface DynamicAchievement {
  id: string;
  title: string;
  description: string;
  unlockedAt: number;
}

export interface PrivacyPreferences {
  analyticsEnabled: boolean;
  crashDiagnostics: boolean;
}

export interface PlayerSaveData {
  version: number;
  playerName: string;
  onboardingCompleted: boolean;
  highestUnlockedLevel: number;
  currentLevel: number;
  coins: number;
  unlockedThemes: string[];
  activeThemeId: string;
  themeLockResetV3?: boolean;
  themeLockResetV4?: boolean;
  forestLockResetV1?: boolean;
  unlockedSkins: string[];
  activeSkinId: string;
  skinLockResetV2?: boolean;
  unlockedAvatars?: string[];
  activeAvatarId?: string;
  levelProgress: Record<number, LevelProgress>;
  unlockedAchievements: string[];
  claimedAchievements: string[];
  lastDailyLoginDate: string | null; // YYYY-MM-DD
  dailyLoginStreak: number;
  completedDailyDates: string[];
  rapidFirePlayedDate?: string | null; // YYYY-MM-DD
  rapidFirePlayedCountToday?: number;
  coinAdWatchedDate?: string | null; // YYYY-MM-DD
  coinAdWatchedCountToday?: number;
  activityLog: ActivityLogEntry[];
  dynamicAchievements: DynamicAchievement[];
  skillProfile: AdaptiveSkillProfile;
  privacyPreferences: PrivacyPreferences;
  settings: PlayerSettings;
  stats: PlayerStats;
}

const DB_NAME = 'arrow_escape_ultimate_db';
const DB_VERSION = 1;
const STORE_NAME = 'player_state';
const SAVE_KEY = 'primary_profile';

export const MAX_DAILY_RAPID_FIRE = 4;
export const MAX_DAILY_COIN_ADS = 2;

export function getRapidFirePlaysToday(save: PlayerSaveData): number {
  const today = getTodayDateStr();
  return save.rapidFirePlayedDate === today ? (save.rapidFirePlayedCountToday ?? 0) : 0;
}

export function getCoinAdsWatchedToday(save: PlayerSaveData): number {
  const today = getTodayDateStr();
  return save.coinAdWatchedDate === today ? (save.coinAdWatchedCountToday ?? 0) : 0;
}

export function createDefaultSaveData(): PlayerSaveData {
  return {
    version: 1,
    playerName: 'Player #001',
    onboardingCompleted: false,
    highestUnlockedLevel: 1,
    currentLevel: 1,
    coins: 100,
    unlockedThemes: ['midnight_sapphire'],
    activeThemeId: 'midnight_sapphire',
    themeLockResetV3: true,
    themeLockResetV4: true,
    forestLockResetV1: true,
    unlockedSkins: ['prism_gloss'],
    activeSkinId: 'prism_gloss',
    skinLockResetV2: true,
    unlockedAvatars: ['arrow_scout', 'prism_pilot'],
    activeAvatarId: 'arrow_scout',
    levelProgress: {},
    unlockedAchievements: [],
    claimedAchievements: [],
    lastDailyLoginDate: null,
    dailyLoginStreak: 0,
    completedDailyDates: [],
    rapidFirePlayedDate: null,
    rapidFirePlayedCountToday: 0,
    coinAdWatchedDate: null,
    coinAdWatchedCountToday: 0,
    activityLog: [],
    dynamicAchievements: [],
    skillProfile: createInitialSkillProfile(),
    privacyPreferences: {
      analyticsEnabled: true,
      crashDiagnostics: true,
    },
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      hapticsEnabled: true,
      highQualityEffects: true,
    },
    stats: {
      totalMoves: 0,
      totalArrowsCleared: 0,
      totalTimePlayedSec: 0,
      dailyChallengesCompleted: 0,
      rapidFireCompleted: 0,
      perfectLevels: 0,
    },
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadSaveData(): Promise<PlayerSaveData> {
  try {
    const db = await openDatabase();
    return await new Promise<PlayerSaveData>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SAVE_KEY);
      req.onsuccess = () => {
        if (req.result) {
          const merged: PlayerSaveData = { ...createDefaultSaveData(), ...req.result };
          if (!req.result.skinLockResetV2) {
            merged.unlockedSkins = ['prism_gloss'];
            merged.activeSkinId = 'prism_gloss';
            merged.skinLockResetV2 = true;
            persistSaveData(merged);
          }
          if (!req.result.themeLockResetV4) {
            merged.unlockedThemes = ['midnight_sapphire'];
            if (!merged.unlockedThemes.includes(merged.activeThemeId)) {
              merged.activeThemeId = 'midnight_sapphire';
            }
            merged.themeLockResetV3 = true;
            merged.themeLockResetV4 = true;
            merged.forestLockResetV1 = true;
            persistSaveData(merged);
          } else if (!req.result.forestLockResetV1) {
            if (merged.activeThemeId !== 'forest_canopy') {
              merged.unlockedThemes = merged.unlockedThemes.filter((t) => t !== 'forest_canopy');
            }
            merged.forestLockResetV1 = true;
            persistSaveData(merged);
          }
          const baseAvatars = new Set(['arrow_scout', 'prism_pilot', ...(merged.unlockedAvatars ?? [])]);
          merged.unlockedAvatars = Array.from(baseAvatars);
          if (!merged.activeAvatarId) {
            merged.activeAvatarId = 'arrow_scout';
          }
          let sequentialMax = 1;
          while (merged.levelProgress[sequentialMax]?.completed) {
            sequentialMax++;
          }
          merged.highestUnlockedLevel = sequentialMax;
          merged.currentLevel = Math.min(merged.currentLevel, sequentialMax);
          resolve(merged);
        } else {
          resolve(createDefaultSaveData());
        }
      };
      req.onerror = () => resolve(createDefaultSaveData());
    });
  } catch {
    return createDefaultSaveData();
  }
}

export async function persistSaveData(data: PlayerSaveData): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, SAVE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Graceful no-op if storage unavailable
  }
}

export async function resetSaveData(): Promise<PlayerSaveData> {
  const fresh = createDefaultSaveData();
  await persistSaveData(fresh);
  return fresh;
}

export function getTodayDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayDateStr(todayStr = getTodayDateStr()): string {
  const [y, m, d] = todayStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getDailyRewardState(
  lastDailyLoginDate: string | null,
  dailyLoginStreak: number,
  todayStr = getTodayDateStr()
): {
  canClaim: boolean;
  effectiveStreak: number;
  claimedCountInCycle: number;
  todayIndex: number; // -1 if already claimed today
} {
  const canClaim = lastDailyLoginDate !== todayStr;
  const yesterdayStr = getYesterdayDateStr(todayStr);

  let effectiveStreak = dailyLoginStreak;
  if (canClaim && lastDailyLoginDate !== null && lastDailyLoginDate !== yesterdayStr) {
    effectiveStreak = 0;
  }

  if (canClaim) {
    const todayIndex = effectiveStreak % 7;
    return {
      canClaim: true,
      effectiveStreak,
      claimedCountInCycle: todayIndex,
      todayIndex,
    };
  }

  const claimedCountInCycle =
    effectiveStreak === 0 ? 0 : ((effectiveStreak - 1) % 7) + 1;
  return {
    canClaim: false,
    effectiveStreak,
    claimedCountInCycle,
    todayIndex: -1,
  };
}

export function getCompletedLevelCount(save: PlayerSaveData): number {
  return Object.values(save.levelProgress).filter((p) => p.completed).length;
}

export function getTotalStarsCount(save: PlayerSaveData): number {
  return Object.values(save.levelProgress).reduce((sum, p) => sum + (p.completed ? p.stars : 0), 0);
}

export function getChapterCompletedCount(save: PlayerSaveData, chapter: number): number {
  const start = (chapter - 1) * 100 + 1;
  const end = chapter * 100;
  let count = 0;
  for (let id = start; id <= end; id++) {
    if (save.levelProgress[id]?.completed) count++;
  }
  return count;
}

export function appendActivityLog(
  log: ActivityLogEntry[] | undefined,
  entry: Omit<ActivityLogEntry, 'id' | 'timestamp'>
): ActivityLogEntry[] {
  const next: ActivityLogEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };
  return [next, ...(log ?? [])].slice(0, 60);
}

export function recordLevelCompletion(
  save: PlayerSaveData,
  levelId: number,
  stars: 1 | 2 | 3,
  timeSec: number,
  moves: number,
  arrowsCleared: number,
  timeLeftSec = 0,
  perfMeta?: {
    timeLimitSec: number;
    estimatedSolveSec: number;
    mistakes: number;
    hintsUsed: number;
    undoCount: number;
    complexityScore: number;
  }
): {
  updated: PlayerSaveData;
  coinsEarned: number;
  newlyCompleted: boolean;
  unlockedSpeedAchievement: DynamicAchievement | null;
} {
  const prev = save.levelProgress[levelId];
  const newlyCompleted = !prev?.completed;

  const bestStars = prev ? (Math.max(prev.stars, stars) as 1 | 2 | 3) : stars;
  const bestTimeSec = prev ? Math.min(prev.bestTimeSec, timeSec) : timeSec;
  const bestMoves = prev ? Math.min(prev.bestMoves, moves) : moves;

  const coinsEarned = 5;

  const nextProgress = {
    ...save.levelProgress,
    [levelId]: {
      levelId,
      completed: true,
      stars: bestStars,
      bestTimeSec,
      bestMoves,
    },
  };

  const perfectLevels = Object.values(nextProgress).filter((p) => p.stars === 3).length;

  let unlockedSpeedAchievement: DynamicAchievement | null = null;
  const existingDyn = save.dynamicAchievements ?? [];
  let nextDyn = existingDyn;
  let nextLog = appendActivityLog(save.activityLog, {
    type: 'level',
    title: `Level ${levelId} Cleared`,
    detail: `${stars}/3 Stars • ${moves} moves • ${timeSec}s`,
    coinsDelta: coinsEarned,
  });

  if (timeLeftSec >= 10) {
    const tierId = timeLeftSec >= 15 ? `speed_15_lv_${levelId}` : `speed_10_lv_${levelId}`;
    if (!existingDyn.some((a) => a.id === tierId)) {
      unlockedSpeedAchievement = {
        id: tierId,
        title:
          timeLeftSec >= 15
            ? `⚡ Lightning Flash • Lv ${levelId}`
            : `⏱️ Speed Tactician • Lv ${levelId}`,
        description: `Solved Level ${levelId} with ${timeLeftSec}s remaining!`,
        unlockedAt: Date.now(),
      };
      nextDyn = [unlockedSpeedAchievement, ...existingDyn];
      nextLog = appendActivityLog(nextLog, {
        type: 'achievement',
        title: unlockedSpeedAchievement.title,
        detail: unlockedSpeedAchievement.description,
      });
    }
  }

  const nextSkillProfile = evaluateAndAdaptSkillProfile(
    save.skillProfile ?? createInitialSkillProfile(),
    {
      levelId,
      timeTakenSec: timeSec,
      timeLimitSec: perfMeta?.timeLimitSec ?? 30,
      estimatedSolveSec: perfMeta?.estimatedSolveSec ?? 30,
      arrowsRemoved: arrowsCleared,
      moves,
      mistakes: perfMeta?.mistakes ?? 0,
      hintsUsed: perfMeta?.hintsUsed ?? 0,
      undoCount: perfMeta?.undoCount ?? 0,
      remainingTimeSec: timeLeftSec,
      complexityScore: perfMeta?.complexityScore ?? 28,
    }
  );

  const updated: PlayerSaveData = {
    ...save,
    highestUnlockedLevel: Math.max(save.highestUnlockedLevel, levelId + 1),
    currentLevel: levelId + 1,
    coins: save.coins + coinsEarned,
    levelProgress: nextProgress,
    activityLog: nextLog,
    dynamicAchievements: nextDyn,
    skillProfile: nextSkillProfile,
    stats: {
      ...save.stats,
      totalMoves: save.stats.totalMoves + moves,
      totalArrowsCleared: save.stats.totalArrowsCleared + arrowsCleared,
      totalTimePlayedSec: save.stats.totalTimePlayedSec + timeSec,
      perfectLevels,
    },
  };

  return { updated, coinsEarned, newlyCompleted, unlockedSpeedAchievement };
}

export function recordLevelFailure(save: PlayerSaveData): PlayerSaveData {
  return {
    ...save,
    skillProfile: recordAdaptiveFailure(save.skillProfile ?? createInitialSkillProfile()),
  };
}
