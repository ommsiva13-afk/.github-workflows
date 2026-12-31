import { TouchFxId } from './types';

export const TOUCH_DECK_FX_LIST: { id: Exclude<TouchFxId, 'none'>; label: string }[] = [
  { id: 'solid-flash', label: 'SOLID FLASH' },
  { id: 'strobe', label: 'STROBE' },
  { id: 'updown', label: 'UPDOWN' },
  { id: 'downup', label: 'DOWNUP' },
  { id: 'layers', label: 'LAYERS' },
  { id: 'leftright', label: 'LEFTRIGHT' },
  { id: 'rightleft', label: 'RIGHTLEFT' },
  { id: 'side', label: 'SIDE' },
  { id: 'center', label: 'CENTER' },
  { id: 'edge', label: 'EDGE' },
  { id: 'alt', label: 'ALT' },
  { id: 'chase', label: 'CHASE' },
  { id: 'burst', label: 'BURST' },
  { id: 'sparkle', label: 'SPARKLE' },
  { id: 'spiral', label: 'SPIRAL' },
  { id: 'twinkle', label: 'TWINKLE' },
  { id: 'bounce', label: 'BOUNCE' },
  { id: 'heartbeat', label: 'HEARTBEAT' },
  { id: 'wave-dim', label: 'WAVE_ DIM' },
  { id: 'matrix-scan', label: 'MATRIX SCAN' },
  { id: 'diamond-pulse', label: 'DIAMOND_PULSE' },
  { id: 'laser-rain', label: 'LASER_RAIN' },
  { id: 'double-flash', label: 'DOUBLE_FLASH' },
  { id: 'snake', label: 'SNAKE' },
  { id: 'cascade', label: 'CASCADE' },
  { id: 'pyramid', label: 'PYRAMID' },
  { id: 'super-nova', label: 'SUPER NOVA' },
  { id: 'spider-legs', label: 'SPIDER LEGS' },
  { id: 'royal-crown', label: 'ROYAL_CROWN' },
  { id: 'shockwave', label: 'SHOCKWAVE' },
  { id: 'thunder', label: 'THUNDER' },
];

const ROWS = 5;
const COLS = 12;

function frac(x: number): number {
  const r = x % 1;
  return r < 0 ? r + 1 : r;
}

function hash01(a: number, b: number, c: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Pure, zero-allocation dimmer envelope (0..1) for the 31 Touch Deck FX programs
 * mapped across the 5-row × 12-column fixture matrix (row 0 = bottom, row 4 = top).
 */
export function computeTouchFxLevel(
  row: number,
  col: number,
  elapsedTime: number,
  fxId: TouchFxId,
  speed = 1.0
): number {
  if (fxId === 'none') return 1;

  const sp = Math.max(0.25, Math.min(3.0, speed || 1));
  const t = elapsedTime * sp;
  const cx = (COLS - 1) * 0.5; // 5.5
  const cy = (ROWS - 1) * 0.5; // 2.0
  const dx = col - cx;
  const dy = row - cy;
  const rad = Math.hypot(dx / cx, dy / cy); // ~0..1.41
  const manhattan = Math.abs(dx / cx) + Math.abs(dy / cy); // ~0..2.0

  switch (fxId) {
    case 'solid-flash':
      return 1;

    case 'strobe':
      return Math.sin(t * 28) > 0.05 ? 1 : 0.03;

    case 'updown': {
      const head = (1 - frac(t * 0.9)) * (ROWS - 1);
      return Math.exp(-((row - head) * (row - head)) / 0.85);
    }

    case 'downup': {
      const head = frac(t * 0.9) * (ROWS - 1);
      return Math.exp(-((row - head) * (row - head)) / 0.85);
    }

    case 'layers': {
      const phase = Math.floor(t * 3.2) % 2;
      return (row + phase) % 2 === 0 ? 1 : 0.06;
    }

    case 'leftright': {
      const head = frac(t * 0.85) * (COLS - 1);
      return Math.exp(-((col - head) * (col - head)) / 2.6);
    }

    case 'rightleft': {
      const head = (1 - frac(t * 0.85)) * (COLS - 1);
      return Math.exp(-((col - head) * (col - head)) / 2.6);
    }

    case 'side': {
      const leftOn = Math.floor(t * 3.0) % 2 === 0;
      const isLeft = col < 6;
      return isLeft === leftOn ? 1 : 0.04;
    }

    case 'center': {
      const dist = Math.abs(col - cx);
      const pulse = 0.72 + 0.28 * Math.sin(t * 6);
      return dist < 2.6 ? pulse : 0.05;
    }

    case 'edge': {
      const dist = Math.abs(col - cx);
      const pulse = 0.72 + 0.28 * Math.sin(t * 6);
      return dist > 3.4 ? pulse : 0.05;
    }

    case 'alt': {
      const flip = Math.floor(t * 3.5) % 2;
      return (row + col + flip) % 2 === 0 ? 1 : 0.05;
    }

    case 'chase': {
      const idx = row * COLS + col;
      const head = frac(t * 0.55) * (ROWS * COLS);
      const d = Math.abs(idx - head);
      const wrap = Math.min(d, ROWS * COLS - d);
      return Math.exp(-(wrap * wrap) / 14);
    }

    case 'burst': {
      const p = frac(t * 1.15);
      const r = p * 1.55;
      const d = Math.abs(rad - r);
      return Math.max(0.03, Math.exp(-(d * d) / 0.09) * (1 - p * 0.35));
    }

    case 'sparkle': {
      const tick = Math.floor(t * 14);
      const h = hash01(row, col, tick);
      return h > 0.74 ? 1 : h > 0.52 ? 0.35 : 0.03;
    }

    case 'spiral': {
      const ang = Math.atan2(dy / cy, dx / cx);
      const v = Math.sin(ang * 2 + rad * 4.5 - t * 6.5);
      return Math.pow(0.5 + 0.5 * v, 2.2);
    }

    case 'twinkle': {
      const seed = hash01(row, col, 3.1) * Math.PI * 2;
      const freq = 2.5 + hash01(row, col, 9.7) * 4.5;
      const v = 0.5 + 0.5 * Math.sin(t * freq + seed);
      return 0.06 + 0.94 * Math.pow(v, 3.0);
    }

    case 'bounce': {
      const triX = Math.abs(frac(t * 0.55) * 2 - 1);
      const triY = Math.abs(frac(t * 0.85) * 2 - 1);
      const hx = triX * (COLS - 1);
      const hy = triY * (ROWS - 1);
      const d = Math.hypot((col - hx) / 2.2, (row - hy) / 1.1);
      return Math.max(0.04, Math.exp(-(d * d)));
    }

    case 'heartbeat': {
      const p = frac(t * 1.15);
      const beat1 = Math.exp(-((p - 0.14) * (p - 0.14)) / 0.0028);
      const beat2 = Math.exp(-((p - 0.32) * (p - 0.32)) / 0.0042) * 0.8;
      return Math.min(1, 0.05 + (beat1 + beat2) * 0.95);
    }

    case 'wave-dim': {
      const w = 0.5 + 0.5 * Math.sin(col * 0.55 + row * 0.7 - t * 4.2);
      return 0.1 + 0.9 * Math.pow(w, 1.4);
    }

    case 'matrix-scan': {
      const scanX = Math.abs(frac(t * 0.65) * 2 - 1) * (COLS - 1);
      const scanY = Math.abs(frac(t * 0.95) * 2 - 1) * (ROWS - 1);
      const vx = Math.exp(-((col - scanX) * (col - scanX)) / 1.2);
      const vy = Math.exp(-((row - scanY) * (row - scanY)) / 0.55);
      return Math.min(1, Math.max(vx, vy) * 0.95 + 0.04);
    }

    case 'diamond-pulse': {
      const r = frac(t * 0.95) * 2.15;
      const d = Math.abs(manhattan - r);
      return Math.max(0.03, Math.exp(-(d * d) / 0.14));
    }

    case 'laser-rain': {
      const colOffset = hash01(col, 0, 5.5);
      const dropY = (1 - frac(t * (0.95 + colOffset * 0.7) + colOffset)) * (ROWS + 1.5) - 0.5;
      const dyDrop = row - dropY;
      if (dyDrop >= 0 && dyDrop < 2.2) {
        return Math.max(0.05, 1 - dyDrop / 2.2);
      }
      return 0.02;
    }

    case 'double-flash': {
      const p = frac(t * 1.4);
      const on = (p > 0.04 && p < 0.14) || (p > 0.22 && p < 0.32);
      return on ? 1 : 0.03;
    }

    case 'snake': {
      const snakeRow = ROWS - 1 - row;
      const snakeCol = snakeRow % 2 === 0 ? col : COLS - 1 - col;
      const idx = snakeRow * COLS + snakeCol;
      const head = frac(t * 0.42) * (ROWS * COLS);
      const trail = head - idx;
      const wrapped = trail < 0 ? trail + ROWS * COLS : trail;
      return wrapped < 10 ? Math.max(0.05, 1 - wrapped / 10) : 0.03;
    }

    case 'cascade': {
      const diag = (col / (COLS - 1) + (ROWS - 1 - row) / (ROWS - 1)) * 0.5;
      const wave = frac(t * 0.9 - diag);
      return wave < 0.28 ? 1 - wave / 0.28 : 0.04;
    }

    case 'pyramid': {
      const nx = Math.abs(dx) / cx; // 0 center .. 1 edge
      const heightLimit = (1 - nx) * (ROWS - 0.5);
      const pulse = 0.55 + 0.45 * Math.sin(t * 4.5);
      return row <= heightLimit ? pulse : 0.04;
    }

    case 'super-nova': {
      const p = frac(t * 0.65);
      if (p < 0.45) {
        // Charging core
        const charge = p / 0.45;
        return rad < 0.2 + charge * 0.2 ? 0.4 + charge * 0.6 : 0.02;
      }
      const blast = (p - 0.45) / 0.55;
      const r = blast * 1.7;
      const shell = Math.exp(-((rad - r) * (rad - r)) / 0.14);
      return Math.max(0.02, Math.min(1, shell * (1.2 - blast * 0.55) + (blast < 0.15 ? 0.95 : 0)));
    }

    case 'spider-legs': {
      const ang = Math.atan2(dy / cy, dx / cx);
      const legWave = Math.sin(ang * 4 - t * 4.2);
      const body = rad < 0.35 ? 0.95 : 0;
      return Math.max(body, Math.pow(0.5 + 0.5 * legWave, 4.0) * 0.98 + 0.02);
    }

    case 'royal-crown': {
      const normX = col / (COLS - 1);
      const peaks =
        Math.abs(Math.sin(normX * Math.PI * 2.0)) * 2.2 + 1.4;
      const shimmer = 0.72 + 0.28 * Math.sin(t * 5.0 + col * 0.6);
      if (row === 0) return shimmer;
      return Math.abs(row - peaks) < 0.85 || row < peaks - 0.9 ? shimmer * 0.92 : 0.03;
    }

    case 'shockwave': {
      const p = frac(t * 1.35);
      const r = p * 1.65;
      const d = rad - r;
      if (Math.abs(d) < 0.16) return 1;
      if (d < 0 && d > -0.45) return 0.45 * (1 + d / 0.45);
      return 0.02;
    }

    case 'thunder': {
      const strikeTick = Math.floor(t * 6.5);
      const strikeOn = hash01(strikeTick, 1, 2.2) > 0.62;
      if (!strikeOn) return 0.03;
      const boltX = Math.floor(hash01(strikeTick, 3.7, 9.1) * COLS);
      const zig = Math.round((hash01(strikeTick, row, 4.4) - 0.5) * 3.0);
      const dist = Math.abs(col - (boltX + zig));
      return dist === 0 ? 1 : dist === 1 ? 0.55 : 0.12;
    }
  }
}
