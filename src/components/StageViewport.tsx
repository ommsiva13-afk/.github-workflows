import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { computeAtmosphereMetrics } from '../engine/atmosphere';
import { AudioEngine } from '../engine/audioEngine';
import { getFixtureIndex } from '../engine/dmxPatch';
import { ImageDivisionState, sampleCellForMover } from '../engine/imageDivision';
import { CAMERA_PRESETS } from '../engine/presets';
import {
  computeMoverTarget,
  computeRedWaveBarIntensity,
  computeStrobePanelIntensity,
  isFixtureInGroup,
  MoverPose,
} from '../engine/showEngine';
import {
  FIRE_STOPS,
  POLICE_BLUE,
  POLICE_RED,
  RGB_CYCLE_COLORS,
  SPLIT_CYAN,
  SPLIT_GREEN,
  SPLIT_MAGENTA,
  SPLIT_RED,
} from '../engine/strobeColor';
import { computeStrobeLetterMask, getBankIndexForPanel } from '../engine/strobeLetter';
import { computeTouchFxLevel } from '../engine/touchDeckFx';
import {
  AudioMetrics,
  CameraPresetId,
  DmxFixturePatch,
  EnvironmentMode,
  LightingState,
  MomentaryFx,
} from '../engine/types';
import { buildLightingFixtures } from '../scene/fixtures';
import { buildStageRig } from '../scene/stageRig';

interface StageViewportProps {
  lightingStateRef: React.MutableRefObject<LightingState>;
  momentaryFxRef: React.MutableRefObject<MomentaryFx>;
  audioEngineRef: React.MutableRefObject<AudioEngine>;
  dmxPatchesRef: React.MutableRefObject<DmxFixturePatch[]>;
  imageDivisionRef: React.MutableRefObject<ImageDivisionState>;
  cameraPresetId: CameraPresetId;
  cameraRequestNonce: number;
  onAudioMetrics: (metrics: AudioMetrics) => void;
  onAutoBeatTick: (beatCount: number, energy: number, bass: number) => void;
}

// Pre-allocated math helpers (Zero GC inside render loop)
const _origin = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _dummyMat = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _primaryCol = new THREE.Color();
const _secondaryCol = new THREE.Color();
const _accentCol = new THREE.Color();
const _poolCol = new THREE.Color();
const _strobeCol = new THREE.Color();
const _smokeCol = new THREE.Color();
const _smokeBaseNight = new THREE.Color('#b6c2d4');
const _smokeBaseDay = new THREE.Color('#e2e8f0');
const _white = new THREE.Color(0xffffff);
const _duskBg = new THREE.Color('#d2c5c3');
const _nightBg = new THREE.Color('#070b14');
const _dayBg = new THREE.Color('#bae6fd');
const _duskHemiSky = new THREE.Color('#9ec4ea');
const _duskHemiGround = new THREE.Color('#6b4a2e');
const _dayHemiSky = new THREE.Color('#bae6fd');
const _dayHemiGround = new THREE.Color('#94a3b8');
const _defaultHemiSky = new THREE.Color('#94a3b8');
const _defaultHemiGround = new THREE.Color('#1e293b');
const _duskKeyCol = new THREE.Color('#ffd9ad');
const _dayKeyCol = new THREE.Color('#fff9ed');
const _nightKeyCol = new THREE.Color('#fff2db');
const _duskRimCol = new THREE.Color('#8ec0f2');
const _nightRimCol = new THREE.Color('#60a5fa');
const _redWaveCol = new THREE.Color('#ff1c31');
const _policeRed = new THREE.Color(POLICE_RED);
const _policeBlue = new THREE.Color(POLICE_BLUE);
const _splitRed = new THREE.Color(SPLIT_RED);
const _splitGreen = new THREE.Color(SPLIT_GREEN);
const _splitCyan = new THREE.Color(SPLIT_CYAN);
const _splitMagenta = new THREE.Color(SPLIT_MAGENTA);
const _fireRed = new THREE.Color(FIRE_STOPS[0]);
const _fireOrange = new THREE.Color(FIRE_STOPS[1]);
const _fireWhite = new THREE.Color(FIRE_STOPS[2]);
const _rgbCycleCols = RGB_CYCLE_COLORS.map((hex) => new THREE.Color(hex));
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _pose: MoverPose = {
  pan: 0,
  tilt: 0,
  dimmer: 0,
  zoom: 0.24,
  color: new THREE.Color(),
};

export const StageViewport: React.FC<StageViewportProps> = ({
  lightingStateRef,
  momentaryFxRef,
  audioEngineRef,
  dmxPatchesRef,
  imageDivisionRef,
  cameraPresetId,
  cameraRequestNonce,
  onAudioMetrics,
  onAutoBeatTick,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const flashOverlayRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const cameraGoalRef = useRef<{
    active: boolean;
    presetId: CameraPresetId;
    fov: number;
  }>({
    active: false,
    presetId: cameraPresetId,
    fov: CAMERA_PRESETS[0].fov,
  });

  const onAudioMetricsRef = useRef(onAudioMetrics);
  onAudioMetricsRef.current = onAudioMetrics;
  const onAutoBeatTickRef = useRef(onAutoBeatTick);
  onAutoBeatTickRef.current = onAutoBeatTick;

  // Trigger smooth camera glide whenever preset or nonce changes
  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === cameraPresetId) ?? CAMERA_PRESETS[0];
    cameraGoalRef.current = {
      active: cameraRequestNonce > 0,
      presetId: preset.id,
      fov: preset.fov,
    };
  }, [cameraPresetId, cameraRequestNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader / llvmpipe) strictly for rendering cost & frame pacing
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = _duskBg.clone();
    const fog = new THREE.FogExp2('#c9b8b4', 0.006);
    scene.fog = fog;

    const initialPreset = CAMERA_PRESETS[0];
    const camera = new THREE.PerspectiveCamera(initialPreset.fov, width / height, 0.1, 140);
    camera.position.set(...initialPreset.position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Zero-dependency procedural studio environment reflections so chrome truss gleams!
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();

    // Balanced 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight('#94a3b8', '#1e293b', 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff2db', 1.25);
    keyLight.position.set(8, 13, 12);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#60a5fa', 0.62);
    rimLight.position.set(-10, 9, -10);
    scene.add(rimLight);

    // Build MOY ANNA PRADY Light Truck + 72-fixture array
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const stageRig = buildStageRig(maxAniso);
    scene.add(stageRig.group);

    const fixtures = buildLightingFixtures(
      stageRig.group,
      stageRig.leftWingPivot,
      stageRig.rightWingPivot,
      maxAniso
    );
    scene.add(fixtures.group);

    // OrbitControls — cancel scripted preset glide when user manually drags
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 32;
    controls.minPolarAngle = 0.1;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.update();

    const onControlStart = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Loop variables
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsedTime = 0;
    let lastHudPush = 0;
    let lastAutoBeat = -1;
    let currentWingFold = 0;
    let currentEnv: EnvironmentMode = 'night';
    let co2Smooth = 0;
    let sparkSmooth = 0;
    let confettiSmooth = 0;
    let blinderSmooth = 0;
    let dropBurstPhase = 0;
    let dropFlashSmooth = 0;
    let smokeSmooth = 0;
    let strobePhase = 0;
    const freqBinBuffer = new Uint8Array(stageRig.visBarMeshes.length);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyEnvironmentMode(mode: EnvironmentMode) {
      currentEnv = mode;
      const isDay = mode === 'day';
      const isDusk = mode === 'dusk';

      scene.background = isDay ? _dayBg : isDusk ? _duskBg : _nightBg;
      fog.color.copy(isDay ? _dayBg : isDusk ? _duskBg : _nightBg);

      const showEnv = lightingStateRef.current.showEnvironment;
      const showLamps = lightingStateRef.current.showStreetLamps;
      stageRig.duskEnv.group.visible = isDusk && showEnv;
      stageRig.dayEnvGroup.visible = isDay && showEnv;
      stageRig.nightEnvGroup.visible = !isDay && !isDusk && showEnv;
      stageRig.roadMesh.visible = !isDay && !isDusk && showEnv;
      stageRig.streetLampsGroup.visible = !isDay && !isDusk && showEnv && showLamps;
      stageRig.studioFloorMesh.visible = isDay;

      if (isDusk) {
        scene.environmentIntensity = 1.02;
        hemiLight.color.copy(_duskHemiSky);
        hemiLight.groundColor.copy(_duskHemiGround);
        hemiLight.intensity = 1.08;
        keyLight.color.copy(_duskKeyCol);
        keyLight.intensity = 1.65;
        rimLight.color.copy(_duskRimCol);
        rimLight.intensity = 0.96;
        renderer.toneMappingExposure = 1.06;
      } else if (isDay) {
        scene.environmentIntensity = 1.2;
        hemiLight.color.copy(_dayHemiSky);
        hemiLight.groundColor.copy(_dayHemiGround);
        hemiLight.intensity = 1.35;
        keyLight.color.copy(_dayKeyCol);
        keyLight.intensity = 2.05;
        rimLight.color.copy(_nightRimCol);
        rimLight.intensity = 0.72;
        renderer.toneMappingExposure = 1.04;
      } else {
        scene.environmentIntensity = 0.65;
        hemiLight.color.copy(_defaultHemiSky);
        hemiLight.groundColor.copy(_defaultHemiGround);
        hemiLight.intensity = 0.72;
        keyLight.color.copy(_nightKeyCol);
        keyLight.intensity = 1.25;
        rimLight.color.copy(_nightRimCol);
        rimLight.intensity = 0.62;
        renderer.toneMappingExposure = 1.12;
      }
    }

    applyEnvironmentMode(lightingStateRef.current.environmentMode);

    function tick() {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsedTime += dt;

      const state = lightingStateRef.current;
      const fx = momentaryFxRef.current;

      if (state.environmentMode !== currentEnv) {
        applyEnvironmentMode(state.environmentMode);
      }

      const audio = audioEngineRef.current.update(dt, state.audioReactivity);
      if (now - lastHudPush > 80) {
        lastHudPush = now;
        onAudioMetricsRef.current(audio);
      }

      // Automated Show Director beat-synced hook
      if (state.autoShow) {
        if (audio.beatCount !== lastAutoBeat) {
          lastAutoBeat = audio.beatCount;
          if (audio.beatCount > 0) {
            onAutoBeatTickRef.current(audio.beatCount, audio.energy, audio.bass);
          }
        }
      } else {
        lastAutoBeat = -1;
      }

      // Smoothly fold/unfold left & right chrome truss wings (0 = flat photo, 1 = 88 deg folded forward)
      currentWingFold = THREE.MathUtils.damp(currentWingFold, state.wingFold, 5.5, dt);
      const foldRad = currentWingFold * (Math.PI * 0.49);
      stageRig.leftWingPivot.rotation.y = -foldRad;
      stageRig.rightWingPivot.rotation.y = foldRad;

      // Smooth damped camera preset transitions
      const goal = cameraGoalRef.current;
      if (goal.active) {
        const preset = CAMERA_PRESETS.find((p) => p.id === goal.presetId) ?? CAMERA_PRESETS[0];
        _camGoalPos.set(...preset.position);
        _camGoalTarget.set(...preset.target);
        const dampK = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(_camGoalPos, dampK);
        controls.target.lerp(_camGoalTarget, dampK);
        if (Math.abs(camera.fov - preset.fov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, preset.fov, dampK);
          camera.updateProjectionMatrix();
        }
        if (
          camera.position.distanceTo(_camGoalPos) < 0.04 &&
          controls.target.distanceTo(_camGoalTarget) < 0.04
        ) {
          camera.position.copy(_camGoalPos);
          controls.target.copy(_camGoalTarget);
          goal.active = false;
        }
      }
      controls.autoRotate = state.cameraAutoRotate && !goal.active;
      controls.autoRotateSpeed = state.cameraAutoRotateSpeed;
      controls.update(dt);

      const master = state.blackout ? 0 : state.masterDimmer;
      _primaryCol.set(state.primaryColor);
      _secondaryCol.set(state.secondaryColor);
      _accentCol.set(state.accentColor);

      // Strobe gating
      const strobeActive =
        fx.strobeBurst || fx.dropBurst || (!state.blackout && state.strobeRate > 0.02);
      const strobeHz = fx.dropBurst ? 16 : fx.strobeBurst ? 18 : 3 + state.strobeRate * 17;
      let strobeGate = 0;
      if (strobeActive && (state.enableStrobes || fx.dropBurst)) {
        strobePhase += dt * strobeHz;
        strobeGate = Math.sin(strobePhase * Math.PI * 2) > 0.1 ? 1 : 0;
      }

      // Audience-facing blinding strobe flash burst (intense 16 Hz pure-white DJ drop highlight)
      let dropBurstPeak = 0;
      if (fx.dropBurst) {
        dropBurstPhase += dt * 16;
        const pulseWave = Math.sin(dropBurstPhase * Math.PI * 2);
        dropBurstPeak = pulseWave > -0.15 ? 1 : 0;
      } else {
        dropBurstPhase = 0;
      }
      dropFlashSmooth = THREE.MathUtils.damp(
        dropFlashSmooth,
        dropBurstPeak,
        dropBurstPeak ? 42 : 16,
        dt
      );
      if (flashOverlayRef.current) {
        const overlayOpacity = dropFlashSmooth * 0.38;
        flashOverlayRef.current.style.opacity =
          overlayOpacity > 0.01 ? overlayOpacity.toFixed(3) : '0';
      }

      // Momentary blinder flash smooth decay
      const blinderTarget = fx.blinder ? 1 : 0;
      blinderSmooth = THREE.MathUtils.damp(blinderSmooth, blinderTarget, blinderTarget ? 28 : 9, dt);
      const effectiveBlinder = Math.max(blinderSmooth, dropFlashSmooth);

      const isDay = currentEnv === 'day';
      const isDusk = currentEnv === 'dusk';
      const atmo = computeAtmosphereMetrics(
        {
          hazeDensity: state.hazeDensity,
          fogDensity: state.fogDensity,
          smokeDensity: state.smokeDensity,
          hazeDriftSpeed: state.hazeDriftSpeed,
          hazeBeamBoost: state.hazeBeamBoost,
        },
        currentEnv
      );
      fog.density = atmo.fogExpDensity;
      fixtures.hazeMaterial.visible = !isDay && atmo.hazeParticleOpacity > 0.005;
      fixtures.hazeMaterial.opacity = atmo.hazeParticleOpacity;
      fixtures.hazeMaterial.size = atmo.hazeParticleSize;
      fixtures.hazeParticles.rotation.y += atmo.particleDriftSpeed * dt;
      fixtures.hazeMaterial.color.copy(_primaryCol).lerp(_white, 0.56);

      fixtures.fogMistMaterial.visible = atmo.fogMistOpacity > 0.005;
      fixtures.fogMistMaterial.opacity = atmo.fogMistOpacity;
      fixtures.fogMistMaterial.size = atmo.fogMistSize;
      fixtures.fogMistParticles.rotation.y -= atmo.mistDriftSpeed * dt;
      if (isDay) {
        fixtures.fogMistMaterial.color.copy(_white);
      } else {
        fixtures.fogMistMaterial.color.copy(_primaryCol).lerp(_white, 0.72);
      }

      // --- Continuous Heavy Concert Smoke Generator Plume ---
      smokeSmooth = THREE.MathUtils.damp(smokeSmooth, state.smokeDensity, state.smokeDensity > smokeSmooth ? 2.4 : 1.1, dt);
      const sg = fixtures.smokeGenerator;
      const showSmoke = smokeSmooth > 0.015;
      sg.material.visible = showSmoke;
      if (showSmoke) {
        sg.material.opacity = atmo.smokeOpacity * (state.blackout ? 0.38 : 1);
        sg.material.size = atmo.smokeSize;
        if (isDay) {
          _smokeCol.copy(_smokeBaseDay);
        } else if (blinderSmooth > 0.35) {
          _smokeCol.copy(_white);
        } else {
          _smokeCol.copy(_smokeBaseNight).lerp(_primaryCol, state.blackout ? 0.05 : 0.28 + audio.beatPulse * 0.08);
        }
        sg.material.color.copy(_smokeCol);

        const activeBudget = Math.max(18, Math.floor(sg.count * (0.2 + smokeSmooth * 0.8)));
        const pos = sg.positions;
        const vel = sg.velocities;
        const rise = atmo.smokeRiseSpeed;
        const spread = atmo.smokeSpread;
        const driftScale = 0.5 + state.hazeDriftSpeed * 0.7;

        for (let i = 0; i < sg.count; i++) {
          const idx = i * 3;
          sg.ages[i] += dt;
          if (sg.ages[i] >= sg.lives[i]) {
            if (i < activeBudget && state.smokeDensity > 0.01) {
              sg.ages[i] = 0;
              sg.lives[i] = 3.2 + Math.random() * 2.8;
              const origin = sg.origins[i];
              if (origin === 0) {
                pos[idx] = -3.35 + (Math.random() - 0.5) * 0.35;
                pos[idx + 1] = 0.22 + Math.random() * 0.2;
                pos[idx + 2] = 0.92 + Math.random() * 0.25;
                vel[idx] = (-0.95 + Math.random() * 1.15) * spread * 0.5;
                vel[idx + 1] = (0.32 + Math.random() * 0.65) * rise;
                vel[idx + 2] = (1.1 + Math.random() * 1.4) * driftScale;
              } else if (origin === 1) {
                pos[idx] = 3.35 + (Math.random() - 0.5) * 0.35;
                pos[idx + 1] = 0.22 + Math.random() * 0.2;
                pos[idx + 2] = 0.92 + Math.random() * 0.25;
                vel[idx] = (-0.2 + Math.random() * 1.15) * spread * 0.5;
                vel[idx + 1] = (0.32 + Math.random() * 0.65) * rise;
                vel[idx + 2] = (1.1 + Math.random() * 1.4) * driftScale;
              } else {
                pos[idx] = (Math.random() - 0.5) * 4.8;
                pos[idx + 1] = 0.16 + Math.random() * 0.22;
                pos[idx + 2] = 0.72 + Math.random() * 0.65;
                vel[idx] = (Math.random() - 0.5) * spread * 0.7;
                vel[idx + 1] = (0.18 + Math.random() * 0.45) * rise;
                vel[idx + 2] = (0.85 + Math.random() * 1.15) * driftScale;
              }
            } else {
              pos[idx + 1] = -25;
            }
          } else if (pos[idx + 1] > -10) {
            const curlX = Math.sin(elapsedTime * 0.85 + i * 0.41) * 0.55 * driftScale;
            const curlZ = Math.cos(elapsedTime * 0.65 + i * 0.29) * 0.28 * driftScale;
            // Gentle drag + low-rolling expansion across the concert stage
            vel[idx] *= 1 - Math.min(0.4, dt * 0.35);
            vel[idx + 2] *= 1 - Math.min(0.35, dt * 0.28);
            pos[idx] += (vel[idx] + curlX) * dt;
            pos[idx + 1] += vel[idx + 1] * dt;
            pos[idx + 2] += (vel[idx + 2] + curlZ) * dt;
            // Keep smoke billowing softly above the asphalt floor
            if (pos[idx + 1] < 0.18) pos[idx + 1] = 0.18;
          }
        }
        (sg.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }

      // Update truck headlights & taillights
      for (const tl of stageRig.taillightMats) {
        tl.emissiveIntensity = state.blackout ? 0.25 : 0.85 + audio.beatPulse * 0.55;
      }
      for (const hl of stageRig.headlightMats) {
        hl.emissiveIntensity = isDay ? 0.45 : 1.5;
      }

      // Update Stani Pro Audio subwoofer bass excursion & glowing LED trim
      _redWaveCol.set(state.redWaveColor);
      const bassPunch = state.blackout ? 0 : audio.bass * state.audioReactivity;
      for (let i = 0; i < stageRig.subAccentMats.length; i++) {
        const subMat = stageRig.subAccentMats[i];
        subMat.emissive.copy(effectiveBlinder > 0.3 ? _white : _redWaveCol);
        subMat.emissiveIntensity = state.blackout && dropFlashSmooth < 0.05
          ? 0.08
          : (0.45 + bassPunch * 1.9 + blinderSmooth * 1.4) * state.masterDimmer +
            dropFlashSmooth * 3.4;
      }
      const coneScale = 1 + bassPunch * 0.055;
      for (let i = 0; i < stageRig.subWooferMeshes.length; i++) {
        stageRig.subWooferMeshes[i].scale.set(coneScale, coneScale, 1 + bassPunch * 0.18);
      }

      // Update 4 rear bumper LED accent pods
      for (let i = 0; i < stageRig.bumperPodMats.length; i++) {
        const podMat = stageRig.bumperPodMats[i];
        if (!state.enableRearPods || (state.blackout && dropFlashSmooth < 0.05)) {
          podMat.emissiveIntensity = 0;
        } else {
          const chase = strobeActive
            ? (Math.floor(elapsedTime * 16 + i) % 2 === 0 ? 1.8 : 0.1)
            : 0.35 + audio.beatPulse * 0.95 * state.audioReactivity + blinderSmooth * 1.6;
          podMat.emissive.copy(effectiveBlinder > 0.3 ? _white : i % 2 === 0 ? _primaryCol : _white);
          podMat.emissiveIntensity = master * chase + dropFlashSmooth * 3.8;
        }
      }

      // Update shared Blue-Eye halo ring visibility & pulse intensity
      if (fixtures.movers.length > 0) {
        const eyeMat = fixtures.movers[0].blueEyeMat;
        eyeMat.emissiveIntensity =
          state.enableBlueEye && !state.blackout
            ? (1.55 + audio.beatPulse * 1.15 * state.audioReactivity) * (isDay ? 0.8 : 1.0)
            : 0;
      }

      // --- Update ALL 60 Blue-Eye Sharpy Moving Heads (5 rows × 12 columns) ---
      const dampMove = 1 - Math.exp(-(6.8 + state.movementSpeed * 3.6) * dt);
      const dampColor = 1 - Math.exp(-8.5 * dt);
      const beamEnvScale = atmo.beamScatterScale;

      const imgDiv = imageDivisionRef.current;
      const useImgDiv = imgDiv.projectToRig && imgDiv.cells.length > 0;
      const imgBrightBlend = imgDiv.brightnessModulation;

      for (let i = 0; i < fixtures.movers.length; i++) {
        const m = fixtures.movers[i];
        const selected = isFixtureInGroup(m.colIndex, m.rowIndex, state.fixtureGroup);

        computeMoverTarget(
          _pose,
          m.colIndex,
          m.rowIndex,
          m.inverted,
          elapsedTime,
          state,
          audio,
          selected
        );

        if (useImgDiv) {
          const cell = sampleCellForMover(imgDiv.cells, imgDiv.cols, imgDiv.rows, m.rowIndex, m.colIndex);
          if (cell) {
            _pose.color.setRGB(cell.r / 255, cell.g / 255, cell.b / 255);
            const lumScale = 1 - imgBrightBlend + imgBrightBlend * (0.12 + cell.luminance * 0.88);
            _pose.dimmer *= lumScale;
          }
        }

        m.currentPan += (_pose.pan - m.currentPan) * dampMove;
        m.currentTilt += (_pose.tilt - m.currentTilt) * dampMove;
        m.currentZoom += (_pose.zoom - m.currentZoom) * dampColor;
        m.currentColor.lerp(_pose.color, dampColor);

        const patch = dmxPatchesRef.current[getFixtureIndex(m.rowIndex, m.colIndex)];
        const fixtureEnabled = patch ? patch.enabled : true;
        const touchFxMul =
          state.touchDeckFx !== 'none'
            ? computeTouchFxLevel(
                m.rowIndex,
                m.colIndex,
                elapsedTime,
                state.touchDeckFx,
                state.movementSpeed
              )
            : 1;
        const strobeMod = strobeActive && state.enableStrobes ? (strobeGate ? 1.25 : 0.1) : 1.0;
        const baseDim = state.touchDeckFx !== 'none' ? Math.max(_pose.dimmer, 0.95) * touchFxMul : _pose.dimmer;
        const dimTarget =
          state.enableMovers && fixtureEnabled && (!state.blackout || dropFlashSmooth > 0.05)
            ? baseDim * master * strobeMod + blinderSmooth * 0.55 + dropFlashSmooth * 0.95
            : 0;
        m.currentDimmer += (dimTarget - m.currentDimmer) * (1 - Math.exp(-18 * dt));

        // Mechanical pan/tilt application (accounts for inverted Row 4 rotated 180° around Z + DMX patch invert)
        const panSign = patch?.invertPan ? -1 : 1;
        const tiltSign = patch?.invertTilt ? -1 : 1;
        if (m.inverted) {
          m.panYoke.rotation.y = -m.currentPan * panSign;
          m.tiltHead.rotation.x = m.currentTilt * tiltSign;
        } else {
          m.panYoke.rotation.y = m.currentPan * panSign;
          m.tiltHead.rotation.x = -m.currentTilt * tiltSign;
        }

        // Beam cone width scales with beamStyle and zoom
        const style = state.beamStyle;
        const beamWidth = style === 'laser' ? 0.22 : style === 'wash' ? 1.6 : style === 'anamorphic' ? 1.5 : (0.42 + m.currentZoom * 1.15);
        const beamHeightScale = style === 'anamorphic' ? 0.35 : 1.0;
        m.beamMesh.scale.set(beamWidth, beamWidth, beamHeightScale);

        const showBeam = state.showBeams && m.currentDimmer > 0.015;
        m.beamMesh.visible = showBeam;
        if (showBeam) {
          m.beamMat.uniforms.uColor.value.copy(effectiveBlinder > 0.35 ? _white : m.currentColor);
          m.beamMat.uniforms.uIntensity.value = m.currentDimmer * beamEnvScale * 1.85;
          m.beamMat.uniforms.uHaze.value = atmo.shaderHazeUniform;
          m.beamMat.uniforms.uTime.value = elapsedTime * atmo.beamTimeScale;
        }

        m.blueEyeMesh.visible = state.enableBlueEye;
        m.lensMat.emissive.copy(effectiveBlinder > 0.35 ? _white : m.currentColor);
        m.lensMat.emissiveIntensity = Math.min(7.5, m.currentDimmer * 4.6 + dropFlashSmooth * 2.5);

        // Update instanced ground light pools on asphalt road (y = 0.018)
        if (state.showFloorPools && !isDay && m.currentDimmer > 0.05) {
          m.tiltHead.updateWorldMatrix(true, false);
          _origin.copy(m.lensOriginLocal).applyMatrix4(m.tiltHead.matrixWorld);
          _quat.setFromRotationMatrix(m.tiltHead.matrixWorld);
          _dir.set(0, 0, 1).applyQuaternion(_quat).normalize();

          if (_dir.y < -0.06) {
            const dist = (0.018 - _origin.y) / _dir.y;
            const px = _origin.x + _dir.x * dist;
            const pz = _origin.z + _dir.z * dist;
            if (dist > 0.8 && dist < 28 && Math.abs(px) < 24 && pz > -16 && pz < 32) {
              const s = (0.75 + m.currentZoom * 1.45) * Math.min(2.2, dist / 6.5);
              _dummyPos.set(px, 0.018, pz);
              _dummyScale.set(s, s, 1);
              _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
              fixtures.floorPoolInst.setMatrixAt(i, _dummyMat);
              _poolCol
                .copy(blinderSmooth > 0.35 ? _white : m.currentColor)
                .multiplyScalar(Math.min(0.65, m.currentDimmer * 0.42));
              fixtures.floorPoolInst.setColorAt(i, _poolCol);
              continue;
            }
          }
        }
        // Hide unused pool instance underground
        _dummyPos.set(0, -10, 0);
        _dummyScale.set(0, 0, 0);
        _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
        fixtures.floorPoolInst.setMatrixAt(i, _dummyMat);
      }
      fixtures.floorPoolInst.instanceMatrix.needsUpdate = true;
      if (fixtures.floorPoolInst.instanceColor) {
        fixtures.floorPoolInst.instanceColor.needsUpdate = true;
      }

      // --- Update ALL 12 Horizontal LED Matrix Strobe Panels (Row 2) ---
      _strobeCol.set(state.strobeColor);
      const strobeSpeed = Math.max(0.2, state.strobeWaveSpeed);
      const strobeDualFlip = Math.floor(elapsedTime * (1.5 + strobeSpeed * 1.4)) % 2;
      const strobeRgbIdx =
        Math.floor(elapsedTime * (2.4 + strobeSpeed * 1.6)) % _rgbCycleCols.length;
      const strobePolicePhase = Math.floor(elapsedTime * (4.5 + strobeSpeed * 2.5)) % 2;
      const strobeRainbowBase = elapsedTime * (0.28 + strobeSpeed * 0.25);
      const strobeLetterSeq = state.strobeLetterSeq ?? 'off';
      const strobeLetterMask = computeStrobeLetterMask(
        strobeLetterSeq,
        state.strobeBankMask,
        elapsedTime,
        state.strobeRate,
        strobeSpeed
      );

      for (let i = 0; i < fixtures.strobes.length; i++) {
        const st = fixtures.strobes[i];
        const rawStrobeInt = computeStrobePanelIntensity(
          st.colIndex,
          elapsedTime,
          state,
          audio,
          strobeGate,
          effectiveBlinder,
          strobeActive
        );
        const touchStrobeMul =
          state.touchDeckFx !== 'none'
            ? computeTouchFxLevel(
                4,
                st.colIndex,
                elapsedTime,
                state.touchDeckFx,
                state.movementSpeed
              )
            : 1;
        const bankIdx = getBankIndexForPanel(st.colIndex);
        const bankAllowed =
          effectiveBlinder > 0.25 || ((strobeLetterMask & (1 << bankIdx)) !== 0);
        const letterBoostedInt =
          strobeLetterSeq !== 'off' && !strobeActive && effectiveBlinder <= 0.25 && bankAllowed
            ? Math.max(rawStrobeInt, state.strobeBrightness * state.masterDimmer * 1.05)
            : rawStrobeInt;
        const intensity =
          (state.touchDeckFx !== 'none' && effectiveBlinder <= 0.25
            ? Math.max(letterBoostedInt, 0.92 * state.masterDimmer) * touchStrobeMul
            : letterBoostedInt) * (bankAllowed ? 1 : 0);
        if (effectiveBlinder > 0.25) {
          _poolCol.copy(_white);
        } else if (state.strobeColorMode === 'dual') {
          _poolCol.copy((st.colIndex + strobeDualFlip) % 2 === 0 ? _primaryCol : _secondaryCol);
        } else if (state.strobeColorMode === 'rainbow') {
          _poolCol.setHSL((st.colIndex / 12 + strobeRainbowBase) % 1, 1, 0.52);
        } else if (state.strobeColorMode === 'rgb-cycle') {
          _poolCol.copy(_rgbCycleCols[strobeRgbIdx]);
        } else if (state.strobeColorMode === 'police') {
          const isLeft = st.colIndex < 6;
          _poolCol.copy(
            (isLeft ? strobePolicePhase === 0 : strobePolicePhase === 1)
              ? _policeRed
              : _policeBlue
          );
        } else if (state.strobeColorMode === 'split-rg') {
          const splitFlip = Math.floor(elapsedTime * (1.6 + strobeSpeed * 1.5)) % 2;
          const isLeft = st.colIndex < 6;
          _poolCol.copy((isLeft ? splitFlip === 0 : splitFlip === 1) ? _splitRed : _splitGreen);
        } else if (state.strobeColorMode === 'split-cm') {
          const splitFlip = Math.floor(elapsedTime * (1.6 + strobeSpeed * 1.5)) % 2;
          const isLeft = st.colIndex < 6;
          _poolCol.copy((isLeft ? splitFlip === 0 : splitFlip === 1) ? _splitCyan : _splitMagenta);
        } else if (state.strobeColorMode === 'fire') {
          const flicker =
            0.5 +
            0.32 * Math.sin(elapsedTime * (8 + strobeSpeed * 5) + st.colIndex * 1.7) +
            0.18 * Math.sin(elapsedTime * (15 + strobeSpeed * 7) + st.colIndex * 3.1);
          if (flicker > 0.72) _poolCol.copy(_fireWhite);
          else if (flicker > 0.36) _poolCol.copy(_fireOrange);
          else _poolCol.copy(_fireRed);
        } else {
          _poolCol.copy(_strobeCol);
        }
        const finalStrobeInt = Math.max(intensity, dropFlashSmooth * 1.55);
        st.faceMat.emissive.copy(_poolCol);
        st.faceMat.emissiveIntensity =
          finalStrobeInt * (isDay ? 0.85 : 4.2) + dropFlashSmooth * 2.4;
        st.flareMat.color.copy(_poolCol);
        st.flareMat.opacity = isDay
          ? dropFlashSmooth * 0.45
          : Math.min(1.0, finalStrobeInt * 0.85 + dropFlashSmooth * 0.35);
      }

      // --- Update ALL 19 Wave LED Bars ---
      const waveSpeed = Math.max(0.2, state.redWaveSpeed);
      const waveDualFlip = Math.floor(elapsedTime * (1.4 + waveSpeed * 1.4)) % 2;
      const waveRgbIdx =
        Math.floor(elapsedTime * (2.0 + waveSpeed * 1.6)) % _rgbCycleCols.length;
      const wavePolicePhase = Math.floor(elapsedTime * (4.2 + waveSpeed * 2.4)) % 2;
      const waveRainbowBase = elapsedTime * (0.22 + waveSpeed * 0.2);

      for (let i = 0; i < fixtures.redWaveBars.length; i++) {
        const rw = fixtures.redWaveBars[i];
        const rawWaveInt = computeRedWaveBarIntensity(
          rw.barIndex,
          elapsedTime,
          state,
          audio,
          effectiveBlinder
        );
        const touchWaveMul =
          state.touchDeckFx !== 'none'
            ? computeTouchFxLevel(
                2,
                Math.round((rw.barIndex / 18) * 11),
                elapsedTime,
                state.touchDeckFx,
                state.movementSpeed
              )
            : 1;
        const intensity =
          state.touchDeckFx !== 'none' && effectiveBlinder <= 0.25
            ? Math.max(rawWaveInt, 0.95 * state.masterDimmer) * touchWaveMul
            : rawWaveInt;
        if (effectiveBlinder > 0.25) {
          _poolCol.copy(_white);
        } else if (state.redWaveColorMode === 'dual') {
          _poolCol.copy((rw.barIndex + waveDualFlip) % 2 === 0 ? _primaryCol : _secondaryCol);
        } else if (state.redWaveColorMode === 'rainbow') {
          _poolCol.setHSL((rw.barIndex / 19 + waveRainbowBase) % 1, 1, 0.52);
        } else if (state.redWaveColorMode === 'rgb-cycle') {
          _poolCol.copy(_rgbCycleCols[waveRgbIdx]);
        } else if (state.redWaveColorMode === 'police') {
          const isLeft = rw.barIndex < 9;
          _poolCol.copy(
            (isLeft ? wavePolicePhase === 0 : wavePolicePhase === 1)
              ? _policeRed
              : _policeBlue
          );
        } else {
          _poolCol.copy(_redWaveCol);
        }
        const waveBurstInt = Math.max(intensity, dropFlashSmooth * 1.45);
        rw.faceMat.emissive.copy(_poolCol);
        rw.faceMat.emissiveIntensity =
          waveBurstInt * (isDay ? 0.95 : 2.65) + dropFlashSmooth * 1.4;
        rw.flareMat.color.copy(_poolCol);
        rw.flareMat.opacity = isDay
          ? dropFlashSmooth * 0.3
          : Math.min(0.88, waveBurstInt * 0.45 + dropFlashSmooth * 0.4);
      }

      // --- Update CO2 Cryo Jet Plumes ---
      const co2Target = fx.co2Jets ? 1 : 0;
      co2Smooth = THREE.MathUtils.damp(co2Smooth, co2Target, co2Target ? 16 : 6.5, dt);
      for (const jet of fixtures.co2Cannons) {
        jet.plumeMesh.visible = co2Smooth > 0.02;
        if (jet.plumeMesh.visible) {
          jet.plumeMat.uniforms.uTime.value = elapsedTime;
          jet.plumeMat.uniforms.uIntensity.value = co2Smooth;
          jet.plumeMat.uniforms.uColor.value.copy(_accentCol).lerp(_white, 0.75);
          jet.plumeMesh.scale.set(0.7 + co2Smooth * 0.55, 0.45 + co2Smooth * 0.65, 0.7 + co2Smooth * 0.55);
        }
      }

      // --- Update 3D Audio Frequency Visualizer Spectrum Analyzer Panels on sides of truck ---
      audioEngineRef.current.getFrequencyData(freqBinBuffer);
      for (let i = 0; i < stageRig.visBarMeshes.length; i++) {
        const bar = stageRig.visBarMeshes[i];
        const binVal = freqBinBuffer[i % freqBinBuffer.length] / 255;
        const targetScaleY = Math.max(0.08, binVal * 1.75 + audio.beatPulse * 0.45);
        bar.scale.y = THREE.MathUtils.damp(bar.scale.y, targetScaleY, 18, dt);
        const mat = bar.material as THREE.MeshStandardMaterial;
        mat.emissive.copy(blinderSmooth > 0.3 ? _white : _primaryCol);
        mat.emissiveIntensity = (0.7 + binVal * 1.6 + audio.beatPulse * 1.4) * master;
      }

      // --- Update Cold Spark Fountains ---
      const sparkTarget = fx.sparks ? 1 : 0;
      sparkSmooth = THREE.MathUtils.damp(sparkSmooth, sparkTarget, sparkTarget ? 18 : 4.5, dt);
      for (const sf of fixtures.sparkFountains) {
        sf.material.opacity = sparkSmooth * 0.95;
        if (sparkSmooth > 0.02) {
          const pos = sf.positions;
          const vel = sf.velocities;
          for (let i = 0; i < sf.count; i++) {
            const idx = i * 3;
            sf.ages[i] += dt;
            if (sf.ages[i] >= sf.lives[i]) {
              if (fx.sparks) {
                sf.ages[i] = 0;
                sf.lives[i] = 0.48 + Math.random() * 0.68;
                pos[idx] = (Math.random() - 0.5) * 0.08;
                pos[idx + 1] = 0;
                pos[idx + 2] = (Math.random() - 0.5) * 0.08;
                vel[idx] = (Math.random() - 0.5) * 1.25;
                vel[idx + 1] = 5.4 + Math.random() * 3.8;
                vel[idx + 2] = (Math.random() - 0.5) * 1.25;
              } else {
                pos[idx + 1] = -20;
              }
            } else if (pos[idx + 1] > -10) {
              vel[idx + 1] -= 9.8 * dt;
              pos[idx] += vel[idx] * dt;
              pos[idx + 1] += vel[idx + 1] * dt;
              pos[idx + 2] += vel[idx + 2] * dt;
              if (pos[idx + 1] < 0) {
                pos[idx + 1] = 0;
                vel[idx + 1] *= -0.32;
              }
            }
          }
          (sf.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        }
      }

      // --- Update Confetti Particles ---
      const confettiTarget = fx.confetti ? 1 : 0;
      confettiSmooth = THREE.MathUtils.damp(confettiSmooth, confettiTarget, confettiTarget ? 14 : 3.5, dt);
      const cf = fixtures.confetti;
      cf.material.opacity = confettiSmooth * 0.95;
      if (confettiSmooth > 0.02) {
        const pos = cf.positions;
        const vel = cf.velocities;
        for (let i = 0; i < cf.count; i++) {
          const idx = i * 3;
          cf.ages[i] += dt;
          if (cf.ages[i] >= cf.lives[i]) {
            if (fx.confetti || Math.random() < 0.2) {
              cf.ages[i] = 0;
              cf.lives[i] = 2.5 + Math.random() * 3.5;
              pos[idx] = (Math.random() - 0.5) * 8.0;
              pos[idx + 1] = 4.0 + Math.random() * 2.0;
              pos[idx + 2] = 2.0 + Math.random() * 6.0;
              vel[idx] = (Math.random() - 0.5) * 3.5;
              vel[idx + 1] = 4.0 + Math.random() * 5.0;
              vel[idx + 2] = (Math.random() - 0.5) * 3.5;
            } else {
              pos[idx + 1] = -20;
            }
          } else if (pos[idx + 1] > -10) {
            vel[idx + 1] -= 2.2 * dt;
            vel[idx] += Math.sin(elapsedTime * 3 + i) * 0.8 * dt;
            pos[idx] += vel[idx] * dt;
            pos[idx + 1] += vel[idx + 1] * dt;
            pos[idx + 2] += vel[idx + 2] * dt;
            if (pos[idx + 1] < 0) {
              pos[idx + 1] = 0;
              vel[idx + 1] = 0;
              vel[idx] = 0;
            }
          }
        }
        (cf.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }

      // Dynamic bounce & audience-facing blinder lights
      fixtures.bounceLight.color.copy(dropFlashSmooth > 0.25 ? _white : _primaryCol);
      fixtures.bounceLight.intensity = isDay
        ? dropFlashSmooth * 35
        : master * ((isDusk ? 10 : 18) + audio.bass * (isDusk ? 18 : 32) + blinderSmooth * 46) +
          dropFlashSmooth * 85;
      fixtures.blinderLight.intensity =
        blinderSmooth * 2.8 +
        dropFlashSmooth * 6.5 +
        (strobeActive && state.enableStrobes ? strobeGate * 1.8 * master : 0);

      if (!isDay) {
        keyLight.intensity = isDusk
          ? (state.blackout ? 1.45 : 1.65 + blinderSmooth * 0.45) + dropFlashSmooth * 1.2
          : (state.blackout ? 0.35 : 1.15 + blinderSmooth * 0.5) + dropFlashSmooth * 1.5;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      stageRig.dispose();
      fixtures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [audioEngineRef, lightingStateRef, momentaryFxRef]);

  return (
    <div className="relative w-full h-full bg-[#070b14] overflow-hidden">
      <div ref={mountRef} className="w-full h-full" />
      {/* Zero-GC audience-facing blinding strobe flash vignette */}
      <div
        ref={flashOverlayRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.95) 0%, rgba(235,244,255,0.65) 45%, rgba(255,255,255,0.28) 100%)',
        }}
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#070b14]/95 text-slate-200 z-30">
          <div className="text-center px-6">
            <p className="font-display text-2xl font-semibold tracking-wide">
              WebGL context paused
            </p>
            <p className="mt-2 text-sm text-slate-400">
              Restoring the 3D light truck simulator automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
