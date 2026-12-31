import * as THREE from 'three';
import { computeStrobeWaveIntensity } from './strobeWave';
import { computeWaveBarLevel } from './waveBar';
import { AudioMetrics, FixtureGroupFilter, LightingState, MovementPattern } from './types';

export interface MoverPose {
  pan: number; // radians around Y (yoke rotation)
  tilt: number; // radians around X (0 = pointing straight out +Z toward viewer)
  dimmer: number; // 0..1
  zoom: number; // 0..1
  color: THREE.Color;
}

const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
const _c3 = new THREE.Color();
const _rgbPalette = [
  new THREE.Color('#ff1e2d'), // pure intense Red
  new THREE.Color('#16ff5a'), // pure intense Green
  new THREE.Color('#1d7dff'), // pure intense Blue
];
const _fireLow = new THREE.Color('#b91c1c');
const _fireMid = new THREE.Color('#f97316');
const _fireHot = new THREE.Color('#fef08a');

export function isFixtureInGroup(
  colIndex: number,
  rowIndex: number, // 0=bottom(Row6), 1=Row5, 2=Row4(inverted), 3=Row3, 4=top(Row1)
  group: FixtureGroupFilter
): boolean {
  switch (group) {
    case 'all':
      return true;
    case 'center':
      return colIndex >= 3 && colIndex <= 8;
    case 'wings':
      return colIndex <= 2 || colIndex >= 9;
    case 'top':
      return rowIndex === 4 || rowIndex === 3;
    case 'inverted':
      return rowIndex === 2;
    case 'lower':
      return rowIndex <= 1;
  }
}

function pseudoRand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Pure deterministic DMX motion & color generator for the 60 Blue-Eye Sharpy fixtures
 * (5 rows × 12 columns) supporting 32 movement programs and 4 color FX modes.
 * Mutates `out` in place to prevent GC allocations inside the 60fps loop.
 */
export function computeMoverTarget(
  out: MoverPose,
  colIndex: number, // 0..11 left to right
  rowIndex: number, // 0 (bottom Row 6) .. 4 (top Row 1)
  inverted: boolean,
  elapsedTime: number,
  state: LightingState,
  audio: AudioMetrics,
  selected: boolean
): void {
  const normX = (colIndex / 11) * 2 - 1; // -1 left .. +1 right
  const symX = Math.abs(normX); // 0 center .. 1 outer wing edge
  const side = colIndex < 6 ? -1 : 1;
  const mirrorCol = side < 0 ? 5 - colIndex : colIndex - 6; // 0 inside .. 5 outer
  const normY = rowIndex / 4; // 0 bottom .. 1 top
  const phase =
    colIndex * (0.35 + state.phaseSpread * 0.72) +
    rowIndex * (0.42 + state.phaseSpread * 0.55);
  const speed = 0.35 + state.movementSpeed * 1.9;
  const amp = THREE.MathUtils.clamp(state.movementIntensity, 0.15, 1.5);
  const t = elapsedTime * speed;

  const pattern: MovementPattern =
    !selected && state.movementPattern === 'still' ? 'fan' : state.movementPattern;

  let pan = 0;
  let tilt = 0.08;
  let dimmerMod = 1.0;

  switch (pattern) {
    case 'still':
      pan = state.manualPan * 1.15 - normX * 0.06;
      tilt = state.manualTilt * 0.9;
      break;

    case 'fan':
      pan = normX * (0.58 + Math.sin(t * 0.75 + rowIndex * 0.35) * 0.28) * amp;
      tilt = (0.04 + (normY - 0.35) * 0.32 + Math.sin(t * 0.9 + symX * 1.6) * 0.22) * amp;
      break;

    case 'sweep':
      pan = (Math.sin(t * 0.78 + rowIndex * 0.42) * 0.78 + normX * 0.14) * amp;
      tilt = 0.08 + Math.cos(t * 0.54 + normY * 1.8) * 0.34 * amp;
      break;

    case 'cross': {
      const sign = colIndex % 2 === 0 ? 1 : -1;
      pan = (-normX * 0.72 + Math.sin(t * 0.95 + rowIndex * 0.5) * 0.34 * sign) * amp;
      tilt = 0.14 + Math.cos(t * 0.7 + symX * 1.4) * 0.28 * (rowIndex % 2 === 0 ? 1 : -1) * amp;
      break;
    }

    case 'wave':
      pan = (normX * 0.36 + Math.sin(t * 1.15 - colIndex * 0.45) * 0.22) * amp;
      tilt =
        0.08 +
        Math.sin(t * 1.85 - colIndex * (0.45 + state.phaseSpread * 0.45) + rowIndex * 0.5) *
          0.42 *
          amp;
      dimmerMod =
        0.48 + 0.52 * (0.5 + 0.5 * Math.sin(t * 2.1 - colIndex * 0.65 + rowIndex * 0.4));
      break;

    case 'circle':
      pan = (Math.sin(t * 1.05 + phase) * 0.62 + normX * 0.2) * amp;
      tilt = 0.12 + Math.cos(t * 1.05 + phase) * 0.38 * amp;
      break;

    case 'chase': {
      const stepIdx = Math.floor(t * 3.8) % 12;
      const dist = Math.min(Math.abs(colIndex - stepIdx), 12 - Math.abs(colIndex - stepIdx));
      pan = normX * 0.42 * amp;
      tilt = 0.12 + (dist < 2 ? 0.38 : -0.14) * amp;
      dimmerMod = dist === 0 ? 1.15 : dist === 1 ? 0.78 : dist === 2 ? 0.32 : 0.12;
      break;
    }

    case 'random': {
      const tick = Math.floor(t * 1.7 + rowIndex * 0.37);
      const frac = t * 1.7 + rowIndex * 0.37 - tick;
      const smooth = frac * frac * (3 - 2 * frac);
      const p0 = pseudoRand(tick * 13.7 + colIndex * 5.3 + rowIndex * 19.1) * 2 - 1;
      const p1 = pseudoRand((tick + 1) * 13.7 + colIndex * 5.3 + rowIndex * 19.1) * 2 - 1;
      const y0 = pseudoRand(tick * 29.1 + colIndex * 11.7 + rowIndex * 7.3) * 2 - 1;
      const y1 = pseudoRand((tick + 1) * 29.1 + colIndex * 11.7 + rowIndex * 7.3) * 2 - 1;
      pan = THREE.MathUtils.lerp(p0, p1, smooth) * 0.92 * amp;
      tilt = 0.14 + THREE.MathUtils.lerp(y0, y1, smooth) * 0.46 * amp;
      break;
    }

    case 'mirror':
      pan = side * (0.25 + Math.sin(t * 1.15 + mirrorCol * 0.42 + rowIndex * 0.25) * 0.62) * amp;
      tilt = 0.14 + Math.cos(t * 0.92 + mirrorCol * 0.38) * 0.36 * amp;
      break;

    case 'v-wave':
      pan = (side * 0.38 * (1 - mirrorCol * 0.12) + Math.sin(t * 0.9) * 0.18 * side) * amp;
      tilt = 0.08 + Math.sin(t * 1.9 - mirrorCol * (0.55 + state.phaseSpread * 0.4)) * 0.46 * amp;
      dimmerMod = 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(t * 1.9 - mirrorCol * 0.55));
      break;

    case 'split-ud': {
      const upper = rowIndex >= 2 ? 1 : -1;
      pan = normX * 0.46 * amp + Math.sin(t * 1.1) * 0.32 * upper * amp;
      tilt = upper * (0.34 + Math.sin(t * 1.45 + symX * 1.2) * 0.26) * amp;
      break;
    }

    case 'nod':
      pan = normX * 0.35 * amp;
      tilt = 0.1 + Math.sin(t * 2.6 + (rowIndex % 2) * Math.PI) * 0.48 * amp;
      break;

    case 'figure8':
      pan = (Math.sin(t * 0.85 + phase) * 0.72 + normX * 0.12) * amp;
      tilt = 0.12 + Math.sin(t * 1.7 + phase) * 0.34 * amp;
      break;

    case 'sky':
      pan = (normX * 0.5 + Math.sin(t * 1.4 + phase) * 0.42) * amp;
      tilt = 0.52 + Math.sin(t * 1.65 + colIndex * 0.7 + rowIndex * 0.8) * 0.28 * amp;
      dimmerMod = 0.65 + 0.35 * (0.5 + 0.5 * Math.sin(t * 3.0 + colIndex + rowIndex * 1.3));
      break;

    case 'scissor': {
      const even = rowIndex % 2 === 0 ? 1 : -1;
      pan = even * Math.sin(t * 1.35 + normX * 0.8) * 0.78 * amp;
      tilt = 0.12 + normY * 0.26 - 0.12 + even * Math.cos(t * 1.35) * 0.16 * amp;
      break;
    }

    case 'pinch': {
      const squeeze = 0.5 + 0.5 * Math.sin(t * 1.25);
      pan = -normX * (0.15 + squeeze * 0.78) * amp;
      tilt = 0.16 + (1 - squeeze) * 0.3 * amp;
      break;
    }

    case 'burst': {
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * 2.2), 2);
      pan = normX * (0.2 + pulse * 0.78) * amp;
      tilt = 0.1 + (normY - 0.45) * (0.2 + pulse * 0.75) * amp;
      dimmerMod = 0.45 + 0.65 * pulse;
      break;
    }

    case 'windmill': {
      const angle = t * 1.2 + side * (Math.PI * 0.5);
      const r = 0.32 + symX * 0.55;
      pan = Math.cos(angle + symX * 1.2) * r * amp;
      tilt = 0.12 + Math.sin(angle + symX * 1.2) * (0.22 + normY * 0.28) * amp;
      break;
    }

    case 'spiral': {
      const a = t * 1.55 + colIndex * 0.48 + rowIndex * 0.9;
      const rad = 0.25 + 0.42 * (0.5 + 0.5 * Math.sin(t * 0.7));
      pan = Math.sin(a) * rad * 1.25 * amp;
      tilt = 0.16 + Math.cos(a) * rad * 0.78 * amp;
      break;
    }

    case 'ripple': {
      const d = Math.hypot(normX * 1.4, (normY - 0.5) * 1.2);
      pan = normX * 0.45 * amp + Math.sin(t * 2.4 - d * 3.8) * 0.18 * amp;
      tilt = 0.12 + Math.cos(t * 2.4 - d * 3.8) * 0.42 * amp;
      dimmerMod = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * 2.4 - d * 3.8));
      break;
    }

    case 'waterfall': {
      const w = (t * 2.2 + rowIndex * 0.55 + colIndex * 0.12) % 2;
      pan = normX * 0.32 * amp;
      tilt = (0.62 - w * 0.52) * amp;
      dimmerMod = 0.35 + 0.65 * Math.sin((w / 2) * Math.PI);
      break;
    }

    case 'heartbeat': {
      const beat = audio.beatPulse > 0.05 ? audio.beatPulse : Math.pow(0.5 + 0.5 * Math.sin(t * 3.5), 4);
      pan = normX * (0.35 + beat * 0.52) * amp;
      tilt = 0.08 + (normY - 0.4) * (0.28 + beat * 0.42) * amp;
      dimmerMod = 0.55 + 0.55 * beat;
      break;
    }

    case 'alternating': {
      const parity = (colIndex + rowIndex) % 2 === 0 ? 1 : -1;
      const flip = Math.sin(t * 2.4) >= 0 ? 1 : -1;
      pan = normX * 0.3 * amp + parity * flip * 0.4 * amp;
      tilt = 0.14 + parity * flip * 0.36 * amp;
      dimmerMod = parity * flip > 0 ? 1.12 : 0.28;
      break;
    }

    case 'wing-flap': {
      const flap = Math.sin(t * 1.9);
      pan = normX * (0.5 + flap * 0.3) * amp;
      tilt = 0.1 + symX * flap * 0.56 * amp;
      break;
    }

    case 'horizon':
      pan = (Math.sin(t * 0.68 + normY * 0.6) * 0.96) * amp;
      tilt = 0.06 + Math.sin(t * 0.45) * 0.08 * amp;
      break;

    case 'pyramid':
      pan = -normX * (0.22 + normY * 0.52) * amp;
      tilt = (0.48 - symX * 0.42 + Math.sin(t * 1.15) * 0.15) * amp;
      break;

    case 'tornado': {
      const angle = t * 2.6 + normY * 2.8 + colIndex * 0.35;
      const radius = 0.28 + normY * 0.52;
      pan = Math.cos(angle) * radius * amp;
      tilt = 0.18 + Math.sin(angle) * 0.34 * amp;
      break;
    }

    case 'staccato': {
      const step = Math.floor(t * 3.2);
      const q = (step % 4) - 1.5;
      pan = (normX * 0.35 + q * 0.34 * (colIndex % 2 === 0 ? 1 : -1)) * amp;
      tilt = 0.12 + (((step + rowIndex) % 3) - 1) * 0.32 * amp;
      break;
    }

    case 'matrix': {
      const waveX = Math.sin(t * 1.4 + colIndex * 0.7);
      const waveY = Math.cos(t * 1.4 + rowIndex * 0.9);
      pan = waveX * 0.48 * amp;
      tilt = 0.1 + waveY * 0.42 * amp;
      break;
    }

    case 'prism-fan': {
      const spread = 0.45 + 0.55 * Math.sin(t * 1.05);
      pan = (normX * 0.85 * spread + (rowIndex - 2) * 0.09) * amp;
      tilt = ((normY - 0.3) * 0.52 + Math.cos(t * 1.35 + symX * 2.0) * 0.22) * amp;
      break;
    }

    case 'crowd-sweep':
      pan = (normX * 0.4 + Math.sin(t * 0.92 + colIndex * 0.22) * 0.46) * amp;
      tilt = -0.26 + Math.sin(t * 0.75 + rowIndex * 0.3) * 0.24 * amp;
      break;

    case 'finale': {
      const sweep = Math.sin(t * 1.4 + mirrorCol * 0.38);
      pan = side * (0.18 + Math.abs(sweep) * 0.68) * amp - normX * 0.14;
      tilt = 0.28 + Math.cos(t * 1.85 + symX * 1.8 + rowIndex * 0.45) * 0.38 * amp;
      dimmerMod = 0.75 + 0.35 * (0.5 + 0.5 * Math.sin(t * 3.4 + colIndex));
      break;
    }

    case 'manual':
      pan = state.manualPan * 1.25;
      tilt = state.manualTilt * 1.05;
      break;

    case 'double-x': {
      const localX = ((colIndex % 6) / 5) * 2 - 1;
      const parity = rowIndex % 2 === 0 ? 1 : -1;
      pan = (-localX * 0.72 * parity + Math.sin(t * 1.1 + side) * 0.14) * amp;
      tilt = (0.12 + localX * 0.32 * parity + Math.cos(t * 0.9) * 0.1) * amp;
      break;
    }

    case 'crown-fan': {
      const arch = Math.cos(normX * Math.PI * 0.95);
      const lift = 0.25 + 0.3 * Math.sin(t * 1.25 + symX * 1.6);
      pan = normX * 0.88 * amp;
      tilt = (lift + arch * 0.48 + (normY - 0.5) * 0.18) * amp;
      break;
    }

    case 'spider-web': {
      const dy = (rowIndex - 2) / 2;
      const ang = Math.atan2(dy, normX || 0.001) + t * 0.55;
      const rad = Math.hypot(normX, dy);
      pan = Math.cos(ang) * (0.25 + rad * 0.68) * amp;
      tilt = (0.12 + Math.sin(ang) * (0.22 + rad * 0.38)) * amp;
      break;
    }

    case 'x-still': {
      const sign = colIndex % 2 === 0 ? 1 : -1;
      pan = -normX * 0.78 * sign * amp;
      tilt = (0.16 + (normY - 0.5) * 0.42 * sign) * amp;
      break;
    }

    case 'side-face': {
      const faceDir = Math.sin(t * 0.85) >= 0 ? 1 : -1;
      pan = (faceDir * 0.92 + Math.sin(t * 0.85) * 0.16) * amp;
      tilt = (0.08 + (normY - 0.5) * 0.22) * amp;
      break;
    }

    case 'royal-wave': {
      const rw = Math.sin(t * 1.05 - symX * 2.4 + rowIndex * 0.28);
      pan = side * (0.22 + symX * 0.62 + rw * 0.16) * amp;
      tilt = (0.22 + rw * 0.42) * amp;
      dimmerMod = 0.62 + 0.38 * (0.5 + 0.5 * rw);
      break;
    }

    case 'v-still':
      pan = side * (0.18 + (1 - symX) * 0.36) * amp;
      tilt = (0.06 + symX * 0.58) * amp;
      break;

    case 'zigzag': {
      const zig = colIndex % 2 === 0 ? 1 : -1;
      pan = (normX * 0.42 + zig * 0.38 * Math.sin(t * 1.45)) * amp;
      tilt = (0.12 + zig * 0.38 * Math.cos(t * 1.45 + rowIndex * 0.4)) * amp;
      break;
    }

    case 'helix': {
      const strand = rowIndex % 2 === 0 ? 1 : -1;
      const a = t * 1.85 + colIndex * 0.52 * strand;
      pan = (normX * 0.3 + Math.sin(a) * 0.52) * amp;
      tilt = (0.14 + Math.cos(a) * 0.44 * strand) * amp;
      break;
    }

    case 'split-level': {
      const tier = rowIndex % 3; // 0, 1, 2
      pan = (normX * 0.62 + Math.sin(t * 1.15 + tier * 2.1) * 0.24) * amp;
      tilt = ((tier - 1) * 0.44 + Math.cos(t * 0.95 + tier * 1.4) * 0.14) * amp;
      break;
    }

    case 'sky-cross': {
      const sign = colIndex % 2 === 0 ? 1 : -1;
      pan = (-normX * 0.86 + Math.sin(t * 1.2 + rowIndex * 0.35) * 0.22 * sign) * amp;
      tilt = (0.64 + Math.cos(t * 0.95 + symX * 1.5) * 0.18) * amp;
      break;
    }

    case 'up-still':
      pan = normX * 0.08;
      tilt = 0.88;
      break;

    case 'swirl': {
      const dy = (rowIndex - 2) / 2;
      const r = Math.hypot(normX, dy);
      const a = t * 1.7 + r * 3.2;
      pan = Math.cos(a) * (0.28 + r * 0.58) * amp;
      tilt = (0.12 + Math.sin(a) * (0.22 + r * 0.34)) * amp;
      break;
    }

    case 'diamond': {
      const man = symX + Math.abs(normY - 0.5);
      const beat = Math.sin(t * 1.35);
      pan = -normX * (0.48 + (1 - man) * 0.42 + beat * 0.16) * amp;
      tilt = ((normY - 0.5) * -0.82 + beat * 0.12) * amp;
      break;
    }

    case 'vip-salute': {
      const salute = 0.5 + 0.5 * Math.sin(t * 1.1);
      pan = -side * (0.22 + (1 - symX) * 0.45) * amp;
      tilt = (0.44 + salute * 0.32 - (1 - normY) * 0.16) * amp;
      dimmerMod = 0.82 + 0.24 * salute;
      break;
    }

    case 'pulse-fan': {
      const beat = audio.beatPulse > 0.08 ? audio.beatPulse : Math.pow(0.5 + 0.5 * Math.sin(t * 3.2), 3);
      pan = normX * (0.18 + beat * 0.92) * amp;
      tilt = (0.08 + (normY - 0.4) * (0.22 + beat * 0.55)) * amp;
      dimmerMod = 0.52 + 0.58 * beat;
      break;
    }

    case 'spiral-vortex': {
      // Twisting radial funnel cone with breathing aperture and swirling dimmer ripple
      const dy = (rowIndex - 2) / 2;
      const radial = Math.hypot(normX, dy);
      const baseAngle = Math.atan2(dy, normX || 0.0001);
      const twist = radial * (2.6 + state.phaseSpread * 1.4) + t * 2.1;
      const breathe = 0.55 + 0.45 * Math.sin(t * 1.15 - radial * 2.4);
      const funnelR = (0.16 + radial * 0.72) * breathe;
      pan = Math.cos(baseAngle + twist) * funnelR * 1.2 * amp;
      tilt = (0.14 + Math.sin(baseAngle + twist) * funnelR * 0.85) * amp;
      dimmerMod = 0.45 + 0.6 * (0.5 + 0.5 * Math.sin(t * 3.2 - radial * 4.2 + baseAngle));
      break;
    }

    case 'crisscross-fan': {
      // Two opposing fanned beam planes shearing past each other in a crisp X-lattice
      const plane = colIndex % 2 === 0 ? 1 : -1;
      const shear = Math.sin(t * 1.25 + rowIndex * 0.22 * plane);
      const spread = 0.34 + 0.46 * (0.5 + 0.5 * Math.cos(t * 0.95));
      pan = (-normX * spread * plane + shear * 0.48 * plane) * amp;
      tilt = (0.14 + (normY - 0.48) * 0.56 * plane + Math.sin(t * 1.05) * 0.14) * amp;
      dimmerMod = 0.72 + 0.32 * (0.5 + 0.5 * Math.cos(t * 2.5 + plane * 1.2));
      break;
    }

    case 'lissajous': {
      // Phase-locked 3:2 harmonic pan/tilt figure tracing a continuous woven ribbon
      const lp = phase * 0.68 + normY * 0.55;
      pan = Math.sin(t * 1.12 * 2 + lp) * 0.94 * amp;
      tilt = (0.14 + Math.sin(t * 1.12 * 3 + lp * 1.0 + Math.PI * 0.25) * 0.58) * amp;
      dimmerMod = 0.62 + 0.42 * (0.5 + 0.5 * Math.cos(t * 2.24 + lp));
      break;
    }

    case 'starburst': {
      // Tight center focal lock that snaps outward into a wide radial star crown
      const dy = (rowIndex - 2) / 2;
      const raw = (t * 1.65) % 1;
      const snap = raw < 0.22 ? raw / 0.22 : Math.pow(1 - (raw - 0.22) / 0.78, 1.8);
      const burst = audio.beatPulse > 0.35 ? Math.max(snap, audio.beatPulse) : snap;
      const rayAngle = Math.atan2(dy, normX || 0.0001) + Math.floor(t * 1.65) * 0.38;
      const rayLen = 0.08 + (0.28 + Math.hypot(normX, dy) * 0.68) * burst;
      pan = Math.cos(rayAngle) * rayLen * 1.22 * amp;
      tilt = (0.16 + Math.sin(rayAngle) * rayLen * 0.88) * amp;
      dimmerMod = 0.42 + 0.78 * burst;
      break;
    }

    case 'double-helix': {
      // Two 180-degree-opposed intertwined helical beam ribbons rotating across the truss
      const strand = (colIndex + rowIndex) % 2 === 0 ? 0 : Math.PI;
      const theta = t * 1.75 + normX * (3.2 + state.phaseSpread * 2.2) + strand;
      const depth = Math.cos(theta);
      pan = (normX * 0.68 + Math.sin(theta) * 0.34) * amp;
      tilt = (0.14 + Math.sin(theta) * 0.54 + (normY - 0.5) * 0.24) * amp;
      dimmerMod = 0.48 + 0.62 * (0.5 + 0.5 * depth);
      break;
    }

    case 'prism-tunnel': {
      // All 60 fixtures arranged evenly around a hollow spinning circular aperture
      const fixtureIdx = rowIndex * 12 + colIndex;
      const ringAngle = (fixtureIdx / 60) * Math.PI * 2 + t * 1.35;
      const aperture = 0.52 + 0.32 * Math.sin(t * 0.92 + rowIndex * 0.35);
      pan = Math.cos(ringAngle) * aperture * 1.18 * amp;
      tilt = (0.16 + Math.sin(ringAngle) * aperture * 0.72) * amp;
      dimmerMod = 0.56 + 0.48 * (0.5 + 0.5 * Math.sin(ringAngle * 2 - t * 2.6));
      break;
    }
  }

  // Subtle manual XY trim when automated patterns are running
  if (pattern !== 'still') {
    pan += state.manualPan * 0.42;
    tilt += state.manualTilt * 0.35;
  }

  // Audio-reactive kick punch lift so all 60 beams pop to the beat
  const bassKick = audio.bass * 0.095 * state.audioReactivity * (inverted ? -1 : 1);
  tilt += bassKick;

  out.pan = THREE.MathUtils.clamp(pan, -1.25, 1.25);
  out.tilt = THREE.MathUtils.clamp(tilt, -0.78, 1.08);

  // Color FX resolution (Static / Rainbow Sweep / RGB Cycle / Fire Effect)
  if (state.colorFxMode === 'rainbow') {
    const hue = (elapsedTime * 0.22 + colIndex * 0.075 + rowIndex * 0.11) % 1;
    out.color.setHSL(hue, 0.96, 0.55);
  } else if (state.colorFxMode === 'rgb-cycle') {
    const phaseIdx = (elapsedTime * 1.8 + colIndex * 0.28 + rowIndex * 0.35) % 3;
    const i0 = Math.floor(phaseIdx);
    const i1 = (i0 + 1) % 3;
    const f = phaseIdx - i0;
    const smooth = f * f * (3 - 2 * f);
    out.color.copy(_rgbPalette[i0]).lerp(_rgbPalette[i1], smooth);
  } else if (state.colorFxMode === 'fire') {
    const flicker =
      0.5 +
      0.3 * Math.sin(elapsedTime * 8.5 + colIndex * 1.9 + rowIndex * 2.4) +
      0.2 * Math.sin(elapsedTime * 15.2 + colIndex * 3.1 + rowIndex * 1.7);
    const heat = THREE.MathUtils.clamp(
      (1 - normY) * 0.42 + flicker * 0.58 + audio.bass * 0.24 * state.audioReactivity,
      0,
      1
    );
    if (heat < 0.5) {
      out.color.copy(_fireLow).lerp(_fireMid, heat * 2);
    } else {
      out.color.copy(_fireMid).lerp(_fireHot, (heat - 0.5) * 2);
    }
    dimmerMod *= 0.72 + heat * 0.38;
  } else {
    _c1.set(state.primaryColor);
    _c2.set(state.secondaryColor);
    _c3.set(state.accentColor);
    const altBand = (colIndex + rowIndex) % 2 === 1;
    const isWing = colIndex <= 2 || colIndex >= 9;
    const pulseShift = audio.beatPulse * 0.18 * state.audioReactivity;
    const mixVal = isWing ? (altBand ? 0.78 : 0.12) : altBand ? 0.56 : 0.04;
    out.color.copy(_c1).lerp(_c2, THREE.MathUtils.clamp(mixVal + (altBand ? -pulseShift : pulseShift), 0, 1));
    if (audio.beatPulse > 0.65 && state.audioReactivity > 0.3) {
      out.color.lerp(_c3, (audio.beatPulse - 0.65) * 0.6 * state.audioReactivity);
    }
  }

  const audioBoost = 0.85 + audio.bass * 0.45 * state.audioReactivity + audio.beatPulse * 0.25 * state.audioReactivity;
  const focusMul = selected ? 1.0 : 0.25;
  out.dimmer = THREE.MathUtils.clamp(state.moverDimmer * dimmerMod * audioBoost * focusMul * 1.6, 0, 1.85);
  out.zoom = THREE.MathUtils.clamp(state.beamZoom + audio.high * 0.08 * state.audioReactivity, 0.06, 1.0);
}

/**
 * Computes per-panel intensity (0..1) for the 12 horizontal Top LED Matrix Strobe panels.
 */
export function computeStrobePanelIntensity(
  colIndex: number, // 0..11
  elapsedTime: number,
  state: LightingState,
  audio: AudioMetrics,
  strobeGate: number,
  blinderSmooth: number,
  strobeActive: boolean
): number {
  if (blinderSmooth > 0.05) {
    return Math.min(1, blinderSmooth * 1.18);
  }

  if (!state.enableStrobes || state.blackout) return 0;

  const base = state.strobeBrightness * state.masterDimmer;
  const waveValue = state.strobeWaveEnabled
    ? computeStrobeWaveIntensity(colIndex, elapsedTime, {
        shape: state.strobeWaveShape,
        direction: state.strobeWaveDirection,
        speed: state.strobeWaveSpeed,
        width: state.strobeWaveWidth,
        phase: state.strobeWavePhase,
      })
    : 1;

  if (!strobeActive) {
    if (state.strobeWaveEnabled) {
      const beatLift = 0.85 + audio.beatPulse * 0.45 * state.audioReactivity;
      return Math.min(1.35, base * (0.06 + waveValue * 1.18) * beatLift);
    }
    const idlePulse = 0.28 + audio.beatPulse * 0.42 * state.audioReactivity;
    return base * idlePulse;
  }

  const rate = 4 + state.strobeRate * 20;
  const step = Math.floor(elapsedTime * rate);
  const symDist = Math.abs(colIndex - 5.5);
  const waveMod = state.strobeWaveEnabled ? 0.35 + waveValue * 0.85 : 1.0;

  switch (state.strobeChaseMode) {
    case 'flash':
      return strobeGate ? base * 1.15 * waveMod : base * 0.06;
    case 'wave': {
      const idx = step % 12;
      const d = Math.min(Math.abs(colIndex - idx), 12 - Math.abs(colIndex - idx));
      return d <= 1 ? base * 1.18 : d === 2 ? base * 0.44 : base * 0.05;
    }
    case 'center': {
      const wave = (elapsedTime * (3 + state.strobeRate * 9)) % 6.5;
      const d = Math.abs(symDist - wave);
      return d < 1.15 ? base * 1.18 : base * 0.07;
    }
    case 'alt':
      return (colIndex + step) % 2 === 0 ? base * 1.15 : base * 0.05;
    case 'random': {
      const seed = Math.sin(step * 17.3 + colIndex * 43.1) * 43758.5453;
      const r = seed - Math.floor(seed);
      return r > 0.54 ? base * 1.2 : base * 0.04;
    }
    case 'staccato': {
      const beatGate = audio.beatPulse > 0.5 ? 1 : 0;
      const subStep = Math.floor(elapsedTime * (16 + state.strobeRate * 24));
      return (subStep % 3 === 0 || beatGate) ? base * 1.25 : base * 0.04;
    }
    case 'sweep': {
      const idx = Math.floor((elapsedTime * (6 + state.strobeRate * 12)) % 12);
      return colIndex === idx ? base * 1.25 : base * 0.03;
    }
    case 'bounce': {
      const pos = Math.abs(Math.sin(elapsedTime * (4 + state.strobeRate * 8)) * 5.5);
      const d = Math.abs(colIndex - (5.5 + pos * (colIndex < 6 ? -1 : 1)));
      return d < 1.2 ? base * 1.25 : base * 0.03;
    }
  }
}

/**
 * Computes per-bar intensity (0..1) for the 19 Red Wave LED Bars sweeping symmetrically
 * across the rig in sync with audio bass & beat phase.
 */
export function computeRedWaveBarIntensity(
  barIndex: number, // 0..18
  elapsedTime: number,
  state: LightingState,
  audio: AudioMetrics,
  blinderSmooth: number
): number {
  if (!state.enableRedWaves || state.blackout) return 0;
  const level = computeWaveBarLevel(
    barIndex,
    elapsedTime,
    state.redWavePattern,
    state.redWaveSpeed
  );
  const pulse =
    0.35 +
    audio.bass * 0.65 * state.audioReactivity +
    audio.beatPulse * 0.35 * state.audioReactivity;
  const raw = level * pulse * state.redWaveIntensity * state.masterDimmer;
  return THREE.MathUtils.clamp(raw + blinderSmooth * 0.45, 0, 1.35);
}
