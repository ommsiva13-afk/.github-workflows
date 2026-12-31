import React, { useState } from 'react';
import { Flame, Flashlight, Palette, Sparkles, Wind, Zap } from 'lucide-react';
import { COLOR_PALETTES, MOVEMENT_PROGRAMS } from '../engine/presets';
import { STROBE_COLOR_MODES, STROBE_COLOR_SWATCHES } from '../engine/strobeColor';
import { STROBE_LETTERS, STROBE_LETTER_PROGRAMS } from '../engine/strobeLetter';
import {
  BeamStyleMode,
  ColorPalette,
  FixtureGroupFilter,
  LightingState,
  MomentaryFx,
  MovementProgramMeta,
  StrobeChaseMode,
} from '../engine/types';
import { WaveBarController } from './WaveBarController';

interface UnifiedShowTabProps {
  state: LightingState;
  onUpdate: (patch: Partial<LightingState>) => void;
  onApplyPalette: (palette: ColorPalette) => void;
  momentary: MomentaryFx;
  onSetMomentary: (key: keyof MomentaryFx, active: boolean) => void;
}

type ProgramFilter = 'All' | MovementProgramMeta['category'];

const GROUP_FILTERS: { id: FixtureGroupFilter; label: string }[] = [
  { id: 'all', label: 'All 60' },
  { id: 'center', label: 'Center' },
  { id: 'wings', label: 'Wings' },
  { id: 'top', label: 'Upper' },
  { id: 'inverted', label: 'Row 4' },
  { id: 'lower', label: 'Lower' },
];

const BEAM_STYLES: { id: BeamStyleMode; label: string }[] = [
  { id: 'standard', label: 'Cone' },
  { id: 'laser', label: 'Laser' },
  { id: 'wash', label: 'Wash' },
  { id: 'anamorphic', label: 'Wide' },
];

const STROBE_PROGRAMS: { id: StrobeChaseMode; label: string }[] = [
  { id: 'wave', label: 'Wave' },
  { id: 'center', label: 'Center' },
  { id: 'alt', label: 'Checker' },
  { id: 'flash', label: 'Flash' },
  { id: 'random', label: 'Glitch' },
  { id: 'staccato', label: 'Burst' },
  { id: 'sweep', label: 'Sweep' },
  { id: 'bounce', label: 'Bounce' },
];

function MiniSlider({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  display: string;
  onChange: (val: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1 min-w-0">
      <span className="flex items-center justify-between text-[10px] leading-none">
        <span className="text-slate-400 truncate">{label}</span>
        <span className="font-mono-num text-slate-200 ml-1 shrink-0">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="dmx-slider"
      />
    </label>
  );
}

export const UnifiedShowTab: React.FC<UnifiedShowTabProps> = ({
  state,
  onUpdate,
  onApplyPalette,
  momentary,
  onSetMomentary,
}) => {
  const [programFilter, setProgramFilter] = useState<ProgramFilter>('All');

  const visiblePrograms =
    programFilter === 'All'
      ? MOVEMENT_PROGRAMS
      : MOVEMENT_PROGRAMS.filter((p) => p.category === programFilter);

  return (
    <div className="w-full flex flex-col gap-2">
      <div className="w-full flex flex-col lg:flex-row gap-2.5 items-stretch">
      {/* SECTION 1: SHARPY PROGRAMS (60 Moving Heads) */}
      <section className="flex-1 min-w-0 flex flex-col gap-1.5 p-2 rounded-md bg-[#05070c] border border-amber-400/20">
        <div className="flex flex-wrap items-center justify-between gap-1 pb-1 border-b border-white/8">
          <span className="text-[11px] font-semibold text-amber-300 whitespace-nowrap">
            Sharpy Programs (60)
          </span>
          <div className="flex items-center gap-0.5 touch-scroll-x pb-0.5">
            {(['All', 'Core', 'Symmetry', 'Pulse', 'Show'] as ProgramFilter[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setProgramFilter(cat)}
                className={`px-1.5 py-0.5 rounded text-[9px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  programFilter === cat
                    ? 'bg-amber-500/25 text-amber-200'
                    : 'bg-white/4 text-slate-400 hover:text-white'
                }`}
              >
                {cat === 'All' ? 'All' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Fixture Group & Beam Style */}
        <div className="flex flex-wrap items-center justify-between gap-1">
          <div className="flex items-center gap-0.5 touch-scroll-x pb-0.5">
            {GROUP_FILTERS.map((grp) => (
              <button
                key={grp.id}
                type="button"
                onClick={() => onUpdate({ fixtureGroup: grp.id })}
                className={`px-1.5 py-0.5 rounded text-[9px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  state.fixtureGroup === grp.id
                    ? 'bg-white/18 text-white'
                    : 'bg-white/4 text-slate-400 hover:text-slate-200'
                }`}
              >
                {grp.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-0.5">
            {BEAM_STYLES.map((bs) => (
              <button
                key={bs.id}
                type="button"
                onClick={() => onUpdate({ beamStyle: bs.id })}
                className={`px-1.5 py-0.5 rounded text-[9px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  state.beamStyle === bs.id
                    ? 'bg-amber-500/25 text-amber-100 border border-amber-400/50'
                    : 'bg-white/4 text-slate-400 border border-white/8 hover:text-white'
                }`}
              >
                {bs.label}
              </button>
            ))}
          </div>
        </div>

        {/* 32 Sharpy Movement Program Grid */}
        <div className="flex flex-wrap gap-1 max-h-[82px] touch-scroll pr-1">
          {visiblePrograms.map((p) => {
            const active = state.movementPattern === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onUpdate({ movementPattern: p.id, enableMovers: true })}
                className={`px-1.5 py-1 rounded border text-[9px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-500/28 border-amber-400 text-amber-100'
                    : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
                title={`${p.label} (${p.category})`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Speed / Intensity / Zoom Sliders */}
        <div className="flex items-center gap-2.5 pt-1 border-t border-white/8">
          <div className="flex-1 min-w-0">
            <MiniSlider
              label="Speed"
              value={state.movementSpeed}
              min={0.1}
              max={2}
              step={0.05}
              display={`${state.movementSpeed.toFixed(1)}x`}
              onChange={(v) => onUpdate({ movementSpeed: v })}
            />
          </div>
          <div className="flex-1 min-w-0">
            <MiniSlider
              label="Range"
              value={state.movementIntensity}
              min={0.15}
              max={1.5}
              step={0.05}
              display={`${Math.round(state.movementIntensity * 100)}%`}
              onChange={(v) => onUpdate({ movementIntensity: v })}
            />
          </div>
          <div className="flex-1 min-w-0">
            <MiniSlider
              label="Zoom"
              value={state.beamZoom}
              display={`${Math.round(state.beamZoom * 100)}%`}
              onChange={(v) => onUpdate({ beamZoom: v })}
            />
          </div>
        </div>
      </section>

      {/* SECTION 2: STROBE PROGRAMS (12-Panel LED Matrix + Red Wave) */}
      <section className="lg:w-[300px] shrink-0 flex flex-col gap-1.5 p-2 rounded-md bg-[#05070c] border border-sky-400/20">
        <div className="flex items-center justify-between gap-1 pb-1 border-b border-white/8">
          <span className="flex items-center gap-1 text-[11px] font-semibold text-sky-300 whitespace-nowrap">
            <Zap className="w-3 h-3" />
            <span>Strobe Programs</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onUpdate({ enableStrobes: !state.enableStrobes })}
              className={`px-1.5 py-0.5 rounded border text-[9px] font-medium cursor-pointer transition-colors ${
                state.enableStrobes
                  ? 'bg-sky-500/25 border-sky-400/60 text-sky-100'
                  : 'bg-white/4 border-white/10 text-slate-400'
              }`}
            >
              {state.enableStrobes ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdate({ strobeWaveEnabled: !state.strobeWaveEnabled, enableStrobes: true })
              }
              className={`px-1.5 py-0.5 rounded border text-[9px] font-medium cursor-pointer transition-colors ${
                state.strobeWaveEnabled
                  ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100'
                  : 'bg-white/4 border-white/10 text-slate-400'
              }`}
              title="Toggle sweeping wave pattern across the 12 top LED strobe panels"
            >
              Wave
            </button>
          </div>
        </div>

        {/* 8 Matrix Strobe Program Buttons */}
        <div className="flex flex-wrap gap-1">
          {STROBE_PROGRAMS.map((sm) => {
            const active = state.strobeChaseMode === sm.id;
            return (
              <button
                key={sm.id}
                type="button"
                onClick={() => onUpdate({ strobeChaseMode: sm.id, enableStrobes: true })}
                className={`flex-1 min-w-[60px] px-1.5 py-1 rounded border text-[9px] font-medium text-center cursor-pointer whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-sky-500/28 border-sky-400 text-sky-100'
                    : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {sm.label}
              </button>
            );
          })}
        </div>

        {/* A / B / C / D Strobe Letter Banks & Programs */}
        <div className="flex flex-col gap-1 pt-1 border-t border-white/8">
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
                  className={`min-w-[24px] h-[20px] px-1.5 rounded border font-mono-num text-[10px] font-bold cursor-pointer transition-colors ${
                    isOn
                      ? 'bg-amber-400 border-white text-slate-950'
                      : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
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
              className={`h-[20px] px-1.5 rounded border text-[9px] font-bold cursor-pointer transition-colors ${
                (state.strobeLetterSeq ?? 'off') === 'off' &&
                (state.strobeBankMask ?? 15) === 15 &&
                state.enableStrobes
                  ? 'bg-white border-sky-200 text-slate-950'
                  : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              ALL
            </button>
            <span className="text-[9px] text-cyan-300/80 ml-auto uppercase tracking-wider">Letter</span>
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
                  title={seq.description}
                  className={`px-1.5 py-0.5 rounded border font-mono-num text-[9px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-cyan-400 border-white text-slate-950'
                      : 'bg-white/4 border-cyan-300/20 text-cyan-100 hover:bg-cyan-400/20'
                  }`}
                >
                  {seq.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Strobe Color Modes */}
        <div className="flex flex-wrap gap-1">
          {STROBE_COLOR_MODES.map((m) => {
            const active = state.strobeColorMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdate({ strobeColorMode: m.id, enableStrobes: true })}
                className={`px-1.5 py-0.5 rounded border text-[9px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-pink-500/28 border-pink-400 text-pink-100'
                    : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Strobe Color Swatches */}
        <div className="flex items-center justify-between gap-1 pt-0.5">
          <div className="flex items-center gap-1 flex-wrap">
            {STROBE_COLOR_SWATCHES.map((sw) => {
              const active =
                state.strobeColorMode === 'solid' &&
                state.strobeColor.toLowerCase() === sw.color.toLowerCase();
              return (
                <button
                  key={sw.color}
                  type="button"
                  onClick={() =>
                    onUpdate({ strobeColor: sw.color, strobeColorMode: 'solid', enableStrobes: true })
                  }
                  aria-label={`Strobe color ${sw.label}`}
                  title={`Strobe: ${sw.label}`}
                  className={`w-5 h-5 rounded border cursor-pointer transition-transform ${
                    active ? 'border-amber-300 scale-110' : 'border-white/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: sw.color }}
                />
              );
            })}
          </div>
          <input
            type="color"
            aria-label="Custom strobe color"
            value={state.strobeColor}
            onChange={(e) =>
              onUpdate({ strobeColor: e.target.value, strobeColorMode: 'solid', enableStrobes: true })
            }
            className="dmx-color w-6 h-5 shrink-0"
          />
        </div>

        {/* Strobe Level / Rate / Red Wave Sliders */}
        <div className="flex items-center gap-2 pt-1 border-t border-white/8">
          <div className="flex-1 min-w-0">
            <MiniSlider
              label="Level"
              value={state.strobeBrightness}
              display={`${Math.round(state.strobeBrightness * 100)}%`}
              onChange={(v) => onUpdate({ strobeBrightness: v })}
            />
          </div>
          <div className="flex-1 min-w-0">
            <MiniSlider
              label="Rate"
              value={state.strobeRate}
              display={state.strobeRate > 0.02 ? `${Math.round(3 + state.strobeRate * 17)}Hz` : 'Off'}
              onChange={(v) => onUpdate({ strobeRate: v })}
            />
          </div>
          <div className="flex-1 min-w-0">
            <MiniSlider
              label="Red 19"
              value={state.redWaveIntensity}
              display={`${Math.round(state.redWaveIntensity * 100)}%`}
              onChange={(v) => onUpdate({ redWaveIntensity: v })}
            />
          </div>
        </div>
      </section>

      {/* SECTION 3: COLOUR PALETTES, MASTER & LIVE TRIGGERS */}
      <section className="lg:w-[300px] shrink-0 flex flex-col gap-1.5 p-2 rounded-md bg-[#05070c] border border-pink-400/20">
        <div className="flex items-center justify-between gap-1 pb-1 border-b border-white/8">
          <span className="flex items-center gap-1 text-[11px] font-semibold text-pink-300 whitespace-nowrap">
            <Palette className="w-3 h-3" />
            <span>Color & Live</span>
          </span>
          <div className="flex items-center gap-1.5 text-[9px] text-slate-400">
            <label className="flex items-center gap-1 cursor-pointer">
              <span>Pri</span>
              <input
                type="color"
                value={state.primaryColor}
                onChange={(e) =>
                  onUpdate({
                    primaryColor: e.target.value,
                    paletteId: 'custom',
                    colorFxMode: 'static',
                  })
                }
                className="dmx-color w-5 h-4"
              />
            </label>
            <label className="flex items-center gap-1 cursor-pointer">
              <span>Sec</span>
              <input
                type="color"
                value={state.secondaryColor}
                onChange={(e) =>
                  onUpdate({
                    secondaryColor: e.target.value,
                    paletteId: 'custom',
                    colorFxMode: 'static',
                  })
                }
                className="dmx-color w-5 h-4"
              />
            </label>
          </div>
        </div>

        {/* Color Palettes */}
        <div className="flex flex-wrap gap-1 max-h-[68px] touch-scroll pr-1">
          {COLOR_PALETTES.map((pal) => {
            const active = state.paletteId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => onApplyPalette(pal)}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-white/18 border-amber-400 text-white'
                    : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                  style={{ background: pal.swatch }}
                />
                <span>{pal.name}</span>
              </button>
            );
          })}
        </div>

        {/* Master Dimmer */}
        <div className="pt-1 border-t border-white/8">
          <MiniSlider
            label="Master Dimmer"
            value={state.masterDimmer}
            display={`${Math.round(state.masterDimmer * 100)}%`}
            onChange={(v) => onUpdate({ masterDimmer: v, blackout: false })}
          />
        </div>

        {/* Quick Live Hold Triggers */}
        <div className="flex items-center gap-1 pt-0.5">
          {(
            [
              { key: 'blinder', label: 'Flash', Icon: Flashlight, onCls: 'bg-amber-100 border-white text-slate-950' },
              { key: 'strobeBurst', label: 'Strobe', Icon: Zap, onCls: 'bg-sky-400 border-sky-200 text-slate-950' },
              { key: 'dropBurst', label: 'Drop', Icon: Zap, onCls: 'bg-white border-amber-200 text-slate-950 shadow-[0_0_14px_rgba(255,255,255,0.85)]' },
              { key: 'co2Jets', label: 'CO2', Icon: Wind, onCls: 'bg-cyan-200 border-white text-slate-950' },
              { key: 'sparks', label: 'Spark', Icon: Flame, onCls: 'bg-amber-400 border-amber-100 text-slate-950' },
              { key: 'confetti', label: 'Pop', Icon: Sparkles, onCls: 'bg-pink-400 border-white text-slate-950' },
            ] as const
          ).map(({ key, label, Icon, onCls }) => (
            <button
              key={key}
              type="button"
              data-hold-pad="true"
              onPointerDown={() => onSetMomentary(key, true)}
              onPointerUp={() => onSetMomentary(key, false)}
              onPointerLeave={() => onSetMomentary(key, false)}
              onPointerCancel={() => onSetMomentary(key, false)}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1 rounded border text-[8px] font-medium touch-none select-none cursor-pointer transition-colors ${
                momentary[key]
                  ? onCls
                  : 'bg-white/5 border-white/12 text-slate-300 hover:bg-white/12'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>
      </div>
      <WaveBarController state={state} onUpdate={onUpdate} compact />
    </div>
  );
};
