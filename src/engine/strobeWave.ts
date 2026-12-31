import { StrobeWaveDirection, StrobeWaveShape } from './types';

export const STROBE_PANEL_COUNT = 12;

export interface StrobeWaveConfig {
  shape: StrobeWaveShape;
  direction: StrobeWaveDirection;
  speed: number; // 0.2..4.0
  width: number; // 0.8..5.0 panels
  phase: number; // 0..1
}

export const STROBE_WAVE_SHAPES: { id: StrobeWaveShape; label: string }[] = [
  { id: 'sine', label: 'Sine Wave' },
  { id: 'pulse', label: 'Sharp Pulse' },
  { id: 'knight', label: 'Knight Rider' },
  { id: 'split-out', label: 'Center Out' },
  { id: 'split-in', label: 'Edges In' },
  { id: 'double', label: 'Dual Sweep' },
];

export const STROBE_WAVE_DIRECTIONS: { id: StrobeWaveDirection; label: string }[] = [
  { id: 'left-right', label: 'Left → Right' },
  { id: 'right-left', label: 'Right → Left' },
  { id: 'pingpong', label: 'Ping-Pong' },
];

function wrap01(x: number): number {
  const r = x % 1;
  return r < 0 ? r + 1 : r;
}

function triangle01(x: number): number {
  const w = wrap01(x);
  return w < 0.5 ? w * 2 : 2 - w * 2;
}

export function computeStrobeWavePosition(
  elapsedTime: number,
  speed: number,
  direction: StrobeWaveDirection
): number {
  const safeSpeed = Math.max(0.1, Math.min(6, speed || 1));
  const raw = elapsedTime * safeSpeed * 0.55;
  if (direction === 'left-right') return wrap01(raw);
  if (direction === 'right-left') return 1 - wrap01(raw);
  return triangle01(raw * 0.55);
}

/**
 * Computes a smooth normalized wave intensity (0..1) for a single panel (0..11)
 * on the 12-panel top LED matrix strobe bar.
 */
export function computeStrobeWaveIntensity(
  colIndex: number,
  elapsedTime: number,
  cfg: StrobeWaveConfig
): number {
  const count = STROBE_PANEL_COUNT;
  const maxIdx = count - 1;
  const safeWidth = Math.max(0.6, Math.min(6, cfg.width || 2));
  const phaseShift = Math.max(0, Math.min(1, cfg.phase || 0));
  const normPos = computeStrobeWavePosition(elapsedTime, cfg.speed, cfg.direction);
  const head = normPos * maxIdx;
  const centerDist = Math.abs(colIndex - maxIdx * 0.5); // 0..5.5
  const maxHalf = maxIdx * 0.5;

  switch (cfg.shape) {
    case 'sine': {
      const freq = 0.45 + phaseShift * 1.15;
      const dirSign = cfg.direction === 'right-left' ? 1 : -1;
      const travel =
        cfg.direction === 'pingpong'
          ? Math.sin(elapsedTime * cfg.speed * 1.4) * maxIdx
          : elapsedTime * cfg.speed * 3.8 * dirSign;
      const w = 0.5 + 0.5 * Math.sin((colIndex + travel) * freq);
      const exponent = Math.max(0.8, 3.6 - safeWidth * 0.55);
      return Math.pow(w, exponent);
    }

    case 'pulse': {
      const d = Math.abs(colIndex - head);
      const wrapDist = Math.min(d, count - d);
      const effectiveDist = cfg.direction === 'pingpong' ? d : wrapDist;
      const norm = effectiveDist / safeWidth;
      return Math.max(0, 1 - norm * norm);
    }

    case 'knight': {
      const d = Math.abs(colIndex - head);
      const σ = safeWidth * 0.58;
      return Math.exp(-(d * d) / (2 * σ * σ));
    }

    case 'split-out': {
      const radius = wrap01(elapsedTime * Math.max(0.1, cfg.speed) * 0.6 + phaseShift * 0.5) * (maxHalf + 1.2);
      const d = Math.abs(centerDist - radius);
      return Math.exp(-(d * d) / (2 * (safeWidth * 0.45) * (safeWidth * 0.45)));
    }

    case 'split-in': {
      const radius = (1 - wrap01(elapsedTime * Math.max(0.1, cfg.speed) * 0.6 + phaseShift * 0.5)) * (maxHalf + 1.2);
      const d = Math.abs(centerDist - radius);
      return Math.exp(-(d * d) / (2 * (safeWidth * 0.45) * (safeWidth * 0.45)));
    }

    case 'double': {
      const headA = head;
      const headB = wrap01(normPos + 0.5 + phaseShift * 0.25) * maxIdx;
      const σ = safeWidth * 0.48;
      const a = Math.exp(-((colIndex - headA) * (colIndex - headA)) / (2 * σ * σ));
      const b = Math.exp(-((colIndex - headB) * (colIndex - headB)) / (2 * σ * σ));
      return Math.min(1, Math.max(a, b));
    }
  }
}

export function sampleStrobeWaveFrame(
  elapsedTime: number,
  cfg: StrobeWaveConfig
): number[] {
  const out: number[] = new Array(STROBE_PANEL_COUNT);
  for (let i = 0; i < STROBE_PANEL_COUNT; i++) {
    out[i] = computeStrobeWaveIntensity(i, elapsedTime, cfg);
  }
  return out;
}
