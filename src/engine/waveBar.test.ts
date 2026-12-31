import assert from 'node:assert/strict';
import test from 'node:test';
import { POLICE_BLUE, POLICE_RED } from './strobeColor';
import {
  WAVE_BAR_COUNT,
  WAVE_BAR_PATTERNS,
  computeWaveBarLevel,
  resolveWaveBarHex,
} from './waveBar';

test('computeWaveBarLevel stays normalized in [0, 1] for all wave bar patterns', () => {
  for (const p of WAVE_BAR_PATTERNS) {
    for (let t = 0; t < 4; t += 0.37) {
      for (let i = 0; i < WAVE_BAR_COUNT; i++) {
        const v = computeWaveBarLevel(i, t, p.id, 1.2);
        assert.ok(Number.isFinite(v), `${p.id} bar ${i} must be finite`);
        assert.ok(v >= 0 && v <= 1, `${p.id} bar ${i} got ${v}`);
      }
    }
  }
});

test('center-out and center-in are symmetric across the 19 wave bars', () => {
  for (const pat of ['center-out', 'center-in'] as const) {
    for (let offset = 1; offset <= 9; offset++) {
      const left = computeWaveBarLevel(9 - offset, 1.15, pat, 1);
      const right = computeWaveBarLevel(9 + offset, 1.15, pat, 1);
      assert.ok(Math.abs(left - right) < 1e-9, `${pat} offset ${offset} mismatch`);
    }
  }
});

test('checker alternates adjacent wave bars strictly', () => {
  const even = computeWaveBarLevel(0, 0.05, 'checker', 1);
  const odd = computeWaveBarLevel(1, 0.05, 'checker', 1);
  assert.notEqual(even, odd);
});

test('resolveWaveBarHex supports solid, dual, police, rainbow, and rgb-cycle', () => {
  assert.equal(
    resolveWaveBarHex(4, 1.2, {
      mode: 'solid',
      color: '#ff1c31',
      primaryColor: '#00ffff',
      secondaryColor: '#ff00ff',
    }),
    '#ff1c31'
  );

  const dualA = resolveWaveBarHex(0, 0.1, {
    mode: 'dual',
    color: '#ff1c31',
    primaryColor: '#06b6d4',
    secondaryColor: '#ec4899',
  });
  const dualB = resolveWaveBarHex(1, 0.1, {
    mode: 'dual',
    color: '#ff1c31',
    primaryColor: '#06b6d4',
    secondaryColor: '#ec4899',
  });
  assert.notEqual(dualA, dualB);

  const leftPolice = resolveWaveBarHex(2, 0.05, {
    mode: 'police',
    color: '#ffffff',
    primaryColor: '#ffffff',
    secondaryColor: '#000000',
  });
  const rightPolice = resolveWaveBarHex(15, 0.05, {
    mode: 'police',
    color: '#ffffff',
    primaryColor: '#ffffff',
    secondaryColor: '#000000',
  });
  assert.equal(leftPolice, POLICE_RED);
  assert.equal(rightPolice, POLICE_BLUE);

  for (const mode of ['rainbow', 'rgb-cycle'] as const) {
    const hex = resolveWaveBarHex(7, 2.3, {
      mode,
      color: '#ff1c31',
      primaryColor: '#06b6d4',
      secondaryColor: '#ec4899',
    });
    assert.match(hex, /^#[0-9a-f]{6}$/i);
  }
});
