import assert from 'node:assert/strict';
import test from 'node:test';
import {
  autoPatchAll,
  buildUniverseMap,
  createDefaultDmxPatches,
  detectChannelMapDuplicates,
  detectPatchConflicts,
  formatDmxAddress,
  getEndAddress,
} from './dmxPatch';

test('default DMX patch assigns all 60 moving heads cleanly to Universe 1 (1..480)', () => {
  const patches = createDefaultDmxPatches();
  assert.equal(patches.length, 60);
  assert.equal(patches[0].universe, 1);
  assert.equal(patches[0].startAddress, 1);
  assert.equal(getEndAddress(patches[0]), 8);
  assert.equal(patches[59].startAddress, 473);
  assert.equal(getEndAddress(patches[59]), 480);
  const conflicts = detectPatchConflicts(patches);
  assert.equal(conflicts.conflictCount, 0);
  assert.equal(conflicts.overflowIds.length, 0);
});

test('detectPatchConflicts catches overlapping addresses and 512 overflow', () => {
  const patches = createDefaultDmxPatches();
  patches[1] = { ...patches[1], startAddress: 5 }; // overlaps fixture 0 (1..8)
  patches[59] = { ...patches[59], startAddress: 510 }; // overflows 512 in 8ch mode

  const conflicts = detectPatchConflicts(patches);
  assert.ok(conflicts.byFixtureId[patches[0].id]?.includes(patches[1].id));
  assert.ok(conflicts.byFixtureId[patches[1].id]?.includes(patches[0].id));
  assert.ok(conflicts.overflowIds.includes(patches[59].id));
});

test('autoPatchAll rolls cleanly into Universe 2 in 16ch mode with zero conflicts', () => {
  const base = createDefaultDmxPatches();
  const repatched = autoPatchAll(base, { startUniverse: 1, startAddress: 1, channelMode: 16 });
  assert.equal(repatched[0].universe, 1);
  assert.equal(repatched[0].startAddress, 1);
  assert.equal(repatched[31].universe, 1);
  assert.equal(getEndAddress(repatched[31]), 512);
  assert.equal(repatched[32].universe, 2);
  assert.equal(repatched[32].startAddress, 1);

  const conflicts = detectPatchConflicts(repatched);
  assert.equal(conflicts.conflictCount, 0);
});

test('buildUniverseMap marks free, used, and conflict slots accurately', () => {
  const patches = createDefaultDmxPatches();
  patches[1] = { ...patches[1], startAddress: 8 }; // collides on channel 8 only
  const map = buildUniverseMap(patches, 1);
  assert.equal(map.length, 512);
  assert.equal(map[0].status, 'used');
  assert.equal(map[7].status, 'conflict'); // ch 8 (0-based 7)
  assert.equal(map[511].status, 'free');
});

test('detectChannelMapDuplicates flags duplicate and out-of-footprint offsets', () => {
  const patches = createDefaultDmxPatches();
  const bad = {
    ...patches[0],
    channelMode: 8 as const,
    channelMap: { ...patches[0].channelMap, pan: 1, gobo: 12 }, // pan duplicates dimmer(1), gobo>8
  };
  const dupes = detectChannelMapDuplicates(bad);
  assert.ok(dupes.includes('dimmer'));
  assert.ok(dupes.includes('pan'));
  assert.ok(dupes.includes('gobo'));
  assert.equal(formatDmxAddress(2, 5), 'U2.005');
});
