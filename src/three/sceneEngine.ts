import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { LIFE_QUOTES, type JourneyStage } from '../data/content';
import { buildQuoteAtmosphereProps } from './quoteProps';
import { PathwayCharactersSystem } from './pathwayCharacters';
import { FireworksSystem } from './fireworks';
import { createMaterialLibrary } from './materials';
import { buildAntiqueRoyalClock, type AntiqueClockRig } from './antiqueClock';
import {
  build2027Monument,
  build3DEnvelope,
  buildEntryPortal,
  buildHorizonSkyline,
  buildPathwayLanterns,
  buildSanctuaryArch,
  buildWishOrbShrine,
  type EnvelopeRig,
  type PortalRig,
  type WishOrbRig,
} from './models';
import { createProceduralTextures } from './textures';

export interface SceneCallbacks {
  onWishOrbClick: () => void;
  onEnvelopeClick: () => void;
  onWebGLContextLost?: () => void;
  onWebGLReady?: () => void;
}

interface CameraPreset {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  fogColor: number;
  fogDensity: number;
  autoFireworks: boolean;
  fireworkAnchorZ: number;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _targetFog = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _skyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 16);
const _planeHit = new THREE.Vector3();
const _camDir = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class NewYearSceneEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly isMobileViewport: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly composer: EffectComposer | null = null;
  private readonly bloomPass: UnrealBloomPass | null = null;
  private readonly resizeObserver: ResizeObserver | null = null;

  private readonly textures: ReturnType<typeof createProceduralTextures>;
  private readonly mats: ReturnType<typeof createMaterialLibrary>;
  private readonly portal: PortalRig;
  private readonly clockRig: AntiqueClockRig;
  private readonly wishOrb: WishOrbRig;
  private readonly envelopeRig: EnvelopeRig;
  private readonly monument: THREE.Group;
  private readonly pathwayCharacters: PathwayCharactersSystem;
  private readonly fireworks: FireworksSystem;
  private readonly dustPoints: THREE.Points;
  private readonly dustBasePos: Float32Array;
  private readonly starPoints: THREE.Points;
  private readonly accentLight: THREE.PointLight;
  private readonly envelopeLight: THREE.PointLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;

  private viewportAspect = 16 / 9;
  private stage: JourneyStage = 'entry';
  private quoteIndex = 0;
  private portalOpened = false;
  private envelopeOpened = false;
  private envelopeOpenProgress = 0;
  private portalOpenProgress = 0;

  private currentLook = new THREE.Vector3(0, 3.2, 6);
  private pointerNDC = { x: 0, y: 0 };
  private pointerTargetNDC = { x: 0, y: 0 };
  private pointerDownPos = { x: 0, y: 0 };

  private frameId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private disposed = false;
  private isTabHidden = false;
  private reducedMotion = false;
  private dustMouseWorld = new THREE.Vector3(0, 3, 10);

  private readonly onResizeBound: () => void;
  private readonly onPointerMoveBound: (e: PointerEvent) => void;
  private readonly onPointerDownBound: (e: PointerEvent) => void;
  private readonly onPointerUpBound: (e: PointerEvent) => void;
  private readonly onContextLostBound: (e: Event) => void;
  private readonly onContextRestoredBound: () => void;
  private readonly onVisibilityBound: () => void;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.isMobileViewport =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 768 || /iPhone|iPad|Android/i.test(navigator.userAgent));
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.viewportAspect = width / height;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    // Balanced cinematic exposure (reduced from 1.12 to 0.78)
    this.renderer.toneMappingExposure = 0.78;
    const maxPixelRatio = this.isSoftwareGl ? 1 : this.isMobileViewport ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070e);
    this.fog = new THREE.FogExp2(0x05070e, 0.0155);
    this.scene.fog = this.fog;

    // Mandatory Studio RoomEnvironment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(48, this.viewportAspect, 0.1, 320);
    this.camera.position.set(0, 2.9, 24.5);
    this.camera.lookAt(this.currentLook);

    // Subtle GPU post-processing bloom (reduced ~52% for crisp luxury highlights)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
        0.18,
        0.3,
        0.92
      );
      this.composer.addPass(this.bloomPass);
    }

    // Procedural Textures & Rebalanced PBR Materials
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.mats = createMaterialLibrary(this.textures, this.isSoftwareGl);

    // Balanced Midnight Studio Lighting Rig (approx 45–50% calmer)
    const hemi = new THREE.HemisphereLight(0x6378ab, 0x0b0a14, 0.38);
    hemi.position.set(0, 60, 0);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xf0d199, 1.28);
    this.keyLight.position.set(14, 22, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    const shadowSize = this.isMobileViewport ? 512 : 1024;
    this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 70;
    this.keyLight.shadow.camera.left = -18;
    this.keyLight.shadow.camera.right = 18;
    this.keyLight.shadow.camera.top = 18;
    this.keyLight.shadow.camera.bottom = -18;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Subtle rim light without overwhelming purple spill
    const rimLight = new THREE.DirectionalLight(0x5b4b8c, 0.44);
    rimLight.position.set(-16, 12, -26);
    this.scene.add(rimLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxA = new THREE.RectAreaLight(0xe6c88e, 1.45, 12, 6);
      softboxA.position.set(0, 10, 6);
      softboxA.lookAt(0, 2.2, -2);
      this.scene.add(softboxA);
    }

    // Controlled accent lights
    this.accentLight = new THREE.PointLight(0xd9b35a, 1.85, 52, 1.6);
    this.accentLight.position.set(0, 6.2, 10);
    this.scene.add(this.accentLight);

    this.envelopeLight = new THREE.PointLight(0xdab867, 2.15, 26, 1.6);
    this.envelopeLight.position.set(0, 5.2, -153.5);
    this.scene.add(this.envelopeLight);

    // Grand dark obsidian marble floor
    const floorGeo = new THREE.PlaneGeometry(240, 340);
    floorGeo.rotateX(-Math.PI / 2);
    const floor = new THREE.Mesh(floorGeo, this.mats.midnightMarbleFloor);
    floor.position.set(0, 0, -68);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Subtle brushed gold pathway border strips
    const runnerGeo = new THREE.PlaneGeometry(0.11, 185);
    runnerGeo.rotateX(-Math.PI / 2);
    const runnerMat = new THREE.MeshBasicMaterial({
      color: 0xb08b32,
      transparent: true,
      opacity: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    [-3.15, 3.15].forEach((rx) => {
      const strip = new THREE.Mesh(runnerGeo, runnerMat);
      strip.position.set(rx, 0.012, -68);
      this.scene.add(strip);
    });

    // Deep midnight sky dome
    const skyGeo = new THREE.SphereGeometry(210, 32, 20);
    const skyMat = new THREE.MeshBasicMaterial({
      map: this.textures.skyBackdrop,
      side: THREE.BackSide,
      fog: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.position.set(0, 0, -65);
    this.scene.add(skyDome);

    // Distant horizon silhouette skyline
    this.scene.add(buildHorizonSkyline(this.mats));

    // Instanced golden runway lanterns
    this.scene.add(buildPathwayLanterns(this.mats));

    // 1. Entry Portal Archway at z = 14
    this.portal = buildEntryPortal(this.mats);
    this.portal.group.position.set(0, 0, 14);
    this.scene.add(this.portal.group);

    // 2. Massive 3D Metallic "2027" Monument at z = -2
    this.monument = build2027Monument(this.mats);
    this.monument.position.set(0, 0, -2);
    this.scene.add(this.monument);

    // Restrained volumetric light shafts behind 2027
    const shaftGeo = new THREE.ConeGeometry(7.0, 22, 20, 1, true);
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0xc9a44c,
      transparent: true,
      opacity: 0.022,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const shaftL = new THREE.Mesh(shaftGeo, shaftMat);
    shaftL.position.set(-7, 10, -7);
    shaftL.rotation.z = -0.32;
    const shaftR = new THREE.Mesh(shaftGeo, shaftMat);
    shaftR.position.set(7, 10, -7);
    shaftR.rotation.z = 0.32;
    this.scene.add(shaftL, shaftR);

    // 3. Eight Quote Sanctuary Arches + Unique Environment Props
    LIFE_QUOTES.forEach((q, idx) => {
      const archZ = -18 - idx * 12;
      const arch = buildSanctuaryArch(this.mats, q.moodColor);
      arch.position.set(0, 0, archZ);
      this.scene.add(arch);

      const props = buildQuoteAtmosphereProps(idx, q.moodColor, this.mats);
      props.position.set(0, 0, archZ);
      this.scene.add(props);
    });

    // 3b. Transparent 2D cartoon character cutouts standing along both sides of the pathway
    this.pathwayCharacters = new PathwayCharactersSystem(
      this.mats,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    this.scene.add(this.pathwayCharacters.group);

    // 4. Interactive Sanctuary: Antique Royal 3D Clock + Wishing Crystal Orb at z = -118
    this.clockRig = buildAntiqueRoyalClock(this.mats, this.textures, this.isSoftwareGl);
    this.clockRig.group.position.set(-3.1, 0, -118);
    this.clockRig.group.rotation.y = 0.24;
    this.scene.add(this.clockRig.group);

    this.wishOrb = buildWishOrbShrine(this.mats);
    this.wishOrb.group.position.set(3.1, 0, -118);
    this.wishOrb.group.rotation.y = -0.24;
    this.scene.add(this.wishOrb.group);

    // 5. Personalized Letter Pavilion frame at z = -138
    const letterArch = buildSanctuaryArch(this.mats, 0xc8a040);
    letterArch.scale.set(1.25, 1.25, 1.25);
    letterArch.position.set(0, 0, -141);
    this.scene.add(letterArch);

    // 6. 3D Greeting Envelope & Card at z = -158
    this.envelopeRig = build3DEnvelope(this.mats);
    this.envelopeRig.group.position.set(0, 0, -158);
    this.scene.add(this.envelopeRig.group);

    // Multi-layered Starfield Dome (refined brightness)
    const starCount = this.isSoftwareGl ? 500 : this.isMobileViewport ? 750 : 1200;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const c = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.48;
      const rad = 110 + Math.random() * 65;
      starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
      starPos[i * 3 + 1] = 8 + Math.cos(phi) * rad * 0.72;
      starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad - 65;

      const tint = i % 5 === 0 ? 0xd9be7d : i % 7 === 0 ? 0xa3b3db : 0xdde0eb;
      c.setHex(tint);
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.9,
      map: this.textures.glowSprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.starPoints = new THREE.Points(starGeo, starMat);
    this.starPoints.frustumCulled = false;
    this.scene.add(this.starPoints);

    // Subtle Interactive Floating Golden Dust Field
    const dustCount = this.isSoftwareGl ? 220 : this.isMobileViewport ? 280 : 480;
    const dustPos = new Float32Array(dustCount * 3);
    this.dustBasePos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const x = (Math.random() - 0.5) * 28;
      const y = 0.6 + Math.random() * 11;
      const z = 28 - Math.random() * 195;
      dustPos[i * 3] = x;
      dustPos[i * 3 + 1] = y;
      dustPos[i * 3 + 2] = z;
      this.dustBasePos[i * 3] = x;
      this.dustBasePos[i * 3 + 1] = y;
      this.dustBasePos[i * 3 + 2] = z;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xc9a44c,
      size: 0.25,
      map: this.textures.glowSprite,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.dustPoints.frustumCulled = false;
    this.scene.add(this.dustPoints);

    // Fireworks Physics System
    this.fireworks = new FireworksSystem(
      this.scene,
      this.textures.glowSprite,
      this.textures.smokeSprite,
      this.isSoftwareGl
    );

    this.applyResponsiveLayout();

    // Pre-compile shaders on GPU to eliminate first-frame stutter
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind listeners
    this.onResizeBound = this.handleResize.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onVisibilityBound = this.handleVisibilityChange.bind(this);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onWebGLContextLost?.();
    };
    this.onContextRestoredBound = () => {
      this.callbacks.onWebGLReady?.();
    };

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityBound);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(container);
    }

    this.callbacks.onWebGLReady?.();
    this.tick();
  }

  /**
   * Adapts interactive sanctuary props to portrait / tablet / desktop viewports.
   */
  private applyResponsiveLayout(): void {
    const isNarrow = this.viewportAspect < 0.85;
    const isTablet = !isNarrow && this.viewportAspect < 1.15;

    // Pull clock and wishing orb slightly closer together on narrow portrait screens
    if (isNarrow) {
      this.clockRig.group.position.set(-2.15, 0, -118);
      this.clockRig.group.scale.setScalar(0.86);
      this.wishOrb.group.position.set(2.2, 0, -118);
      this.wishOrb.group.scale.setScalar(0.84);
    } else if (isTablet) {
      this.clockRig.group.position.set(-3.0, 0, -118);
      this.clockRig.group.scale.setScalar(0.94);
      this.wishOrb.group.position.set(3.0, 0, -118);
      this.wishOrb.group.scale.setScalar(0.96);
    } else {
      this.clockRig.group.position.set(-3.1, 0, -118);
      this.clockRig.group.scale.setScalar(1.04);
      this.wishOrb.group.position.set(3.1, 0, -118);
      this.wishOrb.group.scale.setScalar(1.0);
    }
  }

  private handleVisibilityChange(): void {
    this.isTabHidden = document.hidden;
    if (!this.isTabHidden) {
      this.lastTime = performance.now();
    }
  }

  public setStage(stage: JourneyStage, quoteIdx = 0): void {
    const prevStage = this.stage;
    this.stage = stage;
    this.quoteIndex = Math.max(0, Math.min(LIFE_QUOTES.length - 1, quoteIdx));

    if (stage !== 'entry') {
      this.portalOpened = true;
    }

    if (stage === 'welcome' && prevStage !== 'welcome') {
      this.fireworks.launchSalvo(-2, 4);
    } else if (stage === 'finale' && prevStage !== 'finale') {
      this.fireworks.launchSalvo(-2, 5);
    } else if (stage === 'receiver' && prevStage !== 'receiver') {
      this.fireworks.launchSalvo(-156, 3);
    } else if (stage === 'quotes' && prevStage !== 'quotes') {
      this.fireworks.launchAt((Math.random() - 0.5) * 14, 12, -26 - this.quoteIndex * 12);
    }
  }

  public setQuoteIndex(idx: number): void {
    this.quoteIndex = Math.max(0, Math.min(LIFE_QUOTES.length - 1, idx));
    const qZ = -18 - this.quoteIndex * 12;
    this.fireworks.launchAt((Math.random() - 0.5) * 12, 11.5, qZ - 14);
  }

  public setEnvelopeOpen(open: boolean): void {
    this.envelopeOpened = open;
    if (open) {
      this.fireworks.launchSalvo(-158, 3);
    }
  }

  public triggerCelebrationSalvo(count = 4): void {
    const preset = this.getCameraPreset();
    this.fireworks.launchSalvo(preset.fireworkAnchorZ, count);
  }

  public triggerGoldenBurstAtCenter(): void {
    const preset = this.getCameraPreset();
    this.fireworks.triggerBurst(0, 8.2, preset.fireworkAnchorZ - 2, [0xf2de9d, 0xc99c3c, 0xdd8d2c], 1, true);
  }

  public resetEntryPortal(): void {
    this.portalOpened = false;
    this.portalOpenProgress = 0;
  }

  private getCameraPreset(): CameraPreset {
    const portraitPull = this.viewportAspect < 1 ? THREE.MathUtils.clamp((1 - this.viewportAspect) * 8.2, 0, 6.2) : 0;
    const portraitFovAdd = this.viewportAspect < 1 ? THREE.MathUtils.clamp((1 - this.viewportAspect) * 26, 0, 20) : 0;

    switch (this.stage) {
      case 'entry':
        return {
          pos: new THREE.Vector3(0, 2.95, 24.4 + portraitPull * 0.5),
          look: new THREE.Vector3(0, 3.3, 12),
          fov: 48 + portraitFovAdd * 0.65,
          fogColor: 0x05070e,
          fogDensity: 0.0155,
          autoFireworks: false,
          fireworkAnchorZ: -2,
        };
      case 'welcome':
        return {
          pos: new THREE.Vector3(0, 3.05, 10.6 + portraitPull),
          look: new THREE.Vector3(0, 2.55, -2.5),
          fov: 50 + portraitFovAdd * 0.7,
          fogColor: 0x060811,
          fogDensity: 0.0128,
          autoFireworks: true,
          fireworkAnchorZ: -2,
        };
      case 'quotes': {
        const q = LIFE_QUOTES[this.quoteIndex];
        const archZ = -18 - this.quoteIndex * 12;
        return {
          pos: new THREE.Vector3(
            Math.sin(this.quoteIndex * 0.85) * (this.viewportAspect < 1 ? 0.35 : 0.9),
            this.viewportAspect < 1 ? 2.85 : 2.65,
            archZ + 10.4 + portraitPull * 0.62
          ),
          look: new THREE.Vector3(0, 2.35, archZ - 2.2),
          fov: 49 + portraitFovAdd * 0.75,
          fogColor: q.fogColor,
          fogDensity: 0.014,
          autoFireworks: true,
          fireworkAnchorZ: archZ - 12,
        };
      }
      case 'interactive':
        return {
          pos: new THREE.Vector3(0, 3.2, -106.8 + portraitPull * 0.75),
          look: new THREE.Vector3(0, 2.3, -118.5),
          fov: 50 + portraitFovAdd * 0.75,
          fogColor: 0x060813,
          fogDensity: 0.0125,
          autoFireworks: true,
          fireworkAnchorZ: -120,
        };
      case 'personal':
        return {
          pos: new THREE.Vector3(0, 3.05, -130.5 + portraitPull * 0.45),
          look: new THREE.Vector3(0, 3.3, -142),
          fov: 48 + portraitFovAdd * 0.6,
          fogColor: 0x080712,
          fogDensity: 0.014,
          autoFireworks: true,
          fireworkAnchorZ: -144,
        };
      case 'wish_creator':
        return {
          pos: new THREE.Vector3(0, 3.05, -149.2 + portraitPull * 0.5),
          look: new THREE.Vector3(0, 2.1, -158.2),
          fov: 46 + portraitFovAdd * 0.55,
          fogColor: 0x060812,
          fogDensity: 0.0142,
          autoFireworks: true,
          fireworkAnchorZ: -162,
        };
      case 'receiver':
        return {
          pos: new THREE.Vector3(0, 3.0, -149.6 + portraitPull * 0.5),
          look: new THREE.Vector3(0, 2.35, -158.2),
          fov: 46 + portraitFovAdd * 0.55,
          fogColor: 0x080712,
          fogDensity: 0.0135,
          autoFireworks: true,
          fireworkAnchorZ: -160,
        };
      case 'finale':
        return {
          pos: new THREE.Vector3(this.viewportAspect < 1 ? 2.4 : 4.6, 4.1, 11.8 + portraitPull),
          look: new THREE.Vector3(0, 2.7, -2),
          fov: 50 + portraitFovAdd * 0.7,
          fogColor: 0x05060f,
          fogDensity: 0.012,
          autoFireworks: true,
          fireworkAnchorZ: -2,
        };
    }
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.viewportAspect = width / height;
    this.camera.aspect = this.viewportAspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer && this.bloomPass) {
      this.composer.setSize(width, height);
      this.bloomPass.resolution.set(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2)));
    }
    this.applyResponsiveLayout();
  }

  private handlePointerMove(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    this.pointerTargetNDC.x = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerTargetNDC.y = THREE.MathUtils.clamp(ny, -1, 1);
  }

  private handlePointerDown(e: PointerEvent): void {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  }

  private handlePointerUp(e: PointerEvent): void {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 10) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

    _raycaster.layers.set(1);
    _raycaster.setFromCamera(_pointer, this.camera);

    const interactiveTargets: THREE.Object3D[] = [];
    if (this.stage === 'interactive') interactiveTargets.push(this.wishOrb.hitTarget);
    if (this.stage === 'wish_creator' || this.stage === 'receiver') {
      interactiveTargets.push(this.envelopeRig.hitTarget);
    }

    if (interactiveTargets.length > 0) {
      const hits = _raycaster.intersectObjects(interactiveTargets, false);
      if (hits.length > 0) {
        const action = hits[0].object.userData?.action;
        if (action === 'wish_orb') {
          this.fireworks.triggerBurst(3.1, 4.2, -118, [0xdcd0f5, 0xd4af55, 0x7b63bd], 2, true);
          this.callbacks.onWishOrbClick();
          return;
        }
        if (action === 'envelope') {
          this.callbacks.onEnvelopeClick();
          return;
        }
      }
    }

    if (this.stage !== 'entry') {
      _raycaster.layers.set(0);
      const preset = this.getCameraPreset();
      _skyPlane.set(new THREE.Vector3(0, 0, 1), -(preset.fireworkAnchorZ - 10));
      if (_raycaster.ray.intersectPlane(_skyPlane, _planeHit)) {
        const tx = THREE.MathUtils.clamp(_planeHit.x, -20, 20);
        const ty = THREE.MathUtils.clamp(_planeHit.y, 7, 18);
        this.fireworks.launchAt(tx, ty, preset.fireworkAnchorZ - 10);
      }
    }
  }

  private updateClockHands(): void {
    const now = new Date();
    const secs = now.getSeconds() + now.getMilliseconds() / 1000;
    const mins = now.getMinutes() + secs / 60;
    const hrs = (now.getHours() % 12) + mins / 60;

    this.clockRig.secondHand.rotation.z = -(secs / 60) * Math.PI * 2;
    this.clockRig.minuteHand.rotation.z = -(mins / 60) * Math.PI * 2;
    this.clockRig.hourHand.rotation.z = -(hrs / 12) * Math.PI * 2;

    if (!this.reducedMotion) {
      this.clockRig.outerRing.rotation.z = this.elapsed * 0.14;
      for (const g of this.clockRig.gears) {
        g.obj.rotation.z = this.elapsed * g.speed;
      }
      // Realistic 2-second full period harmonic pendulum swing synced smoothly
      this.clockRig.pendulumPivot.rotation.z = Math.sin(this.elapsed * Math.PI) * 0.19;
    }
  }

  private updateDust(dt: number): void {
    _raycaster.setFromCamera(_pointer.set(this.pointerNDC.x, this.pointerNDC.y), this.camera);
    this.camera.getWorldDirection(_camDir);
    this.dustMouseWorld.copy(this.camera.position).addScaledVector(_raycaster.ray.direction, 12);

    const posAttr = this.dustPoints.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const count = arr.length / 3;
    const t = this.elapsed;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const bx = this.dustBasePos[i3];
      const by = this.dustBasePos[i3 + 1];
      const bz = this.dustBasePos[i3 + 2];

      let x = bx + Math.sin(t * 0.4 + i * 0.37) * 0.6;
      let y = by + Math.cos(t * 0.35 + i * 0.51) * 0.44;
      const z = bz + Math.sin(t * 0.25 + i * 0.21) * 0.3;

      const dx = x - this.dustMouseWorld.x;
      const dy = y - this.dustMouseWorld.y;
      const dz = z - this.dustMouseWorld.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq < 12 && distSq > 0.001) {
        const push = (1 - distSq / 12) * 1.3;
        x += dx * push * dt * 8;
        y += dy * push * dt * 8;
      }

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private scheduleNextFrame(): void {
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    // Pause heavy work while tab is hidden (battery & GPU optimization)
    if (this.isTabHidden) {
      this.frameId = window.setTimeout(this.tick, 250);
      return;
    }

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // Smooth pointer parallax damping
    const pLambda = this.reducedMotion ? 1 : 4.2;
    this.pointerNDC.x = THREE.MathUtils.damp(this.pointerNDC.x, this.pointerTargetNDC.x, pLambda, dt);
    this.pointerNDC.y = THREE.MathUtils.damp(this.pointerNDC.y, this.pointerTargetNDC.y, pLambda, dt);

    // Camera transition damping
    const preset = this.getCameraPreset();
    const parallaxScale = this.reducedMotion ? 0 : this.stage === 'entry' ? 0.55 : 0.72;
    _targetPos.copy(preset.pos);
    _targetPos.x += this.pointerNDC.x * parallaxScale;
    _targetPos.y += this.pointerNDC.y * (parallaxScale * 0.42);
    _targetLook.copy(preset.look);

    const camLambda = this.isSoftwareGl ? 6.5 : 2.6;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetPos.x, camLambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetPos.y, camLambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetPos.z, camLambda, dt);

    this.currentLook.x = THREE.MathUtils.damp(this.currentLook.x, _targetLook.x, camLambda, dt);
    this.currentLook.y = THREE.MathUtils.damp(this.currentLook.y, _targetLook.y, camLambda, dt);
    this.currentLook.z = THREE.MathUtils.damp(this.currentLook.z, _targetLook.z, camLambda, dt);
    this.camera.lookAt(this.currentLook);

    if (Math.abs(this.camera.fov - preset.fov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, preset.fov, 3.0, dt);
      this.camera.updateProjectionMatrix();
    }

    // Atmosphere & Fog blending per environment
    _targetFog.setHex(preset.fogColor);
    this.fog.color.lerp(_targetFog, 1 - Math.exp(-2.2 * dt));
    this.fog.density = THREE.MathUtils.damp(this.fog.density, preset.fogDensity, 2.2, dt);
    (this.scene.background as THREE.Color).copy(this.fog.color);

    // Move dynamic accent light with active stage
    this.accentLight.position.z = THREE.MathUtils.damp(
      this.accentLight.position.z,
      preset.fireworkAnchorZ + 5,
      2.5,
      dt
    );
    if (this.stage === 'quotes') {
      _targetFog.setHex(LIFE_QUOTES[this.quoteIndex].moodColor);
      this.accentLight.color.lerp(_targetFog, 1 - Math.exp(-2.5 * dt));
    } else {
      _targetFog.setHex(0xc9a042);
      this.accentLight.color.lerp(_targetFog, 1 - Math.exp(-2.5 * dt));
    }

    // Portal shaders & swinging doors
    this.mats.portalVeilMat.uniforms.uTime.value = this.elapsed;
    this.portal.innerRing.rotation.z = this.elapsed * 0.28;
    const doorTarget = this.portalOpened ? 1 : 0;
    this.portalOpenProgress = THREE.MathUtils.damp(this.portalOpenProgress, doorTarget, 2.8, dt);
    this.portal.leftDoor.rotation.y = -this.portalOpenProgress * (Math.PI * 0.62);
    this.portal.rightDoor.rotation.y = this.portalOpenProgress * (Math.PI * 0.62);
    this.mats.portalVeilMat.uniforms.uOpacity.value = 0.36 * (1 - this.portalOpenProgress * 0.45);

    // Subtle heroic breathing on 2027 monument
    this.monument.rotation.y = Math.sin(this.elapsed * 0.28) * 0.03;

    // 3D Wishing Orb gentle rotation
    this.wishOrb.core.rotation.y = this.elapsed * 0.65;
    this.wishOrb.core.rotation.x = this.elapsed * 0.32;
    this.wishOrb.ringA.rotation.z = this.elapsed * 0.48;
    this.wishOrb.ringB.rotation.x = this.elapsed * 0.36;

    // 3D Clock real-time motion
    this.updateClockHands();

    // 3D Greeting Envelope open animation & float
    const envTarget = this.envelopeOpened ? 1 : 0;
    this.envelopeOpenProgress = THREE.MathUtils.damp(this.envelopeOpenProgress, envTarget, 3.2, dt);
    this.envelopeRig.flapPivot.rotation.x = -this.envelopeOpenProgress * (Math.PI * 0.88);
    this.envelopeRig.cardMesh.position.y = -0.08 + this.envelopeOpenProgress * 1.45;
    this.envelopeRig.cardMesh.position.z = this.envelopeOpenProgress * 0.14;
    this.envelopeRig.group.rotation.y = Math.sin(this.elapsed * 0.55) * 0.16;

    // Slow celestial star drift
    this.starPoints.rotation.y = this.elapsed * 0.007;

    // Reactive floating golden dust
    this.updateDust(dt);

    // Gentle idle animations & visibility transitions for pathway characters
    this.pathwayCharacters.update(
      dt,
      this.elapsed,
      this.stage,
      this.quoteIndex,
      this.viewportAspect,
      this.reducedMotion
    );

    // Physics fireworks update
    this.fireworks.update(dt, preset.autoFireworks, preset.fireworkAnchorZ);

    // Render frame (GPU bloom composer vs crisp software GL direct render)
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver?.disconnect();

    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.clockRig.dispose();
    this.pathwayCharacters.dispose();
    this.fireworks.dispose();
    this.dustPoints.geometry.dispose();
    (this.dustPoints.material as THREE.Material).dispose();
    this.starPoints.geometry.dispose();
    (this.starPoints.material as THREE.Material).dispose();
    this.mats.dispose();
    this.textures.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
