import { ChaseBank, ChaseDirection, ChaseStep, LightingState, SequencerState } from './types';

export const SEQUENCER_STORAGE_KEY = 'moy_anna_prady_sequencer_v1';

export const SEQUENCER_SPEED_OPTIONS: { value: number; label: string }[] = [
  { value: 0.25, label: '1/4x' },
  { value: 0.5, label: '1/2x' },
  { value: 1, label: '1x Beat' },
  { value: 2, label: '2x' },
  { value: 4, label: '4x' },
];

export const SEQUENCER_DIRECTIONS: { id: ChaseDirection; label: string }[] = [
  { id: 'forward', label: 'Forward' },
  { id: 'reverse', label: 'Reverse' },
  { id: 'pingpong', label: 'Ping-Pong' },
  { id: 'random', label: 'Random' },
];

export const DEFAULT_CHASE_BANKS: ChaseBank[] = [
  {
    id: 'bank-1',
    name: 'Cyber Pulse',
    direction: 'forward',
    speedMult: 1,
    steps: [
      { id: 's1', enabled: true, color: '#06b6d4', pattern: 'fan', dimmer: 1.0, strobe: false, redWave: true },
      { id: 's2', enabled: true, color: '#3b82f6', pattern: 'v-wave', dimmer: 0.9, strobe: false, redWave: false },
      { id: 's3', enabled: true, color: '#ec4899', pattern: 'cross', dimmer: 1.0, strobe: true, redWave: true },
      { id: 's4', enabled: true, color: '#f59e0b', pattern: 'prism-fan', dimmer: 0.95, strobe: false, redWave: false },
      { id: 's5', enabled: true, color: '#06b6d4', pattern: 'scissor', dimmer: 1.0, strobe: false, redWave: true },
      { id: 's6', enabled: true, color: '#8b5cf6', pattern: 'circle', dimmer: 0.85, strobe: false, redWave: false },
      { id: 's7', enabled: true, color: '#f8fafc', pattern: 'burst', dimmer: 1.0, strobe: true, redWave: true },
      { id: 's8', enabled: true, color: '#22c55e', pattern: 'sweep', dimmer: 0.9, strobe: false, redWave: true },
    ],
  },
  {
    id: 'bank-2',
    name: 'Festival Drop',
    direction: 'pingpong',
    speedMult: 2,
    steps: [
      { id: 's1', enabled: true, color: '#ef4444', pattern: 'staccato', dimmer: 1.0, strobe: true, redWave: true },
      { id: 's2', enabled: true, color: '#f8fafc', pattern: 'burst', dimmer: 1.0, strobe: true, redWave: true },
      { id: 's3', enabled: true, color: '#f59e0b', pattern: 'pyramid', dimmer: 1.0, strobe: false, redWave: true },
      { id: 's4', enabled: true, color: '#06b6d4', pattern: 'tornado', dimmer: 1.0, strobe: true, redWave: false },
      { id: 's5', enabled: true, color: '#ec4899', pattern: 'wing-flap', dimmer: 1.0, strobe: false, redWave: true },
      { id: 's6', enabled: true, color: '#f8fafc', pattern: 'finale', dimmer: 1.0, strobe: true, redWave: true },
      { id: 's7', enabled: true, color: '#eab308', pattern: 'alternating', dimmer: 0.95, strobe: false, redWave: false },
      { id: 's8', enabled: true, color: '#ef4444', pattern: 'sky', dimmer: 1.0, strobe: true, redWave: true },
    ],
  },
  {
    id: 'bank-3',
    name: 'Sunset Sweep',
    direction: 'forward',
    speedMult: 0.5,
    steps: [
      { id: 's1', enabled: true, color: '#f59e0b', pattern: 'sweep', dimmer: 0.92, strobe: false, redWave: true },
      { id: 's2', enabled: true, color: '#f97316', pattern: 'wave', dimmer: 0.95, strobe: false, redWave: true },
      { id: 's3', enabled: true, color: '#ef4444', pattern: 'horizon', dimmer: 1.0, strobe: false, redWave: true },
      { id: 's4', enabled: true, color: '#ec4899', pattern: 'mirror', dimmer: 0.88, strobe: false, redWave: false },
      { id: 's5', enabled: true, color: '#8b5cf6', pattern: 'figure8', dimmer: 0.85, strobe: false, redWave: false },
      { id: 's6', enabled: true, color: '#f59e0b', pattern: 'crowd-sweep', dimmer: 0.95, strobe: false, redWave: true },
      { id: 's7', enabled: true, color: '#eab308', pattern: 'fan', dimmer: 1.0, strobe: false, redWave: true },
      { id: 's8', enabled: true, color: '#f97316', pattern: 'ripple', dimmer: 0.9, strobe: false, redWave: true },
    ],
  },
  {
    id: 'bank-4',
    name: 'Strobe Matrix',
    direction: 'random',
    speedMult: 4,
    steps: [
      { id: 's1', enabled: true, color: '#f8fafc', pattern: 'matrix', dimmer: 1.0, strobe: true, redWave: false },
      { id: 's2', enabled: true, color: '#3b82f6', pattern: 'staccato', dimmer: 1.0, strobe: true, redWave: false },
      { id: 's3', enabled: true, color: '#06b6d4', pattern: 'cross', dimmer: 1.0, strobe: true, redWave: true },
      { id: 's4', enabled: true, color: '#f8fafc', pattern: 'pinch', dimmer: 1.0, strobe: true, redWave: false },
      { id: 's5', enabled: true, color: '#ef4444', pattern: 'alternating', dimmer: 1.0, strobe: true, redWave: true },
      { id: 's6', enabled: true, color: '#22c55e', pattern: 'random', dimmer: 0.95, strobe: false, redWave: false },
      { id: 's7', enabled: true, color: '#f8fafc', pattern: 'nod', dimmer: 1.0, strobe: true, redWave: true },
      { id: 's8', enabled: true, color: '#8b5cf6', pattern: 'spiral', dimmer: 0.95, strobe: true, redWave: false },
    ],
  },
];

export function cloneChaseBanks(banks: ChaseBank[]): ChaseBank[] {
  return banks.map((bank) => ({
    ...bank,
    steps: bank.steps.map((step) => ({ ...step })),
  }));
}

export function loadSavedChaseBanks(): ChaseBank[] {
  try {
    const raw = window.localStorage.getItem(SEQUENCER_STORAGE_KEY);
    if (!raw) return cloneChaseBanks(DEFAULT_CHASE_BANKS);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((b) => Array.isArray(b.steps) && b.steps.length === 8)) {
      return parsed as ChaseBank[];
    }
  } catch {
    // ignore storage errors
  }
  return cloneChaseBanks(DEFAULT_CHASE_BANKS);
}

export function persistChaseBanks(banks: ChaseBank[]): void {
  try {
    window.localStorage.setItem(SEQUENCER_STORAGE_KEY, JSON.stringify(banks));
  } catch {
    // ignore storage errors
  }
}

export function createDefaultSequencerState(banks?: ChaseBank[]): SequencerState {
  const resolved = banks && banks.length > 0 ? cloneChaseBanks(banks) : cloneChaseBanks(DEFAULT_CHASE_BANKS);
  return {
    playing: false,
    activeBankId: resolved[0].id,
    currentStepIndex: 0,
    pingPongDir: 1,
    banks: resolved,
  };
}

export function getNextStepIndex(
  steps: ChaseStep[],
  currentIndex: number,
  direction: ChaseDirection,
  pingPongDir: 1 | -1,
  rng: () => number = Math.random
): { nextIndex: number; nextPingPongDir: 1 | -1 } {
  const enabledIndices: number[] = [];
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].enabled) enabledIndices.push(i);
  }
  if (enabledIndices.length === 0) {
    return { nextIndex: -1, nextPingPongDir: pingPongDir };
  }
  if (enabledIndices.length === 1) {
    return { nextIndex: enabledIndices[0], nextPingPongDir: pingPongDir };
  }

  if (direction === 'random') {
    const candidates = enabledIndices.filter((idx) => idx !== currentIndex);
    const pick = Math.floor(rng() * candidates.length) % candidates.length;
    return { nextIndex: candidates[pick], nextPingPongDir: pingPongDir };
  }

  if (direction === 'forward') {
    const after = enabledIndices.find((idx) => idx > currentIndex);
    return {
      nextIndex: after !== undefined ? after : enabledIndices[0],
      nextPingPongDir: 1,
    };
  }

  if (direction === 'reverse') {
    for (let i = enabledIndices.length - 1; i >= 0; i--) {
      if (enabledIndices[i] < currentIndex) {
        return { nextIndex: enabledIndices[i], nextPingPongDir: -1 };
      }
    }
    return { nextIndex: enabledIndices[enabledIndices.length - 1], nextPingPongDir: -1 };
  }

  // pingpong
  let dir: 1 | -1 = pingPongDir;
  let pos = enabledIndices.indexOf(currentIndex);
  if (pos === -1) {
    return { nextIndex: enabledIndices[0], nextPingPongDir: 1 };
  }
  if (pos + dir >= enabledIndices.length) {
    dir = -1;
  } else if (pos + dir < 0) {
    dir = 1;
  }
  pos += dir;
  return { nextIndex: enabledIndices[pos], nextPingPongDir: dir };
}

export function applyChaseStepToLighting(step: ChaseStep): Partial<LightingState> {
  return {
    primaryColor: step.color,
    secondaryColor: step.color,
    colorFxMode: 'static',
    movementPattern: step.pattern,
    moverDimmer: step.dimmer,
    strobeRate: step.strobe ? 0.68 : 0,
    strobeBrightness: step.strobe ? 1.0 : 0.85,
    redWaveIntensity: step.redWave ? 1.0 : 0.35,
    blackout: false,
    activeCueId: null,
  };
}

export function getStepIntervalMs(bpm: number, speedMult: number): number {
  const safeBpm = Math.max(40, Math.min(240, bpm || 128));
  const safeSpeed = Math.max(0.1, Math.min(8, speedMult || 1));
  return Math.round(60000 / (safeBpm * safeSpeed));
}
