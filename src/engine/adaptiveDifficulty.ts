import { ALL_DIRECTIONS, DIRECTION_VECTORS, buildOccupancyMap, pointKey, validateArrowMove } from './grid';
import {
  AdaptiveScenario,
  AdaptiveSkillProfile,
  DifficultyTier,
  LevelDef,
  LevelPerformanceRecord,
  PuzzleComplexityMetrics,
} from './types';

export function createInitialSkillProfile(): AdaptiveSkillProfile {
  return {
    recentRecords: [],
    recentSolvingTimes: [],
    avgSolvingSpeedSecPerArrow: 1.45,
    adaptiveDifficultyScore: 28, // Challenging right from Level 1
    bestSolvingTimeSec: null,
    recentFailureCount: 0,
    playerSkillRating: 1000,
    lastScenario: 'neutral',
  };
}

export function difficultyTierFromScore(score: number): DifficultyTier {
  if (score < 16) return 'Beginner';
  if (score < 26) return 'Easy';
  if (score < 36) return 'Normal';
  if (score < 48) return 'Medium';
  if (score < 60) return 'Hard';
  if (score < 72) return 'Very Hard';
  if (score < 84) return 'Expert';
  if (score < 93) return 'Master';
  return 'Extreme';
}

export function countArrowTurns(cells: Array<{ x: number; y: number }>): number {
  if (cells.length < 3) return 0;
  let turns = 0;
  let prevDx = cells[1].x - cells[0].x;
  let prevDy = cells[1].y - cells[0].y;
  for (let i = 2; i < cells.length; i++) {
    const dx = cells[i].x - cells[i - 1].x;
    const dy = cells[i].y - cells[i - 1].y;
    if (dx !== prevDx || dy !== prevDy) {
      turns++;
    }
    prevDx = dx;
    prevDy = dy;
  }
  return turns;
}

/**
 * Computes structural, topological, and dependency complexity metrics for a level.
 */
export function analyzeLevelComplexity(
  level: LevelDef,
  optimalMoves: number,
  branchingChoices: number,
  playerSecPerArrow = 1.45
): PuzzleComplexityMetrics {
  const totalArrows = level.arrows.length;
  let totalLen = 0;
  let maxPathLength = 0;
  let totalTurns = 0;

  const cellOwner = new Map<string, string>();
  for (const arrow of level.arrows) {
    const len = arrow.cells.length;
    totalLen += len;
    if (len > maxPathLength) maxPathLength = len;
    totalTurns += countArrowTurns(arrow.cells);
    for (const c of arrow.cells) {
      cellOwner.set(pointKey(c), arrow.id);
    }
  }

  const avgPathLength = totalArrows > 0 ? Number((totalLen / totalArrows).toFixed(2)) : 0;
  const turnsPerArrow = totalArrows > 0 ? Number((totalTurns / totalArrows).toFixed(2)) : 0;

  // Count nested/interlocking adjacent arrow pairs
  const nestedPairSet = new Set<string>();
  for (const arrow of level.arrows) {
    for (const c of arrow.cells) {
      for (const dir of ALL_DIRECTIONS) {
        const v = DIRECTION_VECTORS[dir];
        const neighborOwner = cellOwner.get(`${c.x + v.x},${c.y + v.y}`);
        if (neighborOwner && neighborOwner !== arrow.id) {
          const pairKey =
            arrow.id < neighborOwner
              ? `${arrow.id}|${neighborOwner}`
              : `${neighborOwner}|${arrow.id}`;
          nestedPairSet.add(pairKey);
        }
      }
    }
  }
  const nestedPairs = nestedPairSet.size;

  // Count initially blocked exit dependencies
  const map = buildOccupancyMap(level.arrows, level.obstacles);
  let blockedDependencies = 0;
  for (const arrow of level.arrows) {
    const check = validateArrowMove(
      arrow,
      level.arrows,
      level.obstacles,
      level.cols,
      level.rows,
      map
    );
    if (!check.canExit) blockedDependencies++;
  }

  const totalCells = Math.max(1, level.cols * level.rows);
  const boardDensity = Number((totalLen / totalCells).toFixed(3));

  // Composite complexity score (1..100)
  const arrowFactor = Math.min(35, totalArrows * 0.34);
  const lengthFactor = Math.min(18, avgPathLength * 2.1);
  const turnFactor = Math.min(16, turnsPerArrow * 5.2);
  const depRatio = totalArrows > 0 ? blockedDependencies / totalArrows : 0;
  const depFactor = Math.min(20, depRatio * 24);
  const nestFactor = Math.min(11, (nestedPairs / Math.max(1, totalArrows)) * 4.5);

  const difficultyScore = Math.max(
    1,
    Math.min(100, Math.round(arrowFactor + lengthFactor + turnFactor + depFactor + nestFactor))
  );

  const clampedSpeed = Math.max(0.55, Math.min(2.6, playerSecPerArrow));
  const dependencyOverhead = blockedDependencies * 0.25 + Math.min(15, branchingChoices * 0.12);
  const estimatedSolveSec = Math.max(
    18,
    Math.round(totalArrows * clampedSpeed + dependencyOverhead)
  );

  return {
    totalArrows,
    avgPathLength,
    maxPathLength,
    totalTurns,
    turnsPerArrow,
    nestedPairs,
    blockedDependencies,
    optimalMoves,
    estimatedSolveSec,
    boardDensity,
    difficultyScore,
  };
}

/**
 * Evaluates a completed level's performance and updates the player's rolling
 * adaptive difficulty profile (weighting the latest level most heavily while
 * smoothing against single-run spikes using the last 5 records).
 */
export function evaluateAndAdaptSkillProfile(
  profile: AdaptiveSkillProfile,
  input: {
    levelId: number;
    timeTakenSec: number;
    timeLimitSec: number;
    estimatedSolveSec: number;
    arrowsRemoved: number;
    moves: number;
    mistakes: number;
    hintsUsed: number;
    undoCount: number;
    remainingTimeSec: number;
    complexityScore: number;
  }
): AdaptiveSkillProfile {
  const safeArrows = Math.max(1, input.arrowsRemoved);
  const safeTime = Math.max(1, input.timeTakenSec);
  const safeEst = Math.max(10, input.estimatedSolveSec);
  const secPerArrow = Number((safeTime / safeArrows).toFixed(3));
  const rawRatio = safeTime / safeEst;

  // Penalize errors, hints, and undos so lucky spamming doesn't over-inflate difficulty
  const qualityPenalty =
    input.mistakes * 0.08 + input.hintsUsed * 0.12 + input.undoCount * 0.03;
  const performanceRatio = Number((rawRatio + qualityPenalty).toFixed(3));

  const record: LevelPerformanceRecord = {
    levelId: input.levelId,
    timeTakenSec: safeTime,
    timeLimitSec: input.timeLimitSec,
    estimatedSolveSec: safeEst,
    arrowsRemoved: safeArrows,
    secPerArrow,
    moves: input.moves,
    mistakes: input.mistakes,
    hintsUsed: input.hintsUsed,
    undoCount: input.undoCount,
    remainingTimeSec: Math.max(0, input.remainingTimeSec),
    complexityScore: input.complexityScore,
    performanceRatio,
    timestamp: Date.now(),
  };

  const recentRecords = [record, ...(profile.recentRecords ?? [])].slice(0, 5);
  const recentSolvingTimes = [safeTime, ...(profile.recentSolvingTimes ?? [])].slice(0, 5);

  // Weighted rolling average (latest level weighted most heavily: 0.40, 0.25, 0.16, 0.11, 0.08)
  const weights = [0.4, 0.25, 0.16, 0.11, 0.08];
  let wSum = 0;
  let speedAcc = 0;
  let ratioAcc = 0;
  for (let i = 0; i < recentRecords.length; i++) {
    const w = weights[i] ?? 0.08;
    wSum += w;
    speedAcc += recentRecords[i].secPerArrow * w;
    ratioAcc += recentRecords[i].performanceRatio * w;
  }

  const avgSolvingSpeedSecPerArrow = Number((speedAcc / wSum).toFixed(3));
  const weightedRatio = ratioAcc / wSum;
  // Blend latest performance (60%) with rolling 5-level average (40%) to avoid single-level whiplash
  const blendedRatio = performanceRatio * 0.6 + weightedRatio * 0.4;

  let scenario: AdaptiveScenario = 'average';
  let deltaScore = 3;
  let ratingDelta = 15;

  if (blendedRatio < 0.65 && input.mistakes <= 1 && input.hintsUsed === 0) {
    // Scenario A: Very Fast & Clean Player
    scenario = 'fast';
    const speedFactor = Math.min(1, (0.65 - blendedRatio) / 0.4);
    deltaScore = Math.round(7 + speedFactor * 8); // +7 to +15
    ratingDelta = Math.round(35 + speedFactor * 40);
  } else if (blendedRatio <= 1.12) {
    // Scenario B: Average / On-Pace Player
    scenario = 'average';
    deltaScore = blendedRatio < 0.9 ? 5 : 3;
    ratingDelta = 18;
  } else {
    // Scenario C: Slow / Struggling Player
    scenario = 'slow';
    const slowness = Math.min(1, (blendedRatio - 1.12) / 0.6);
    deltaScore = -Math.round(2 + slowness * 5); // -2 to -7
    ratingDelta = -Math.round(10 + slowness * 15);
  }

  const nextScore = Math.max(
    18,
    Math.min(100, Math.round(profile.adaptiveDifficultyScore + deltaScore))
  );
  const nextRating = Math.max(600, Math.round(profile.playerSkillRating + ratingDelta));
  const bestSolvingTimeSec =
    profile.bestSolvingTimeSec === null
      ? safeTime
      : Math.min(profile.bestSolvingTimeSec, safeTime);

  return {
    recentRecords,
    recentSolvingTimes,
    avgSolvingSpeedSecPerArrow,
    adaptiveDifficultyScore: nextScore,
    bestSolvingTimeSec,
    recentFailureCount: Math.max(0, profile.recentFailureCount - 1),
    playerSkillRating: nextRating,
    lastScenario: scenario,
  };
}

/**
 * Applies a fair, anti-frustration difficulty cushion when the player fails a level
 * without resetting their overall skill profile.
 */
export function recordAdaptiveFailure(profile: AdaptiveSkillProfile): AdaptiveSkillProfile {
  const nextFailures = profile.recentFailureCount + 1;
  const cushion = nextFailures >= 2 ? 6 : 3;
  return {
    ...profile,
    recentFailureCount: nextFailures,
    adaptiveDifficultyScore: Math.max(18, profile.adaptiveDifficultyScore - cushion),
    playerSkillRating: Math.max(600, profile.playerSkillRating - 12),
    lastScenario: 'slow',
  };
}
