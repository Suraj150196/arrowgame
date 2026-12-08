import { describe, expect, it } from 'vitest';
import { GameSession } from '../src/engine/gameSession';
import {
  processTutorialArrowTap,
  processTutorialHintTap,
  TUTORIAL_DEMO_LEVEL,
} from '../src/engine/tutorialFlow';
import { BOARD_THEMES } from '../src/data/themes';
import { AVATARS } from '../src/data/avatars';
import { createDefaultSaveData } from '../src/storage/db';

describe('Tutorial Flow & Regression Checks', () => {
  it('completes the guided tutorial in exact order without soft-locking', () => {
    const session = new GameSession(TUTORIAL_DEMO_LEVEL);
    let step: Parameters<typeof processTutorialArrowTap>[1] = 'tap_up';

    // Out-of-order valid arrow (demo_left) during tap_up must NOT remove it or advance
    const outOfOrder = processTutorialArrowTap(session, step, 'demo_left');
    expect(outOfOrder.accepted).toBe(false);
    expect(outOfOrder.blocked).toBe(false);
    expect(outOfOrder.nextStep).toBe('tap_up');
    expect(session.getRemainingArrows()).toHaveLength(3);

    // Blocked arrow (demo_right) during tap_up must report blocked and not advance
    const blockedTap = processTutorialArrowTap(session, step, 'demo_right');
    expect(blockedTap.accepted).toBe(false);
    expect(blockedTap.blocked).toBe(true);
    expect(blockedTap.nextStep).toBe('tap_up');
    expect(session.getRemainingArrows()).toHaveLength(3);

    // Step 1: tap demo_up
    const s1 = processTutorialArrowTap(session, step, 'demo_up');
    expect(s1.accepted).toBe(true);
    expect(s1.nextStep).toBe('tap_right');
    step = s1.nextStep;

    // Out-of-order demo_left during tap_right must still keep demo_left on board
    const outOfOrder2 = processTutorialArrowTap(session, step, 'demo_left');
    expect(outOfOrder2.accepted).toBe(false);
    expect(outOfOrder2.nextStep).toBe('tap_right');
    expect(session.getRemainingArrows()).toHaveLength(2);

    // Step 2: tap demo_right
    const s2 = processTutorialArrowTap(session, step, 'demo_right');
    expect(s2.accepted).toBe(true);
    expect(s2.nextStep).toBe('tap_hint');
    step = s2.nextStep;

    // Tapping arrow during tap_hint must not advance
    const duringHint = processTutorialArrowTap(session, step, 'demo_left');
    expect(duringHint.accepted).toBe(false);
    expect(duringHint.nextStep).toBe('tap_hint');

    // Step 3: tap Hint button -> uses real session.getHint() to find demo_left
    const hintRes = processTutorialHintTap(session, step);
    expect(hintRes.hintArrowId).toBe('demo_left');
    expect(hintRes.nextStep).toBe('tap_left');
    step = hintRes.nextStep;

    // Step 4: tap demo_left -> completes tutorial
    const s4 = processTutorialArrowTap(session, step, 'demo_left');
    expect(s4.accepted).toBe(true);
    expect(s4.completed).toBe(true);
    expect(s4.nextStep).toBe('done');
    expect(session.getRemainingArrows()).toHaveLength(0);
  });

  it('locks Forest theme by default and provides free + premium avatars', () => {
    const save = createDefaultSaveData();
    const forest = BOARD_THEMES.find((t) => t.id === 'forest_canopy');
    expect(forest).toBeDefined();
    expect(forest!.price).toBeGreaterThan(0);
    expect(save.unlockedThemes).not.toContain('forest_canopy');

    const freeAvatars = AVATARS.filter((a) => a.price === 0);
    const paidAvatars = AVATARS.filter((a) => a.price > 0);
    expect(freeAvatars.length).toBeGreaterThanOrEqual(1);
    expect(paidAvatars.length).toBeGreaterThanOrEqual(2);
    expect(save.unlockedAvatars).toEqual(expect.arrayContaining(freeAvatars.map((a) => a.id)));
  });
});
