import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';

export interface MaterialLibrary {
  polishedGold: THREE.MeshPhysicalMaterial;
  brushedGold: THREE.MeshPhysicalMaterial;
  obsidianStone: THREE.MeshStandardMaterial;
  midnightMarbleFloor: THREE.MeshStandardMaterial;
  satinNavy: THREE.MeshStandardMaterial;
  ivoryPaper: THREE.MeshStandardMaterial;
  amberEmissive: THREE.MeshStandardMaterial;
  violetEmissive: THREE.MeshStandardMaterial;
  crystalGlass: THREE.MeshPhysicalMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  waxSealMat: THREE.MeshStandardMaterial;
  portalVeilMat: THREE.ShaderMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): MaterialLibrary {
  // Burnished realistic metallic gold (not blown-out yellow/white)
  const polishedGold = new THREE.MeshPhysicalMaterial({
    color: 0xc8a040,
    map: textures.goldColor,
    roughnessMap: textures.goldRoughness,
    bumpMap: textures.goldBump,
    bumpScale: 0.018,
    metalness: 0.96,
    roughness: 0.28,
    clearcoat: 0.34,
    clearcoatRoughness: 0.22,
    anisotropy: isSoftwareGl ? 0 : 0.7,
    envMapIntensity: 0.92,
  });

  const brushedGold = new THREE.MeshPhysicalMaterial({
    color: 0xa6812d,
    map: textures.goldColor,
    roughnessMap: textures.goldRoughness,
    metalness: 0.88,
    roughness: 0.42,
    anisotropy: isSoftwareGl ? 0 : 0.55,
    envMapIntensity: 0.78,
  });

  const obsidianStone = new THREE.MeshStandardMaterial({
    color: 0x0c0f1b,
    metalness: 0.14,
    roughness: 0.76,
    envMapIntensity: 0.55,
  });

  // Low-glare satin marble floor (prevents blinding reflection pools)
  const midnightMarbleFloor = new THREE.MeshStandardMaterial({
    color: 0xd8dce8,
    map: textures.marbleColor,
    roughnessMap: textures.marbleRoughness,
    metalness: 0.14,
    roughness: 0.68,
    envMapIntensity: 0.42,
  });

  const satinNavy = new THREE.MeshStandardMaterial({
    color: 0x0b1224,
    metalness: 0.12,
    roughness: 0.78,
    envMapIntensity: 0.55,
  });

  const ivoryPaper = new THREE.MeshStandardMaterial({
    color: 0xe6decd,
    metalness: 0.0,
    roughness: 0.88,
  });

  // Controlled warm amber & muted violet emissive accents (approx 45% calmer)
  const amberEmissive = new THREE.MeshStandardMaterial({
    color: 0xe0b564,
    emissive: 0xc97f1d,
    emissiveIntensity: 0.88,
    metalness: 0.12,
    roughness: 0.36,
  });

  const violetEmissive = new THREE.MeshStandardMaterial({
    color: 0xb9a3e8,
    emissive: 0x6243a0,
    emissiveIntensity: 0.76,
    metalness: 0.08,
    roughness: 0.32,
  });

  const crystalGlass = new THREE.MeshPhysicalMaterial({
    color: 0xbecce8,
    metalness: 0.0,
    roughness: 0.12,
    transmission: isSoftwareGl ? 0 : 0.85,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 1,
    ior: 1.5,
    thickness: 0.7,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
    depthWrite: false,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });

  const waxSealMat = new THREE.MeshStandardMaterial({
    map: textures.waxSeal,
    color: 0xcfa74b,
    metalness: 0.62,
    roughness: 0.44,
  });

  // Restrained, atmospheric golden-purple portal energy veil
  const portalVeilMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.34 },
      uColorA: { value: new THREE.Color(0xb8902e) },
      uColorB: { value: new THREE.Color(0x3a2566) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float dist = length(p);
        float ring = smoothstep(1.0, 0.28, dist);
        float shimmer = 0.5 + 0.5 * sin(dist * 12.0 - uTime * 1.9 + atan(p.y, p.x) * 3.0);
        float swirl = 0.5 + 0.5 * cos(p.x * 5.0 + uTime * 0.9) * sin(p.y * 5.0 - uTime * 0.7);
        vec3 col = mix(uColorB, uColorA, clamp(shimmer * 0.68 + (1.0 - dist) * 0.28, 0.0, 1.0));
        col += vec3(0.24, 0.18, 0.06) * pow(swirl, 3.0);
        float alpha = ring * 0.34 * uOpacity;
        alpha += smoothstep(0.92, 0.85, dist) * (1.0 - smoothstep(0.85, 0.76, dist)) * 0.42 * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const all: THREE.Material[] = [
    polishedGold,
    brushedGold,
    obsidianStone,
    midnightMarbleFloor,
    satinNavy,
    ivoryPaper,
    amberEmissive,
    violetEmissive,
    crystalGlass,
    contactShadowMat,
    waxSealMat,
    portalVeilMat,
  ];

  return {
    polishedGold,
    brushedGold,
    obsidianStone,
    midnightMarbleFloor,
    satinNavy,
    ivoryPaper,
    amberEmissive,
    violetEmissive,
    crystalGlass,
    contactShadowMat,
    waxSealMat,
    portalVeilMat,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}
