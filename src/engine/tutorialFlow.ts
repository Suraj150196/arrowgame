import { GameSession } from './gameSession';
import { buildOccupancyMap, validateArrowMove } from './grid';
import { LevelDef, MoveValidation } from './types';

export type TutorialStep = 'tap_up' | 'tap_right' | 'tap_hint' | 'tap_left' | 'done';

export const TUTORIAL_DEMO_LEVEL: LevelDef = {
  id: 0,
  chapter: 1,
  difficulty: 'Beginner',
  cols: 5,
  rows: 5,
  parMoves: 3,
  timeLimitSec: 30,
  obstacles: [],
  arrows: [
    {
      id: 'demo_up',
      direction: 'UP',
      cells: [
        { x: 2, y: 2 },
        { x: 2, y: 1 },
      ],
      colorIndex: 4,
    },
    {
      id: 'demo_right',
      direction: 'RIGHT',
      cells: [
        { x: 0, y: 1 },
        { x: 1, y: 1 },
      ],
      colorIndex: 5,
    },
    {
      id: 'demo_left',
      direction: 'LEFT',
      cells: [
        { x: 4, y: 3 },
        { x: 3, y: 3 },
        { x: 2, y: 3 },
      ],
      colorIndex: 0,
    },
  ],
};

export function getExpectedArrowForStep(step: TutorialStep): string | null {
  switch (step) {
    case 'tap_up':
      return 'demo_up';
    case 'tap_right':
      return 'demo_right';
    case 'tap_left':
      return 'demo_left';
    default:
      return null;
  }
}

export interface TutorialTapOutcome {
  accepted: boolean;
  blocked: boolean;
  validation?: MoveValidation;
  nextStep: TutorialStep;
  banner: string | null;
  completed: boolean;
}

export function processTutorialArrowTap(
  session: GameSession,
  step: TutorialStep,
  arrowId: string
): TutorialTapOutcome {
  if (step === 'done') {
    return { accepted: false, blocked: false, nextStep: 'done', banner: null, completed: true };
  }

  if (step === 'tap_hint') {
    return {
      accepted: false,
      blocked: false,
      nextStep: 'tap_hint',
      banner: 'First tap the Hint button below to see how Hint works!',
      completed: false,
    };
  }

  const expectedId = getExpectedArrowForStep(step);
  const targetArrow = session.getRemainingArrows().find((a) => a.id === arrowId);
  if (!targetArrow) {
    return { accepted: false, blocked: false, nextStep: step, banner: null, completed: false };
  }

  // If the tapped arrow is NOT the expected arrow for this step:
  // Check if it is actually blocked on the real board to give accurate feedback,
  // and NEVER mutate the session out-of-order so the tutorial cannot soft-lock.
  if (expectedId && arrowId !== expectedId) {
    const activeArrows = session.getRemainingArrows();
    const map = buildOccupancyMap(activeArrows, session.level.obstacles);
    const check = validateArrowMove(
      targetArrow,
      activeArrows,
      session.level.obstacles,
      session.level.cols,
      session.level.rows,
      map
    );
    if (!check.canExit) {
      return {
        accepted: false,
        blocked: true,
        validation: check,
        nextStep: step,
        banner: 'Blocked! Another arrow is in front of it — tapping blocked arrows costs 1 Heart.',
        completed: false,
      };
    }
    return {
      accepted: false,
      blocked: false,
      nextStep: step,
      banner:
        step === 'tap_up'
          ? 'Follow the hand and tap the green UP arrow first!'
          : 'Now tap the cyan RIGHT arrow!',
      completed: false,
    };
  }

  const result = session.attemptMove(arrowId);
  if (!result.success) {
    return {
      accepted: false,
      blocked: true,
      nextStep: step,
      banner: 'Blocked! Tapping a blocked arrow costs 1 Heart.',
      completed: false,
    };
  }

  if (step === 'tap_up') {
    return { accepted: true, blocked: false, nextStep: 'tap_right', banner: null, completed: false };
  }
  if (step === 'tap_right') {
    return { accepted: true, blocked: false, nextStep: 'tap_hint', banner: null, completed: false };
  }
  if (result.completed || step === 'tap_left') {
    return { accepted: true, blocked: false, nextStep: 'done', banner: null, completed: true };
  }

  return { accepted: true, blocked: false, nextStep: step, banner: null, completed: false };
}

export function processTutorialHintTap(
  session: GameSession,
  step: TutorialStep
): { nextStep: TutorialStep; hintArrowId: string | null } {
  if (step !== 'tap_hint') {
    return { nextStep: step, hintArrowId: null };
  }
  const hintArrowId = session.getHint(false);
  return { nextStep: 'tap_left', hintArrowId };
}
