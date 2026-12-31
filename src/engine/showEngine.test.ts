import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { DEFAULT_LIGHTING_STATE, MOVEMENT_PROGRAMS } from './presets';
import { computeMoverTarget, MoverPose } from './showEngine';
import type { AudioMetrics, MovementPattern } from './types';

const QUIET_AUDIO: AudioMetrics = {
  bass: 0.25,
  mid: 0.2,
  high: 0.15,
  energy: 0.22,
  beatPhase: 0,
  beatPulse: 0.0,
  barPhase: 0,
  beatCount: 0,
  isPlayingSynth: false,
  isMicActive: false,
  isTrackPlaying: false,
  trackName: null,
  trackTime: 0,
  trackDuration: 0,
};

const GEOMETRIC_PATTERNS: MovementPattern[] = [
  'figure8',
  'spiral',
  'spiral-vortex',
  'crisscross-fan',
  'lissajous',
  'starburst',
  'double-helix',
  'prism-tunnel',
];

function makeTarget(): MoverPose {
  return {
    pan: 0,
    tilt: 0,
    dimmer: 0,
    zoom: 0,
    color: new THREE.Color(),
  };
}

test('MOVEMENT_PROGRAMS contains unique IDs including all 6 new geometric sweep patterns', () => {
  const ids = MOVEMENT_PROGRAMS.map((p) => p.id);
  const uniqueIds = new Set(ids);
  assert.equal(ids.length, uniqueIds.size, 'MOVEMENT_PROGRAMS IDs must be unique');
  for (const id of GEOMETRIC_PATTERNS) {
    assert.ok(uniqueIds.has(id), `Expected MOVEMENT_PROGRAMS to include ${id}`);
  }
});

test('all geometric sweep patterns produce finite clamped pan, tilt, dimmer, and zoom across 60 fixtures', () => {
  const out = makeTarget();
  for (const pattern of GEOMETRIC_PATTERNS) {
    const state = { ...DEFAULT_LIGHTING_STATE, movementPattern: pattern };
    let peakPanSpread = 0;
    let peakTiltSpread = 0;
    for (const t of [0, 0.15, 0.35, 1.25, 2.75]) {
      let minPan = Infinity;
      let maxPan = -Infinity;
      let minTilt = Infinity;
      let maxTilt = -Infinity;
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 12; col++) {
          computeMoverTarget(out, col, row, row >= 3, t, state, QUIET_AUDIO, true);
          assert.ok(Number.isFinite(out.pan), `${pattern} pan must be finite`);
          assert.ok(Number.isFinite(out.tilt), `${pattern} tilt must be finite`);
          assert.ok(Number.isFinite(out.dimmer), `${pattern} dimmer must be finite`);
          assert.ok(Number.isFinite(out.zoom), `${pattern} zoom must be finite`);
          assert.ok(out.pan >= -1.25 && out.pan <= 1.25, `${pattern} pan out of range: ${out.pan}`);
          assert.ok(out.tilt >= -0.78 && out.tilt <= 1.08, `${pattern} tilt out of range: ${out.tilt}`);
          assert.ok(out.dimmer >= 0 && out.dimmer <= 1.85, `${pattern} dimmer out of range: ${out.dimmer}`);
          assert.ok(out.zoom >= 0.06 && out.zoom <= 1.0, `${pattern} zoom out of range: ${out.zoom}`);
          if (out.pan < minPan) minPan = out.pan;
          if (out.pan > maxPan) maxPan = out.pan;
          if (out.tilt < minTilt) minTilt = out.tilt;
          if (out.tilt > maxTilt) maxTilt = out.tilt;
        }
      }
      if (maxPan - minPan > peakPanSpread) peakPanSpread = maxPan - minPan;
      if (maxTilt - minTilt > peakTiltSpread) peakTiltSpread = maxTilt - minTilt;
    }
    assert.ok(peakPanSpread > 0.35, `${pattern} should spread widely across pan (got ${peakPanSpread})`);
    assert.ok(peakTiltSpread > 0.35, `${pattern} should spread widely across tilt (got ${peakTiltSpread})`);
  }
});

test('geometric sweep patterns animate over time and produce distinct signatures', () => {
  const outA = makeTarget();
  const outB = makeTarget();
  const signatures = new Set<string>();

  for (const pattern of GEOMETRIC_PATTERNS) {
    const state = { ...DEFAULT_LIGHTING_STATE, movementPattern: pattern };
    computeMoverTarget(outA, 2, 1, false, 0.2, state, QUIET_AUDIO, true);
    computeMoverTarget(outB, 2, 1, false, 0.9, state, QUIET_AUDIO, true);
    const delta = Math.abs(outA.pan - outB.pan) + Math.abs(outA.tilt - outB.tilt);
    assert.ok(delta > 0.05, `${pattern} should move significantly over time`);
    signatures.add(`${outA.pan.toFixed(3)}:${outA.tilt.toFixed(3)}:${outB.pan.toFixed(3)}:${outB.tilt.toFixed(3)}`);
  }

  assert.equal(signatures.size, GEOMETRIC_PATTERNS.length, 'Each geometric pattern should have a distinct motion signature');
});
