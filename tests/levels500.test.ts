import { describe, expect, it } from 'vitest';
import levelsData from '../src/data/levels.json';
import solutionsData from '../src/data/solutions.json';
import { GameSession } from '../src/engine/gameSession';
import { validateLevelGeometry } from '../src/engine/grid';
import { solveLevel } from '../src/engine/solver';
import { LevelDef, LevelSolution } from '../src/engine/types';

const levels = levelsData as LevelDef[];
const solutions = solutionsData as LevelSolution[];

describe('500 Verified Levels Suite', () => {
  it('contains exactly 500 levels across 5 chapters of 100 levels each', () => {
    expect(levels.length).toBe(500);
    expect(solutions.length).toBe(500);
    for (let ch = 1; ch <= 5; ch++) {
      const chLevels = levels.filter((l) => l.chapter === ch);
      expect(chLevels.length).toBe(100);
      expect(chLevels[0].id).toBe((ch - 1) * 100 + 1);
      expect(chLevels[99].id).toBe(ch * 100);
    }
  });

  it('has unique puzzle arrangements across all generated levels', () => {
    const signatures = new Set<string>();
    for (const level of levels) {
      const obs = level.obstacles.map((o) => `${o.x},${o.y}`).sort().join(';');
      const arr = level.arrows
        .map((a) => `${a.direction}:${a.cells.map((c) => `${c.x},${c.y}`).join('|')}`)
        .sort()
        .join('/');
      signatures.add(`${level.cols}x${level.rows}#${obs}#${arr}`);
    }
    expect(signatures.size).toBe(levels.length);
  });

  it('progresses in difficulty across chapters when multiple chapters are present', () => {
    const avgComplexity = (ch: number) => {
      const list = levels.filter((l) => l.chapter === ch);
      return (
        list.reduce(
          (s, l) =>
            s +
            l.arrows.reduce((ac, a) => ac + a.cells.length, 0) +
            l.obstacles.length * 15,
          0
        ) / list.length
      );
    };

    expect(avgComplexity(1)).toBeLessThan(avgComplexity(2));
    expect(avgComplexity(2)).toBeLessThan(avgComplexity(3));
    expect(avgComplexity(3)).toBeLessThan(avgComplexity(4));
    expect(avgComplexity(4)).toBeLessThan(avgComplexity(5));
  });

  it('validates geometry, solver, and full replay of stored solutions for ALL generated levels', () => {
    for (let i = 0; i < levels.length; i++) {
      const level = levels[i];
      const solution = solutions[i];

      expect(solution.levelId).toBe(level.id);

      const geom = validateLevelGeometry(level);
      expect(geom.valid, `Level ${level.id} geometry invalid: ${geom.reason}`).toBe(true);

      const solved = solveLevel(level);
      expect(solved.solvable, `Level ${level.id} is not solvable`).toBe(true);

      // Replay the stored solution through GameSession end-to-end
      const session = new GameSession(level);
      for (const arrowId of solution.moves) {
        const move = session.attemptMove(arrowId);
        expect(move.success, `Level ${level.id} solution move ${arrowId} failed`).toBe(true);
      }
      expect(session.isCompleted(), `Level ${level.id} did not complete after solution`).toBe(true);
    }
  }, 60_000);
});
