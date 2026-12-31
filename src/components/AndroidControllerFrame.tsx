import React from 'react';
import {
  Cable,
  ChevronLeft,
  Circle,
  Flame,
  Grid,
  GripHorizontal,
  Layers,
  LayoutGrid,
  ListOrdered,
  Maximize2,
  Minus,
  Moon,
  Music,
  Palette,
  Play,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Tablet,
  Truck,
  Usb,
  Zap,
} from 'lucide-react';
import { AudioMetrics, ConsoleTab, DirectorState, LightingState } from '../engine/types';

export type AndroidFormFactor = 'phone' | 'tablet';
export type AndroidScreenView = 'app' | 'home' | 'recents';

interface AndroidControllerFrameProps {
  formFactor: AndroidFormFactor;
  onToggleFormFactor: () => void;
  onSwitchToClassic: () => void;
  screenView: AndroidScreenView;
  onScreenViewChange: (view: AndroidScreenView) => void;
  activeTab: ConsoleTab;
  tabLabel: string;
  onSelectApp: (tab: ConsoleTab) => void;
  onBack: () => void;
  recentTabs: ConsoleTab[];
  onClearRecents: () => void;
  state: LightingState;
  audioMetrics: AudioMetrics;
  director: DirectorState;
  onCycleEnv: () => void;
  onToggleSynth: () => void;
  onToggleDirector: () => void;
  onToggleBlackout: () => void;
  onAdjustMasterDimmer: (delta: number) => void;
  onToggleAutoRotate: () => void;
  onEnterFullscreen: () => void;
  onPointerDown: (e: React.PointerEvent) => void;
  onResetPosition: (() => void) | null;
  children: React.ReactNode;
}

const APP_APPS: {
  id: ConsoleTab;
  label: string;
  short: string;
  color: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'unified', label: 'All-in-One Deck', short: 'All-in-One', color: 'bg-amber-500/25 text-amber-200 border-amber-400/60', Icon: Flame },
  { id: 'live', label: 'Live Desk', short: 'Live Desk', color: 'bg-amber-500/20 text-amber-300 border-amber-400/40', Icon: Sliders },
  { id: 'movers', label: '32 Programs', short: 'Programs', color: 'bg-sky-500/20 text-sky-300 border-sky-400/40', Icon: Grid },
  { id: 'sharpy-dmx', label: 'Sharpy DMX', short: 'Sharpy', color: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40', Icon: Layers },
  { id: 'dmx-patch', label: 'DMX Patch', short: 'Patch', color: 'bg-teal-500/20 text-teal-300 border-teal-400/40', Icon: Cable },
  { id: 'image-divide', label: 'Image Grid', short: 'Img Grid', color: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/40', Icon: LayoutGrid },
  { id: 'color', label: 'Color & FX', short: 'Color FX', color: 'bg-pink-500/20 text-pink-300 border-pink-400/40', Icon: Palette },
  { id: 'strobes', label: 'Strobe Programs', short: 'Strobes', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40', Icon: Zap },
  { id: 'sequencer', label: 'Sequencer', short: 'Sequencer', color: 'bg-orange-500/20 text-orange-300 border-orange-400/40', Icon: ListOrdered },
  { id: 'director', label: 'Director', short: 'Director', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40', Icon: Sparkles },
  { id: 'midi', label: 'MIDI', short: 'MIDI', color: 'bg-violet-500/20 text-violet-300 border-violet-400/40', Icon: Usb },
  { id: 'audio', label: 'Audio & BPM', short: 'Audio', color: 'bg-rose-500/20 text-rose-300 border-rose-400/40', Icon: Music },
  { id: 'rig', label: 'Truck & Cam', short: 'Rig & Cam', color: 'bg-slate-400/20 text-slate-200 border-slate-400/40', Icon: Truck },
];

export const AndroidControllerFrame: React.FC<AndroidControllerFrameProps> = ({
  formFactor,
  onToggleFormFactor,
  onSwitchToClassic,
  screenView,
  onScreenViewChange,
  activeTab,
  tabLabel,
  onSelectApp,
  onBack,
  recentTabs,
  onClearRecents,
  state,
  audioMetrics,
  director,
  onCycleEnv,
  onToggleSynth,
  onToggleDirector,
  onToggleBlackout,
  onAdjustMasterDimmer,
  onToggleAutoRotate,
  onEnterFullscreen,
  onPointerDown,
  onResetPosition,
  children,
}) => {
  const isPhone = formFactor === 'phone';
  const title =
    screenView === 'home'
      ? 'DMX Apps'
      : screenView === 'recents'
        ? 'Recent Screens'
        : tabLabel;

  return (
    <div className="relative pointer-events-auto flex items-stretch select-none">
      {/* Anodized Android Device Shell */}
      <div
        className={`relative flex flex-col bg-[#0c1018] border-[4px] border-[#252c3b] shadow-[0_20px_52px_rgba(0,0,0,0.82),inset_0_0_0_1px_rgba(255,255,255,0.08)] overflow-hidden transition-all duration-150 aspect-[16/9] ${
          isPhone
            ? 'rounded-[20px] w-[min(560px,92vw,calc((100vh-108px)*16/9))]'
            : 'rounded-[22px] w-[min(768px,94vw,calc((100vh-108px)*16/9))]'
        }`}
      >
        {/* Top Bezel with Punch-Hole Camera & Drag Handle */}
        <div
          onPointerDown={onPointerDown}
          className="relative flex items-center justify-between px-2.5 py-1.5 bg-[#090d14] border-b border-white/8 cursor-grab active:cursor-grabbing touch-none shrink-0"
          title="Drag bezel to move Android controller"
        >
          <div className="flex items-center gap-1 text-[10px] text-slate-400">
            <GripHorizontal className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-medium text-slate-200">
              {isPhone ? 'Move' : 'Android Tablet'}
            </span>
          </div>

          {/* Punch-hole front camera */}
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 rounded-full bg-[#151b26] border border-white/15 shadow-inner"
          />

          <div className="flex items-center gap-1">
            {onResetPosition && (
              <button
                type="button"
                onClick={onResetPosition}
                className="p-1 rounded hover:bg-white/10 text-amber-300 cursor-pointer"
                title="Reset device position"
                aria-label="Reset device position"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleFormFactor}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-[10px] text-slate-200 cursor-pointer"
              title={isPhone ? 'Switch to Android Tablet view' : 'Switch to Android Phone view'}
            >
              {isPhone ? <Tablet className="w-3 h-3" /> : <Smartphone className="w-3 h-3" />}
              <span>{isPhone ? 'Tablet' : 'Phone'}</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToClassic}
              className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-[10px] text-slate-300 hover:text-white cursor-pointer"
              title="Switch to Classic bottom console dock"
            >
              Dock
            </button>
          </div>
        </div>

        {/* Material You App Top Bar */}
        <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-[#121826] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-sm font-bold tracking-wide text-white truncate">
              {title}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onCycleEnv}
              className="p-1.5 rounded-full bg-white/6 hover:bg-white/14 border border-white/10 text-slate-200 cursor-pointer"
              title={`Lighting mode: ${state.environmentMode}`}
              aria-label="Switch lighting environment mode"
            >
              {state.environmentMode === 'day' ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-sky-300" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleSynth}
              className={`flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-medium cursor-pointer transition-colors ${
                audioMetrics.isPlayingSynth
                  ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                  : 'bg-white/6 border-white/10 text-slate-200 hover:bg-white/14'
              }`}
              title="Toggle club beat synth (M)"
            >
              {audioMetrics.isPlayingSynth ? (
                <Square className="w-3 h-3 fill-current" />
              ) : (
                <Play className="w-3 h-3 fill-current" />
              )}
              <span>{audioMetrics.isPlayingSynth ? 'Stop' : 'Beat'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDirector}
              className={`flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-medium cursor-pointer transition-colors ${
                state.autoShow
                  ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-100'
                  : 'bg-white/6 border-white/10 text-slate-200 hover:bg-white/14'
              }`}
              title="Toggle automated Show Director (A)"
            >
              <Sparkles className="w-3 h-3" />
              <span>{state.autoShow ? director.phase.toUpperCase() : 'Auto'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleBlackout}
              className={`p-1.5 rounded-full border cursor-pointer transition-colors ${
                state.blackout
                  ? 'bg-red-500 border-red-400 text-white'
                  : 'bg-white/6 border-white/10 text-slate-200 hover:text-red-300 hover:border-red-400/50'
              }`}
              title="Toggle blackout (B)"
              aria-label="Toggle blackout"
            >
              <Power className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Android Screen Viewport */}
        <div className="flex-1 min-h-0 touch-scroll bg-[#0a0e17]">
          {screenView === 'home' && (
            <div className="p-3 flex flex-col gap-3">
              <div className="grid grid-cols-5 gap-2">
                {APP_APPS.map(({ id, label, short, color, Icon }) => {
                  const isCurrent = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectApp(id)}
                      className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl border transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-white/12 border-amber-400/70 text-white'
                          : 'bg-white/4 border-white/8 hover:bg-white/10 text-slate-200'
                      }`}
                      title={label}
                    >
                      <span
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center ${color}`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-[10px] font-medium truncate w-full text-center">
                        {short}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Quick Android Action Dock */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={onToggleAutoRotate}
                  aria-pressed={state.cameraAutoRotate}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                    state.cameraAutoRotate
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                      : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${state.cameraAutoRotate ? 'animate-spin' : ''}`} />
                  <span>{state.cameraAutoRotate ? 'Rotate On' : 'Auto-Rotate'}</span>
                </button>
                <button
                  type="button"
                  onClick={onEnterFullscreen}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-amber-400/40 bg-amber-500/12 hover:bg-amber-500/22 text-amber-200 text-xs font-medium cursor-pointer transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Full Screen</span>
                </button>
              </div>
            </div>
          )}

          {screenView === 'recents' && (
            <div className="p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Tap a module to resume</span>
                {recentTabs.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearRecents}
                    className="text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>
              {recentTabs.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No recent console screens yet.
                </div>
              ) : (
                <div className={`grid gap-2 ${isPhone ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  {recentTabs.map((tabId) => {
                    const meta = APP_APPS.find((a) => a.id === tabId);
                    if (!meta) return null;
                    const Icon = meta.Icon;
                    const isCurrent = tabId === activeTab;
                    return (
                      <button
                        key={tabId}
                        type="button"
                        onClick={() => onSelectApp(tabId)}
                        className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          isCurrent
                            ? 'bg-amber-500/15 border-amber-400/60 text-white'
                            : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${meta.color}`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{meta.label}</div>
                          <div className="text-[10px] text-slate-400">
                            {isCurrent ? 'Active module' : 'Tap to open'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {screenView === 'app' && (
            <div className="px-3 py-2.5 flex flex-col gap-2">
              {children}
            </div>
          )}
        </div>

        {/* Classic Android 3-Button Navigation Bar */}
        <div className="flex items-center justify-around h-9 bg-[#070a11] border-t border-white/10 shrink-0">
          <button
            type="button"
            onClick={onBack}
            className="flex-1 h-full flex items-center justify-center text-slate-300 hover:text-amber-300 hover:bg-white/5 transition-colors cursor-pointer"
            title="Back"
            aria-label="Android Back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onScreenViewChange(screenView === 'home' ? 'app' : 'home')}
            className={`flex-1 h-full flex items-center justify-center transition-colors cursor-pointer ${
              screenView === 'home'
                ? 'text-amber-300 bg-white/8'
                : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'
            }`}
            title="Home — DMX App Grid"
            aria-label="Android Home"
          >
            <Circle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onScreenViewChange(screenView === 'recents' ? 'app' : 'recents')}
            className={`flex-1 h-full flex items-center justify-center transition-colors cursor-pointer ${
              screenView === 'recents'
                ? 'text-amber-300 bg-white/8'
                : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'
            }`}
            title="Recents — Switch Console Screen"
            aria-label="Android Recents"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tactile Right-Edge Hardware Buttons (Master Dimmer +/- & Blackout Power) */}
      <div className="flex flex-col justify-center gap-2 -ml-[2px] pt-6">
        <button
          type="button"
          onClick={() => onAdjustMasterDimmer(0.05)}
          className="w-2.5 h-10 rounded-r-md bg-[#2b3446] hover:bg-amber-400 border border-l-0 border-white/15 flex items-center justify-center cursor-pointer transition-colors"
          title="Volume Up: Master Dimmer +5%"
          aria-label="Master Dimmer plus 5 percent"
        >
          <Plus className="w-2 h-2 text-slate-900 opacity-70" />
        </button>
        <button
          type="button"
          onClick={() => onAdjustMasterDimmer(-0.05)}
          className="w-2.5 h-10 rounded-r-md bg-[#2b3446] hover:bg-amber-400 border border-l-0 border-white/15 flex items-center justify-center cursor-pointer transition-colors"
          title="Volume Down: Master Dimmer -5%"
          aria-label="Master Dimmer minus 5 percent"
        >
          <Minus className="w-2 h-2 text-slate-900 opacity-70" />
        </button>
        <button
          type="button"
          onClick={onToggleBlackout}
          className={`w-2.5 h-7 mt-2 rounded-r-md border border-l-0 border-white/15 cursor-pointer transition-colors ${
            state.blackout ? 'bg-red-500' : 'bg-[#2b3446] hover:bg-red-400'
          }`}
          title="Power button: Toggle Blackout"
          aria-label="Power Blackout toggle"
        />
      </div>
    </div>
  );
};
