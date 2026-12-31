import React, { useRef, useState } from 'react';
import {
  Flame,
  Flashlight,
  GripHorizontal,
  Moon,
  Play,
  Power,
  RotateCcw,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Wind,
  Zap,
} from 'lucide-react';
import {
  AudioMetrics,
  DirectorState,
  LightingState,
  MomentaryFx,
  ShowCue,
} from '../engine/types';

interface DmxTabletConsoleProps {
  state: LightingState;
  onUpdate: (patch: Partial<LightingState>) => void;
  cues: ShowCue[];
  onTriggerCue: (cue: ShowCue) => void;
  momentary: MomentaryFx;
  onSetMomentary: (key: keyof MomentaryFx, active: boolean) => void;
  audioMetrics: AudioMetrics;
  director: DirectorState;
  onCycleEnv: () => void;
  onToggleSynth: () => void;
  onToggleDirector: () => void;
  onSwitchToAndroid: () => void;
  onSwitchToClassic: () => void;
  onPointerDown: (e: React.PointerEvent) => void;
  onResetPosition?: (() => void) | null;
}

interface VerticalFaderProps {
  code: string;
  value: number; // 0..1 normalized
  display: string;
  glow: string;
  onChange: (norm: number) => void;
}

const VerticalFader: React.FC<VerticalFaderProps> = ({
  code,
  value,
  display,
  glow,
  onChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateFromClientY = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const norm = 1 - (clientY - rect.top) / rect.height;
    onChange(Math.max(0, Math.min(1, Number(norm.toFixed(3)))));
  };

  const handleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientY(e.clientY);
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientY(e.clientY);
  };

  const handleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }
  };

  const pct = Math.max(0, Math.min(100, value * 100));

  return (
    <div className="flex flex-col items-center gap-1 min-w-[34px] flex-1 h-full select-none">
      <span className="font-mono-num text-[9px] text-cyan-100/90 leading-none">{display}</span>
      <div
        ref={trackRef}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        role="slider"
        aria-label={`${code} fader`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        tabIndex={0}
        className="relative flex-1 w-full max-w-[34px] min-h-[112px] flex items-center justify-center cursor-ns-resize touch-none"
      >
        {/* Subtle calibration ticks */}
        <div className="absolute inset-y-2 left-1 right-1 flex flex-col justify-between pointer-events-none opacity-35">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex justify-between">
              <span className="w-1.5 h-px bg-slate-400" />
              <span className="w-1.5 h-px bg-slate-400" />
            </div>
          ))}
        </div>

        {/* Recessed fader slot */}
        <div className="relative w-2 h-full rounded-full bg-[#04060c] border border-white/15 shadow-inner overflow-hidden">
          <div
            className="absolute bottom-0 inset-x-0 rounded-full transition-none"
            style={{
              height: `${pct}%`,
              background: `linear-gradient(to top, ${glow}, #ffffff)`,
              boxShadow: `0 0 10px ${glow}`,
            }}
          />
        </div>

        {/* Grooved metallic fader cap */}
        <div
          style={{ bottom: `calc(${pct}% - 9px)` }}
          className="pointer-events-none absolute w-7 h-[18px] rounded-[3px] bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 border border-slate-950 shadow-[0_3px_10px_rgba(0,0,0,0.85)] flex items-center justify-center"
        >
          <span
            className="w-5 h-[2px] rounded-full"
            style={{ backgroundColor: glow, boxShadow: `0 0 6px ${glow}` }}
          />
        </div>
      </div>
      <span className="font-mono-num text-[9px] font-semibold tracking-wider text-slate-300 leading-none">
        {code}
      </span>
    </div>
  );
};

function hslToHex(hDeg: number, s: number, l: number): string {
  const h = (((hDeg % 360) + 360) % 360) / 360;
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

const WHEEL_SWATCHES = [
  { label: 'Cyan', color: '#06b6d4' },
  { label: 'Magenta', color: '#ec4899' },
  { label: 'Blue', color: '#3b82f6' },
  { label: 'Red', color: '#ff1f3d' },
  { label: 'Amber', color: '#f59e0b' },
  { label: 'Lime', color: '#22c55e' },
];

export const DmxTabletConsole: React.FC<DmxTabletConsoleProps> = ({
  state,
  onUpdate,
  cues,
  onTriggerCue,
  momentary,
  onSetMomentary,
  audioMetrics,
  director,
  onCycleEnv,
  onToggleSynth,
  onToggleDirector,
  onSwitchToAndroid,
  onSwitchToClassic,
  onPointerDown,
  onResetPosition,
}) => {
  const [colorSlot, setColorSlot] = useState<'primary' | 'secondary'>('primary');
  const [reticle, setReticle] = useState<{ x: number; y: number }>({ x: 50, y: 18 });
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const wheelDragRef = useRef(false);
  const xyRef = useRef<HTMLDivElement | null>(null);
  const xyDragRef = useRef(false);

  const activeColor = colorSlot === 'primary' ? state.primaryColor : state.secondaryColor;
  const activeCue = cues.find((c) => c.id === state.activeCueId);

  const pickWheelColor = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.5;
    const dx = clientX - rect.left - cx;
    const dy = clientY - rect.top - cy;
    const maxR = rect.width * 0.48;
    const dist = Math.min(maxR, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    const hue = (angle * 180) / Math.PI + 90;
    const sat = Math.min(1, dist / maxR);
    const light = 0.52 + (1 - sat) * 0.44;
    const hex = hslToHex(hue, sat, light);
    setReticle({
      x: 50 + (Math.cos(angle) * dist * 50) / (rect.width * 0.5),
      y: 50 + (Math.sin(angle) * dist * 50) / (rect.height * 0.5),
    });
    if (colorSlot === 'primary') {
      onUpdate({ primaryColor: hex, paletteId: 'custom', colorFxMode: 'static' });
    } else {
      onUpdate({ secondaryColor: hex, paletteId: 'custom', colorFxMode: 'static' });
    }
  };

  const updateXy = (clientX: number, clientY: number) => {
    const el = xyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
    onUpdate({
      manualPan: Math.max(-1, Math.min(1, Number(nx.toFixed(3)))),
      manualTilt: Math.max(-1, Math.min(1, Number(ny.toFixed(3)))),
    });
  };

  const applyCyanMagentaLook = () => {
    onUpdate({
      primaryColor: '#06b6d4',
      secondaryColor: '#ec4899',
      accentColor: '#38bdf8',
      colorFxMode: 'static',
      paletteId: 'custom',
      beamStyle: 'laser',
      strobeColorMode: 'dual',
      redWaveColorMode: 'dual',
      hazeDensity: 0.72,
      fogDensity: 0.5,
      hazeBeamBoost: 1.45,
      enableMovers: true,
      enableStrobes: true,
      enableRedWaves: true,
      blackout: false,
      environmentMode: 'night',
    });
  };

  const xyLeft = (state.manualPan * 0.5 + 0.5) * 100;
  const xyTop = (1 - (state.manualTilt * 0.5 + 0.5)) * 100;

  return (
    <div className="pointer-events-auto relative w-[min(1120px,97vw)] rounded-xl border border-cyan-400/25 bg-[#070b14]/92 shadow-[0_20px_60px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl overflow-hidden flex flex-col">
      {/* Top Hardware Bezel: Drag + Digital LCD Readout + Mode Switches */}
      <div
        onPointerDown={onPointerDown}
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-gradient-to-b from-[#131b2c]/95 to-[#0b101b]/95 border-b border-white/10 cursor-grab active:cursor-grabbing touch-none select-none shrink-0"
        title="Drag bezel to reposition DMX512 Pro Tablet"
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="w-4 h-4 text-cyan-300 shrink-0" />
          <span className="font-display text-sm tracking-wider uppercase text-slate-100 whitespace-nowrap">
            SM AUDIO · DMX512
          </span>
          <button
            type="button"
            onClick={applyCyanMagentaLook}
            className="px-2 py-0.5 rounded-md border border-cyan-400/50 bg-gradient-to-r from-cyan-500/25 to-fuchsia-500/25 hover:from-cyan-500/40 hover:to-fuchsia-500/40 text-[10px] font-semibold text-white cursor-pointer whitespace-nowrap transition-colors"
            title="Apply glowing volumetric Cyan & Magenta laser haze look"
          >
            Cyan / Magenta
          </button>
        </div>

        {/* Digital Backlit LCD Readout */}
        <div className="flex items-center gap-3 px-3 py-1 rounded-md bg-[#030b14] border border-cyan-400/35 shadow-[inset_0_0_14px_rgba(6,182,212,0.22)] font-mono-num text-[10px] overflow-x-auto no-scrollbar">
          <span className="flex items-center gap-1.5 text-cyan-300 font-semibold whitespace-nowrap">
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: audioMetrics.beatPulse > 0.3 ? '#22d3ee' : '#0e7490',
                boxShadow: audioMetrics.beatPulse > 0.3 ? '0 0 8px #22d3ee' : 'none',
              }}
            />
            <span>{Math.round(state.bpm)} BPM</span>
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-fuchsia-300 whitespace-nowrap uppercase">
            {activeCue ? activeCue.name : state.movementPattern}
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-emerald-300 whitespace-nowrap">
            MST {Math.round(state.masterDimmer * 100)}%
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-sky-300 whitespace-nowrap">
            CH 1–480
          </span>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <span className="text-amber-300 whitespace-nowrap hidden sm:inline">
            {state.blackout ? 'BLACKOUT' : state.autoShow ? director.phase.toUpperCase() : 'LIVE'}
          </span>
        </div>

        {/* Quick Global Controls + Mode Switchers */}
        <div className="flex items-center gap-1 shrink-0">
          {onResetPosition && (
            <button
              type="button"
              onClick={onResetPosition}
              className="p-1 rounded hover:bg-white/10 text-amber-300 cursor-pointer"
              title="Reset position"
              aria-label="Reset console position"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onCycleEnv}
            className="flex items-center gap-1 px-2 py-1 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-[10px] text-slate-200 cursor-pointer"
            title="Switch Day / Dusk / Night"
          >
            {state.environmentMode === 'day' ? (
              <Sun className="w-3 h-3 text-amber-400" />
            ) : (
              <Moon className="w-3 h-3 text-sky-300" />
            )}
            <span className="capitalize">{state.environmentMode}</span>
          </button>
          <button
            type="button"
            onClick={onToggleSynth}
            className={`flex items-center gap-1 px-2 py-1 rounded border text-[10px] cursor-pointer ${
              audioMetrics.isPlayingSynth
                ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100'
                : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
            }`}
            title="Toggle Beat Synth (M)"
          >
            {audioMetrics.isPlayingSynth ? (
              <Square className="w-2.5 h-2.5 fill-current" />
            ) : (
              <Play className="w-2.5 h-2.5 fill-current" />
            )}
            <span>Beat</span>
          </button>
          <button
            type="button"
            onClick={onToggleDirector}
            className={`flex items-center gap-1 px-2 py-1 rounded border text-[10px] cursor-pointer ${
              state.autoShow
                ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100'
                : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
            }`}
            title="Toggle Auto Mode (A)"
          >
            <Sparkles className="w-2.5 h-2.5" />
            <span>Auto</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ blackout: !state.blackout })}
            className={`p-1 rounded border cursor-pointer ${
              state.blackout
                ? 'bg-red-500 border-red-300 text-white shadow-[0_0_12px_rgba(239,68,68,0.8)]'
                : 'bg-white/5 border-white/10 text-slate-300 hover:text-red-300'
            }`}
            title="Blackout (B)"
            aria-label="Toggle blackout"
          >
            <Power className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-4 bg-white/15 mx-0.5" />
          <button
            type="button"
            onClick={onSwitchToAndroid}
            className="flex items-center gap-0.5 px-1.5 py-1 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-[10px] text-slate-300 hover:text-white cursor-pointer"
            title="Switch to Android Simulator"
          >
            <Smartphone className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onSwitchToClassic}
            className="px-1.5 py-1 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-[10px] text-slate-300 hover:text-white cursor-pointer"
            title="Switch to full tabbed console dock"
          >
            Tabs
          </button>
        </div>
      </div>

      {/* Main Split-Screen DMX512 Control Surface */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_auto_1.2fr_auto] gap-3 p-3 items-stretch max-h-[min(42vh,320px)] overflow-y-auto no-scrollbar">
        {/* ZONE 1: 8 Glowing Vertical Faders */}
        <div className="flex items-stretch justify-between gap-1.5 px-2.5 py-2 rounded-lg bg-[#050811]/85 border border-white/10 shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)] min-h-[168px]">
          <VerticalFader
            code="MST"
            value={state.masterDimmer}
            display={`${Math.round(state.masterDimmer * 100)}`}
            glow="#f59e0b"
            onChange={(v) => onUpdate({ masterDimmer: v, blackout: false })}
          />
          <VerticalFader
            code="MOV"
            value={state.moverDimmer}
            display={`${Math.round(state.moverDimmer * 100)}`}
            glow="#06b6d4"
            onChange={(v) => onUpdate({ moverDimmer: v, enableMovers: true })}
          />
          <VerticalFader
            code="SPD"
            value={(state.movementSpeed - 0.1) / 1.9}
            display={`${state.movementSpeed.toFixed(1)}x`}
            glow="#38bdf8"
            onChange={(v) => onUpdate({ movementSpeed: Number((0.1 + v * 1.9).toFixed(2)) })}
          />
          <VerticalFader
            code="ZOM"
            value={state.beamZoom}
            display={`${Math.round(state.beamZoom * 100)}`}
            glow="#a855f7"
            onChange={(v) => onUpdate({ beamZoom: v })}
          />
          <VerticalFader
            code="STR"
            value={state.strobeBrightness}
            display={`${Math.round(state.strobeBrightness * 100)}`}
            glow="#e2e8f0"
            onChange={(v) => onUpdate({ strobeBrightness: v, enableStrobes: true })}
          />
          <VerticalFader
            code="HZ"
            value={state.strobeRate}
            display={state.strobeRate > 0.02 ? `${Math.round(3 + state.strobeRate * 17)}` : '0'}
            glow="#22d3ee"
            onChange={(v) => onUpdate({ strobeRate: v, enableStrobes: true })}
          />
          <VerticalFader
            code="WAV"
            value={state.redWaveIntensity}
            display={`${Math.round(state.redWaveIntensity * 100)}`}
            glow="#ec4899"
            onChange={(v) => onUpdate({ redWaveIntensity: v, enableRedWaves: true })}
          />
          <VerticalFader
            code="HAZ"
            value={state.hazeDensity}
            display={`${Math.round(state.hazeDensity * 100)}`}
            glow="#10b981"
            onChange={(v) => onUpdate({ hazeDensity: v })}
          />
        </div>

        {/* ZONE 2: Interactive RGB Color Wheel */}
        <div className="flex flex-col items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#050811]/85 border border-white/10 shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)]">
          <div className="flex items-center justify-between w-full gap-1.5">
            <button
              type="button"
              onClick={() => setColorSlot('primary')}
              className={`px-2 py-0.5 rounded text-[9px] font-semibold cursor-pointer border transition-colors ${
                colorSlot === 'primary'
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                  : 'bg-white/4 border-white/10 text-slate-400'
              }`}
            >
              Pri
            </button>
            <span
              className="w-4 h-4 rounded-full border border-white/40 shrink-0"
              style={{
                backgroundColor: activeColor,
                boxShadow: `0 0 10px ${activeColor}`,
              }}
            />
            <button
              type="button"
              onClick={() => setColorSlot('secondary')}
              className={`px-2 py-0.5 rounded text-[9px] font-semibold cursor-pointer border transition-colors ${
                colorSlot === 'secondary'
                  ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100'
                  : 'bg-white/4 border-white/10 text-slate-400'
              }`}
            >
              Sec
            </button>
          </div>

          <div
            ref={wheelRef}
            onPointerDown={(e) => {
              wheelDragRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              pickWheelColor(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (wheelDragRef.current) pickWheelColor(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              wheelDragRef.current = false;
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }}
            className="relative w-[112px] h-[112px] rounded-full border-2 border-white/20 shadow-[0_0_22px_rgba(6,182,212,0.2)] cursor-crosshair touch-none shrink-0"
            style={{
              background:
                'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 64%), conic-gradient(#ff0040, #ff8000, #ffff00, #00ff66, #00ffff, #0066ff, #b300ff, #ff0099, #ff0040)',
            }}
            aria-label="RGB color wheel"
          >
            <div
              style={{ left: `${reticle.x}%`, top: `${reticle.y}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white shadow-[0_0_8px_rgba(0,0,0,0.9)]"
            />
          </div>

          <div className="flex items-center gap-1">
            {WHEEL_SWATCHES.map((sw) => (
              <button
                key={sw.color}
                type="button"
                onClick={() => {
                  if (colorSlot === 'primary') {
                    onUpdate({ primaryColor: sw.color, paletteId: 'custom', colorFxMode: 'static' });
                  } else {
                    onUpdate({ secondaryColor: sw.color, paletteId: 'custom', colorFxMode: 'static' });
                  }
                }}
                aria-label={sw.label}
                title={sw.label}
                className="w-4 h-4 rounded-full border border-white/30 cursor-pointer hover:scale-110 transition-transform"
                style={{ backgroundColor: sw.color }}
              />
            ))}
          </div>
        </div>

        {/* ZONE 3: Illuminated Rubberized Scene & Drop Pads */}
        <div className="flex flex-col gap-2 px-2.5 py-2 rounded-lg bg-[#050811]/85 border border-white/10 shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)]">
          <div className="grid grid-cols-3 gap-1.5 flex-1">
            {cues.slice(0, 6).map((cue, idx) => {
              const active = state.activeCueId === cue.id;
              return (
                <button
                  key={cue.id}
                  type="button"
                  onClick={() => onTriggerCue(cue)}
                  className={`relative flex flex-col items-start justify-between p-1.5 rounded-md border text-left cursor-pointer transition-all active:scale-[0.97] ${
                    active
                      ? 'text-white border-white/75'
                      : 'bg-[#101624] border-white/12 text-slate-300 hover:border-white/30'
                  }`}
                  style={{
                    boxShadow: active
                      ? `inset 0 0 18px ${cue.accent}88, 0 0 12px ${cue.accent}66`
                      : `inset 0 -3px 0 rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.08)`,
                    backgroundColor: active ? `${cue.accent}35` : undefined,
                  }}
                >
                  <span
                    className="w-5 h-1 rounded-full"
                    style={{ backgroundColor: cue.accent, boxShadow: `0 0 6px ${cue.accent}` }}
                  />
                  <span className="text-[10px] font-semibold leading-tight truncate w-full">
                    {idx + 1}. {cue.name}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-6 gap-1">
            {(
              [
                { key: 'blinder', label: 'Flash', Icon: Flashlight, glow: '#fde68a' },
                { key: 'strobeBurst', label: 'Strobe', Icon: Zap, glow: '#38bdf8' },
                { key: 'dropBurst', label: 'Drop', Icon: Zap, glow: '#ffffff' },
                { key: 'co2Jets', label: 'CO2', Icon: Wind, glow: '#67e8f9' },
                { key: 'sparks', label: 'Spark', Icon: Flame, glow: '#fbbf24' },
                { key: 'confetti', label: 'Pop', Icon: Sparkles, glow: '#f472b6' },
              ] as const
            ).map(({ key, label, Icon, glow }) => {
              const on = momentary[key];
              return (
                <button
                  key={key}
                  type="button"
                  onPointerDown={() => onSetMomentary(key, true)}
                  onPointerUp={() => onSetMomentary(key, false)}
                  onPointerLeave={() => onSetMomentary(key, false)}
                  onPointerCancel={() => onSetMomentary(key, false)}
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-md border text-[9px] font-semibold touch-none select-none cursor-pointer transition-all active:scale-95"
                  style={{
                    backgroundColor: on ? glow : '#111827',
                    borderColor: on ? '#ffffff' : 'rgba(255,255,255,0.14)',
                    color: on ? '#05070c' : '#e2e8f0',
                    boxShadow: on
                      ? `0 0 14px ${glow}`
                      : 'inset 0 -2px 0 rgba(0,0,0,0.6)',
                  }}
                >
                  <Icon className="w-3 h-3" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ZONE 4: XY Pan-Tilt Trackpad */}
        <div className="flex flex-col items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg bg-[#050811]/85 border border-white/10 shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)] min-w-[152px]">
          <div className="w-full flex items-center justify-between text-[10px]">
            <span className="font-mono-num font-semibold text-cyan-300 tracking-wider">
              XY PAN/TILT
            </span>
            <button
              type="button"
              onClick={() => onUpdate({ manualPan: 0, manualTilt: 0 })}
              className="text-slate-300 hover:text-cyan-300 cursor-pointer"
            >
              Center
            </button>
          </div>
          <div
            ref={xyRef}
            onPointerDown={(e) => {
              xyDragRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateXy(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (xyDragRef.current) updateXy(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              xyDragRef.current = false;
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }}
            onDoubleClick={() => onUpdate({ manualPan: 0, manualTilt: 0 })}
            className="relative w-full h-[118px] rounded-md bg-[#030711] border border-cyan-400/35 cursor-crosshair touch-none overflow-hidden shadow-[inset_0_0_16px_rgba(6,182,212,0.18)]"
            role="slider"
            aria-label="XY pan tilt trackpad"
            aria-valuemin={-1}
            aria-valuemax={1}
            aria-valuenow={state.manualPan}
            tabIndex={0}
          >
            <div className="absolute inset-x-0 top-1/2 h-px bg-cyan-400/25 pointer-events-none" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-fuchsia-400/25 pointer-events-none" />
            <div className="absolute inset-x-0 top-1/4 h-px bg-white/6 pointer-events-none" />
            <div className="absolute inset-x-0 top-3/4 h-px bg-white/6 pointer-events-none" />
            <div className="absolute inset-y-0 left-1/4 w-px bg-white/6 pointer-events-none" />
            <div className="absolute inset-y-0 left-3/4 w-px bg-white/6 pointer-events-none" />
            <div
              style={{ left: `${xyLeft}%`, top: `${xyTop}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-cyan-300 bg-fuchsia-500/40 shadow-[0_0_12px_rgba(6,182,212,0.9)]"
            />
          </div>
          <div className="w-full flex justify-between font-mono-num text-[9px] text-slate-300">
            <span>PAN {Math.round(state.manualPan * 100)}</span>
            <span>TILT {Math.round(state.manualTilt * 100)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
