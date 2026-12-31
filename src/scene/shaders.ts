import * as THREE from 'three';

/**
 * Calibrated volumetric Sharpy/Beam shader for 60 overlapping additive beams.
 * Lower base alpha per beam ensures rich saturated colors without whiteout blowout.
 */
export function createVolumetricBeamMaterial(color: THREE.ColorRepresentation): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: 1.0 },
      uHaze: { value: 0.68 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uHaze;
      uniform float uTime;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        // vUv.y = 1 near lens tip, 0 at far beam end
        float axial = pow(clamp(vUv.y, 0.0, 1.0), 1.38);
        float tipFade = smoothstep(1.0, 0.94, vUv.y);
        float farFade = smoothstep(0.0, 0.25, vUv.y);

        // Soft Fresnel falloff eliminates hard cone edges
        vec3 viewDir = normalize(vViewPos);
        float ndv = abs(dot(normalize(vNormalView), viewDir));
        float edge = pow(ndv, 2.15);

        // Atmospheric haze striations
        float n1 = noise(vec2(vUv.x * 7.0 + uTime * 0.06, vUv.y * 4.0 + uTime * 0.18));
        float hazeMod = mix(1.0, 0.68 + 0.48 * n1, uHaze);

        // Intense white-hot beam aperture core
        float coreBoost = pow(clamp(vUv.y, 0.0, 1.0), 5.5) * 0.48;

        // Tuned specifically for 60 overlapping beams so hues stay vivid
        float alpha = (axial * edge * hazeMod * 0.38 + coreBoost * edge * 0.48) * tipFade * farFade * uIntensity;
        vec3 col = mix(uColor, vec3(1.0), clamp(coreBoost * 0.65, 0.0, 0.55));

        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Pressurized CO2 cryo jet plume shader.
 */
export function createCo2PlumeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uColor: { value: new THREE.Color('#dbeafe') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float edge = pow(abs(dot(normalize(vNormalView), viewDir)), 1.6);

        float n = noise(vec2(vUv.x * 7.0, vUv.y * 5.0 - uTime * 7.5));
        float n2 = noise(vec2(vUv.x * 13.0 + 1.3, vUv.y * 10.0 - uTime * 11.0));
        float billow = 0.45 + 0.75 * (n * 0.6 + n2 * 0.4);

        float vertical = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float alpha = edge * billow * vertical * uIntensity * 0.82;

        gl_FragColor = vec4(uColor * alpha * 1.1, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
