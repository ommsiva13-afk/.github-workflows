import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeStrobeLetterMask,
  getBankIndexForPanel,
  STROBE_LETTER_PROGRAMS,
} from './strobeLetter';

test('STROBE_LETTER_PROGRAMS has unique IDs and non-empty labels', () => {
  const ids = new Set(STROBE_LETTER_PROGRAMS.map((p) => p.id));
  assert.equal(ids.size, STROBE_LETTER_PROGRAMS.length);
  for (const p of STROBE_LETTER_PROGRAMS) {
    assert.ok(p.label.length > 0);
    assert.ok(p.description.length > 0);
  }
});

test('getBankIndexForPanel maps 12 strobe panels evenly to A(0), B(1), C(2), D(3)', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(getBankIndexForPanel),
    [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]
  );
});

test('off mode respects manual bank mask and safely defaults undefined mask to 15', () => {
  assert.equal(computeStrobeLetterMask('off', 0b0101, 2.0, 0.5, 1.0), 0b0101);
  assert.equal(computeStrobeLetterMask(undefined, undefined, 2.0, 0.5, 1.0), 15);
});

test('every strobe letter program returns valid 4-bit masks and produces expected sequences', () => {
  // With strobeRate=0 and strobeWaveSpeed=1.0, speed = 3.6 steps/s -> step k at (k + 0.1) / 3.6
  const atStep = (seq: Parameters<typeof computeStrobeLetterMask>[0], k: number) =>
    computeStrobeLetterMask(seq, 15, (k + 0.1) / 3.6, 0, 1.0);

  assert.deepEqual([0, 1, 2, 3].map((k) => atStep('abcd', k)), [0b0001, 0b0010, 0b0100, 0b1000]);
  assert.deepEqual([0, 1, 2, 3].map((k) => atStep('dcba', k)), [0b1000, 0b0100, 0b0010, 0b0001]);
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((k) => atStep('bounce', k)),
    [0b0001, 0b0010, 0b0100, 0b1000, 0b0100, 0b0010]
  );
  assert.deepEqual([0, 1].map((k) => atStep('ab-cd', k)), [0b0011, 0b1100]);
  assert.deepEqual([0, 1].map((k) => atStep('ac-bd', k)), [0b0101, 0b1010]);
  assert.deepEqual([0, 1].map((k) => atStep('ad-bc', k)), [0b1001, 0b0110]);
  assert.deepEqual([0, 1, 2, 3, 4].map((k) => atStep('fill-lr', k)), [1, 3, 7, 15, 0]);
  assert.deepEqual([0, 1, 2, 3, 4].map((k) => atStep('fill-rl', k)), [8, 12, 14, 15, 0]);
  assert.deepEqual([0, 1, 2, 3].map((k) => atStep('expand', k)), [0b0110, 0b1111, 0b1001, 0]);

  for (const prog of STROBE_LETTER_PROGRAMS) {
    for (let k = 0; k < 16; k++) {
      const mask = atStep(prog.id, k);
      assert.ok(Number.isInteger(mask) && mask >= 0 && mask <= 15, `${prog.id} mask out of range: ${mask}`);
    }
  }
});
