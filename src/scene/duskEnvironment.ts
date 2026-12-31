import * as THREE from 'three';
import {
  createArchitecturalGlassTexture,
  createConcreteTexture,
  createDrivewayTextures,
  createSoftGlowTexture,
} from './textures';

export interface DuskEnvironmentRefs {
  group: THREE.Group;
  skyMesh: THREE.Mesh;
  drivewayMesh: THREE.Mesh;
  uplightGlowMats: THREE.MeshBasicMaterial[];
  warmLights: THREE.PointLight[];
  dispose: () => void;
}

/**
 * Builds a clear pale blue-to-peach twilight sky dome shader.
 */
function createTwilightSkyDome(): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(95, 36, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#2c5282') }, // crisp dusk steel blue overhead
      uMidSky: { value: new THREE.Color('#8bb8db') }, // clear pale blue
      uHorizonCool: { value: new THREE.Color('#d9cfcf') }, // soft twilight blend
      uPeach: { value: new THREE.Color('#f7b589') }, // luminous peach horizon band
      uHorizonWarm: { value: new THREE.Color('#f2a072') }, // gentle dusk glow right at horizon
      uGround: { value: new THREE.Color('#1d2027') }, // dark wet stone ground bounce
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizonCool;
      uniform vec3 uPeach;
      uniform vec3 uHorizonWarm;
      uniform vec3 uGround;
      varying vec3 vWorldDir;

      void main() {
        float h = clamp(vWorldDir.y, -1.0, 1.0);

        // Clean atmospheric gradient: warm peach horizon -> pale blue -> deeper twilight blue zenith
        vec3 col = mix(uHorizonWarm, uPeach, smoothstep(-0.02, 0.11, h));
        col = mix(col, uHorizonCool, smoothstep(0.08, 0.24, h));
        col = mix(col, uMidSky, smoothstep(0.18, 0.42, h));
        col = mix(col, uZenith, smoothstep(0.38, 0.88, h));

        // Subtle warm twilight glow centered behind the truck (-Z)
        vec3 sunDir = normalize(vec3(0.0, 0.08, -1.0));
        float sunGlow = pow(max(dot(normalize(vWorldDir), sunDir), 0.0), 6.0);
        col += vec3(0.24, 0.12, 0.05) * sunGlow * smoothstep(-0.05, 0.05, h) * smoothstep(0.55, 0.05, h);

        // Fade cleanly below horizon
        if (h < 0.0) {
          col = mix(uGround, uHorizonWarm * 0.52, smoothstep(-0.22, 0.0, h));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Builds a realistic curved tropical frond geometry (palm / banana leaf shape)
 * oriented outward along +Z from origin with a graceful natural arch.
 */
function createCurvedLeafGeometry(length: number, width: number, archDrop: number): THREE.BufferGeometry {
  const segsL = 8;
  const segsW = 2;
  const geo = new THREE.PlaneGeometry(width, length, segsW, segsL);
  // Shift base of leaf to origin, extend along +Z
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, length * 0.5);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const t = z / length; // 0 base .. 1 tip

    // Taper leaf width smoothly at base and tip
    const taper = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const nx = x * (0.14 + 0.92 * taper);

    // Graceful parabolic droop + subtle V-fold along midrib
    const rise = Math.sin(t * Math.PI * 0.78) * (length * 0.28);
    const droop = -t * t * archDrop;
    const vFold = Math.abs(nx) * 0.18;

    pos.setXYZ(i, nx, rise + droop + vFold, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a multi-part tropical palm / courtyard tree with ringed curved trunk
 * and lush layered drooping fronds. Grounded at local y = 0.
 */
function createTropicalPalm(
  height: number,
  leanX: number,
  leanZ: number,
  trunkMat: THREE.Material,
  frondMat: THREE.Material,
  frondGeo: THREE.BufferGeometry
): THREE.Group {
  const g = new THREE.Group();

  // Curved organic trunk using TubeGeometry
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.35, height * 0.38, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.75, height * 0.72, leanZ * 0.7),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.14, 8, false);
  // Subtle natural flare at trunk base
  const tPos = trunkGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const py = tPos.getY(i);
    const factor = THREE.MathUtils.lerp(1.42, 0.62, THREE.MathUtils.clamp(py / height, 0, 1));
    const center = curve.getPointAt(THREE.MathUtils.clamp(py / height, 0, 1));
    tPos.setX(i, center.x + (tPos.getX(i) - center.x) * factor);
    tPos.setZ(i, center.z + (tPos.getZ(i) - center.z) * factor);
  }
  trunkGeo.computeVertexNormals();

  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Crown cluster of layered arching fronds
  const crown = new THREE.Group();
  crown.position.set(leanX, height - 0.05, leanZ);
  const rings = [
    { count: 6, pitch: -0.58, scale: 0.78, yOff: 0.16, rotOff: 0 },
    { count: 8, pitch: -0.18, scale: 1.04, yOff: 0.06, rotOff: 0.38 },
    { count: 6, pitch: 0.24, scale: 0.92, yOff: -0.05, rotOff: 0.18 },
  ];
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const f = new THREE.Mesh(frondGeo, frondMat);
      const yaw = (i / ring.count) * Math.PI * 2 + ring.rotOff;
      f.position.y = ring.yOff;
      f.rotation.order = 'YXZ';
      f.rotation.y = yaw;
      f.rotation.x = ring.pitch + (Math.sin(i * 3.1) * 0.06);
      f.scale.setScalar(ring.scale * (0.94 + Math.sin(i * 2.3) * 0.08));
      crown.add(f);
    }
  }
  g.add(crown);

  return g;
}

/**
 * Creates a modern glass-and-concrete architectural wing flanking the driveway.
 * Grounded at local y = 0, facing inward toward the driveway center (X=0).
 */
function createModernBuildingWing(
  side: -1 | 1,
  concreteMat: THREE.Material,
  darkSteelMat: THREE.Material,
  glassMat: THREE.Material,
  soffitGlowMat: THREE.Material
): THREE.Group {
  const wing = new THREE.Group();
  const faceDir = -side; // inward toward driveway

  // Main two-story concrete backing volume
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.6, 22), concreteMat);
  mainBody.position.set(side * 2.8, 4.3, 0);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  wing.add(mainBody);

  // Recessed floor-to-ceiling tinted architectural glass curtain wall facing driveway
  const glassWall = new THREE.Mesh(new THREE.PlaneGeometry(19.6, 7.2), glassMat);
  glassWall.position.set(faceDir * 0.02, 4.0, 0);
  glassWall.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
  wing.add(glassWall);

  // Deep cantilevered concrete roof overhang slab
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.55, 24.4), concreteMat);
  roofSlab.position.set(side * 1.9, 8.55, 0);
  roofSlab.castShadow = true;
  roofSlab.receiveShadow = true;
  wing.add(roofSlab);

  // Dark anodized aluminum fascia trim along roof overhang
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 24.5), darkSteelMat);
  fascia.position.set(side * -1.88, 8.55, 0);
  wing.add(fascia);

  // Mid-level horizontal concrete balcony slab separating ground & upper floor
  const midSlab = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.34, 22.8), concreteMat);
  midSlab.position.set(side * 2.2, 4.35, 0);
  midSlab.receiveShadow = true;
  wing.add(midSlab);

  // Slender architectural concrete columns supporting the cantilever
  for (const cz of [-9.4, -3.2, 3.0, 9.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.52, 8.4, 0.58), concreteMat);
    col.position.set(side * -1.15, 4.2, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    wing.add(col);
  }

  // Warm recessed architectural linear cove lights tucked under the soffit and mid-slab
  const soffitStrip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 22.2), soffitGlowMat);
  soffitStrip.position.set(side * -1.2, 8.24, 0);
  wing.add(soffitStrip);

  const midStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 21.4), soffitGlowMat);
  midStrip.position.set(side * -0.95, 4.16, 0);
  wing.add(midStrip);

  // Sleek low concrete planter wall base running along the facade
  const curbWall = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 23.6), concreteMat);
  curbWall.position.set(side * -1.95, 0.21, 0);
  curbWall.receiveShadow = true;
  wing.add(curbWall);

  // Dark soil bed inside concrete planter
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x1b1916, roughness: 0.96, metalness: 0.02 });
  const soil = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 23.1), soilMat);
  soil.position.set(side * -1.95, 0.4, 0);
  wing.add(soil);

  // Warm golden recessed horizontal uplight strip at planter base lip
  const baseGlow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 23.4), soffitGlowMat);
  baseGlow.position.set(side * -2.92, 0.39, 0);
  wing.add(baseGlow);

  return wing;
}

/**
 * Builds the complete symmetrical Dusk Architectural Driveway environment:
 * - Pale blue-to-peach twilight sky dome
 * - Wide damp wet stone-paved driveway reflecting warm uplights
 * - Symmetrical modern glass-and-concrete buildings on left & right
 * - Low rear courtyard architectural wall keeping the twilight sky open behind the truck
 * - Lush tropical palms & broad-leaf foliage clusters
 * - Warm golden architectural uplighting + wet pavement reflection glow pools
 */
export function buildDuskEnvironment(maxAnisotropy: number): DuskEnvironmentRefs {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const skyMesh = createTwilightSkyDome();
  group.add(skyMesh);

  const drivewayTex = createDrivewayTextures(maxAnisotropy);
  const concreteTex = createConcreteTexture(maxAnisotropy);
  const glassTex = createArchitecturalGlassTexture(maxAnisotropy);
  const glowTex = createSoftGlowTexture();

  disposables.push(
    drivewayTex.map,
    drivewayTex.roughnessMap,
    drivewayTex.bumpMap,
    concreteTex.map,
    concreteTex.roughnessMap,
    glassTex.map,
    glassTex.emissiveMap,
    glowTex
  );

  // Wide wet stone paved driveway reflecting twilight sky & golden uplighting
  const drivewayMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110),
    new THREE.MeshStandardMaterial({
      map: drivewayTex.map,
      roughnessMap: drivewayTex.roughnessMap,
      bumpMap: drivewayTex.bumpMap,
      bumpScale: 0.035,
      roughness: 0.62,
      metalness: 0.18,
      envMapIntensity: 1.35,
    })
  );
  drivewayMesh.rotation.x = -Math.PI / 2;
  drivewayMesh.position.y = -0.002;
  drivewayMesh.receiveShadow = true;
  group.add(drivewayMesh);

  // Architectural PBR materials
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex.map,
    roughnessMap: concreteTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.06,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e24,
    roughness: 0.42,
    metalness: 0.78,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    map: glassTex.map,
    emissive: new THREE.Color('#ffb85c'),
    emissiveMap: glassTex.emissiveMap,
    emissiveIntensity: 0.92,
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.4,
  });

  const soffitGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffd58a,
  });

  // Symmetrical modern glass-and-concrete buildings framing both sides of the wide driveway
  for (const side of [-1, 1] as const) {
    const wing = createModernBuildingWing(side, concreteMat, darkSteelMat, glassMat, soffitGlowMat);
    wing.position.set(side * 9.8, 0, -4.5);
    group.add(wing);
  }

  // Low sleek architectural courtyard wall far behind the truck (preserves wide open peach-to-blue sky)
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(34, 1.85, 0.7), concreteMat);
  rearWall.position.set(0, 0.925, -18.5);
  rearWall.receiveShadow = true;
  group.add(rearWall);

  const rearCap = new THREE.Mesh(new THREE.BoxGeometry(34.4, 0.14, 0.92), darkSteelMat);
  rearCap.position.set(0, 1.9, -18.5);
  group.add(rearCap);

  const rearCove = new THREE.Mesh(new THREE.BoxGeometry(33.2, 0.06, 0.1), soffitGlowMat);
  rearCove.position.set(0, 1.78, -18.1);
  group.add(rearCove);

  // Subtle decorative horizontal water/stone accent border framing the wide driveway lane
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0x3b4048,
    roughness: 0.72,
    metalness: 0.1,
  });
  for (const side of [-1, 1] as const) {
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 34), borderMat);
    border.position.set(side * 6.55, 0.02, -3.5);
    border.receiveShadow = true;
    group.add(border);
  }

  // --- Lush Tropical Foliage (Palms, Broad-Leaf Plants & Layered Shrubs) ---
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4b3b2c,
    roughness: 0.94,
    metalness: 0.02,
  });

  const palmFrondMat = new THREE.MeshStandardMaterial({
    color: 0x2f5f2e,
    roughness: 0.56,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const broadLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3a6e31,
    roughness: 0.44,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const palmFrondGeo = createCurvedLeafGeometry(2.55, 0.68, 1.15);
  const shrubLeafGeo = createCurvedLeafGeometry(1.18, 0.52, 0.48);

  // Symmetrical hero tropical palms flanking both sides of the truck driveway
  const palmSpecs = [
    { side: -1, z: -13.2, h: 6.8, lx: 0.55, lz: 0.3 },
    { side: -1, z: -6.2, h: 5.9, lx: 0.48, lz: -0.2 },
    { side: -1, z: 1.5, h: 6.4, lx: 0.52, lz: 0.25 },
    { side: 1, z: -13.2, h: 6.6, lx: -0.55, lz: 0.3 },
    { side: 1, z: -6.2, h: 6.1, lx: -0.48, lz: -0.2 },
    { side: 1, z: 1.5, h: 6.3, lx: -0.52, lz: 0.25 },
    // Far rear flank silhouettes
    { side: -1, z: -19.6, h: 7.4, lx: 0.35, lz: 0.4 },
    { side: 1, z: -19.6, h: 7.2, lx: -0.35, lz: 0.4 },
  ];

  for (const spec of palmSpecs) {
    const px = spec.side * (Math.abs(spec.z) > 17 ? 10.6 : 7.85);
    const palm = createTropicalPalm(spec.h, spec.lx, spec.lz, trunkMat, palmFrondMat, palmFrondGeo);
    palm.position.set(px, 0.4, spec.z);
    group.add(palm);
  }

  // Dense lush tropical understory foliage clusters along both planter beds via InstancedMesh
  const clusterCount = 24;
  const leavesPerCluster = 11;
  const totalShrubLeaves = clusterCount * leavesPerCluster;
  const shrubInst = new THREE.InstancedMesh(shrubLeafGeo, broadLeafMat, totalShrubLeaves);
  const dummy = new THREE.Object3D();
  const leafColor = new THREE.Color();
  const greens = ['#265224', '#336b2c', '#3d7d31', '#4c8234', '#2e5f2b'];
  let idx = 0;

  let sSeed = 9001;
  const sRand = () => {
    sSeed = (sSeed * 16807) % 2147483647;
    return (sSeed - 1) / 2147483646;
  };

  for (let c = 0; c < clusterCount; c++) {
    const side = c % 2 === 0 ? -1 : 1;
    const rowIdx = Math.floor(c / 2);
    const cz = -15.0 + rowIdx * 2.0 + (sRand() - 0.5) * 0.6;
    const cx = side * (7.55 + (sRand() - 0.5) * 0.65);

    for (let l = 0; l < leavesPerCluster; l++) {
      const yaw = (l / leavesPerCluster) * Math.PI * 2 + sRand() * 0.45;
      const pitch = -0.35 - sRand() * 0.72;
      const sc = 0.68 + sRand() * 0.65;
      dummy.position.set(cx + (sRand() - 0.5) * 0.4, 0.42 + sRand() * 0.35, cz + (sRand() - 0.5) * 0.4);
      dummy.rotation.order = 'YXZ';
      dummy.rotation.set(pitch, yaw, (sRand() - 0.5) * 0.2);
      dummy.scale.set(sc, sc, sc * (0.9 + sRand() * 0.3));
      dummy.updateMatrix();
      shrubInst.setMatrixAt(idx, dummy.matrix);
      leafColor.set(greens[Math.floor(sRand() * greens.length)]);
      shrubInst.setColorAt(idx, leafColor);
      idx++;
    }
  }
  shrubInst.instanceMatrix.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  group.add(shrubInst);

  // --- Warm Golden Uplighting Fixtures & Wet Stone Reflections ---
  const uplightGlowMats: THREE.MeshBasicMaterial[] = [];
  const capGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.08, 12);
  const lensGeo = new THREE.CircleGeometry(0.11, 12);
  lensGeo.rotateX(-Math.PI / 2);
  const coneGeo = new THREE.CylinderGeometry(1.15, 0.12, 4.4, 14, 1, true);
  coneGeo.translate(0, 2.2, 0);
  const poolGeo = new THREE.PlaneGeometry(4.6, 5.2);
  poolGeo.rotateX(-Math.PI / 2);

  const fixtureZs = [-13.2, -9.7, -6.2, -2.5, 1.5, 5.2];
  for (const side of [-1, 1] as const) {
    for (const fz of fixtureZs) {
      const fx = side * 6.95;

      // Ground recessed brass/steel uplight bezel
      const cap = new THREE.Mesh(capGeo, darkSteelMat);
      cap.position.set(fx, 0.04, fz);
      group.add(cap);

      const lensMat = new THREE.MeshBasicMaterial({ color: 0xffdf99 });
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(fx, 0.082, fz);
      group.add(lens);

      // Soft warm golden uplight wash cone skimming foliage & concrete wall
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      uplightGlowMats.push(coneMat);
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(fx + side * 0.25, 0.08, fz);
      cone.rotation.z = side * -0.18;
      group.add(cone);

      // Soft warm golden reflection pool across wet stone driveway pavers
      const poolMat = new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xffaa3b,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      uplightGlowMats.push(poolMat);
      const pool = new THREE.Mesh(poolGeo, poolMat);
      pool.position.set(side * 5.65, 0.014, fz);
      group.add(pool);
    }
  }

  // Broad subtle golden building bounce reflection pools flanking the truck tires
  for (const side of [-1, 1] as const) {
    const washMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffb85c,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    uplightGlowMats.push(washMat);
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 16), washMat);
    wash.rotation.x = -Math.PI / 2;
    wash.position.set(side * 5.2, 0.012, -3.5);
    group.add(wash);
  }

  // Real warm golden point lights to cast gleaming amber reflections onto the truck's chrome truss & wet stone
  const warmLights: THREE.PointLight[] = [];
  for (const [lx, ly, lz, intensity] of [
    [-6.6, 2.2, 1.5, 22],
    [6.6, 2.2, 1.5, 22],
    [-6.8, 2.6, -7.2, 18],
    [6.8, 2.6, -7.2, 18],
  ] as [number, number, number, number][]) {
    const pl = new THREE.PointLight('#ffb85c', intensity, 22, 1.6);
    pl.position.set(lx, ly, lz);
    group.add(pl);
    warmLights.push(pl);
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
  };

  return {
    group,
    skyMesh,
    drivewayMesh,
    uplightGlowMats,
    warmLights,
    dispose,
  };
}
