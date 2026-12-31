import {
  LightingState,
  MidiMapping,
  MidiMessageType,
  MidiTargetId,
  MidiTargetMeta,
} from './types';

export const MIDI_MAPPINGS_STORAGE_KEY = 'moy_anna_prady_midi_mappings_v1';

export interface ParsedMidiMessage {
  type: MidiMessageType;
  channel: number; // 0..15
  number: number; // 0..127
  value: number; // 0..127
  isRelease: boolean;
}

export const MIDI_TARGETS: MidiTargetMeta[] = [
  // Continuous Faders & Knobs
  { id: 'masterDimmer', label: 'Master Dimmer', category: 'Faders', kind: 'continuous' },
  { id: 'moverDimmer', label: 'Sharpy Dimmer', category: 'Faders', kind: 'continuous' },
  { id: 'movementSpeed', label: 'FX Speed', category: 'Faders', kind: 'continuous' },
  { id: 'movementIntensity', label: 'FX Intensity', category: 'Faders', kind: 'continuous' },
  { id: 'beamZoom', label: 'Beam Zoom', category: 'Faders', kind: 'continuous' },
  { id: 'manualPan', label: 'Manual Pan', category: 'Faders', kind: 'continuous' },
  { id: 'manualTilt', label: 'Manual Tilt', category: 'Faders', kind: 'continuous' },
  { id: 'strobeRate', label: 'Strobe Rate', category: 'Faders', kind: 'continuous' },
  { id: 'strobeBrightness', label: 'Strobe Level', category: 'Faders', kind: 'continuous' },
  { id: 'redWaveIntensity', label: '19 Red Wave', category: 'Faders', kind: 'continuous' },
  { id: 'fogDensity', label: 'Fog Density', category: 'Faders', kind: 'continuous' },
  { id: 'hazeDensity', label: 'Haze Generator', category: 'Faders', kind: 'continuous' },
  { id: 'smokeDensity', label: 'Heavy Smoke', category: 'Faders', kind: 'continuous' },
  { id: 'hazeBeamBoost', label: 'Beam Scatter', category: 'Faders', kind: 'continuous' },
  { id: 'bpm', label: 'Tempo (BPM)', category: 'Faders', kind: 'continuous' },

  // Momentary Live FX Pads
  { id: 'blinder', label: 'Blinder Flash (Hold)', category: 'FX Triggers', kind: 'momentary' },
  { id: 'strobeBurst', label: 'Strobe Burst (Hold)', category: 'FX Triggers', kind: 'momentary' },
  { id: 'dropBurst', label: 'Drop Blinder Burst (Hold)', category: 'FX Triggers', kind: 'momentary' },
  { id: 'co2Jets', label: 'CO2 Cryo Jets (Hold)', category: 'FX Triggers', kind: 'momentary' },
  { id: 'sparks', label: 'Cold Sparks (Hold)', category: 'FX Triggers', kind: 'momentary' },
  { id: 'confetti', label: 'Confetti Cannon (Hold)', category: 'FX Triggers', kind: 'momentary' },

  // Transport, Global Toggles & Show Cues
  { id: 'blackout', label: 'Blackout Toggle', category: 'Transport & Cues', kind: 'toggle' },
  { id: 'autoShow', label: 'Auto Mode Toggle', category: 'Transport & Cues', kind: 'toggle' },
  { id: 'sequencerPlay', label: 'Sequencer Play/Stop', category: 'Transport & Cues', kind: 'toggle' },
  { id: 'sequencerStep', label: 'Sequencer Next Step', category: 'Transport & Cues', kind: 'trigger' },
  { id: 'cue1', label: 'Show Cue 1', category: 'Transport & Cues', kind: 'trigger' },
  { id: 'cue2', label: 'Show Cue 2', category: 'Transport & Cues', kind: 'trigger' },
  { id: 'cue3', label: 'Show Cue 3', category: 'Transport & Cues', kind: 'trigger' },
  { id: 'cue4', label: 'Show Cue 4', category: 'Transport & Cues', kind: 'trigger' },
  { id: 'cue5', label: 'Show Cue 5', category: 'Transport & Cues', kind: 'trigger' },
  { id: 'cue6', label: 'Show Cue 6', category: 'Transport & Cues', kind: 'trigger' },
];

export const DEFAULT_MIDI_MAPPINGS: MidiMapping[] = [
  { targetId: 'masterDimmer', type: 'cc', channel: -1, number: 7 },
  { targetId: 'moverDimmer', type: 'cc', channel: -1, number: 1 },
  { targetId: 'movementSpeed', type: 'cc', channel: -1, number: 2 },
  { targetId: 'movementIntensity', type: 'cc', channel: -1, number: 3 },
  { targetId: 'beamZoom', type: 'cc', channel: -1, number: 4 },
  { targetId: 'strobeRate', type: 'cc', channel: -1, number: 5 },
  { targetId: 'strobeBrightness', type: 'cc', channel: -1, number: 6 },
  { targetId: 'redWaveIntensity', type: 'cc', channel: -1, number: 8 },
  { targetId: 'fogDensity', type: 'cc', channel: -1, number: 9 },
  { targetId: 'hazeDensity', type: 'cc', channel: -1, number: 10 },
  { targetId: 'smokeDensity', type: 'cc', channel: -1, number: 13 },
  { targetId: 'hazeBeamBoost', type: 'cc', channel: -1, number: 11 },
  { targetId: 'bpm', type: 'cc', channel: -1, number: 12 },
  { targetId: 'cue1', type: 'note', channel: -1, number: 36 },
  { targetId: 'cue2', type: 'note', channel: -1, number: 37 },
  { targetId: 'cue3', type: 'note', channel: -1, number: 38 },
  { targetId: 'cue4', type: 'note', channel: -1, number: 39 },
  { targetId: 'cue5', type: 'note', channel: -1, number: 40 },
  { targetId: 'cue6', type: 'note', channel: -1, number: 41 },
  { targetId: 'blinder', type: 'note', channel: -1, number: 42 },
  { targetId: 'strobeBurst', type: 'note', channel: -1, number: 43 },
  { targetId: 'dropBurst', type: 'note', channel: -1, number: 51 },
  { targetId: 'co2Jets', type: 'note', channel: -1, number: 44 },
  { targetId: 'sparks', type: 'note', channel: -1, number: 45 },
  { targetId: 'confetti', type: 'note', channel: -1, number: 46 },
  { targetId: 'blackout', type: 'note', channel: -1, number: 47 },
  { targetId: 'autoShow', type: 'note', channel: -1, number: 48 },
  { targetId: 'sequencerPlay', type: 'note', channel: -1, number: 49 },
  { targetId: 'sequencerStep', type: 'note', channel: -1, number: 50 },
];

export function isWebMidiSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof (navigator as Navigator & { requestMIDIAccess?: unknown }).requestMIDIAccess === 'function'
  );
}

export function parseMidiMessage(data: ArrayLike<number> | null | undefined): ParsedMidiMessage | null {
  if (!data || data.length < 3) return null;
  const status = data[0];
  if (status >= 0xf0) return null; // Ignore system/clock/sysex messages

  const command = status & 0xf0;
  const channel = status & 0x0f;
  const number = data[1] & 0x7f;
  const value = data[2] & 0x7f;

  if (command === 0xb0) {
    return { type: 'cc', channel, number, value, isRelease: false };
  }
  if (command === 0x90) {
    return { type: 'note', channel, number, value, isRelease: value === 0 };
  }
  if (command === 0x80) {
    return { type: 'note', channel, number, value: 0, isRelease: true };
  }
  return null;
}

export function mapMidiValueToRange(value: number, min: number, max: number): number {
  const clamped = Math.max(0, Math.min(127, value));
  return min + (clamped / 127) * (max - min);
}

export function computeContinuousMidiPatch(
  targetId: MidiTargetId,
  rawValue: number
): Partial<LightingState> | null {
  switch (targetId) {
    case 'masterDimmer':
      return { masterDimmer: mapMidiValueToRange(rawValue, 0, 1) };
    case 'moverDimmer':
      return { moverDimmer: mapMidiValueToRange(rawValue, 0, 1) };
    case 'movementSpeed':
      return { movementSpeed: Number(mapMidiValueToRange(rawValue, 0.1, 2.0).toFixed(2)) };
    case 'movementIntensity':
      return { movementIntensity: Number(mapMidiValueToRange(rawValue, 0.15, 1.5).toFixed(2)) };
    case 'beamZoom':
      return { beamZoom: mapMidiValueToRange(rawValue, 0, 1) };
    case 'manualPan':
      return { manualPan: Number(mapMidiValueToRange(rawValue, -1, 1).toFixed(3)) };
    case 'manualTilt':
      return { manualTilt: Number(mapMidiValueToRange(rawValue, -1, 1).toFixed(3)) };
    case 'strobeRate':
      return { strobeRate: mapMidiValueToRange(rawValue, 0, 1) };
    case 'strobeBrightness':
      return { strobeBrightness: mapMidiValueToRange(rawValue, 0, 1) };
    case 'redWaveIntensity':
      return { redWaveIntensity: mapMidiValueToRange(rawValue, 0, 1) };
    case 'fogDensity':
      return { fogDensity: mapMidiValueToRange(rawValue, 0, 1) };
    case 'hazeDensity':
      return { hazeDensity: mapMidiValueToRange(rawValue, 0, 1) };
    case 'smokeDensity':
      return { smokeDensity: mapMidiValueToRange(rawValue, 0, 1) };
    case 'hazeBeamBoost':
      return { hazeBeamBoost: Number(mapMidiValueToRange(rawValue, 0.5, 2.0).toFixed(2)) };
    case 'bpm':
      return { bpm: Math.round(mapMidiValueToRange(rawValue, 90, 180)) };
    default:
      return null;
  }
}

export function matchMidiMappings(
  mappings: MidiMapping[],
  msg: ParsedMidiMessage
): MidiMapping[] {
  return mappings.filter(
    (m) =>
      m.type === msg.type &&
      m.number === msg.number &&
      (m.channel === -1 || m.channel === msg.channel)
  );
}

export function upsertMidiMapping(
  mappings: MidiMapping[],
  next: MidiMapping
): MidiMapping[] {
  const filtered = mappings.filter((m) => m.targetId !== next.targetId);
  return [...filtered, next];
}

export function removeMidiMapping(
  mappings: MidiMapping[],
  targetId: MidiTargetId
): MidiMapping[] {
  return mappings.filter((m) => m.targetId !== targetId);
}

export function formatMidiBinding(mapping?: MidiMapping | null): string {
  if (!mapping) return 'Unmapped';
  const typeLabel = mapping.type === 'cc' ? 'CC' : 'Note';
  const chLabel = mapping.channel === -1 ? 'Any' : `Ch ${mapping.channel + 1}`;
  return `${typeLabel} ${mapping.number} · ${chLabel}`;
}

export function loadSavedMidiMappings(): MidiMapping[] {
  try {
    const raw = window.localStorage.getItem(MIDI_MAPPINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_MIDI_MAPPINGS.map((m) => ({ ...m }));
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.every(
        (m) =>
          m &&
          typeof m.targetId === 'string' &&
          (m.type === 'cc' || m.type === 'note') &&
          typeof m.channel === 'number' &&
          typeof m.number === 'number'
      )
    ) {
      return parsed as MidiMapping[];
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_MIDI_MAPPINGS.map((m) => ({ ...m }));
}

export function persistMidiMappings(mappings: MidiMapping[]): void {
  try {
    window.localStorage.setItem(MIDI_MAPPINGS_STORAGE_KEY, JSON.stringify(mappings));
  } catch {
    // ignore storage errors
  }
}
