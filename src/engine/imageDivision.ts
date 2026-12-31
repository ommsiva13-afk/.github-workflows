export type DivisionPresetId = 'sunset' | 'cyber' | 'cross' | 'bars';

export interface DividedCell {
  index: number;
  row: number;
  col: number;
  r: number;
  g: number;
  b: number;
  hex: string;
  luminance: number; // 0..1
}

export interface ImageDivisionState {
  cols: number;
  rows: number;
  cells: DividedCell[];
  projectToRig: boolean;
  brightnessModulation: number; // 0..1 how strongly cell luminance dims moving heads
  sourceName: string | null;
  sourceDataUrl: string | null;
  activePreset: DivisionPresetId | null;
}

export const DIVISION_GRID_PRESETS: { label: string; cols: number; rows: number }[] = [
  { label: '12×5 Rig (60)', cols: 12, rows: 5 },
  { label: '12×1 Bar', cols: 12, rows: 1 },
  { label: '6×3 Stage', cols: 6, rows: 3 },
  { label: '4×2 Split', cols: 4, rows: 2 },
  { label: '3×3 Grid', cols: 3, rows: 3 },
  { label: '2×2 Quad', cols: 2, rows: 2 },
];

export const DIVISION_IMAGE_PRESETS: { id: DivisionPresetId; label: string }[] = [
  { id: 'sunset', label: 'Sunset' },
  { id: 'cyber', label: 'Cyber Split' },
  { id: 'cross', label: 'X-Cross' },
  { id: 'bars', label: 'Spectrum' },
];

export function clampDivisionDims(cols: number, rows: number): { cols: number; rows: number } {
  return {
    cols: Math.max(1, Math.min(12, Math.round(cols))),
    rows: Math.max(1, Math.min(6, Math.round(rows))),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function computeCellLuminance(r: number, g: number, b: number): number {
  const val = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return Math.max(0, Math.min(1, Number(val.toFixed(3))));
}

function colorSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

function colorDistance(a: DividedCell, b: DividedCell): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Pure RGBA pixel divider: splits any width × height pixel buffer into
 * `cols × rows` evenly sized control panel divisions and extracts each cell's
 * average RGB, hex swatch, and perceptual luminance.
 */
export function divideRgbaBuffer(
  rgba: Uint8ClampedArray | number[],
  width: number,
  height: number,
  colsInput: number,
  rowsInput: number
): DividedCell[] {
  const { cols, rows } = clampDivisionDims(colsInput, rowsInput);
  if (width <= 0 || height <= 0) return [];

  const cells: DividedCell[] = [];
  for (let row = 0; row < rows; row++) {
    const y0 = Math.floor((row * height) / rows);
    const y1 = Math.max(y0 + 1, Math.floor(((row + 1) * height) / rows));
    for (let col = 0; col < cols; col++) {
      const x0 = Math.floor((col * width) / cols);
      const x1 = Math.max(x0 + 1, Math.floor(((col + 1) * width) / cols));

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let count = 0;

      for (let y = y0; y < Math.min(height, y1); y++) {
        for (let x = x0; x < Math.min(width, x1); x++) {
          const idx = (y * width + x) * 4;
          const a = rgba[idx + 3] ?? 255;
          if (a < 16) continue;
          sumR += rgba[idx] ?? 0;
          sumG += rgba[idx + 1] ?? 0;
          sumB += rgba[idx + 2] ?? 0;
          count += 1;
        }
      }

      const r = count > 0 ? Math.round(sumR / count) : 0;
      const g = count > 0 ? Math.round(sumG / count) : 0;
      const b = count > 0 ? Math.round(sumB / count) : 0;
      cells.push({
        index: row * cols + col,
        row,
        col,
        r,
        g,
        b,
        hex: rgbToHex(r, g, b),
        luminance: computeCellLuminance(r, g, b),
      });
    }
  }
  return cells;
}

/**
 * Picks primary (most vibrant), secondary (most color-distinct from primary),
 * and accent (brightest) DMX rig colors from the divided cells.
 */
export function pickPaletteFromCells(cells: DividedCell[]): {
  primary: string;
  secondary: string;
  accent: string;
} {
  if (cells.length === 0) {
    return { primary: '#f59e0b', secondary: '#06b6d4', accent: '#ffffff' };
  }
  let primaryCell = cells[0];
  let bestScore = -1;
  for (const c of cells) {
    const score = colorSaturation(c.r, c.g, c.b) * 0.7 + c.luminance * 0.3;
    if (score > bestScore) {
      bestScore = score;
      primaryCell = c;
    }
  }

  let secondaryCell = cells[0];
  let bestContrast = -1;
  for (const c of cells) {
    const dist = colorDistance(primaryCell, c) * (0.55 + colorSaturation(c.r, c.g, c.b) * 0.45);
    if (dist > bestContrast) {
      bestContrast = dist;
      secondaryCell = c;
    }
  }

  let accentCell = primaryCell;
  for (const c of cells) {
    if (c.luminance > accentCell.luminance) {
      accentCell = c;
    }
  }

  return {
    primary: primaryCell.hex,
    secondary: secondaryCell.hex,
    accent: accentCell.hex,
  };
}

/**
 * Maps a 3D moving head fixture (rowIndex 0=bottom..4=top, colIndex 0=left..11=right)
 * to its matching divided image cell, flipping Y so the top of the image projects
 * onto the top row (rowIndex 4) of the lighting truck.
 */
export function sampleCellForMover(
  cells: DividedCell[],
  cols: number,
  rows: number,
  rowIndex: number,
  colIndex: number
): DividedCell | null {
  if (cells.length === 0 || cols <= 0 || rows <= 0) return null;
  const normX = (colIndex + 0.5) / 12;
  const normY = 1 - (rowIndex + 0.5) / 5;
  const col = Math.max(0, Math.min(cols - 1, Math.floor(normX * cols)));
  const row = Math.max(0, Math.min(rows - 1, Math.floor(normY * rows)));
  return cells[row * cols + col] ?? null;
}

export function createDefaultImageDivisionState(): ImageDivisionState {
  return {
    cols: 12,
    rows: 5,
    cells: [],
    projectToRig: false,
    brightnessModulation: 0.35,
    sourceName: null,
    sourceDataUrl: null,
    activePreset: null,
  };
}

export function generatePresetImageDataUrl(presetId: DivisionPresetId): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 100;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  if (presetId === 'sunset') {
    const grad = ctx.createLinearGradient(0, 0, 240, 100);
    grad.addColorStop(0, '#ec4899');
    grad.addColorStop(0.35, '#f97316');
    grad.addColorStop(0.7, '#facc15');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 240, 100);
  } else if (presetId === 'cyber') {
    const left = ctx.createLinearGradient(0, 0, 120, 100);
    left.addColorStop(0, '#06b6d4');
    left.addColorStop(1, '#2563eb');
    ctx.fillStyle = left;
    ctx.fillRect(0, 0, 120, 100);

    const right = ctx.createLinearGradient(120, 0, 240, 100);
    right.addColorStop(0, '#f43f5e');
    right.addColorStop(1, '#a855f7');
    ctx.fillStyle = right;
    ctx.fillRect(120, 0, 120, 100);

    ctx.fillStyle = '#fde047';
    ctx.fillRect(114, 0, 12, 100);
  } else if (presetId === 'cross') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 240, 100);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(240, 100);
    ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(240, 0);
    ctx.lineTo(0, 100);
    ctx.stroke();
  } else {
    const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];
    const barW = 240 / colors.length;
    colors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(i * barW, 0, barW + 1, 100);
    });
  }

  return canvas.toDataURL('image/png');
}

export function divideImageElement(
  img: HTMLImageElement,
  colsInput: number,
  rowsInput: number
): DividedCell[] {
  const { cols, rows } = clampDivisionDims(colsInput, rowsInput);
  const w = Math.max(cols, Math.min(240, img.naturalWidth || img.width || 240));
  const h = Math.max(rows, Math.min(160, img.naturalHeight || img.height || 100));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  return divideRgbaBuffer(imageData.data, w, h, cols, rows);
}
