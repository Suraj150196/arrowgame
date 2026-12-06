import { describe, expect, it } from 'vitest';
import { validateLevelGeometry } from '../src/engine/grid';
import { generateProceduralLevel, getDifficultyForLevel } from '../src/engine/levelGenerator';
import { solveLevel } from '../src/engine/solver';

describe('Infinite Procedural Nested Level Generator', () => {
  it('assigns progressive difficulty tiers accurately up to 201+', () => {
    expect(getDifficultyForLevel(1)).toBe('Beginner');
    expect(getDifficultyForLevel(5)).toBe('Beginner');
    expect(getDifficultyForLevel(6)).toBe('Easy');
    expect(getDifficultyForLevel(16)).toBe('Normal');
    expect(getDifficultyForLevel(31)).toBe('Medium');
    expect(getDifficultyForLevel(51)).toBe('Hard');
    expect(getDifficultyForLevel(76)).toBe('Very Hard');
    expect(getDifficultyForLevel(101)).toBe('Expert');
    expect(getDifficultyForLevel(151)).toBe('Master');
    expect(getDifficultyForLevel(201)).toBe('Extreme');
    expect(getDifficultyForLevel(500)).toBe('Extreme');
  });

  it('generates dense, unique, valid, and solvable levels across all tiers', () => {
    const sampleIds = [1, 3, 8, 20, 40, 65, 90, 125, 175, 225];
    const seen = new Set<string>();

    for (const id of sampleIds) {
      const level = generateProceduralLevel(id, seen);
      expect(level.id).toBe(id);
      if (id <= 15) {
        expect(level.timeLimitSec).toBe(30);
      } else {
        expect(level.timeLimitSec).toBeGreaterThanOrEqual(30);
        expect(level.timeLimitSec).toBeLessThanOrEqual(120);
      }
      expect(validateLevelGeometry(level).valid).toBe(true);

      const solved = solveLevel(level);
      expect(solved.solvable).toBe(true);
      expect(solved.moves.length).toBe(level.arrows.length);

      // Verify dense grid coverage (minimal empty space)
      const totalCells = level.cols * level.rows;
      const occupiedCells = level.arrows.reduce((sum, a) => sum + a.cells.length, 0);
      expect(occupiedCells / totalCells).toBeGreaterThan(0.6);
    }

    expect(seen.size).toBe(sampleIds.length);
  });
});
