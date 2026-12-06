export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface Point {
  x: number;
  y: number;
}

export interface ArrowDef {
  id: string;
  direction: Direction;
  /** Connected grid cells occupied by this arrow. The last cell is the head tip. */
  cells: Point[];
  /** Palette index (0-7) for visual styling. */
  colorIndex: number;
}

export type DifficultyTier =
  | 'Beginner'
  | 'Easy'
  | 'Normal'
  | 'Medium'
  | 'Hard'
  | 'Very Hard'
  | 'Expert'
  | 'Master'
  | 'Extreme';

export interface LevelDef {
  id: number; // 1..Infinity
  chapter: number; // 1..5+
  difficulty: DifficultyTier;
  cols: number;
  rows: number;
  parMoves: number;
  timeLimitSec?: number;
  arrows: ArrowDef[];
  obstacles: Point[];
}

export interface LevelSolution {
  levelId: number;
  /** Ordered list of arrow IDs to tap to clear the board. */
  moves: string[];
  /** Minimum / verified number of moves (equals arrows.length when every tap removes an arrow). */
  optimalMoves: number;
}

export interface MoveValidation {
  canExit: boolean;
  blockedByArrowId: string | null;
  blockedByObstacle: Point | null;
  /** Distance in cells from the arrow's leading edge to the first blocker (or board exit). */
  travelCells: number;
}

export interface MoveResult {
  success: boolean;
  arrowId: string;
  validation: MoveValidation;
  completed: boolean;
  remainingArrows: number;
}

export interface GameSnapshot {
  remainingArrowIds: string[];
  moves: number;
  mistakes: number;
  hintsUsed: number;
}
