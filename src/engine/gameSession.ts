import { buildOccupancyMap, validateArrowMove } from './grid';
import { findHintArrowId, getMovableArrowIds } from './solver';
import { ArrowDef, GameSnapshot, LevelDef, MoveResult } from './types';

export class GameSession {
  public readonly level: LevelDef;
  private remainingArrowIds: string[];
  private history: GameSnapshot[] = [];
  private moves = 0;
  private mistakes = 0;
  private hintsUsed = 0;

  constructor(level: LevelDef, initialSnapshot?: GameSnapshot) {
    this.level = level;
    if (initialSnapshot) {
      this.remainingArrowIds = [...initialSnapshot.remainingArrowIds];
      this.moves = initialSnapshot.moves;
      this.mistakes = initialSnapshot.mistakes;
      this.hintsUsed = initialSnapshot.hintsUsed;
    } else {
      this.remainingArrowIds = level.arrows.map((a) => a.id);
    }
  }

  public getRemainingArrows(): ArrowDef[] {
    const idSet = new Set(this.remainingArrowIds);
    return this.level.arrows.filter((a) => idSet.has(a.id));
  }

  public getRemainingCount(): number {
    return this.remainingArrowIds.length;
  }

  public getTotalArrows(): number {
    return this.level.arrows.length;
  }

  public getMoves(): number {
    return this.moves;
  }

  public getMistakes(): number {
    return this.mistakes;
  }

  public getHintsUsed(): number {
    return this.hintsUsed;
  }

  public getProgressPercent(): number {
    const total = this.level.arrows.length;
    if (total === 0) return 100;
    const removed = total - this.remainingArrowIds.length;
    return Math.round((removed / total) * 100);
  }

  public isCompleted(): boolean {
    return this.remainingArrowIds.length === 0;
  }

  public canUndo(): boolean {
    return this.history.length > 0;
  }

  public getSnapshot(): GameSnapshot {
    return {
      remainingArrowIds: [...this.remainingArrowIds],
      moves: this.moves,
      mistakes: this.mistakes,
      hintsUsed: this.hintsUsed,
    };
  }

  public attemptMove(arrowId: string): MoveResult {
    const activeArrows = this.getRemainingArrows();
    const target = activeArrows.find((a) => a.id === arrowId);

    if (!target) {
      return {
        success: false,
        arrowId,
        validation: {
          canExit: false,
          blockedByArrowId: null,
          blockedByObstacle: null,
          travelCells: 0,
        },
        completed: this.isCompleted(),
        remainingArrows: this.remainingArrowIds.length,
      };
    }

    const map = buildOccupancyMap(activeArrows, this.level.obstacles);
    const validation = validateArrowMove(
      target,
      activeArrows,
      this.level.obstacles,
      this.level.cols,
      this.level.rows,
      map
    );

    if (!validation.canExit) {
      this.mistakes += 1;
      this.moves += 1;
      return {
        success: false,
        arrowId,
        validation,
        completed: false,
        remainingArrows: this.remainingArrowIds.length,
      };
    }

    // Save exact previous state before mutating
    this.history.push(this.getSnapshot());
    this.remainingArrowIds = this.remainingArrowIds.filter((id) => id !== arrowId);
    this.moves += 1;

    return {
      success: true,
      arrowId,
      validation,
      completed: this.isCompleted(),
      remainingArrows: this.remainingArrowIds.length,
    };
  }

  public undo(): GameSnapshot | null {
    const prev = this.history.pop();
    if (!prev) return null;
    this.remainingArrowIds = [...prev.remainingArrowIds];
    this.moves = prev.moves;
    this.mistakes = prev.mistakes;
    this.hintsUsed = prev.hintsUsed;
    return this.getSnapshot();
  }

  public restart(): GameSnapshot {
    this.history = [];
    this.remainingArrowIds = this.level.arrows.map((a) => a.id);
    this.moves = 0;
    this.mistakes = 0;
    this.hintsUsed = 0;
    return this.getSnapshot();
  }

  public getHint(consumeHint = true): string | null {
    const activeArrows = this.getRemainingArrows();
    const hintId = findHintArrowId(
      activeArrows,
      this.level.obstacles,
      this.level.cols,
      this.level.rows
    );
    if (hintId && consumeHint) {
      this.hintsUsed += 1;
    }
    return hintId;
  }

  public getMovableArrowIds(): string[] {
    return getMovableArrowIds(
      this.getRemainingArrows(),
      this.level.obstacles,
      this.level.cols,
      this.level.rows
    );
  }

  /**
   * Computes 1-3 star rating based on mistakes and hints used.
   * 3 stars: 0 mistakes and 0 hints
   * 2 stars: <= 2 mistakes + hints
   * 1 star: level completed with more mistakes/hints
   */
  public calculateStars(): 1 | 2 | 3 {
    const penalty = this.mistakes + this.hintsUsed;
    if (penalty === 0) return 3;
    if (penalty <= 2) return 2;
    return 1;
  }
}
