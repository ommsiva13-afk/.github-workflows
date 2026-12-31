import type { StrobeLetterSeq } from './types';

export const STROBE_LETTERS = ['A', 'B', 'C', 'D'] as const;

export interface StrobeLetterProgramMeta {
  id: Exclude<StrobeLetterSeq, 'off'>;
  label: string;
  description: string;
}

/**
 * 10 A/B/C/D bank letter programs for the 12-panel top LED matrix strobe bar.
 * Bank A = panels 1–3 (bit 0), B = 4–6 (bit 1), C = 7–9 (bit 2), D = 10–12 (bit 3).
 */
export const STROBE_LETTER_PROGRAMS: StrobeLetterProgramMeta[] = [
  { id: 'abcd', label: 'A→D', description: 'Forward chase A → B → C → D' },
  { id: 'dcba', label: 'D→A', description: 'Reverse chase D → C → B → A' },
  { id: 'bounce', label: 'A↔D', description: 'Ping-pong bounce A→B→C→D→C→B' },
  { id: 'ab-cd', label: 'AB/CD', description: 'Alternate left pair AB and right pair CD' },
  { id: 'ac-bd', label: 'AC/BD', description: 'Alternate odd banks AC and even banks BD' },
  { id: 'ad-bc', label: 'AD/BC', description: 'Alternate outer banks AD and center banks BC' },
  { id: 'fill-lr', label: 'A→ABCD', description: 'Progressive fill left to right' },
  { id: 'fill-rl', label: 'D→ABCD', description: 'Progressive fill right to left' },
  { id: 'expand', label: 'BC→AD', description: 'Center-out expand and collapse' },
  { id: 'random', label: 'RND', description: 'Pseudo-random bank flash' },
];

const BOUNCE_MASKS = [0b0001, 0b0010, 0b0100, 0b1000, 0b0100, 0b0010];
const FILL_LR_MASKS = [0b0001, 0b0011, 0b0111, 0b1111, 0b0000];
const FILL_RL_MASKS = [0b1000, 0b1100, 0b1110, 0b1111, 0b0000];
const EXPAND_MASKS = [0b0110, 0b1111, 0b1001, 0b0000];

export function getBankIndexForPanel(colIndex: number): number {
  if (colIndex <= 0) return 0;
  if (colIndex >= 9) return 3;
  return Math.floor(colIndex / 3);
}

/**
 * Pure zero-GC function returning the active 4-bit A/B/C/D bank mask (0..15)
 * for the current frame. Bit 0 = A, bit 1 = B, bit 2 = C, bit 3 = D.
 */
export function computeStrobeLetterMask(
  seq: StrobeLetterSeq | undefined,
  manualMask: number | undefined,
  elapsedTime: number,
  strobeRate: number,
  strobeWaveSpeed: number
): number {
  const safeSeq: StrobeLetterSeq = seq ?? 'off';
  const safeManual = (manualMask ?? 15) & 0b1111;
  if (safeSeq === 'off') return safeManual;

  const speed = 2.2 + Math.max(0, strobeRate) * 5.8 + Math.max(0.2, strobeWaveSpeed) * 1.4;
  const step = Math.floor(Math.max(0, elapsedTime) * speed);

  switch (safeSeq) {
    case 'abcd':
      return 1 << (step % 4);
    case 'dcba':
      return 1 << (3 - (step % 4));
    case 'bounce':
      return BOUNCE_MASKS[step % BOUNCE_MASKS.length];
    case 'ab-cd':
      return step % 2 === 0 ? 0b0011 : 0b1100;
    case 'ac-bd':
      return step % 2 === 0 ? 0b0101 : 0b1010;
    case 'ad-bc':
      return step % 2 === 0 ? 0b1001 : 0b0110;
    case 'fill-lr':
      return FILL_LR_MASKS[step % FILL_LR_MASKS.length];
    case 'fill-rl':
      return FILL_RL_MASKS[step % FILL_RL_MASKS.length];
    case 'expand':
      return EXPAND_MASKS[step % EXPAND_MASKS.length];
    case 'random': {
      const s1 = Math.sin(step * 17.31 + 3.7) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const primary = 1 << Math.floor(r1 * 4);
      const s2 = Math.sin(step * 29.73 + 11.2) * 43758.5453;
      const r2 = s2 - Math.floor(s2);
      if (r2 > 0.62) {
        const secondary = 1 << Math.floor(((r2 - 0.62) / 0.38) * 4);
        return (primary | secondary) & 0b1111;
      }
      return primary;
    }
  }
}
