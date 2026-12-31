import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Search, Wand2 } from 'lucide-react';
import {
  DMX_CHANNEL_KEYS,
  DMX_CHANNEL_MODES,
  DMX_MAX_ADDRESS,
  DMX_UNIVERSES,
  ROW_LABELS,
  buildUniverseMap,
  detectChannelMapDuplicates,
  detectPatchConflicts,
  formatDmxAddress,
  getActiveUniverses,
  getDefaultChannelMap,
  getEndAddress,
  isAddressOutOfRange,
} from '../engine/dmxPatch';
import { DmxChannelMap, DmxChannelMode, DmxFixturePatch } from '../engine/types';

interface DmxPatchTabProps {
  patches: DmxFixturePatch[];
  onUpdatePatch: (fixtureId: string, patch: Partial<DmxFixturePatch>) => void;
  onUpdateChannelMap: (fixtureId: string, key: keyof DmxChannelMap, offset: number) => void;
  onAutoPatch: (mode: DmxChannelMode, startUniverse: number, startAddress: number) => void;
  onResetPatches: () => void;
}

type PatchFilter = 'all' | 'r4' | 'r3' | 'r2' | 'r1' | 'r0' | 'conflicts';

interface UniverseSegment {
  start: number;
  length: number;
  status: 'free' | 'used' | 'conflict';
}

function compressUniverseSlots(
  slots: { status: 'free' | 'used' | 'conflict'; fixtureCount: number }[]
): UniverseSegment[] {
  const segments: UniverseSegment[] = [];
  if (slots.length === 0) return segments;
  let curStatus = slots[0].status;
  let curStart = 0;
  let curLen = 1;
  for (let i = 1; i < slots.length; i++) {
    if (slots[i].status === curStatus) {
      curLen += 1;
    } else {
      segments.push({ start: curStart, length: curLen, status: curStatus });
      curStatus = slots[i].status;
      curStart = i;
      curLen = 1;
    }
  }
  segments.push({ start: curStart, length: curLen, status: curStatus });
  return segments;
}

export const DmxPatchTab: React.FC<DmxPatchTabProps> = ({
  patches,
  onUpdatePatch,
  onUpdateChannelMap,
  onAutoPatch,
  onResetPatches,
}) => {
  const [selectedUniverse, setSelectedUniverse] = useState<number>(1);
  const [filter, setFilter] = useState<PatchFilter>('all');
  const [query, setQuery] = useState('');
  const [selectedFixtureId, setSelectedFixtureId] = useState<string>(patches[0]?.id ?? 'r0-c0');
  const [autoMode, setAutoMode] = useState<DmxChannelMode>(8);
  const [autoStartUniverse, setAutoStartUniverse] = useState<number>(1);

  const conflictSummary = useMemo(() => detectPatchConflicts(patches), [patches]);
  const activeUniverses = useMemo(() => getActiveUniverses(patches), [patches]);

  const universeStats = useMemo(() => {
    return DMX_UNIVERSES.map((u) => {
      const uPatches = patches.filter((p) => p.universe === u);
      const hasConflict = uPatches.some((p) => Boolean(conflictSummary.byFixtureId[p.id]));
      const usedSlots = uPatches.reduce((sum, p) => {
        const clampedStart = Math.max(1, p.startAddress);
        const clampedEnd = Math.min(DMX_MAX_ADDRESS, getEndAddress(p));
        return sum + Math.max(0, clampedEnd - clampedStart + 1);
      }, 0);
      return {
        universe: u,
        count: uPatches.length,
        hasConflict,
        usedSlots: Math.min(DMX_MAX_ADDRESS, usedSlots),
      };
    });
  }, [patches, conflictSummary]);

  const universeMap = useMemo(
    () => buildUniverseMap(patches, selectedUniverse),
    [patches, selectedUniverse]
  );
  const universeSegments = useMemo(() => compressUniverseSlots(universeMap), [universeMap]);

  const selectedPatch = useMemo(
    () => patches.find((p) => p.id === selectedFixtureId) ?? patches[0] ?? null,
    [patches, selectedFixtureId]
  );

  const selectedMapDupes = useMemo(
    () => (selectedPatch ? new Set(detectChannelMapDuplicates(selectedPatch)) : new Set<keyof DmxChannelMap>()),
    [selectedPatch]
  );

  const visiblePatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return patches.filter((p) => {
      if (filter === 'conflicts' && !conflictSummary.byFixtureId[p.id]) return false;
      if (filter === 'r4' && p.rowIndex !== 4) return false;
      if (filter === 'r3' && p.rowIndex !== 3) return false;
      if (filter === 'r2' && p.rowIndex !== 2) return false;
      if (filter === 'r1' && p.rowIndex !== 1) return false;
      if (filter === 'r0' && p.rowIndex !== 0) return false;
      if (!q) return true;
      const addrLabel = `${formatDmxAddress(p.universe, p.startAddress)}-${String(getEndAddress(p)).padStart(3, '0')}`.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        addrLabel.includes(q) ||
        String(p.startAddress).includes(q)
      );
    });
  }, [patches, filter, query, conflictSummary]);

  const handleSelectFixture = (patch: DmxFixturePatch) => {
    setSelectedFixtureId(patch.id);
    if (patch.universe !== selectedUniverse) {
      setSelectedUniverse(patch.universe);
    }
  };

  const handleModeChange = (patch: DmxFixturePatch, nextMode: DmxChannelMode) => {
    onUpdatePatch(patch.id, {
      channelMode: nextMode,
      channelMap: getDefaultChannelMap(nextMode),
    });
  };

  const highlightStart =
    selectedPatch && selectedPatch.universe === selectedUniverse
      ? Math.max(0, selectedPatch.startAddress - 1)
      : -1;
  const highlightEnd =
    selectedPatch && selectedPatch.universe === selectedUniverse
      ? Math.min(DMX_MAX_ADDRESS, getEndAddress(selectedPatch))
      : -1;

  return (
    <div className="w-full flex flex-col gap-2.5">
      {/* Top Summary & Auto-Patch Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-amber-300">DMX512 Fixture Patch</span>
          <span className="text-[10px] font-mono-num text-slate-400">
            60 Movers · U{activeUniverses.join(', U')}
          </span>
          <button
            type="button"
            onClick={() => setFilter(conflictSummary.conflictCount > 0 ? 'conflicts' : 'all')}
            className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
              conflictSummary.conflictCount > 0
                ? 'bg-red-500/20 border-red-400/60 text-red-200 hover:bg-red-500/30'
                : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
            }`}
            title={
              conflictSummary.conflictCount > 0
                ? 'Click to filter conflicting fixtures'
                : 'No DMX address overlaps or overflows'
            }
          >
            {conflictSummary.conflictCount > 0 ? (
              <AlertTriangle className="w-3 h-3" />
            ) : (
              <CheckCircle2 className="w-3 h-3" />
            )}
            <span>
              {conflictSummary.conflictCount}{' '}
              {conflictSummary.conflictCount === 1 ? 'Conflict' : 'Conflicts'}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Auto-patch channel mode"
            value={autoMode}
            onChange={(e) => setAutoMode(Number(e.target.value) as DmxChannelMode)}
            className="px-1.5 py-1 rounded bg-[#05070c] border border-white/15 text-[10px] text-slate-200 font-mono-num cursor-pointer"
          >
            {DMX_CHANNEL_MODES.map((m) => (
              <option key={m} value={m}>
                {m} CH
              </option>
            ))}
          </select>
          <select
            aria-label="Auto-patch start universe"
            value={autoStartUniverse}
            onChange={(e) => setAutoStartUniverse(Number(e.target.value))}
            className="px-1.5 py-1 rounded bg-[#05070c] border border-white/15 text-[10px] text-slate-200 font-mono-num cursor-pointer"
          >
            {DMX_UNIVERSES.map((u) => (
              <option key={u} value={u}>
                Start U{u}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onAutoPatch(autoMode, autoStartUniverse, 1)}
            className="flex items-center gap-1 px-2 py-1 rounded border border-teal-400/50 bg-teal-500/15 hover:bg-teal-500/25 text-teal-200 text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors"
            title="Sequentially patch all 60 moving heads, auto-rolling past address 512"
          >
            <Wand2 className="w-3 h-3" />
            <span>Auto-Patch</span>
          </button>
          <button
            type="button"
            onClick={onResetPatches}
            className="flex items-center gap-1 px-2 py-1 rounded border border-white/12 bg-white/4 hover:bg-white/10 text-slate-300 hover:text-white text-[10px] cursor-pointer whitespace-nowrap transition-colors"
            title="Reset all 60 fixtures to default U1.001–480 (8 CH mode)"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Universe Selector + 512-Slot Occupancy Strip */}
      <div className="flex flex-col gap-1.5 p-2 rounded bg-[#05070c] border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {universeStats.map((st) => {
              const active = selectedUniverse === st.universe;
              return (
                <button
                  key={st.universe}
                  type="button"
                  onClick={() => setSelectedUniverse(st.universe)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-mono-num cursor-pointer whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-100'
                      : st.hasConflict
                        ? 'bg-red-500/15 border-red-400/50 text-red-200'
                        : 'bg-white/4 border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <span className="font-semibold">U{st.universe}</span>
                  <span className="text-slate-400">({st.count})</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2.5 text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[1px] bg-white/10 inline-block" />
              Free
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[1px] bg-teal-400/80 inline-block" />
              Used
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-[1px] bg-red-500 inline-block" />
              Conflict
            </span>
          </div>
        </div>

        <div className="relative w-full h-3 rounded-[2px] overflow-hidden bg-white/6 border border-white/8">
          <svg
            viewBox={`0 0 ${DMX_MAX_ADDRESS} 10`}
            preserveAspectRatio="none"
            className="w-full h-full block"
            aria-label={`Universe ${selectedUniverse} DMX 512 channel occupancy`}
          >
            {universeSegments.map((seg) => {
              if (seg.status === 'free') return null;
              return (
                <rect
                  key={`${seg.start}-${seg.status}`}
                  x={seg.start}
                  y={0}
                  width={seg.length}
                  height={10}
                  fill={seg.status === 'conflict' ? '#ef4444' : '#2dd4bf'}
                  opacity={seg.status === 'conflict' ? 0.95 : 0.72}
                >
                  <title>
                    {`U${selectedUniverse}.${String(seg.start + 1).padStart(3, '0')}–${String(
                      seg.start + seg.length
                    ).padStart(3, '0')} (${seg.status})`}
                  </title>
                </rect>
              );
            })}
            {highlightStart >= 0 && highlightEnd > highlightStart && (
              <rect
                x={highlightStart}
                y={0}
                width={highlightEnd - highlightStart}
                height={10}
                fill="none"
                stroke="#fbbf24"
                strokeWidth={2}
              />
            )}
          </svg>
        </div>
        <div className="flex items-center justify-between text-[9px] font-mono-num text-slate-500 leading-none">
          <span>001</span>
          <span>128</span>
          <span>256</span>
          <span>384</span>
          <span>512</span>
        </div>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'All 60' },
              { id: 'r4', label: 'Row 1 Top' },
              { id: 'r3', label: 'Row 3 Mid' },
              { id: 'r2', label: 'Row 4 Inv' },
              { id: 'r1', label: 'Row 5 Low' },
              { id: 'r0', label: 'Row 6 Bot' },
              { id: 'conflicts', label: `Conflicts (${conflictSummary.conflictCount})` },
            ] as { id: PatchFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-2 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                filter === f.id
                  ? f.id === 'conflicts' && conflictSummary.conflictCount > 0
                    ? 'bg-red-500/25 border-red-400/60 text-red-100'
                    : 'bg-amber-500/25 border-amber-400/60 text-amber-100'
                  : 'bg-white/4 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="relative flex items-center min-w-[140px]">
          <Search className="w-3 h-3 text-slate-500 absolute left-2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find MH-01, U1.009..."
            className="w-full pl-6 pr-2 py-0.5 rounded bg-[#05070c] border border-white/12 text-[10px] text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
          />
        </label>
      </div>

      {/* Main Patch Editor: Fixture List + Selected Channel Offset Mapper */}
      <div className="flex flex-col lg:flex-row gap-2.5 items-stretch">
        {/* Scrollable Fixture Table */}
        <div className="flex-1 min-w-0 max-h-[168px] overflow-y-auto rounded bg-[#05070c] border border-white/10 divide-y divide-white/6">
          {visiblePatches.length === 0 ? (
            <div className="py-6 text-center text-[11px] text-slate-500">
              No fixtures match the current filter.
            </div>
          ) : (
            visiblePatches.map((p) => {
              const isSelected = selectedPatch?.id === p.id;
              const conflicts = conflictSummary.byFixtureId[p.id];
              const overflow = isAddressOutOfRange(p);
              const endAddr = getEndAddress(p);
              return (
                <div
                  key={p.id}
                  onClick={() => handleSelectFixture(p)}
                  className={`flex flex-wrap items-center justify-between gap-1.5 px-2 py-1 text-[10px] cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-amber-500/14'
                      : conflicts
                        ? 'bg-red-500/8 hover:bg-red-500/14'
                        : 'hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-[140px]">
                    <span
                      className={`font-mono-num font-semibold ${
                        isSelected ? 'text-amber-300' : 'text-slate-200'
                      }`}
                    >
                      {p.name}
                    </span>
                    <span
                      className={`font-mono-num text-[9px] px-1 rounded ${
                        conflicts || overflow
                          ? 'bg-red-500/25 text-red-200'
                          : 'bg-white/6 text-slate-400'
                      }`}
                    >
                      {formatDmxAddress(p.universe, p.startAddress)}–{String(Math.min(DMX_MAX_ADDRESS, endAddr)).padStart(3, '0')}
                    </span>
                    {(conflicts || overflow) && (
                      <AlertTriangle
                        className="w-3 h-3 text-red-400 shrink-0"
                        aria-label={overflow ? 'Address exceeds 512' : 'Address conflict'}
                      />
                    )}
                  </div>

                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <select
                      aria-label={`${p.name} universe`}
                      value={p.universe}
                      onChange={(e) =>
                        onUpdatePatch(p.id, { universe: Number(e.target.value) })
                      }
                      className="px-1 py-0.5 rounded bg-[#0c1018] border border-white/15 text-[10px] font-mono-num text-slate-200"
                    >
                      {DMX_UNIVERSES.map((u) => (
                        <option key={u} value={u}>
                          U{u}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label={`${p.name} start address`}
                      type="number"
                      min={1}
                      max={DMX_MAX_ADDRESS}
                      value={p.startAddress}
                      onChange={(e) => {
                        const raw = parseInt(e.target.value, 10);
                        if (!Number.isFinite(raw)) return;
                        onUpdatePatch(p.id, {
                          startAddress: Math.max(1, Math.min(DMX_MAX_ADDRESS, raw)),
                        });
                      }}
                      className="w-12 px-1 py-0.5 rounded bg-[#0c1018] border border-white/15 text-[10px] font-mono-num text-slate-200 text-right"
                    />
                    <select
                      aria-label={`${p.name} channel mode`}
                      value={p.channelMode}
                      onChange={(e) =>
                        handleModeChange(p, Number(e.target.value) as DmxChannelMode)
                      }
                      className="px-1 py-0.5 rounded bg-[#0c1018] border border-white/15 text-[10px] font-mono-num text-slate-200"
                    >
                      {DMX_CHANNEL_MODES.map((m) => (
                        <option key={m} value={m}>
                          {m}ch
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onUpdatePatch(p.id, { invertPan: !p.invertPan })}
                      className={`px-1 py-0.5 rounded border text-[9px] font-medium cursor-pointer transition-colors ${
                        p.invertPan
                          ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                          : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
                      }`}
                      title="Invert Pan axis"
                    >
                      P
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdatePatch(p.id, { invertTilt: !p.invertTilt })}
                      className={`px-1 py-0.5 rounded border text-[9px] font-medium cursor-pointer transition-colors ${
                        p.invertTilt
                          ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                          : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
                      }`}
                      title="Invert Tilt axis"
                    >
                      T
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdatePatch(p.id, { enabled: !p.enabled })}
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-medium cursor-pointer transition-colors ${
                        p.enabled
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : 'bg-red-500/20 border-red-400/50 text-red-200'
                      }`}
                      title={p.enabled ? 'Fixture active (click to park)' : 'Fixture parked (click to enable)'}
                    >
                      {p.enabled ? 'ON' : 'PARK'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Fixture Channel Offset Mapper */}
        {selectedPatch && (
          <div className="lg:w-[360px] shrink-0 flex flex-col gap-2 p-2.5 rounded bg-[#05070c] border border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-white/8">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-amber-300 truncate">
                  {selectedPatch.name}
                </div>
                <div className="text-[10px] font-mono-num text-slate-400">
                  {ROW_LABELS[selectedPatch.rowIndex]} · {formatDmxAddress(selectedPatch.universe, selectedPatch.startAddress)}–{String(getEndAddress(selectedPatch)).padStart(3, '0')} ({selectedPatch.channelMode} CH)
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePatch(selectedPatch.id, { invertPan: !selectedPatch.invertPan })
                  }
                  className={`px-1.5 py-0.5 rounded border text-[9px] font-medium cursor-pointer ${
                    selectedPatch.invertPan
                      ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                      : 'bg-white/4 border-white/10 text-slate-400'
                  }`}
                >
                  Inv Pan
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePatch(selectedPatch.id, { invertTilt: !selectedPatch.invertTilt })
                  }
                  className={`px-1.5 py-0.5 rounded border text-[9px] font-medium cursor-pointer ${
                    selectedPatch.invertTilt
                      ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                      : 'bg-white/4 border-white/10 text-slate-400'
                  }`}
                >
                  Inv Tilt
                </button>
              </div>
            </div>

            {selectedMapDupes.size > 0 && (
              <div className="flex items-center gap-1 px-2 py-1 rounded bg-red-500/15 border border-red-400/40 text-[10px] text-red-200">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>Duplicate or out-of-range channel offsets detected.</span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-1.5">
              {DMX_CHANNEL_KEYS.map(({ key, label }) => {
                const offset = selectedPatch.channelMap[key];
                const isBad = selectedMapDupes.has(key);
                const absAddr =
                  offset > 0 ? selectedPatch.startAddress + offset - 1 : 0;
                return (
                  <div
                    key={key}
                    className={`flex flex-col gap-0.5 p-1.5 rounded border ${
                      isBad
                        ? 'bg-red-500/12 border-red-400/50'
                        : 'bg-white/4 border-white/8'
                    }`}
                  >
                    <span className="text-[9px] text-slate-400 truncate">{label}</span>
                    <input
                      type="number"
                      min={0}
                      max={selectedPatch.channelMode}
                      value={offset}
                      aria-label={`${selectedPatch.name} ${label} channel offset`}
                      onChange={(e) => {
                        const raw = parseInt(e.target.value, 10);
                        if (!Number.isFinite(raw)) return;
                        onUpdateChannelMap(
                          selectedPatch.id,
                          key,
                          Math.max(0, Math.min(selectedPatch.channelMode, raw))
                        );
                      }}
                      className="w-full px-1 py-0.5 rounded bg-[#0c1018] border border-white/15 text-[10px] font-mono-num text-slate-100 text-center"
                    />
                    <span
                      className={`text-[8px] font-mono-num text-center truncate ${
                        offset === 0
                          ? 'text-slate-600'
                          : isBad || absAddr > DMX_MAX_ADDRESS
                            ? 'text-red-300'
                            : 'text-teal-300/90'
                      }`}
                    >
                      {offset === 0 ? 'Unmapped' : formatDmxAddress(selectedPatch.universe, absAddr)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
