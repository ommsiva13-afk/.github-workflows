import { ATMOSPHERE_PRESETS, AtmosphereInput } from './atmosphere';
import { CAMERA_PRESETS } from './presets';
import {
  CameraPresetId,
  ChaseBank,
  DirectorConfig,
  DirectorOrder,
  DirectorPhase,
  DirectorPhraseBeats,
  DirectorState,
  DirectorStyle,
  LightingState,
  MomentaryFx,
  ShowCue,
  StrobeWaveDirection,
  StrobeWaveShape,
} from './types';

export const DIRECTOR_STORAGE_KEY = 'moy_director_config_v1';

export const DIRECTOR_STYLES: { id: DirectorStyle; label: string; hint: string }[] = [
  { id: 'balanced', label: 'Balanced', hint: 'Cycles Intro, Build, Drop & Breakdown' },
  { id: 'festival', label: 'Festival Drop', hint: 'High-energy builds, chases & drop FX' },
  { id: 'chill', label: 'Chill Sweep', hint: 'Smooth cues, soft waves & ambient haze' },
  { id: 'chaos', label: 'Chaos', hint: 'Fast unpredictable swaps & big hits' },
];

export const DIRECTOR_PHRASE_OPTIONS: DirectorPhraseBeats[] = [4, 8, 16, 32];

export const DIRECTOR_ORDER_OPTIONS: { id: DirectorOrder; label: string }[] = [
  { id: 'sequential', label: 'Sequential' },
  { id: 'shuffle', label: 'Shuffle' },
  { id: 'energy', label: 'Energy' },
];

export const DEFAULT_DIRECTOR_CONFIG: DirectorConfig = {
  style: 'balanced',
  phraseBeats: 16,
  order: 'energy',
  cycleCues: true,
  cycleChases: true,
  cycleStrobeWaves: true,
  cycleAtmosphere: true,
  cycleCameras: false,
  triggerDrops: true,
};

export interface StrobeWavePreset {
  label: string;
  shape: StrobeWaveShape;
  direction: StrobeWaveDirection;
  speed: number;
  width: number;
}

const WAVE_PRESETS_BY_PHASE: Record<DirectorPhase, StrobeWavePreset[]> = {
  intro: [
    { label: 'Slow Sine Sweep', shape: 'sine', direction: 'pingpong', speed: 0.75, width: 2.8 },
    { label: 'Wide Center Breathe', shape: 'split-out', direction: 'pingpong', speed: 0.65, width: 3.2 },
  ],
  build: [
    { label: 'Knight Scanner', shape: 'knight', direction: 'pingpong', speed: 1.85, width: 1.8 },
    { label: 'Rising Converge', shape: 'split-in', direction: 'left-right', speed: 1.6, width: 2.1 },
    { label: 'Twin Chase', shape: 'double', direction: 'right-left', speed: 1.75, width: 1.7 },
  ],
  drop: [
    { label: 'Double Impact Wave', shape: 'double', direction: 'pingpong', speed: 2.6, width: 1.4 },
    { label: 'Burst Split-Out', shape: 'split-out', direction: 'left-right', speed: 2.85, width: 1.5 },
    { label: 'Hard Pulse Sweep', shape: 'pulse', direction: 'right-left', speed: 2.5, width: 1.2 },
  ],
  breakdown: [
    { label: 'Drift Ping-Pong', shape: 'sine', direction: 'right-left', speed: 0.9, width: 3.0 },
    { label: 'Soft Inward Glide', shape: 'split-in', direction: 'pingpong', speed: 0.85, width: 2.6 },
  ],
};

const DROP_FX_POOL: { key: keyof MomentaryFx; label: string; durationMs: number }[] = [
  { key: 'co2Jets', label: 'CO2 Jets', durationMs: 1100 },
  { key: 'sparks', label: 'Cold Sparks', durationMs: 1450 },
  { key: 'blinder', label: 'Blinder Hit', durationMs: 420 },
  { key: 'strobeBurst', label: 'Strobe Burst', durationMs: 900 },
  { key: 'dropBurst', label: 'Drop Blinder Burst', durationMs: 1100 },
  { key: 'confetti', label: 'Confetti', durationMs: 1600 },
];

export interface DirectorDropTrigger {
  key: keyof MomentaryFx;
  label: string;
  durationMs: number;
}

export interface DirectorDecision {
  nextState: DirectorState;
  targetCueId: string | null;
  targetChaseBankId: string | null;
  strobeWavePatch: Partial<LightingState> | null;
  atmospherePatch: AtmosphereInput | null;
  cameraPresetId: CameraPresetId | null;
  dropFx: DirectorDropTrigger | null;
  summary: string;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function isValidStyle(v: unknown): v is DirectorStyle {
  return v === 'balanced' || v === 'festival' || v === 'chill' || v === 'chaos';
}

function isValidOrder(v: unknown): v is DirectorOrder {
  return v === 'sequential' || v === 'shuffle' || v === 'energy';
}

function isValidPhraseBeats(v: unknown): v is DirectorPhraseBeats {
  return v === 4 || v === 8 || v === 16 || v === 32;
}

export function createDefaultDirectorState(
  config: DirectorConfig = DEFAULT_DIRECTOR_CONFIG
): DirectorState {
  return {
    config: { ...config },
    phase: 'intro',
    activeSource: 'cue',
    beatInPhrase: 0,
    transitionCount: 0,
    lastCueIndex: -1,
    lastChaseIndex: -1,
    lastCameraIndex: 0,
    lastAtmosphereIndex: 1,
    lastWaveIndex: -1,
    lastTransitionLabel: 'Ready for beat sync',
    lastDropFx: null,
  };
}

export function loadSavedDirectorConfig(): DirectorConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_DIRECTOR_CONFIG };
  try {
    const raw = window.localStorage.getItem(DIRECTOR_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DIRECTOR_CONFIG };
    const parsed = JSON.parse(raw) as Partial<DirectorConfig>;
    return {
      style: isValidStyle(parsed.style) ? parsed.style : DEFAULT_DIRECTOR_CONFIG.style,
      phraseBeats: isValidPhraseBeats(parsed.phraseBeats)
        ? parsed.phraseBeats
        : DEFAULT_DIRECTOR_CONFIG.phraseBeats,
      order: isValidOrder(parsed.order) ? parsed.order : DEFAULT_DIRECTOR_CONFIG.order,
      cycleCues:
        typeof parsed.cycleCues === 'boolean'
          ? parsed.cycleCues
          : DEFAULT_DIRECTOR_CONFIG.cycleCues,
      cycleChases:
        typeof parsed.cycleChases === 'boolean'
          ? parsed.cycleChases
          : DEFAULT_DIRECTOR_CONFIG.cycleChases,
      cycleStrobeWaves:
        typeof parsed.cycleStrobeWaves === 'boolean'
          ? parsed.cycleStrobeWaves
          : DEFAULT_DIRECTOR_CONFIG.cycleStrobeWaves,
      cycleAtmosphere:
        typeof parsed.cycleAtmosphere === 'boolean'
          ? parsed.cycleAtmosphere
          : DEFAULT_DIRECTOR_CONFIG.cycleAtmosphere,
      cycleCameras:
        typeof parsed.cycleCameras === 'boolean'
          ? parsed.cycleCameras
          : DEFAULT_DIRECTOR_CONFIG.cycleCameras,
      triggerDrops:
        typeof parsed.triggerDrops === 'boolean'
          ? parsed.triggerDrops
          : DEFAULT_DIRECTOR_CONFIG.triggerDrops,
    };
  } catch {
    return { ...DEFAULT_DIRECTOR_CONFIG };
  }
}

export function persistDirectorConfig(config: DirectorConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DIRECTOR_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeNextPhase(
  current: DirectorPhase,
  style: DirectorStyle,
  energy: number,
  bass: number,
  transitionCount: number
): DirectorPhase {
  const e = clamp01(energy);
  const b = clamp01(bass);

  if (style === 'chill') {
    if (e > 0.85 && b > 0.78) return 'build';
    return transitionCount % 2 === 0 ? 'intro' : 'breakdown';
  }

  if (style === 'chaos') {
    if (b > 0.62 || transitionCount % 3 === 0) return 'drop';
    if (e > 0.45) return 'build';
    return 'breakdown';
  }

  if (style === 'festival') {
    if (current === 'intro') return 'build';
    if (current === 'build') return 'drop';
    if (current === 'drop') return e > 0.68 && transitionCount % 3 !== 0 ? 'drop' : 'breakdown';
    return 'build';
  }

  // Balanced 4-phase arc with subtle energy push
  if (current === 'intro') return e > 0.72 ? 'drop' : 'build';
  if (current === 'build') return 'drop';
  if (current === 'drop') return 'breakdown';
  return 'intro';
}

function pickIndex(
  count: number,
  lastIndex: number,
  order: DirectorOrder,
  energy: number,
  rng: () => number
): number {
  if (count <= 1) return 0;
  if (order === 'sequential') {
    return (lastIndex + 1 + count) % count;
  }
  if (order === 'energy') {
    const biased = Math.floor(clamp01(energy) * count);
    if (biased !== lastIndex && biased < count) return biased;
    return (biased + 1) % count;
  }
  // Shuffle without immediate repeat
  const raw = Math.floor(clamp01(rng()) * (count - 1));
  return raw >= lastIndex && lastIndex >= 0 ? raw + 1 : raw;
}

function pickAtmosphereIndex(
  phase: DirectorPhase,
  style: DirectorStyle,
  lastIndex: number
): number {
  // ATMOSPHERE_PRESETS: 0=clear, 1=club, 2=arena, 3=heavy
  const maxIdx = ATMOSPHERE_PRESETS.length - 1;
  let desired: number[];
  if (style === 'chill') {
    desired = [0, 1];
  } else if (phase === 'intro' || phase === 'breakdown') {
    desired = [1, 0];
  } else if (phase === 'build') {
    desired = [1, 2];
  } else {
    desired = style === 'festival' ? [2, 3] : [2, 1, 3];
  }
  const choice = desired.find((idx) => idx !== lastIndex) ?? desired[0];
  return Math.max(0, Math.min(maxIdx, choice));
}

function chooseSource(
  state: DirectorState,
  phase: DirectorPhase,
  cueCount: number,
  chaseCount: number,
  energy: number
): 'cue' | 'chase' | null {
  const canCue = state.config.cycleCues && cueCount > 0;
  const canChase = state.config.cycleChases && chaseCount > 0;
  if (!canCue && !canChase) return null;
  if (canCue && !canChase) return 'cue';
  if (!canCue && canChase) return 'chase';

  if (state.config.style === 'chill') return 'cue';
  if (state.config.style === 'chaos') {
    return state.activeSource === 'cue' ? 'chase' : 'cue';
  }
  if (state.config.order === 'sequential') {
    return state.activeSource === 'cue' ? 'chase' : 'cue';
  }
  if (phase === 'drop') return 'chase';
  if (phase === 'build' && energy > 0.45) return 'chase';
  if (phase === 'intro' || phase === 'breakdown') return 'cue';
  return state.activeSource === 'cue' ? 'chase' : 'cue';
}

export function formatDirectorPhaseLabel(phase: DirectorPhase): string {
  switch (phase) {
    case 'intro':
      return 'Intro';
    case 'build':
      return 'Build';
    case 'drop':
      return 'Drop';
    case 'breakdown':
      return 'Breakdown';
  }
}

export function computeDirectorStep(
  state: DirectorState,
  cues: ShowCue[],
  banks: ChaseBank[],
  audio: { energy: number; bass: number },
  rng: () => number = Math.random
): DirectorDecision {
  const energy = clamp01(audio.energy);
  const bass = clamp01(audio.bass);
  const nextCount = state.transitionCount + 1;
  const nextPhase = computeNextPhase(state.phase, state.config.style, energy, bass, nextCount);
  const source = chooseSource(state, nextPhase, cues.length, banks.length, energy);

  let targetCueId: string | null = null;
  let targetChaseBankId: string | null = null;
  let lastCueIndex = state.lastCueIndex;
  let lastChaseIndex = state.lastChaseIndex;
  const summaryParts: string[] = [formatDirectorPhaseLabel(nextPhase)];

  if (source === 'cue') {
    const idx = pickIndex(cues.length, state.lastCueIndex, state.config.order, energy, rng);
    lastCueIndex = idx;
    targetCueId = cues[idx].id;
    summaryParts.push(`Cue: ${cues[idx].name}`);
  } else if (source === 'chase') {
    const idx = pickIndex(banks.length, state.lastChaseIndex, state.config.order, energy, rng);
    lastChaseIndex = idx;
    targetChaseBankId = banks[idx].id;
    summaryParts.push(`Chase: ${banks[idx].name}`);
  }

  let strobeWavePatch: Partial<LightingState> | null = null;
  let lastWaveIndex = state.lastWaveIndex;
  if (state.config.cycleStrobeWaves) {
    const pool = WAVE_PRESETS_BY_PHASE[nextPhase];
    const waveIdx = pickIndex(pool.length, state.lastWaveIndex % pool.length, 'sequential', energy, rng);
    lastWaveIndex = waveIdx;
    const preset = pool[waveIdx];
    strobeWavePatch = {
      enableStrobes: true,
      strobeWaveEnabled: true,
      strobeWaveShape: preset.shape,
      strobeWaveDirection: preset.direction,
      strobeWaveSpeed: preset.speed,
      strobeWaveWidth: preset.width,
    };
  }

  let atmospherePatch: AtmosphereInput | null = null;
  let lastAtmosphereIndex = state.lastAtmosphereIndex;
  if (state.config.cycleAtmosphere) {
    const atmoIdx = pickAtmosphereIndex(nextPhase, state.config.style, state.lastAtmosphereIndex);
    lastAtmosphereIndex = atmoIdx;
    const atmo = ATMOSPHERE_PRESETS[atmoIdx];
    atmospherePatch = { ...atmo.patch };
    summaryParts.push(atmo.label);
  }

  let cameraPresetId: CameraPresetId | null = null;
  let lastCameraIndex = state.lastCameraIndex;
  if (state.config.cycleCameras && CAMERA_PRESETS.length > 0) {
    const camIdx = pickIndex(
      CAMERA_PRESETS.length,
      state.lastCameraIndex,
      state.config.order === 'shuffle' ? 'shuffle' : 'sequential',
      energy,
      rng
    );
    lastCameraIndex = camIdx;
    cameraPresetId = CAMERA_PRESETS[camIdx].id;
    summaryParts.push(CAMERA_PRESETS[camIdx].label);
  }

  let dropFx: DirectorDropTrigger | null = null;
  const shouldDrop =
    state.config.triggerDrops &&
    (nextPhase === 'drop' || (state.config.style === 'chaos' && energy > 0.55));
  if (shouldDrop) {
    const fxIdx =
      state.config.order === 'shuffle'
        ? Math.floor(clamp01(rng()) * DROP_FX_POOL.length)
        : nextCount % DROP_FX_POOL.length;
    const chosen = DROP_FX_POOL[fxIdx];
    dropFx = chosen;
    summaryParts.push(chosen.label);
  }

  const summary = summaryParts.join(' · ');

  const nextState: DirectorState = {
    ...state,
    phase: nextPhase,
    activeSource: source ?? state.activeSource,
    beatInPhrase: 0,
    transitionCount: nextCount,
    lastCueIndex,
    lastChaseIndex,
    lastCameraIndex,
    lastAtmosphereIndex,
    lastWaveIndex,
    lastTransitionLabel: summary,
    lastDropFx: dropFx ? dropFx.key : null,
  };

  return {
    nextState,
    targetCueId,
    targetChaseBankId,
    strobeWavePatch,
    atmospherePatch,
    cameraPresetId,
    dropFx,
    summary,
  };
}
