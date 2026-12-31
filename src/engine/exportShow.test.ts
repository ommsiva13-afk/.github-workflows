import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShowExportFilename,
  buildShowExportPayload,
  serializeShowExport,
} from './exportShow';
import { DEFAULT_CUES, DEFAULT_LIGHTING_STATE } from './presets';

test('buildShowExportPayload includes metadata, settings, camera preset, and all cues', () => {
  const fixedDate = new Date('2026-12-25T08:05:09.000Z');
  const customState = {
    ...DEFAULT_LIGHTING_STATE,
    bpm: 142,
    strobeColor: '#ff00aa',
    primaryColor: '#22c55e',
  };

  const payload = buildShowExportPayload(customState, DEFAULT_CUES, 'djBooth', fixedDate);

  assert.equal(payload.format, 'moy-anna-prady-dmx-show');
  assert.equal(payload.version, 1);
  assert.equal(payload.exportedAt, '2026-12-25T08:05:09.000Z');
  assert.equal(payload.cameraPresetId, 'djBooth');
  assert.equal(payload.lightingState.bpm, 142);
  assert.equal(payload.lightingState.strobeColor, '#ff00aa');
  assert.equal(payload.lightingState.primaryColor, '#22c55e');
  assert.equal(payload.cues.length, DEFAULT_CUES.length);
  assert.deepEqual(payload.cues[0], DEFAULT_CUES[0]);
});

test('buildShowExportPayload clones state and cues so later mutations do not affect export', () => {
  const state = { ...DEFAULT_LIGHTING_STATE };
  const cues = DEFAULT_CUES.map((c) => ({ ...c, patch: { ...c.patch } }));

  const payload = buildShowExportPayload(state, cues, 'frontTruck', new Date('2026-12-25T00:00:00.000Z'));

  state.bpm = 99;
  cues[0].name = 'Mutated';
  cues[0].patch.beamZoom = 0.99;

  assert.equal(payload.lightingState.bpm, DEFAULT_LIGHTING_STATE.bpm);
  assert.equal(payload.cues[0].name, DEFAULT_CUES[0].name);
  assert.equal(payload.cues[0].patch.beamZoom, DEFAULT_CUES[0].patch.beamZoom);
});

test('serializeShowExport produces valid pretty-printed JSON round-trip', () => {
  const payload = buildShowExportPayload(
    DEFAULT_LIGHTING_STATE,
    DEFAULT_CUES,
    'stageClose',
    new Date('2026-12-25T08:00:00.000Z')
  );
  const json = serializeShowExport(payload);

  assert.ok(json.includes('\n  "format": "moy-anna-prady-dmx-show"'));
  const parsed = JSON.parse(json);
  assert.deepEqual(parsed, payload);
});

test('buildShowExportFilename formats a safe timestamped .json filename', () => {
  const filename = buildShowExportFilename(new Date('2026-12-25T08:05:09.000Z'));
  assert.equal(filename, 'moy-anna-prady-show-2026-12-25-080509.json');
  assert.equal(/^[a-z0-9-]+\.json$/.test(filename), true);
});
