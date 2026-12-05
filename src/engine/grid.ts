import { ArrowDef, Direction, LevelDef, MoveValidation, Point } from './types';

export const DIRECTION_VECTORS: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

export const ALL_DIRECTIONS: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

export function pointKey(p: Point): string {
  return `${p.x},${p.y}`;
}

export function isInsideBoard(p: Point, cols: number, rows: number): boolean {
  return p.x >= 0 && p.x < cols && p.y >= 0 && p.y < rows;
}

/**
 * Checks whether all cells of an arrow are orthogonally connected.
 */
export function areCellsConnected(cells: Point[]): boolean {
  if (cells.length === 0) return false;
  if (cells.length === 1) return true;

  const cellSet = new Set(cells.map(pointKey));
  const visited = new Set<string>();
  const queue: Point[] = [cells[0]];
  visited.add(pointKey(cells[0]));

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const dir of ALL_DIRECTIONS) {
      const vec = DIRECTION_VECTORS[dir];
      const next = { x: curr.x + vec.x, y: curr.y + vec.y };
      const key = pointKey(next);
      if (cellSet.has(key) && !visited.has(key)) {
        visited.add(key);
        queue.push(next);
      }
    }
  }

  return visited.size === cellSet.size;
}

/**
 * Builds a cell occupancy map for all active arrows and obstacles.
 */
export function buildOccupancyMap(
  arrows: ArrowDef[],
  obstacles: Point[] = []
): Map<string, string> {
  const map = new Map<string, string>();
  for (const obs of obstacles) {
    map.set(pointKey(obs), '__OBSTACLE__');
  }
  for (const arrow of arrows) {
    for (const cell of arrow.cells) {
      map.set(pointKey(cell), arrow.id);
    }
  }
  return map;
}

/**
 * Validates whether a level definition has valid bounds, connected arrows, and no overlaps.
 */
export function validateLevelGeometry(level: LevelDef): { valid: boolean; reason?: string } {
  if (level.cols < 3 || level.rows < 3) {
    return { valid: false, reason: 'Board dimensions must be at least 3x3' };
  }
  if (level.arrows.length === 0) {
    return { valid: false, reason: 'Level must contain at least one arrow' };
  }

  const occupied = new Map<string, string>();

  for (const obs of level.obstacles) {
    if (!isInsideBoard(obs, level.cols, level.rows)) {
      return { valid: false, reason: `Obstacle (${obs.x},${obs.y}) is out of bounds` };
    }
    const key = pointKey(obs);
    if (occupied.has(key)) {
      return { valid: false, reason: `Duplicate obstacle at (${obs.x},${obs.y})` };
    }
    occupied.set(key, '__OBSTACLE__');
  }

  const seenIds = new Set<string>();
  for (const arrow of level.arrows) {
    if (seenIds.has(arrow.id)) {
      return { valid: false, reason: `Duplicate arrow id ${arrow.id}` };
    }
    seenIds.add(arrow.id);

    if (!areCellsConnected(arrow.cells)) {
      return { valid: false, reason: `Arrow ${arrow.id} cells are not connected` };
    }

    for (const cell of arrow.cells) {
      if (!isInsideBoard(cell, level.cols, level.rows)) {
        return { valid: false, reason: `Arrow ${arrow.id} cell (${cell.x},${cell.y}) out of bounds` };
      }
      const key = pointKey(cell);
      if (occupied.has(key)) {
        return {
          valid: false,
          reason: `Arrow ${arrow.id} overlaps ${occupied.get(key)} at (${cell.x},${cell.y})`,
        };
      }
      occupied.set(key, arrow.id);
    }
  }

  return { valid: true };
}

/**
 * Checks the complete path from the arrow's head cell to the board boundary
 * in its fixed direction. Returns whether the arrow can exit cleanly, or what blocks it first.
 */
export function validateArrowMove(
  arrow: ArrowDef,
  activeArrows: ArrowDef[],
  obstacles: Point[],
  cols: number,
  rows: number,
  occupancyMap?: Map<string, string>
): MoveValidation {
  const map = occupancyMap ?? buildOccupancyMap(activeArrows, obstacles);
  const vec = DIRECTION_VECTORS[arrow.direction];
  const head = arrow.cells[arrow.cells.length - 1];

  let step = 1;
  while (true) {
    const nx = head.x + vec.x * step;
    const ny = head.y + vec.y * step;

    if (!isInsideBoard({ x: nx, y: ny }, cols, rows)) {
      return {
        canExit: true,
        blockedByArrowId: null,
        blockedByObstacle: null,
        travelCells: step,
      };
    }

    const occupant = map.get(`${nx},${ny}`);
    if (occupant) {
      return {
        canExit: false,
        blockedByArrowId: occupant === '__OBSTACLE__' ? null : occupant,
        blockedByObstacle: occupant === '__OBSTACLE__' ? { x: nx, y: ny } : null,
        travelCells: step - 1,
      };
    }

    step++;
  }
}
