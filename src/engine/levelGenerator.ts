import {
  ALL_DIRECTIONS,
  DIRECTION_VECTORS,
  buildOccupancyMap,
  isInsideBoard,
  pointKey,
  validateArrowMove,
  validateLevelGeometry,
} from './grid';
import { solveLevel } from './solver';
import { ArrowDef, DifficultyTier, Direction, LevelDef, Point } from './types';

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export interface LevelDifficultySpec {
  levelId: number;
  chapter: number;
  difficulty: DifficultyTier;
  cols: number;
  rows: number;
  minLen: number;
  maxLen: number;
  turnBias: number;
  secPerArrow: number;
}

export function getDifficultyForLevel(levelId: number): DifficultyTier {
  if (levelId <= 5) return 'Beginner';
  if (levelId <= 15) return 'Easy';
  if (levelId <= 30) return 'Normal';
  if (levelId <= 50) return 'Medium';
  if (levelId <= 75) return 'Hard';
  if (levelId <= 100) return 'Very Hard';
  if (levelId <= 150) return 'Expert';
  if (levelId <= 200) return 'Master';
  return 'Extreme';
}

export function getSpecForLevel(levelId: number): LevelDifficultySpec {
  const difficulty = getDifficultyForLevel(levelId);
  const chapter = Math.min(5, Math.ceil(levelId / 100));

  // Increase grid dimensions on every level (alternating cols/rows +1) up to 42x44
  const step = Math.max(0, levelId - 1);
  const cols = Math.min(42, 8 + Math.ceil(step / 2));
  const rows = Math.min(44, 9 + Math.floor(step / 2));
  const minLen = Math.min(8, 4 + Math.floor(step / 15));
  const maxLen = Math.min(44, 10 + Math.floor(step * 0.45));
  const turnBias = Math.min(0.48, 0.22 + step * 0.002);
  const secPerArrow = 1;

  return {
    levelId,
    chapter,
    difficulty,
    cols,
    rows,
    minLen,
    maxLen,
    turnBias,
    secPerArrow,
  };
}

/**
 * Grows a sleek, nested corridor arrow backward from `head`.
 * Uses straight-run momentum + adjacency/self-coiling hugging so arrows wrap
 * tightly inside and around each other with minimal empty gaps.
 */
function growNestedCorridorArrow(
  head: Point,
  direction: Direction,
  targetLen: number,
  cols: number,
  rows: number,
  occupied: Set<string>,
  turnBias: number,
  rng: () => number
): Point[] | null {
  const vec = DIRECTION_VECTORS[direction];
  const neck: Point = { x: head.x - vec.x, y: head.y - vec.y };

  if (occupied.has(pointKey(head))) return null;
  if (!isInsideBoard(neck, cols, rows) || occupied.has(pointKey(neck))) return null;

  // Cells strictly in front of head along exit direction must stay clear of self
  const selfRay = new Set<string>();
  let s = 1;
  while (true) {
    const rx = head.x + vec.x * s;
    const ry = head.y + vec.y * s;
    if (!isInsideBoard({ x: rx, y: ry }, cols, rows)) break;
    selfRay.add(`${rx},${ry}`);
    s++;
  }

  const headToTail: Point[] = [head, neck];
  const used = new Set<string>([pointKey(head), pointKey(neck)]);
  let prevDelta: Point = { x: -vec.x, y: -vec.y };
  let straightRun = 1;

  while (headToTail.length < targetLen) {
    const curr = headToTail[headToTail.length - 1];
    const neighbors: Array<{ pt: Point; delta: Point; isTurn: boolean; weight: number }> = [];

    for (const d of ALL_DIRECTIONS) {
      const dv = DIRECTION_VECTORS[d];
      const next = { x: curr.x + dv.x, y: curr.y + dv.y };
      const k = pointKey(next);
      if (!isInsideBoard(next, cols, rows)) continue;
      if (occupied.has(k) || used.has(k) || selfRay.has(k)) continue;

      const isTurn = dv.x !== prevDelta.x || dv.y !== prevDelta.y;
      let baseW: number;
      if (!isTurn) {
        baseW = straightRun < 2 ? 15 : straightRun < 5 ? 6.5 : 2.2;
      } else {
        baseW = straightRun < 2 ? 0.3 : 2.5 * (0.7 + turnBias);
      }

      // Strongly hug existing arrows, board edges, and own prior segments (nested U-bends)
      let adjHug = 0;
      for (const ad of ALL_DIRECTIONS) {
        const av = DIRECTION_VECTORS[ad];
        const ax = next.x + av.x;
        const ay = next.y + av.y;
        if (!isInsideBoard({ x: ax, y: ay }, cols, rows)) {
          adjHug += 0.9;
        } else if (occupied.has(`${ax},${ay}`)) {
          adjHug += 2.6;
        } else if (used.has(`${ax},${ay}`) && (ax !== curr.x || ay !== curr.y)) {
          adjHug += 1.6;
        }
      }

      neighbors.push({ pt: next, delta: dv, isTurn, weight: baseW * (1 + adjHug * 1.9) });
    }

    if (neighbors.length === 0) break;

    const totalW = neighbors.reduce((sum, n) => sum + n.weight, 0);
    let r = rng() * totalW;
    let chosen = neighbors[0];
    for (const n of neighbors) {
      r -= n.weight;
      if (r <= 0) {
        chosen = n;
        break;
      }
    }

    headToTail.push(chosen.pt);
    used.add(pointKey(chosen.pt));
    straightRun = chosen.isTurn ? 1 : straightRun + 1;
    prevDelta = chosen.delta;
  }

  if (headToTail.length < 2) return null;
  return headToTail.reverse();
}

export function getLevelSignature(level: LevelDef): string {
  return level.arrows
    .map((a) => `${a.direction}:${a.cells.map((c) => `${c.x},${c.y}`).join('|')}`)
    .sort()
    .join('/');
}

export function computeLevelTimeLimit(
  spec: LevelDifficultySpec,
  arrowCount: number,
  branchingChoices: number
): number {
  if (spec.levelId <= 15) return 30;
  // Challenging, complexity-scaled timer for larger/nested boards (30s..120s)
  const complexityTime = Math.round(
    26 + arrowCount * 0.55 + Math.min(25, branchingChoices * 0.25)
  );
  return Math.max(30, Math.min(120, complexityTime));
}

/**
 * Generates a unique, densely packed, nested, solver-verified Arrow Escape level
 * for any level ID (1 .. Infinity).
 */
export function generateProceduralLevel(
  levelId: number,
  seenSignatures?: Set<string>
): LevelDef {
  const spec = getSpecForLevel(levelId);
  const rng = createRng((levelId * 2654435761) ^ 0x9e3779b9);

  let bestLevel: LevelDef | null = null;
  let bestFill = -1;

  for (let attempt = 0; attempt < 60; attempt++) {
    const { cols, rows } = spec;
    const obstacles: Point[] = [];
    const placedArrows: ArrowDef[] = [];
    const occupied = new Set<string>();
    const map = buildOccupancyMap([], obstacles);
    const rayCounts = new Map<string, number>();

    const emptyPool: Point[] = [];
    for (let ry = 0; ry < rows; ry++) {
      for (let rx = 0; rx < cols; rx++) {
        emptyPool.push({ x: rx, y: ry });
      }
    }

    // Pass 1: Seed primary long nested corridor arrows with high dependency interlocking
    const seedAttempts = Math.round((cols * rows) / 14);
    for (let i = 0; i < seedAttempts; i++) {
      let bestArrow: ArrowDef | null = null;
      let bestScore = -1;

      const candidateTries = 7;
      let tried = 0;
      let guard = 0;
      while (tried < candidateTries && guard < 20 && emptyPool.length > 0) {
        guard++;
        const idx = Math.floor(rng() * emptyPool.length);
        const head = emptyPool[idx];
        if (occupied.has(pointKey(head))) {
          emptyPool[idx] = emptyPool[emptyPool.length - 1];
          emptyPool.pop();
          continue;
        }
        tried++;

        const direction = pick(rng, ALL_DIRECTIONS);
        const targetLen = randInt(rng, spec.minLen, spec.maxLen);
        const cells = growNestedCorridorArrow(
          head,
          direction,
          targetLen,
          cols,
          rows,
          occupied,
          spec.turnBias,
          rng
        );
        if (!cells) continue;

        const candidate: ArrowDef = {
          id: `a_${placedArrows.length + 1}`,
          direction,
          cells,
          colorIndex: (placedArrows.length + levelId) % 8,
        };

        const check = validateArrowMove(candidate, placedArrows, obstacles, cols, rows, map);
        if (!check.canExit) continue;

        let blocksCount = 0;
        for (const c of cells) {
          blocksCount += rayCounts.get(pointKey(c)) ?? 0;
        }
        const centerX = (cols - 1) / 2;
        const centerY = (rows - 1) / 2;
        const centerDist = Math.abs(head.x - centerX) + Math.abs(head.y - centerY);
        const maxDist = centerX + centerY || 1;
        const innerBonus = (1 - centerDist / maxDist) * 8;
        const score = blocksCount * 16 + cells.length * 1.8 + innerBonus + rng() * 0.5;
        if (score > bestScore) {
          bestScore = score;
          bestArrow = candidate;
        }
      }

      if (bestArrow) {
        placedArrows.push(bestArrow);
        for (const c of bestArrow.cells) {
          const k = pointKey(c);
          occupied.add(k);
          map.set(k, bestArrow.id);
        }
        const pv = DIRECTION_VECTORS[bestArrow.direction];
        const ph = bestArrow.cells[bestArrow.cells.length - 1];
        let step = 1;
        while (true) {
          const nx = ph.x + pv.x * step;
          const ny = ph.y + pv.y * step;
          if (!isInsideBoard({ x: nx, y: ny }, cols, rows)) break;
          const rk = `${nx},${ny}`;
          rayCounts.set(rk, (rayCounts.get(rk) ?? 0) + 1);
          step++;
        }
      }
    }

    // Pass 2, 3 & 4: Dense Gap-Filler across remaining empty cells so the entire grid is filled
    for (const [minL, maxL] of [
      [4, spec.maxLen],
      [2, 7],
      [2, 4],
    ] as const) {
      const remainingEmpty: Point[] = [];
      for (let ry = 0; ry < rows; ry++) {
        for (let rx = 0; rx < cols; rx++) {
          if (!occupied.has(`${rx},${ry}`)) remainingEmpty.push({ x: rx, y: ry });
        }
      }
      for (let k = remainingEmpty.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [remainingEmpty[k], remainingEmpty[j]] = [remainingEmpty[j], remainingEmpty[k]];
      }

      for (const head of remainingEmpty) {
        if (occupied.has(pointKey(head))) continue;
        const dirs = [...ALL_DIRECTIONS];
        for (let k = dirs.length - 1; k > 0; k--) {
          const j = Math.floor(rng() * (k + 1));
          [dirs[k], dirs[j]] = [dirs[j], dirs[k]];
        }

        for (const direction of dirs) {
          const targetLen = randInt(rng, minL, Math.max(minL, maxL));
          const cells = growNestedCorridorArrow(
            head,
            direction,
            targetLen,
            cols,
            rows,
            occupied,
            spec.turnBias,
            rng
          );
          if (!cells || cells.length < minL) continue;

          const candidate: ArrowDef = {
            id: `a_${placedArrows.length + 1}`,
            direction,
            cells,
            colorIndex: (placedArrows.length + levelId) % 8,
          };
          const check = validateArrowMove(candidate, placedArrows, obstacles, cols, rows, map);
          if (!check.canExit) continue;

          placedArrows.push(candidate);
          for (const c of cells) {
            occupied.add(pointKey(c));
            map.set(pointKey(c), candidate.id);
          }
          break;
        }
      }
    }

    if (placedArrows.length < 4) continue;

    // Shuffle arrow IDs so order doesn't leak solution
    const shuffled = [...placedArrows];
    for (let k = shuffled.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [shuffled[k], shuffled[j]] = [shuffled[j], shuffled[k]];
    }
    shuffled.forEach((a, idx) => {
      a.id = `arrow_${idx + 1}`;
    });

    const level: LevelDef = {
      id: levelId,
      chapter: spec.chapter,
      difficulty: spec.difficulty,
      cols,
      rows,
      parMoves: shuffled.length,
      arrows: shuffled,
      obstacles,
    };

    const geom = validateLevelGeometry(level);
    if (!geom.valid) continue;

    const sig = getLevelSignature(level);
    if (seenSignatures?.has(sig)) continue;

    const solved = solveLevel(level);
    if (!solved.solvable) continue;

    level.timeLimitSec = computeLevelTimeLimit(
      spec,
      shuffled.length,
      solved.branchingChoices
    );

    const occupiedCount = shuffled.reduce((s, a) => s + a.cells.length, 0);
    const fillRatio = occupiedCount / (cols * rows);
    if (fillRatio > bestFill) {
      bestFill = fillRatio;
      bestLevel = level;
    }

    if (fillRatio >= 0.75 || attempt >= 3) {
      const chosen = bestLevel ?? level;
      seenSignatures?.add(getLevelSignature(chosen));
      return chosen;
    }
  }

  if (bestLevel) {
    seenSignatures?.add(getLevelSignature(bestLevel));
    return bestLevel;
  }

  throw new Error(`Failed to generate valid procedural level ${levelId}`);
}
