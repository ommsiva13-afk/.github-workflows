import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STROBE_PANEL_COUNT,
  computeStrobeWaveIntensity,
  computeStrobeWavePosition,
  sampleStrobeWaveFrame,
} from './strobeWave';

test('computeStrobeWavePosition stays within [0, 1] for all directions', () => {
  for (const dir of ['left-right', 'right-left', 'pingpong'] as const) {
    for (let t = 0; t <= 10; t += 0.37) {
      const pos = computeStrobeWavePosition(t, 1.5, dir);
      assert.ok(pos >= 0 && pos <= 1, `out of range pos=${pos} dir=${dir}`);
    }
  }
});

test('left-right and right-left sweep in opposite directions', () => {
  const lr = computeStrobeWavePosition(0.3, 1.0, 'left-right');
  const rl = computeStrobeWavePosition(0.3, 1.0, 'right-left');
  assert.ok(Math.abs(lr + rl - 1) < 1e-6);
});

test('sampleStrobeWaveFrame returns 12 normalized panel intensities in [0, 1]', () => {
  for (const shape of ['sine', 'pulse', 'knight', 'split-out', 'split-in', 'double'] as const) {
    const frame = sampleStrobeWaveFrame(1.23, {
      shape,
      direction: 'pingpong',
      speed: 1.4,
      width: 2.0,
      phase: 0.35,
    });
    assert.equal(frame.length, STROBE_PANEL_COUNT);
    for (const v of frame) {
      assert.ok(Number.isFinite(v) && v >= 0 && v <= 1, `invalid value ${v} for ${shape}`);
    }
  }
});

test('split-out and split-in are left-right symmetric across the 12 panels', () => {
  for (const shape of ['split-out', 'split-in'] as const) {
    const frame = sampleStrobeWaveFrame(0.8, {
      shape,
      direction: 'left-right',
      speed: 1.2,
      width: 2.2,
      phase: 0.2,
    });
    for (let i = 0; i < 6; i++) {
      assert.ok(
        Math.abs(frame[i] - frame[11 - i]) < 1e-6,
        `expected symmetry at panel ${i} vs ${11 - i}`
      );
    }
  }
});

test('wider width produces higher total lit energy on knight rider scanner', () => {
  const cfgBase = { shape: 'knight' as const, direction: 'left-right' as const, speed: 1.0, phase: 0 };
  const narrowSum = sampleStrobeWaveFrame(0.9, { ...cfgBase, width: 0.9 }).reduce((a, b) => a + b, 0);
  const wideSum = sampleStrobeWaveFrame(0.9, { ...cfgBase, width: 3.8 }).reduce((a, b) => a + b, 0);
  assert.ok(wideSum > narrowSum);
});

test('knight rider crest peaks near current sweep head position', () => {
  const t = 0.9;
  const speed = 1.0;
  const head = computeStrobeWavePosition(t, speed, 'left-right') * 11;
  const nearest = Math.round(head);
  const far = nearest < 6 ? 11 : 0;
  const cfg = { shape: 'knight' as const, direction: 'left-right' as const, speed, width: 1.8, phase: 0 };
  assert.ok(
    computeStrobeWaveIntensity(nearest, t, cfg) > computeStrobeWaveIntensity(far, t, cfg)
  );
});
