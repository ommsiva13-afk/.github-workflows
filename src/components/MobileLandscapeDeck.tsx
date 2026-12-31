import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudFog,
  Crosshair,
  Flashlight,
  GripHorizontal,
  Power,
  Radio,
  RotateCcw,
  Smartphone,
  Tablet,
  Zap,
} from 'lucide-react';
import { STROBE_COLOR_MODES } from '../engine/strobeColor';
import { STROBE_LETTERS, STROBE_LETTER_PROGRAMS } from '../engine/strobeLetter';
import { TOUCH_DECK_FX_LIST } from '../engine/touchDeckFx';
import {
  AudioMetrics,
  BeamStyleMode,
  LightingState,
  MomentaryFx,
  MovementPattern,
  StrobeChaseMode,
} from '../engine/types';

const STROBE_CHASE_PADS: { id: StrobeChaseMode; label: string }[] = [
  { id: 'flash', label: 'FULL FLASH' },
  { id: 'wave', label: 'WAVE' },
  { id: 'center', label: 'CENTER' },
  { id: 'alt', label: 'ALT' },
  { id: 'random', label: 'RANDOM' },
  { id: 'staccato', label: 'STACCATO' },
  { id: 'sweep', label: 'SWEEP' },
  { id: 'bounce', label: 'BOUNCE' },
];

const STROBE_COLOR_PADS: {
  id: string;
  name: string;
  label?: string;
  background: string;
  glow: string;
  softGlow?: boolean;
  labelClass?: string;
  mode: LightingState['strobeColorMode'];
  color?: string;
}[] = [
  // Top Row: 8 solid strobe colors
  {
    id: 'st-white',
    name: 'Strobe White',
    background: '#f8fafc',
    glow: 'rgba(255,255,255,0.88)',
    softGlow: true,
    mode: 'solid',
    color: '#ffffff',
  },
  {
    id: 'st-cream-peach',
    name: 'Strobe Warm Cream / Peach',
    background: 'linear-gradient(135deg, #ffedd5 0%, #fdba8c 100%)',
    glow: 'rgba(253,186,140,0.85)',
    mode: 'solid',
    color: '#fdba8c',
  },
  {
    id: 'st-red',
    name: 'Strobe Red',
    background: '#ef4444',
    glow: 'rgba(239,68,68,0.85)',
    mode: 'solid',
    color: '#ef4444',
  },
  {
    id: 'st-green',
    name: 'Strobe Bright Green',
    background: '#22c55e',
    glow: 'rgba(34,197,94,0.85)',
    mode: 'solid',
    color: '#22c55e',
  },
  {
    id: 'st-royal-blue',
    name: 'Strobe Royal Blue',
    background: '#2563eb',
    glow: 'rgba(59,130,246,0.9)',
    mode: 'solid',
    color: '#2563eb',
  },
  {
    id: 'st-cyan',
    name: 'Strobe Cyan',
    background: '#06b6d4',
    glow: 'rgba(34,211,238,0.9)',
    mode: 'solid',
    color: '#06b6d4',
  },
  {
    id: 'st-magenta',
    name: 'Strobe Magenta',
    background: '#ec4899',
    glow: 'rgba(236,72,153,0.9)',
    mode: 'solid',
    color: '#ec4899',
  },
  {
    id: 'st-yellow',
    name: 'Strobe Yellow',
    background: '#facc15',
    glow: 'rgba(250,204,21,0.9)',
    mode: 'solid',
    color: '#facc15',
  },
  // Bottom Row: 4 colors + 4 labeled gradient/split effect tiles
  {
    id: 'st-orange',
    name: 'Strobe Orange',
    background: '#f97316',
    glow: 'rgba(249,115,22,0.9)',
    mode: 'solid',
    color: '#f97316',
  },
  {
    id: 'st-hot-pink',
    name: 'Strobe Hot Pink',
    background: '#ff2e93',
    glow: 'rgba(255,46,147,0.9)',
    mode: 'solid',
    color: '#ff2e93',
  },
  {
    id: 'st-purple',
    name: 'Strobe Purple',
    background: '#7c3aed',
    glow: 'rgba(139,92,246,0.9)',
    mode: 'solid',
    color: '#7c3aed',
  },
  {
    id: 'st-ice-blue',
    name: 'Strobe Light Ice Blue',
    background: '#bae6fd',
    glow: 'rgba(186,230,253,0.9)',
    mode: 'solid',
    color: '#bae6fd',
  },
  {
    id: 'st-rainbow',
    name: 'Strobe Rainbow Spectrum',
    label: 'RAI',
    background: 'linear-gradient(90deg, #ef4444 0%, #f59e0b 22%, #facc15 38%, #22c55e 56%, #06b6d4 74%, #3b82f6 88%, #ec4899 100%)',
    glow: 'rgba(255,255,255,0.8)',
    labelClass: 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
    mode: 'rainbow',
  },
  {
    id: 'st-split-rg',
    name: 'Strobe Split Red / Green',
    label: 'R /',
    background: 'linear-gradient(135deg, #ef4444 0%, #ef4444 49%, #22c55e 51%, #22c55e 100%)',
    glow: 'rgba(239,68,68,0.65)',
    labelClass: 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
    mode: 'split-rg',
  },
  {
    id: 'st-split-cm',
    name: 'Strobe Split Cyan / Magenta',
    label: 'C /',
    background: 'linear-gradient(135deg, #06b6d4 0%, #06b6d4 49%, #ec4899 51%, #ec4899 100%)',
    glow: 'rgba(236,72,153,0.7)',
    labelClass: 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
    mode: 'split-cm',
  },
  {
    id: 'st-fire',
    name: 'Strobe Fire Gradient',
    label: 'FIR',
    background: 'linear-gradient(135deg, #dc2626 0%, #f97316 52%, #ffffff 100%)',
    glow: 'rgba(249,115,22,0.9)',
    labelClass: 'text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]',
    mode: 'fire',
  },
];

interface MobileLandscapeDeckProps {
  state: LightingState;
  onUpdate: (patch: Partial<LightingState>) => void;
  momentary: MomentaryFx;
  onSetMomentary: (key: keyof MomentaryFx, active: boolean) => void;
  audioMetrics: AudioMetrics;
  onTapTempo: () => void;
  onSwitchToTablet: () => void;
  onSwitchToAndroid: () => void;
  onSwitchToClassic: () => void;
  onPointerDown: (e: React.PointerEvent) => void;
  onResetPosition?: (() => void) | null;
}

const MOVEMENT_PADS: {
  id: MovementPattern;
  label: string;
}[] = [
  { id: 'fan', label: 'SWEEP FAN' },
  { id: 'cross', label: 'CROSS' },
  { id: 'v-wave', label: 'V-WAVE' },
  { id: 'wave', label: 'WAVE' },
  { id: 'circle', label: 'CIRCLE' },
  { id: 'mirror', label: 'MIRROR' },
  { id: 'chase', label: 'CHASE' },
  { id: 'random', label: 'RANDOM' },
  { id: 'split-ud', label: 'UP_DOWN_SPLIT' },
  { id: 'manual', label: 'MANUAL' },
  { id: 'still', label: 'STILL' },
  { id: 'nod', label: 'NOD' },
  { id: 'alternating', label: 'ROW ALT' },
  { id: 'double-x', label: 'DOUBLE_X' },
  { id: 'crown-fan', label: 'CROWN_FAN' },
  { id: 'spider-web', label: 'SPIDER_WEB' },
  { id: 'x-still', label: 'X STILL' },
  { id: 'wing-flap', label: 'WING_FLAP' },
  { id: 'scissor', label: 'SCISSORS' },
  { id: 'side-face', label: 'SIDE_FACE' },
  { id: 'royal-wave', label: 'ROYAL_WAVE' },
  { id: 'v-still', label: 'V_STILL' },
  { id: 'zigzag', label: 'ZIGZAC' },
  { id: 'helix', label: 'HELIX' },
  { id: 'split-level', label: 'SPLIT_LEVEL' },
  { id: 'sky-cross', label: 'SKY_CROSS' },
  { id: 'up-still', label: 'UP STILL' },
  { id: 'swirl', label: 'SWIRL' },
  { id: 'diamond', label: 'DIAMOND' },
  { id: 'vip-salute', label: 'VIP_SALUTE' },
  { id: 'pulse-fan', label: 'PULSE_FAN' },
  { id: 'figure8', label: 'FIGURE_8' },
  { id: 'spiral', label: 'SPIRAL' },
  { id: 'spiral-vortex', label: 'SPIRAL_VORTEX' },
  { id: 'crisscross-fan', label: 'CRISS_CROSS_FAN' },
  { id: 'lissajous', label: 'LISSAJOUS' },
  { id: 'starburst', label: 'STARBURST' },
  { id: 'double-helix', label: 'DOUBLE_HELIX' },
  { id: 'prism-tunnel', label: 'PRISM_TUNNEL' },
];

const COLOR_PADS: {
  id: string;
  name: string;
  label?: string;
  background: string;
  glow: string;
  softGlow?: boolean;
  labelClass?: string;
  patch: Partial<LightingState>;
}[] = [
  // Top Row: 8 solid colors
  {
    id: 'white',
    name: 'White',
    background: '#f8fafc',
    glow: 'rgba(255,255,255,0.88)',
    softGlow: true,
    patch: {
      paletteId: 'white',
      colorFxMode: 'static',
      primaryColor: '#ffffff',
      secondaryColor: '#e2e8f0',
      accentColor: '#ffffff',
      strobeColor: '#ffffff',
      strobeColorMode: 'solid',
      redWaveColor: '#ffffff',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'cream-peach',
    name: 'Warm Cream / Peach',
    background: 'linear-gradient(135deg, #ffedd5 0%, #fdba8c 100%)',
    glow: 'rgba(253,186,140,0.85)',
    patch: {
      paletteId: 'cream-peach',
      colorFxMode: 'static',
      primaryColor: '#ffdfc2',
      secondaryColor: '#fdba8c',
      accentColor: '#fff7ed',
      strobeColor: '#fdba8c',
      strobeColorMode: 'solid',
      redWaveColor: '#fdba8c',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'red',
    name: 'Red',
    background: '#ef4444',
    glow: 'rgba(239,68,68,0.85)',
    patch: {
      paletteId: 'red',
      colorFxMode: 'static',
      primaryColor: '#ef4444',
      secondaryColor: '#f87171',
      accentColor: '#fecaca',
      strobeColor: '#ef4444',
      strobeColorMode: 'solid',
      redWaveColor: '#ef4444',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'green',
    name: 'Bright Green',
    background: '#22c55e',
    glow: 'rgba(34,197,94,0.85)',
    patch: {
      paletteId: 'green',
      colorFxMode: 'static',
      primaryColor: '#22c55e',
      secondaryColor: '#4ade80',
      accentColor: '#bbf7d0',
      strobeColor: '#22c55e',
      strobeColorMode: 'solid',
      redWaveColor: '#22c55e',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'royal-blue',
    name: 'Royal Blue',
    background: '#2563eb',
    glow: 'rgba(59,130,246,0.9)',
    patch: {
      paletteId: 'royal-blue',
      colorFxMode: 'static',
      primaryColor: '#2563eb',
      secondaryColor: '#3b82f6',
      accentColor: '#93c5fd',
      strobeColor: '#2563eb',
      strobeColorMode: 'solid',
      redWaveColor: '#2563eb',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'cyan',
    name: 'Cyan',
    background: '#06b6d4',
    glow: 'rgba(34,211,238,0.9)',
    patch: {
      paletteId: 'cyan',
      colorFxMode: 'static',
      primaryColor: '#06b6d4',
      secondaryColor: '#22d3ee',
      accentColor: '#a5f3fc',
      strobeColor: '#06b6d4',
      strobeColorMode: 'solid',
      redWaveColor: '#06b6d4',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'magenta',
    name: 'Magenta',
    background: '#ec4899',
    glow: 'rgba(236,72,153,0.9)',
    patch: {
      paletteId: 'magenta',
      colorFxMode: 'static',
      primaryColor: '#ec4899',
      secondaryColor: '#f472b6',
      accentColor: '#fbcfe8',
      strobeColor: '#ec4899',
      strobeColorMode: 'solid',
      redWaveColor: '#ec4899',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'yellow',
    name: 'Yellow',
    background: '#facc15',
    glow: 'rgba(250,204,21,0.9)',
    patch: {
      paletteId: 'yellow',
      colorFxMode: 'static',
      primaryColor: '#facc15',
      secondaryColor: '#fde047',
      accentColor: '#fef9c3',
      strobeColor: '#facc15',
      strobeColorMode: 'solid',
      redWaveColor: '#facc15',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  // Bottom Row: 4 colors + 4 labeled gradient/split effect tiles
  {
    id: 'orange',
    name: 'Orange',
    background: '#f97316',
    glow: 'rgba(249,115,22,0.9)',
    patch: {
      paletteId: 'orange',
      colorFxMode: 'static',
      primaryColor: '#f97316',
      secondaryColor: '#fb923c',
      accentColor: '#fed7aa',
      strobeColor: '#f97316',
      strobeColorMode: 'solid',
      redWaveColor: '#f97316',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'hot-pink',
    name: 'Hot Pink',
    background: '#ff2e93',
    glow: 'rgba(255,46,147,0.9)',
    patch: {
      paletteId: 'hot-pink',
      colorFxMode: 'static',
      primaryColor: '#ff2e93',
      secondaryColor: '#ff6fb5',
      accentColor: '#ffd1e8',
      strobeColor: '#ff2e93',
      strobeColorMode: 'solid',
      redWaveColor: '#ff2e93',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'purple',
    name: 'Purple',
    background: '#7c3aed',
    glow: 'rgba(139,92,246,0.9)',
    patch: {
      paletteId: 'purple',
      colorFxMode: 'static',
      primaryColor: '#7c3aed',
      secondaryColor: '#a855f7',
      accentColor: '#ddd6fe',
      strobeColor: '#7c3aed',
      strobeColorMode: 'solid',
      redWaveColor: '#7c3aed',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'ice-blue',
    name: 'Light Ice Blue',
    background: '#bae6fd',
    glow: 'rgba(186,230,253,0.9)',
    patch: {
      paletteId: 'ice-blue',
      colorFxMode: 'static',
      primaryColor: '#bae6fd',
      secondaryColor: '#7dd3fc',
      accentColor: '#f0f9ff',
      strobeColor: '#bae6fd',
      strobeColorMode: 'solid',
      redWaveColor: '#bae6fd',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
  {
    id: 'rainbow',
    name: 'Rainbow Spectrum',
    label: 'RAI',
    background: 'linear-gradient(90deg, #ef4444 0%, #f59e0b 22%, #facc15 38%, #22c55e 56%, #06b6d4 74%, #3b82f6 88%, #ec4899 100%)',
    glow: 'rgba(255,255,255,0.8)',
    labelClass: 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
    patch: {
      paletteId: 'rainbow',
      colorFxMode: 'rainbow',
      primaryColor: '#f59e0b',
      secondaryColor: '#06b6d4',
      accentColor: '#ffffff',
      strobeColorMode: 'rainbow',
      redWaveColorMode: 'rainbow',
      blackout: false,
    },
  },
  {
    id: 'split-rg',
    name: 'Split Red / Green',
    label: 'R /',
    background: 'linear-gradient(135deg, #ef4444 0%, #ef4444 49%, #22c55e 51%, #22c55e 100%)',
    glow: 'rgba(239,68,68,0.65)',
    labelClass: 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
    patch: {
      paletteId: 'split-rg',
      colorFxMode: 'static',
      primaryColor: '#ef4444',
      secondaryColor: '#22c55e',
      accentColor: '#fef08a',
      strobeColor: '#ef4444',
      strobeColorMode: 'dual',
      redWaveColor: '#22c55e',
      redWaveColorMode: 'dual',
      blackout: false,
    },
  },
  {
    id: 'split-cm',
    name: 'Split Cyan / Magenta',
    label: 'C /',
    background: 'linear-gradient(135deg, #06b6d4 0%, #06b6d4 49%, #ec4899 51%, #ec4899 100%)',
    glow: 'rgba(236,72,153,0.7)',
    labelClass: 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
    patch: {
      paletteId: 'split-cm',
      colorFxMode: 'static',
      primaryColor: '#06b6d4',
      secondaryColor: '#ec4899',
      accentColor: '#ffffff',
      strobeColor: '#06b6d4',
      strobeColorMode: 'dual',
      redWaveColor: '#ec4899',
      redWaveColorMode: 'dual',
      blackout: false,
    },
  },
  {
    id: 'fire',
    name: 'Fire Gradient',
    label: 'FIR',
    background: 'linear-gradient(135deg, #dc2626 0%, #f97316 52%, #ffffff 100%)',
    glow: 'rgba(249,115,22,0.9)',
    labelClass: 'text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]',
    patch: {
      paletteId: 'fire',
      colorFxMode: 'fire',
      primaryColor: '#ff4500',
      secondaryColor: '#ff9500',
      accentColor: '#ffffff',
      strobeColor: '#ff4500',
      strobeColorMode: 'solid',
      redWaveColor: '#ff2b1a',
      redWaveColorMode: 'solid',
      blackout: false,
    },
  },
];

export const MobileLandscapeDeck: React.FC<MobileLandscapeDeckProps> = ({
  state,
  onUpdate,
  momentary,
  onSetMomentary,
  audioMetrics,
  onTapTempo,
  onSwitchToTablet,
  onSwitchToAndroid,
  onSwitchToClassic,
  onPointerDown,
  onResetPosition,
}) => {
  const [laserHeld, setLaserHeld] = useState(false);
  const [fogHeld, setFogHeld] = useState(false);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const movementStripRef = useRef<HTMLDivElement | null>(null);
  const fxStripRef = useRef<HTMLDivElement | null>(null);
  const strobeStripRef = useRef<HTMLDivElement | null>(null);
  const prevBeamStyleRef = useRef<BeamStyleMode>('standard');

  const scrollStripBy = (ref: React.RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(180, Math.round(el.clientWidth * 0.65)), behavior: 'smooth' });
  };

  useEffect(() => {
    const bodyEl = bodyScrollRef.current;
    if (!bodyEl) return;

    let dragging = false;
    let axis: 'none' | 'x' | 'y' = 'none';
    let targetStrip: HTMLDivElement | null = null;
    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let startScrollTop = 0;
    let lastX = 0;
    let lastY = 0;
    let lastTime = 0;
    let vx = 0;
    let vy = 0;
    let rafId = 0;

    const stopGlide = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const startGlide = (mode: 'x' | 'y', strip: HTMLDivElement | null) => {
      stopGlide();
      let prevTime = performance.now();
      const step = (now: number) => {
        const dt = Math.min(32, Math.max(4, now - prevTime));
        prevTime = now;
        if (mode === 'x' && strip) {
          strip.scrollLeft -= vx * dt;
          vx *= Math.pow(0.92, dt / 16);
          if (Math.abs(vx) > 0.02) {
            rafId = requestAnimationFrame(step);
            return;
          }
        } else if (mode === 'y') {
          bodyEl.scrollTop -= vy * dt;
          vy *= Math.pow(0.92, dt / 16);
          if (Math.abs(vy) > 0.02) {
            rafId = requestAnimationFrame(step);
            return;
          }
        }
        rafId = 0;
      };
      rafId = requestAnimationFrame(step);
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.shiftKey) return;
      const strip = (e.target as HTMLElement | null)?.closest('.touch-scroll-x') as HTMLDivElement | null;
      if (strip && strip.scrollWidth > strip.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        stopGlide();
        strip.scrollLeft += e.deltaY;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea, [data-hold-pad]')) return;
      stopGlide();
      dragging = true;
      axis = 'none';
      targetStrip = (target?.closest('.touch-scroll-x') as HTMLDivElement | null) ?? null;
      startX = e.clientX;
      startY = e.clientY;
      startScrollLeft = targetStrip ? targetStrip.scrollLeft : 0;
      startScrollTop = bodyEl.scrollTop;
      lastX = e.clientX;
      lastY = e.clientY;
      lastTime = performance.now();
      vx = 0;
      vy = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (axis === 'none') {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (targetStrip && Math.abs(dx) >= Math.abs(dy) && targetStrip.scrollWidth > targetStrip.clientWidth) {
          axis = 'x';
        } else {
          axis = 'y';
        }
      }
      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      if (axis === 'x' && targetStrip) {
        targetStrip.scrollLeft = startScrollLeft - dx;
        vx = (e.clientX - lastX) / dt;
      } else if (axis === 'y') {
        bodyEl.scrollTop = startScrollTop - dy;
        vy = (e.clientY - lastY) / dt;
      }
      lastX = e.clientX;
      lastY = e.clientY;
      lastTime = now;
    };

    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      const activeAxis = axis;
      const strip = targetStrip;
      if (activeAxis === 'x' && strip && Math.abs(vx) > 0.08) {
        startGlide('x', strip);
      } else if (activeAxis === 'y' && Math.abs(vy) > 0.08) {
        startGlide('y', null);
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (axis !== 'none') {
        e.preventDefault();
        e.stopPropagation();
        axis = 'none';
      }
    };

    bodyEl.addEventListener('wheel', onWheel, { passive: false });
    bodyEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    bodyEl.addEventListener('click', onClickCapture, true);

    return () => {
      stopGlide();
      bodyEl.removeEventListener('wheel', onWheel);
      bodyEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      bodyEl.removeEventListener('click', onClickCapture, true);
    };
  }, []);
  const prevFogRef = useRef<{ smoke: number; fog: number; haze: number }>({
    smoke: 0,
    fog: 0.42,
    haze: 0.58,
  });

  const startLaserHold = () => {
    if (laserHeld) return;
    prevBeamStyleRef.current = state.beamStyle;
    setLaserHeld(true);
    onUpdate({ beamStyle: 'laser', beamZoom: 0.08, enableMovers: true, blackout: false });
  };

  const endLaserHold = () => {
    if (!laserHeld) return;
    setLaserHeld(false);
    onUpdate({ beamStyle: prevBeamStyleRef.current });
  };

  const startFogHold = () => {
    if (fogHeld) return;
    prevFogRef.current = {
      smoke: state.smokeDensity,
      fog: state.fogDensity,
      haze: state.hazeDensity,
    };
    setFogHeld(true);
    onSetMomentary('co2Jets', true);
    onUpdate({ smokeDensity: 1, fogDensity: 0.92, hazeDensity: 0.95 });
  };

  const endFogHold = () => {
    if (!fogHeld) return;
    setFogHeld(false);
    onSetMomentary('co2Jets', false);
    onUpdate({
      smokeDensity: prevFogRef.current.smoke,
      fogDensity: prevFogRef.current.fog,
      hazeDensity: prevFogRef.current.haze,
    });
  };

  return (
    <div className="pointer-events-auto w-[min(980px,96vw)] max-h-[82dvh] rounded-2xl bg-[#070b14]/94 border border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden flex flex-col select-none">
      {/* Compact Touch Header */}
      <div
        onPointerDown={onPointerDown}
        className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#0e1422] border-b border-white/10 cursor-grab active:cursor-grabbing touch-none shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-display text-sm tracking-wider uppercase text-white whitespace-nowrap">
            SM AUDIO · Touch Deck
          </span>
          <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 font-mono-num text-[10px] text-cyan-200 whitespace-nowrap">
            <Radio className="w-3 h-3" />
            <span>{Math.round(state.bpm)} BPM</span>
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onResetPosition && (
            <button
              type="button"
              onClick={onResetPosition}
              className="p-1 rounded hover:bg-white/10 text-amber-300 cursor-pointer"
              title="Reset position"
              aria-label="Reset deck position"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onSwitchToTablet}
            className="flex items-center gap-1 px-2 py-1 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-[10px] text-cyan-200 cursor-pointer whitespace-nowrap"
            title="Switch to DMX512 Pro Deck"
          >
            <Tablet className="w-3 h-3" />
            <span className="hidden sm:inline">DMX</span>
          </button>
          <button
            type="button"
            onClick={onSwitchToAndroid}
            className="p-1 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
            title="Switch to Android Simulator"
            aria-label="Switch to Android Simulator"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onSwitchToClassic}
            className="px-2 py-1 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-[10px] text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
            title="Switch to full tabbed console"
          >
            Tabs
          </button>
        </div>
      </div>

      {/* Scrollable Deck Body for Smooth Landscape Touch Handling */}
      <div ref={bodyScrollRef} className="flex-1 min-h-0 touch-scroll flex flex-col">
      {/* Main Landscape 2-Zone Touch Surface: Quick FX | 8x2 Color & FX Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.25fr)] gap-2 p-2 pb-1.5 shrink-0">
        {/* LEFT: Instant Press-and-Hold Flash Triggers */}
        <section className="flex flex-col gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300 px-0.5">
            Quick FX (Hold)
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              data-hold-pad="true"
              onPointerDown={() => onSetMomentary('blinder', true)}
              onPointerUp={() => onSetMomentary('blinder', false)}
              onPointerLeave={() => onSetMomentary('blinder', false)}
              onPointerCancel={() => onSetMomentary('blinder', false)}
              className={`min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-xl border text-[11px] font-bold touch-none cursor-pointer transition-all active:scale-95 ${
                momentary.blinder
                  ? 'bg-amber-100 border-white text-slate-950 shadow-[0_0_18px_rgba(254,243,199,0.9)]'
                  : 'bg-[#131a2b] border-amber-300/35 text-amber-100 hover:bg-amber-400/15'
              }`}
            >
              <Flashlight className="w-4 h-4" />
              <span className="leading-none">Blinder</span>
            </button>

            <button
              type="button"
              data-hold-pad="true"
              onPointerDown={() => onSetMomentary('dropBurst', true)}
              onPointerUp={() => onSetMomentary('dropBurst', false)}
              onPointerLeave={() => onSetMomentary('dropBurst', false)}
              onPointerCancel={() => onSetMomentary('dropBurst', false)}
              className={`min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-xl border text-[11px] font-bold touch-none cursor-pointer transition-all active:scale-95 ${
                momentary.dropBurst
                  ? 'bg-white border-sky-200 text-slate-950 shadow-[0_0_20px_rgba(255,255,255,0.95)]'
                  : 'bg-[#131a2b] border-sky-300/35 text-sky-100 hover:bg-sky-400/15'
              }`}
            >
              <Zap className="w-4 h-4 fill-current" />
              <span className="leading-none">Strobe</span>
            </button>

            <button
              type="button"
              data-hold-pad="true"
              onPointerDown={startLaserHold}
              onPointerUp={endLaserHold}
              onPointerLeave={endLaserHold}
              onPointerCancel={endLaserHold}
              className={`min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-xl border text-[11px] font-bold touch-none cursor-pointer transition-all active:scale-95 ${
                laserHeld
                  ? 'bg-cyan-400 border-white text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.9)]'
                  : 'bg-[#131a2b] border-cyan-300/35 text-cyan-100 hover:bg-cyan-400/15'
              }`}
            >
              <Crosshair className="w-4 h-4" />
              <span className="leading-none">Laser</span>
            </button>

            <button
              type="button"
              data-hold-pad="true"
              onPointerDown={startFogHold}
              onPointerUp={endFogHold}
              onPointerLeave={endFogHold}
              onPointerCancel={endFogHold}
              className={`min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-xl border text-[11px] font-bold touch-none cursor-pointer transition-all active:scale-95 ${
                fogHeld
                  ? 'bg-emerald-300 border-white text-slate-950 shadow-[0_0_18px_rgba(110,231,183,0.9)]'
                  : 'bg-[#131a2b] border-emerald-300/35 text-emerald-100 hover:bg-emerald-400/15'
              }`}
            >
              <CloudFog className="w-4 h-4" />
              <span className="leading-none">Smoke / Fog</span>
            </button>
          </div>
        </section>

        {/* RIGHT: 8×2 Color & FX Pads */}
        <section className="flex flex-col gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-pink-300 px-0.5 sm:text-right">
            Colors &amp; FX
          </span>
          <div className="grid grid-cols-8 gap-1">
            {COLOR_PADS.map((pad) => {
              const active = state.paletteId === pad.id;
              return (
                <button
                  key={pad.id}
                  type="button"
                  onClick={() => onUpdate(pad.patch)}
                  title={pad.name}
                  aria-label={pad.name}
                  aria-pressed={active}
                  className={`relative min-h-[28px] sm:min-h-[26px] flex items-center justify-center rounded-md border text-[9px] font-extrabold tracking-tight touch-pan-y cursor-pointer transition-[border-color,box-shadow,transform] duration-150 active:scale-95 overflow-hidden ${
                    active ? 'ring-1 ring-white scale-[1.03] z-10' : ''
                  }`}
                  style={{
                    background: pad.background,
                    borderColor: active
                      ? '#ffffff'
                      : pad.softGlow
                        ? 'rgba(255,255,255,0.88)'
                        : 'rgba(255,255,255,0.22)',
                    boxShadow: active
                      ? `0 0 14px ${pad.glow}, inset 0 1px 0 rgba(255,255,255,0.45)`
                      : pad.softGlow
                        ? '0 0 12px rgba(255,255,255,0.58), inset 0 0 4px rgba(255,255,255,0.65)'
                        : 'inset 0 -2px 0 rgba(0,0,0,0.28)',
                  }}
                >
                  {pad.label && (
                    <span className={`leading-none select-none ${pad.labelClass ?? 'text-white'}`}>
                      {pad.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Touch Deck 31 Movement Programs — Horizontal Side-Scroll Bank */}
      <div className="px-2 pb-1.5 pt-1 border-t border-white/8 flex flex-col gap-1 shrink-0">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 whitespace-nowrap">
            Movement Programs ({MOVEMENT_PADS.length})
          </span>
          <div className="flex items-center gap-1 min-w-0">
            <span className="font-mono-num text-[9px] text-amber-200/80 truncate mr-1">
              {MOVEMENT_PADS.find((m) => m.id === state.movementPattern)?.label ?? state.movementPattern.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={() => scrollStripBy(movementStripRef, -1)}
              className="p-0.5 rounded bg-white/6 hover:bg-white/15 border border-white/12 text-amber-200 cursor-pointer shrink-0"
              aria-label="Scroll movement programs left"
              title="Scroll left"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollStripBy(movementStripRef, 1)}
              className="p-0.5 rounded bg-white/6 hover:bg-white/15 border border-white/12 text-amber-200 cursor-pointer shrink-0"
              aria-label="Scroll movement programs right"
              title="Scroll right"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div
          ref={movementStripRef}
          className="grid grid-rows-2 grid-flow-col auto-cols-[minmax(96px,max-content)] gap-1 touch-scroll-x pb-1.5 pt-0.5 cursor-grab active:cursor-grabbing"
        >
          {MOVEMENT_PADS.map((m) => {
            const active = state.movementPattern === m.id && state.enableMovers;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  onUpdate({
                    movementPattern: m.id,
                    enableMovers: true,
                    blackout: false,
                  })
                }
                className={`min-h-[30px] px-2.5 py-0.5 rounded-md border text-[9px] font-semibold leading-tight tracking-tight text-center whitespace-nowrap touch-pan-y cursor-pointer transition-colors duration-150 active:scale-95 ${
                  active
                    ? 'bg-amber-400 border-white text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.7)]'
                    : 'bg-[#101624] border-white/12 text-slate-200 hover:bg-white/12 hover:text-white'
                }`}
                title={m.label}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Touch Deck 31-Program FX Matrix — Horizontal Side-Scroll Bank */}
      <div className="px-2 pb-2 pt-1 border-t border-white/8 flex flex-col gap-1 shrink-0">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300 whitespace-nowrap">
            Touch FX Matrix ({TOUCH_DECK_FX_LIST.length})
          </span>
          <div className="flex items-center gap-1">
            {state.touchDeckFx !== 'none' && (
              <button
                type="button"
                onClick={() => onUpdate({ touchDeckFx: 'none' })}
                className="px-2 py-0.5 rounded bg-white/8 hover:bg-white/15 border border-white/15 text-[9px] font-semibold text-slate-200 cursor-pointer mr-1"
              >
                FX OFF
              </button>
            )}
            <button
              type="button"
              onClick={() => scrollStripBy(fxStripRef, -1)}
              className="p-0.5 rounded bg-white/6 hover:bg-white/15 border border-white/12 text-cyan-200 cursor-pointer shrink-0"
              aria-label="Scroll FX matrix left"
              title="Scroll left"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollStripBy(fxStripRef, 1)}
              className="p-0.5 rounded bg-white/6 hover:bg-white/15 border border-white/12 text-cyan-200 cursor-pointer shrink-0"
              aria-label="Scroll FX matrix right"
              title="Scroll right"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div
          ref={fxStripRef}
          className="grid grid-rows-2 grid-flow-col auto-cols-[minmax(96px,max-content)] gap-1 touch-scroll-x pb-1.5 pt-0.5 cursor-grab active:cursor-grabbing"
        >
          {TOUCH_DECK_FX_LIST.map((fx) => {
            const active = state.touchDeckFx === fx.id;
            return (
              <button
                key={fx.id}
                type="button"
                onClick={() =>
                  onUpdate({
                    touchDeckFx: active ? 'none' : fx.id,
                    enableMovers: true,
                    enableStrobes: true,
                    enableRedWaves: true,
                    blackout: false,
                  })
                }
                className={`min-h-[30px] px-2.5 py-0.5 rounded-md border text-[9px] font-semibold leading-tight tracking-tight text-center whitespace-nowrap touch-pan-y cursor-pointer transition-colors duration-150 active:scale-95 ${
                  active
                    ? 'bg-cyan-400 border-white text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.75)]'
                    : 'bg-[#101624] border-white/12 text-slate-200 hover:bg-white/12 hover:text-white'
                }`}
                title={fx.label}
              >
                {fx.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Touch Deck Strobe Light Control Strip */}
      <div className="px-2 pb-2 pt-1.5 border-t border-white/8 flex flex-col gap-1.5 shrink-0 bg-[#0b101d]/65">
        <div className="flex items-center justify-between gap-2 px-0.5 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-sky-300 fill-current shrink-0" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300 whitespace-nowrap">
              Strobelight Control
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  enableStrobes: !state.enableStrobes,
                  blackout: state.enableStrobes ? state.blackout : false,
                })
              }
              aria-pressed={state.enableStrobes}
              className={`px-2 py-0.5 rounded border text-[9px] font-bold tracking-wider uppercase cursor-pointer transition-colors ${
                state.enableStrobes
                  ? 'bg-sky-400 border-white text-slate-950 shadow-[0_0_10px_rgba(56,189,248,0.65)]'
                  : 'bg-white/6 border-white/15 text-slate-300 hover:bg-white/12'
              }`}
            >
              {state.enableStrobes ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* A / B / C / D Strobelight Letter Bank Controls + 10 Letter Programs */}
          <div className="flex flex-col gap-1 w-full">
            <div className="flex items-center gap-1 flex-wrap">
              {STROBE_LETTERS.map((letter, idx) => {
                const bit = 1 << idx;
                const safeMask = state.strobeBankMask ?? 15;
                const safeSeq = state.strobeLetterSeq ?? 'off';
                const isOn = state.enableStrobes && safeSeq === 'off' && (safeMask & bit) !== 0;
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => {
                      const nextMask = safeSeq !== 'off' ? bit : safeMask ^ bit;
                      onUpdate({
                        strobeLetterSeq: 'off',
                        strobeBankMask: nextMask === 0 ? bit : nextMask,
                        enableStrobes: true,
                        blackout: false,
                      });
                    }}
                    aria-pressed={isOn}
                    title={`Strobe bank ${letter} (panels ${idx * 3 + 1}–${idx * 3 + 3})`}
                    className={`min-w-[26px] h-[24px] px-1.5 rounded border font-mono-num text-[11px] font-extrabold leading-none cursor-pointer transition-colors active:scale-95 ${
                      isOn
                        ? 'bg-amber-400 border-white text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.7)]'
                        : 'bg-[#101624] border-white/15 text-slate-300 hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
              <span className="w-px h-4 bg-white/15 mx-0.5" />
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    strobeLetterSeq: 'off',
                    strobeBankMask: 15,
                    enableStrobes: true,
                    blackout: false,
                  })
                }
                aria-pressed={
                  (state.strobeLetterSeq ?? 'off') === 'off' &&
                  (state.strobeBankMask ?? 15) === 15 &&
                  state.enableStrobes
                }
                className={`h-[24px] px-1.5 rounded border text-[9px] font-bold tracking-wide cursor-pointer transition-colors ${
                  (state.strobeLetterSeq ?? 'off') === 'off' &&
                  (state.strobeBankMask ?? 15) === 15 &&
                  state.enableStrobes
                    ? 'bg-white border-sky-200 text-slate-950'
                    : 'bg-[#101624] border-white/15 text-slate-300 hover:bg-white/12'
                }`}
                title="All 4 banks A B C D ON"
              >
                ALL
              </button>
              <span className="text-[9px] text-cyan-200/70 uppercase tracking-wider ml-auto whitespace-nowrap">
                Letter Prog
              </span>
            </div>
            <div className="flex items-center gap-1 touch-scroll-x pb-0.5">
              {STROBE_LETTER_PROGRAMS.map((seq) => {
                const active = state.strobeLetterSeq === seq.id && state.enableStrobes;
                return (
                  <button
                    key={seq.id}
                    type="button"
                    onClick={() =>
                      onUpdate({
                        strobeLetterSeq: active ? 'off' : seq.id,
                        strobeBankMask: 15,
                        enableStrobes: true,
                        blackout: false,
                      })
                    }
                    aria-pressed={active}
                    className={`h-[24px] px-2 rounded border font-mono-num text-[9px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-cyan-400 border-white text-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.65)]'
                        : 'bg-[#101624] border-cyan-300/25 text-cyan-100 hover:bg-cyan-400/20'
                    }`}
                    title={seq.description}
                  >
                    {seq.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 8×2 Strobelight Colour & FX Pad Grid */}
        <div className="grid grid-cols-8 gap-1">
          {STROBE_COLOR_PADS.map((pad) => {
            const active =
              pad.mode === 'solid'
                ? state.strobeColorMode === 'solid' &&
                  state.strobeColor.toLowerCase() === (pad.color ?? '').toLowerCase()
                : state.strobeColorMode === pad.mode;
            return (
              <button
                key={pad.id}
                type="button"
                onClick={() =>
                  onUpdate(
                    pad.mode === 'solid' && pad.color
                      ? {
                          strobeColor: pad.color,
                          strobeColorMode: 'solid',
                          enableStrobes: true,
                          blackout: false,
                        }
                      : {
                          strobeColorMode: pad.mode,
                          enableStrobes: true,
                          blackout: false,
                        }
                  )
                }
                title={pad.name}
                aria-label={pad.name}
                aria-pressed={active}
                className={`relative min-h-[26px] flex items-center justify-center rounded-md border text-[9px] font-extrabold tracking-tight touch-pan-y cursor-pointer transition-[border-color,box-shadow,transform] duration-150 active:scale-95 overflow-hidden ${
                  active ? 'ring-1 ring-white scale-[1.03] z-10' : ''
                }`}
                style={{
                  background: pad.background,
                  borderColor: active
                    ? '#ffffff'
                    : pad.softGlow
                      ? 'rgba(255,255,255,0.88)'
                      : 'rgba(255,255,255,0.22)',
                  boxShadow: active
                    ? `0 0 14px ${pad.glow}, inset 0 1px 0 rgba(255,255,255,0.45)`
                    : pad.softGlow
                      ? '0 0 12px rgba(255,255,255,0.58), inset 0 0 4px rgba(255,255,255,0.65)'
                      : 'inset 0 -2px 0 rgba(0,0,0,0.28)',
                }}
              >
                {pad.label && (
                  <span className={`leading-none select-none ${pad.labelClass ?? 'text-white'}`}>
                    {pad.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Side-Scrollable Strobe Chase Modes + Color Modes */}
        <div
          ref={strobeStripRef}
          className="flex items-center gap-1 touch-scroll-x pb-1 cursor-grab active:cursor-grabbing"
        >
          {STROBE_CHASE_PADS.map((mode) => {
            const active = state.strobeChaseMode === mode.id && state.enableStrobes;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() =>
                  onUpdate({
                    strobeChaseMode: mode.id,
                    enableStrobes: true,
                    strobeRate: state.strobeRate > 0 ? state.strobeRate : 0.65,
                    blackout: false,
                  })
                }
                className={`min-h-[26px] px-2 rounded-md border text-[9px] font-semibold whitespace-nowrap touch-pan-y cursor-pointer transition-colors duration-150 shrink-0 ${
                  active
                    ? 'bg-white border-sky-200 text-slate-950 shadow-[0_0_10px_rgba(255,255,255,0.65)]'
                    : 'bg-[#101624] border-white/12 text-slate-200 hover:bg-white/12 hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
          <span className="w-px h-4 bg-white/15 mx-0.5 shrink-0" />
          {STROBE_COLOR_MODES.map((cm) => {
            const active = state.strobeColorMode === cm.id && state.enableStrobes;
            return (
              <button
                key={cm.id}
                type="button"
                onClick={() =>
                  onUpdate({
                    strobeColorMode: cm.id,
                    enableStrobes: true,
                    blackout: false,
                  })
                }
                className={`min-h-[26px] px-2 rounded-md border text-[9px] font-semibold whitespace-nowrap touch-pan-y cursor-pointer transition-colors duration-150 shrink-0 ${
                  active
                    ? 'bg-fuchsia-400 border-white text-slate-950 shadow-[0_0_10px_rgba(232,121,249,0.7)]'
                    : 'bg-[#151326] border-fuchsia-300/25 text-fuchsia-100 hover:bg-fuchsia-400/20'
                }`}
              >
                {cm.label}
              </button>
            );
          })}
        </div>

        {/* Strobe Rate & Brightness Sliders */}
        <div className="grid grid-cols-2 gap-3 px-0.5">
          <label className="flex items-center gap-2 min-w-0">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-300 whitespace-nowrap">
              Rate
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={state.strobeRate}
              onChange={(e) =>
                onUpdate({
                  strobeRate: Number(e.target.value),
                  enableStrobes: true,
                  blackout: false,
                })
              }
              className="dmx-slider flex-1"
              aria-label="Strobe rate"
            />
            <span className="font-mono-num text-[10px] text-sky-200 w-8 text-right shrink-0">
              {Math.round(state.strobeRate * 100)}%
            </span>
          </label>
          <label className="flex items-center gap-2 min-w-0">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-300 whitespace-nowrap">
              Bright
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={state.strobeBrightness}
              onChange={(e) =>
                onUpdate({
                  strobeBrightness: Number(e.target.value),
                  enableStrobes: true,
                  blackout: false,
                })
              }
              className="dmx-slider flex-1"
              aria-label="Strobe brightness"
            />
            <span className="font-mono-num text-[10px] text-sky-200 w-8 text-right shrink-0">
              {Math.round(state.strobeBrightness * 100)}%
            </span>
          </label>
        </div>
      </div>
      </div>

      {/* Bottom Master Controls Strip */}
      <div className="flex items-center gap-2.5 px-3 py-2 bg-[#0a0f1c] border-t border-white/10 shrink-0">
        {/* Master Dimmer Slider */}
        <label className="flex-1 min-w-0 flex items-center gap-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-300 whitespace-nowrap">
            Master
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={state.masterDimmer}
            onChange={(e) => onUpdate({ masterDimmer: Number(e.target.value), blackout: false })}
            className="dmx-slider flex-1"
            aria-label="Master dimmer"
          />
          <span className="font-mono-num text-xs font-semibold text-amber-300 w-10 text-right shrink-0">
            {Math.round(state.masterDimmer * 100)}%
          </span>
        </label>

        {/* BPM Tap Button */}
        <button
          type="button"
          onPointerDown={onTapTempo}
          className="min-h-[42px] px-4 rounded-xl border border-cyan-400/55 bg-cyan-500/20 hover:bg-cyan-500/30 active:bg-cyan-400 active:text-slate-950 text-cyan-100 font-mono-num text-xs font-bold touch-none cursor-pointer whitespace-nowrap transition-colors flex items-center gap-1.5"
          title="Tap repeatedly to set BPM (T)"
        >
          <span
            className="w-2.5 h-2.5 rounded-full transition-none"
            style={{
              backgroundColor: audioMetrics.beatPulse > 0.35 ? '#22d3ee' : '#164e63',
              boxShadow: audioMetrics.beatPulse > 0.35 ? '0 0 8px #22d3ee' : 'none',
            }}
          />
          <span>BPM TAP</span>
        </button>

        {/* Prominent Red BLACKOUT Toggle */}
        <button
          type="button"
          onClick={() => onUpdate({ blackout: !state.blackout })}
          className={`min-h-[42px] px-5 rounded-xl border-2 font-display text-sm font-bold tracking-wider uppercase touch-none cursor-pointer whitespace-nowrap transition-all flex items-center gap-1.5 active:scale-95 ${
            state.blackout
              ? 'bg-red-500 border-white text-white shadow-[0_0_24px_rgba(239,68,68,0.95)]'
              : 'bg-red-600/85 hover:bg-red-500 border-red-300/70 text-white shadow-[0_0_12px_rgba(220,38,38,0.45)]'
          }`}
          aria-pressed={state.blackout}
        >
          <Power className="w-4 h-4" />
          <span>Blackout</span>
        </button>
      </div>
    </div>
  );
};
