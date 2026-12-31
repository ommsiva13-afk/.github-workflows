import React, { useEffect, useRef } from 'react';
import { AudioWaveform } from 'lucide-react';
import { STROBE_COLOR_MODES } from '../engine/strobeColor';
import {
  WAVE_BAR_COUNT,
  WAVE_BAR_PATTERNS,
  WAVE_BAR_SWATCHES,
  computeWaveBarLevel,
  resolveWaveBarHex,
} from '../engine/waveBar';
import { LightingState } from '../engine/types';

interface WaveBarControllerProps {
  state: LightingState;
  onUpdate: (patch: Partial<LightingState>) => void;
  compact?: boolean;
}

export const WaveBarController: React.FC<WaveBarControllerProps> = ({
  state,
  onUpdate,
  compact = false,
}) => {
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const paint = (now: number) => {
      const s = stateRef.current;
      const t = (now - start) / 1000;
      const active = s.enableRedWaves && !s.blackout && s.redWaveIntensity > 0.01;

      for (let i = 0; i < WAVE_BAR_COUNT; i++) {
        const el = barRefs.current[i];
        if (!el) continue;
        if (!active) {
          el.style.opacity = '0.16';
          el.style.backgroundColor = '#1e293b';
          el.style.boxShadow = 'none';
        } else {
          const v = computeWaveBarLevel(i, t, s.redWavePattern, s.redWaveSpeed);
          const hex = resolveWaveBarHex(i, t, {
            mode: s.redWaveColorMode,
            color: s.redWaveColor,
            primaryColor: s.primaryColor,
            secondaryColor: s.secondaryColor,
            speed: s.redWaveSpeed,
          });
          const opacity = Math.min(1, 0.14 + v * s.redWaveIntensity * 0.86);
          el.style.opacity = opacity.toFixed(2);
          el.style.backgroundColor = hex;
          el.style.boxShadow = v > 0.45 ? `0 0 ${Math.round(v * 10)}px ${hex}` : 'none';
        }
      }
      rafId = requestAnimationFrame(paint);
    };

    rafId = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className={`flex flex-col ${
        compact
          ? 'gap-1.5 p-2 rounded-md bg-[#05070c] border border-rose-400/20'
          : 'gap-2 pt-2 border-t border-white/10'
      }`}
    >
      {/* Header + 19-Bar Live Preview Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AudioWaveform className="w-3.5 h-3.5 text-rose-300" />
          <span className="text-[11px] font-semibold text-rose-200 whitespace-nowrap">
            19 Wave Bar Controller
          </span>
          <button
            type="button"
            onClick={() => onUpdate({ enableRedWaves: !state.enableRedWaves })}
            className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
              state.enableRedWaves
                ? 'bg-rose-500/25 border-rose-400/60 text-rose-100'
                : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            {state.enableRedWaves ? 'Bars ON' : 'Bars OFF'}
          </button>
        </div>

        {/* Real-time 19-Bar LED Preview */}
        <div
          className="flex items-center gap-[3px] px-2 py-1 rounded bg-[#05070c] border border-white/12 overflow-x-auto no-scrollbar"
          aria-label="Live 19-bar wave LED preview"
        >
          {Array.from({ length: WAVE_BAR_COUNT }).map((_, i) => (
            <div
              key={i}
              ref={(el) => {
                barRefs.current[i] = el;
              }}
              className="w-1.5 h-4 rounded-[1px] transition-none shrink-0"
              style={{ backgroundColor: state.redWaveColor, opacity: 0.25 }}
              title={`Wave Bar ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Wave Bar Patterns + Color Modes */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {WAVE_BAR_PATTERNS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onUpdate({ redWavePattern: p.id, enableRedWaves: true })}
              className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                state.redWavePattern === p.id && state.enableRedWaves
                  ? 'bg-rose-500/28 border-rose-400 text-rose-100'
                  : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[10px] text-slate-400 mr-0.5">Color:</span>
          {STROBE_COLOR_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onUpdate({ redWaveColorMode: m.id, enableRedWaves: true })}
              className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                state.redWaveColorMode === m.id
                  ? 'bg-pink-500/28 border-pink-400 text-pink-100'
                  : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Swatches + Sliders */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {WAVE_BAR_SWATCHES.map((sw) => {
            const active =
              state.redWaveColorMode === 'solid' &&
              state.redWaveColor.toLowerCase() === sw.color.toLowerCase();
            return (
              <button
                key={sw.color}
                type="button"
                onClick={() =>
                  onUpdate({
                    redWaveColor: sw.color,
                    redWaveColorMode: 'solid',
                    enableRedWaves: true,
                  })
                }
                aria-label={`Wave bar color ${sw.label}`}
                title={`Wave Bar: ${sw.label}`}
                className={`w-5 h-5 rounded border cursor-pointer transition-transform ${
                  active ? 'border-amber-300 scale-110' : 'border-white/25 hover:scale-105'
                }`}
                style={{ backgroundColor: sw.color }}
              />
            );
          })}
          <input
            type="color"
            aria-label="Custom wave bar color"
            value={state.redWaveColor}
            onChange={(e) =>
              onUpdate({
                redWaveColor: e.target.value,
                redWaveColorMode: 'solid',
                enableRedWaves: true,
              })
            }
            className="dmx-color w-6 h-5 shrink-0"
          />
        </div>

        <div className="flex-1 min-w-[220px] grid grid-cols-2 gap-3 items-center">
          <label className="flex items-center gap-2 text-[11px] text-slate-300">
            <span className="text-slate-400 whitespace-nowrap">Level</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={state.redWaveIntensity}
              onChange={(e) => onUpdate({ redWaveIntensity: Number(e.target.value) })}
              className="dmx-slider flex-1"
            />
            <span className="font-mono-num text-[10px] text-white w-9 text-right">
              {Math.round(state.redWaveIntensity * 100)}%
            </span>
          </label>

          <label className="flex items-center gap-2 text-[11px] text-slate-300">
            <span className="text-slate-400 whitespace-nowrap">Speed</span>
            <input
              type="range"
              min={0.2}
              max={2}
              step={0.05}
              value={state.redWaveSpeed}
              onChange={(e) => onUpdate({ redWaveSpeed: Number(e.target.value) })}
              className="dmx-slider flex-1"
            />
            <span className="font-mono-num text-[10px] text-white w-9 text-right">
              {state.redWaveSpeed.toFixed(2)}x
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};
