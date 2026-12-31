import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CHASE_BANKS,
  applyChaseStepToLighting,
  createDefaultSequencerState,
  getNextStepIndex,
  getStepIntervalMs,
} from './sequencer';
import { ChaseStep } from './types';

function makeSteps(enabledFlags: boolean[]): ChaseStep[] {
  return enabledFlags.map((enabled, i) => ({
    id: `s${i + 1}`,
    enabled,
    color: '#06b6d4',
    pattern: 'fan',
    dimmer: 1,
    strobe: false,
    redWave: false,
  }));
}

test('forward direction wraps around and skips disabled steps', () => {
  const steps = makeSteps([true, false, true, false]);
  assert.deepEqual(getNextStepIndex(steps, 0, 'forward', 1), { nextIndex: 2, nextPingPongDir: 1 });
  assert.deepEqual(getNextStepIndex(steps, 2, 'forward', 1), { nextIndex: 0, nextPingPongDir: 1 });
});

test('reverse direction wraps around backwards and skips disabled steps', () => {
  const steps = makeSteps([false, true, false, true]);
  assert.deepEqual(getNextStepIndex(steps, 3, 'reverse', -1), { nextIndex: 1, nextPingPongDir: -1 });
  assert.deepEqual(getNextStepIndex(steps, 1, 'reverse', -1), { nextIndex: 3, nextPingPongDir: -1 });
});

test('pingpong direction bounces cleanly at enabled boundaries', () => {
  const steps = makeSteps([true, true, true]);
  const r1 = getNextStepIndex(steps, 0, 'pingpong', 1);
  assert.deepEqual(r1, { nextIndex: 1, nextPingPongDir: 1 });
  const r2 = getNextStepIndex(steps, 1, 'pingpong', r1.nextPingPongDir);
  assert.deepEqual(r2, { nextIndex: 2, nextPingPongDir: 1 });
  const r3 = getNextStepIndex(steps, 2, 'pingpong', r2.nextPingPongDir);
  assert.deepEqual(r3, { nextIndex: 1, nextPingPongDir: -1 });
  const r4 = getNextStepIndex(steps, 1, 'pingpong', r3.nextPingPongDir);
  assert.deepEqual(r4, { nextIndex: 0, nextPingPongDir: -1 });
  const r5 = getNextStepIndex(steps, 0, 'pingpong', r4.nextPingPongDir);
  assert.deepEqual(r5, { nextIndex: 1, nextPingPongDir: 1 });
});

test('all-disabled returns -1 and single-enabled stays on that step', () => {
  assert.equal(getNextStepIndex(makeSteps([false, false, false]), 0, 'forward', 1).nextIndex, -1);
  assert.equal(getNextStepIndex(makeSteps([false, true, false]), 1, 'pingpong', 1).nextIndex, 1);
});

test('random direction avoids repeating the current step when multiple are enabled', () => {
  const steps = makeSteps([true, true, true]);
  const r = getNextStepIndex(steps, 1, 'random', 1, () => 0);
  assert.equal(r.nextIndex, 0);
  const r2 = getNextStepIndex(steps, 1, 'random', 1, () => 0.99);
  assert.equal(r2.nextIndex, 2);
});

test('applyChaseStepToLighting builds accurate DMX patch', () => {
  const step: ChaseStep = {
    id: 's1',
    enabled: true,
    color: '#ec4899',
    pattern: 'tornado',
    dimmer: 0.72,
    strobe: true,
    redWave: true,
  };
  const patch = applyChaseStepToLighting(step);
  assert.equal(patch.primaryColor, '#ec4899');
  assert.equal(patch.movementPattern, 'tornado');
  assert.equal(patch.moverDimmer, 0.72);
  assert.equal(patch.strobeRate, 0.68);
  assert.equal(patch.redWaveIntensity, 1.0);
  assert.equal(patch.blackout, false);
});

test('getStepIntervalMs calculates accurate beat division timing', () => {
  assert.equal(getStepIntervalMs(120, 1), 500);
  assert.equal(getStepIntervalMs(120, 2), 250);
  assert.equal(getStepIntervalMs(120, 0.5), 1000);
});

test('createDefaultSequencerState creates deep-cloned banks', () => {
  const state = createDefaultSequencerState();
  assert.equal(state.playing, false);
  assert.equal(state.banks.length, DEFAULT_CHASE_BANKS.length);
  state.banks[0].steps[0].color = '#000000';
  assert.notEqual(DEFAULT_CHASE_BANKS[0].steps[0].color, '#000000');
});
