import React from 'react';
import { Play, SkipForward, Sparkles, Square } from 'lucide-react';
import {
  DIRECTOR_ORDER_OPTIONS,
  DIRECTOR_PHRASE_OPTIONS,
  DIRECTOR_STYLES,
  formatDirectorPhaseLabel,
} from '../engine/director';
import {
  AudioMetrics,
  DirectorConfig,
  DirectorPhase,
  DirectorState,
} from '../engine/types';

interface DirectorTabProps {
  active: boolean;
  director: DirectorState;
  audioMetrics: AudioMetrics;
  bpm: number;
  onToggleActive: () => void;
  onNextTransition: () => void;
  onUpdateConfig: (patch: Partial<DirectorConfig>) => void;
}

const PHASE_STYLES: Record<DirectorPhase, string> = {
  intro: 'bg-sky-500/20 border-sky-400/60 text-sky-200',
  build: 'bg-amber-500/20 border-amber-400/60 text-amber-200',
  drop: 'bg-red-500/25 border-red-400/70 text-red-100',
  breakdown: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200',
};

const LAYER_TOGGLES: { key: keyof Pick<DirectorConfig, 'cycleCues' | 'cycleChases' | 'cycleStrobeWaves' | 'cycleAtmosphere' | 'cycleCameras' | 'triggerDrops'>; label: string; hint: string }[] = [
  { key: 'cycleCues', label: 'Show Cues', hint: 'Transition across saved 1–6 cue presets' },
  { key: 'cycleChases', label: 'Chase Banks', hint: 'Switch and run programmable sequencer banks on beat' },
  { key: 'cycleStrobeWaves', label: 'Matrix Wave', hint: 'Adapt top LED matrix sweeping wave shape to the phase' },
  { key: 'cycleAtmosphere', label: 'Atmosphere', hint: 'Adjust fog and volumetric haze density per section' },
  { key: 'cycleCameras', label: 'Camera Cuts', hint: 'Glide between camera angles on transitions' },
  { key: 'triggerDrops', label: 'Drop FX', hint: 'Fire brief CO2, sparks, blinder, strobe, or confetti on drops' },
];

export const DirectorTab: React.FC<DirectorTabProps> = ({
  active,
  director,
  audioMetrics,
  bpm,
  onToggleActive,
  onNextTransition,
  onUpdateConfig,
}) => {
  const { config, phase, beatInPhrase, activeSource, transitionCount, lastTransitionLabel } = director;
  const progressPct = Math.min(100, Math.round((beatInPhrase / Math.max(1, config.phraseBeats)) * 100));
  const beatActive = audioMetrics.isPlayingSynth || audioMetrics.isMicActive || audioMetrics.isTrackPlaying;
  const energyPct = Math.round(Math.max(4, Math.min(100, audioMetrics.energy * 100)));

  return (
    <div className="w-full flex flex-col gap-2.5">
      {/* Row 1: Transport & Live Phase Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleActive}
            aria-pressed={active}
            className={`flex items-center gap-1.5 px-3 py-1 rounded border text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              active
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                : 'bg-amber-500 text-slate-950 border-amber-400 hover:bg-amber-400'
            }`}
            title="Start or stop automated beat-synced Show Director (A)"
          >
            {active ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                <span>Stop Director</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span>Start Director</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNextTransition}
            className="flex items-center gap-1 px-2.5 py-1 rounded border border-white/12 bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors"
            title="Immediately trigger the next preset or chase transition"
          >
            <SkipForward className="w-3 h-3" />
            <span>Next Transition</span>
          </button>

          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wide ${PHASE_STYLES[phase]}`}
          >
            <Sparkles className="w-2.5 h-2.5" />
            <span>{formatDirectorPhaseLabel(phase)}</span>
          </span>

          <span className="px-2 py-0.5 rounded border border-white/12 bg-white/5 text-[10px] font-medium uppercase text-slate-200">
            {activeSource === 'chase' ? 'Chase Mode' : 'Cue Mode'}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] min-w-[200px]">
          <div className="flex-1 min-w-[110px] flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] leading-none">
              <span className="text-slate-400">
                Phrase Beat
              </span>
              <span className="font-mono-num text-slate-200">
                {beatInPhrase} / {config.phraseBeats}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-sm bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  phase === 'drop'
                    ? 'bg-red-400'
                    : phase === 'build'
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col items-end leading-tight shrink-0">
            <span className="font-mono-num text-[10px] text-amber-300">
              {bpm} BPM · #{transitionCount}
            </span>
            <span className="text-[10px] text-slate-400">
              {beatActive ? 'Audio Beat Lock' : 'Internal Clock'}
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: Style, Phrase Length & Selection Order */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400">Style:</span>
          {DIRECTOR_STYLES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onUpdateConfig({ style: st.id })}
              title={st.hint}
              className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                config.style === st.id
                  ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                  : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400">Every:</span>
          {DIRECTOR_PHRASE_OPTIONS.map((beats) => (
            <button
              key={beats}
              type="button"
              onClick={() => onUpdateConfig({ phraseBeats: beats })}
              className={`px-2 py-0.5 rounded border text-[10px] font-mono-num font-medium cursor-pointer whitespace-nowrap transition-colors ${
                config.phraseBeats === beats
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                  : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {beats}B
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400">Order:</span>
          {DIRECTOR_ORDER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdateConfig({ order: opt.id })}
              className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                config.order === opt.id
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                  : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Row 3: Automation Layers + Live Transition Log & Energy Meter */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/8">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400">Control:</span>
          {LAYER_TOGGLES.map((item) => {
            const enabled = config[item.key];
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={enabled}
                onClick={() => onUpdateConfig({ [item.key]: !enabled })}
                title={item.hint}
                className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  enabled
                    ? 'bg-white/16 border-amber-400/60 text-white'
                    : 'bg-white/3 border-white/10 text-slate-500 hover:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 min-w-[200px] max-w-full">
          <span
            className="text-[11px] text-slate-300 truncate max-w-[280px]"
            title={lastTransitionLabel}
          >
            {lastTransitionLabel}
          </span>
          <div className="flex items-center gap-1.5 shrink-0" title="Live audio energy level">
            <span className="text-[10px] text-slate-400">Energy</span>
            <div className="w-16 h-2 rounded-sm bg-white/10 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-75"
                style={{ width: `${energyPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
