import * as THREE from 'three';
import type { Character2DAsset } from '../data/characterAssets';
import { LIFE_QUOTES, type JourneyStage } from '../data/content';
import type { MaterialLibrary } from './materials';

interface CharacterStandee {
  quoteIndex: number;
  group: THREE.Group;
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  shadow: THREE.Mesh;
  sideSign: number;
  baseX: number;
  baseZ: number;
  isWideGroup: boolean;
  phase: number;
  opacity: number;
}

/**
 * Places extracted transparent 2D cartoon character cutouts directly inside
 * the 3D scene along BOTH sides of the 8-quote journey pathway.
 *
 * - Keeps the center walkway (x ∈ [-3.15, +3.15]) completely clear.
 * - Supports both primary and companion transparent characters on a quote arch.
 * - Grounded at y = 0 with bottom-center pivots and soft radial contact shadows.
 * - Unlit with toneMapped: false and color 0xe8e8e8 so exact original artwork
 *   colors remain crisp without altering scene lighting or triggering bloom halos.
 */
export class PathwayCharactersSystem {
  public readonly group: THREE.Group;
  private readonly standees: CharacterStandee[] = [];
  private readonly loader: THREE.TextureLoader;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly textures: THREE.Texture[] = [];

  constructor(mats: MaterialLibrary, maxAnisotropy: number) {
    this.group = new THREE.Group();
    this.group.name = 'PathwayCharacters2D';
    this.loader = new THREE.TextureLoader();

    LIFE_QUOTES.forEach((quote, idx) => {
      this.addStandee(quote.character, idx, 0, mats, maxAnisotropy);
      if (quote.companionCharacter) {
        this.addStandee(quote.companionCharacter, idx, 1.85, mats, maxAnisotropy);
      }
    });
  }

  private addStandee(
    char: Character2DAsset,
    quoteIdx: number,
    phaseOffset: number,
    mats: MaterialLibrary,
    maxAnisotropy: number
  ): void {
    if (!char.imageSrc) return;

    const aspect = char.naturalWidth / Math.max(1, char.naturalHeight);
    const height = char.worldHeight;
    const width = height * aspect;
    const sideSign = char.side === 'left' ? -1 : 1;
    const archZ = -18 - quoteIdx * 12;
    const baseX = sideSign * char.pathwayOffsetX;
    const baseZ = archZ + 2.5 + (char.pathwayOffsetZ ?? 0);

    const root = new THREE.Group();
    root.position.set(baseX, 0, baseZ);
    // Angle subtly inward toward the center walking path so characters greet visitors
    root.rotation.y = -sideSign * (char.isWideGroup ? 0.14 : 0.2);

    // Grounded soft contact shadow directly underneath character feet
    const shadowGeo = new THREE.PlaneGeometry(Math.max(1.2, width * 0.78), 1.05);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadow = new THREE.Mesh(shadowGeo, mats.contactShadowMat);
    shadow.position.y = 0.018;
    shadow.renderOrder = 2;
    root.add(shadow);
    this.geometries.push(shadowGeo);

    // Bottom-center pivot so gentle idle sway & breathing keep feet grounded on the floor
    const pivot = new THREE.Group();
    root.add(pivot);

    const planeGeo = new THREE.PlaneGeometry(width, height);
    planeGeo.translate(0, height / 2, 0);
    this.geometries.push(planeGeo);

    const material = new THREE.MeshBasicMaterial({
      color: 0xe8e8e8,
      transparent: true,
      opacity: 0,
      alphaTest: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });

    const mesh = new THREE.Mesh(planeGeo, material);
    mesh.renderOrder = 5;
    pivot.add(mesh);

    this.loader.load(char.imageSrc, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = Math.min(8, maxAnisotropy);
      tex.needsUpdate = true;
      material.map = tex;
      material.needsUpdate = true;
      this.textures.push(tex);
    });

    this.group.add(root);
    this.standees.push({
      quoteIndex: quoteIdx,
      group: root,
      pivot,
      mesh,
      material,
      shadow,
      sideSign,
      baseX,
      baseZ,
      isWideGroup: Boolean(char.isWideGroup),
      phase: quoteIdx * 1.15 + phaseOffset,
      opacity: 0,
    });
  }

  public update(
    dt: number,
    elapsed: number,
    stage: JourneyStage,
    activeQuoteIdx: number,
    viewportAspect: number,
    reducedMotion: boolean
  ): void {
    const isNarrowMobile = viewportAspect < 0.72;
    const isTablet = viewportAspect >= 0.72 && viewportAspect < 1.15;

    for (const s of this.standees) {
      let targetOpacity = 0;

      if (stage === 'quotes') {
        const dist = s.quoteIndex - activeQuoteIdx;
        if (isNarrowMobile) {
          targetOpacity = 0;
        } else if (dist === 0) {
          targetOpacity = 1.0;
        } else if (dist === 1) {
          targetOpacity = 0.62;
        } else if (dist === 2) {
          targetOpacity = 0.28;
        } else {
          targetOpacity = 0;
        }
      } else if (stage === 'welcome') {
        if (!isNarrowMobile && s.quoteIndex === 0) {
          targetOpacity = 0.42;
        }
      }

      s.opacity = THREE.MathUtils.damp(s.opacity, targetOpacity, 3.6, dt);
      const isVisible = s.opacity > 0.01;
      s.group.visible = isVisible;
      if (!isVisible) continue;

      s.material.opacity = s.opacity;
      s.shadow.visible = s.opacity > 0.15;

      // Scale wide group assets down slightly more on tablet portrait so no character crops
      const responsiveScale = isNarrowMobile
        ? 0.78
        : isTablet
          ? s.isWideGroup
            ? 0.72
            : 0.85
          : 1.0;

      const xScale = isTablet ? (s.isWideGroup ? 0.82 : 0.94) : 1.0;
      s.group.position.x = s.baseX * xScale;

      if (reducedMotion) {
        s.pivot.position.y = 0;
        s.pivot.rotation.z = 0;
        s.pivot.scale.setScalar(responsiveScale);
      } else {
        const wave = Math.sin(elapsed * 1.45 + s.phase);
        const breath = Math.sin(elapsed * 2.1 + s.phase * 0.7);
        s.pivot.position.y = Math.max(0, (Math.sin(elapsed * 1.2 + s.phase) * 0.5 + 0.5) * 0.08);
        s.pivot.rotation.z = wave * (s.isWideGroup ? 0.012 : 0.022) * s.sideSign;
        s.pivot.scale.set(
          responsiveScale * (1 + breath * 0.008),
          responsiveScale * (1 - breath * 0.008 + 0.008),
          1
        );
      }
    }
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.textures.forEach((t) => t.dispose());
    this.standees.forEach((s) => s.material.dispose());
  }
}
