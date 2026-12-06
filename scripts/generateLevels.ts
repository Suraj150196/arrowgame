import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  ALL_DIRECTIONS,
  DIRECTION_VECTORS,
  buildOccupancyMap,
  isInsideBoard,
  pointKey,
  validateArrowMove,
  validateLevelGeometry,
} from '../src/engine/grid';
import { solveLevel } from '../src/engine/solver';
import { ArrowDef, DifficultyTier, Direction, LevelDef, LevelSolution, Point } from '../src/engine/types';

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

interface ChapterSpec {
  chapter: number;
  difficulty: DifficultyTier;
  minCols: number;
  maxCols: number;
  minRows: number;
  maxRows: number;
  minArrows: number;
  maxArrows: number;
  minLen: number;
  maxLen: number;
  minObstacles: number;
  maxObstacles: number;
}

function getSpecForLevel(levelId: number): ChapterSpec {
  const chapter = Math.ceil(levelId / 100);
  const difficulty: DifficultyTier =
    chapter === 1
      ? 'Beginner'
      : chapter === 2
      ? 'Easy'
      : chapter === 3
      ? 'Medium'
      : chapter === 4
      ? 'Hard'
      : 'Expert';

  // Grid starts at 18x18 on Level 1 and increases +1 per level up to 50x50 max
  const gridSize = Math.min(50, 17 + levelId);
  const globalProg = (levelId - 1) / 499;
  const minObs = levelId <= 3 ? 0 : Math.min(8, Math.floor((levelId - 1) / 4));

  return {
    chapter,
    difficulty,
    minCols: gridSize,
    maxCols: gridSize,
    minRows: gridSize,
    maxRows: gridSize,
    minArrows: Math.round((gridSize * gridSize) / 14),
    maxArrows: Math.round((gridSize * gridSize) / 9),
    minLen: 6 + Math.floor(globalProg * 5),
    maxLen: Math.round(18 + globalProg * 20 + Math.min(14, levelId)),
    minObstacles: minObs,
    maxObstacles: minObs,
  };
}

/**
 * Grows an intertwined, sleek corridor-hugging tube backward from `head`.
 * Uses straight-run momentum + adjacency hugging so arrows nest and wrap
 * tightly around each other in clean L/U/spiral corridors without 1-cell stairs.
 */
function growWindingTube(
  head: Point,
  direction: Direction,
  targetLen: number,
  cols: number,
  rows: number,
  occupied: Set<string>,
  rng: () => number
): Point[] | null {
  const vec = DIRECTION_VECTORS[direction];
  const neck: Point = { x: head.x - vec.x, y: head.y - vec.y };

  if (occupied.has(pointKey(head))) return null;
  if (!isInsideBoard(neck, cols, rows) || occupied.has(pointKey(neck))) return null;

  // Cells strictly in front of head along direction must stay clear of self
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
      // Momentum: favor straight segments of 2..5 cells, then allow crisp 90° turns
      let baseW: number;
      if (!isTurn) {
        baseW = straightRun < 2 ? 14 : straightRun < 5 ? 6 : 2;
      } else {
        baseW = straightRun < 2 ? 0.35 : 2.2;
      }

      // Intertwine & nest bonus: strongly hug existing arrows and board edges
      let adjHug = 0;
      for (const ad of ALL_DIRECTIONS) {
        const av = DIRECTION_VECTORS[ad];
        const ax = next.x + av.x;
        const ay = next.y + av.y;
        if (!isInsideBoard({ x: ax, y: ay }, cols, rows)) {
          adjHug += 0.8;
        } else if (occupied.has(`${ax},${ay}`)) {
          adjHug += 2.2;
        } else if (used.has(`${ax},${ay}`) && (ax !== curr.x || ay !== curr.y)) {
          // Self-coiling bonus: encourages tight U-bends and nested spirals
          adjHug += 1.4;
        }
      }

      neighbors.push({ pt: next, delta: dv, isTurn, weight: baseW * (1 + adjHug * 1.8) });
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
  // Return ordered tail -> ... -> neck -> head
  return headToTail.reverse();
}

function levelSignature(level: LevelDef): string {
  const obs = level.obstacles
    .map((o) => `${o.x},${o.y}`)
    .sort()
    .join(';');
  const arrows = level.arrows
    .map((a) => `${a.direction}:${a.cells.map((c) => `${c.x},${c.y}`).join('|')}`)
    .sort()
    .join('/');
  return `${level.cols}x${level.rows}#${obs}#${arrows}`;
}

function generateSingleLevel(
  levelId: number,
  rng: () => number,
  seenSignatures: Set<string>
): { level: LevelDef; solution: LevelSolution } {
  const spec = getSpecForLevel(levelId);

  for (let attempt = 0; attempt < 200; attempt++) {
    const cols = randInt(rng, spec.minCols, spec.maxCols);
    const rows = randInt(rng, spec.minRows, spec.maxRows);
    const targetArrows = randInt(rng, spec.minArrows, spec.maxArrows);
    const targetObstacles = randInt(rng, spec.minObstacles, spec.maxObstacles);

    const obstacles: Point[] = [];
    const obsSet = new Set<string>();
    let obsTries = 0;
    while (obstacles.length < targetObstacles && obsTries < 50) {
      obsTries++;
      const ox = randInt(rng, 1, cols - 2);
      const oy = randInt(rng, 1, rows - 2);
      const key = `${ox},${oy}`;
      if (!obsSet.has(key)) {
        obsSet.add(key);
        obstacles.push({ x: ox, y: oy });
      }
    }

    const placedArrows: ArrowDef[] = [];
    const occupied = new Set<string>(obsSet);
    const map = buildOccupancyMap([], obstacles);
    const rayCounts = new Map<string, number>();

    const emptyPool: Point[] = [];
    for (let ry = 0; ry < rows; ry++) {
      for (let rx = 0; rx < cols; rx++) {
        if (!occupied.has(`${rx},${ry}`)) {
          emptyPool.push({ x: rx, y: ry });
        }
      }
    }

    for (let i = 0; i < targetArrows; i++) {
      let bestArrow: ArrowDef | null = null;
      let bestScore = -1;

      const candidateTries = 8;
      let tried = 0;
      let guard = 0;
      while (tried < candidateTries && guard < 24 && emptyPool.length > 0) {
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
        const targetLen = tried > 10 ? randInt(rng, 4, 8) : randInt(rng, spec.minLen, spec.maxLen);

        const cells = growWindingTube(head, direction, targetLen, cols, rows, occupied, rng);
        if (!cells) continue;

        const candidate: ArrowDef = {
          id: `a_${i + 1}`,
          direction,
          cells,
          colorIndex: (i + levelId) % 5,
        };

        const check = validateArrowMove(candidate, placedArrows, obstacles, cols, rows, map);
        if (!check.canExit) continue;

        let blocksCount = 0;
        for (const c of cells) {
          blocksCount += rayCounts.get(pointKey(c)) ?? 0;
        }

        const score = blocksCount * 12 + cells.length * 1.5 + rng() * 0.5;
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
        // Incrementally add this arrow's exit ray to rayCounts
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

    // Dense Fast Gap-Filler: fill remaining pockets across the full grid in 1 pass
    const remainingEmpty = emptyPool.filter((p) => !occupied.has(pointKey(p)));
    for (let k = remainingEmpty.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [remainingEmpty[k], remainingEmpty[j]] = [remainingEmpty[j], remainingEmpty[k]];
    }

    let gapChecked = 0;
    for (const head of remainingEmpty) {
      if (gapChecked++ > 650) break;
      if (occupied.has(pointKey(head))) continue;
      const dirs = [...ALL_DIRECTIONS];
      for (let k = dirs.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [dirs[k], dirs[j]] = [dirs[j], dirs[k]];
      }

      for (const direction of dirs) {
        const targetLen = randInt(rng, 4, spec.maxLen);
        const cells = growWindingTube(head, direction, targetLen, cols, rows, occupied, rng);
        if (!cells) continue;

        const candidate: ArrowDef = {
          id: `a_${placedArrows.length + 1}`,
          direction,
          cells,
          colorIndex: (placedArrows.length + levelId) % 5,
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

    const minRequired = Math.max(4, Math.floor(spec.minArrows * 0.45));
    if (placedArrows.length < minRequired) continue;

    // Shuffle arrow IDs/order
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

    const sig = levelSignature(level);
    if (seenSignatures.has(sig)) continue;

    const solved = solveLevel(level);
    if (!solved.solvable) continue;

    seenSignatures.add(sig);
    return {
      level,
      solution: {
        levelId: level.id,
        moves: solved.moves,
        optimalMoves: solved.moves.length,
      },
    };
  }

  throw new Error(`Failed to generate valid level ${levelId}`);
}

function main() {
  const limitArg = Number(process.argv[2]);
  const totalLevels = Number.isFinite(limitArg) && limitArg > 0 ? Math.min(500, limitArg) : 500;
  const rng = createRng(20261205);
  const seenSignatures = new Set<string>();
  const levels: LevelDef[] = [];
  const solutions: LevelSolution[] = [];

  for (let id = 1; id <= totalLevels; id++) {
    const { level, solution } = generateSingleLevel(id, rng, seenSignatures);
    levels.push(level);
    solutions.push(solution);
    if (id % 100 === 0) {
      console.log(`Generated & verified ${id}/${totalLevels} levels...`);
    }
  }

  const outDir = path.resolve(process.cwd(), 'src', 'data');
  fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(path.join(outDir, 'levels.json'), JSON.stringify(levels));
  fs.writeFileSync(path.join(outDir, 'solutions.json'), JSON.stringify(solutions));

  console.log(`Generated and verified ${levels.length} unique winding-tube levels.`);
  for (let ch = 1; ch <= 5; ch++) {
    const chLevels = levels.filter((l) => l.chapter === ch);
    if (chLevels.length === 0) continue;
    const avgArrows = (
      chLevels.reduce((s, l) => s + l.arrows.length, 0) / chLevels.length
    ).toFixed(1);
    const avgBoard = (
      chLevels.reduce((s, l) => s + l.cols * l.rows, 0) / chLevels.length
    ).toFixed(1);
    console.log(
      `Chapter ${ch} (${chLevels[0].difficulty}): ${chLevels.length} levels, avg arrows=${avgArrows}, avg cells=${avgBoard}`
    );
  }
}

main();
