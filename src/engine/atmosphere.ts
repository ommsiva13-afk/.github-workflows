import { EnvironmentMode } from './types';

export interface AtmosphereInput {
  hazeDensity: number; // 0..1
  fogDensity: number; // 0..1
  smokeDensity: number; // 0..1 continuous heavy concert smoke generator
  hazeDriftSpeed: number; // 0..2
  hazeBeamBoost: number; // 0.5..2.0
}

export interface AtmosphereMetrics {
  fogExpDensity: number;
  hazeParticleOpacity: number;
  hazeParticleSize: number;
  fogMistOpacity: number;
  fogMistSize: number;
  smokeOpacity: number;
  smokeSize: number;
  smokeRiseSpeed: number;
  smokeSpread: number;
  beamScatterScale: number;
  shaderHazeUniform: number;
  particleDriftSpeed: number;
  mistDriftSpeed: number;
  beamTimeScale: number;
}

export interface AtmospherePreset {
  id: 'clear' | 'club' | 'arena' | 'heavy';
  label: string;
  patch: AtmosphereInput;
}

export const ATMOSPHERE_PRESETS: AtmospherePreset[] = [
  {
    id: 'clear',
    label: 'Clear Air',
    patch: { hazeDensity: 0.12, fogDensity: 0.1, smokeDensity: 0, hazeDriftSpeed: 0.35, hazeBeamBoost: 0.8 },
  },
  {
    id: 'club',
    label: 'Club Haze',
    patch: { hazeDensity: 0.58, fogDensity: 0.42, smokeDensity: 0.18, hazeDriftSpeed: 0.85, hazeBeamBoost: 1.15 },
  },
  {
    id: 'arena',
    label: 'Arena Beams',
    patch: { hazeDensity: 0.86, fogDensity: 0.62, smokeDensity: 0.48, hazeDriftSpeed: 1.2, hazeBeamBoost: 1.55 },
  },
  {
    id: 'heavy',
    label: 'Heavy Fog',
    patch: { hazeDensity: 1.0, fogDensity: 0.95, smokeDensity: 0.92, hazeDriftSpeed: 1.65, hazeBeamBoost: 1.85 },
  },
];

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function computeAtmosphereMetrics(
  input: AtmosphereInput,
  env: EnvironmentMode
): AtmosphereMetrics {
  const haze = clamp01(input.hazeDensity);
  const fog = clamp01(input.fogDensity);
  const smoke = clamp01(input.smokeDensity);
  const drift = Math.max(0, Math.min(2, input.hazeDriftSpeed));
  const boost = Math.max(0.5, Math.min(2.0, input.hazeBeamBoost));

  if (env === 'day') {
    return {
      fogExpDensity: 0.002 + fog * 0.009 + smoke * 0.008,
      hazeParticleOpacity: 0,
      hazeParticleSize: 0.14,
      fogMistOpacity: fog * 0.06,
      fogMistSize: 0.9 + fog * 0.6,
      smokeOpacity: smoke * 0.28,
      smokeSize: 1.8 + smoke * 1.9,
      smokeRiseSpeed: 0.45 + smoke * 0.85 + drift * 0.28,
      smokeSpread: 1.1 + smoke * 1.6,
      beamScatterScale: (0.2 + haze * 0.18 + smoke * 0.12) * boost,
      shaderHazeUniform: Math.min(1, haze + smoke * 0.25),
      particleDriftSpeed: 0.008 + drift * 0.025,
      mistDriftSpeed: 0.005 + drift * 0.018,
      beamTimeScale: 0.35 + drift * 0.85,
    };
  }

  if (env === 'dusk') {
    return {
      fogExpDensity: 0.004 + fog * 0.018 + haze * 0.006 + smoke * 0.012,
      hazeParticleOpacity: 0.04 + haze * 0.22,
      hazeParticleSize: 0.12 + haze * 0.1,
      fogMistOpacity: 0.03 + fog * 0.18,
      fogMistSize: 1.0 + fog * 0.85,
      smokeOpacity: smoke * 0.36,
      smokeSize: 2.1 + smoke * 2.25,
      smokeRiseSpeed: 0.5 + smoke * 1.0 + drift * 0.32,
      smokeSpread: 1.2 + smoke * 1.85,
      beamScatterScale: (0.36 + haze * 0.56 + smoke * 0.28) * boost,
      shaderHazeUniform: Math.min(1, haze + smoke * 0.32),
      particleDriftSpeed: 0.01 + drift * 0.032,
      mistDriftSpeed: 0.006 + drift * 0.022,
      beamTimeScale: 0.35 + drift * 0.85,
    };
  }

  // Night mode: maximal volumetric beam readability and dramatic heavy concert smoke
  return {
    fogExpDensity: 0.006 + fog * 0.03 + haze * 0.01 + smoke * 0.018,
    hazeParticleOpacity: 0.06 + haze * 0.38,
    hazeParticleSize: 0.12 + haze * 0.14,
    fogMistOpacity: 0.04 + fog * 0.28,
    fogMistSize: 1.15 + fog * 1.1,
    smokeOpacity: smoke * 0.44,
    smokeSize: 2.3 + smoke * 2.6,
    smokeRiseSpeed: 0.55 + smoke * 1.15 + drift * 0.36,
    smokeSpread: 1.3 + smoke * 2.1,
    beamScatterScale: (0.56 + haze * 0.88 + smoke * 0.42) * boost,
    shaderHazeUniform: Math.min(1, haze + smoke * 0.38),
    particleDriftSpeed: 0.012 + drift * 0.04,
    mistDriftSpeed: 0.007 + drift * 0.026,
    beamTimeScale: 0.35 + drift * 0.85,
  };
}
