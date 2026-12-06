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

export interface PuzzleComplexityMetrics {
  totalArrows: number;
  avgPathLength: number;
  maxPathLength: number;
  totalTurns: number;
  turnsPerArrow: number;
  nestedPairs: number;
  blockedDependencies: number;
  optimalMoves: number;
  estimatedSolveSec: number;
  boardDensity: number;
  difficultyScore: number; // 1..100
}

export interface LevelPerformanceRecord {
  levelId: number;
  timeTakenSec: number;
  timeLimitSec: number;
  estimatedSolveSec: number;
  arrowsRemoved: number;
  secPerArrow: number;
  moves: number;
  mistakes: number;
  hintsUsed: number;
  undoCount: number;
  remainingTimeSec: number;
  complexityScore: number;
  performanceRatio: number;
  timestamp: number;
}

export type AdaptiveScenario = 'fast' | 'average' | 'slow' | 'neutral';

export interface AdaptiveSkillProfile {
  recentRecords: LevelPerformanceRecord[]; // Rolling last 5
  recentSolvingTimes: number[]; // Rolling last 5 completion times
  avgSolvingSpeedSecPerArrow: number;
  adaptiveDifficultyScore: number; // 1..100
  bestSolvingTimeSec: number | null;
  recentFailureCount: number;
  playerSkillRating: number;
  lastScenario: AdaptiveScenario;
}

export interface LevelDef {
  id: number; // 1..Infinity
  chapter: number; // 1..5+
  difficulty: DifficultyTier;
  cols: number;
  rows: number;
  parMoves: number;
  timeLimitSec?: number;
  estimatedSolveSec?: number;
  complexity?: PuzzleComplexityMetrics;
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
