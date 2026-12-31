import { CameraPresetId, ChaseBank, LightingState, MidiMapping, ShowCue } from './types';

export interface ShowExportPayload {
  format: 'moy-anna-prady-dmx-show';
  version: 1;
  exportedAt: string;
  cameraPresetId: CameraPresetId;
  lightingState: LightingState;
  cues: ShowCue[];
  chaseBanks?: ChaseBank[];
  midiMappings?: MidiMapping[];
}

export function buildShowExportPayload(
  lightingState: LightingState,
  cues: ShowCue[],
  cameraPresetId: CameraPresetId,
  now: Date = new Date(),
  chaseBanks?: ChaseBank[],
  midiMappings?: MidiMapping[]
): ShowExportPayload {
  const payload: ShowExportPayload = {
    format: 'moy-anna-prady-dmx-show',
    version: 1,
    exportedAt: now.toISOString(),
    cameraPresetId,
    lightingState: { ...lightingState },
    cues: cues.map((cue) => ({
      ...cue,
      patch: { ...cue.patch },
    })),
  };
  if (chaseBanks) {
    payload.chaseBanks = chaseBanks.map((bank) => ({
      ...bank,
      steps: bank.steps.map((step) => ({ ...step })),
    }));
  }
  if (midiMappings) {
    payload.midiMappings = midiMappings.map((m) => ({ ...m }));
  }
  return payload;
}

export function serializeShowExport(payload: ShowExportPayload): string {
  return JSON.stringify(payload, null, 2);
}

export function buildShowExportFilename(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const datePart = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;
  const timePart = `${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
  return `moy-anna-prady-show-${datePart}-${timePart}.json`;
}

export function downloadShowJson(
  lightingState: LightingState,
  cues: ShowCue[],
  cameraPresetId: CameraPresetId,
  chaseBanks?: ChaseBank[],
  midiMappings?: MidiMapping[]
): string {
  const now = new Date();
  const payload = buildShowExportPayload(
    lightingState,
    cues,
    cameraPresetId,
    now,
    chaseBanks,
    midiMappings
  );
  const json = serializeShowExport(payload);
  const filename = buildShowExportFilename(now);

  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Defer revocation so browsers finish reading the blob for download
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);

  return filename;
}
