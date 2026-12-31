import * as THREE from 'three';
import { buildDuskEnvironment, DuskEnvironmentRefs } from './duskEnvironment';
import {
  createBannerTexture,
  createBumperPodTexture,
  createContactShadowTexture,
  createLicensePlateTexture,
  createMudflapTexture,
  createRoadTextures,
  createStaniBadgeTexture,
  createStaniSubGrilleTexture,
  createTaillightTexture,
  createTireTreadTexture,
  createTruckSideTexture,
} from './textures';

export const TRUCK_LAYOUT = {
  centerHalfW: 1.96, // center truss spans x = -1.96 .. +1.96
  wingWidth: 1.92, // each wing extends 1.92m outward (total 7.76m span)
  centerCols: [-1.55, -0.93, -0.31, 0.31, 0.93, 1.55],
  leftWingCols: [-0.34, -0.96, -1.58], // local to leftWingPivot at x = -1.96
  rightWingCols: [0.34, 0.96, 1.58], // local to rightWingPivot at x = +1.96
  // Horizontal rail Y elevations (grounded road at y = 0)
  railRow6Y: 1.68, // bottom moving heads (upright)
  railRow5Y: 2.54, // lower-mid moving heads (upright)
  railRow4TopY: 4.14, // upper-mid moving heads (INVERTED hanging down!)
  railRow3Y: 4.24, // upper moving heads (upright)
  strobeCenterY: 5.05, // 12 horizontal LED matrix strobe panels
  railRow1Y: 5.32, // top moving heads (upright)
  trussZ: 0.0,
};

export interface StageRigRefs {
  group: THREE.Group;
  leftWingPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  bumperPodMats: THREE.MeshStandardMaterial[];
  taillightMats: THREE.MeshStandardMaterial[];
  headlightMats: THREE.MeshStandardMaterial[];
  subAccentMats: THREE.MeshStandardMaterial[];
  subWooferMeshes: THREE.Mesh[];
  visBarMeshes: THREE.Mesh[];
  nightEnvGroup: THREE.Group;
  duskEnv: DuskEnvironmentRefs;
  dayEnvGroup: THREE.Group;
  studioFloorMesh: THREE.Mesh;
  roadMesh: THREE.Mesh;
  streetLampsGroup: THREE.Group;
  dispose: () => void;
}

/**
 * Helper to create a shiny stainless-steel chrome tubular double-rail truss beam.
 */
function buildDoubleChromeRail(
  x0: number,
  x1: number,
  y: number,
  z: number,
  height: number,
  chromeMat: THREE.Material,
  darkMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const len = Math.abs(x1 - x0);
  const cx = (x0 + x1) * 0.5;
  const pipeGeo = new THREE.CylinderGeometry(0.032, 0.032, len, 12);
  pipeGeo.rotateZ(Math.PI / 2);

  // Front top/bottom twin pipes + slight depth back pipe
  const ys = [y - height * 0.5, y + height * 0.5];
  for (const py of ys) {
    const pFront = new THREE.Mesh(pipeGeo, chromeMat);
    pFront.position.set(cx, py, z + 0.06);
    g.add(pFront);

    const pBack = new THREE.Mesh(pipeGeo, chromeMat);
    pBack.position.set(cx, py, z - 0.14);
    g.add(pBack);
  }

  // Vertical spacer collars / rungs along the rail
  const rungCount = Math.max(2, Math.round(len / 0.58));
  const vGeo = new THREE.CylinderGeometry(0.018, 0.018, height, 8);
  const dGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.2, 8);
  dGeo.rotateX(Math.PI / 2);

  for (let i = 0; i <= rungCount; i++) {
    const rx = x0 + (x1 - x0) * (i / rungCount);
    const vf = new THREE.Mesh(vGeo, chromeMat);
    vf.position.set(rx, y, z + 0.06);
    g.add(vf);

    const vb = new THREE.Mesh(vGeo, darkMat);
    vb.position.set(rx, y, z - 0.14);
    g.add(vb);

    for (const py of ys) {
      const sp = new THREE.Mesh(dGeo, chromeMat);
      sp.position.set(rx, py, z - 0.04);
      g.add(sp);
    }
  }

  return g;
}

/**
 * Helper to create a vertical chrome truss post.
 */
function buildVerticalChromePost(
  x: number,
  y0: number,
  y1: number,
  z: number,
  chromeMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const h = y1 - y0;
  const cy = (y0 + y1) * 0.5;
  const pipeGeo = new THREE.CylinderGeometry(0.036, 0.036, h, 12);

  const pf = new THREE.Mesh(pipeGeo, chromeMat);
  pf.position.set(x, cy, z + 0.06);
  g.add(pf);

  const pb = new THREE.Mesh(pipeGeo, chromeMat);
  pb.position.set(x, cy, z - 0.14);
  g.add(pb);

  // Horizontal clamp rings linking front & back posts
  const tieCount = Math.max(3, Math.floor(h / 0.8));
  const tieGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.2, 8);
  tieGeo.rotateX(Math.PI / 2);
  for (let i = 0; i <= tieCount; i++) {
    const ty = y0 + (y1 - y0) * (i / tieCount);
    const tie = new THREE.Mesh(tieGeo, chromeMat);
    tie.position.set(x, ty, z - 0.04);
    g.add(tie);
  }
  return g;
}

/**
 * Builds a realistic dual-wheel commercial truck wheel pair (dually) grounded at y = 0.
 */
function buildDuallyWheelPair(
  xCenter: number,
  zAxle: number,
  radius: number,
  treadMat: THREE.Material,
  rubberMat: THREE.Material,
  rimMat: THREE.Material,
  innerOffset: number
): THREE.Group {
  const g = new THREE.Group();
  const tireGeo = new THREE.CylinderGeometry(radius, radius, 0.24, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, 0.26, 16);
  rimGeo.rotateZ(Math.PI / 2);

  for (const dx of [-innerOffset, innerOffset]) {
    const tire = new THREE.Mesh(tireGeo, [treadMat, rubberMat, rubberMat]);
    tire.position.set(xCenter + dx, radius, zAxle);
    tire.castShadow = true;
    tire.receiveShadow = true;
    g.add(tire);

    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(xCenter + dx, radius, zAxle);
    g.add(rim);
  }

  return g;
}

/**
 * Builds the entire 3D MOY ANNA PRADY / OD 028 T 474 DJ Light Truck,
 * chrome diamond-lattice rear bumper, red banner, license plate,
 * hinged left/right fold-out chrome truss wings, and night festival road environment.
 */
export function buildStageRig(maxAnisotropy: number): StageRigRefs {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const roadTex = createRoadTextures(maxAnisotropy);
  const bannerTex = createBannerTexture(maxAnisotropy);
  const plateTex = createLicensePlateTexture(maxAnisotropy);
  const tailLeftTex = createTaillightTexture(maxAnisotropy, false);
  const tailRightTex = createTaillightTexture(maxAnisotropy, true);
  const bumperPodTex = createBumperPodTexture(maxAnisotropy);
  const truckSideTex = createTruckSideTexture(maxAnisotropy);
  const tireTreadTex = createTireTreadTexture(maxAnisotropy);
  const mudflapTex = createMudflapTexture();
  const contactTex = createContactShadowTexture();
  const staniGrilleTex = createStaniSubGrilleTexture(maxAnisotropy);
  const staniBadgeTex = createStaniBadgeTexture(maxAnisotropy);

  disposables.push(
    roadTex.map,
    roadTex.roughnessMap,
    bannerTex,
    plateTex,
    tailLeftTex,
    tailRightTex,
    bumperPodTex,
    truckSideTex,
    tireTreadTex,
    mudflapTex,
    contactTex,
    staniGrilleTex,
    staniBadgeTex
  );

  // High-contrast stainless chrome truss material (shines gorgeously with RoomEnvironment!)
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xdde5ee,
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: 0.6,
    clearcoatRoughness: 0.12,
  });

  const darkChromeMat = new THREE.MeshStandardMaterial({
    color: 0x7c8796,
    metalness: 0.88,
    roughness: 0.28,
  });

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x151820,
    metalness: 0.55,
    roughness: 0.62,
  });

  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0x111622,
    metalness: 0.45,
    roughness: 0.36,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
  });

  const cabPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    metalness: 0.38,
    roughness: 0.28,
    clearcoat: 0.8,
    clearcoatRoughness: 0.16,
  });

  const sidePanelMat = new THREE.MeshStandardMaterial({
    map: truckSideTex,
    metalness: 0.32,
    roughness: 0.42,
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x121417,
    roughness: 0.92,
    metalness: 0.04,
  });

  const treadMat = new THREE.MeshStandardMaterial({
    map: tireTreadTex,
    roughness: 0.88,
    metalness: 0.05,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.2,
    roughness: 0.08,
    clearcoat: 1.0,
  });

  const { centerHalfW, wingWidth, railRow6Y, railRow5Y, railRow4TopY, railRow3Y, strobeCenterY, railRow1Y } =
    TRUCK_LAYOUT;

  // --- 1. Grounded Outdoor Road & Night Festival Horizon ---
  const roadMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110),
    new THREE.MeshStandardMaterial({
      map: roadTex.map,
      roughnessMap: roadTex.roughnessMap,
      roughness: 0.58,
      metalness: 0.16,
    })
  );
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Clean sunlit architectural concrete plaza floor for Day Mode
  const studioFloorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  studioFloorMesh.rotation.x = -Math.PI / 2;
  studioFloorMesh.position.y = -0.005;
  studioFloorMesh.receiveShadow = true;
  studioFloorMesh.visible = false;
  group.add(studioFloorMesh);

  // Outdoor clear daylight sky dome for Day Mode
  const dayEnvGroup = new THREE.Group();
  const daySkyGeo = new THREE.SphereGeometry(95, 32, 20);
  const daySkyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#2563eb') },
      uMid: { value: new THREE.Color('#7dd3fc') },
      uHorizon: { value: new THREE.Color('#e0f2fe') },
      uGround: { value: new THREE.Color('#94a3b8') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, -1.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
        col = mix(col, uZenith, smoothstep(0.28, 0.85, h));
        if (h < 0.0) col = mix(uGround, uHorizon, smoothstep(-0.2, 0.0, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const daySkyMesh = new THREE.Mesh(daySkyGeo, daySkyMat);
  daySkyMesh.frustumCulled = false;
  dayEnvGroup.add(daySkyMesh);

  // Subtle paved lane curbs in daylight
  const dayCurbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.86 });
  for (const side of [-1, 1]) {
    const dc = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 70), dayCurbMat);
    dc.position.set(side * 9.5, 0.08, 4);
    dc.receiveShadow = true;
    dayEnvGroup.add(dc);
  }
  dayEnvGroup.visible = false;
  group.add(dayEnvGroup);

  // Night outdoor road curbs, lane dashes, and distant street lights (zero indoor box walls!)
  const nightEnvGroup = new THREE.Group();
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x262b36, roughness: 0.88, metalness: 0.08 });
  const stripeMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.28,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 70), curbMat);
    curb.position.set(side * 9.5, 0.08, 4);
    curb.receiveShadow = true;
    nightEnvGroup.add(curb);
  }
  const dashGeo = new THREE.PlaneGeometry(0.18, 2.2);
  for (let z = -22; z <= 32; z += 5.4) {
    const dash = new THREE.Mesh(dashGeo, stripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.012, z);
    nightEnvGroup.add(dash);
  }

  // Distant warm sodium street lamps flanking the wide road
  const streetLampsGroup = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c3240, metalness: 0.72, roughness: 0.45 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd28a });
  for (const side of [-1, 1]) {
    for (const z of [-12, 6, 22]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 7.2, 8), poleMat);
      pole.position.set(side * 10.6, 3.6, z);
      streetLampsGroup.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.1), poleMat);
      arm.position.set(side * 9.9, 7.15, z);
      streetLampsGroup.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.18), lampGlowMat);
      bulb.position.set(side * 9.3, 7.08, z);
      streetLampsGroup.add(bulb);
    }
  }
  nightEnvGroup.add(streetLampsGroup);
  group.add(nightEnvGroup);

  // Dusk Architectural Driveway (wet stone pavers, glass & concrete wings, tropical palms, golden uplights)
  const duskEnv = buildDuskEnvironment(maxAnisotropy);
  group.add(duskEnv.group);

  // Soft radial ground contact shadow directly underneath the truck
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 11.8),
    new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.008, -3.1);
  group.add(shadowPlane);

  // --- 2. Full 3D Truck Chassis, Dually Wheels, Differential & Cab ---
  const truckGroup = new THREE.Group();
  const tireRadius = 0.48;

  // Rear dual tires (matching the unmistakable chunky dually look in the photo!)
  truckGroup.add(buildDuallyWheelPair(-1.02, -1.65, tireRadius, treadMat, rubberMat, darkChromeMat, 0.145));
  truckGroup.add(buildDuallyWheelPair(1.02, -1.65, tireRadius, treadMat, rubberMat, darkChromeMat, 0.145));

  // Front steering tires
  for (const side of [-1, 1]) {
    const fTire = new THREE.Mesh(
      new THREE.CylinderGeometry(tireRadius, tireRadius, 0.28, 22).rotateZ(Math.PI / 2),
      [treadMat, rubberMat, rubberMat]
    );
    fTire.position.set(side * 1.08, tireRadius, -6.15);
    fTire.castShadow = true;
    truckGroup.add(fTire);

    const fRim = new THREE.Mesh(
      new THREE.CylinderGeometry(tireRadius * 0.54, tireRadius * 0.54, 0.3, 14).rotateZ(Math.PI / 2),
      chromeMat
    );
    fRim.position.set(side * 1.08, tireRadius, -6.15);
    truckGroup.add(fRim);
  }

  // Rear axle tube + central differential pumpkin (clearly visible under bumper in photo)
  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 2.2, 12).rotateZ(Math.PI / 2),
    chassisMat
  );
  axle.position.set(0, tireRadius, -1.65);
  truckGroup.add(axle);

  const diff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), chassisMat);
  diff.position.set(-0.08, tireRadius, -1.65);
  truckGroup.add(diff);

  // Heavy steel twin chassis frame rails
  for (const cx of [-0.58, 0.58]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 6.8), chassisMat);
    rail.position.set(cx, 0.72, -3.5);
    truckGroup.add(rail);
  }

  // Left rear mudflap with subtle dust speckles (matching photo)
  const mudflap = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.52, 0.03),
    new THREE.MeshStandardMaterial({ map: mudflapTex, roughness: 0.94 })
  );
  mudflap.position.set(-1.02, 0.38, -0.58);
  truckGroup.add(mudflap);

  // Subtle red tow strap accent hanging left of plate (seen in photo)
  const towStrap = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.28, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 })
  );
  towStrap.position.set(-0.62, 0.58, -0.02);
  towStrap.rotation.z = 0.22;
  truckGroup.add(towStrap);

  // Main enclosed DJ equipment cargo body (behind the chrome light wall, z = -0.32 .. -5.2)
  const cargoBody = new THREE.Mesh(new THREE.BoxGeometry(3.46, 3.65, 4.9), [
    sidePanelMat, // +X
    sidePanelMat, // -X
    bodyPaintMat, // +Y roof
    chassisMat, // -Y bottom
    bodyPaintMat, // +Z rear bulkhead behind truss
    bodyPaintMat, // -Z front
  ]);
  cargoBody.position.set(0, 2.66, -2.78);
  cargoBody.castShadow = true;
  cargoBody.receiveShadow = true;
  truckGroup.add(cargoBody);

  // Chrome roof trim rail & rear ladder hint
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.08, 4.98), chromeMat);
  roofTrim.position.set(0, 4.5, -2.78);
  truckGroup.add(roofTrim);

  // Visible dark generator / speaker racks tucked inside rear bay behind truss
  for (const sx of [-1.2, 0, 1.2]) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.8, 0.26), chassisMat);
    rack.position.set(sx, 2.8, -0.28);
    truckGroup.add(rack);
  }

  // Forward Truck Cab (red/charcoal commercial Indian roadshow truck cab at z = -5.25 .. -7.55)
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.25, 2.1), cabPaintMat);
  cabBody.position.set(0, 1.98, -6.28);
  cabBody.castShadow = true;
  truckGroup.add(cabBody);

  // Cab roof fairing
  const cabFairing = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.65, 1.45), cabPaintMat);
  cabFairing.position.set(0, 3.25, -5.85);
  cabFairing.rotation.x = 0.25;
  truckGroup.add(cabFairing);

  // Windshield & side windows
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 0.92), glassMat);
  windshield.position.set(0, 2.48, -7.34);
  windshield.rotation.y = Math.PI;
  truckGroup.add(windshield);

  for (const side of [-1, 1]) {
    const sWin = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.78), glassMat);
    sWin.position.set(side * 1.3, 2.45, -6.45);
    sWin.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    truckGroup.add(sWin);

    // Side mirrors
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.22), chassisMat);
    mirror.position.set(side * 1.48, 2.38, -7.1);
    truckGroup.add(mirror);
  }

  // Front chrome bumper & headlights
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.36, 0.28), chromeMat);
  frontBumper.position.set(0, 0.78, -7.42);
  truckGroup.add(frontBumper);

  const headlightMats: THREE.MeshStandardMaterial[] = [];
  for (const side of [-1, 1]) {
    const hMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color('#fff4d6'),
      emissiveIntensity: 1.6,
      roughness: 0.12,
    });
    headlightMats.push(hMat);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.06), hMat);
    hl.position.set(side * 0.92, 1.18, -7.35);
    truckGroup.add(hl);
  }

  group.add(truckGroup);

  // --- 3. Iconic Rear Chrome Diamond-Lattice Bumper, Pods, Taillights & Plate ---
  const bumperGroup = new THREE.Group();
  const bBot = 0.66;
  const bTop = 1.36;
  const bH = bTop - bBot;
  const bMidY = (bBot + bTop) * 0.5;
  const bW = centerHalfW * 2 - 0.1;

  // Outer chrome perimeter frame rails
  for (const y of [bBot, bTop, bBot + bH * 0.36, bBot + bH * 0.68]) {
    const hBar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, bW, 10).rotateZ(Math.PI / 2), chromeMat);
    hBar.position.set(0, y, 0.04);
    bumperGroup.add(hBar);
  }
  for (const x of [-bW * 0.5, bW * 0.5]) {
    const vBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, bH, 10), chromeMat);
    vBar.position.set(x, bMidY, 0.04);
    bumperGroup.add(vBar);
  }

  // Diagonal welded chrome lattice bars inside bumper frame (InstancedMesh!)
  const diagCount = 16;
  const diagLen = Math.hypot(0.55, bH);
  const diagGeo = new THREE.CylinderGeometry(0.015, 0.015, diagLen, 6);
  const diagInst = new THREE.InstancedMesh(diagGeo, chromeMat, diagCount * 2);
  const dummy = new THREE.Object3D();
  let dIdx = 0;
  for (let i = 0; i < diagCount; i++) {
    const x = -bW * 0.48 + (bW * 0.96) * (i / (diagCount - 1));
    for (const sign of [-1, 1]) {
      dummy.position.set(x, bMidY, 0.02);
      dummy.rotation.set(0, 0, sign * 0.68);
      dummy.scale.set(1, 0.88, 1);
      dummy.updateMatrix();
      diagInst.setMatrixAt(dIdx++, dummy.matrix);
    }
  }
  diagInst.instanceMatrix.needsUpdate = true;
  diagInst.computeBoundingSphere();
  bumperGroup.add(diagInst);

  // Center decorative nested chrome diamond emblem above OD 028 plate
  for (const size of [0.42, 0.28, 0.16]) {
    const dFrame = new THREE.Mesh(new THREE.BoxGeometry(size, size, 0.032), chromeMat);
    dFrame.position.set(0, 1.15, 0.065);
    dFrame.rotation.z = Math.PI / 4;
    bumperGroup.add(dFrame);
    const innerCut = new THREE.Mesh(new THREE.BoxGeometry(size * 0.72, size * 0.72, 0.036), chassisMat);
    innerCut.position.set(0, 1.15, 0.066);
    innerCut.rotation.z = Math.PI / 4;
    bumperGroup.add(innerCut);
  }

  // Four small rectangular rear LED accent/strobe pods (2 left, 2 right)
  const bumperPodMats: THREE.MeshStandardMaterial[] = [];
  const podXs = [-1.42, -0.7, 0.7, 1.42];
  for (const px of podXs) {
    const pMat = new THREE.MeshStandardMaterial({
      map: bumperPodTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.4,
    });
    bumperPodMats.push(pMat);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.06), pMat);
    pod.position.set(px, 1.15, 0.075);
    bumperGroup.add(pod);
  }

  // Yellow commercial Indian license plate: OD 028 / T 474
  const plateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.38, 0.03),
    new THREE.MeshStandardMaterial({
      map: plateTex,
      roughness: 0.32,
      metalness: 0.18,
    })
  );
  plateMesh.position.set(0, 0.85, 0.1);
  bumperGroup.add(plateMesh);

  // Left & Right segmented red/amber taillights in chrome cages
  const taillightMats: THREE.MeshStandardMaterial[] = [];
  for (const [side, tex] of [
    [-1, tailLeftTex],
    [1, tailRightTex],
  ] as [number, THREE.CanvasTexture][]) {
    const tMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color('#dc2626'),
      emissiveMap: tex,
      emissiveIntensity: 1.0,
      roughness: 0.18,
      metalness: 0.1,
    });
    taillightMats.push(tMat);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.17, 0.045), tMat);
    lamp.position.set(side * 1.48, 0.79, 0.09);
    bumperGroup.add(lamp);
  }

  // Bright Red Rear Banner Strip: "MOY ANNA PRADY KEEP DISTANCE"
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(3.84, 0.24, 0.06),
    new THREE.MeshStandardMaterial({
      map: bannerTex,
      roughness: 0.28,
      metalness: 0.12,
    })
  );
  banner.position.set(0, 1.5, 0.095);
  bumperGroup.add(banner);

  group.add(bumperGroup);

  // --- 4. Center Fixed Chrome Truss Frame (6 columns wide) ---
  const centerTruss = new THREE.Group();
  // Vertical chrome posts across center frame
  for (const vx of [-centerHalfW, -1.24, 0, 1.24, centerHalfW]) {
    centerTruss.add(buildVerticalChromePost(vx, bTop, railRow1Y + 0.04, 0, chromeMat));
  }
  // Horizontal double-pipe rails matching every fixture row
  centerTruss.add(buildDoubleChromeRail(-centerHalfW, centerHalfW, railRow6Y - 0.06, 0, 0.12, chromeMat, darkChromeMat));
  centerTruss.add(buildDoubleChromeRail(-centerHalfW, centerHalfW, railRow5Y - 0.06, 0, 0.12, chromeMat, darkChromeMat));
  centerTruss.add(buildDoubleChromeRail(-centerHalfW, centerHalfW, railRow4TopY + 0.05, 0, 0.16, chromeMat, darkChromeMat));
  // Top LED strobe bar truss enclosure (bottom & top chrome chords)
  centerTruss.add(buildDoubleChromeRail(-centerHalfW, centerHalfW, strobeCenterY, 0, 0.44, chromeMat, darkChromeMat));

  // Inner vertical chrome riser bars behind Row 4 inverted heads (visible in photo!)
  for (const rx of [-1.55, -0.93, -0.31, 0.31, 0.93, 1.55]) {
    const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.55, 8), chromeMat);
    rPost.position.set(rx, 3.38, -0.18);
    centerTruss.add(rPost);
  }
  group.add(centerTruss);

  // --- 5. Hinged Left & Right Fold-Out Chrome Truss Wings ---
  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-centerHalfW, 0, 0);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(centerHalfW, 0, 0);

  const buildWingTruss = (side: -1 | 1): THREE.Group => {
    const wg = new THREE.Group();
    const xInner = 0;
    const xOuter = side * wingWidth;

    // Bottom chrome bumper extension rail aligned beneath red banner
    wg.add(buildDoubleChromeRail(xInner, xOuter, railRow6Y - 0.06, 0, 0.12, chromeMat, darkChromeMat));
    wg.add(buildDoubleChromeRail(xInner, xOuter, railRow5Y - 0.06, 0, 0.12, chromeMat, darkChromeMat));
    wg.add(buildDoubleChromeRail(xInner, xOuter, railRow4TopY + 0.05, 0, 0.16, chromeMat, darkChromeMat));
    wg.add(buildDoubleChromeRail(xInner, xOuter, strobeCenterY, 0, 0.44, chromeMat, darkChromeMat));

    // Inner hinge post & outer vertical chrome frame post
    wg.add(buildVerticalChromePost(side * 0.06, railRow6Y - 0.12, railRow1Y + 0.04, 0, chromeMat));
    wg.add(buildVerticalChromePost(xOuter, railRow6Y - 0.12, railRow1Y + 0.04, 0, chromeMat));

    // Hinge knuckles connecting wing to center body
    for (const hy of [1.8, 3.0, 4.2, 5.0]) {
      const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 12), darkChromeMat);
      knuckle.position.set(0, hy, 0.06);
      wg.add(knuckle);
    }

    // Rear angled chrome stabilizer brace behind the wing
    const braceLen = 1.65;
    const braceGeo = new THREE.CylinderGeometry(0.018, 0.018, braceLen, 8);
    for (const by of [2.4, 4.2]) {
      const brace = new THREE.Mesh(braceGeo, darkChromeMat);
      brace.position.set(side * 0.72, by, -0.35);
      brace.rotation.z = side * 1.15;
      brace.rotation.x = 0.45;
      wg.add(brace);
    }

    return wg;
  };

  leftWingPivot.add(buildWingTruss(-1));
  rightWingPivot.add(buildWingTruss(1));

  group.add(leftWingPivot);
  group.add(rightWingPivot);

  // --- 6. Stani Pro Audio Dual-18" Subwoofer Stacks (flanking Left & Right wings) ---
  const subAccentMats: THREE.MeshStandardMaterial[] = [];
  const subWooferMeshes: THREE.Mesh[] = [];
  const subCabMat = new THREE.MeshStandardMaterial({
    color: 0x10131a,
    roughness: 0.72,
    metalness: 0.25,
  });
  const subGrilleMat = new THREE.MeshStandardMaterial({
    map: staniGrilleTex,
    roughness: 0.45,
    metalness: 0.52,
  });
  const subBadgeMat = new THREE.MeshStandardMaterial({
    map: staniBadgeTex,
    roughness: 0.35,
    metalness: 0.28,
  });
  const subCabGeo = new THREE.BoxGeometry(1.56, 0.94, 0.92);
  const subFrontGeo = new THREE.PlaneGeometry(1.44, 0.82);
  const subBadgeGeo = new THREE.PlaneGeometry(1.12, 0.21);
  const subStripGeo = new THREE.BoxGeometry(1.46, 0.032, 0.025);
  const wooferRingGeo = new THREE.TorusGeometry(0.27, 0.018, 8, 22);
  const cornerGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

  for (const side of [-1, 1] as const) {
    const stackGroup = new THREE.Group();
    stackGroup.position.set(side * 4.78, 0, -0.08);
    stackGroup.rotation.y = -side * 0.16; // subtly toe-in toward center dancefloor

    // Protective rubber plinth base grounded flush at y = 0
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, 0.98), rubberMat);
    plinth.position.y = 0.06;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    stackGroup.add(plinth);

    // 3 stacked dual-18" horn/reflex subwoofer cabinets
    for (let row = 0; row < 3; row++) {
      const cy = 0.12 + 0.47 + row * 0.96;
      const cab = new THREE.Mesh(subCabGeo, subCabMat);
      cab.position.y = cy;
      cab.castShadow = true;
      cab.receiveShadow = true;
      stackGroup.add(cab);

      const front = new THREE.Mesh(subFrontGeo, subGrilleMat);
      front.position.set(0, cy, 0.464);
      stackGroup.add(front);

      // Subtle chrome corner guards
      for (const cx of [-0.74, 0.74]) {
        for (const dy of [-0.43, 0.43]) {
          const cg = new THREE.Mesh(cornerGeo, darkChromeMat);
          cg.position.set(cx, cy + dy, 0.43);
          stackGroup.add(cg);
        }
      }

      // Dynamic bass accent LED strip + woofer surround excursion rings
      const accentMat = new THREE.MeshStandardMaterial({
        color: 0x220507,
        emissive: new THREE.Color('#ef4444'),
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      subAccentMats.push(accentMat);

      const strip = new THREE.Mesh(subStripGeo, accentMat);
      strip.position.set(0, cy - 0.43, 0.472);
      stackGroup.add(strip);

      for (const wx of [-0.36, 0.36]) {
        const wRing = new THREE.Mesh(wooferRingGeo, accentMat);
        wRing.position.set(wx, cy - 0.03, 0.474);
        stackGroup.add(wRing);
        subWooferMeshes.push(wRing);
      }
    }

    // Top "STANI PRO AUDIO" header nameplate box
    const headerBox = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.32, 0.42), chassisMat);
    headerBox.position.set(0, 3.16, 0.16);
    stackGroup.add(headerBox);

    const badge = new THREE.Mesh(subBadgeGeo, subBadgeMat);
    badge.position.set(0, 3.16, 0.376);
    stackGroup.add(badge);

    // Compact twin line-array top speaker boxes crowning each sub stack
    const topArr = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 0.56), subCabMat);
    topArr.position.set(0, 3.55, 0.08);
    topArr.rotation.x = 0.08;
    topArr.castShadow = true;
    stackGroup.add(topArr);

    group.add(stackGroup);
  }

  // --- 7. Subtle Grounded DJ Booth Console Deck (adds scale & anchors DJ Booth camera POV) ---
  const boothGroup = new THREE.Group();
  boothGroup.position.set(0, 0, 5.85);
  const boothBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.96, 0.68), subCabMat);
  boothBody.position.y = 0.48;
  boothBody.castShadow = true;
  boothBody.receiveShadow = true;
  boothGroup.add(boothBody);

  const boothTop = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.06, 0.78), chromeMat);
  boothTop.position.y = 0.99;
  boothGroup.add(boothTop);

  // Subtle turntable platters + mixer strip on booth deck
  const deckGlowMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: new THREE.Color('#38bdf8'),
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  for (const dx of [-0.58, 0.58]) {
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.04, 20), chassisMat);
    platter.position.set(dx, 1.04, 0);
    boothGroup.add(platter);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.008, 6, 20).rotateX(Math.PI / 2), deckGlowMat);
    ring.position.set(dx, 1.045, 0);
    boothGroup.add(ring);
  }
  const mixer = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.36), chassisMat);
  mixer.position.set(0, 1.045, 0);
  boothGroup.add(mixer);
  group.add(boothGroup);

  // --- 8. Interactive 3D Audio Frequency Visualizer Spectrum Analyzer Panels on sides of truck ---
  const visBarMeshes: THREE.Mesh[] = [];
  const barGeo = new THREE.BoxGeometry(0.08, 0.95, 0.035);
  barGeo.translate(0, 0.5, 0); // origin at bottom

  for (const [sideX, rotY] of [
    [-1.76, Math.PI / 2],
    [1.76, -Math.PI / 2],
  ] as [number, number][]) {
    const visPanel = new THREE.Group();
    visPanel.position.set(sideX, 2.5, -2.8);
    visPanel.rotation.y = rotY;

    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 1.15, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.25, metalness: 0.85 })
    );
    visPanel.add(housing);

    const barCount = 18;
    for (let i = 0; i < barCount; i++) {
      const bx = -1.0 + i * (2.0 / (barCount - 1));
      const barMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 1.5,
        roughness: 0.2,
      });
      const bar = new THREE.Mesh(barGeo, barMat);
      bar.position.set(bx, -0.47, 0.04);
      visPanel.add(bar);
      visBarMeshes.push(bar);
    }
    group.add(visPanel);
  }

  const dispose = () => {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    for (const d of disposables) d.dispose();
    duskEnv.dispose();
  };

  return {
    group,
    leftWingPivot,
    rightWingPivot,
    bumperPodMats,
    taillightMats,
    headlightMats,
    subAccentMats,
    subWooferMeshes,
    visBarMeshes,
    nightEnvGroup,
    duskEnv,
    dayEnvGroup,
    studioFloorMesh,
    roadMesh,
    streetLampsGroup,
    dispose,
  };
}
