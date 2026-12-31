import { POLICE_BLUE, POLICE_RED, RGB_CYCLE_COLORS } from './strobeColor';
import { StrobeColorMode, WaveBarPattern } from './types';

export const WAVE_BAR_COUNT = 19;

export const WAVE_BAR_PATTERNS: { id: WaveBarPattern; label: string }[] = [
  { id: 'center-out', label: 'Center Out' },
  { id: 'center-in', label: 'Edges In' },
  { id: 'sweep', label: 'Sweep' },
  { id: 'pingpong', label: 'Ping-Pong' },
  { id: 'sine', label: 'Sine Wave' },
  { id: 'checker', label: 'Checker' },
  { id: 'pulse', label: 'All Pulse' },
  { id: 'random', label: 'Sparkle' },
];

export const WAVE_BAR_SWATCHES: { label: string; color: string }[] = [
  { label: 'Red', color: '#ff1c31' },
  { label: 'Amber', color: '#f59e0b' },
  { label: 'Lime', color: '#22c55e' },
  { label: 'Cyan', color: '#06b6d4' },
  { label: 'Blue', color: '#3b82f6' },
  { label: 'Magenta', color: '#ec4899' },
  { label: 'White', color: '#ffffff' },
];

function wrap01(x: number): number {
  const r = x % 1;
  return r < 0 ? r + 1 : r;
}

function triangle01(x: number): number {
  const w = wrap01(x);
  return w < 0.5 ? w * 2 : 2 - w * 2;
}

function hslToHex(hNorm: number, s = 1, l = 0.52): string {
  const h = wrap01(hNorm);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  const seg = Math.floor(h * 6);
  if (seg === 0) [r, g, b] = [c, x, 0];
  else if (seg === 1) [r, g, b] = [x, c, 0];
  else if (seg === 2) [r, g, b] = [0, c, x];
  else if (seg === 3) [r, g, b] = [0, x, c];
  else if (seg === 4) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const hex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/**
 * Pure normalized wave level (0..1) for a single vertical LED wave bar (0..18).
 */
export function computeWaveBarLevel(
  barIndex: number,
  elapsedTime: number,
  pattern: WaveBarPattern,
  speed: number
): number {
  const safeSpeed = Math.max(0.2, Math.min(3, speed || 1));
  const center = (WAVE_BAR_COUNT - 1) * 0.5; // 9
  const symDist = Math.abs(barIndex - center); // 0 center .. 9 edges
  const phaseRate = 2.6 + safeSpeed * 4.4;

  switch (pattern) {
    case 'center-out': {
      const w = 0.5 + 0.5 * Math.sin(elapsedTime * phaseRate - symDist * 0.68);
      return 0.22 + 0.78 * Math.pow(w, 1.5);
    }
    case 'center-in': {
      const w = 0.5 + 0.5 * Math.sin(elapsedTime * phaseRate + symDist * 0.68);
      return 0.22 + 0.78 * Math.pow(w, 1.5);
    }
    case 'sweep': {
      const head = wrap01(elapsedTime * (0.38 + safeSpeed * 0.42)) * (WAVE_BAR_COUNT - 1);
      const rawDist = Math.abs(barIndex - head);
      const d = Math.min(rawDist, WAVE_BAR_COUNT - rawDist);
      return 0.14 + 0.86 * Math.exp(-(d * d) / 4.2);
    }
    case 'pingpong': {
      const head = triangle01(elapsedTime * (0.28 + safeSpeed * 0.34)) * (WAVE_BAR_COUNT - 1);
      const d = Math.abs(barIndex - head);
      return 0.14 + 0.86 * Math.exp(-(d * d) / 3.8);
    }
    case 'sine': {
      const w = 0.5 + 0.5 * Math.sin(barIndex * 0.58 - elapsedTime * phaseRate * 0.9);
      return 0.18 + 0.82 * Math.pow(w, 1.35);
    }
    case 'checker': {
      const flip = Math.floor(elapsedTime * (1.8 + safeSpeed * 2.2)) % 2;
      const on = (barIndex + flip) % 2 === 0;
      return on ? 1 : 0.12;
    }
    case 'pulse': {
      const w = 0.5 + 0.5 * Math.sin(elapsedTime * (2.2 + safeSpeed * 3.0));
      return 0.2 + 0.8 * Math.pow(w, 1.4);
    }
    case 'random': {
      const tick = Math.floor(elapsedTime * (5 + safeSpeed * 6));
      const hash = Math.abs(Math.sin(barIndex * 127.1 + tick * 311.7) * 43758.5453) % 1;
      return hash > 0.6 ? 1 : hash > 0.35 ? 0.5 : 0.1;
    }
  }
}

export function resolveWaveBarHex(
  barIndex: number,
  elapsedSec: number,
  options: {
    mode: StrobeColorMode;
    color: string;
    primaryColor: string;
    secondaryColor: string;
    speed?: number;
  }
): string {
  const speed = Math.max(0.2, options.speed ?? 1);
  if (options.mode === 'dual') {
    const flip = Math.floor(elapsedSec * (1.4 + speed * 1.4)) % 2;
    return (barIndex + flip) % 2 === 0 ? options.primaryColor : options.secondaryColor;
  }
  if (options.mode === 'rainbow') {
    return hslToHex(barIndex / WAVE_BAR_COUNT + elapsedSec * (0.22 + speed * 0.2), 1, 0.52);
  }
  if (options.mode === 'rgb-cycle') {
    const idx = Math.floor(elapsedSec * (2.0 + speed * 1.6)) % RGB_CYCLE_COLORS.length;
    return RGB_CYCLE_COLORS[idx];
  }
  if (options.mode === 'police') {
    const phase = Math.floor(elapsedSec * (4.2 + speed * 2.4)) % 2;
    const isLeft = barIndex < 9;
    return (isLeft ? phase === 0 : phase === 1) ? POLICE_RED : POLICE_BLUE;
  }
  return options.color;
}
