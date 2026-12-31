import {
  CameraPreset,
  ColorPalette,
  LightingState,
  MovementProgramMeta,
  ShowCue,
} from './types';

/**
 * Complete 14-item Sharpy Beam Color Palette:
 * 11 crisp solid/paired hues + 3 dynamic color FX (Rainbow sweep, RGB cycle, Fire effect).
 */
export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'white',
    name: 'White',
    primary: '#f8fafc',
    secondary: '#dbeafe',
    accent: '#ffffff',
    fxMode: 'static',
    swatch: '#f8fafc',
  },
  {
    id: 'amber',
    name: 'Amber',
    primary: '#f59e0b',
    secondary: '#fde68a',
    accent: '#fef3c7',
    fxMode: 'static',
    swatch: '#f59e0b',
  },
  {
    id: 'red',
    name: 'Red',
    primary: '#ef4444',
    secondary: '#fca5a5',
    accent: '#fee2e2',
    fxMode: 'static',
    swatch: '#ef4444',
  },
  {
    id: 'green',
    name: 'Green',
    primary: '#22c55e',
    secondary: '#86efac',
    accent: '#dcfce7',
    fxMode: 'static',
    swatch: '#22c55e',
  },
  {
    id: 'blue',
    name: 'Blue',
    primary: '#3b82f6',
    secondary: '#93c5fd',
    accent: '#dbeafe',
    fxMode: 'static',
    swatch: '#3b82f6',
  },
  {
    id: 'cyan',
    name: 'Cyan',
    primary: '#06b6d4',
    secondary: '#67e8f9',
    accent: '#cffafe',
    fxMode: 'static',
    swatch: '#06b6d4',
  },
  {
    id: 'magenta',
    name: 'Magenta',
    primary: '#ec4899',
    secondary: '#f9a8d4',
    accent: '#fce7f3',
    fxMode: 'static',
    swatch: '#ec4899',
  },
  {
    id: 'yellow',
    name: 'Yellow',
    primary: '#eab308',
    secondary: '#fef08a',
    accent: '#fef9c3',
    fxMode: 'static',
    swatch: '#eab308',
  },
  {
    id: 'orange',
    name: 'Orange',
    primary: '#f97316',
    secondary: '#fdba74',
    accent: '#ffedd5',
    fxMode: 'static',
    swatch: '#f97316',
  },
  {
    id: 'violet',
    name: 'Violet',
    primary: '#8b5cf6',
    secondary: '#c4b5fd',
    accent: '#ede9fe',
    fxMode: 'static',
    swatch: '#8b5cf6',
  },
  {
    id: 'teal',
    name: 'Teal',
    primary: '#14b8a6',
    secondary: '#5eead4',
    accent: '#ccfbf1',
    fxMode: 'static',
    swatch: '#14b8a6',
  },
  {
    id: 'rainbow',
    name: 'Rainbow Sweep',
    primary: '#f59e0b',
    secondary: '#06b6d4',
    accent: '#ffffff',
    fxMode: 'rainbow',
    swatch: 'linear-gradient(90deg, #ef4444, #f59e0b, #22c55e, #06b6d4, #8b5cf6, #ec4899)',
  },
  {
    id: 'rgb-cycle',
    name: 'RGB Cycle',
    primary: '#ef4444',
    secondary: '#3b82f6',
    accent: '#22c55e',
    fxMode: 'rgb-cycle',
    swatch: 'linear-gradient(90deg, #ef4444 0%, #ef4444 33%, #22c55e 33%, #22c55e 66%, #3b82f6 66%, #3b82f6 100%)',
  },
  {
    id: 'fire',
    name: 'Fire Effect',
    primary: '#f97316',
    secondary: '#dc2626',
    accent: '#fef08a',
    fxMode: 'fire',
    swatch: 'linear-gradient(90deg, #7f1d1d, #ef4444, #f97316, #fde047)',
  },
];

/**
 * 38 Professional DMX Movement Programs organized across 4 banks.
 */
export const MOVEMENT_PROGRAMS: MovementProgramMeta[] = [
  // Core (8)
  { id: 'sweep', label: 'Sweep', category: 'Core' },
  { id: 'fan', label: 'Fan', category: 'Core' },
  { id: 'cross', label: 'Cross', category: 'Core' },
  { id: 'wave', label: 'Wave', category: 'Core' },
  { id: 'circle', label: 'Circle', category: 'Core' },
  { id: 'chase', label: 'Chase', category: 'Core' },
  { id: 'random', label: 'Random', category: 'Core' },
  { id: 'still', label: 'Still', category: 'Core' },

  // Symmetry (10)
  { id: 'mirror', label: 'Mirror', category: 'Symmetry' },
  { id: 'v-wave', label: 'V-Wave', category: 'Symmetry' },
  { id: 'split-ud', label: 'Up/Down Split', category: 'Symmetry' },
  { id: 'scissor', label: 'Scissor X', category: 'Symmetry' },
  { id: 'pinch', label: 'Center Pinch', category: 'Symmetry' },
  { id: 'pyramid', label: 'Pyramid', category: 'Symmetry' },
  { id: 'wing-flap', label: 'Wing Flap', category: 'Symmetry' },
  { id: 'prism-fan', label: 'Prism Fan', category: 'Symmetry' },
  { id: 'crisscross-fan', label: 'Criss-Cross Fan', category: 'Symmetry' },
  { id: 'prism-tunnel', label: 'Prism Tunnel', category: 'Symmetry' },

  // Pulse (9)
  { id: 'nod', label: 'Nod', category: 'Pulse' },
  { id: 'heartbeat', label: 'Heartbeat', category: 'Pulse' },
  { id: 'staccato', label: 'Staccato', category: 'Pulse' },
  { id: 'alternating', label: 'Alt Stomp', category: 'Pulse' },
  { id: 'ripple', label: 'Ripple', category: 'Pulse' },
  { id: 'waterfall', label: 'Waterfall', category: 'Pulse' },
  { id: 'burst', label: 'Star Burst', category: 'Pulse' },
  { id: 'horizon', label: 'Horizon Scan', category: 'Pulse' },
  { id: 'starburst', label: 'Starburst', category: 'Pulse' },

  // Show (11)
  { id: 'figure8', label: 'Figure 8', category: 'Show' },
  { id: 'sky', label: 'Sky Cannon', category: 'Show' },
  { id: 'windmill', label: 'Windmill', category: 'Show' },
  { id: 'spiral', label: 'Spiral', category: 'Show' },
  { id: 'tornado', label: 'Tornado', category: 'Show' },
  { id: 'matrix', label: 'Matrix Tilt', category: 'Show' },
  { id: 'crowd-sweep', label: 'Crowd Sweep', category: 'Show' },
  { id: 'finale', label: 'Grand Finale', category: 'Show' },
  { id: 'spiral-vortex', label: 'Spiral Vortex', category: 'Show' },
  { id: 'lissajous', label: 'Lissajous', category: 'Show' },
  { id: 'double-helix', label: 'Double Helix', category: 'Show' },
];

export const DEFAULT_LIGHTING_STATE: LightingState = {
  masterDimmer: 0.94,
  blackout: false,
  autoShow: false,

  paletteId: 'amber',
  primaryColor: '#f59e0b',
  secondaryColor: '#38bdf8',
  accentColor: '#fef3c7',
  colorFxMode: 'static',

  fixtureGroup: 'all',
  movementPattern: 'fan',
  movementSpeed: 0.85,
  movementIntensity: 1.0,
  phaseSpread: 0.58,
  beamZoom: 0.24,
  beamStyle: 'standard',
  manualPan: 0,
  manualTilt: 0.08,
  moverDimmer: 1.0,

  strobeRate: 0.0,
  strobeChaseMode: 'wave',
  strobeBrightness: 0.92,
  strobeColor: '#ffffff',
  strobeColorMode: 'solid',
  strobeWaveEnabled: true,
  strobeWaveShape: 'knight',
  strobeWaveDirection: 'pingpong',
  strobeWaveSpeed: 1.35,
  strobeWaveWidth: 2.1,
  strobeWavePhase: 0.35,
  strobeBankMask: 15,
  strobeLetterSeq: 'off',

  redWaveIntensity: 0.9,
  redWaveSpeed: 1.0,
  redWavePattern: 'center-out',
  redWaveColor: '#ff1c31',
  redWaveColorMode: 'solid',
  touchDeckFx: 'none',

  hazeDensity: 0.58,
  fogDensity: 0.42,
  smokeDensity: 0,
  hazeDriftSpeed: 0.85,
  hazeBeamBoost: 1.15,
  wingFold: 0,
  environmentMode: 'night',
  cameraAutoRotate: false,
  cameraAutoRotateSpeed: 1.2,

  enableMovers: true,
  enableBlueEye: true,
  enableStrobes: true,
  enableRedWaves: true,
  enableRearPods: true,
  showFloorPools: true,
  showBeams: true,
  showEnvironment: true,
  showStreetLamps: true,

  bpm: 128,
  audioReactivity: 0.86,
  audioStyle: 'edm',

  activeCueId: 'cue-1',
};

export const DEFAULT_CUES: ShowCue[] = [
  {
    id: 'cue-1',
    name: 'Grand Fan',
    description: 'Signature wide amber & cyan fan across all 60 Blue-Eye Sharpies',
    accent: '#f59e0b',
    patch: {
      paletteId: 'amber',
      primaryColor: '#f59e0b',
      secondaryColor: '#38bdf8',
      accentColor: '#fef3c7',
      colorFxMode: 'static',
      movementPattern: 'fan',
      movementSpeed: 0.82,
      movementIntensity: 1.0,
      phaseSpread: 0.58,
      beamZoom: 0.24,
      moverDimmer: 1.0,
      strobeRate: 0,
      strobeChaseMode: 'wave',
      strobeBrightness: 0.92,
      redWaveIntensity: 0.9,
      hazeDensity: 0.62,
    },
  },
  {
    id: 'cue-2',
    name: 'Red Wave Cross',
    description: 'Aggressive criss-crossing crimson beams with glowing 19 Red Wave LED bars',
    accent: '#ef4444',
    patch: {
      paletteId: 'red',
      primaryColor: '#ef4444',
      secondaryColor: '#f97316',
      accentColor: '#fee2e2',
      colorFxMode: 'static',
      movementPattern: 'cross',
      movementSpeed: 0.95,
      movementIntensity: 1.15,
      phaseSpread: 0.62,
      beamZoom: 0.16,
      moverDimmer: 1.0,
      strobeRate: 0.2,
      strobeChaseMode: 'center',
      strobeBrightness: 0.95,
      redWaveIntensity: 1.0,
      hazeDensity: 0.72,
    },
  },
  {
    id: 'cue-3',
    name: 'V-Wave Drop',
    description: 'Synchronized V-Wave cyan beams with alternating LED matrix strobe chase',
    accent: '#06b6d4',
    patch: {
      paletteId: 'cyan',
      primaryColor: '#06b6d4',
      secondaryColor: '#3b82f6',
      accentColor: '#cffafe',
      colorFxMode: 'static',
      movementPattern: 'v-wave',
      movementSpeed: 1.08,
      movementIntensity: 1.1,
      phaseSpread: 0.78,
      beamZoom: 0.22,
      moverDimmer: 0.96,
      strobeRate: 0.36,
      strobeChaseMode: 'wave',
      strobeBrightness: 0.96,
      redWaveIntensity: 0.85,
      hazeDensity: 0.68,
    },
  },
  {
    id: 'cue-4',
    name: 'Rainbow Sweep',
    description: 'Full-spectrum rainbow sweep across the fold-out wing truss',
    accent: '#a855f7',
    patch: {
      paletteId: 'rainbow',
      primaryColor: '#f59e0b',
      secondaryColor: '#06b6d4',
      accentColor: '#ffffff',
      colorFxMode: 'rainbow',
      movementPattern: 'sweep',
      movementSpeed: 0.9,
      movementIntensity: 1.05,
      phaseSpread: 0.72,
      beamZoom: 0.26,
      moverDimmer: 1.0,
      strobeRate: 0.14,
      strobeChaseMode: 'alt',
      strobeBrightness: 0.88,
      redWaveIntensity: 0.95,
      hazeDensity: 0.74,
    },
  },
  {
    id: 'cue-5',
    name: 'Fire Inferno',
    description: 'Flickering fire effect beams paired with high-speed matrix strobe bursts',
    accent: '#f97316',
    patch: {
      paletteId: 'fire',
      primaryColor: '#f97316',
      secondaryColor: '#dc2626',
      accentColor: '#fef08a',
      colorFxMode: 'fire',
      movementPattern: 'tornado',
      movementSpeed: 1.32,
      movementIntensity: 1.2,
      phaseSpread: 0.82,
      beamZoom: 0.18,
      moverDimmer: 1.0,
      strobeRate: 0.62,
      strobeChaseMode: 'random',
      strobeBrightness: 1.0,
      redWaveIntensity: 1.0,
      hazeDensity: 0.8,
    },
  },
  {
    id: 'cue-6',
    name: 'Grand Finale',
    description: 'RGB cycle sky cannons and full SM Audio bass wall finale',
    accent: '#22c55e',
    patch: {
      paletteId: 'rgb-cycle',
      primaryColor: '#ef4444',
      secondaryColor: '#3b82f6',
      accentColor: '#22c55e',
      colorFxMode: 'rgb-cycle',
      movementPattern: 'finale',
      movementSpeed: 1.08,
      movementIntensity: 1.25,
      phaseSpread: 0.62,
      beamZoom: 0.28,
      moverDimmer: 1.0,
      strobeRate: 0.3,
      strobeChaseMode: 'center',
      strobeBrightness: 0.96,
      redWaveIntensity: 1.0,
      hazeDensity: 0.76,
    },
  },
];

/**
 * 5 requested cinematic camera angles covering the full truck & stage rig.
 */
export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'frontTruck',
    label: 'Front Truck',
    position: [0, 3.05, 16.0],
    target: [0, 2.55, 0],
    fov: 42,
  },
  {
    id: 'stageClose',
    label: 'Stage Close',
    position: [1.4, 1.85, 8.8],
    target: [0, 3.0, -0.2],
    fov: 48,
  },
  {
    id: 'sideAngle',
    label: 'Side Angle',
    position: [-12.2, 3.6, 5.8],
    target: [0, 2.65, -1.6],
    fov: 44,
  },
  {
    id: 'birdsEye',
    label: "Bird's Eye",
    position: [0, 14.5, 10.6],
    target: [0, 1.8, -0.6],
    fov: 48,
  },
  {
    id: 'djBooth',
    label: 'DJ Booth',
    position: [0.0, 1.85, 7.65],
    target: [0, 3.15, -0.5],
    fov: 54,
  },
];

export const CUES_STORAGE_KEY = 'moy_anna_prady_cues_v2';

export function loadSavedCues(): ShowCue[] {
  try {
    const raw = window.localStorage.getItem(CUES_STORAGE_KEY);
    if (!raw) return DEFAULT_CUES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === DEFAULT_CUES.length) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CUES;
}

export function persistSavedCues(cues: ShowCue[]): void {
  try {
    window.localStorage.setItem(CUES_STORAGE_KEY, JSON.stringify(cues));
  } catch {
    // ignore storage errors
  }
}
