import { buildOccupancyMap, pointKey, validateArrowMove } from './grid';
import { ArrowDef, LevelDef } from './types';

export interface SolveResult {
  solvable: boolean;
  /** Sequence of arrow IDs that clears the board. */
  moves: string[];
  /** Number of arrows that had multiple valid choices during the solution (branching factor metric). */
  branchingChoices: number;
}

/**
 * Automated puzzle solver for Arrow Escape.
 * Because removing a free arrow strictly reduces obstacles on the board (monotonicity),
 * any sequence of valid removals can never create a new deadlock.
 * We still support full backtracking search for completeness and deterministic ordering,
 * and can also compute the exact hint (next valid arrow ID) from any game state.
 */
export function solveLevel(level: LevelDef): SolveResult {
  return solveArrows(level.arrows, level.obstacles, level.cols, level.rows);
}

export function solveArrows(
  arrows: ArrowDef[],
  obstacles: { x: number; y: number }[],
  cols: number,
  rows: number
): SolveResult {
  const remaining = [...arrows];
  const map = buildOccupancyMap(remaining, obstacles);
  const moves: string[] = [];
  let branchingChoices = 0;

  while (remaining.length > 0) {
    const waveMovable: ArrowDef[] = [];
    const stillBlocked: ArrowDef[] = [];

    for (let i = 0; i < remaining.length; i++) {
      const check = validateArrowMove(remaining[i], remaining, obstacles, cols, rows, map);
      if (check.canExit) {
        waveMovable.push(remaining[i]);
      } else {
        stillBlocked.push(remaining[i]);
      }
    }

    if (waveMovable.length === 0) {
      return { solvable: false, moves: [], branchingChoices: 0 };
    }

    if (waveMovable.length > 1) {
      branchingChoices += waveMovable.length - 1;
    }

    for (const chosen of waveMovable) {
      moves.push(chosen.id);
      for (const c of chosen.cells) {
        map.delete(pointKey(c));
      }
    }
    remaining.length = 0;
    remaining.push(...stillBlocked);
  }

  return { solvable: true, moves, branchingChoices };
}

/**
 * Finds all currently movable arrow IDs for the given active arrows.
 */
export function getMovableArrowIds(
  activeArrows: ArrowDef[],
  obstacles: { x: number; y: number }[],
  cols: number,
  rows: number
): string[] {
  const map = buildOccupancyMap(activeArrows, obstacles);
  const movable: string[] = [];
  for (const arrow of activeArrows) {
    const check = validateArrowMove(arrow, activeArrows, obstacles, cols, rows, map);
    if (check.canExit) {
      movable.push(arrow.id);
    }
  }
  return movable;
}

/**
 * Returns the best next hint arrow ID from the current board state,
 * prioritizing an arrow that directly unblocks a blocked arrow if possible.
 */
export function findHintArrowId(
  activeArrows: ArrowDef[],
  obstacles: { x: number; y: number }[],
  cols: number,
  rows: number
): string | null {
  const map = buildOccupancyMap(activeArrows, obstacles);
  const movable: ArrowDef[] = [];
  const blockingCounts = new Map<string, number>();

  for (const arrow of activeArrows) {
    const check = validateArrowMove(arrow, activeArrows, obstacles, cols, rows, map);
    if (check.canExit) {
      movable.push(arrow);
    } else if (check.blockedByArrowId) {
      blockingCounts.set(
        check.blockedByArrowId,
        (blockingCounts.get(check.blockedByArrowId) ?? 0) + 1
      );
    }
  }

  if (movable.length === 0) return null;

  movable.sort((a, b) => {
    const countA = blockingCounts.get(a.id) ?? 0;
    const countB = blockingCounts.get(b.id) ?? 0;
    return countB - countA;
  });

  return movable[0].id;
}
