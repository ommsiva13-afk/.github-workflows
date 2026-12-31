import { DmxChannelMap, DmxChannelMode, DmxFixturePatch } from './types';

export const DMX_PATCH_STORAGE_KEY = 'moy_dmx_patch_v1';
export const DMX_MAX_ADDRESS = 512;
export const DMX_UNIVERSES = [1, 2, 3, 4] as const;
export const DMX_CHANNEL_MODES: DmxChannelMode[] = [4, 8, 12, 16];

export const ROW_LABELS: Record<number, string> = {
  0: 'Row 6 (Bot)',
  1: 'Row 5 (Low)',
  2: 'Row 4 (Inv)',
  3: 'Row 3 (Mid)',
  4: 'Row 1 (Top)',
};

export const DMX_CHANNEL_KEYS: { key: keyof DmxChannelMap; label: string }[] = [
  { key: 'dimmer', label: 'Dimmer' },
  { key: 'pan', label: 'Pan' },
  { key: 'tilt', label: 'Tilt' },
  { key: 'zoom', label: 'Zoom' },
  { key: 'strobe', label: 'Strobe' },
  { key: 'color', label: 'Color' },
  { key: 'speed', label: 'Speed' },
  { key: 'gobo', label: 'Gobo' },
];

export function getDefaultChannelMap(mode: DmxChannelMode): DmxChannelMap {
  if (mode === 4) {
    return { dimmer: 1, pan: 2, tilt: 3, zoom: 4, strobe: 0, color: 0, speed: 0, gobo: 0 };
  }
  if (mode === 8) {
    return { dimmer: 1, pan: 2, tilt: 3, zoom: 4, strobe: 5, color: 6, speed: 7, gobo: 8 };
  }
  if (mode === 12) {
    return { dimmer: 1, pan: 2, tilt: 4, zoom: 6, strobe: 7, color: 8, speed: 9, gobo: 10 };
  }
  return { dimmer: 1, pan: 2, tilt: 4, zoom: 6, strobe: 8, color: 9, speed: 11, gobo: 13 };
}

export function getFixturePatchId(rowIndex: number, colIndex: number): string {
  return `r${rowIndex}-c${colIndex}`;
}

export function getFixtureIndex(rowIndex: number, colIndex: number): number {
  return rowIndex * 12 + colIndex;
}

export function getEndAddress(patch: Pick<DmxFixturePatch, 'startAddress' | 'channelMode'>): number {
  return patch.startAddress + patch.channelMode - 1;
}

export function isAddressOutOfRange(
  patch: Pick<DmxFixturePatch, 'startAddress' | 'channelMode'>
): boolean {
  return patch.startAddress < 1 || getEndAddress(patch) > DMX_MAX_ADDRESS;
}

export function formatDmxAddress(universe: number, address: number): string {
  return `U${universe}.${String(Math.max(1, Math.min(DMX_MAX_ADDRESS, address))).padStart(3, '0')}`;
}

export function createDefaultDmxPatches(): DmxFixturePatch[] {
  const patches: DmxFixturePatch[] = [];
  const mode: DmxChannelMode = 8;
  for (let rowIndex = 0; rowIndex < 5; rowIndex++) {
    for (let colIndex = 0; colIndex < 12; colIndex++) {
      const idx = getFixtureIndex(rowIndex, colIndex);
      const fixtureNumber = idx + 1;
      const startAddress = 1 + idx * mode;
      const shortRow = rowIndex === 0 ? 'R6' : rowIndex === 1 ? 'R5' : rowIndex === 2 ? 'R4' : rowIndex === 3 ? 'R3' : 'R1';
      patches.push({
        id: getFixturePatchId(rowIndex, colIndex),
        fixtureNumber,
        rowIndex,
        colIndex,
        name: `MH-${String(fixtureNumber).padStart(2, '0')} (${shortRow}·C${String(colIndex + 1).padStart(2, '0')})`,
        universe: 1,
        startAddress,
        channelMode: mode,
        channelMap: getDefaultChannelMap(mode),
        invertPan: false,
        invertTilt: false,
        enabled: true,
      });
    }
  }
  return patches;
}

export interface PatchConflictSummary {
  byFixtureId: Record<string, string[]>;
  conflictCount: number;
  overflowIds: string[];
}

export function detectPatchConflicts(patches: DmxFixturePatch[]): PatchConflictSummary {
  const byFixtureId: Record<string, string[]> = {};
  const overflowIds: string[] = [];
  const slotOwners = new Map<string, string[]>();

  for (const p of patches) {
    const end = getEndAddress(p);
    if (p.startAddress < 1 || end > DMX_MAX_ADDRESS) {
      overflowIds.push(p.id);
      byFixtureId[p.id] = [...(byFixtureId[p.id] ?? []), 'OVERFLOW'];
    }
    const clampedStart = Math.max(1, p.startAddress);
    const clampedEnd = Math.min(DMX_MAX_ADDRESS, end);
    for (let ch = clampedStart; ch <= clampedEnd; ch++) {
      const key = `${p.universe}:${ch}`;
      const list = slotOwners.get(key);
      if (list) {
        list.push(p.id);
      } else {
        slotOwners.set(key, [p.id]);
      }
    }
  }

  for (const owners of slotOwners.values()) {
    if (owners.length < 2) continue;
    for (const id of owners) {
      const existing = byFixtureId[id] ?? [];
      for (const other of owners) {
        if (other !== id && !existing.includes(other)) {
          existing.push(other);
        }
      }
      byFixtureId[id] = existing;
    }
  }

  return {
    byFixtureId,
    conflictCount: Object.keys(byFixtureId).length,
    overflowIds,
  };
}

export function detectChannelMapDuplicates(patch: DmxFixturePatch): (keyof DmxChannelMap)[] {
  const used = new Map<number, (keyof DmxChannelMap)[]>();
  const duplicates = new Set<keyof DmxChannelMap>();
  for (const { key } of DMX_CHANNEL_KEYS) {
    const offset = patch.channelMap[key];
    if (offset <= 0) continue;
    if (offset > patch.channelMode) {
      duplicates.add(key);
      continue;
    }
    const list = used.get(offset);
    if (list) {
      list.push(key);
      for (const k of list) duplicates.add(k);
    } else {
      used.set(offset, [key]);
    }
  }
  return Array.from(duplicates);
}

export function autoPatchAll(
  patches: DmxFixturePatch[],
  options: {
    startUniverse?: number;
    startAddress?: number;
    channelMode: DmxChannelMode;
    gap?: number;
  }
): DmxFixturePatch[] {
  let universe = Math.max(1, Math.min(4, options.startUniverse ?? 1));
  let address = Math.max(1, Math.min(DMX_MAX_ADDRESS, options.startAddress ?? 1));
  const mode = options.channelMode;
  const gap = Math.max(0, options.gap ?? 0);

  return patches.map((p) => {
    if (address + mode - 1 > DMX_MAX_ADDRESS) {
      universe = Math.min(4, universe + 1);
      address = 1;
    }
    const next: DmxFixturePatch = {
      ...p,
      universe,
      startAddress: address,
      channelMode: mode,
      channelMap: getDefaultChannelMap(mode),
    };
    address += mode + gap;
    return next;
  });
}

export type UniverseSlotStatus = 'free' | 'used' | 'conflict';

export function buildUniverseMap(
  patches: DmxFixturePatch[],
  universe: number
): { status: UniverseSlotStatus; fixtureCount: number }[] {
  const slots = Array.from({ length: DMX_MAX_ADDRESS }, () => ({
    status: 'free' as UniverseSlotStatus,
    fixtureCount: 0,
  }));
  for (const p of patches) {
    if (p.universe !== universe) continue;
    const start = Math.max(1, p.startAddress);
    const end = Math.min(DMX_MAX_ADDRESS, getEndAddress(p));
    for (let ch = start; ch <= end; ch++) {
      const slot = slots[ch - 1];
      slot.fixtureCount += 1;
      slot.status = slot.fixtureCount > 1 ? 'conflict' : 'used';
    }
  }
  return slots;
}

export function getActiveUniverses(patches: DmxFixturePatch[]): number[] {
  const set = new Set<number>();
  for (const p of patches) set.add(p.universe);
  return Array.from(set).sort((a, b) => a - b);
}

export function loadSavedDmxPatches(): DmxFixturePatch[] {
  if (typeof window === 'undefined') return createDefaultDmxPatches();
  try {
    const raw = window.localStorage.getItem(DMX_PATCH_STORAGE_KEY);
    if (!raw) return createDefaultDmxPatches();
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.length === 60 &&
      parsed.every(
        (p) =>
          p &&
          typeof p.id === 'string' &&
          typeof p.universe === 'number' &&
          typeof p.startAddress === 'number' &&
          typeof p.channelMode === 'number' &&
          p.channelMap &&
          typeof p.enabled === 'boolean'
      )
    ) {
      return parsed as DmxFixturePatch[];
    }
  } catch {
    // ignore storage errors
  }
  return createDefaultDmxPatches();
}

export function persistDmxPatches(patches: DmxFixturePatch[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DMX_PATCH_STORAGE_KEY, JSON.stringify(patches));
  } catch {
    // ignore storage errors
  }
}
