export type MovementPattern =
  | 'fan'
  | 'sweep'
  | 'cross'
  | 'wave'
  | 'circle'
  | 'chase'
  | 'random'
  | 'mirror'
  | 'v-wave'
  | 'split-ud'
  | 'still'
  | 'nod'
  | 'figure8'
  | 'sky'
  | 'scissor'
  | 'pinch'
  | 'burst'
  | 'windmill'
  | 'spiral'
  | 'ripple'
  | 'waterfall'
  | 'heartbeat'
  | 'alternating'
  | 'wing-flap'
  | 'horizon'
  | 'pyramid'
  | 'tornado'
  | 'staccato'
  | 'matrix'
  | 'prism-fan'
  | 'crowd-sweep'
  | 'finale'
  | 'manual'
  | 'double-x'
  | 'crown-fan'
  | 'spider-web'
  | 'x-still'
  | 'side-face'
  | 'royal-wave'
  | 'v-still'
  | 'zigzag'
  | 'helix'
  | 'split-level'
  | 'sky-cross'
  | 'up-still'
  | 'swirl'
  | 'diamond'
  | 'vip-salute'
  | 'pulse-fan'
  | 'spiral-vortex'
  | 'crisscross-fan'
  | 'lissajous'
  | 'starburst'
  | 'double-helix'
  | 'prism-tunnel';

export type ColorFxMode = 'static' | 'rainbow' | 'rgb-cycle' | 'fire';

export type StrobeChaseMode = 'flash' | 'wave' | 'center' | 'alt' | 'random' | 'staccato' | 'sweep' | 'bounce';

export type StrobeColorMode =
  | 'solid'
  | 'dual'
  | 'rainbow'
  | 'rgb-cycle'
  | 'police'
  | 'split-rg'
  | 'split-cm'
  | 'fire';

export type StrobeLetterSeq =
  | 'off'
  | 'abcd'
  | 'dcba'
  | 'bounce'
  | 'ab-cd'
  | 'ac-bd'
  | 'ad-bc'
  | 'fill-lr'
  | 'fill-rl'
  | 'expand'
  | 'random';

export type StrobeWaveShape = 'sine' | 'pulse' | 'knight' | 'split-out' | 'split-in' | 'double';

export type StrobeWaveDirection = 'left-right' | 'right-left' | 'pingpong';

export type WaveBarPattern =
  | 'center-out'
  | 'center-in'
  | 'sweep'
  | 'pingpong'
  | 'sine'
  | 'checker'
  | 'pulse'
  | 'random';

export type TouchFxId =
  | 'none'
  | 'solid-flash'
  | 'strobe'
  | 'updown'
  | 'downup'
  | 'layers'
  | 'leftright'
  | 'rightleft'
  | 'side'
  | 'center'
  | 'edge'
  | 'alt'
  | 'chase'
  | 'burst'
  | 'sparkle'
  | 'spiral'
  | 'twinkle'
  | 'bounce'
  | 'heartbeat'
  | 'wave-dim'
  | 'matrix-scan'
  | 'diamond-pulse'
  | 'laser-rain'
  | 'double-flash'
  | 'snake'
  | 'cascade'
  | 'pyramid'
  | 'super-nova'
  | 'spider-legs'
  | 'royal-crown'
  | 'shockwave'
  | 'thunder';

export type FixtureGroupFilter =
  | 'all'
  | 'center'
  | 'wings'
  | 'top'
  | 'inverted'
  | 'lower';

export type BeamStyleMode = 'standard' | 'laser' | 'wash' | 'anamorphic';

export type CameraPresetId =
  | 'frontTruck'
  | 'stageClose'
  | 'sideAngle'
  | 'birdsEye'
  | 'djBooth';

export type EnvironmentMode = 'day' | 'dusk' | 'night';

export type AudioStyle = 'edm' | 'hardstyle' | 'bollywood' | 'techno';

export type ConsoleTab =
  | 'unified'
  | 'live'
  | 'movers'
  | 'sharpy-dmx'
  | 'dmx-patch'
  | 'image-divide'
  | 'color'
  | 'strobes'
  | 'sequencer'
  | 'director'
  | 'midi'
  | 'audio'
  | 'rig';

export interface ColorPalette {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  fxMode: ColorFxMode;
  swatch: string; // CSS background for crisp swatch buttons
}

export interface MovementProgramMeta {
  id: MovementPattern;
  label: string;
  category: 'Core' | 'Symmetry' | 'Pulse' | 'Show';
}

export interface LightingState {
  // Master output
  masterDimmer: number; // 0..1
  blackout: boolean;
  autoShow: boolean;

  // Colors
  paletteId: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  colorFxMode: ColorFxMode;

  // Moving heads (60 total: 5 rows x 12 cols)
  fixtureGroup: FixtureGroupFilter;
  movementPattern: MovementPattern;
  movementSpeed: number; // 0.1..2
  movementIntensity: number; // 0.15..1.5 amplitude multiplier
  phaseSpread: number; // 0..1
  beamZoom: number; // 0..1 (0 tight sharpy, 1 wide wash)
  beamStyle: BeamStyleMode;
  manualPan: number; // -1..1
  manualTilt: number; // -1..1
  moverDimmer: number; // 0..1

  // 12-Panel LED Matrix Strobe Bar
  strobeRate: number; // 0..1 (0 = ambient/wave, >0 continuous chase/strobe)
  strobeChaseMode: StrobeChaseMode;
  strobeBrightness: number; // 0..1
  strobeColor: string;
  strobeColorMode: StrobeColorMode;
  strobeWaveEnabled: boolean;
  strobeWaveShape: StrobeWaveShape;
  strobeWaveDirection: StrobeWaveDirection;
  strobeWaveSpeed: number; // 0.2..4.0
  strobeWaveWidth: number; // 0.8..5.0 panels
  strobeWavePhase: number; // 0..1
  strobeBankMask: number; // 4-bit mask: bit0=A (0..2), bit1=B (3..5), bit2=C (6..8), bit3=D (9..11)
  strobeLetterSeq: StrobeLetterSeq;

  // 19 Wave LED Bars
  redWaveIntensity: number; // 0..1
  redWaveSpeed: number; // 0.2..2
  redWavePattern: WaveBarPattern;
  redWaveColor: string;
  redWaveColorMode: StrobeColorMode;

  // Touch Deck 31-program Matrix FX
  touchDeckFx: TouchFxId;

  // Atmosphere & Mechanics
  hazeDensity: number; // 0..1 volumetric haze generator output
  fogDensity: number; // 0..1 stage floor & ambient atmospheric fog density
  smokeDensity: number; // 0..1 continuous heavy concert smoke generator output
  hazeDriftSpeed: number; // 0..2 haze generator fan / airflow drift speed
  hazeBeamBoost: number; // 0.5..2.0 beam scattering boost through haze
  wingFold: number; // 0 = unfolded flat, 1 = folded for road transport
  environmentMode: EnvironmentMode;
  cameraAutoRotate: boolean;
  cameraAutoRotateSpeed: number; // 0.2..4.0

  // Individual Effect / Fixture Bank Toggles
  enableMovers: boolean;
  enableBlueEye: boolean;
  enableStrobes: boolean;
  enableRedWaves: boolean;
  enableRearPods: boolean;
  showFloorPools: boolean;
  showBeams: boolean;
  showEnvironment: boolean;
  showStreetLamps: boolean;

  // Audio / BPM sync (90..180 BPM)
  bpm: number;
  audioReactivity: number; // 0..1
  audioStyle: AudioStyle;

  // Active cue tracking
  activeCueId: string | null;
}

export interface MomentaryFx {
  blinder: boolean;
  strobeBurst: boolean;
  dropBurst: boolean;
  co2Jets: boolean;
  sparks: boolean;
  confetti: boolean;
}

export interface ShowCue {
  id: string;
  name: string;
  description: string;
  accent: string;
  patch: Partial<LightingState>;
}

export interface AudioMetrics {
  bass: number; // 0..1
  mid: number; // 0..1
  high: number; // 0..1
  energy: number; // 0..1
  beatPhase: number; // 0..1
  beatPulse: number; // 0..1 sharp transient decay on quarter note
  barPhase: number; // 0..1 over 4 beats
  beatCount: number;
  isPlayingSynth: boolean;
  isMicActive: boolean;
  isTrackPlaying: boolean;
  trackName: string | null;
  trackTime: number;
  trackDuration: number;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export type ChaseDirection = 'forward' | 'reverse' | 'pingpong' | 'random';

export interface ChaseStep {
  id: string;
  enabled: boolean;
  color: string;
  pattern: MovementPattern;
  dimmer: number; // 0..1
  strobe: boolean;
  redWave: boolean;
}

export interface ChaseBank {
  id: string;
  name: string;
  direction: ChaseDirection;
  speedMult: number; // steps per beat: 0.25, 0.5, 1, 2, 4
  steps: ChaseStep[];
}

export interface SequencerState {
  playing: boolean;
  activeBankId: string;
  currentStepIndex: number;
  pingPongDir: 1 | -1;
  banks: ChaseBank[];
}

export type MidiMessageType = 'cc' | 'note';

export type MidiTargetId =
  | 'masterDimmer'
  | 'moverDimmer'
  | 'movementSpeed'
  | 'movementIntensity'
  | 'beamZoom'
  | 'manualPan'
  | 'manualTilt'
  | 'strobeRate'
  | 'strobeBrightness'
  | 'redWaveIntensity'
  | 'fogDensity'
  | 'hazeDensity'
  | 'smokeDensity'
  | 'hazeBeamBoost'
  | 'bpm'
  | 'blackout'
  | 'autoShow'
  | 'blinder'
  | 'strobeBurst'
  | 'dropBurst'
  | 'co2Jets'
  | 'sparks'
  | 'confetti'
  | 'sequencerPlay'
  | 'sequencerStep'
  | 'cue1'
  | 'cue2'
  | 'cue3'
  | 'cue4'
  | 'cue5'
  | 'cue6';

export interface MidiMapping {
  targetId: MidiTargetId;
  type: MidiMessageType;
  channel: number; // 0..15 or -1 for any channel
  number: number; // 0..127
}

export interface MidiTargetMeta {
  id: MidiTargetId;
  label: string;
  category: 'Faders' | 'FX Triggers' | 'Transport & Cues';
  kind: 'continuous' | 'momentary' | 'toggle' | 'trigger';
}

export interface MidiDeviceInfo {
  id: string;
  name: string;
  manufacturer: string;
  state: string;
}

export interface MidiActivityEvent {
  type: MidiMessageType;
  channel: number;
  number: number;
  value: number;
  deviceName: string;
  timestamp: number;
}
export type DirectorPhase = 'intro' | 'build' | 'drop' | 'breakdown';

export type DirectorStyle = 'balanced' | 'festival' | 'chill' | 'chaos';

export type DirectorOrder = 'sequential' | 'shuffle' | 'energy';

export type DirectorPhraseBeats = 4 | 8 | 16 | 32;

export interface DirectorConfig {
  style: DirectorStyle;
  phraseBeats: DirectorPhraseBeats;
  order: DirectorOrder;
  cycleCues: boolean;
  cycleChases: boolean;
  cycleStrobeWaves: boolean;
  cycleAtmosphere: boolean;
  cycleCameras: boolean;
  triggerDrops: boolean;
}

export interface DirectorState {
  config: DirectorConfig;
  phase: DirectorPhase;
  activeSource: 'cue' | 'chase';
  beatInPhrase: number;
  transitionCount: number;
  lastCueIndex: number;
  lastChaseIndex: number;
  lastCameraIndex: number;
  lastAtmosphereIndex: number;
  lastWaveIndex: number;
  lastTransitionLabel: string;
  lastDropFx: keyof MomentaryFx | null;
}

export type DmxChannelMode = 4 | 8 | 12 | 16;

export interface DmxChannelMap {
  dimmer: number;
  pan: number;
  tilt: number;
  zoom: number;
  strobe: number;
  color: number;
  speed: number;
  gobo: number;
}

export interface DmxFixturePatch {
  id: string;
  fixtureNumber: number; // 1..60
  rowIndex: number; // 0 = Row 6 bottom .. 4 = Row 1 top
  colIndex: number; // 0..11 left to right
  name: string;
  universe: number; // 1..4
  startAddress: number; // 1..512
  channelMode: DmxChannelMode;
  channelMap: DmxChannelMap;
  invertPan: boolean;
  invertTilt: boolean;
  enabled: boolean;
}

