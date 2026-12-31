import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MIDI_MAPPINGS,
  computeContinuousMidiPatch,
  formatMidiBinding,
  mapMidiValueToRange,
  matchMidiMappings,
  parseMidiMessage,
  removeMidiMapping,
  upsertMidiMapping,
} from './midi';

test('parseMidiMessage parses CC, Note On, Note On velocity 0, and Note Off', () => {
  assert.deepEqual(parseMidiMessage([0xb2, 7, 100]), {
    type: 'cc',
    channel: 2,
    number: 7,
    value: 100,
    isRelease: false,
  });
  assert.deepEqual(parseMidiMessage([0x90, 36, 127]), {
    type: 'note',
    channel: 0,
    number: 36,
    value: 127,
    isRelease: false,
  });
  assert.deepEqual(parseMidiMessage([0x90, 36, 0]), {
    type: 'note',
    channel: 0,
    number: 36,
    value: 0,
    isRelease: true,
  });
  assert.deepEqual(parseMidiMessage([0x83, 42, 64]), {
    type: 'note',
    channel: 3,
    number: 42,
    value: 0,
    isRelease: true,
  });
});

test('parseMidiMessage ignores sysex, clock, and truncated messages', () => {
  assert.equal(parseMidiMessage([0xf8, 0, 0]), null);
  assert.equal(parseMidiMessage([0xf0, 126, 127]), null);
  assert.equal(parseMidiMessage([0xb0, 7]), null);
  assert.equal(parseMidiMessage(null), null);
});

test('mapMidiValueToRange clamps and scales 0..127 cleanly', () => {
  assert.equal(mapMidiValueToRange(0, 90, 180), 90);
  assert.equal(mapMidiValueToRange(127, 90, 180), 180);
  assert.equal(mapMidiValueToRange(-5, 0, 1), 0);
  assert.equal(mapMidiValueToRange(200, 0, 1), 1);
});

test('computeContinuousMidiPatch returns accurate DMX parameter patches', () => {
  assert.deepEqual(computeContinuousMidiPatch('masterDimmer', 127), { masterDimmer: 1 });
  assert.deepEqual(computeContinuousMidiPatch('bpm', 0), { bpm: 90 });
  assert.deepEqual(computeContinuousMidiPatch('bpm', 127), { bpm: 180 });
  assert.deepEqual(computeContinuousMidiPatch('manualPan', 0), { manualPan: -1 });
  assert.deepEqual(computeContinuousMidiPatch('manualPan', 127), { manualPan: 1 });
  assert.deepEqual(computeContinuousMidiPatch('hazeBeamBoost', 0), { hazeBeamBoost: 0.5 });
  assert.equal(computeContinuousMidiPatch('blinder', 127), null);
});

test('matchMidiMappings respects exact channel and omni (-1) wildcard', () => {
  const mappings = [
    { targetId: 'masterDimmer' as const, type: 'cc' as const, channel: -1, number: 7 },
    { targetId: 'moverDimmer' as const, type: 'cc' as const, channel: 2, number: 7 },
    { targetId: 'cue1' as const, type: 'note' as const, channel: 0, number: 36 },
  ];
  const matchedCh0 = matchMidiMappings(mappings, {
    type: 'cc',
    channel: 0,
    number: 7,
    value: 90,
    isRelease: false,
  });
  assert.deepEqual(
    matchedCh0.map((m) => m.targetId),
    ['masterDimmer']
  );

  const matchedCh2 = matchMidiMappings(mappings, {
    type: 'cc',
    channel: 2,
    number: 7,
    value: 90,
    isRelease: false,
  });
  assert.deepEqual(
    matchedCh2.map((m) => m.targetId),
    ['masterDimmer', 'moverDimmer']
  );
});

test('upsertMidiMapping, removeMidiMapping, and formatMidiBinding work cleanly', () => {
  const updated = upsertMidiMapping(DEFAULT_MIDI_MAPPINGS, {
    targetId: 'masterDimmer',
    type: 'cc',
    channel: 1,
    number: 22,
  });
  const master = updated.find((m) => m.targetId === 'masterDimmer');
  assert.equal(formatMidiBinding(master), 'CC 22 · Ch 2');
  assert.equal(
    updated.filter((m) => m.targetId === 'masterDimmer').length,
    1
  );

  const removed = removeMidiMapping(updated, 'masterDimmer');
  assert.equal(removed.find((m) => m.targetId === 'masterDimmer'), undefined);
  assert.equal(formatMidiBinding(undefined), 'Unmapped');
});
