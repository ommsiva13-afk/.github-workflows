import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Zap,
} from 'lucide-react';
import { MOVEMENT_PROGRAMS } from '../engine/presets';
import {
  SEQUENCER_DIRECTIONS,
  SEQUENCER_SPEED_OPTIONS,
  getStepIntervalMs,
} from '../engine/sequencer';
import {
  ChaseBank,
  ChaseDirection,
  ChaseStep,
  MovementPattern,
  SequencerState,
} from '../engine/types';

interface SequencerTabProps {
  sequencer: SequencerState;
  bpm: number;
  onTogglePlay: () => void;
  onManualStep: () => void;
  onSelectBank: (bankId: string) => void;
  onUpdateBankMeta: (patch: Partial<Pick<ChaseBank, 'name' | 'direction' | 'speedMult'>>) => void;
  onUpdateStep: (stepIndex: number, patch: Partial<ChaseStep>) => void;
  onApplyStepNow: (stepIndex: number) => void;
  onResetBank: () => void;
}

const QUICK_COLORS = ['#06b6d4', '#f59e0b', '#ef4444', '#ec4899', '#22c55e', '#f8fafc'];

export const SequencerTab: React.FC<SequencerTabProps> = ({
  sequencer,
  bpm,
  onTogglePlay,
  onManualStep,
  onSelectBank,
  onUpdateBankMeta,
  onUpdateStep,
  onApplyStepNow,
  onResetBank,
}) => {
  const [selectedStepIdx, setSelectedStepIdx] = useState(0);

  const activeBank =
    sequencer.banks.find((b) => b.id === sequencer.activeBankId) ?? sequencer.banks[0];
  const safeSelectedIdx = Math.min(Math.max(0, selectedStepIdx), activeBank.steps.length - 1);
  const selectedStep = activeBank.steps[safeSelectedIdx];
  const intervalMs = getStepIntervalMs(bpm, activeBank.speedMult);

  return (
    <div className="w-full flex flex-col gap-2.5">
      {/* Row 1: Bank Selector + Transport */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-1.5">
          {sequencer.banks.map((bank) => {
            const isActive = bank.id === activeBank.id;
            return (
              <button
                key={bank.id}
                type="button"
                onClick={() => onSelectBank(bank.id)}
                className={`px-2.5 py-1 rounded border text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                    : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {bank.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`flex items-center gap-1.5 px-3 py-1 rounded border text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              sequencer.playing
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                : 'bg-amber-500 text-slate-950 border-amber-400 hover:bg-amber-400'
            }`}
          >
            {sequencer.playing ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                <span>Stop Chase</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span>Play Chase</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onManualStep}
            className="flex items-center gap-1 px-2.5 py-1 rounded border border-white/12 bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors"
            title="Advance one enabled step manually"
          >
            <SkipForward className="w-3 h-3" />
            <span>Step</span>
          </button>

          <button
            type="button"
            onClick={onResetBank}
            className="flex items-center gap-1 px-2 py-1 rounded border border-white/12 bg-white/4 hover:bg-white/10 text-slate-300 hover:text-white text-[11px] cursor-pointer whitespace-nowrap transition-colors"
            title="Restore default steps for this chase bank"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Bank</span>
          </button>
        </div>
      </div>

      {/* Row 2: Direction, Rate & Bank Name */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400">Dir:</span>
          {SEQUENCER_DIRECTIONS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onUpdateBankMeta({ direction: d.id as ChaseDirection })}
              className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                activeBank.direction === d.id
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                  : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400">Rate:</span>
          {SEQUENCER_SPEED_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onUpdateBankMeta({ speedMult: opt.value })}
              className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                activeBank.speedMult === opt.value
                  ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                  : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <span className="font-mono-num text-[10px] text-slate-400 ml-1">
            {bpm} BPM · {intervalMs}ms
          </span>
        </div>

        <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
          <span>Name</span>
          <input
            type="text"
            value={activeBank.name}
            maxLength={20}
            onChange={(e) => onUpdateBankMeta({ name: e.target.value })}
            aria-label="Chase bank name"
            className="w-28 px-2 py-0.5 rounded bg-[#05070c] border border-white/12 text-slate-200 text-[11px] focus:outline-none focus:border-amber-400"
          />
        </label>
      </div>

      {/* Row 3: 8-Step Interactive Sequencer Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
        {activeBank.steps.map((step, idx) => {
          const isPlayhead = sequencer.currentStepIndex === idx;
          const isSelected = safeSelectedIdx === idx;
          const programMeta = MOVEMENT_PROGRAMS.find((p) => p.id === step.pattern);
          return (
            <div
              key={step.id}
              className={`relative flex flex-col gap-1 p-1.5 rounded border transition-all ${
                !step.enabled
                  ? 'bg-white/2 border-white/6 opacity-50'
                  : isPlayhead && sequencer.playing
                    ? 'bg-amber-500/18 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.28)]'
                    : isSelected
                      ? 'bg-white/10 border-sky-400/80'
                      : isPlayhead
                        ? 'bg-white/8 border-amber-400/60'
                        : 'bg-white/4 border-white/10 hover:bg-white/8'
              }`}
            >
              <span
                className="h-1.5 w-full rounded-sm"
                style={{ backgroundColor: step.enabled ? step.color : '#334155' }}
              />
              <button
                type="button"
                onClick={() => {
                  setSelectedStepIdx(idx);
                  if (!sequencer.playing && step.enabled) {
                    onApplyStepNow(idx);
                  }
                }}
                aria-label={`Select step ${idx + 1}`}
                className="flex items-center justify-between text-left cursor-pointer w-full"
              >
                <span className="font-mono-num text-[10px] font-semibold text-white">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                {isPlayhead && (
                  <span
                    className={`text-[9px] font-semibold ${
                      sequencer.playing ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {sequencer.playing ? 'LIVE' : 'POS'}
                  </span>
                )}
              </button>

              <span className="text-[10px] text-slate-300 truncate leading-tight">
                {programMeta ? programMeta.label : step.pattern}
              </span>

              <div className="flex items-center gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={() => onUpdateStep(idx, { enabled: !step.enabled })}
                  aria-label={`Toggle step ${idx + 1} ${step.enabled ? 'off' : 'on'}`}
                  className={`flex-1 py-0.5 rounded text-[9px] font-semibold cursor-pointer transition-colors ${
                    step.enabled
                      ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                      : 'bg-white/5 text-slate-500 border border-white/10'
                  }`}
                >
                  {step.enabled ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStep(idx, { strobe: !step.strobe })}
                  aria-label={`Toggle strobe on step ${idx + 1}`}
                  title="Strobe hit on this step"
                  className={`px-1 py-0.5 rounded text-[9px] font-semibold cursor-pointer transition-colors ${
                    step.strobe
                      ? 'bg-sky-500/30 text-sky-100 border border-sky-400/50'
                      : 'bg-white/5 text-slate-500 border border-white/10'
                  }`}
                >
                  S
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStep(idx, { redWave: !step.redWave })}
                  aria-label={`Toggle red wave on step ${idx + 1}`}
                  title="Red wave accent on this step"
                  className={`px-1 py-0.5 rounded text-[9px] font-semibold cursor-pointer transition-colors ${
                    step.redWave
                      ? 'bg-red-500/30 text-red-100 border border-red-400/50'
                      : 'bg-white/5 text-slate-500 border border-white/10'
                  }`}
                >
                  R
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Row 4: Selected Step Inspector */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1.5 border-t border-white/8 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-amber-300 font-semibold">
            Step {String(safeSelectedIdx + 1).padStart(2, '0')}:
          </span>
          <input
            type="color"
            value={selectedStep.color}
            onChange={(e) => onUpdateStep(safeSelectedIdx, { color: e.target.value })}
            aria-label={`Step ${safeSelectedIdx + 1} color`}
            className="dmx-color w-7 h-5"
          />
          <div className="flex items-center gap-1">
            {QUICK_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onUpdateStep(safeSelectedIdx, { color: hex })}
                aria-label={`Set step ${safeSelectedIdx + 1} color ${hex}`}
                className={`w-4 h-4 rounded-sm border cursor-pointer ${
                  selectedStep.color.toLowerCase() === hex ? 'border-white scale-110' : 'border-white/25'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          <select
            value={selectedStep.pattern}
            onChange={(e) =>
              onUpdateStep(safeSelectedIdx, { pattern: e.target.value as MovementPattern })
            }
            aria-label={`Step ${safeSelectedIdx + 1} movement pattern`}
            className="px-2 py-0.5 rounded bg-[#05070c] border border-white/15 text-slate-200 text-[11px] focus:outline-none focus:border-amber-400"
          >
            {MOVEMENT_PROGRAMS.map((prog) => (
              <option key={prog.id} value={prog.id}>
                {prog.label}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-slate-300">
            <span className="text-slate-400">Dim</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={selectedStep.dimmer}
              onChange={(e) =>
                onUpdateStep(safeSelectedIdx, { dimmer: Number(e.target.value) })
              }
              aria-label={`Step ${safeSelectedIdx + 1} dimmer`}
              className="dmx-slider w-20"
            />
            <span className="font-mono-num text-[10px] w-8 text-right">
              {Math.round(selectedStep.dimmer * 100)}%
            </span>
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onUpdateStep(safeSelectedIdx, { strobe: !selectedStep.strobe })}
            className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
              selectedStep.strobe
                ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-2.5 h-2.5" />
            <span>Strobe</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateStep(safeSelectedIdx, { redWave: !selectedStep.redWave })}
            className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
              selectedStep.redWave
                ? 'bg-red-500/25 border-red-400 text-red-100'
                : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            Red Wave
          </button>
          <button
            type="button"
            onClick={() => onApplyStepNow(safeSelectedIdx)}
            className="px-2.5 py-0.5 rounded border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[10px] font-medium cursor-pointer transition-colors whitespace-nowrap"
          >
            Preview Step
          </button>
        </div>
      </div>
    </div>
  );
};
