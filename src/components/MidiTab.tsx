import React, { useState } from 'react';
import {
  Cable,
  Radio,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  MIDI_TARGETS,
  formatMidiBinding,
} from '../engine/midi';
import {
  MidiActivityEvent,
  MidiDeviceInfo,
  MidiMapping,
  MidiTargetId,
  MidiTargetMeta,
} from '../engine/types';

interface MidiTabProps {
  supported: boolean;
  enabled: boolean;
  error: string | null;
  devices: MidiDeviceInfo[];
  selectedDeviceId: string;
  onSelectDeviceId: (deviceId: string) => void;
  onToggleEnabled: () => void;
  mappings: MidiMapping[];
  learnTargetId: MidiTargetId | null;
  onToggleLearn: (targetId: MidiTargetId) => void;
  onClearMapping: (targetId: MidiTargetId) => void;
  onResetMappings: () => void;
  onClearAllMappings: () => void;
  lastActivity: MidiActivityEvent | null;
}

type FilterCategory = 'All' | MidiTargetMeta['category'];

const FILTER_CATEGORIES: FilterCategory[] = ['All', 'Faders', 'FX Triggers', 'Transport & Cues'];

export const MidiTab: React.FC<MidiTabProps> = ({
  supported,
  enabled,
  error,
  devices,
  selectedDeviceId,
  onSelectDeviceId,
  onToggleEnabled,
  mappings,
  learnTargetId,
  onToggleLearn,
  onClearMapping,
  onResetMappings,
  onClearAllMappings,
  lastActivity,
}) => {
  const [category, setCategory] = useState<FilterCategory>('All');

  const visibleTargets =
    category === 'All'
      ? MIDI_TARGETS
      : MIDI_TARGETS.filter((t) => t.category === category);

  const mappingByTarget = new Map<MidiTargetId, MidiMapping>();
  for (const m of mappings) {
    mappingByTarget.set(m.targetId, m);
  }

  return (
    <div className="w-full flex flex-col gap-2.5">
      {/* Top Row: Web MIDI Connection & Device Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!supported}
            onClick={onToggleEnabled}
            className={`flex items-center gap-1.5 px-3 py-1 rounded border text-xs font-semibold whitespace-nowrap transition-colors ${
              !supported
                ? 'bg-white/5 border-white/10 text-slate-500 cursor-not-allowed'
                : enabled
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 cursor-pointer'
                  : 'bg-amber-500 text-slate-950 border-amber-400 hover:bg-amber-400 cursor-pointer'
            }`}
          >
            <Cable className="w-3.5 h-3.5" />
            <span>
              {!supported
                ? 'Web MIDI Unavailable'
                : enabled
                  ? `MIDI Connected (${devices.length})`
                  : 'Enable Web MIDI'}
            </span>
          </button>

          {enabled && (
            <select
              value={selectedDeviceId}
              onChange={(e) => onSelectDeviceId(e.target.value)}
              aria-label="MIDI input device"
              className="px-2 py-1 rounded bg-[#05070c] border border-white/15 text-slate-200 text-[11px] max-w-[210px] focus:outline-none focus:border-amber-400"
            >
              <option value="all">
                All Devices ({devices.length})
              </option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name || 'MIDI Controller'}
                </option>
              ))}
            </select>
          )}

          {learnTargetId && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/70 text-amber-200 text-[10px] font-medium">
              <Radio className="w-3 h-3 animate-pulse" />
              <span>
                Learn: move a fader or pad for{' '}
                {MIDI_TARGETS.find((t) => t.id === learnTargetId)?.label}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onResetMappings}
            className="flex items-center gap-1 px-2 py-1 rounded border border-white/12 bg-white/4 hover:bg-white/10 text-slate-300 hover:text-white text-[11px] cursor-pointer whitespace-nowrap transition-colors"
            title="Restore default MIDI CC & Note mappings"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Defaults</span>
          </button>
          <button
            type="button"
            onClick={onClearAllMappings}
            className="flex items-center gap-1 px-2 py-1 rounded border border-white/12 bg-white/4 hover:bg-red-500/15 text-slate-300 hover:text-red-200 text-[11px] cursor-pointer whitespace-nowrap transition-colors"
            title="Clear all MIDI bindings"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Status / Error / Live Activity Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1">
          {FILTER_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                category === cat
                  ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                  : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="font-mono-num text-[10px] text-slate-300">
          {error ? (
            <span className="text-red-300">{error}</span>
          ) : !supported ? (
            <span className="text-slate-400">
              Use Chrome, Edge, or Opera over HTTPS/localhost for hardware MIDI controllers
            </span>
          ) : lastActivity ? (
            <span className="text-cyan-200">
              Last: {lastActivity.type.toUpperCase()} {lastActivity.number} · Ch{' '}
              {lastActivity.channel + 1} · Val {lastActivity.value} · {lastActivity.deviceName}
            </span>
          ) : enabled && devices.length === 0 ? (
            <span className="text-amber-200/85">
              Connect a USB/Bluetooth MIDI controller or DJ console
            </span>
          ) : enabled ? (
            <span className="text-slate-400">Listening on {devices.length} MIDI input(s)…</span>
          ) : (
            <span className="text-slate-400">
              Click Enable Web MIDI to map hardware faders & pads
            </span>
          )}
        </div>
      </div>

      {/* Scrollable Mapping Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5 max-h-[168px] overflow-y-auto pr-1 no-scrollbar">
        {visibleTargets.map((target) => {
          const mapping = mappingByTarget.get(target.id);
          const isLearning = learnTargetId === target.id;
          return (
            <div
              key={target.id}
              className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded border text-[11px] transition-colors ${
                isLearning
                  ? 'bg-amber-500/18 border-amber-400'
                  : 'bg-white/4 border-white/10 hover:bg-white/7'
              }`}
            >
              <div className="min-w-0 flex flex-col">
                <span className="text-slate-200 font-medium truncate leading-tight">
                  {target.label}
                </span>
                <span
                  className={`font-mono-num text-[10px] truncate ${
                    mapping ? 'text-sky-300' : 'text-slate-500'
                  }`}
                >
                  {formatMidiBinding(mapping)}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleLearn(target.id)}
                  aria-label={`${isLearning ? 'Cancel learn' : 'Learn MIDI'} for ${target.label}`}
                  className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
                    isLearning
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-white/6 text-slate-300 border-white/12 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  {isLearning ? 'Cancel' : 'Learn'}
                </button>
                {mapping && (
                  <button
                    type="button"
                    onClick={() => onClearMapping(target.id)}
                    aria-label={`Clear MIDI binding for ${target.label}`}
                    title="Clear mapping"
                    className="p-0.5 rounded border border-white/10 text-slate-400 hover:text-red-300 hover:border-red-500/40 cursor-pointer transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
