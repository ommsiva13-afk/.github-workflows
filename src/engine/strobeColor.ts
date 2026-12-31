import { StrobeColorMode } from './types';

export const STROBE_COLOR_MODES: { id: StrobeColorMode; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'dual', label: 'Dual Sync' },
  { id: 'rainbow', label: 'Rainbow' },
  { id: 'rgb-cycle', label: 'RGB Cycle' },
  { id: 'police', label: 'Red / Blue' },
];

export const STROBE_COLOR_SWATCHES: { label: string; color: string }[] = [
  { label: 'White', color: '#ffffff' },
  { label: 'Red', color: '#ff1f3d' },
  { label: 'Amber', color: '#f59e0b' },
  { label: 'Lime', color: '#22c55e' },
  { label: 'Cyan', color: '#06b6d4' },
  { label: 'Blue', color: '#3b82f6' },
  { label: 'Magenta', color: '#ec4899' },
];

export const RGB_CYCLE_COLORS = [
  '#ff1f3d',
  '#22c55e',
  '#2563eb',
  '#06b6d4',
  '#ec4899',
  '#facc15',
] as const;

export const POLICE_RED = '#ff142f';
export const POLICE_BLUE = '#1d6bff';
export const SPLIT_RED = '#ef4444';
export const SPLIT_GREEN = '#22c55e';
export const SPLIT_CYAN = '#06b6d4';
export const SPLIT_MAGENTA = '#ec4899';
export const FIRE_STOPS = ['#dc2626', '#f97316', '#ffffff'] as const;

function hslToHex(hNorm: number, s = 1, l = 0.52): string {
  const h = ((hNorm % 1) + 1) % 1;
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

export function resolveStrobePanelHex(
  colIndex: number,
  elapsedSec: number,
  options: {
    mode: StrobeColorMode;
    strobeColor: string;
    primaryColor: string;
    secondaryColor: string;
    speed?: number;
  }
): string {
  const speed = Math.max(0.2, options.speed ?? 1);
  if (options.mode === 'dual') {
    const flip = Math.floor(elapsedSec * (1.5 + speed * 1.4)) % 2;
    return (colIndex + flip) % 2 === 0 ? options.primaryColor : options.secondaryColor;
  }
  if (options.mode === 'rainbow') {
    return hslToHex(colIndex / 12 + elapsedSec * (0.28 + speed * 0.25), 1, 0.52);
  }
  if (options.mode === 'rgb-cycle') {
    const idx =
      Math.floor(elapsedSec * (2.4 + speed * 1.6)) % RGB_CYCLE_COLORS.length;
    return RGB_CYCLE_COLORS[idx];
  }
  if (options.mode === 'police') {
    const phase = Math.floor(elapsedSec * (4.5 + speed * 2.5)) % 2;
    const isLeft = colIndex < 6;
    return (isLeft ? phase === 0 : phase === 1) ? POLICE_RED : POLICE_BLUE;
  }
  if (options.mode === 'split-rg') {
    const flip = Math.floor(elapsedSec * (1.6 + speed * 1.5)) % 2;
    const isLeft = colIndex < 6;
    return (isLeft ? flip === 0 : flip === 1) ? SPLIT_RED : SPLIT_GREEN;
  }
  if (options.mode === 'split-cm') {
    const flip = Math.floor(elapsedSec * (1.6 + speed * 1.5)) % 2;
    const isLeft = colIndex < 6;
    return (isLeft ? flip === 0 : flip === 1) ? SPLIT_CYAN : SPLIT_MAGENTA;
  }
  if (options.mode === 'fire') {
    const flicker =
      0.5 +
      0.32 * Math.sin(elapsedSec * (8 + speed * 5) + colIndex * 1.7) +
      0.18 * Math.sin(elapsedSec * (15 + speed * 7) + colIndex * 3.1);
    if (flicker > 0.72) return FIRE_STOPS[2];
    if (flicker > 0.36) return FIRE_STOPS[1];
    return FIRE_STOPS[0];
  }
  return options.strobeColor;
}
