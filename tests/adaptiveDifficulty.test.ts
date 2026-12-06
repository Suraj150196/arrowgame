import { describe, expect, it } from 'vitest';
import {
  createInitialSkillProfile,
  evaluateAndAdaptSkillProfile,
  recordAdaptiveFailure,
} from '../src/engine/adaptiveDifficulty';
import { validateLevelGeometry } from '../src/engine/grid';
import { generateProceduralLevel } from '../src/engine/levelGenerator';
import { solveLevel } from '../src/engine/solver';

describe('Intelligent Adaptive Difficulty System', () => {
  it('1. Very fast player receives significantly harder next-level puzzles', () => {
    let profile = createInitialSkillProfile();
    const lv1 = generateProceduralLevel(1, undefined, profile);
    const initialScore = profile.adaptiveDifficultyScore;

    // Solve in 12s when estimatedSolveSec is ~35s+, 0 mistakes, 0 hints
    profile = evaluateAndAdaptSkillProfile(profile, {
      levelId: 1,
      timeTakenSec: 12,
      timeLimitSec: lv1.timeLimitSec ?? 45,
      estimatedSolveSec: lv1.estimatedSolveSec ?? 35,
      arrowsRemoved: lv1.arrows.length,
      moves: lv1.arrows.length,
      mistakes: 0,
      hintsUsed: 0,
      undoCount: 0,
      remainingTimeSec: (lv1.timeLimitSec ?? 45) - 12,
      complexityScore: lv1.complexity?.difficultyScore ?? 28,
    });

    expect(profile.lastScenario).toBe('fast');
    expect(profile.adaptiveDifficultyScore).toBeGreaterThanOrEqual(initialScore + 7);

    const lv2 = generateProceduralLevel(2, undefined, profile);
    expect(validateLevelGeometry(lv2).valid).toBe(true);
    expect(solveLevel(lv2).solvable).toBe(true);
    expect(lv2.arrows.length).toBeGreaterThan(lv1.arrows.length);
  });

  it('2. Average player receives moderately harder puzzles', () => {
    let profile = createInitialSkillProfile();
    const lv1 = generateProceduralLevel(1, undefined, profile);
    const est = lv1.estimatedSolveSec ?? 35;
    const initialScore = profile.adaptiveDifficultyScore;

    profile = evaluateAndAdaptSkillProfile(profile, {
      levelId: 1,
      timeTakenSec: Math.round(est * 0.92),
      timeLimitSec: lv1.timeLimitSec ?? 45,
      estimatedSolveSec: est,
      arrowsRemoved: lv1.arrows.length,
      moves: lv1.arrows.length,
      mistakes: 0,
      hintsUsed: 0,
      undoCount: 0,
      remainingTimeSec: 10,
      complexityScore: lv1.complexity?.difficultyScore ?? 28,
    });

    expect(profile.lastScenario).toBe('average');
    expect(profile.adaptiveDifficultyScore).toBeGreaterThan(initialScore);
    expect(profile.adaptiveDifficultyScore).toBeLessThanOrEqual(initialScore + 6);
  });

  it('3 & 5. Slow / struggling player receives manageable puzzles and never gets trapped', () => {
    let profile = createInitialSkillProfile();
    profile.adaptiveDifficultyScore = 50;

    // Slow completion with mistakes and hints
    profile = evaluateAndAdaptSkillProfile(profile, {
      levelId: 5,
      timeTakenSec: 80,
      timeLimitSec: 90,
      estimatedSolveSec: 45,
      arrowsRemoved: 30,
      moves: 36,
      mistakes: 2,
      hintsUsed: 2,
      undoCount: 3,
      remainingTimeSec: 10,
      complexityScore: 50,
    });

    expect(profile.lastScenario).toBe('slow');
    expect(profile.adaptiveDifficultyScore).toBeLessThan(50);

    // Failures cushion difficulty fairly without dropping below floor
    profile = recordAdaptiveFailure(profile);
    profile = recordAdaptiveFailure(profile);
    expect(profile.recentFailureCount).toBe(2);
    expect(profile.adaptiveDifficultyScore).toBeGreaterThanOrEqual(18);

    const recoveryLevel = generateProceduralLevel(6, undefined, profile);
    expect(validateLevelGeometry(recoveryLevel).valid).toBe(true);
    expect(solveLevel(recoveryLevel).solvable).toBe(true);
    expect(recoveryLevel.timeLimitSec).toBeGreaterThanOrEqual(30);
  });

  it('4. Improving player over time encounters increasingly difficult puzzles', () => {
    let profile = createInitialSkillProfile();
    const scores: number[] = [profile.adaptiveDifficultyScore];

    for (let lv = 1; lv <= 5; lv++) {
      const level = generateProceduralLevel(lv, undefined, profile);
      const est = level.estimatedSolveSec ?? 35;
      profile = evaluateAndAdaptSkillProfile(profile, {
        levelId: lv,
        timeTakenSec: Math.max(8, Math.round(est * 0.45)),
        timeLimitSec: level.timeLimitSec ?? 45,
        estimatedSolveSec: est,
        arrowsRemoved: level.arrows.length,
        moves: level.arrows.length,
        mistakes: 0,
        hintsUsed: 0,
        undoCount: 0,
        remainingTimeSec: 20,
        complexityScore: level.complexity?.difficultyScore ?? 30,
      });
      scores.push(profile.adaptiveDifficultyScore);
    }

    expect(scores[scores.length - 1]).toBeGreaterThan(scores[0] + 25);
    expect(profile.recentRecords.length).toBe(5);
    expect(profile.recentSolvingTimes.length).toBe(5);
  });

  it('6 & 7. Every generated puzzle has a verified solution and synchronized timer', () => {
    const profile = createInitialSkillProfile();
    profile.adaptiveDifficultyScore = 75;
    const seen = new Set<string>();

    for (let id = 1; id <= 4; id++) {
      const level = generateProceduralLevel(id, seen, profile);
      expect(validateLevelGeometry(level).valid).toBe(true);
      expect(solveLevel(level).solvable).toBe(true);
      expect(level.complexity).toBeDefined();
      expect(level.estimatedSolveSec).toBeGreaterThanOrEqual(18);
      expect(level.timeLimitSec).toBeGreaterThanOrEqual(30);
      expect(level.timeLimitSec).toBeLessThanOrEqual(150);
    }
    expect(seen.size).toBe(4);
  });
});
