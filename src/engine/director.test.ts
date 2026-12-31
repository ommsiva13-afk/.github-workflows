import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_DIRECTOR_CONFIG,
  computeDirectorStep,
  computeNextPhase,
  createDefaultDirectorState,
} from './director';
import { DEFAULT_CUES } from './presets';
import { DEFAULT_CHASE_BANKS } from './sequencer';

test('computeNextPhase follows balanced arc', () => {
  assert.equal(computeNextPhase('intro', 'balanced', 0.4, 0.3, 1), 'build');
  assert.equal(computeNextPhase('build', 'balanced', 0.5, 0.5, 2), 'drop');
  assert.equal(computeNextPhase('drop', 'balanced', 0.8, 0.8, 3), 'breakdown');
  assert.equal(computeNextPhase('breakdown', 'balanced', 0.3, 0.2, 4), 'intro');
});

test('computeNextPhase keeps chill style calm unless energy spikes', () => {
  assert.equal(computeNextPhase('intro', 'chill', 0.4, 0.3, 1), 'breakdown');
  assert.equal(computeNextPhase('breakdown', 'chill', 0.4, 0.3, 2), 'intro');
  assert.equal(computeNextPhase('intro', 'chill', 0.9, 0.85, 3), 'build');
});

test('computeDirectorStep alternates cues and chases cleanly', () => {
  const start = createDefaultDirectorState({
    ...DEFAULT_DIRECTOR_CONFIG,
    order: 'sequential',
    style: 'balanced',
    cycleCameras: true,
  });

  const step1 = computeDirectorStep(start, DEFAULT_CUES, DEFAULT_CHASE_BANKS, { energy: 0.5, bass: 0.4 }, () => 0.1);
  assert.equal(step1.nextState.phase, 'build');
  assert.ok(step1.targetChaseBankId !== null);
  assert.equal(step1.targetCueId, null);
  assert.ok(step1.strobeWavePatch !== null);
  assert.ok(step1.atmospherePatch !== null);
  assert.ok(step1.cameraPresetId !== null);
  assert.equal(step1.dropFx, null);

  const step2 = computeDirectorStep(step1.nextState, DEFAULT_CUES, DEFAULT_CHASE_BANKS, { energy: 0.85, bass: 0.8 }, () => 0.2);
  assert.equal(step2.nextState.phase, 'drop');
  assert.ok(step2.targetCueId !== null);
  assert.equal(step2.targetChaseBankId, null);
  assert.ok(step2.dropFx !== null);
  assert.equal(step2.nextState.transitionCount, 2);
});

test('computeDirectorStep respects disabled cue/chase toggles', () => {
  const cuesOnly = createDefaultDirectorState({
    ...DEFAULT_DIRECTOR_CONFIG,
    cycleCues: true,
    cycleChases: false,
    cycleStrobeWaves: false,
    cycleAtmosphere: false,
    cycleCameras: false,
    triggerDrops: false,
  });

  const res = computeDirectorStep(cuesOnly, DEFAULT_CUES, DEFAULT_CHASE_BANKS, { energy: 0.9, bass: 0.9 });
  assert.ok(res.targetCueId !== null);
  assert.equal(res.targetChaseBankId, null);
  assert.equal(res.strobeWavePatch, null);
  assert.equal(res.atmospherePatch, null);
  assert.equal(res.cameraPresetId, null);
  assert.equal(res.dropFx, null);
});

test('computeDirectorStep avoids repeating consecutive cues in shuffle mode', () => {
  let cur = createDefaultDirectorState({
    ...DEFAULT_DIRECTOR_CONFIG,
    order: 'shuffle',
    cycleCues: true,
    cycleChases: false,
  });
  let prevCueId: string | null = null;
  for (let i = 0; i < 6; i++) {
    const decision = computeDirectorStep(cur, DEFAULT_CUES, DEFAULT_CHASE_BANKS, { energy: 0.5, bass: 0.5 }, () => 0);
    assert.notEqual(decision.targetCueId, prevCueId);
    prevCueId = decision.targetCueId;
    cur = decision.nextState;
  }
});
