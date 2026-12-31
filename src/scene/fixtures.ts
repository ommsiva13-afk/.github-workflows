import * as THREE from 'three';
import { createCo2PlumeMaterial, createVolumetricBeamMaterial } from './shaders';
import { TRUCK_LAYOUT } from './stageRig';
import {
  createDmxBadgeTexture,
  createRedWaveBarTexture,
  createSmokeCloudTexture,
  createSoftGlowTexture,
  createStrobeMatrixTexture,
} from './textures';

export interface MovingHeadRig {
  colIndex: number; // 0..11 left to right across full 12-column span
  rowIndex: number; // 0 = Row6 bottom .. 4 = Row1 top
  inverted: boolean; // true for Row 4 hanging upside-down
  root: THREE.Group;
  panYoke: THREE.Group;
  tiltHead: THREE.Group;
  lensMat: THREE.MeshStandardMaterial;
  blueEyeMat: THREE.MeshStandardMaterial;
  blueEyeMesh: THREE.Mesh;
  beamMesh: THREE.Mesh;
  beamMat: THREE.ShaderMaterial;
  lensOriginLocal: THREE.Vector3;
  // Current damped mechanical angles
  currentPan: number;
  currentTilt: number;
  currentZoom: number;
  currentColor: THREE.Color;
  currentDimmer: number;
}

export interface StrobePanelRig {
  colIndex: number; // 0..11
  root: THREE.Group;
  faceMat: THREE.MeshStandardMaterial;
  flareMat: THREE.MeshBasicMaterial;
  flareMesh: THREE.Mesh;
}

export interface RedWaveBarRig {
  barIndex: number; // 0..18 (19 total!)
  root: THREE.Group;
  faceMat: THREE.MeshStandardMaterial;
  flareMat: THREE.MeshBasicMaterial;
  flareMesh: THREE.Mesh;
}

export interface Co2CannonRig {
  root: THREE.Group;
  plumeMat: THREE.ShaderMaterial;
  plumeMesh: THREE.Mesh;
}

export interface SparkFountainRig {
  root: THREE.Group;
  points: THREE.Points;
  material: THREE.PointsMaterial;
  positions: Float32Array;
  velocities: Float32Array;
  ages: Float32Array;
  lives: Float32Array;
  count: number;
}

export interface ConfettiRig {
  points: THREE.Points;
  material: THREE.PointsMaterial;
  positions: Float32Array;
  velocities: Float32Array;
  colors: Float32Array;
  ages: Float32Array;
  lives: Float32Array;
  count: number;
}

export interface SmokeGeneratorRig {
  points: THREE.Points;
  material: THREE.PointsMaterial;
  positions: Float32Array;
  velocities: Float32Array;
  ages: Float32Array;
  lives: Float32Array;
  origins: Float32Array; // emitter index (0 left nozzle, 1 right nozzle, 2 center stage vent)
  count: number;
}

export interface LightingFixtures {
  group: THREE.Group;
  movers: MovingHeadRig[];
  strobes: StrobePanelRig[];
  redWaveBars: RedWaveBarRig[];
  co2Cannons: Co2CannonRig[];
  sparkFountains: SparkFountainRig[];
  smokeGenerator: SmokeGeneratorRig;
  confetti: ConfettiRig;
  floorPoolInst: THREE.InstancedMesh;
  floorPoolMat: THREE.MeshBasicMaterial;
  hazeParticles: THREE.Points;
  hazeMaterial: THREE.PointsMaterial;
  fogMistParticles: THREE.Points;
  fogMistMaterial: THREE.PointsMaterial;
  bounceLight: THREE.PointLight;
  blinderLight: THREE.DirectionalLight;
  dispose: () => void;
}

interface SharedMoverGeos {
  clamp: THREE.BufferGeometry;
  base: THREE.BufferGeometry;
  display: THREE.BufferGeometry;
  yokeCross: THREE.BufferGeometry;
  yokeArm: THREE.BufferGeometry;
  pivotCap: THREE.BufferGeometry;
  headBody: THREE.BufferGeometry;
  headCap: THREE.BufferGeometry;
  bezel: THREE.BufferGeometry;
  blueEyeRing: THREE.BufferGeometry;
  lens: THREE.BufferGeometry;
  beam: THREE.BufferGeometry;
}

/**
 * Constructs a composite multi-part Blue-Eye Sharpy moving-head beam fixture
 * featuring the signature glowing electric-blue optic halo ring around the central lens.
 */
function createMovingHead(
  colIndex: number,
  rowIndex: number,
  inverted: boolean,
  localPos: THREE.Vector3,
  geos: SharedMoverGeos,
  chassisMat: THREE.Material,
  matteTrimMat: THREE.Material,
  chromeTrimMat: THREE.Material,
  dmxBadgeMat: THREE.Material,
  blueEyeMat: THREE.MeshStandardMaterial
): MovingHeadRig {
  const root = new THREE.Group();
  root.position.copy(localPos);
  if (inverted) {
    root.rotation.z = Math.PI;
  }

  // Dual mounting clamp feet sitting on the horizontal chrome truss rail
  for (const cx of [-0.12, 0.12]) {
    const clamp = new THREE.Mesh(geos.clamp, chromeTrimMat);
    clamp.position.set(cx, 0.02, 0.06);
    root.add(clamp);
  }

  // Base chassis housing (with subtle DMX LCD display facing +Z)
  const base = new THREE.Mesh(geos.base, chassisMat);
  base.position.set(0, 0.11, 0.06);
  root.add(base);

  const disp = new THREE.Mesh(geos.display, dmxBadgeMat);
  disp.position.set(0, 0.11, 0.212);
  root.add(disp);

  // Rotating Pan Yoke (rotates around Y axis)
  const panYoke = new THREE.Group();
  panYoke.position.set(0, 0.19, 0.06);
  root.add(panYoke);

  const yokeCross = new THREE.Mesh(geos.yokeCross, chassisMat);
  yokeCross.position.y = 0.035;
  panYoke.add(yokeCross);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(geos.yokeArm, chassisMat);
    arm.position.set(side * 0.165, 0.22, 0);
    panYoke.add(arm);

    const cap = new THREE.Mesh(geos.pivotCap, matteTrimMat);
    cap.position.set(side * 0.198, 0.34, 0);
    panYoke.add(cap);
  }

  // Tilting Optical Head Barrel (centered on yoke pivot; faces +Z at tilt = 0)
  const tiltHead = new THREE.Group();
  tiltHead.position.set(0, 0.34, 0);
  panYoke.add(tiltHead);

  // Sleek rounded head body pointing along +Z
  const headBody = new THREE.Mesh(geos.headBody, chassisMat);
  headBody.position.set(0, 0, -0.02);
  tiltHead.add(headBody);

  // Rounded rear cap shell matching the bulbous rear of Sharpy fixtures
  const headCap = new THREE.Mesh(geos.headCap, matteTrimMat);
  headCap.position.set(0, 0, -0.17);
  tiltHead.add(headCap);

  // Front chrome lens bezel ring
  const bezel = new THREE.Mesh(geos.bezel, chromeTrimMat);
  bezel.position.set(0, 0, 0.135);
  tiltHead.add(bezel);

  // Signature Blue-Eye outer glowing LED halo ring
  const blueEyeMesh = new THREE.Mesh(geos.blueEyeRing, blueEyeMat);
  blueEyeMesh.position.set(0, 0, 0.143);
  tiltHead.add(blueEyeMesh);

  // Individual emissive optical lens face
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: new THREE.Color('#f59e0b'),
    emissiveIntensity: 1.8,
    roughness: 0.08,
    metalness: 0.15,
  });
  const lens = new THREE.Mesh(geos.lens, lensMat);
  lens.position.set(0, 0, 0.139);
  tiltHead.add(lens);

  // Volumetric beam cone extending outward along +Z from the lens aperture
  const beamMat = createVolumetricBeamMaterial('#f59e0b');
  const beamMesh = new THREE.Mesh(geos.beam, beamMat);
  beamMesh.position.set(0, 0, 0.14);
  beamMesh.renderOrder = 10;
  tiltHead.add(beamMesh);

  return {
    colIndex,
    rowIndex,
    inverted,
    root,
    panYoke,
    tiltHead,
    lensMat,
    blueEyeMat,
    blueEyeMesh,
    beamMesh,
    beamMat,
    lensOriginLocal: new THREE.Vector3(0, 0, 0.14),
    currentPan: 0,
    currentTilt: 0.05,
    currentZoom: 0.24,
    currentColor: new THREE.Color('#f59e0b'),
    currentDimmer: 0.9,
  };
}

/**
 * Builds all 72 intelligent fixtures mounted directly onto the truck center bay
 * and hinged left/right fold-out chrome wings (so wing folding moves everything together!).
 */
export function buildLightingFixtures(
  truckGroup: THREE.Group,
  leftWingPivot: THREE.Group,
  rightWingPivot: THREE.Group,
  maxAnisotropy: number
): LightingFixtures {
  const group = new THREE.Group();
  const glowTex = createSoftGlowTexture();
  const smokeTex = createSmokeCloudTexture();
  const strobeTex = createStrobeMatrixTexture(maxAnisotropy);
  const dmxTex = createDmxBadgeTexture();
  const redWaveTex = createRedWaveBarTexture();

  // Shared materials with distinct roughness/metalness contrast against glossy chrome truss
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    metalness: 0.42,
    roughness: 0.46,
  });

  const matteTrimMat = new THREE.MeshStandardMaterial({
    color: 0x202736,
    metalness: 0.28,
    roughness: 0.62,
  });

  const chromeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xb0bac7,
    metalness: 0.92,
    roughness: 0.22,
  });

  const dmxBadgeMat = new THREE.MeshStandardMaterial({
    map: dmxTex,
    emissive: new THREE.Color('#38bdf8'),
    emissiveMap: dmxTex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  // Signature Blue-Eye electric sapphire halo ring material shared by all 60 Sharpies
  const blueEyeMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: new THREE.Color('#1da1ff'),
    emissiveIntensity: 2.35,
    roughness: 0.12,
    metalness: 0.1,
  });

  // Shared beam geometry: opens from lens aperture (r=0.105 at z=0) to far end (r=0.82 at z=+18.5)
  // Note: CylinderGeometry defaults along Y with vUv.y=1 at top (+halfL) and vUv.y=0 at bottom (-halfL).
  // Rotating X by +PI/2 sends top (+Y) to +Z — wait, we want vUv.y=1 AT THE LENS (z=0) and vUv.y=0 AT FAR END (z=+18.5)!
  // So build CylinderGeometry(topRadius=0.105, bottomRadius=0.82, height=18.5), rotateX(-PI/2) sends top (+Y) to -Z;
  // Instead: keep top at +Z? Just shift UVs once so vUv.y=1 is at z=0 and vUv.y=0 is at z=+18.5!
  const beamLength = 18.5;
  const beamGeo = new THREE.CylinderGeometry(0.1, 0.85, beamLength, 16, 1, true);
  // Flip cylinder so narrow end (top, r=0.1) is at z=0 and wide end (bottom, r=0.85) is at z=+beamLength
  beamGeo.rotateX(-Math.PI / 2); // now +Y (narrow, uv.y=1) is at -Z, -Y (wide, uv.y=0) is at +Z
  beamGeo.translate(0, 0, beamLength * 0.5); // narrow end (uv.y=1) sits at z = 0, wide end (uv.y=0) sits at z = +beamLength!

  const pivotCapGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.032, 12);
  pivotCapGeo.rotateZ(Math.PI / 2);
  const headBodyGeo = new THREE.CylinderGeometry(0.108, 0.122, 0.31, 14);
  headBodyGeo.rotateX(Math.PI / 2);
  const headCapGeo = new THREE.SphereGeometry(0.122, 12, 8);
  headCapGeo.scale(1, 1, 0.58);

  const geos: SharedMoverGeos = {
    clamp: new THREE.BoxGeometry(0.07, 0.045, 0.12),
    base: new THREE.BoxGeometry(0.36, 0.145, 0.295),
    display: new THREE.PlaneGeometry(0.12, 0.045),
    yokeCross: new THREE.BoxGeometry(0.39, 0.068, 0.125),
    yokeArm: new THREE.BoxGeometry(0.062, 0.34, 0.125),
    pivotCap: pivotCapGeo,
    headBody: headBodyGeo,
    headCap: headCapGeo,
    bezel: new THREE.TorusGeometry(0.105, 0.014, 8, 16),
    blueEyeRing: new THREE.TorusGeometry(0.102, 0.013, 8, 22),
    lens: new THREE.CircleGeometry(0.088, 16),
    beam: beamGeo,
  };

  // --- 1. Build ALL 60 Moving Heads (5 rows × 12 columns) ---
  const movers: MovingHeadRig[] = [];
  const rowSpecs: { rowIndex: number; y: number; inverted: boolean }[] = [
    { rowIndex: 0, y: TRUCK_LAYOUT.railRow6Y, inverted: false }, // Row 6 bottom
    { rowIndex: 1, y: TRUCK_LAYOUT.railRow5Y, inverted: false }, // Row 5 lower-mid
    { rowIndex: 2, y: TRUCK_LAYOUT.railRow4TopY, inverted: true }, // Row 4 INVERTED hanging!
    { rowIndex: 3, y: TRUCK_LAYOUT.railRow3Y, inverted: false }, // Row 3 upper-mid
    { rowIndex: 4, y: TRUCK_LAYOUT.railRow1Y, inverted: false }, // Row 1 top above strobe bar
  ];

  // Column ordering: 0..2 left wing (outer->inner), 3..8 center (left->right), 9..11 right wing (inner->outer)
  const colMounts: { colIndex: number; parent: THREE.Group; x: number }[] = [
    { colIndex: 0, parent: leftWingPivot, x: TRUCK_LAYOUT.leftWingCols[2] },
    { colIndex: 1, parent: leftWingPivot, x: TRUCK_LAYOUT.leftWingCols[1] },
    { colIndex: 2, parent: leftWingPivot, x: TRUCK_LAYOUT.leftWingCols[0] },
    ...TRUCK_LAYOUT.centerCols.map((x, idx) => ({ colIndex: 3 + idx, parent: truckGroup, x })),
    { colIndex: 9, parent: rightWingPivot, x: TRUCK_LAYOUT.rightWingCols[0] },
    { colIndex: 10, parent: rightWingPivot, x: TRUCK_LAYOUT.rightWingCols[1] },
    { colIndex: 11, parent: rightWingPivot, x: TRUCK_LAYOUT.rightWingCols[2] },
  ];

  for (const rSpec of rowSpecs) {
    for (const cMount of colMounts) {
      const m = createMovingHead(
        cMount.colIndex,
        rSpec.rowIndex,
        rSpec.inverted,
        new THREE.Vector3(cMount.x, rSpec.y, TRUCK_LAYOUT.trussZ),
        geos,
        chassisMat,
        matteTrimMat,
        chromeTrimMat,
        dmxBadgeMat,
        blueEyeMat
      );
      cMount.parent.add(m.root);
      movers.push(m);
    }
  }

  // --- 2. Build ALL 12 Horizontal LED Matrix Strobe / Blinder Panels (Row 2) ---
  const strobes: StrobePanelRig[] = [];
  const strobeBodyGeo = new THREE.BoxGeometry(0.55, 0.34, 0.14);
  const strobeFaceGeo = new THREE.PlaneGeometry(0.51, 0.29);
  const flareGeo = new THREE.PlaneGeometry(1.75, 1.45);

  for (const cMount of colMounts) {
    const sRoot = new THREE.Group();
    sRoot.position.set(cMount.x, TRUCK_LAYOUT.strobeCenterY, TRUCK_LAYOUT.trussZ + 0.08);

    const housing = new THREE.Mesh(strobeBodyGeo, chassisMat);
    sRoot.add(housing);

    const faceMat = new THREE.MeshStandardMaterial({
      map: strobeTex,
      emissive: new THREE.Color('#eef6ff'),
      emissiveMap: strobeTex,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.2,
    });
    const face = new THREE.Mesh(strobeFaceGeo, faceMat);
    face.position.z = 0.072;
    sRoot.add(face);

    const flareMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: new THREE.Color('#dbeafe'),
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flareMesh = new THREE.Mesh(flareGeo, flareMat);
    flareMesh.position.z = 0.12;
    flareMesh.renderOrder = 14;
    sRoot.add(flareMesh);

    cMount.parent.add(sRoot);
    strobes.push({ colIndex: cMount.colIndex, root: sRoot, faceMat, flareMat, flareMesh });
  }

  // --- 2b. Build ALL 19 Red Wave LED Bars (vertical segmented crimson wave array) ---
  const redWaveBars: RedWaveBarRig[] = [];
  const rwBodyGeo = new THREE.BoxGeometry(0.09, 0.72, 0.07);
  const rwFaceGeo = new THREE.PlaneGeometry(0.068, 0.67);
  const rwFlareGeo = new THREE.PlaneGeometry(0.42, 0.96);

  // 19 evenly spaced bars spanning the full expanded truss width (-3.69 .. +3.69)
  // Mounted right along the mid-truss zone so left/center/right wing bars move cleanly with the rig.
  for (let i = 0; i < 19; i++) {
    const t = i / 18; // 0..1
    const worldX = -3.69 + t * 7.38;
    let parent: THREE.Group = truckGroup;
    let localX = worldX;
    if (worldX < -TRUCK_LAYOUT.centerHalfW) {
      parent = leftWingPivot;
      localX = worldX + TRUCK_LAYOUT.centerHalfW;
    } else if (worldX > TRUCK_LAYOUT.centerHalfW) {
      parent = rightWingPivot;
      localX = worldX - TRUCK_LAYOUT.centerHalfW;
    }

    const rRoot = new THREE.Group();
    rRoot.position.set(localX, 3.36, TRUCK_LAYOUT.trussZ + 0.14);

    const housing = new THREE.Mesh(rwBodyGeo, chassisMat);
    rRoot.add(housing);

    const faceMat = new THREE.MeshStandardMaterial({
      map: redWaveTex,
      color: 0xffffff,
      emissive: new THREE.Color('#ff1a2c'),
      emissiveMap: redWaveTex,
      emissiveIntensity: 1.4,
      roughness: 0.18,
      metalness: 0.15,
    });
    const face = new THREE.Mesh(rwFaceGeo, faceMat);
    face.position.z = 0.037;
    rRoot.add(face);

    const flareMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: new THREE.Color('#ef4444'),
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flareMesh = new THREE.Mesh(rwFlareGeo, flareMat);
    flareMesh.position.z = 0.065;
    flareMesh.renderOrder = 13;
    rRoot.add(flareMesh);

    parent.add(rRoot);
    redWaveBars.push({ barIndex: i, root: rRoot, faceMat, flareMat, flareMesh });
  }

  // --- 3. Instanced Ground Light Pools (zero draw-call overhead for 60 beams!) ---
  const poolGeo = new THREE.PlaneGeometry(1, 1);
  poolGeo.rotateX(-Math.PI / 2);
  const floorPoolMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const floorPoolInst = new THREE.InstancedMesh(poolGeo, floorPoolMat, movers.length);
  floorPoolInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  floorPoolInst.frustumCulled = false;
  floorPoolInst.renderOrder = 4;
  group.add(floorPoolInst);

  // --- 4. Twin Rear CO2 Cryo Jets (mounted at outer truck rear deck corners) ---
  const co2Cannons: Co2CannonRig[] = [];
  const plumeGeo = new THREE.CylinderGeometry(1.15, 0.08, 6.8, 16, 1, true);
  plumeGeo.translate(0, 3.4, 0);

  for (const side of [-1, 1]) {
    const cRoot = new THREE.Group();
    cRoot.position.set(side * 2.15, 0.0, 0.35);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.32), chromeTrimMat);
    base.position.y = 0.06;
    cRoot.add(base);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.38, 12), chassisMat);
    nozzle.position.y = 0.25;
    cRoot.add(nozzle);

    const plumeMat = createCo2PlumeMaterial();
    const plumeMesh = new THREE.Mesh(plumeGeo, plumeMat);
    plumeMesh.position.y = 0.42;
    plumeMesh.renderOrder = 15;
    plumeMesh.visible = false;
    cRoot.add(plumeMesh);

    group.add(cRoot);
    co2Cannons.push({ root: cRoot, plumeMat, plumeMesh });
  }

  // --- 5. Twin Cold Spark Fountains flanking the rear bumper ---
  const sparkFountains: SparkFountainRig[] = [];
  const sparkCount = 90;
  for (const sx of [-2.75, 2.75]) {
    const sfRoot = new THREE.Group();
    sfRoot.position.set(sx, 0, 0.38);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), chassisMat);
    box.position.y = 0.12;
    sfRoot.add(box);

    const sPositions = new Float32Array(sparkCount * 3);
    const sVelocities = new Float32Array(sparkCount * 3);
    const sAges = new Float32Array(sparkCount);
    const sLives = new Float32Array(sparkCount);

    for (let i = 0; i < sparkCount; i++) {
      sPositions[i * 3 + 1] = -20;
      sAges[i] = Math.random() * 1.2;
      sLives[i] = 0.5 + Math.random() * 0.7;
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPositions, 3));

    const sMat = new THREE.PointsMaterial({
      map: glowTex,
      color: new THREE.Color('#ffda85'),
      size: 0.22,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(sGeo, sMat);
    points.position.y = 0.28;
    points.frustumCulled = false;
    points.renderOrder = 16;
    sfRoot.add(points);

    group.add(sfRoot);
    sparkFountains.push({
      root: sfRoot,
      points,
      material: sMat,
      positions: sPositions,
      velocities: sVelocities,
      ages: sAges,
      lives: sLives,
      count: sparkCount,
    });
  }

  // --- 6. Atmospheric Night Haze Dust Particles ---
  const particleCount = 380;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 26;
    positions[i * 3 + 1] = 0.4 + Math.random() * 9.0;
    positions[i * 3 + 2] = -4 + Math.random() * 22;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const hazeMaterial = new THREE.PointsMaterial({
    map: glowTex,
    color: new THREE.Color('#dbeafe'),
    size: 0.14,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const hazeParticles = new THREE.Points(pGeo, hazeMaterial);
  group.add(hazeParticles);

  // --- 6b. Low-Lying Stage Floor Volumetric Fog Mist Layer ---
  const fogMistCount = 120;
  const fogMistPositions = new Float32Array(fogMistCount * 3);
  for (let i = 0; i < fogMistCount; i++) {
    fogMistPositions[i * 3] = (Math.random() - 0.5) * 24;
    fogMistPositions[i * 3 + 1] = 0.28 + Math.random() * 2.1;
    fogMistPositions[i * 3 + 2] = -2 + Math.random() * 18;
  }
  const fogMistGeo = new THREE.BufferGeometry();
  fogMistGeo.setAttribute('position', new THREE.BufferAttribute(fogMistPositions, 3));

  const fogMistMaterial = new THREE.PointsMaterial({
    map: glowTex,
    color: new THREE.Color('#cbd5e1'),
    size: 1.45,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fogMistParticles = new THREE.Points(fogMistGeo, fogMistMaterial);
  group.add(fogMistParticles);

  // --- 6c. Continuous Heavy Concert Smoke Generator Machines & Billowing Plume ---
  const smokeBoxGeo = new THREE.BoxGeometry(0.46, 0.28, 0.42);
  const smokeVentGeo = new THREE.CylinderGeometry(0.085, 0.11, 0.22, 12);
  smokeVentGeo.rotateX(Math.PI * 0.36);
  for (const sx of [-3.35, 3.35]) {
    const smRoot = new THREE.Group();
    smRoot.position.set(sx, 0, 0.62);

    const body = new THREE.Mesh(smokeBoxGeo, chassisMat);
    body.position.y = 0.14;
    smRoot.add(body);

    const vent = new THREE.Mesh(smokeVentGeo, chromeTrimMat);
    vent.position.set(0, 0.18, 0.24);
    smRoot.add(vent);

    group.add(smRoot);
  }

  const smokeCount = 160;
  const smPositions = new Float32Array(smokeCount * 3);
  const smVelocities = new Float32Array(smokeCount * 3);
  const smAges = new Float32Array(smokeCount);
  const smLives = new Float32Array(smokeCount);
  const smOrigins = new Float32Array(smokeCount);
  for (let i = 0; i < smokeCount; i++) {
    smPositions[i * 3 + 1] = -25;
    smLives[i] = 3.2 + Math.random() * 2.8;
    smAges[i] = Math.random() * smLives[i];
    smOrigins[i] = i % 3;
  }
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smPositions, 3));
  const smokeMat = new THREE.PointsMaterial({
    map: smokeTex,
    color: new THREE.Color('#cbd5e1'),
    size: 3.2,
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  const smokePoints = new THREE.Points(smokeGeo, smokeMat);
  smokePoints.frustumCulled = false;
  smokePoints.renderOrder = 11;
  group.add(smokePoints);

  const smokeGenerator: SmokeGeneratorRig = {
    points: smokePoints,
    material: smokeMat,
    positions: smPositions,
    velocities: smVelocities,
    ages: smAges,
    lives: smLives,
    origins: smOrigins,
    count: smokeCount,
  };

  // --- 7. Dynamic Bounce Light & Strobe Blinder Flash ---
  const bounceLight = new THREE.PointLight('#f59e0b', 34, 24, 1.5);
  bounceLight.position.set(0, 3.2, 4.8);
  group.add(bounceLight);

  const blinderLight = new THREE.DirectionalLight('#f8fafc', 0);
  blinderLight.position.set(0, 6, 12);
  group.add(blinderLight);

  // --- 8. Confetti Cannon Particle System ---
  const confettiCount = 300;
  const cPositions = new Float32Array(confettiCount * 3);
  const cVelocities = new Float32Array(confettiCount * 3);
  const cColors = new Float32Array(confettiCount * 3);
  const cAges = new Float32Array(confettiCount);
  const cLives = new Float32Array(confettiCount);

  const confettiPalette = [
    new THREE.Color('#f59e0b'), // Gold
    new THREE.Color('#ef4444'), // Red
    new THREE.Color('#06b6d4'), // Cyan
    new THREE.Color('#ec4899'), // Pink
    new THREE.Color('#10b981'), // Emerald
    new THREE.Color('#8b5cf6'), // Purple
    new THREE.Color('#ffffff'), // White
  ];

  for (let i = 0; i < confettiCount; i++) {
    cPositions[i * 3 + 1] = -20;
    cAges[i] = Math.random() * 3;
    cLives[i] = 3.0 + Math.random() * 4.0;
    const col = confettiPalette[Math.floor(Math.random() * confettiPalette.length)];
    cColors[i * 3] = col.r;
    cColors[i * 3 + 1] = col.g;
    cColors[i * 3 + 2] = col.b;
  }

  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute('position', new THREE.BufferAttribute(cPositions, 3));
  cGeo.setAttribute('color', new THREE.BufferAttribute(cColors, 3));

  const cMat = new THREE.PointsMaterial({
    map: glowTex,
    vertexColors: true,
    size: 0.35,
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });

  const confettiPoints = new THREE.Points(cGeo, cMat);
  confettiPoints.frustumCulled = false;
  confettiPoints.renderOrder = 20;
  group.add(confettiPoints);

  const confettiRig: ConfettiRig = {
    points: confettiPoints,
    material: cMat,
    positions: cPositions,
    velocities: cVelocities,
    colors: cColors,
    ages: cAges,
    lives: cLives,
    count: confettiCount,
  };

  const dispose = () => {
    glowTex.dispose();
    smokeTex.dispose();
    strobeTex.dispose();
    dmxTex.dispose();
    redWaveTex.dispose();
    Object.values(geos).forEach((g) => g.dispose());
    strobeBodyGeo.dispose();
    strobeFaceGeo.dispose();
    flareGeo.dispose();
    rwBodyGeo.dispose();
    rwFaceGeo.dispose();
    rwFlareGeo.dispose();
    poolGeo.dispose();
    plumeGeo.dispose();
    pGeo.dispose();
    fogMistGeo.dispose();
    smokeBoxGeo.dispose();
    smokeVentGeo.dispose();
    smokeGeo.dispose();
    cGeo.dispose();
    cMat.dispose();
    chassisMat.dispose();
    matteTrimMat.dispose();
    chromeTrimMat.dispose();
    dmxBadgeMat.dispose();
    blueEyeMat.dispose();
    floorPoolMat.dispose();
    hazeMaterial.dispose();
    fogMistMaterial.dispose();
    smokeMat.dispose();
    for (const m of movers) {
      m.lensMat.dispose();
      m.beamMat.dispose();
    }
    for (const s of strobes) {
      s.faceMat.dispose();
      s.flareMat.dispose();
    }
    for (const rw of redWaveBars) {
      rw.faceMat.dispose();
      rw.flareMat.dispose();
    }
    for (const c of co2Cannons) {
      c.plumeMat.dispose();
    }
    for (const sf of sparkFountains) {
      sf.points.geometry.dispose();
      sf.material.dispose();
    }
  };

  return {
    group,
    movers,
    strobes,
    redWaveBars,
    co2Cannons,
    sparkFountains,
    smokeGenerator,
    confetti: confettiRig,
    floorPoolInst,
    floorPoolMat,
    hazeParticles,
    hazeMaterial,
    fogMistParticles,
    fogMistMaterial,
    bounceLight,
    blinderLight,
    dispose,
  };
}
