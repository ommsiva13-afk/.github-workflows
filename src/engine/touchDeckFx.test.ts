import assert from 'node:assert/strict';
import test from 'node:test';
import { TOUCH_DECK_FX_LIST, computeTouchFxLevel } from './touchDeckFx';

test('TOUCH_DECK_FX_LIST contains all 31 requested programs with unique ids', () => {
  assert.equal(TOUCH_DECK_FX_LIST.length, 31);
  const ids = new Set(TOUCH_DECK_FX_LIST.map((f) => f.id));
  assert.equal(ids.size, 31);
});

test('computeTouchFxLevel returns finite values in [0, 1] for all 31 programs', () => {
  for (const fx of TOUCH_DECK_FX_LIST) {
    for (let t = 0; t < 3.5; t += 0.41) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 12; c++) {
          const v = computeTouchFxLevel(r, c, t, fx.id, 1.0);
          assert.ok(Number.isFinite(v), `${fx.id} (${r},${c}) t=${t} not finite`);
          assert.ok(v >= 0 && v <= 1, `${fx.id} (${r},${c}) got ${v}`);
        }
      }
    }
  }
});

test('none returns full passthrough level 1 and solid-flash returns 1', () => {
  assert.equal(computeTouchFxLevel(2, 6, 1.2, 'none'), 1);
  assert.equal(computeTouchFxLevel(0, 0, 0.5, 'solid-flash'), 1);
  assert.equal(computeTouchFxLevel(4, 11, 2.5, 'solid-flash'), 1);
});

test('side, center, and edge highlight their intended fixture columns', () => {
  assert.ok(computeTouchFxLevel(2, 5, 0.5, 'center') > computeTouchFxLevel(2, 0, 0.5, 'center'));
  assert.ok(computeTouchFxLevel(2, 0, 0.5, 'edge') > computeTouchFxLevel(2, 6, 0.5, 'edge'));
  const leftSide = computeTouchFxLevel(2, 2, 0.1, 'side');
  const rightSide = computeTouchFxLevel(2, 9, 0.1, 'side');
  assert.notEqual(leftSide, rightSide);
});
