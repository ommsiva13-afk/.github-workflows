import test from 'node:test';
import assert from 'node:assert/strict';
import { ATMOSPHERE_PRESETS, computeAtmosphereMetrics } from './atmosphere';

test('higher fogDensity monotonically increases fogExpDensity and fogMistOpacity', () => {
  const low = computeAtmosphereMetrics(
    { hazeDensity: 0.5, fogDensity: 0.1, smokeDensity: 0, hazeDriftSpeed: 0.8, hazeBeamBoost: 1.0 },
    'night'
  );
  const high = computeAtmosphereMetrics(
    { hazeDensity: 0.5, fogDensity: 0.9, smokeDensity: 0, hazeDriftSpeed: 0.8, hazeBeamBoost: 1.0 },
    'night'
  );
  assert.ok(high.fogExpDensity > low.fogExpDensity);
  assert.ok(high.fogMistOpacity > low.fogMistOpacity);
  assert.ok(high.fogMistSize > low.fogMistSize);
});

test('higher hazeDensity and hazeBeamBoost increase beamScatterScale and particle opacity', () => {
  const low = computeAtmosphereMetrics(
    { hazeDensity: 0.1, fogDensity: 0.3, smokeDensity: 0, hazeDriftSpeed: 0.5, hazeBeamBoost: 0.8 },
    'night'
  );
  const high = computeAtmosphereMetrics(
    { hazeDensity: 0.95, fogDensity: 0.3, smokeDensity: 0, hazeDriftSpeed: 1.5, hazeBeamBoost: 1.7 },
    'night'
  );
  assert.ok(high.beamScatterScale > low.beamScatterScale);
  assert.ok(high.hazeParticleOpacity > low.hazeParticleOpacity);
  assert.ok(high.particleDriftSpeed > low.particleDriftSpeed);
  assert.ok(high.beamTimeScale > low.beamTimeScale);
});

test('higher smokeDensity boosts billowing smoke plume, fog density, and beam scattering', () => {
  const off = computeAtmosphereMetrics(
    { hazeDensity: 0.5, fogDensity: 0.4, smokeDensity: 0, hazeDriftSpeed: 0.8, hazeBeamBoost: 1.1 },
    'night'
  );
  const max = computeAtmosphereMetrics(
    { hazeDensity: 0.5, fogDensity: 0.4, smokeDensity: 1.0, hazeDriftSpeed: 0.8, hazeBeamBoost: 1.1 },
    'night'
  );
  assert.equal(off.smokeOpacity, 0);
  assert.ok(max.smokeOpacity > off.smokeOpacity);
  assert.ok(max.smokeSize > off.smokeSize);
  assert.ok(max.smokeRiseSpeed > off.smokeRiseSpeed);
  assert.ok(max.fogExpDensity > off.fogExpDensity);
  assert.ok(max.beamScatterScale > off.beamScatterScale);
});

test('day mode suppresses night haze particles while preserving mild fog and visible smoke', () => {
  const day = computeAtmosphereMetrics(
    { hazeDensity: 1.0, fogDensity: 0.8, smokeDensity: 0.8, hazeDriftSpeed: 1.0, hazeBeamBoost: 1.5 },
    'day'
  );
  assert.equal(day.hazeParticleOpacity, 0);
  assert.ok(day.fogExpDensity > 0);
  assert.ok(day.fogMistOpacity > 0);
  assert.ok(day.smokeOpacity > 0);
});

test('values outside valid ranges are safely clamped', () => {
  const clamped = computeAtmosphereMetrics(
    { hazeDensity: 5, fogDensity: -2, smokeDensity: 3, hazeDriftSpeed: 99, hazeBeamBoost: 0.01 },
    'night'
  );
  const normal = computeAtmosphereMetrics(
    { hazeDensity: 1, fogDensity: 0, smokeDensity: 1, hazeDriftSpeed: 2, hazeBeamBoost: 0.5 },
    'night'
  );
  assert.deepEqual(clamped, normal);
});

test('ATMOSPHERE_PRESETS are ordered from clear to heavy fog', () => {
  assert.equal(ATMOSPHERE_PRESETS.length, 4);
  assert.ok(ATMOSPHERE_PRESETS[0].patch.hazeDensity < ATMOSPHERE_PRESETS[3].patch.hazeDensity);
  assert.ok(ATMOSPHERE_PRESETS[0].patch.fogDensity < ATMOSPHERE_PRESETS[3].patch.fogDensity);
  assert.ok(ATMOSPHERE_PRESETS[0].patch.smokeDensity < ATMOSPHERE_PRESETS[3].patch.smokeDensity);
});
