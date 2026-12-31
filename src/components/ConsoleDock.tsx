import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Flame,
  Flashlight,
  GripHorizontal,
  Maximize2,
  Mic,
  MicOff,
  Moon,
  Move,
  Pause,
  Play,
  Power,
  RefreshCw,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Upload,
  Wind,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ATMOSPHERE_PRESETS } from '../engine/atmosphere';
import { CAMERA_PRESETS, COLOR_PALETTES, MOVEMENT_PROGRAMS } from '../engine/presets';
import { STROBE_COLOR_MODES, STROBE_COLOR_SWATCHES } from '../engine/strobeColor';
import { STROBE_LETTERS, STROBE_LETTER_PROGRAMS } from '../engine/strobeLetter';
import {
  AudioMetrics,
  AudioStyle,
  BeamStyleMode,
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
  EnvironmentMode,
  FixtureGroupFilter,
  LightingState,
  MidiActivityEvent,
  MidiDeviceInfo,
  MidiMapping,
  MidiTargetId,
  MomentaryFx,
  MovementProgramMeta,
  SequencerState,
  ShowCue,
  StrobeChaseMode,
} from '../engine/types';
import { ImageDivisionState } from '../engine/imageDivision';
import { AndroidControllerFrame, AndroidFormFactor, AndroidScreenView } from './AndroidControllerFrame';
import { DirectorTab } from './DirectorTab';
import { DmxPatchTab } from './DmxPatchTab';
import { DmxTabletConsole } from './DmxTabletConsole';
import { ImageDivisionTab } from './ImageDivisionTab';
import { MidiTab } from './MidiTab';
import { MobileLandscapeDeck } from './MobileLandscapeDeck';
import { PanTiltPad } from './PanTiltPad';
import { SequencerTab } from './SequencerTab';
import { StrobeWaveController } from './StrobeWaveController';
import { UnifiedShowTab } from './UnifiedShowTab';
import { WaveBarController } from './WaveBarController';

interface ConsoleDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onEnterAutoRotateFullscreen: () => void;
  activeTab: ConsoleTab;
  onTabChange: (tab: ConsoleTab) => void;
  state: LightingState;
  onUpdate: (patch: Partial<LightingState>) => void;
  cues: ShowCue[];
  onTriggerCue: (cue: ShowCue) => void;
  onSaveCue: (cueId: string) => void;
  onApplyPalette: (palette: ColorPalette) => void;
  momentary: MomentaryFx;
  onSetMomentary: (key: keyof MomentaryFx, active: boolean) => void;
  audioMetrics: AudioMetrics;
  masterVolume: number;
  onVolumeChange: (vol: number) => void;
  onLoadTrack: (file: File) => void;
  onToggleTrack: () => void;
  onSeekTrack: (timeSec: number) => void;
  onToggleSynth: () => void;
  onToggleMic: () => void;
  onTapTempo: () => void;
  cameraPresetId: CameraPresetId;
  onSelectCamera: (id: CameraPresetId) => void;
  onExportShow: () => string;
  onResetDefaults: () => void;
  sequencer: SequencerState;
  onToggleSequencerPlay: () => void;
  onManualSequencerStep: () => void;
  onSelectChaseBank: (bankId: string) => void;
  onUpdateChaseBankMeta: (patch: Partial<Pick<ChaseBank, 'name' | 'direction' | 'speedMult'>>) => void;
  onUpdateChaseStep: (stepIndex: number, patch: Partial<ChaseStep>) => void;
  onApplyChaseStepNow: (stepIndex: number) => void;
  onResetChaseBank: () => void;
  director: DirectorState;
  onToggleDirector: () => void;
  onNextDirectorTransition: () => void;
  onUpdateDirectorConfig: (patch: Partial<DirectorConfig>) => void;
  midiSupported: boolean;
  midiEnabled: boolean;
  midiError: string | null;
  midiDevices: MidiDeviceInfo[];
  selectedMidiDeviceId: string;
  onSelectMidiDeviceId: (deviceId: string) => void;
  onToggleMidiEnabled: () => void;
  midiMappings: MidiMapping[];
  midiLearnTargetId: MidiTargetId | null;
  onToggleMidiLearn: (targetId: MidiTargetId) => void;
  onClearMidiMapping: (targetId: MidiTargetId) => void;
  onResetMidiMappings: () => void;
  onClearAllMidiMappings: () => void;
  lastMidiActivity: MidiActivityEvent | null;
  dmxPatches: DmxFixturePatch[];
  onUpdateDmxPatch: (fixtureId: string, patch: Partial<DmxFixturePatch>) => void;
  onUpdateDmxChannelMap: (fixtureId: string, key: keyof DmxChannelMap, offset: number) => void;
  onAutoPatchDmx: (mode: DmxChannelMode, startUniverse: number, startAddress: number) => void;
  onResetDmxPatches: () => void;
  imageDivision: ImageDivisionState;
  onUpdateImageDivision: (patch: Partial<ImageDivisionState>) => void;
  onResetImageDivision: () => void;
}

const GROUP_FILTERS: { id: FixtureGroupFilter; label: string }[] = [
  { id: 'all', label: 'All 60' },
  { id: 'center', label: 'Center' },
  { id: 'wings', label: 'Wings' },
  { id: 'top', label: 'Upper' },
  { id: 'inverted', label: 'Row 4 Inv' },
  { id: 'lower', label: 'Lower' },
];

const STROBE_MODES: { id: StrobeChaseMode; label: string }[] = [
  { id: 'wave', label: 'Wave Chase' },
  { id: 'center', label: 'Center Out' },
  { id: 'alt', label: 'Checkerboard' },
  { id: 'flash', label: 'Full Flash' },
  { id: 'random', label: 'Random Glitch' },
  { id: 'staccato', label: 'Staccato Burst' },
  { id: 'sweep', label: 'Cascade Sweep' },
  { id: 'bounce', label: 'Pendulum Bounce' },
];

const AUDIO_GENRES: { id: AudioStyle; label: string }[] = [
  { id: 'edm', label: 'EDM Club' },
  { id: 'hardstyle', label: 'Hardstyle' },
  { id: 'bollywood', label: 'Bollywood Bass' },
  { id: 'techno', label: 'Techno' },
];

const TABS: { id: ConsoleTab; label: string }[] = [
  { id: 'unified', label: 'All-in-One' },
  { id: 'live', label: 'Live Desk' },
  { id: 'movers', label: `${MOVEMENT_PROGRAMS.length} Programs` },
  { id: 'sharpy-dmx', label: 'Sharpy DMX' },
  { id: 'dmx-patch', label: 'DMX Patch' },
  { id: 'image-divide', label: 'Image Grid' },
  { id: 'color', label: 'Color & FX' },
  { id: 'strobes', label: 'Strobe & Wave' },
  { id: 'sequencer', label: 'Sequencer' },
  { id: 'director', label: 'Director' },
  { id: 'midi', label: 'MIDI' },
  { id: 'audio', label: 'Audio & BPM' },
  { id: 'rig', label: 'Truck & Cam' },
];

type ProgramFilter = 'All' | MovementProgramMeta['category'];

function SliderRow({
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
    <div className="flex flex-col gap-1.5 min-w-[104px]">
      <div className="flex items-center justify-between text-[11px] leading-none">
        <span className="text-slate-400 whitespace-nowrap">{label}</span>
        <span className="font-mono-num text-slate-200 whitespace-nowrap">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="dmx-slider"
      />
    </div>
  );
}

export const ConsoleDock: React.FC<ConsoleDockProps> = ({
  collapsed,
  onToggleCollapse,
  activeTab,
  onTabChange,
  state,
  onUpdate,
  cues,
  onTriggerCue,
  onSaveCue,
  onApplyPalette,
  momentary,
  onSetMomentary,
  audioMetrics,
  masterVolume,
  onVolumeChange,
  onLoadTrack,
  onToggleTrack,
  onSeekTrack,
  onToggleSynth,
  onToggleMic,
  onTapTempo,
  cameraPresetId,
  onSelectCamera,
  onExportShow,
  onResetDefaults,
  sequencer,
  onToggleSequencerPlay,
  onManualSequencerStep,
  onSelectChaseBank,
  onUpdateChaseBankMeta,
  onUpdateChaseStep,
  onApplyChaseStepNow,
  onResetChaseBank,
  director,
  onToggleDirector,
  onNextDirectorTransition,
  onUpdateDirectorConfig,
  midiSupported,
  midiEnabled,
  midiError,
  midiDevices,
  selectedMidiDeviceId,
  onSelectMidiDeviceId,
  onToggleMidiEnabled,
  midiMappings,
  midiLearnTargetId,
  onToggleMidiLearn,
  onClearMidiMapping,
  onResetMidiMappings,
  onClearAllMidiMappings,
  lastMidiActivity,
  dmxPatches,
  onUpdateDmxPatch,
  onUpdateDmxChannelMap,
  onAutoPatchDmx,
  onResetDmxPatches,
  imageDivision,
  onUpdateImageDivision,
  onResetImageDivision,
  onEnterAutoRotateFullscreen,
}) => {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const tabScrollRef = React.useRef<HTMLDivElement | null>(null);
  const [programFilter, setProgramFilter] = useState<ProgramFilter>('All');
  const [consoleMode, setConsoleModeState] = useState<'mobile' | 'tablet' | 'android' | 'classic'>(() => {
    try {
      const saved = window.localStorage.getItem('moy_console_mode_v6');
      if (
        saved === 'mobile' ||
        saved === 'tablet' ||
        saved === 'android' ||
        saved === 'classic'
      ) {
        return saved;
      }
      return 'mobile';
    } catch {
      return 'mobile';
    }
  });
  const [androidForm, setAndroidForm] = useState<AndroidFormFactor>(() => {
    try {
      const saved = window.localStorage.getItem('moy_android_form_v1');
      return saved === 'tablet' ? 'tablet' : 'phone';
    } catch {
      return 'phone';
    }
  });

  useEffect(() => {
    const bodyEl = tabScrollRef.current;
    if (!bodyEl) return;

    let dragging = false;
    let axis: 'none' | 'x' | 'y' = 'none';
    let targetStrip: HTMLDivElement | null = null;
    let targetScrollY: HTMLDivElement | null = null;
    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let startScrollTop = 0;
    let lastX = 0;
    let lastY = 0;
    let lastTime = 0;
    let vx = 0;
    let vy = 0;
    let rafId = 0;

    const stopGlide = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const startGlide = (mode: 'x' | 'y', strip: HTMLDivElement | null, scrollerY: HTMLDivElement | null) => {
      stopGlide();
      let prevTime = performance.now();
      const step = (now: number) => {
        const dt = Math.min(32, Math.max(4, now - prevTime));
        prevTime = now;
        if (mode === 'x' && strip) {
          strip.scrollLeft -= vx * dt;
          vx *= Math.pow(0.92, dt / 16);
          if (Math.abs(vx) > 0.02) {
            rafId = requestAnimationFrame(step);
            return;
          }
        } else if (mode === 'y' && scrollerY) {
          scrollerY.scrollTop -= vy * dt;
          vy *= Math.pow(0.92, dt / 16);
          if (Math.abs(vy) > 0.02) {
            rafId = requestAnimationFrame(step);
            return;
          }
        }
        rafId = 0;
      };
      rafId = requestAnimationFrame(step);
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.shiftKey) return;
      const strip = (e.target as HTMLElement | null)?.closest('.touch-scroll-x') as HTMLDivElement | null;
      if (strip && strip.scrollWidth > strip.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        stopGlide();
        strip.scrollLeft += e.deltaY;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea, [data-hold-pad]')) return;
      stopGlide();
      dragging = true;
      axis = 'none';
      targetStrip = (target?.closest('.touch-scroll-x') as HTMLDivElement | null) ?? null;
      const nestedY = target?.closest('.touch-scroll') as HTMLDivElement | null;
      targetScrollY =
        nestedY && nestedY.scrollHeight > nestedY.clientHeight ? nestedY : bodyEl;
      startX = e.clientX;
      startY = e.clientY;
      startScrollLeft = targetStrip ? targetStrip.scrollLeft : 0;
      startScrollTop = targetScrollY.scrollTop;
      lastX = e.clientX;
      lastY = e.clientY;
      lastTime = performance.now();
      vx = 0;
      vy = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (axis === 'none') {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (targetStrip && Math.abs(dx) >= Math.abs(dy) && targetStrip.scrollWidth > targetStrip.clientWidth) {
          axis = 'x';
        } else {
          axis = 'y';
        }
      }
      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      if (axis === 'x' && targetStrip) {
        targetStrip.scrollLeft = startScrollLeft - dx;
        vx = (e.clientX - lastX) / dt;
      } else if (axis === 'y' && targetScrollY) {
        targetScrollY.scrollTop = startScrollTop - dy;
        vy = (e.clientY - lastY) / dt;
      }
      lastX = e.clientX;
      lastY = e.clientY;
      lastTime = now;
    };

    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      const activeAxis = axis;
      const strip = targetStrip;
      const scrollerY = targetScrollY;
      if (activeAxis === 'x' && strip && Math.abs(vx) > 0.08) {
        startGlide('x', strip, null);
      } else if (activeAxis === 'y' && scrollerY && Math.abs(vy) > 0.08) {
        startGlide('y', null, scrollerY);
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (axis !== 'none') {
        e.preventDefault();
        e.stopPropagation();
        axis = 'none';
      }
    };

    bodyEl.addEventListener('wheel', onWheel, { passive: false });
    bodyEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    bodyEl.addEventListener('click', onClickCapture, true);

    return () => {
      stopGlide();
      bodyEl.removeEventListener('wheel', onWheel);
      bodyEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      bodyEl.removeEventListener('click', onClickCapture, true);
    };
  }, [consoleMode]);
  const [androidView, setAndroidView] = useState<AndroidScreenView>('app');
  const [recentTabs, setRecentTabs] = useState<ConsoleTab[]>([activeTab]);
  const [navHistory, setNavHistory] = useState<ConsoleTab[]>([]);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const raw = window.localStorage.getItem('moy_console_pos_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        return { x: parsed.x, y: parsed.y };
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });
  const [dragging, setDragging] = useState(false);
  const [simulatorZoom, setSimulatorZoom] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem('moy_console_zoom_v1');
      if (!raw) return 1;
      const num = parseFloat(raw);
      if (Number.isFinite(num)) return Math.max(0.6, Math.min(1.35, num));
    } catch {
      // ignore storage errors
    }
    return 1;
  });
  const [exportSaved, setExportSaved] = useState(false);
  const exportTimerRef = React.useRef<number | null>(null);
  const dragOffsetRef = React.useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dockRef = React.useRef<HTMLDivElement | null>(null);

  const updateSimulatorZoom = (nextRaw: number) => {
    const next = Math.max(0.6, Math.min(1.35, Number(nextRaw.toFixed(2))));
    setSimulatorZoom(next);
    try {
      window.localStorage.setItem('moy_console_zoom_v1', String(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleZoomWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const step = e.deltaY < 0 ? 0.05 : -0.05;
    updateSimulatorZoom(simulatorZoom + step);
  };

  useEffect(() => {
    setRecentTabs((prev) => {
      if (prev[0] === activeTab) return prev;
      return [activeTab, ...prev.filter((t) => t !== activeTab)].slice(0, 6);
    });
  }, [activeTab]);

  const updatePos = (next: { x: number; y: number } | null) => {
    setPos(next);
    try {
      if (next) {
        window.localStorage.setItem('moy_console_pos_v1', JSON.stringify(next));
      } else {
        window.localStorage.removeItem('moy_console_pos_v1');
      }
    } catch {
      // ignore storage errors
    }
  };

  const setConsoleMode = (mode: 'mobile' | 'tablet' | 'android' | 'classic') => {
    setConsoleModeState(mode);
    updatePos(null);
    try {
      window.localStorage.setItem('moy_console_mode_v6', mode);
    } catch {
      // ignore storage errors
    }
  };

  const toggleAndroidForm = () => {
    setAndroidForm((prev) => {
      const next: AndroidFormFactor = prev === 'phone' ? 'tablet' : 'phone';
      updatePos(null);
      try {
        window.localStorage.setItem('moy_android_form_v1', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleAndroidSelectApp = (tab: ConsoleTab) => {
    if (tab !== activeTab) {
      setNavHistory((prev) => [...prev.slice(-8), activeTab]);
      onTabChange(tab);
    }
    setAndroidView('app');
  };

  const handleAndroidBack = () => {
    if (androidView === 'recents' || androidView === 'home') {
      setAndroidView('app');
      return;
    }
    if (navHistory.length > 0) {
      const prevTab = navHistory[navHistory.length - 1];
      setNavHistory((prev) => prev.slice(0, -1));
      onTabChange(prevTab);
    } else {
      setAndroidView('home');
    }
  };

  const handleAdjustMasterDimmer = (delta: number) => {
    const next = Math.max(0, Math.min(1, Number((state.masterDimmer + delta).toFixed(2))));
    onUpdate({ masterDimmer: next, blackout: false });
  };

  useEffect(() => {
    return () => {
      if (exportTimerRef.current !== null) {
        window.clearTimeout(exportTimerRef.current);
      }
    };
  }, []);

  const handleExportClick = () => {
    onExportShow();
    setExportSaved(true);
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
    }
    exportTimerRef.current = window.setTimeout(() => {
      setExportSaved(false);
      exportTimerRef.current = null;
    }, 1800);
  };

  const handleCycleCorner = () => {
    if (!dockRef.current) return;
    const rect = dockRef.current.getBoundingClientRect();
    const pad = 16;
    const maxX = Math.max(pad, window.innerWidth - rect.width - pad);
    const maxY = Math.max(pad, window.innerHeight - rect.height - pad);
    const corners = [
      { x: maxX, y: maxY }, // bottom-right
      { x: pad, y: maxY },  // bottom-left
      { x: pad, y: 74 },    // top-left (below title)
      { x: maxX, y: 52 },   // top-right (below legend)
    ];
    if (!pos) {
      updatePos(corners[1]);
      return;
    }
    let bestIdx = 0;
    let bestDist = Infinity;
    corners.forEach((c, i) => {
      const d = Math.hypot(c.x - pos.x, c.y - pos.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    });
    updatePos(corners[(bestIdx + 1) % corners.length]);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.tagName === 'BUTTON' ||
      target.closest('button') ||
      target.tagName === 'INPUT' ||
      target.tagName === 'SELECT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'LABEL'
    ) {
      return;
    }
    if (!dockRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = dockRef.current.getBoundingClientRect();
    dragOffsetRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    setPos({
      x: rect.left,
      y: rect.top,
    });
    setDragging(true);
  };

  useEffect(() => {
    if (!dragging) return;
    const handleMove = (e: PointerEvent) => {
      if (!dockRef.current) return;
      const rect = dockRef.current.getBoundingClientRect();
      const newX = e.clientX - dragOffsetRef.current.x;
      const newY = e.clientY - dragOffsetRef.current.y;
      const maxX = Math.max(8, window.innerWidth - rect.width - 8);
      const maxY = Math.max(8, window.innerHeight - rect.height - 8);
      setPos({
        x: Math.max(8, Math.min(maxX, newX)),
        y: Math.max(8, Math.min(maxY, newY)),
      });
    };
    const handleUp = () => {
      setDragging(false);
      setPos((latest) => {
        if (latest) {
          try {
            window.localStorage.setItem('moy_console_pos_v1', JSON.stringify(latest));
          } catch {
            // ignore storage errors
          }
        }
        return latest;
      });
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragging]);

  useEffect(() => {
    if (!pos) return;
    const clampToViewport = () => {
      if (!dockRef.current) return;
      const rect = dockRef.current.getBoundingClientRect();
      const maxX = Math.max(8, window.innerWidth - rect.width - 8);
      const maxY = Math.max(8, window.innerHeight - rect.height - 8);
      setPos((prev) => {
        if (!prev) return null;
        const nextX = Math.max(8, Math.min(maxX, prev.x));
        const nextY = Math.max(8, Math.min(maxY, prev.y));
        if (nextX === prev.x && nextY === prev.y) return prev;
        return { x: nextX, y: nextY };
      });
    };
    clampToViewport();
    window.addEventListener('resize', clampToViewport);
    return () => window.removeEventListener('resize', clampToViewport);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consoleMode, androidForm, collapsed, simulatorZoom]);

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const visiblePrograms =
    programFilter === 'All'
      ? MOVEMENT_PROGRAMS
      : MOVEMENT_PROGRAMS.filter((p) => p.category === programFilter);

  const cycleEnvMode = () => {
    const order: EnvironmentMode[] = ['night', 'dusk', 'day'];
    const next = order[(order.indexOf(state.environmentMode) + 1) % order.length];
    onUpdate({ environmentMode: next });
  };

  const activeTabLabel = TABS.find((t) => t.id === activeTab)?.label ?? 'Live Desk';

  const tabContent = (
    <>
          {activeTab === 'unified' && (
            <UnifiedShowTab
              state={state}
              onUpdate={onUpdate}
              onApplyPalette={onApplyPalette}
              momentary={momentary}
              onSetMomentary={onSetMomentary}
            />
          )}

          {activeTab === 'sharpy-dmx' && (
            <div className="w-full flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-amber-300">60x Sharpy Moving Head DMX Desk</span>
                  <span className="text-[10px] text-slate-400">5 Rows x 12 Cols • Universal DMX Address 001-240</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Fixture Group:</span>
                  {GROUP_FILTERS.map((grp) => (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => onUpdate({ fixtureGroup: grp.id })}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        state.fixtureGroup === grp.id
                          ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                          : 'bg-white/4 text-slate-400 hover:text-slate-200 border border-white/8'
                      }`}
                    >
                      {grp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-white/8">
                <span className="text-[11px] text-slate-400">Beam Style:</span>
                {(
                  [
                    { id: 'standard', label: 'Standard Cone' },
                    { id: 'laser', label: 'Ultra Laser' },
                    { id: 'wash', label: 'Wide Wash' },
                    { id: 'anamorphic', label: 'Anamorphic' },
                  ] as { id: BeamStyleMode; label: string }[]
                ).map((bs) => (
                  <button
                    key={bs.id}
                    type="button"
                    onClick={() => onUpdate({ beamStyle: bs.id })}
                    className={`px-2.5 py-0.5 rounded text-[10px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                      state.beamStyle === bs.id
                        ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                        : 'bg-white/4 text-slate-400 hover:text-slate-200 border border-white/8'
                    }`}
                  >
                    {bs.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 items-center">
                <SliderRow
                  label="Ch 1: Dimmer"
                  value={state.moverDimmer}
                  display={`${Math.round(state.moverDimmer * 100)}%`}
                  onChange={(v) => onUpdate({ moverDimmer: v })}
                />
                <SliderRow
                  label="Ch 2: Beam Zoom"
                  value={state.beamZoom}
                  display={`${Math.round(state.beamZoom * 100)}%`}
                  onChange={(v) => onUpdate({ beamZoom: v })}
                />
                <SliderRow
                  label="Ch 3: Manual Pan"
                  value={state.manualPan}
                  min={-1}
                  max={1}
                  step={0.02}
                  display={`${Math.round(state.manualPan * 90)}°`}
                  onChange={(v) => onUpdate({ manualPan: v })}
                />
                <SliderRow
                  label="Ch 4: Manual Tilt"
                  value={state.manualTilt}
                  min={-1}
                  max={1}
                  step={0.02}
                  display={`${Math.round(state.manualTilt * 90)}°`}
                  onChange={(v) => onUpdate({ manualTilt: v })}
                />
                <SliderRow
                  label="Ch 5: Move Speed"
                  value={state.movementSpeed}
                  min={0.1}
                  max={2}
                  step={0.05}
                  display={`${state.movementSpeed.toFixed(2)}x`}
                  onChange={(v) => onUpdate({ movementSpeed: v })}
                />
                <SliderRow
                  label="Ch 6: Intensity"
                  value={state.movementIntensity}
                  min={0.15}
                  max={1.5}
                  step={0.05}
                  display={`${Math.round(state.movementIntensity * 100)}%`}
                  onChange={(v) => onUpdate({ movementIntensity: v })}
                />
                <SliderRow
                  label="Ch 7: Phase Spread"
                  value={state.phaseSpread}
                  display={`${Math.round(state.phaseSpread * 100)}%`}
                  onChange={(v) => onUpdate({ phaseSpread: v })}
                />
                <SliderRow
                  label="Ch 8: Strobe Rate"
                  value={state.strobeRate}
                  display={state.strobeRate > 0.02 ? `${Math.round(3 + state.strobeRate * 17)} Hz` : 'Open'}
                  onChange={(v) => onUpdate({ strobeRate: v })}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Quick DMX Presets:</span>
                  <button
                    type="button"
                    onClick={() => onUpdate({ moverDimmer: 1, beamZoom: 0, movementSpeed: 1, strobeRate: 0 })}
                    className="px-2.5 py-1 rounded bg-white/6 hover:bg-white/12 text-slate-200 border border-white/12 cursor-pointer transition-colors"
                  >
                    Max Sharp Beams
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate({ moverDimmer: 1, beamZoom: 1, movementSpeed: 0.5, strobeRate: 0 })}
                    className="px-2.5 py-1 rounded bg-white/6 hover:bg-white/12 text-slate-200 border border-white/12 cursor-pointer transition-colors"
                  >
                    Wide Wash
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate({ strobeRate: 0.8, moverDimmer: 1 })}
                    className="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/40 cursor-pointer transition-colors"
                  >
                    Strobe Blitz
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate({ moverDimmer: 0 })}
                    className="px-2.5 py-1 rounded bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-400/40 cursor-pointer transition-colors"
                  >
                    Blackout Sharpies
                  </button>
                </div>
                <span className="font-mono-num text-[11px] text-amber-300">
                  DMX Output: 60 Fixtures Active (Universe 1)
                </span>
              </div>
            </div>
          )}

          {activeTab === 'dmx-patch' && (
            <DmxPatchTab
              patches={dmxPatches}
              onUpdatePatch={onUpdateDmxPatch}
              onUpdateChannelMap={onUpdateDmxChannelMap}
              onAutoPatch={onAutoPatchDmx}
              onResetPatches={onResetDmxPatches}
            />
          )}

          {activeTab === 'image-divide' && (
            <ImageDivisionTab
              division={imageDivision}
              onUpdateDivision={onUpdateImageDivision}
              onResetDivision={onResetImageDivision}
              onApplyLighting={onUpdate}
            />
          )}

          {activeTab === 'live' && (
            <div className="w-full grid grid-cols-1 lg:grid-cols-[175px_1fr_290px] gap-4 items-center">
              <div className="flex flex-col gap-2">
                <SliderRow
                  label="Master Dimmer"
                  value={state.masterDimmer}
                  display={`${Math.round(state.masterDimmer * 100)}%`}
                  onChange={(v) => onUpdate({ masterDimmer: v })}
                />
                <SliderRow
                  label="FX Speed"
                  value={state.movementSpeed}
                  min={0.1}
                  max={2}
                  step={0.05}
                  display={`${state.movementSpeed.toFixed(2)}x`}
                  onChange={(v) => onUpdate({ movementSpeed: v })}
                />
                <SliderRow
                  label="Intensity"
                  value={state.movementIntensity}
                  min={0.15}
                  max={1.5}
                  step={0.05}
                  display={`${Math.round(state.movementIntensity * 100)}%`}
                  onChange={(v) => onUpdate({ movementIntensity: v })}
                />
                <div className="grid grid-cols-2 gap-2 pt-0.5 border-t border-white/8">
                  <SliderRow
                    label="Fog"
                    value={state.fogDensity}
                    display={`${Math.round(state.fogDensity * 100)}%`}
                    onChange={(v) => onUpdate({ fogDensity: v })}
                  />
                  <SliderRow
                    label="Haze"
                    value={state.hazeDensity}
                    display={`${Math.round(state.hazeDensity * 100)}%`}
                    onChange={(v) => onUpdate({ hazeDensity: v })}
                  />
                </div>
                <SliderRow
                  label="Heavy Smoke"
                  value={state.smokeDensity}
                  display={`${Math.round(state.smokeDensity * 100)}%`}
                  onChange={(v) => onUpdate({ smokeDensity: v })}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Show Cues (Keys 1–6)</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (state.activeCueId) onSaveCue(state.activeCueId);
                      }}
                      className="flex items-center gap-1 text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
                      title="Save current lighting rig look into the active cue slot"
                    >
                      <Save className="w-3 h-3" />
                      <span>Save Cue</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportClick}
                      className={`flex items-center gap-1 transition-colors cursor-pointer ${
                        exportSaved
                          ? 'text-emerald-300'
                          : 'text-slate-300 hover:text-amber-300'
                      }`}
                      title="Download all current DMX cues and show settings as a JSON file"
                    >
                      {exportSaved ? <Check className="w-3 h-3" /> : <Download className="w-3 h-3" />}
                      <span>{exportSaved ? 'Exported' : 'Export JSON'}</span>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {cues.map((cue, idx) => {
                    const isActive = state.activeCueId === cue.id;
                    return (
                      <button
                        key={cue.id}
                        type="button"
                        onClick={() => onTriggerCue(cue)}
                        className={`relative flex flex-col items-start px-2.5 py-2 rounded border text-left transition-all cursor-pointer overflow-hidden ${
                          isActive
                            ? 'bg-white/12 border-amber-400/80 text-white'
                            : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/8 hover:text-white'
                        }`}
                        title={cue.description}
                      >
                        <span
                          className="absolute top-0 left-0 right-0 h-[3px]"
                          style={{ backgroundColor: cue.accent }}
                        />
                        <span className="font-mono-num text-[10px] text-slate-400">
                          {idx + 1}
                        </span>
                        <span className="text-[11px] font-medium truncate w-full mt-0.5">
                          {cue.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="text-[11px] text-slate-400">Quick Macro Triggers (Hold)</div>
                <div className="grid grid-cols-6 gap-1.5">
                  <button
                    type="button"
                    data-hold-pad="true"
                    onPointerDown={() => onSetMomentary('blinder', true)}
                    onPointerUp={() => onSetMomentary('blinder', false)}
                    onPointerLeave={() => onSetMomentary('blinder', false)}
                    onPointerCancel={() => onSetMomentary('blinder', false)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded border text-[10px] font-medium select-none touch-none transition-colors cursor-pointer ${
                      momentary.blinder
                        ? 'bg-amber-100 border-white text-slate-950'
                        : 'bg-white/6 border-white/12 text-slate-200 hover:bg-white/12'
                    }`}
                    title="Hold Space for full blinder flash"
                  >
                    <Flashlight className="w-3.5 h-3.5" />
                    <span className="whitespace-nowrap">Blinder</span>
                  </button>
                  <button
                    type="button"
                    data-hold-pad="true"
                    onPointerDown={() => onSetMomentary('strobeBurst', true)}
                    onPointerUp={() => onSetMomentary('strobeBurst', false)}
                    onPointerLeave={() => onSetMomentary('strobeBurst', false)}
                    onPointerCancel={() => onSetMomentary('strobeBurst', false)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded border text-[10px] font-medium select-none touch-none transition-colors cursor-pointer ${
                      momentary.strobeBurst
                        ? 'bg-sky-400 border-sky-200 text-slate-950'
                        : 'bg-white/6 border-white/12 text-slate-200 hover:bg-white/12'
                    }`}
                    title="Hold S for high-speed strobe burst"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span className="whitespace-nowrap">Strobe</span>
                  </button>
                  <button
                    type="button"
                    data-hold-pad="true"
                    onPointerDown={() => onSetMomentary('dropBurst', true)}
                    onPointerUp={() => onSetMomentary('dropBurst', false)}
                    onPointerLeave={() => onSetMomentary('dropBurst', false)}
                    onPointerCancel={() => onSetMomentary('dropBurst', false)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded border text-[10px] font-medium select-none touch-none transition-colors cursor-pointer ${
                      momentary.dropBurst
                        ? 'bg-white border-amber-200 text-slate-950 shadow-[0_0_16px_rgba(255,255,255,0.85)]'
                        : 'bg-white/10 border-white/25 text-white hover:bg-white/20'
                    }`}
                    title="Hold D for audience-facing blinding strobe flash burst (DJ Drop)"
                  >
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    <span className="whitespace-nowrap">Drop</span>
                  </button>
                  <button
                    type="button"
                    data-hold-pad="true"
                    onPointerDown={() => onSetMomentary('co2Jets', true)}
                    onPointerUp={() => onSetMomentary('co2Jets', false)}
                    onPointerLeave={() => onSetMomentary('co2Jets', false)}
                    onPointerCancel={() => onSetMomentary('co2Jets', false)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded border text-[10px] font-medium select-none touch-none transition-colors cursor-pointer ${
                      momentary.co2Jets
                        ? 'bg-cyan-200 border-white text-slate-950'
                        : 'bg-white/6 border-white/12 text-slate-200 hover:bg-white/12'
                    }`}
                    title="Hold C to fire CO2 cryo jets"
                  >
                    <Wind className="w-3.5 h-3.5" />
                    <span className="whitespace-nowrap">CO2 Jet</span>
                  </button>
                  <button
                    type="button"
                    data-hold-pad="true"
                    onPointerDown={() => onSetMomentary('sparks', true)}
                    onPointerUp={() => onSetMomentary('sparks', false)}
                    onPointerLeave={() => onSetMomentary('sparks', false)}
                    onPointerCancel={() => onSetMomentary('sparks', false)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded border text-[10px] font-medium select-none touch-none transition-colors cursor-pointer ${
                      momentary.sparks
                        ? 'bg-amber-400 border-amber-100 text-slate-950'
                        : 'bg-white/6 border-white/12 text-slate-200 hover:bg-white/12'
                    }`}
                    title="Hold F to fire cold spark fountains"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span className="whitespace-nowrap">Sparks</span>
                  </button>
                  <button
                    type="button"
                    data-hold-pad="true"
                    onPointerDown={() => onSetMomentary('confetti', true)}
                    onPointerUp={() => onSetMomentary('confetti', false)}
                    onPointerLeave={() => onSetMomentary('confetti', false)}
                    onPointerCancel={() => onSetMomentary('confetti', false)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded border text-[10px] font-medium select-none touch-none transition-colors cursor-pointer ${
                      momentary.confetti
                        ? 'bg-pink-400 border-white text-slate-950'
                        : 'bg-white/6 border-white/12 text-slate-200 hover:bg-white/12'
                    }`}
                    title="Hold X for confetti cannon blast"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="whitespace-nowrap">Confetti</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'movers' && (
            <div className="w-full flex flex-col md:flex-row items-stretch md:items-center gap-4">
              <PanTiltPad
                pan={state.manualPan}
                tilt={state.manualTilt}
                onChange={(pan, tilt) => onUpdate({ manualPan: pan, manualTilt: tilt })}
                onCenter={() => onUpdate({ manualPan: 0, manualTilt: 0.08 })}
              />

              <div className="flex-1 flex flex-col gap-2 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 touch-scroll-x pb-0.5">
                    {(['All', 'Core', 'Symmetry', 'Pulse', 'Show'] as ProgramFilter[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setProgramFilter(cat)}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                          programFilter === cat
                            ? 'bg-amber-500/25 text-amber-200'
                            : 'bg-white/5 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {cat === 'All' ? `All ${MOVEMENT_PROGRAMS.length}` : cat}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 touch-scroll-x pb-0.5">
                    {GROUP_FILTERS.map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => onUpdate({ fixtureGroup: grp.id })}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                          state.fixtureGroup === grp.id
                            ? 'bg-white/18 text-white'
                            : 'bg-white/4 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {grp.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 max-h-[68px] touch-scroll pr-1">
                  {visiblePrograms.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onUpdate({ movementPattern: p.id })}
                      className={`px-1.5 py-1 rounded border text-[10px] font-medium truncate whitespace-nowrap transition-colors cursor-pointer ${
                        state.movementPattern === p.id
                          ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                          : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                      title={`${p.label} (${p.category})`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-3.5 gap-y-2 md:w-[250px] shrink-0">
                <SliderRow
                  label="Move Speed"
                  value={state.movementSpeed}
                  min={0.1}
                  max={2}
                  step={0.05}
                  display={`${state.movementSpeed.toFixed(2)}x`}
                  onChange={(v) => onUpdate({ movementSpeed: v })}
                />
                <SliderRow
                  label="Intensity"
                  value={state.movementIntensity}
                  min={0.15}
                  max={1.5}
                  step={0.05}
                  display={`${Math.round(state.movementIntensity * 100)}%`}
                  onChange={(v) => onUpdate({ movementIntensity: v })}
                />
                <SliderRow
                  label="Beam Zoom"
                  value={state.beamZoom}
                  display={`${Math.round(state.beamZoom * 100)}%`}
                  onChange={(v) => onUpdate({ beamZoom: v })}
                />
                <SliderRow
                  label="Phase"
                  value={state.phaseSpread}
                  display={`${Math.round(state.phaseSpread * 100)}%`}
                  onChange={(v) => onUpdate({ phaseSpread: v })}
                />
              </div>
            </div>
          )}

          {activeTab === 'color' && (
            <div className="w-full flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {COLOR_PALETTES.map((pal) => {
                    const active = state.paletteId === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => onApplyPalette(pal)}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          active
                            ? 'bg-white/16 border-amber-400 text-white'
                            : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                          style={{ background: pal.swatch }}
                        />
                        <span>{pal.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-[11px] text-slate-400 shrink-0">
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
                      className="dmx-color w-6 h-5"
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
                      className="dmx-color w-6 h-5"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_1.5fr] gap-3.5 items-end">
                <SliderRow
                  label="Strobe Level"
                  value={state.strobeBrightness}
                  display={`${Math.round(state.strobeBrightness * 100)}%`}
                  onChange={(v) => onUpdate({ strobeBrightness: v })}
                />
                <SliderRow
                  label="Strobe Rate"
                  value={state.strobeRate}
                  display={state.strobeRate > 0.02 ? `${Math.round(3 + state.strobeRate * 17)} Hz` : 'Ambient'}
                  onChange={(v) => onUpdate({ strobeRate: v })}
                />
                <SliderRow
                  label="19 Red Wave"
                  value={state.redWaveIntensity}
                  display={`${Math.round(state.redWaveIntensity * 100)}%`}
                  onChange={(v) => onUpdate({ redWaveIntensity: v })}
                />
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-400">LED Matrix Chase</span>
                  <div className="flex gap-1 touch-scroll-x pb-0.5">
                    {STROBE_MODES.map((sm) => (
                      <button
                        key={sm.id}
                        type="button"
                        onClick={() => onUpdate({ strobeChaseMode: sm.id })}
                        className={`px-2 py-1 rounded text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                          state.strobeChaseMode === sm.id
                            ? 'bg-sky-500/25 text-sky-100 border border-sky-400/60'
                            : 'bg-white/5 text-slate-400 border border-white/10 hover:text-white'
                        }`}
                      >
                        {sm.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-sky-300">
                    Stage Atmosphere & Volumetric Haze Generator
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {ATMOSPHERE_PRESETS.map((preset) => {
                      const active =
                        Math.abs(state.hazeDensity - preset.patch.hazeDensity) < 0.03 &&
                        Math.abs(state.fogDensity - preset.patch.fogDensity) < 0.03 &&
                        Math.abs(state.smokeDensity - preset.patch.smokeDensity) < 0.03;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onUpdate({ ...preset.patch })}
                          className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                              : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 items-center">
                  <SliderRow
                    label="Fog Density"
                    value={state.fogDensity}
                    display={`${Math.round(state.fogDensity * 100)}%`}
                    onChange={(v) => onUpdate({ fogDensity: v })}
                  />
                  <SliderRow
                    label="Haze Generator"
                    value={state.hazeDensity}
                    display={`${Math.round(state.hazeDensity * 100)}%`}
                    onChange={(v) => onUpdate({ hazeDensity: v })}
                  />
                  <SliderRow
                    label="Heavy Smoke"
                    value={state.smokeDensity}
                    display={`${Math.round(state.smokeDensity * 100)}%`}
                    onChange={(v) => onUpdate({ smokeDensity: v })}
                  />
                  <SliderRow
                    label="Airflow Speed"
                    value={state.hazeDriftSpeed}
                    min={0}
                    max={2}
                    step={0.05}
                    display={`${state.hazeDriftSpeed.toFixed(2)}x`}
                    onChange={(v) => onUpdate({ hazeDriftSpeed: v })}
                  />
                  <SliderRow
                    label="Beam Scatter"
                    value={state.hazeBeamBoost}
                    min={0.5}
                    max={2}
                    step={0.05}
                    display={`${Math.round(state.hazeBeamBoost * 100)}%`}
                    onChange={(v) => onUpdate({ hazeBeamBoost: v })}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'strobes' && (
            <div className="w-full flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-amber-300">12-Panel LED Matrix Strobe Programs</span>
                  <span className="text-[10px] text-slate-400">High-Output Matrix Chase & Strobe Engine</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdate({ enableStrobes: !state.enableStrobes })}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                      state.enableStrobes
                        ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                        : 'bg-white/4 text-slate-400 border border-white/8 hover:text-white'
                    }`}
                  >
                    {state.enableStrobes ? 'Strobe Bar Active' : 'Strobes Disabled'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {STROBE_MODES.map((sm) => (
                  <button
                    key={sm.id}
                    type="button"
                    onClick={() => onUpdate({ strobeChaseMode: sm.id, enableStrobes: true })}
                    className={`px-3 py-1.5 rounded border text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      state.strobeChaseMode === sm.id
                        ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                        : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {sm.label}
                  </button>
                ))}
              </div>

              {/* A / B / C / D Strobe Letter Banks & Chase Programs */}
              <div className="flex flex-col gap-2 pt-2 border-t border-white/8">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-cyan-300 mr-1">Letter Banks (A–D):</span>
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
                        title={`Toggle strobe bank ${letter} (panels ${idx * 3 + 1}–${idx * 3 + 3})`}
                        className={`min-w-[32px] h-[26px] px-2 rounded border font-mono-num text-xs font-bold cursor-pointer transition-colors ${
                          isOn
                            ? 'bg-amber-400 border-white text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.6)]'
                            : 'bg-white/4 border-white/12 text-slate-300 hover:bg-white/10 hover:text-white'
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
                    className={`h-[26px] px-2.5 rounded border text-[10px] font-bold tracking-wide cursor-pointer transition-colors ${
                      (state.strobeLetterSeq ?? 'off') === 'off' &&
                      (state.strobeBankMask ?? 15) === 15 &&
                      state.enableStrobes
                        ? 'bg-white border-sky-200 text-slate-950'
                        : 'bg-white/4 border-white/12 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    ALL ABCD
                  </button>
                </div>
                <div className="flex items-center gap-1.5 touch-scroll-x pb-0.5">
                  <span className="text-[10px] text-slate-400 whitespace-nowrap mr-0.5">Letter Program:</span>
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
                        className={`px-2.5 py-1 rounded border font-mono-num text-[10px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          active
                            ? 'bg-cyan-400 border-white text-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.55)]'
                            : 'bg-white/4 border-cyan-300/20 text-cyan-100 hover:bg-cyan-400/18'
                        }`}
                      >
                        {seq.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center pt-1 border-t border-white/8">
                <SliderRow
                  label="Strobe Brightness"
                  value={state.strobeBrightness}
                  display={`${Math.round(state.strobeBrightness * 100)}%`}
                  onChange={(v) => onUpdate({ strobeBrightness: v })}
                />
                <SliderRow
                  label="Strobe Rate / Frequency"
                  value={state.strobeRate}
                  display={`${Math.round(4 + state.strobeRate * 20)} Hz`}
                  onChange={(v) => onUpdate({ strobeRate: v })}
                />
                <SliderRow
                  label="Master Dimmer"
                  value={state.masterDimmer}
                  display={`${Math.round(state.masterDimmer * 100)}%`}
                  onChange={(v) => onUpdate({ masterDimmer: v })}
                />
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-white/8">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Color Mode:</span>
                  {STROBE_COLOR_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdate({ strobeColorMode: m.id, enableStrobes: true })}
                      className={`px-2 py-1 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
                        state.strobeColorMode === m.id
                          ? 'bg-pink-500/28 border-pink-400 text-pink-100'
                          : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Strobe Color:</span>
                    {STROBE_COLOR_SWATCHES.map((sc) => (
                      <button
                        key={sc.color}
                        type="button"
                        onClick={() =>
                          onUpdate({
                            strobeColor: sc.color,
                            strobeColorMode: 'solid',
                            enableStrobes: true,
                          })
                        }
                        className={`flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
                          state.strobeColorMode === 'solid' &&
                          state.strobeColor.toLowerCase() === sc.color.toLowerCase()
                            ? 'bg-white/16 border-amber-400 text-white'
                            : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                          style={{ backgroundColor: sc.color }}
                        />
                        <span>{sc.label}</span>
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
                    <span>Custom:</span>
                    <input
                      type="color"
                      value={state.strobeColor}
                      onChange={(e) =>
                        onUpdate({
                          strobeColor: e.target.value,
                          strobeColorMode: 'solid',
                          enableStrobes: true,
                        })
                      }
                      className="dmx-color w-7 h-5"
                    />
                  </label>
                </div>
              </div>

              <StrobeWaveController state={state} onUpdate={onUpdate} />
              <WaveBarController state={state} onUpdate={onUpdate} />
            </div>
          )}

          {activeTab === 'sequencer' && (
            <SequencerTab
              sequencer={sequencer}
              bpm={state.bpm}
              onTogglePlay={onToggleSequencerPlay}
              onManualStep={onManualSequencerStep}
              onSelectBank={onSelectChaseBank}
              onUpdateBankMeta={onUpdateChaseBankMeta}
              onUpdateStep={onUpdateChaseStep}
              onApplyStepNow={onApplyChaseStepNow}
              onResetBank={onResetChaseBank}
            />
          )}

          {activeTab === 'director' && (
            <DirectorTab
              active={state.autoShow}
              director={director}
              audioMetrics={audioMetrics}
              bpm={state.bpm}
              onToggleActive={onToggleDirector}
              onNextTransition={onNextDirectorTransition}
              onUpdateConfig={onUpdateDirectorConfig}
            />
          )}

          {activeTab === 'midi' && (
            <MidiTab
              supported={midiSupported}
              enabled={midiEnabled}
              error={midiError}
              devices={midiDevices}
              selectedDeviceId={selectedMidiDeviceId}
              onSelectDeviceId={onSelectMidiDeviceId}
              onToggleEnabled={onToggleMidiEnabled}
              mappings={midiMappings}
              learnTargetId={midiLearnTargetId}
              onToggleLearn={onToggleMidiLearn}
              onClearMapping={onClearMidiMapping}
              onResetMappings={onResetMidiMappings}
              onClearAllMappings={onClearAllMidiMappings}
              lastActivity={lastMidiActivity}
            />
          )}

          {activeTab === 'audio' && (
            <div className="w-full flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onLoadTrack(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors"
                    title="Load any MP3, WAV, OGG, or M4A track from your device"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Load Audio</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSynth}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      audioMetrics.isPlayingSynth
                        ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : 'bg-white/5 border-white/12 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {audioMetrics.isPlayingSynth ? (
                      <Square className="w-3 h-3 fill-current" />
                    ) : (
                      <Play className="w-3 h-3 fill-current" />
                    )}
                    <span>{audioMetrics.isPlayingSynth ? 'Stop Synth' : 'Beat Synth'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMic}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      audioMetrics.isMicActive
                        ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                        : 'bg-white/5 border-white/12 text-slate-300 hover:bg-white/10'
                    }`}
                    title="React lights to live microphone input"
                  >
                    {audioMetrics.isMicActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                    <span>Mic</span>
                  </button>
                </div>

                {audioMetrics.trackName ? (
                  <div className="flex-1 min-w-[200px] flex items-center gap-2 px-2.5 py-1 rounded bg-[#05070c] border border-white/12">
                    <button
                      type="button"
                      onClick={onToggleTrack}
                      className="text-amber-300 hover:text-amber-200 cursor-pointer shrink-0"
                      aria-label={audioMetrics.isTrackPlaying ? 'Pause track' : 'Play track'}
                    >
                      {audioMetrics.isTrackPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current" />
                      )}
                    </button>
                    <span className="text-[11px] text-slate-200 truncate max-w-[140px]">
                      {audioMetrics.trackName}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, audioMetrics.trackDuration)}
                      step={0.5}
                      value={audioMetrics.trackTime}
                      onChange={(e) => onSeekTrack(parseFloat(e.target.value))}
                      className="dmx-slider flex-1"
                    />
                    <span className="font-mono-num text-[10px] text-slate-400 whitespace-nowrap">
                      {formatTime(audioMetrics.trackTime)} / {formatTime(audioMetrics.trackDuration)}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 touch-scroll-x pb-0.5 shrink-0">
                    {AUDIO_GENRES.map((genre) => (
                      <button
                        key={genre.id}
                        type="button"
                        onClick={() => onUpdate({ audioStyle: genre.id })}
                        className={`px-2.5 py-1 rounded text-[11px] cursor-pointer border whitespace-nowrap transition-colors ${
                          state.audioStyle === genre.id
                            ? 'bg-amber-500/20 border-amber-400/70 text-amber-100'
                            : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {genre.label}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={onTapTempo}
                  className="px-3 py-1.5 rounded border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors shrink-0"
                  title="Tap repeatedly or press T to set BPM"
                >
                  Tap (T)
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-[1fr_1fr_1fr_120px] gap-4 items-center">
                <SliderRow
                  label="Tempo (BPM)"
                  value={state.bpm}
                  min={90}
                  max={180}
                  step={1}
                  display={`${state.bpm}`}
                  onChange={(v) => onUpdate({ bpm: v })}
                />
                <SliderRow
                  label="Audio Volume"
                  value={masterVolume}
                  display={`${Math.round(masterVolume * 100)}%`}
                  onChange={onVolumeChange}
                />
                <SliderRow
                  label="Reactivity"
                  value={state.audioReactivity}
                  display={`${Math.round(state.audioReactivity * 100)}%`}
                  onChange={(v) => onUpdate({ audioReactivity: v })}
                />
                <div className="flex items-end gap-1.5 h-8 px-2 py-1 rounded bg-[#05070c] border border-white/10">
                  {[
                    { label: 'B', val: audioMetrics.bass, color: '#f59e0b' },
                    { label: 'M', val: audioMetrics.mid, color: '#38bdf8' },
                    { label: 'H', val: audioMetrics.high, color: '#10b981' },
                  ].map((band) => (
                    <div key={band.label} className="flex-1 h-full flex flex-col justify-end items-center">
                      <div className="w-full h-full flex items-end bg-white/6 rounded-[1px] overflow-hidden">
                        <div
                          className="w-full transition-all duration-75"
                          style={{
                            height: `${Math.round(Math.max(8, band.val * 100))}%`,
                            backgroundColor: band.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rig' && (
            <div className="w-full flex flex-col gap-3">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Camera Angles (Drag canvas to orbit)</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CAMERA_PRESETS.map((cam) => (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => onSelectCamera(cam.id)}
                        className={`px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                          cameraPresetId === cam.id
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {cam.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => onUpdate({ cameraAutoRotate: !state.cameraAutoRotate })}
                      aria-pressed={state.cameraAutoRotate}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                        state.cameraAutoRotate
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                          : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <RefreshCw className={`w-3 h-3 ${state.cameraAutoRotate ? 'animate-spin' : ''}`} />
                      <span>Auto-Rotate</span>
                    </button>
                    <button
                      type="button"
                      onClick={onEnterAutoRotateFullscreen}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-amber-400/45 bg-amber-500/12 hover:bg-amber-500/22 text-xs font-medium text-amber-200 cursor-pointer transition-colors whitespace-nowrap"
                      title="Hide console and orbit in full screen (Esc to exit)"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>Auto-Rotate Full Screen</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="w-32">
                    <SliderRow
                      label="Orbit Speed"
                      value={state.cameraAutoRotateSpeed}
                      min={0.2}
                      max={4}
                      step={0.1}
                      display={`${state.cameraAutoRotateSpeed.toFixed(1)}x`}
                      onChange={(v) =>
                        onUpdate({ cameraAutoRotateSpeed: v, cameraAutoRotate: true })
                      }
                    />
                  </div>
                  <div className="w-32">
                    <SliderRow
                      label="Wing Fold"
                      value={state.wingFold}
                      display={`${Math.round(state.wingFold * 88)}°`}
                      onChange={(v) => onUpdate({ wingFold: v })}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] text-slate-400">Lighting Mode</span>
                    <div className="flex gap-1">
                      {(
                        [
                          { id: 'day', label: 'Day' },
                          { id: 'dusk', label: 'Dusk' },
                          { id: 'night', label: 'Night' },
                        ] as { id: EnvironmentMode; label: string }[]
                      ).map((env) => (
                        <button
                          key={env.id}
                          type="button"
                          onClick={() => onUpdate({ environmentMode: env.id })}
                          className={`px-2.5 py-1 rounded border text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                            state.environmentMode === env.id
                              ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                              : 'bg-white/4 border-white/10 text-slate-400 hover:text-white'
                          }`}
                        >
                          {env.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'enableMovers' as const, label: '60 Sharpies' },
                    { key: 'enableBlueEye' as const, label: 'Blue-Eye' },
                    { key: 'enableStrobes' as const, label: '12 Matrix' },
                    { key: 'enableRedWaves' as const, label: '19 Red Wave' },
                    { key: 'enableRearPods' as const, label: 'Bumper Pods' },
                    { key: 'showBeams' as const, label: 'Beams' },
                    { key: 'showFloorPools' as const, label: 'Floor Pools' },
                    { key: 'showEnvironment' as const, label: 'Road & Bldgs' },
                    { key: 'showStreetLamps' as const, label: 'Street Lights' },
                  ].map((item) => {
                    const active = state[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => onUpdate({ [item.key]: !active })}
                        className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white/16 border-white/35 text-white'
                            : 'bg-white/3 border-white/10 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleExportClick}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] cursor-pointer whitespace-nowrap transition-colors ${
                      exportSaved
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                        : 'border-amber-400/40 bg-amber-500/12 text-amber-200 hover:bg-amber-500/22'
                    }`}
                    title="Download all current DMX cues and show settings as a JSON file"
                  >
                    {exportSaved ? <Check className="w-3 h-3" /> : <Download className="w-3 h-3" />}
                    <span>{exportSaved ? 'Exported' : 'Export JSON'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResetDefaults}
                    className="flex items-center gap-1 px-2.5 py-1 rounded border border-white/12 bg-white/4 text-[11px] text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>
          )}
    </>
  );

  const isRightAnchor = consoleMode === 'android' && androidForm === 'phone';
  const scaleOrigin = pos
    ? 'top left'
    : isRightAnchor
      ? 'bottom right'
      : 'bottom center';
  const anchorStyle: React.CSSProperties = pos
    ? collapsed
      ? {
          left: `${pos.x}px`,
          bottom: '16px',
          transformOrigin: 'bottom left',
          transform: `translateY(calc(100% + 18px)) scale(${simulatorZoom})`,
        }
      : {
          left: `${pos.x}px`,
          top: `${pos.y}px`,
          transformOrigin: scaleOrigin,
          transform: `scale(${simulatorZoom})`,
        }
    : isRightAnchor
      ? {
          right: '16px',
          bottom: '16px',
          transformOrigin: scaleOrigin,
          transform: collapsed
            ? `translateY(calc(100% + 18px)) scale(${simulatorZoom})`
            : `translateY(0) scale(${simulatorZoom})`,
        }
      : {
          left: '50%',
          bottom: '16px',
          transformOrigin: scaleOrigin,
          transform: collapsed
            ? `translateX(-50%) translateY(calc(100% + 18px)) scale(${simulatorZoom})`
            : `translateX(-50%) translateY(0) scale(${simulatorZoom})`,
        };

  return (
    <div
      ref={dockRef}
      className={`fixed z-20 ${
        consoleMode !== 'classic'
          ? 'w-auto'
          : 'w-[min(800px,94vw,calc((100vh-108px)*16/9))]'
      } ${dragging ? 'select-none' : 'transition-transform duration-75 ease-out'} pointer-events-none`}
      style={anchorStyle}
    >
      {/* Attached Move / Corner / Zoom / Collapse Bar above ALL simulator modes */}
      <div
        onWheel={handleZoomWheel}
        className={`flex ${
          isRightAnchor ? 'justify-end pr-6' : 'justify-center'
        } items-center gap-1.5 pointer-events-auto`}
      >
        <div
          onPointerDown={handlePointerDown}
          style={{
            transform: collapsed ? 'translateY(-38px)' : 'translateY(0)',
          }}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-t-md bg-[#0a0d14]/95 border border-b-0 text-[11px] font-medium touch-none select-none whitespace-nowrap transition-colors ${
            dragging
              ? 'border-amber-400 text-amber-200 cursor-grabbing'
              : 'border-white/15 text-amber-300 hover:border-amber-400/60 hover:text-amber-200 cursor-grab'
          }`}
          title="Drag to move simulator anywhere on screen (scroll to zoom)"
        >
          <Move className="w-3 h-3" />
          <span>Move Panel</span>
        </div>

        <button
          type="button"
          onClick={handleCycleCorner}
          style={{
            transform: collapsed ? 'translateY(-38px)' : 'translateY(0)',
          }}
          className="flex items-center gap-1 px-2 py-1 rounded-t-md bg-[#0a0d14]/95 border border-b-0 border-white/15 text-[10px] font-medium text-slate-300 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          title="Move simulator to the next screen corner"
        >
          <span>Corner</span>
        </button>

        {/* Simulator Zoom Control Group (scroll wheel or click - / % / +) */}
        <div
          style={{
            transform: collapsed ? 'translateY(-38px)' : 'translateY(0)',
          }}
          className="flex items-center rounded-t-md bg-[#0a0d14]/95 border border-b-0 border-white/15 overflow-hidden"
          title="Zoom control panel simulator (scroll wheel supported)"
        >
          <button
            type="button"
            onClick={() => updateSimulatorZoom(simulatorZoom - 0.1)}
            disabled={simulatorZoom <= 0.6}
            className="px-1.5 py-1 text-slate-300 hover:text-amber-300 hover:bg-white/8 disabled:opacity-35 cursor-pointer transition-colors"
            aria-label="Zoom out control panel simulator"
            title="Zoom out (-10%)"
          >
            <ZoomOut className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => updateSimulatorZoom(1)}
            className={`px-1.5 py-1 font-mono-num text-[10px] cursor-pointer transition-colors whitespace-nowrap ${
              Math.abs(simulatorZoom - 1) > 0.01
                ? 'text-amber-300 hover:bg-white/8'
                : 'text-slate-300 hover:text-white'
            }`}
            aria-label="Reset simulator zoom to 100 percent"
            title="Click to reset zoom to 100%"
          >
            {Math.round(simulatorZoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => updateSimulatorZoom(simulatorZoom + 0.1)}
            disabled={simulatorZoom >= 1.35}
            className="px-1.5 py-1 text-slate-300 hover:text-amber-300 hover:bg-white/8 disabled:opacity-35 cursor-pointer transition-colors"
            aria-label="Zoom in control panel simulator"
            title="Zoom in (+10%)"
          >
            <ZoomIn className="w-3 h-3" />
          </button>
        </div>

        {pos && (
          <button
            type="button"
            onClick={() => updatePos(null)}
            style={{
              transform: collapsed ? 'translateY(-38px)' : 'translateY(0)',
            }}
            className="flex items-center gap-1 px-2 py-1 rounded-t-md bg-[#0a0d14]/95 border border-b-0 border-white/15 text-[10px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            title="Reset simulator to default position"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          style={{
            transform: collapsed ? 'translateY(-38px)' : 'translateY(0)',
          }}
          className="flex items-center gap-1 px-2.5 py-1 rounded-t-md bg-[#0a0d14]/95 border border-b-0 border-white/15 text-[11px] font-medium text-slate-200 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{collapsed ? 'Show (H)' : 'Hide (H)'}</span>
        </button>

        {consoleMode !== 'mobile' && (
          <button
            type="button"
            onClick={() => setConsoleMode('mobile')}
            style={{
              transform: collapsed ? 'translateY(-38px)' : 'translateY(0)',
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-t-md bg-[#0a0d14]/95 border border-b-0 border-amber-400/45 text-[11px] font-medium text-amber-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            title="Switch to mobile-first landscape touch deck"
          >
            <span>Touch Deck</span>
          </button>
        )}

        {consoleMode !== 'tablet' && (
          <button
            type="button"
            onClick={() => setConsoleMode('tablet')}
            style={{
              transform: collapsed ? 'translateY(-38px)' : 'translateY(0)',
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-t-md bg-[#0a0d14]/95 border border-b-0 border-cyan-400/45 text-[11px] font-medium text-cyan-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            title="Switch to split-screen DMX512 Pro Tablet Console"
          >
            <span>DMX Deck</span>
          </button>
        )}

        {consoleMode === 'classic' && (
          <>
            <button
              type="button"
              onClick={() => onUpdate({ cameraAutoRotate: !state.cameraAutoRotate })}
              style={{
                transform: collapsed ? 'translateY(-38px)' : 'translateY(0)',
              }}
              aria-pressed={state.cameraAutoRotate}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-t-md bg-[#0a0d14]/95 border border-b-0 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                state.cameraAutoRotate
                  ? 'border-amber-400/70 text-amber-200'
                  : 'border-white/15 text-slate-300 hover:text-amber-300'
              }`}
              title="Toggle camera auto-rotate around the truck rig (R)"
            >
              <RefreshCw className={`w-3 h-3 ${state.cameraAutoRotate ? 'animate-spin text-amber-300' : ''}`} />
              <span>{state.cameraAutoRotate ? 'Auto-Rotate On' : 'Auto-Rotate'}</span>
            </button>

            <button
              type="button"
              onClick={onEnterAutoRotateFullscreen}
              style={{
                transform: collapsed ? 'translateY(-38px)' : 'translateY(0)',
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-t-md bg-[#0a0d14]/95 border border-b-0 border-white/15 text-[11px] font-medium text-slate-300 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
              title="Auto-rotate full screen showcase (Esc to exit)"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Full Screen</span>
            </button>

            <button
              type="button"
              onClick={() => setConsoleMode('android')}
              style={{
                transform: collapsed ? 'translateY(-38px)' : 'translateY(0)',
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-t-md bg-[#0a0d14]/95 border border-b-0 border-white/15 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              title="Switch to Android Simulator controller"
            >
              <Smartphone className="w-3 h-3" />
              <span>Android Sim</span>
            </button>
          </>
        )}
      </div>

      {consoleMode === 'mobile' ? (
        <MobileLandscapeDeck
          state={state}
          onUpdate={onUpdate}
          momentary={momentary}
          onSetMomentary={onSetMomentary}
          audioMetrics={audioMetrics}
          onTapTempo={onTapTempo}
          onSwitchToTablet={() => setConsoleMode('tablet')}
          onSwitchToAndroid={() => setConsoleMode('android')}
          onSwitchToClassic={() => setConsoleMode('classic')}
          onPointerDown={handlePointerDown}
          onResetPosition={pos ? () => updatePos(null) : null}
        />
      ) : consoleMode === 'tablet' ? (
        <DmxTabletConsole
          state={state}
          onUpdate={onUpdate}
          cues={cues}
          onTriggerCue={onTriggerCue}
          momentary={momentary}
          onSetMomentary={onSetMomentary}
          audioMetrics={audioMetrics}
          director={director}
          onCycleEnv={cycleEnvMode}
          onToggleSynth={onToggleSynth}
          onToggleDirector={onToggleDirector}
          onSwitchToAndroid={() => setConsoleMode('android')}
          onSwitchToClassic={() => setConsoleMode('classic')}
          onPointerDown={handlePointerDown}
          onResetPosition={pos ? () => updatePos(null) : null}
        />
      ) : consoleMode === 'android' ? (
        <AndroidControllerFrame
          formFactor={androidForm}
          onToggleFormFactor={toggleAndroidForm}
          onSwitchToClassic={() => setConsoleMode('classic')}
          screenView={androidView}
          onScreenViewChange={setAndroidView}
          activeTab={activeTab}
          tabLabel={activeTabLabel}
          onSelectApp={handleAndroidSelectApp}
          onBack={handleAndroidBack}
          recentTabs={recentTabs}
          onClearRecents={() => setRecentTabs([activeTab])}
          state={state}
          audioMetrics={audioMetrics}
          director={director}
          onCycleEnv={cycleEnvMode}
          onToggleSynth={onToggleSynth}
          onToggleDirector={onToggleDirector}
          onToggleBlackout={() => onUpdate({ blackout: !state.blackout })}
          onAdjustMasterDimmer={handleAdjustMasterDimmer}
          onToggleAutoRotate={() => onUpdate({ cameraAutoRotate: !state.cameraAutoRotate })}
          onEnterFullscreen={onEnterAutoRotateFullscreen}
          onPointerDown={handlePointerDown}
          onResetPosition={pos ? () => updatePos(null) : null}
        >
          {tabContent}
        </AndroidControllerFrame>
      ) : (
        /* Classic Anodized Console Deck (NO backdrop-blur over WebGL) */
        <div className="pointer-events-auto flex flex-col aspect-[16/9] rounded-lg bg-[#0a0d14]/95 border border-white/12 shadow-[0_18px_50px_rgba(0,0,0,0.72)] overflow-hidden">
          {/* Console Header Tabs + Quick Global Macro Triggers */}
          <div
            onPointerDown={handlePointerDown}
            className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-white/10 touch-scroll-x cursor-grab active:cursor-grabbing select-none shrink-0"
            title="Drag header to reposition console"
          >
            <div className="flex items-center gap-1 shrink-0">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`px-2 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={cycleEnvMode}
                className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border bg-white/5 border-white/12 text-slate-200 hover:text-amber-200 hover:bg-white/10"
                title="Switch Day / Dusk / Night ambient lighting"
              >
                {state.environmentMode === 'day' ? (
                  <Sun className="w-3 h-3 text-amber-400" />
                ) : (
                  <Moon className="w-3 h-3 text-sky-300" />
                )}
                <span className="capitalize">{state.environmentMode}</span>
              </button>

              <button
                type="button"
                onClick={onToggleSynth}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  audioMetrics.isPlayingSynth
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                    : 'bg-white/5 border-white/12 text-slate-300 hover:text-white hover:bg-white/10'
                }`}
                title="Toggle built-in club beat synthesizer (M)"
              >
                {audioMetrics.isPlayingSynth ? (
                  <Square className="w-3 h-3 fill-current" />
                ) : (
                  <Play className="w-3 h-3 fill-current" />
                )}
                <span>{audioMetrics.isPlayingSynth ? 'Stop Beat' : 'Play Beat'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleDirector}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  state.autoShow
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-white/5 border-white/12 text-slate-300 hover:text-white hover:bg-white/10'
                }`}
                title="Toggle automated beat-synced Show Director (A)"
              >
                <Sparkles className="w-3 h-3" />
                <span>{state.autoShow ? `Auto · ${director.phase.toUpperCase()}` : 'Auto Mode'}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdate({ blackout: !state.blackout })}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  state.blackout
                    ? 'bg-red-500 text-white border-red-400'
                    : 'bg-white/5 border-white/12 text-slate-300 hover:text-red-300 hover:border-red-500/40'
                }`}
                title="Toggle blackout (B)"
              >
                <Power className="w-3 h-3" />
                <span>Blackout</span>
              </button>
            </div>
          </div>

          {/* Active Tab Control Surface */}
          <div ref={tabScrollRef} className="flex-1 min-h-0 touch-scroll px-3 py-2">
            {tabContent}
          </div>
        </div>
      )}
    </div>
  );
};
