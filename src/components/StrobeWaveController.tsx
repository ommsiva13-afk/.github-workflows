import React, { useEffect, useRef } from 'react';
import { Waves } from 'lucide-react';
import { resolveStrobePanelHex } from '../engine/strobeColor';
import {
  STROBE_PANEL_COUNT,
  STROBE_WAVE_DIRECTIONS,
  STROBE_WAVE_SHAPES,
  sampleStrobeWaveFrame,
} from '../engine/strobeWave';
import { LightingState } from '../engine/types';

interface StrobeWaveControllerProps {
  state: LightingState;
  onUpdate: (patch: Partial<LightingState>) => void;
}

export const StrobeWaveController: React.FC<StrobeWaveControllerProps> = ({
  state,
  onUpdate,
}) => {
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const paint = (now: number) => {
      const s = stateRef.current;
      const t = (now - start) / 1000;
      const active = s.enableStrobes && s.strobeWaveEnabled && !s.blackout;
      const frame = active
        ? sampleStrobeWaveFrame(t, {
            shape: s.strobeWaveShape,
            direction: s.strobeWaveDirection,
            speed: s.strobeWaveSpeed,
            width: s.strobeWaveWidth,
            phase: s.strobeWavePhase,
          })
        : null;

      for (let i = 0; i < STROBE_PANEL_COUNT; i++) {
        const el = cellRefs.current[i];
        if (!el) continue;
        if (!frame) {
          el.style.opacity = '0.16';
          el.style.backgroundColor = '#1e293b';
          el.style.boxShadow = 'none';
        } else {
          const v = frame[i];
          const hex = resolveStrobePanelHex(i, t, {
            mode: s.strobeColorMode,
            strobeColor: s.strobeColor,
            primaryColor: s.primaryColor,
            secondaryColor: s.secondaryColor,
            speed: s.strobeWaveSpeed,
          });
          const opacity = Math.min(1, 0.14 + v * 0.86);
          el.style.opacity = opacity.toFixed(2);
          el.style.backgroundColor = hex;
          el.style.boxShadow = v > 0.35 ? `0 0 ${Math.round(v * 12)}px ${hex}` : 'none';
        }
      }
      rafId = requestAnimationFrame(paint);
    };

    rafId = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
      {/* Header + 12-Panel Live Preview Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Waves className="w-3.5 h-3.5 text-cyan-300" />
          <span className="text-[11px] font-semibold text-cyan-200">
            Top Matrix Sweeping Wave Controller
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdate({ strobeWaveEnabled: !state.strobeWaveEnabled, enableStrobes: true })
            }
            className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
              state.strobeWaveEnabled
                ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100'
                : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            {state.strobeWaveEnabled ? 'Wave Active' : 'Wave Off'}
          </button>
        </div>

        {/* Real-time 12-Panel LED Matrix Preview */}
        <div
          className="flex items-center gap-1 px-2 py-1 rounded bg-[#05070c] border border-white/12"
          aria-label="Live 12-panel top LED matrix wave preview"
        >
          {Array.from({ length: STROBE_PANEL_COUNT }).map((_, i) => (
            <div
              key={i}
              ref={(el) => {
                cellRefs.current[i] = el;
              }}
              className="w-3.5 h-2 rounded-[2px] transition-none"
              style={{ backgroundColor: state.strobeColor, opacity: 0.25 }}
              title={`Matrix Panel ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Wave Shapes + Direction */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {STROBE_WAVE_SHAPES.map((ws) => (
            <button
              key={ws.id}
              type="button"
              onClick={() =>
                onUpdate({
                  strobeWaveShape: ws.id,
                  strobeWaveEnabled: true,
                  enableStrobes: true,
                })
              }
              className={`px-2.5 py-1 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                state.strobeWaveShape === ws.id && state.strobeWaveEnabled
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                  : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              {ws.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <span className="text-[10px] text-slate-400 mr-0.5">Dir:</span>
          {STROBE_WAVE_DIRECTIONS.map((dir) => (
            <button
              key={dir.id}
              type="button"
              onClick={() =>
                onUpdate({
                  strobeWaveDirection: dir.id,
                  strobeWaveEnabled: true,
                  enableStrobes: true,
                })
              }
              className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                state.strobeWaveDirection === dir.id
                  ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                  : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {dir.label}
            </button>
          ))}
        </div>
      </div>

      {/* Wave Parameter Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        <label className="flex items-center gap-2 text-[11px] text-slate-300">
          <span className="text-slate-400 whitespace-nowrap">Wave Speed</span>
          <input
            type="range"
            min={0.2}
            max={4}
            step={0.05}
            value={state.strobeWaveSpeed}
            onChange={(e) => onUpdate({ strobeWaveSpeed: Number(e.target.value) })}
            className="dmx-slider flex-1"
          />
          <span className="font-mono-num text-[10px] text-white w-10 text-right">
            {state.strobeWaveSpeed.toFixed(2)}x
          </span>
        </label>

        <label className="flex items-center gap-2 text-[11px] text-slate-300">
          <span className="text-slate-400 whitespace-nowrap">Wave Width</span>
          <input
            type="range"
            min={0.8}
            max={5}
            step={0.1}
            value={state.strobeWaveWidth}
            onChange={(e) => onUpdate({ strobeWaveWidth: Number(e.target.value) })}
            className="dmx-slider flex-1"
          />
          <span className="font-mono-num text-[10px] text-white w-12 text-right">
            {state.strobeWaveWidth.toFixed(1)} pnl
          </span>
        </label>

        <label className="flex items-center gap-2 text-[11px] text-slate-300">
          <span className="text-slate-400 whitespace-nowrap">Phase Spread</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={state.strobeWavePhase}
            onChange={(e) => onUpdate({ strobeWavePhase: Number(e.target.value) })}
            className="dmx-slider flex-1"
          />
          <span className="font-mono-num text-[10px] text-white w-10 text-right">
            {Math.round(state.strobeWavePhase * 100)}%
          </span>
        </label>
      </div>
    </div>
  );
};
