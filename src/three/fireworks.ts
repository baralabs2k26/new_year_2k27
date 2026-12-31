import * as THREE from 'three';
import { soundEngine } from '../audio/soundEngine';

const PALETTES: number[][] = [
  [0xffe89e, 0xf5c542, 0xffaa33], // Liquid gold
  [0xffffff, 0xf5d47a, 0x9b7bf5], // Champagne & amethyst
  [0xffd6a5, 0xff7b9c, 0xf5c542], // Rose gold
  [0x9be2ff, 0x5aa8ff, 0xfff3c4], // Sapphire ice
  [0xffb347, 0xff6b35, 0xfff2c2], // Amber starburst
];

interface SparkParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  r: number;
  g: number;
  b: number;
  size: number;
  drag: number;
  gravity: number;
  isSmoke: boolean;
}

interface Rocket {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetY: number;
  palette: number[];
  burstStyle: number;
  trailAccum: number;
}

export class FireworksSystem {
  private readonly maxParticles: number;
  private readonly particles: SparkParticle[] = [];
  private readonly rockets: Rocket[] = [];

  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly sizes: Float32Array;
  private readonly geometry: THREE.BufferGeometry;
  private readonly points: THREE.Points;

  private readonly smokePositions: Float32Array;
  private readonly smokeColors: Float32Array;
  private readonly smokeSizes: Float32Array;
  private readonly smokeGeo: THREE.BufferGeometry;
  private readonly smokePoints: THREE.Points;
  private readonly maxSmoke = 140;
  private smokeCursor = 0;

  private readonly flashLight: THREE.PointLight;
  private flashIntensity = 0;
  private cursor = 0;
  private autoTimer = 0;

  private readonly _tmpColor = new THREE.Color();

  constructor(
    scene: THREE.Scene,
    glowSprite: THREE.Texture,
    smokeSprite: THREE.Texture,
    isSoftwareGl: boolean
  ) {
    this.maxParticles = isSoftwareGl ? 900 : 2200;

    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 1,
        r: 1,
        g: 0.9,
        b: 0.5,
        size: 1,
        drag: 0.96,
        gravity: 3.5,
        isSmoke: false,
      });
    }

    this.positions = new Float32Array(this.maxParticles * 3);
    this.colors = new Float32Array(this.maxParticles * 3);
    this.sizes = new Float32Array(this.maxParticles);
    this.positions.fill(-999);

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));

    const sparkMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: glowSprite },
        uPixelRatio: { value: isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aSize;
        varying vec3 vColor;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (260.0 / max(1.0, -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying vec3 vColor;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          if (tex.a < 0.02) discard;
          gl_FragColor = vec4(vColor * tex.rgb * 1.02, tex.a * 0.92);
        }
      `,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, sparkMat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
    scene.add(this.points);

    // Subtle smoke layer
    this.smokePositions = new Float32Array(this.maxSmoke * 3);
    this.smokeColors = new Float32Array(this.maxSmoke * 3);
    this.smokeSizes = new Float32Array(this.maxSmoke);
    this.smokePositions.fill(-999);
    this.smokeGeo = new THREE.BufferGeometry();
    this.smokeGeo.setAttribute('position', new THREE.BufferAttribute(this.smokePositions, 3));
    this.smokeGeo.setAttribute('color', new THREE.BufferAttribute(this.smokeColors, 3));
    const smokeMat = new THREE.PointsMaterial({
      map: smokeSprite,
      size: 4.2,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    this.smokePoints = new THREE.Points(this.smokeGeo, smokeMat);
    this.smokePoints.frustumCulled = false;
    scene.add(this.smokePoints);

    // Real-time subtle flash light
    this.flashLight = new THREE.PointLight(0xe6be70, 0, 75, 1.8);
    this.flashLight.position.set(0, 14, -14);
    scene.add(this.flashLight);
  }

  private allocParticle(): SparkParticle {
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.maxParticles;
    return p;
  }

  public launchAt(targetX: number, targetY: number, targetZ: number, playAudio = true): void {
    const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const startX = targetX + (Math.random() - 0.5) * 4;
    const startZ = targetZ + (Math.random() - 0.5) * 3;
    const vy = 15 + Math.random() * 5;
    const flightTime = Math.max(0.45, Math.min(1.05, (targetY - 1.5) / vy));
    this.rockets.push({
      x: startX,
      y: 0.5,
      z: startZ,
      vx: (targetX - startX) / flightTime,
      vy,
      vz: (targetZ - startZ) / flightTime,
      targetY: Math.max(7, targetY),
      palette,
      burstStyle: Math.floor(Math.random() * 4),
      trailAccum: 0,
    });
    if (!playAudio) return;
  }

  public triggerBurst(x: number, y: number, z: number, palette?: number[], style?: number, sound = true): void {
    const colors = palette ?? PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const burstStyle = style ?? Math.floor(Math.random() * 4);
    const count = burstStyle === 1 ? 96 : burstStyle === 2 ? 84 : 76;

    // Restrained flash light pulse
    this._tmpColor.setHex(colors[0]);
    this.flashLight.color.copy(this._tmpColor);
    this.flashLight.position.set(x, y, z);
    this.flashIntensity = 7.2;

    // Emit soft smoke cloud puffs
    for (let s = 0; s < 5; s++) {
      const si = this.smokeCursor;
      this.smokeCursor = (this.smokeCursor + 1) % this.maxSmoke;
      this.smokePositions[si * 3] = x + (Math.random() - 0.5) * 2.2;
      this.smokePositions[si * 3 + 1] = y + (Math.random() - 0.5) * 1.6;
      this.smokePositions[si * 3 + 2] = z + (Math.random() - 0.5) * 2.2;
      this.smokeColors[si * 3] = 0.55;
      this.smokeColors[si * 3 + 1] = 0.58;
      this.smokeColors[si * 3 + 2] = 0.72;
      this.smokeSizes[si] = 1.0;
    }

    for (let i = 0; i < count; i++) {
      const p = this.allocParticle();
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.age = 0;

      const cHex = colors[i % colors.length];
      this._tmpColor.setHex(cHex);
      p.r = this._tmpColor.r;
      p.g = this._tmpColor.g;
      p.b = this._tmpColor.b;

      if (burstStyle === 2) {
        // Double-ring peony
        const ring = i % 2 === 0 ? 1 : 0.62;
        const angle = (i / (count / 2)) * Math.PI * 2;
        const spd = (7.2 + Math.random() * 1.8) * ring;
        p.vx = Math.cos(angle) * spd;
        p.vy = Math.sin(angle) * spd * 0.92;
        p.vz = (Math.random() - 0.5) * 1.6;
        p.drag = 0.955;
        p.gravity = 2.6;
        p.life = 1.45 + Math.random() * 0.55;
        p.size = 0.85 + Math.random() * 0.55;
      } else if (burstStyle === 1) {
        // Willow cascading gold trails
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2 * Math.PI;
        const phi = Math.acos(2 * v - 1);
        const spd = 4.6 + Math.random() * 5.2;
        p.vx = Math.sin(phi) * Math.cos(theta) * spd;
        p.vy = Math.cos(phi) * spd + 1.8;
        p.vz = Math.sin(phi) * Math.sin(theta) * spd;
        p.drag = 0.968;
        p.gravity = 4.1;
        p.life = 1.9 + Math.random() * 0.85;
        p.size = 0.9 + Math.random() * 0.45;
      } else {
        // Classic chrysanthemum sphere
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2 * Math.PI;
        const phi = Math.acos(2 * v - 1);
        const spd = (burstStyle === 3 ? 9.4 : 7.8) * (0.75 + Math.random() * 0.35);
        p.vx = Math.sin(phi) * Math.cos(theta) * spd;
        p.vy = Math.cos(phi) * spd;
        p.vz = Math.sin(phi) * Math.sin(theta) * spd;
        p.drag = 0.952;
        p.gravity = 3.0;
        p.life = 1.35 + Math.random() * 0.65;
        p.size = 0.95 + Math.random() * 0.6;
      }
    }

    if (sound) {
      soundEngine.playFireworkBurst(0.65 + Math.random() * 0.35);
    }
  }

  public launchSalvo(centerZ: number, count = 4): void {
    for (let i = 0; i < count; i++) {
      window.setTimeout(() => {
        const x = (Math.random() - 0.5) * 20;
        const y = 9 + Math.random() * 8;
        const z = centerZ - 6 - Math.random() * 14;
        this.launchAt(x, y, z);
      }, i * 190);
    }
  }

  public update(dt: number, autoShowActive: boolean, anchorZ: number): void {
    // Auto ambient celebration schedule
    if (autoShowActive) {
      this.autoTimer -= dt;
      if (this.autoTimer <= 0) {
        this.autoTimer = 1.35 + Math.random() * 1.4;
        const x = (Math.random() - 0.5) * 22;
        const y = 9.5 + Math.random() * 7.5;
        const z = anchorZ - 10 - Math.random() * 16;
        this.launchAt(x, y, z);
      }
    }

    // Update ascending rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.trailAccum += dt;

      if (r.trailAccum >= 0.025) {
        r.trailAccum = 0;
        const p = this.allocParticle();
        p.active = true;
        p.x = r.x;
        p.y = r.y;
        p.z = r.z;
        p.vx = (Math.random() - 0.5) * 0.9;
        p.vy = -1.8;
        p.vz = (Math.random() - 0.5) * 0.9;
        p.age = 0;
        p.life = 0.35 + Math.random() * 0.18;
        p.r = 1.0;
        p.g = 0.84;
        p.b = 0.45;
        p.size = 0.65;
        p.drag = 0.94;
        p.gravity = 1.5;
      }

      if (r.y >= r.targetY) {
        this.triggerBurst(r.x, r.y, r.z, r.palette, r.burstStyle, true);
        this.rockets.splice(i, 1);
      }
    }

    // Update sparks
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.positions[i * 3 + 1] = -999;
        this.sizes[i] = 0;
        continue;
      }

      const damping = Math.pow(p.drag, dt * 60);
      p.vx *= damping;
      p.vy = p.vy * damping - p.gravity * dt;
      p.vz *= damping;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const fade = 1 - p.age / p.life;
      const flicker = 0.82 + 0.18 * Math.sin(p.age * 36 + i);
      this.positions[i * 3] = p.x;
      this.positions[i * 3 + 1] = p.y;
      this.positions[i * 3 + 2] = p.z;

      this.colors[i * 3] = p.r * fade * flicker;
      this.colors[i * 3 + 1] = p.g * fade * flicker;
      this.colors[i * 3 + 2] = p.b * fade * flicker;
      this.sizes[i] = p.size * (0.35 + fade * 0.85);
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;

    // Gentle upward drift and fade on smoke puffs
    for (let s = 0; s < this.maxSmoke; s++) {
      if (this.smokePositions[s * 3 + 1] > -100) {
        this.smokePositions[s * 3 + 1] += dt * 0.65;
        this.smokeColors[s * 3] *= 0.992;
        this.smokeColors[s * 3 + 1] *= 0.992;
        this.smokeColors[s * 3 + 2] *= 0.992;
      }
    }
    this.smokeGeo.attributes.position.needsUpdate = true;
    this.smokeGeo.attributes.color.needsUpdate = true;

    // Flash decay
    if (this.flashIntensity > 0.05) {
      this.flashIntensity *= Math.pow(0.06, dt);
      this.flashLight.intensity = this.flashIntensity;
    } else {
      this.flashLight.intensity = 0;
    }
  }

  public dispose(): void {
    this.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
    this.smokeGeo.dispose();
    (this.smokePoints.material as THREE.Material).dispose();
  }
}
