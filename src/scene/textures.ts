import * as THREE from 'three';

/**
 * Procedural canvas texture generators (zero external files / zero 404s)
 * tuned specifically for the MOY ANNA PRADY / OD 028 T 474 DJ Light Truck.
 */

export function createRoadTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  cCtx.fillStyle = '#12151d';
  cCtx.fillRect(0, 0, size, size);

  // Fine asphalt mineral aggregate grain
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 16 + Math.floor(Math.random() * 24);
    cCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    cCtx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear tracks
  const gradL = cCtx.createLinearGradient(0, 0, size, 0);
  gradL.addColorStop(0.0, 'rgba(0,0,0,0)');
  gradL.addColorStop(0.28, 'rgba(0,0,0,0.28)');
  gradL.addColorStop(0.36, 'rgba(0,0,0,0)');
  gradL.addColorStop(0.64, 'rgba(0,0,0,0)');
  gradL.addColorStop(0.72, 'rgba(0,0,0,0.28)');
  gradL.addColorStop(1.0, 'rgba(0,0,0,0)');
  cCtx.fillStyle = gradL;
  cCtx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 12);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  // Damp asphalt roughness map for subtle realistic beam reflections
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#7c7c7c';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 95; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 18 + Math.random() * 72;
    const grad = rCtx.createRadialGradient(x, y, 0, x, y, r);
    const val = Math.random() > 0.5 ? 52 : 148;
    grad.addColorStop(0, `rgba(${val},${val},${val},0.34)`);
    grad.addColorStop(1, 'rgba(124,124,124,0)');
    rCtx.fillStyle = grad;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 12);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

/**
 * Exact bright red banner strip below Row 6 moving heads:
 * "MOY ANNA PRADY KEEP DISTANCE"
 */
export function createBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 112;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Vivid reflective truck red background
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#e51923');
  grad.addColorStop(0.5, '#cc0f1a');
  grad.addColorStop(1, '#a90c14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Thin crisp dark metallic lip top & bottom
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, w, 5);
  ctx.fillRect(0, h - 5, w, 5);

  // Crisp upright white capital lettering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = 4;
  ctx.font = '700 56px "Barlow Condensed", "Arial Narrow", "Impact", sans-serif';
  ctx.save();
  ctx.translate(w / 2, h / 2 + 2);
  ctx.scale(1.12, 1.0);
  ctx.fillText('SM AUDIO KEEP DISTANCE', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Exact yellow Indian commercial license plate:
 * OD 028
 * T 474
 */
export function createLicensePlateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 340;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich commercial yellow base
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#facc15');
  grad.addColorStop(0.5, '#eab308');
  grad.addColorStop(1, '#d99b06');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Embossed dark rounded border
  ctx.strokeStyle = '#171717';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Subtle inner metallic sheen highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Mounting bolts top corners
  ctx.fillStyle = '#334155';
  for (const bx of [58, w - 58]) {
    ctx.beginPath();
    ctx.arc(bx, 48, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Embossed plate text
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 128px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText('OD 028', w / 2, 122);
  ctx.fillText('T 474', w / 2, 242);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Horizontal LED matrix strobe/blinder panel face (12 × 5 crisp square diodes)
 * matching the bright white LED bar across Row 2 in the photo.
 */
export function createStrobeMatrixTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark reflector cavity behind LEDs
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  // Outer frame bezel
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  const cols = 12;
  const rows = 5;
  const padX = 24;
  const padY = 24;
  const cellW = (w - padX * 2) / cols;
  const cellH = (h - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = padX + c * cellW + cellW / 2;
      const cy = padY + r * cellH + cellH / 2;
      const dw = cellW * 0.72;
      const dh = cellH * 0.72;

      // Soft LED dome glow
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, Math.max(dw, dh) * 0.6);
      grad.addColorStop(0.0, '#ffffff');
      grad.addColorStop(0.55, '#e2efff');
      grad.addColorStop(1.0, '#93c5fd');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - dw / 2, cy - dh / 2, dw, dh);

      // Subtle diode seam outline
      ctx.strokeStyle = 'rgba(15,23,42,0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - dw / 2, cy - dh / 2, dw, dh);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Rear segmented red/amber truck taillight bar texture.
 */
export function createTaillightTexture(maxAnisotropy: number, flip = false): THREE.CanvasTexture {
  const w = 256;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#200608';
  ctx.fillRect(0, 0, w, h);

  // Red main brake/tail lens
  const redX = flip ? 74 : 8;
  const ambX = flip ? 8 : 186;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(redX, 10, 172, h - 20);

  // Reverse/clear strip accent
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(redX + 18, h - 32, 136, 14);

  // Amber turn indicator section
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(ambX, 10, 62, h - 20);

  // Lens vertical Fresnel ribs
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let x = 8; x < w - 8; x += 10) {
    ctx.fillRect(x, 10, 3, h - 20);
  }

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Procedural chrome/white-framed rear bumper LED accent pod (4 of them in the photo).
 */
export function createBumperPodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 128;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, w, h);

  // Bright chrome/white frame ring
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Dark inner acoustic/LED cavity
  ctx.fillStyle = '#0c0f16';
  ctx.fillRect(22, 22, w - 44, h - 44);

  // Subtle metallic grid hint
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let y = 30; y < h - 30; y += 10) {
    for (let x = 30; x < w - 30; x += 10) {
      ctx.fillRect(x, y, 4, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Truck side panel texture for authentic 360-degree orbiting.
 */
export function createTruckSideTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Glossy dark charcoal/navy roadshow coach body
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#141925');
  grad.addColorStop(0.55, '#0d111a');
  grad.addColorStop(1, '#1a1f2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Corrugated steel vertical panel seams
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 3;
  for (let x = 64; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, h - 24);
    ctx.stroke();
  }

  // Red & amber highway reflective stripes along the lower skirt
  ctx.fillStyle = '#cc1520';
  ctx.fillRect(0, h - 98, w, 26);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, h - 62, w, 12);

  // Subtle side brand mark
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'italic 700 84px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText('SM AUDIO', w / 2, h * 0.42);

  ctx.fillStyle = 'rgba(245,158,11,0.9)';
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.fillText('SOUND & LIGHT ROADSHOW · OD 028 T 474', w / 2, h * 0.56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Heavy-duty rubber tire tread texture.
 */
export function createTireTreadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181a1e';
  ctx.fillRect(0, 0, w, h);

  // Longitudinal tread grooves
  ctx.fillStyle = '#090a0c';
  for (const gx of [46, 98, 154, 206]) {
    ctx.fillRect(gx, 0, 12, h);
  }
  // Cross lug cuts
  for (let y = 0; y < h; y += 32) {
    ctx.fillRect(10, y, w - 20, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Black rubber mudflap texture with realistic subtle road dust speckles (visible in photo).
 */
export function createMudflapTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#16181d';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const a = 0.08 + Math.random() * 0.22;
    ctx.fillStyle = `rgba(203,213,225,${a})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.26, 'rgba(255,255,255,0.62)');
  grad.addColorStop(0.58, 'rgba(255,255,255,0.16)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Multi-lobe organic billowing cloud texture for realistic continuous concert smoke.
 */
export function createSmokeCloudTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const lobes: [number, number, number, number][] = [
    [128, 128, 92, 0.42],
    [94, 118, 66, 0.3],
    [160, 122, 68, 0.28],
    [122, 92, 58, 0.24],
    [136, 158, 64, 0.22],
    [82, 148, 48, 0.16],
    [176, 150, 50, 0.16],
  ];

  for (const [cx, cy, r, alpha] of lobes) {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    grad.addColorStop(0.0, `rgba(255,255,255,${alpha})`);
    grad.addColorStop(0.45, `rgba(240,244,248,${alpha * 0.58})`);
    grad.addColorStop(0.8, `rgba(220,228,238,${alpha * 0.18})`);
    grad.addColorStop(1.0, 'rgba(220,228,238,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(0,0,0,0.78)');
  grad.addColorStop(0.52, 'rgba(0,0,0,0.34)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Tiny procedural Moving-Head DMX display badge texture for crisp realism up close.
 */
export function createDmxBadgeTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 48;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(42, 12, 44, 22);

  ctx.fillStyle = '#94a3b8';
  for (const bx of [16, 28, 96, 108]) {
    ctx.beginPath();
    ctx.arc(bx, 24, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Wide paved wet stone driveway textures (albedo, roughness, bump) for the
 * architectural dusk environment with realistic damp reflective puddle variation.
 */
export function createDrivewayTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const cols = 8;
  const rows = 12;
  const cellW = size / cols;
  const cellH = size / rows;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Dark wet mortar grout base
  cCtx.fillStyle = '#1f2228';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#383838'; // moist glossy grout crevices
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);

  // Staggered architectural basalt/sandstone pavers
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    const xOffset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const px = c * cellW + xOffset + 4;
      const py = r * cellH + 4;
      const pw = cellW - 8;
      const ph = cellH - 8;

      const tone = 44 + Math.floor(rand() * 24);
      const warmShift = Math.floor(rand() * 8) - 2;
      cCtx.fillStyle = `rgb(${tone + warmShift}, ${tone + Math.floor(warmShift * 0.5)}, ${tone + 4})`;
      cCtx.fillRect(px, py, pw, ph);

      // Subtle mineral grain per paver
      for (let g = 0; g < 65; g++) {
        const gx = px + rand() * pw;
        const gy = py + rand() * ph;
        const gv = tone + Math.floor((rand() - 0.5) * 20);
        cCtx.fillStyle = `rgba(${gv},${gv},${gv + 3},0.35)`;
        cCtx.fillRect(gx, gy, 3 + rand() * 5, 2 + rand() * 4);
      }

      // Per-stone damp roughness variation (glossy wet patches mixed with satin stone)
      const baseRough = 65 + Math.floor(rand() * 75);
      rCtx.fillStyle = `rgb(${baseRough},${baseRough},${baseRough})`;
      rCtx.fillRect(px, py, pw, ph);

      // Raised bevel height in bump map
      const bh = 165 + Math.floor(rand() * 45);
      bCtx.fillStyle = `rgb(${bh},${bh},${bh})`;
      bCtx.fillRect(px, py, pw, ph);
    }
  }

  // Broad damp rainwater puddle gloss zones reflecting twilight sky & golden uplights
  for (let i = 0; i < 28; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 85 + rand() * 165;
    const grad = rCtx.createRadialGradient(x, y, rad * 0.1, x, y, rad);
    const wetVal = 20 + Math.floor(rand() * 26); // mirror-slick wet stone
    grad.addColorStop(0, `rgba(${wetVal},${wetVal},${wetVal},0.85)`);
    grad.addColorStop(0.55, `rgba(${wetVal + 20},${wetVal + 20},${wetVal + 20},0.45)`);
    grad.addColorStop(1, 'rgba(90,90,90,0)');
    rCtx.fillStyle = grad;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();

    // Slightly darken wet stone color for physical realism
    const cGrad = cCtx.createRadialGradient(x, y, rad * 0.1, x, y, rad);
    cGrad.addColorStop(0, 'rgba(10,13,18,0.28)');
    cGrad.addColorStop(1, 'rgba(10,13,18,0)');
    cCtx.fillStyle = cGrad;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 10);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 10);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 10);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap, bumpMap };
}

/**
 * Board-formed architectural concrete wall texture with tie-rod holes and seam lines.
 */
export function createConcreteTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const ctx = cCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = w;
  rCanvas.height = h;
  const rCtx = rCanvas.getContext('2d')!;

  ctx.fillStyle = '#5c616a';
  ctx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, w, h);

  // Subtle horizontal concrete formwork planks
  for (let y = 0; y < h; y += 64) {
    const shade = 82 + Math.floor(Math.random() * 18);
    ctx.fillStyle = `rgb(${shade + 4},${shade + 2},${shade})`;
    ctx.fillRect(0, y, w, 63);
    ctx.fillStyle = 'rgba(20,24,30,0.28)';
    ctx.fillRect(0, y + 62, w, 2);

    const rv = 185 + Math.floor(Math.random() * 40);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, w, 64);
  }

  // Fine mineral noise
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = 70 + Math.floor(Math.random() * 45);
    ctx.fillStyle = `rgba(${v},${v},${v + 2},0.16)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Vertical panel joints and tie-rod recesses
  ctx.fillStyle = 'rgba(25,28,34,0.34)';
  for (let x = 0; x < w; x += 256) {
    ctx.fillRect(x, 0, 3, h);
  }
  ctx.fillStyle = '#2d323b';
  for (let y = 32; y < h; y += 128) {
    for (const x of [64, 192, 320, 448]) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1.5);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 1.5);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

/**
 * Modern architectural glass curtain-wall texture with warm golden interior glow
 * and crisp dark anodized aluminum mullions.
 */
export function createArchitecturalGlassTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const ctx = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = w;
  eCanvas.height = h;
  const eCtx = eCanvas.getContext('2d')!;

  ctx.fillStyle = '#1b2638';
  ctx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const cols = 4;
  const rows = 2;
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * cw + 8;
      const py = r * ch + 8;
      const pw = cw - 16;
      const ph = ch - 16;

      // Sky reflection hint inside dark tinted glass
      const skyGrad = ctx.createLinearGradient(0, py, 0, py + ph);
      skyGrad.addColorStop(0, '#365475');
      skyGrad.addColorStop(0.55, '#2b394e');
      skyGrad.addColorStop(1, '#4f3a36');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(px, py, pw, ph);

      // Warm golden interior lighting visible through select modern glass bays
      const lit = (r === 1 && c !== 2) || (r === 0 && (c === 1 || c === 2));
      if (lit) {
        const gGrad = eCtx.createLinearGradient(0, py, 0, py + ph);
        gGrad.addColorStop(0, '#ffe2a6');
        gGrad.addColorStop(0.45, '#f5a94c');
        gGrad.addColorStop(1, '#6b3e18');
        eCtx.fillStyle = gGrad;
        eCtx.fillRect(px, py, pw, ph);

        // Subtle interior ceiling slat silhouette
        eCtx.fillStyle = 'rgba(20,14,10,0.42)';
        eCtx.fillRect(px, py + ph * 0.68, pw, ph * 0.32);

        ctx.fillStyle = 'rgba(255,205,120,0.28)';
        ctx.fillRect(px, py, pw, ph);
      } else {
        const dimGrad = eCtx.createLinearGradient(0, py, 0, py + ph);
        dimGrad.addColorStop(0, '#332417');
        dimGrad.addColorStop(1, '#0e0b08');
        eCtx.fillStyle = dimGrad;
        eCtx.fillRect(px, py, pw, ph);
      }
    }
  }

  // Dark anodized aluminum mullions
  ctx.fillStyle = '#0e131b';
  eCtx.fillStyle = '#000000';
  for (let c = 0; c <= cols; c++) {
    ctx.fillRect(c * cw - 6, 0, 12, h);
    eCtx.fillRect(c * cw - 6, 0, 12, h);
  }
  for (let r = 0; r <= rows; r++) {
    ctx.fillRect(0, r * ch - 6, w, 12);
    eCtx.fillRect(0, r * ch - 6, w, 12);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(eCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  return { map, emissiveMap };
}

/**
 * Heavy-duty perforated steel subwoofer grille + recessed dual 18-inch cones
 * for the flanking Stani Pro Audio stacks.
 */
export function createStaniSubGrilleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c0f15';
  ctx.fillRect(0, 0, w, h);

  // Dual recessed 18" circular driver silhouettes behind mesh grille
  for (const cx of [w * 0.27, w * 0.73]) {
    const cy = h * 0.54;
    const rad = h * 0.34;
    const coneGrad = ctx.createRadialGradient(cx, cy, rad * 0.12, cx, cy, rad);
    coneGrad.addColorStop(0.0, '#1e2430');
    coneGrad.addColorStop(0.28, '#0b0e13');
    coneGrad.addColorStop(0.76, '#1a202c');
    coneGrad.addColorStop(0.92, '#090b10');
    coneGrad.addColorStop(1.0, '#000000');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();

    // Subtle red acoustic surround accent ring
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.9, 0, Math.PI * 2);
    ctx.stroke();

    // Center dust cap
    ctx.fillStyle = '#11151d';
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine hexagonal-style acoustic mesh overlay
  ctx.fillStyle = 'rgba(20, 26, 36, 0.42)';
  for (let y = 0; y < h; y += 8) {
    for (let x = (y % 16 === 0 ? 0 : 4); x < w; x += 8) {
      ctx.fillRect(x, y, 3, 3);
    }
  }

  // Outer protective cabinet bezel
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Crisp metal nameplate banner reading "STANI PRO AUDIO" for subwoofer stacks.
 */
export function createStaniBadgeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f131a';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText('SM AUDIO', w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Segmented Red Wave LED bar diffuser face (vertical linear pixel bar).
 */
export function createRedWaveBarTexture(): THREE.CanvasTexture {
  const w = 64;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c0f16';
  ctx.fillRect(0, 0, w, h);

  const segs = 12;
  const pad = 8;
  const segH = (h - pad * 2) / segs;
  for (let i = 0; i < segs; i++) {
    const y = pad + i * segH + 2;
    const grad = ctx.createLinearGradient(0, y, w, y);
    grad.addColorStop(0.0, '#64748b');
    grad.addColorStop(0.25, '#e2e8f0');
    grad.addColorStop(0.5, '#ffffff');
    grad.addColorStop(0.75, '#e2e8f0');
    grad.addColorStop(1.0, '#64748b');
    ctx.fillStyle = grad;
    ctx.fillRect(8, y, w - 16, segH - 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
