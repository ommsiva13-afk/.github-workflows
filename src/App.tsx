import { useCallback, useEffect, useRef, useState } from 'react';
import { Minimize2, RefreshCw } from 'lucide-react';
import { ConsoleDock } from './components/ConsoleDock';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StageViewport } from './components/StageViewport';
import { AudioEngine } from './engine/audioEngine';
import { downloadShowJson } from './engine/exportShow';
import {
  DEFAULT_CHASE_BANKS,
  applyChaseStepToLighting,
  cloneChaseBanks,
  createDefaultSequencerState,
  getNextStepIndex,
  getStepIntervalMs,
  loadSavedChaseBanks,
  persistChaseBanks,
} from './engine/sequencer';
import {
  DEFAULT_CUES,
  DEFAULT_LIGHTING_STATE,
  loadSavedCues,
  persistSavedCues,
} from './engine/presets';
import {
  DEFAULT_MIDI_MAPPINGS,
  computeContinuousMidiPatch,
  isWebMidiSupported,
  loadSavedMidiMappings,
  matchMidiMappings,
  parseMidiMessage,
  persistMidiMappings,
  removeMidiMapping,
  upsertMidiMapping,
} from './engine/midi';
import {
  computeDirectorStep,
  createDefaultDirectorState,
  loadSavedDirectorConfig,
  persistDirectorConfig,
} from './engine/director';
import {
  autoPatchAll,
  createDefaultDmxPatches,
  loadSavedDmxPatches,
  persistDmxPatches,
} from './engine/dmxPatch';
import {
  ImageDivisionState,
  createDefaultImageDivisionState,
} from './engine/imageDivision';
import {
  AudioMetrics,
  CameraPresetId,
  ChaseBank,
  ChaseStep,
  ColorPalette,
  ConsoleTab,
  DirectorConfig,
  DirectorState,
  DmxChannelMap,
  DmxChannelMode,
  DmxFixturePatch,
  LightingState,
  MidiActivityEvent,
  MidiDeviceInfo,
  MidiMapping,
  MidiTargetId,
  MomentaryFx,
  SequencerState,
  ShowCue,
} from './engine/types';

export default function App() {
  const [lightingState, setLightingState] = useState<LightingState>(DEFAULT_LIGHTING_STATE);
  const [cues, setCues] = useState<ShowCue[]>(() => loadSavedCues());
  const [sequencer, setSequencer] = useState<SequencerState>(() =>
    createDefaultSequencerState(loadSavedChaseBanks())
  );
  const [director, setDirector] = useState<DirectorState>(() =>
    createDefaultDirectorState(loadSavedDirectorConfig())
  );
  const [midiSupported] = useState<boolean>(() => isWebMidiSupported());
  const [midiEnabled, setMidiEnabled] = useState(false);
  const [midiError, setMidiError] = useState<string | null>(null);
  const [midiDevices, setMidiDevices] = useState<MidiDeviceInfo[]>([]);
  const [selectedMidiDeviceId, setSelectedMidiDeviceId] = useState<string>('all');
  const [midiMappings, setMidiMappings] = useState<MidiMapping[]>(() => loadSavedMidiMappings());
  const [midiLearnTargetId, setMidiLearnTargetId] = useState<MidiTargetId | null>(null);
  const [lastMidiActivity, setLastMidiActivity] = useState<MidiActivityEvent | null>(null);
  const [dmxPatches, setDmxPatches] = useState<DmxFixturePatch[]>(() => loadSavedDmxPatches());
  const [imageDivision, setImageDivision] = useState<ImageDivisionState>(() =>
    createDefaultImageDivisionState()
  );
  const [activeTab, setActiveTab] = useState<ConsoleTab>('unified');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [autoRotateFullscreen, setAutoRotateFullscreen] = useState(false);
  const prevDockCollapsedRef = useRef(false);
  const [cameraPresetId, setCameraPresetId] = useState<CameraPresetId>('frontTruck');
  const [cameraRequestNonce, setCameraRequestNonce] = useState(0);
  const [masterVolume, setMasterVolume] = useState(0.65);
  const [momentary, setMomentary] = useState<MomentaryFx>({
    blinder: false,
    strobeBurst: false,
    dropBurst: false,
    co2Jets: false,
    sparks: false,
    confetti: false,
  });
  const [audioMetrics, setAudioMetrics] = useState<AudioMetrics>({
    bass: 0.4,
    mid: 0.3,
    high: 0.25,
    energy: 0.35,
    beatPhase: 0,
    beatPulse: 0,
    barPhase: 0,
    beatCount: 0,
    isPlayingSynth: false,
    isMicActive: false,
    isTrackPlaying: false,
    trackName: null,
    trackTime: 0,
    trackDuration: 0,
  });

  // Mutable refs keep the 60fps Three.js loop decoupled from React re-renders
  const lightingStateRef = useRef<LightingState>(lightingState);
  lightingStateRef.current = lightingState;

  const momentaryFxRef = useRef<MomentaryFx>(momentary);
  momentaryFxRef.current = momentary;

  const cuesRef = useRef<ShowCue[]>(cues);
  cuesRef.current = cues;

  const sequencerRef = useRef<SequencerState>(sequencer);
  sequencerRef.current = sequencer;

  const directorRef = useRef<DirectorState>(director);
  directorRef.current = director;

  const audioMetricsRef = useRef<AudioMetrics>(audioMetrics);
  audioMetricsRef.current = audioMetrics;

  const dropFxTimersRef = useRef<number[]>([]);

  const midiMappingsRef = useRef<MidiMapping[]>(midiMappings);
  midiMappingsRef.current = midiMappings;

  const midiLearnTargetRef = useRef<MidiTargetId | null>(midiLearnTargetId);
  midiLearnTargetRef.current = midiLearnTargetId;

  const selectedMidiDeviceIdRef = useRef<string>(selectedMidiDeviceId);
  selectedMidiDeviceIdRef.current = selectedMidiDeviceId;

  const dmxPatchesRef = useRef<DmxFixturePatch[]>(dmxPatches);
  dmxPatchesRef.current = dmxPatches;

  const imageDivisionRef = useRef<ImageDivisionState>(imageDivision);
  imageDivisionRef.current = imageDivision;

  const audioEngineRef = useRef<AudioEngine>(new AudioEngine());

  const clearDirectorDropTimers = useCallback(() => {
    for (const id of dropFxTimersRef.current) {
      window.clearTimeout(id);
    }
    dropFxTimersRef.current = [];
  }, []);

  useEffect(() => {
    const engine = audioEngineRef.current;
    return () => {
      clearDirectorDropTimers();
      engine.dispose();
    };
  }, [clearDirectorDropTimers]);

  useEffect(() => {
    audioEngineRef.current.setBpm(lightingState.bpm);
  }, [lightingState.bpm]);

  useEffect(() => {
    audioEngineRef.current.setStyle(lightingState.audioStyle);
  }, [lightingState.audioStyle]);

  const updateState = useCallback((patch: Partial<LightingState>) => {
    setLightingState((prev) => ({ ...prev, ...patch }));
  }, []);

  const triggerCue = useCallback((cue: ShowCue) => {
    setLightingState((prev) => ({
      ...prev,
      ...cue.patch,
      activeCueId: cue.id,
      blackout: false,
    }));
  }, []);

  const saveCue = useCallback((cueId: string) => {
    const cur = lightingStateRef.current;
    setCues((prev) => {
      const next = prev.map((c) => {
        if (c.id !== cueId) return c;
        return {
          ...c,
          accent: cur.primaryColor,
          patch: {
            paletteId: cur.paletteId,
            primaryColor: cur.primaryColor,
            secondaryColor: cur.secondaryColor,
            accentColor: cur.accentColor,
            colorFxMode: cur.colorFxMode,
            movementPattern: cur.movementPattern,
            movementSpeed: cur.movementSpeed,
            movementIntensity: cur.movementIntensity,
            phaseSpread: cur.phaseSpread,
            beamZoom: cur.beamZoom,
            moverDimmer: cur.moverDimmer,
            strobeRate: cur.strobeRate,
            strobeChaseMode: cur.strobeChaseMode,
            strobeBrightness: cur.strobeBrightness,
            strobeColor: cur.strobeColor,
            strobeColorMode: cur.strobeColorMode,
            strobeWaveEnabled: cur.strobeWaveEnabled,
            strobeWaveShape: cur.strobeWaveShape,
            strobeWaveDirection: cur.strobeWaveDirection,
            strobeWaveSpeed: cur.strobeWaveSpeed,
            strobeWaveWidth: cur.strobeWaveWidth,
            strobeWavePhase: cur.strobeWavePhase,
            strobeBankMask: cur.strobeBankMask,
            strobeLetterSeq: cur.strobeLetterSeq,
            redWaveIntensity: cur.redWaveIntensity,
            redWaveSpeed: cur.redWaveSpeed,
            redWavePattern: cur.redWavePattern,
            redWaveColor: cur.redWaveColor,
            redWaveColorMode: cur.redWaveColorMode,
            touchDeckFx: cur.touchDeckFx,
            hazeDensity: cur.hazeDensity,
            fogDensity: cur.fogDensity,
            smokeDensity: cur.smokeDensity,
            hazeDriftSpeed: cur.hazeDriftSpeed,
            hazeBeamBoost: cur.hazeBeamBoost,
          },
        };
      });
      persistSavedCues(next);
      return next;
    });
  }, []);

  const applyPalette = useCallback((palette: ColorPalette) => {
    setLightingState((prev) => ({
      ...prev,
      paletteId: palette.id,
      primaryColor: palette.primary,
      secondaryColor: palette.secondary,
      accentColor: palette.accent,
      colorFxMode: palette.fxMode,
    }));
  }, []);

  const setMomentaryKey = useCallback((key: keyof MomentaryFx, active: boolean) => {
    setMomentary((prev) => {
      if (prev[key] === active) return prev;
      return { ...prev, [key]: active };
    });
  }, []);

  const handleToggleSynth = useCallback(() => {
    const playing = audioEngineRef.current.toggleSynth();
    setAudioMetrics((prev) => ({
      ...prev,
      isPlayingSynth: playing,
      isTrackPlaying: playing ? false : prev.isTrackPlaying,
    }));
  }, []);

  const handleLoadTrack = useCallback((file: File) => {
    const name = audioEngineRef.current.loadTrackFile(file);
    if (name) {
      setAudioMetrics((prev) => ({
        ...prev,
        trackName: name,
        isTrackPlaying: true,
        isPlayingSynth: false,
      }));
    }
  }, []);

  const handleToggleTrack = useCallback(() => {
    const playing = audioEngineRef.current.toggleTrack();
    setAudioMetrics((prev) => ({
      ...prev,
      isTrackPlaying: playing,
      isPlayingSynth: playing ? false : prev.isPlayingSynth,
    }));
  }, []);

  const handleSeekTrack = useCallback((timeSec: number) => {
    audioEngineRef.current.seekTrack(timeSec);
    setAudioMetrics((prev) => ({ ...prev, trackTime: timeSec }));
  }, []);

  const handleVolumeChange = useCallback((vol: number) => {
    setMasterVolume(vol);
    audioEngineRef.current.setMasterVolume(vol);
  }, []);

  const handleToggleMic = useCallback(async () => {
    const active = await audioEngineRef.current.toggleMic();
    setAudioMetrics((prev) => ({ ...prev, isMicActive: active }));
  }, []);

  const handleTapTempo = useCallback(() => {
    const bpm = audioEngineRef.current.tapTempo();
    if (bpm !== null) {
      setLightingState((prev) => ({ ...prev, bpm }));
    }
  }, []);

  const executeDirectorTransition = useCallback(
    (energy: number, bass: number) => {
      const curDirector = directorRef.current;
      const cueList = cuesRef.current;
      const banks = sequencerRef.current.banks;
      const decision = computeDirectorStep(curDirector, cueList, banks, { energy, bass });
      directorRef.current = decision.nextState;
      setDirector(decision.nextState);

      const lightingPatch: Partial<LightingState> = { blackout: false };
      if (decision.strobeWavePatch) {
        Object.assign(lightingPatch, decision.strobeWavePatch);
      }
      if (decision.atmospherePatch) {
        Object.assign(lightingPatch, decision.atmospherePatch);
      }

      if (decision.targetCueId) {
        const cue = cueList.find((c) => c.id === decision.targetCueId);
        if (cue) {
          Object.assign(lightingPatch, cue.patch, { activeCueId: cue.id });
        }
        // Let the selected cue hold cleanly instead of being overwritten by a running chase
        if (sequencerRef.current.playing) {
          setSequencer((prev) => ({ ...prev, playing: false }));
        }
      } else if (decision.targetChaseBankId) {
        const bank = banks.find((b) => b.id === decision.targetChaseBankId);
        if (bank) {
          const firstIdx = bank.steps.findIndex((s) => s.enabled);
          const startIdx = firstIdx === -1 ? 0 : firstIdx;
          setSequencer((prev) => ({
            ...prev,
            playing: true,
            activeBankId: bank.id,
            currentStepIndex: startIdx,
            pingPongDir: 1,
          }));
          const startStep = bank.steps[startIdx];
          if (startStep && startStep.enabled) {
            Object.assign(lightingPatch, applyChaseStepToLighting(startStep), {
              activeCueId: null,
            });
          }
        }
      }

      setLightingState((prev) => ({ ...prev, ...lightingPatch }));

      if (decision.cameraPresetId) {
        setCameraPresetId(decision.cameraPresetId);
        setCameraRequestNonce((n) => n + 1);
      }

      if (decision.dropFx) {
        const fxKey = decision.dropFx.key;
        setMomentaryKey(fxKey, true);
        const timerId = window.setTimeout(() => {
          setMomentaryKey(fxKey, false);
          dropFxTimersRef.current = dropFxTimersRef.current.filter((id) => id !== timerId);
        }, decision.dropFx.durationMs);
        dropFxTimersRef.current.push(timerId);
      }
    },
    [setMomentaryKey]
  );

  const handleAutoBeatTick = useCallback(
    (_beatCount: number, energy: number, bass: number) => {
      const cur = directorRef.current;
      const nextBeat = cur.beatInPhrase + 1;
      if (nextBeat >= cur.config.phraseBeats) {
        executeDirectorTransition(energy, bass);
        return;
      }
      const nextState = { ...cur, beatInPhrase: nextBeat };
      directorRef.current = nextState;
      setDirector(nextState);
    },
    [executeDirectorTransition]
  );

  const handleToggleDirector = useCallback(() => {
    setLightingState((prev) => ({ ...prev, autoShow: !prev.autoShow }));
  }, []);

  const handleNextDirectorTransition = useCallback(() => {
    const { energy, bass } = audioMetricsRef.current;
    executeDirectorTransition(energy, bass);
  }, [executeDirectorTransition]);

  const handleUpdateDirectorConfig = useCallback((patch: Partial<DirectorConfig>) => {
    if (patch.triggerDrops === false) {
      clearDirectorDropTimers();
      setMomentary({
        blinder: false,
        strobeBurst: false,
        dropBurst: false,
        co2Jets: false,
        sparks: false,
        confetti: false,
      });
    }
    setDirector((prev) => {
      const nextConfig = { ...prev.config, ...patch };
      persistDirectorConfig(nextConfig);
      const nextState: DirectorState = {
        ...prev,
        config: nextConfig,
        beatInPhrase: Math.min(prev.beatInPhrase, nextConfig.phraseBeats - 1),
      };
      directorRef.current = nextState;
      return nextState;
    });
  }, [clearDirectorDropTimers]);

  // Reset phrase beat counter and release any auto-triggered drop FX whenever Director stops
  useEffect(() => {
    if (lightingState.autoShow) return;
    clearDirectorDropTimers();
    setMomentary((prev) =>
      prev.blinder || prev.strobeBurst || prev.dropBurst || prev.co2Jets || prev.sparks || prev.confetti
        ? { blinder: false, strobeBurst: false, dropBurst: false, co2Jets: false, sparks: false, confetti: false }
        : prev
    );
    setDirector((prev) => {
      if (prev.beatInPhrase === 0 && prev.lastDropFx === null) return prev;
      const next = { ...prev, beatInPhrase: 0, lastDropFx: null };
      directorRef.current = next;
      return next;
    });
  }, [lightingState.autoShow, clearDirectorDropTimers]);

  const handleSelectCamera = useCallback((id: CameraPresetId) => {
    setCameraPresetId(id);
    setCameraRequestNonce((n) => n + 1);
  }, []);

  const handleResetDefaults = useCallback(() => {
    setLightingState(DEFAULT_LIGHTING_STATE);
    setCues(DEFAULT_CUES);
    persistSavedCues(DEFAULT_CUES);
    setCameraPresetId('frontTruck');
    setCameraRequestNonce((n) => n + 1);
  }, []);

  const handleExportShow = useCallback(() => {
    return downloadShowJson(
      lightingStateRef.current,
      cuesRef.current,
      cameraPresetId,
      sequencerRef.current.banks,
      midiMappingsRef.current
    );
  }, [cameraPresetId]);

  const applyStepAtIndex = useCallback((bank: ChaseBank, idx: number) => {
    const step = bank.steps[idx];
    if (!step) return;
    const patch = applyChaseStepToLighting(step);
    setLightingState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleAdvanceSequencerStep = useCallback(() => {
    const cur = sequencerRef.current;
    const bank = cur.banks.find((b) => b.id === cur.activeBankId) ?? cur.banks[0];
    const { nextIndex, nextPingPongDir } = getNextStepIndex(
      bank.steps,
      cur.currentStepIndex,
      bank.direction,
      cur.pingPongDir
    );
    if (nextIndex === -1) return;
    setSequencer((prev) => ({
      ...prev,
      currentStepIndex: nextIndex,
      pingPongDir: nextPingPongDir,
    }));
    applyStepAtIndex(bank, nextIndex);
  }, [applyStepAtIndex]);

  const handleToggleSequencerPlay = useCallback(() => {
    const cur = sequencerRef.current;
    const nextPlaying = !cur.playing;
    if (nextPlaying) {
      const bank = cur.banks.find((b) => b.id === cur.activeBankId) ?? cur.banks[0];
      const targetIdx = bank.steps[cur.currentStepIndex]?.enabled
        ? cur.currentStepIndex
        : bank.steps.findIndex((s) => s.enabled);
      if (targetIdx !== -1) {
        setSequencer((prev) => ({ ...prev, playing: true, currentStepIndex: targetIdx }));
        applyStepAtIndex(bank, targetIdx);
        return;
      }
    }
    setSequencer((prev) => ({ ...prev, playing: nextPlaying }));
  }, [applyStepAtIndex]);

  const handleSelectChaseBank = useCallback((bankId: string) => {
    setSequencer((prev) => {
      const bank = prev.banks.find((b) => b.id === bankId);
      if (!bank) return prev;
      return { ...prev, activeBankId: bankId, currentStepIndex: 0, pingPongDir: 1 };
    });
  }, []);

  const handleUpdateChaseBankMeta = useCallback(
    (patch: Partial<Pick<ChaseBank, 'name' | 'direction' | 'speedMult'>>) => {
      setSequencer((prev) => {
        const nextBanks = prev.banks.map((b) =>
          b.id === prev.activeBankId ? { ...b, ...patch } : b
        );
        persistChaseBanks(nextBanks);
        return { ...prev, banks: nextBanks };
      });
    },
    []
  );

  const handleUpdateChaseStep = useCallback((stepIndex: number, patch: Partial<ChaseStep>) => {
    setSequencer((prev) => {
      const nextBanks = prev.banks.map((b) => {
        if (b.id !== prev.activeBankId) return b;
        const nextSteps = b.steps.map((s, i) => (i === stepIndex ? { ...s, ...patch } : s));
        return { ...b, steps: nextSteps };
      });
      persistChaseBanks(nextBanks);
      return { ...prev, banks: nextBanks };
    });
  }, []);

  const handleApplyChaseStepNow = useCallback(
    (stepIndex: number) => {
      const cur = sequencerRef.current;
      const bank = cur.banks.find((b) => b.id === cur.activeBankId) ?? cur.banks[0];
      if (!bank.steps[stepIndex]) return;
      setSequencer((prev) => ({ ...prev, currentStepIndex: stepIndex }));
      applyStepAtIndex(bank, stepIndex);
    },
    [applyStepAtIndex]
  );

  const handleResetChaseBank = useCallback(() => {
    setSequencer((prev) => {
      const def = DEFAULT_CHASE_BANKS.find((b) => b.id === prev.activeBankId);
      if (!def) return prev;
      const clonedDef = cloneChaseBanks([def])[0];
      const nextBanks = prev.banks.map((b) => (b.id === prev.activeBankId ? clonedDef : b));
      persistChaseBanks(nextBanks);
      return { ...prev, banks: nextBanks, currentStepIndex: 0, pingPongDir: 1 };
    });
  }, []);

  const activeChaseBank =
    sequencer.banks.find((b) => b.id === sequencer.activeBankId) ?? sequencer.banks[0];

  useEffect(() => {
    if (!sequencer.playing) return;
    const ms = getStepIntervalMs(lightingState.bpm, activeChaseBank.speedMult);
    const id = window.setInterval(handleAdvanceSequencerStep, ms);
    return () => window.clearInterval(id);
  }, [sequencer.playing, lightingState.bpm, activeChaseBank.speedMult, handleAdvanceSequencerStep]);

  const handleToggleMidiEnabled = useCallback(() => {
    setMidiError(null);
    setMidiLearnTargetId(null);
    setMidiEnabled((prev) => !prev);
  }, []);

  const handleToggleMidiLearn = useCallback((targetId: MidiTargetId) => {
    setMidiLearnTargetId((prev) => (prev === targetId ? null : targetId));
  }, []);

  const handleClearMidiMapping = useCallback((targetId: MidiTargetId) => {
    setMidiMappings((prev) => {
      const next = removeMidiMapping(prev, targetId);
      persistMidiMappings(next);
      return next;
    });
  }, []);

  const handleResetMidiMappings = useCallback(() => {
    const next = DEFAULT_MIDI_MAPPINGS.map((m) => ({ ...m }));
    persistMidiMappings(next);
    setMidiMappings(next);
    setMidiLearnTargetId(null);
  }, []);

  const handleClearAllMidiMappings = useCallback(() => {
    persistMidiMappings([]);
    setMidiMappings([]);
    setMidiLearnTargetId(null);
  }, []);

  const handleUpdateDmxPatch = useCallback(
    (fixtureId: string, patch: Partial<DmxFixturePatch>) => {
      setDmxPatches((prev) => {
        const next = prev.map((p) => (p.id === fixtureId ? { ...p, ...patch } : p));
        dmxPatchesRef.current = next;
        persistDmxPatches(next);
        return next;
      });
    },
    []
  );

  const handleUpdateDmxChannelMap = useCallback(
    (fixtureId: string, key: keyof DmxChannelMap, offset: number) => {
      setDmxPatches((prev) => {
        const next = prev.map((p) =>
          p.id === fixtureId
            ? { ...p, channelMap: { ...p.channelMap, [key]: offset } }
            : p
        );
        dmxPatchesRef.current = next;
        persistDmxPatches(next);
        return next;
      });
    },
    []
  );

  const handleAutoPatchDmx = useCallback(
    (mode: DmxChannelMode, startUniverse: number, startAddress: number) => {
      setDmxPatches((prev) => {
        const next = autoPatchAll(prev, {
          channelMode: mode,
          startUniverse,
          startAddress,
        });
        dmxPatchesRef.current = next;
        persistDmxPatches(next);
        return next;
      });
    },
    []
  );

  const handleResetDmxPatches = useCallback(() => {
    const next = createDefaultDmxPatches();
    dmxPatchesRef.current = next;
    persistDmxPatches(next);
    setDmxPatches(next);
  }, []);

  const handleUpdateImageDivision = useCallback((patch: Partial<ImageDivisionState>) => {
    setImageDivision((prev) => {
      const next = { ...prev, ...patch };
      imageDivisionRef.current = next;
      return next;
    });
  }, []);

  const handleResetImageDivision = useCallback(() => {
    setImageDivision((prev) => {
      const next: ImageDivisionState = {
        ...prev,
        projectToRig: false,
      };
      imageDivisionRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => {
    if (!midiEnabled) {
      setMidiDevices([]);
      return;
    }
    if (!isWebMidiSupported()) {
      setMidiError('Web MIDI API is not supported in this browser.');
      setMidiEnabled(false);
      return;
    }

    let cancelled = false;
    let accessRef: MIDIAccess | null = null;

    const handleMidiMessage = (deviceId: string, deviceName: string, ev: MIDIMessageEvent) => {
      const filterId = selectedMidiDeviceIdRef.current;
      if (filterId !== 'all' && filterId !== deviceId) return;

      const parsed = parseMidiMessage(ev.data);
      if (!parsed) return;

      setLastMidiActivity({
        type: parsed.type,
        channel: parsed.channel,
        number: parsed.number,
        value: parsed.value,
        deviceName,
        timestamp: Date.now(),
      });

      const armedTarget = midiLearnTargetRef.current;
      if (armedTarget) {
        if (!parsed.isRelease && (parsed.type === 'cc' || parsed.value > 0)) {
          const newBinding: MidiMapping = {
            targetId: armedTarget,
            type: parsed.type,
            channel: parsed.channel,
            number: parsed.number,
          };
          setMidiMappings((prev) => {
            const next = upsertMidiMapping(prev, newBinding);
            persistMidiMappings(next);
            return next;
          });
          setMidiLearnTargetId(null);
        }
        return;
      }

      const matches = matchMidiMappings(midiMappingsRef.current, parsed);
      for (const match of matches) {
        const continuousPatch = computeContinuousMidiPatch(match.targetId, parsed.value);
        if (continuousPatch) {
          setLightingState((prev) => ({ ...prev, ...continuousPatch }));
          continue;
        }

        const isActive = !parsed.isRelease && (parsed.type === 'cc' ? parsed.value >= 64 : parsed.value > 0);
        switch (match.targetId) {
          case 'blinder':
          case 'strobeBurst':
          case 'dropBurst':
          case 'co2Jets':
          case 'sparks':
          case 'confetti':
            setMomentaryKey(match.targetId, isActive);
            break;
          case 'blackout':
            if (isActive) setLightingState((prev) => ({ ...prev, blackout: !prev.blackout }));
            break;
          case 'autoShow':
            if (isActive) setLightingState((prev) => ({ ...prev, autoShow: !prev.autoShow }));
            break;
          case 'sequencerPlay':
            if (isActive) handleToggleSequencerPlay();
            break;
          case 'sequencerStep':
            if (isActive) handleAdvanceSequencerStep();
            break;
          case 'cue1':
          case 'cue2':
          case 'cue3':
          case 'cue4':
          case 'cue5':
          case 'cue6':
            if (isActive) {
              const cueIdx = Number(match.targetId.slice(3)) - 1;
              const cue = cuesRef.current[cueIdx];
              if (cue) triggerCue(cue);
            }
            break;
          default:
            break;
        }
      }
    };

    const syncInputs = (access: MIDIAccess) => {
      const list: MidiDeviceInfo[] = [];
      access.inputs.forEach((input) => {
        list.push({
          id: input.id,
          name: input.name || 'MIDI Input',
          manufacturer: input.manufacturer || '',
          state: input.state,
        });
        input.onmidimessage = (ev) =>
          handleMidiMessage(input.id, input.name || 'MIDI Input', ev);
      });
      setMidiDevices(list);
    };

    navigator
      .requestMIDIAccess({ sysex: false })
      .then((access) => {
        if (cancelled) return;
        accessRef = access;
        setMidiError(null);
        syncInputs(access);
        access.onstatechange = () => {
          if (!cancelled) syncInputs(access);
        };
      })
      .catch((err) => {
        if (cancelled) return;
        setMidiError(err instanceof Error ? err.message : 'MIDI permission denied.');
        setMidiEnabled(false);
      });

    return () => {
      cancelled = true;
      if (accessRef) {
        accessRef.onstatechange = null;
        accessRef.inputs.forEach((input) => {
          input.onmidimessage = null;
        });
      }
    };
  }, [midiEnabled, setMomentaryKey, handleToggleSequencerPlay, handleAdvanceSequencerStep, triggerCue]);

  const exitAutoRotateFullscreen = useCallback(() => {
    setAutoRotateFullscreen(false);
    setDockCollapsed(prevDockCollapsedRef.current);
    setLightingState((prev) => ({ ...prev, cameraAutoRotate: false }));
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const enterAutoRotateFullscreen = useCallback(() => {
    prevDockCollapsedRef.current = dockCollapsed;
    setAutoRotateFullscreen(true);
    setDockCollapsed(true);
    setLightingState((prev) => ({ ...prev, cameraAutoRotate: true }));
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, [dockCollapsed]);

  const autoRotateFullscreenRef = useRef(autoRotateFullscreen);
  autoRotateFullscreenRef.current = autoRotateFullscreen;

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && autoRotateFullscreenRef.current) {
        setAutoRotateFullscreen(false);
        setDockCollapsed(prevDockCollapsedRef.current);
        setLightingState((prev) => ({ ...prev, cameraAutoRotate: false }));
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'Escape' && autoRotateFullscreenRef.current) {
        exitAutoRotateFullscreen();
      } else if (e.code === 'Space') {
        e.preventDefault();
        setMomentaryKey('blinder', true);
      } else if (e.key === 's' || e.key === 'S') {
        setMomentaryKey('strobeBurst', true);
      } else if (e.key === 'd' || e.key === 'D') {
        setMomentaryKey('dropBurst', true);
      } else if (e.key === 'c' || e.key === 'C') {
        setMomentaryKey('co2Jets', true);
      } else if (e.key === 'f' || e.key === 'F') {
        setMomentaryKey('sparks', true);
      } else if (e.key === 'x' || e.key === 'X') {
        setMomentaryKey('confetti', true);
      } else if ((e.key === 'h' || e.key === 'H') && !e.repeat) {
        setDockCollapsed((v) => !v);
      } else if ((e.key === 'b' || e.key === 'B') && !e.repeat) {
        setLightingState((prev) => ({ ...prev, blackout: !prev.blackout }));
      } else if ((e.key === 'a' || e.key === 'A') && !e.repeat) {
        setLightingState((prev) => ({ ...prev, autoShow: !prev.autoShow }));
      } else if ((e.key === 'r' || e.key === 'R') && !e.repeat) {
        setLightingState((prev) => ({ ...prev, cameraAutoRotate: !prev.cameraAutoRotate }));
      } else if ((e.key === 'm' || e.key === 'M') && !e.repeat) {
        handleToggleSynth();
      } else if ((e.key === 't' || e.key === 'T') && !e.repeat) {
        handleTapTempo();
      } else if (e.key >= '1' && e.key <= '6' && !e.repeat) {
        const cue = cuesRef.current[Number(e.key) - 1];
        if (cue) triggerCue(cue);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setMomentaryKey('blinder', false);
      } else if (e.key === 's' || e.key === 'S') {
        setMomentaryKey('strobeBurst', false);
      } else if (e.key === 'd' || e.key === 'D') {
        setMomentaryKey('dropBurst', false);
      } else if (e.key === 'c' || e.key === 'C') {
        setMomentaryKey('co2Jets', false);
      } else if (e.key === 'f' || e.key === 'F') {
        setMomentaryKey('sparks', false);
      } else if (e.key === 'x' || e.key === 'X') {
        setMomentaryKey('confetti', false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [exitAutoRotateFullscreen, handleTapTempo, handleToggleSynth, setMomentaryKey, triggerCue]);

  const activeCue = cues.find((c) => c.id === lightingState.activeCueId);
  const isDay = lightingState.environmentMode === 'day';
  const isDusk = lightingState.environmentMode === 'dusk';

  return (
    <main className={`relative w-screen h-screen overflow-hidden select-none ${isDay ? 'bg-[#bae6fd]' : isDusk ? 'bg-[#2c5282]' : 'bg-[#070b14]'}`}>
      <StageViewport
        lightingStateRef={lightingStateRef}
        momentaryFxRef={momentaryFxRef}
        audioEngineRef={audioEngineRef}
        dmxPatchesRef={dmxPatchesRef}
        imageDivisionRef={imageDivisionRef}
        cameraPresetId={cameraPresetId}
        cameraRequestNonce={cameraRequestNonce}
        onAudioMetrics={setAudioMetrics}
        onAutoBeatTick={handleAutoBeatTick}
      />

      {/* Minimal Top-Left Brand Lockup (zero pills, zero pulsing dots) */}
      <header className="fixed top-4 left-5 z-10 pointer-events-none flex flex-col gap-0.5">
        <h1
          className={`font-display text-2xl sm:text-3xl font-bold tracking-tight leading-none ${
            isDay
              ? 'text-slate-900'
              : isDusk
                ? 'text-white drop-shadow-[0_1px_10px_rgba(12,24,48,0.6)]'
                : 'text-white'
          }`}
        >
          SM AUDIO
        </h1>
        <div
          className={`flex flex-wrap items-center gap-2 text-xs font-mono-num ${
            isDay
              ? 'text-slate-700'
              : isDusk
                ? 'text-white/90 drop-shadow-[0_1px_6px_rgba(12,24,48,0.65)]'
                : 'text-slate-300/85'
          }`}
        >
          <span>OD 028 T 474</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans">60 Blue-Eye</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans">12 Matrix</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans">19 Red Wave</span>
          <span aria-hidden="true">·</span>
          <span>{lightingState.bpm} BPM</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans">{activeCue ? activeCue.name : 'Custom'}</span>
          {lightingState.blackout && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-sans text-red-500 font-medium">Blackout</span>
            </>
          )}
        </div>
      </header>

      {/* Top-Right APK / SRC Download + Install App & Quiet Keyboard Legend */}
      {!autoRotateFullscreen && (
        <div className="fixed top-4 right-5 z-20 flex flex-col items-end gap-1.5">
          <PWAInstallButton compact />
          <div
            className={`hidden lg:flex pointer-events-none items-center gap-2.5 text-[10px] ${
              isDay
                ? 'text-slate-700'
                : isDusk
                  ? 'text-white/85 drop-shadow-[0_1px_6px_rgba(12,24,48,0.6)]'
                  : 'text-slate-400/80'
            }`}
          >
            <span>Space Blinder</span>
            <span aria-hidden="true">·</span>
            <span>S Strobe</span>
            <span aria-hidden="true">·</span>
            <span>D Drop</span>
            <span aria-hidden="true">·</span>
            <span>C CO2</span>
            <span aria-hidden="true">·</span>
            <span>F Sparks</span>
            <span aria-hidden="true">·</span>
            <span>1–6 Cues</span>
          </div>
        </div>
      )}

      {autoRotateFullscreen && (
        <div className="fixed bottom-4 right-5 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateState({ cameraAutoRotate: !lightingState.cameraAutoRotate })}
            aria-pressed={lightingState.cameraAutoRotate}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap bg-[#0a0d14]/88 ${
              lightingState.cameraAutoRotate
                ? 'border-amber-400/70 text-amber-200'
                : 'border-white/15 text-slate-300 hover:text-white'
            }`}
            title="Pause or resume camera rotation (R)"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${lightingState.cameraAutoRotate ? 'animate-spin text-amber-300' : ''}`} />
            <span>{lightingState.cameraAutoRotate ? 'Auto-Rotate On' : 'Auto-Rotate Paused'}</span>
          </button>
          <button
            type="button"
            onClick={exitAutoRotateFullscreen}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/20 bg-[#0a0d14]/88 hover:border-amber-400/70 text-xs font-medium text-slate-100 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
            title="Exit full screen auto-rotate view (Esc)"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Exit Full Screen</span>
          </button>
        </div>
      )}

      <div className={autoRotateFullscreen ? 'hidden' : undefined}>
        <ConsoleDock
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((v) => !v)}
          onEnterAutoRotateFullscreen={enterAutoRotateFullscreen}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          state={lightingState}
          onUpdate={updateState}
          cues={cues}
          onTriggerCue={triggerCue}
          onSaveCue={saveCue}
          onApplyPalette={applyPalette}
          momentary={momentary}
          onSetMomentary={setMomentaryKey}
          audioMetrics={audioMetrics}
          masterVolume={masterVolume}
          onVolumeChange={handleVolumeChange}
          onLoadTrack={handleLoadTrack}
          onToggleTrack={handleToggleTrack}
          onSeekTrack={handleSeekTrack}
          onToggleSynth={handleToggleSynth}
          onToggleMic={handleToggleMic}
          onTapTempo={handleTapTempo}
          cameraPresetId={cameraPresetId}
          onSelectCamera={handleSelectCamera}
          onExportShow={handleExportShow}
          onResetDefaults={handleResetDefaults}
          sequencer={sequencer}
          onToggleSequencerPlay={handleToggleSequencerPlay}
          onManualSequencerStep={handleAdvanceSequencerStep}
          onSelectChaseBank={handleSelectChaseBank}
          onUpdateChaseBankMeta={handleUpdateChaseBankMeta}
          onUpdateChaseStep={handleUpdateChaseStep}
          onApplyChaseStepNow={handleApplyChaseStepNow}
          onResetChaseBank={handleResetChaseBank}
          director={director}
          onToggleDirector={handleToggleDirector}
          onNextDirectorTransition={handleNextDirectorTransition}
          onUpdateDirectorConfig={handleUpdateDirectorConfig}
          midiSupported={midiSupported}
          midiEnabled={midiEnabled}
          midiError={midiError}
          midiDevices={midiDevices}
          selectedMidiDeviceId={selectedMidiDeviceId}
          onSelectMidiDeviceId={setSelectedMidiDeviceId}
          onToggleMidiEnabled={handleToggleMidiEnabled}
          midiMappings={midiMappings}
          midiLearnTargetId={midiLearnTargetId}
          onToggleMidiLearn={handleToggleMidiLearn}
          onClearMidiMapping={handleClearMidiMapping}
          onResetMidiMappings={handleResetMidiMappings}
          onClearAllMidiMappings={handleClearAllMidiMappings}
          lastMidiActivity={lastMidiActivity}
          dmxPatches={dmxPatches}
          onUpdateDmxPatch={handleUpdateDmxPatch}
          onUpdateDmxChannelMap={handleUpdateDmxChannelMap}
          onAutoPatchDmx={handleAutoPatchDmx}
          onResetDmxPatches={handleResetDmxPatches}
          imageDivision={imageDivision}
          onUpdateImageDivision={handleUpdateImageDivision}
          onResetImageDivision={handleResetImageDivision}
        />
      </div>
    </main>
  );
}
