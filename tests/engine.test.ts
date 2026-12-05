import { describe, expect, it } from 'vitest';
import { GameSession } from '../src/engine/gameSession';
import { validateArrowMove, validateLevelGeometry } from '../src/engine/grid';
import { solveLevel } from '../src/engine/solver';
import { LevelDef } from '../src/engine/types';

function makeTestLevel(): LevelDef {
  return {
    id: 999,
    chapter: 1,
    difficulty: 'Beginner',
    cols: 4,
    rows: 4,
    parMoves: 3,
    obstacles: [{ x: 2, y: 2 }],
    arrows: [
      {
        id: 'a1',
        direction: 'RIGHT',
        cells: [{ x: 0, y: 1 }, { x: 1, y: 1 }],
        colorIndex: 0,
      },
      {
        id: 'a2',
        direction: 'UP',
        cells: [{ x: 2, y: 1 }],
        colorIndex: 1,
      },
      {
        id: 'a3',
        direction: 'RIGHT',
        cells: [{ x: 1, y: 2 }],
        colorIndex: 2,
      },
    ],
  };
}

describe('Core Arrow Escape Engine', () => {
  it('validates level geometry and rejects overlaps', () => {
    const level = makeTestLevel();
    expect(validateLevelGeometry(level).valid).toBe(true);

    const overlapping: LevelDef = {
      ...level,
      arrows: [
        ...level.arrows,
        {
          id: 'bad',
          direction: 'LEFT',
          cells: [{ x: 2, y: 1 }],
          colorIndex: 3,
        },
      ],
    };
    expect(validateLevelGeometry(overlapping).valid).toBe(false);
  });

  it('detects blocked paths from arrows and obstacles accurately', () => {
    const level = makeTestLevel();
    // a1 (RIGHT at y=1, x=0..1) is blocked by a2 at (2,1)
    const v1 = validateArrowMove(level.arrows[0], level.arrows, level.obstacles, 4, 4);
    expect(v1.canExit).toBe(false);
    expect(v1.blockedByArrowId).toBe('a2');

    // a2 (UP at 2,1) has a clear path to top edge
    const v2 = validateArrowMove(level.arrows[1], level.arrows, level.obstacles, 4, 4);
    expect(v2.canExit).toBe(true);

    // a3 (RIGHT at 1,2) is permanently blocked by obstacle at (2,2)
    const v3 = validateArrowMove(level.arrows[2], level.arrows, level.obstacles, 4, 4);
    expect(v3.canExit).toBe(false);
    expect(v3.blockedByObstacle).toEqual({ x: 2, y: 2 });
  });

  it('handles legal moves, illegal moves, undo, hints, and completion', () => {
    const level: LevelDef = {
      id: 1,
      chapter: 1,
      difficulty: 'Beginner',
      cols: 4,
      rows: 4,
      parMoves: 2,
      obstacles: [],
      arrows: [
        {
          id: 'a1',
          direction: 'RIGHT',
          cells: [{ x: 0, y: 1 }, { x: 1, y: 1 }],
          colorIndex: 0,
        },
        {
          id: 'a2',
          direction: 'UP',
          cells: [{ x: 2, y: 1 }],
          colorIndex: 1,
        },
      ],
    };

    const session = new GameSession(level);

    // Illegal move: a1 is blocked by a2
    const blockedMove = session.attemptMove('a1');
    expect(blockedMove.success).toBe(false);
    expect(session.getMistakes()).toBe(1);
    expect(session.getRemainingCount()).toBe(2);

    // Hint must identify a2 (the only movable arrow)
    expect(session.getHint(false)).toBe('a2');

    // Legal move: remove a2
    const legal1 = session.attemptMove('a2');
    expect(legal1.success).toBe(true);
    expect(legal1.completed).toBe(false);
    expect(session.getRemainingCount()).toBe(1);

    // Undo restores exact previous state
    const restored = session.undo();
    expect(restored).not.toBeNull();
    expect(session.getRemainingCount()).toBe(2);
    expect(session.getMoves()).toBe(1);

    // Complete level
    expect(session.attemptMove('a2').success).toBe(true);
    const finalMove = session.attemptMove('a1');
    expect(finalMove.success).toBe(true);
    expect(finalMove.completed).toBe(true);
    expect(session.isCompleted()).toBe(true);
    expect(session.getProgressPercent()).toBe(100);
  });

  it('solves solvable levels and detects unsolvable deadlocks', () => {
    const solvableLevel: LevelDef = {
      id: 10,
      chapter: 1,
      difficulty: 'Beginner',
      cols: 4,
      rows: 4,
      parMoves: 2,
      obstacles: [],
      arrows: [
        { id: 'a1', direction: 'RIGHT', cells: [{ x: 0, y: 1 }], colorIndex: 0 },
        { id: 'a2', direction: 'UP', cells: [{ x: 2, y: 1 }], colorIndex: 1 },
      ],
    };
    const res = solveLevel(solvableLevel);
    expect(res.solvable).toBe(true);
    expect(res.moves).toEqual(['a2', 'a1']);

    // Deadlock: two arrows pointing into each other
    const deadlock: LevelDef = {
      ...solvableLevel,
      arrows: [
        { id: 'a1', direction: 'RIGHT', cells: [{ x: 1, y: 1 }], colorIndex: 0 },
        { id: 'a2', direction: 'LEFT', cells: [{ x: 2, y: 1 }], colorIndex: 1 },
      ],
    };
    expect(solveLevel(deadlock).solvable).toBe(false);
  });
});
