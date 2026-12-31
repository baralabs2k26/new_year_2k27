import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import type { ProceduralTextureSet } from './textures';

export interface ClockGearRef {
  obj: THREE.Object3D;
  speed: number;
}

export interface AntiqueClockRig {
  group: THREE.Group;
  hourHand: THREE.Group;
  minuteHand: THREE.Group;
  secondHand: THREE.Group;
  outerRing: THREE.Mesh;
  gears: ClockGearRef[];
  pendulumPivot: THREE.Group;
  dispose: () => void;
}

/**
 * Generates an extruded, beveled mechanical gear with pierced spokes and central hub bore.
 */
function createSkeletonGearGeometry(
  outerR: number,
  toothDepth: number,
  teeth: number,
  spokes: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const rootR = outerR - toothDepth;
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.80;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  // Central axle bore
  const hubHoleR = Math.max(0.014, rootR * 0.14);
  const centerHole = new THREE.Path();
  centerHole.absarc(0, 0, hubHoleR, 0, Math.PI * 2, true);
  shape.holes.push(centerHole);

  // Open skeletal spoke windows
  const rimInner = rootR * 0.78;
  const hubOuter = rootR * 0.32;
  if (spokes >= 3 && rimInner > hubOuter * 1.18) {
    const windowArc = (Math.PI * 2) / spokes;
    const pad = Math.min(0.16, windowArc * 0.16);
    for (let s = 0; s < spokes; s++) {
      const sa0 = s * windowArc + pad;
      const sa1 = (s + 1) * windowArc - pad;
      if (sa1 <= sa0 + 0.08) continue;

      const hole = new THREE.Path();
      const segs = 6;
      for (let k = 0; k <= segs; k++) {
        const a = sa0 + (k / segs) * (sa1 - sa0);
        const x = Math.cos(a) * rimInner;
        const y = Math.sin(a) * rimInner;
        if (k === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      for (let k = segs; k >= 0; k--) {
        const a = sa0 + (k / segs) * (sa1 - sa0);
        hole.lineTo(Math.cos(a) * hubOuter, Math.sin(a) * hubOuter);
      }
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: Math.min(0.006, thickness * 0.28),
    bevelSize: Math.min(0.005, toothDepth * 0.15),
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

/**
 * Generates an ornate European cathedral / Breguet hour or minute hand pointing along +Y.
 */
function createCathedralHandGeometry(
  length: number,
  counterLen: number,
  baseWidth: number,
  thickness: number,
  isHour: boolean
): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const collarR = baseWidth * 1.15;

  // Tail counterweight
  s.moveTo(-baseWidth * 0.42, -counterLen * 0.65);
  s.quadraticCurveTo(0, -counterLen * 1.25, baseWidth * 0.42, -counterLen * 0.65);
  s.lineTo(baseWidth * 0.52, -collarR * 0.6);

  // Lower right shoulder around center pinion
  s.quadraticCurveTo(collarR * 1.05, 0, baseWidth * 0.55, collarR * 0.72);

  // Slender shaft widening to pierced cathedral diamond
  const bulgedY = isHour ? length * 0.60 : length * 0.68;
  const bulgeW = isHour ? baseWidth * 1.38 : baseWidth * 0.96;
  s.lineTo(baseWidth * 0.36, bulgedY - length * 0.14);
  s.lineTo(bulgeW, bulgedY);
  s.lineTo(baseWidth * 0.28, bulgedY + (length - bulgedY) * 0.36);
  s.lineTo(0, length);

  // Mirror left side back down
  s.lineTo(-baseWidth * 0.28, bulgedY + (length - bulgedY) * 0.36);
  s.lineTo(-bulgeW, bulgedY);
  s.lineTo(-baseWidth * 0.36, bulgedY - length * 0.14);
  s.lineTo(-baseWidth * 0.55, collarR * 0.72);
  s.quadraticCurveTo(-collarR * 1.05, 0, -baseWidth * 0.52, -collarR * 0.6);
  s.closePath();

  // Pierced ornamental diamond aperture inside the cathedral eye
  const eyeHalfW = bulgeW * 0.46;
  const eyeBot = bulgedY - length * 0.08;
  const eyeTop = bulgedY + (length - bulgedY) * 0.22;
  const eye = new THREE.Path();
  eye.moveTo(0, eyeBot);
  eye.lineTo(eyeHalfW, bulgedY);
  eye.lineTo(0, eyeTop);
  eye.lineTo(-eyeHalfW, bulgedY);
  eye.closePath();
  s.holes.push(eye);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  return geo;
}

/**
 * Generates a delicate antique sweep second hand with crescent/ring Breguet counterweight.
 */
function createSecondHandGeometry(length: number, tailLen: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const w = 0.011;
  s.moveTo(-w * 1.6, -tailLen * 0.35);
  s.lineTo(-w * 1.8, 0.08);
  s.lineTo(-w * 0.75, length * 0.85);
  s.lineTo(0, length);
  s.lineTo(w * 0.75, length * 0.85);
  s.lineTo(w * 1.8, 0.08);
  s.lineTo(w * 1.6, -tailLen * 0.35);
  // Circular Breguet counterweight tail loop
  const ringCy = -tailLen * 0.68;
  const ringR = 0.044;
  s.lineTo(ringR * 0.42, ringCy + ringR * 0.90);
  s.absarc(0, ringCy, ringR, Math.PI * 0.36, Math.PI * 0.64, true);
  s.closePath();

  const tailHole = new THREE.Path();
  tailHole.absarc(0, ringCy, ringR * 0.56, 0, Math.PI * 2, true);
  s.holes.push(tailHole);

  return new THREE.ExtrudeGeometry(s, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 1,
  });
}

export function buildAntiqueRoyalClock(
  mats: MaterialLibrary,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): AntiqueClockRig {
  const group = new THREE.Group();
  group.name = 'antiqueRoyalClock';

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };

  // --- Clock-Local European Royal Horology Materials (leaves global materials.ts untouched) ---
  const antiqueBrass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc89b3b,
      map: textures.goldColor,
      roughnessMap: textures.goldRoughness,
      bumpMap: textures.goldBump,
      bumpScale: 0.02,
      metalness: 0.94,
      roughness: 0.28,
      clearcoat: 0.28,
      clearcoatRoughness: 0.22,
      anisotropy: isSoftwareGl ? 0 : 0.65,
      envMapIntensity: 0.98,
    })
  );

  const brightGildedGold = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe3bf64,
      map: textures.goldColor,
      roughnessMap: textures.goldRoughness,
      metalness: 0.97,
      roughness: 0.19,
      clearcoat: 0.42,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.06,
    })
  );

  const agedBronze = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6f4d1f,
      roughnessMap: textures.goldRoughness,
      bumpMap: textures.goldBump,
      bumpScale: 0.022,
      metalness: 0.89,
      roughness: 0.39,
      envMapIntensity: 0.78,
    })
  );

  const roseCopper = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc77442,
      metalness: 0.93,
      roughness: 0.24,
      clearcoat: 0.3,
      envMapIntensity: 0.95,
    })
  );

  const ebonyCabinet = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x160f0c,
      metalness: 0.08,
      roughness: 0.48,
      envMapIntensity: 0.56,
    })
  );

  const velvetBacking = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b0a15,
      metalness: 0.0,
      roughness: 0.96,
    })
  );

  const rubyJewel = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9e162b,
      emissive: 0x450711,
      emissiveIntensity: 0.72,
      metalness: 0.18,
      roughness: 0.14,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
    })
  );

  // Anti-glare sapphire watch crystal (crystal-clear center, subtle Fresnel edge reflections only)
  const domeGlass = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uRadius: { value: 1.73 },
        uTintCool: { value: new THREE.Color(0x9fb8d8) },
        uTintWarm: { value: new THREE.Color(0xe6d3a0) },
      },
      vertexShader: `
        varying vec3 vNormalWorld;
        varying vec3 vViewDirWorld;
        varying vec2 vLocalXY;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormalWorld = normalize(mat3(modelMatrix) * normal);
          vViewDirWorld = normalize(cameraPosition - worldPos.xyz);
          vLocalXY = position.xy;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform float uRadius;
        uniform vec3 uTintCool;
        uniform vec3 uTintWarm;
        varying vec3 vNormalWorld;
        varying vec3 vViewDirWorld;
        varying vec2 vLocalXY;
        void main() {
          float rNorm = clamp(length(vLocalXY) / uRadius, 0.0, 1.0);
          float ndv = clamp(abs(dot(normalize(vNormalWorld), normalize(vViewDirWorld))), 0.0, 1.0);
          // Optical Fresnel reflection strictly near grazing angles / outer bevel
          float fresnel = pow(1.0 - ndv, 3.2);
          float outerBevel = smoothstep(0.78, 0.995, rNorm);
          // Whisper-thin curved rim glint in upper-left quadrant, completely outside numerals & hands
          vec2 dir = normalize(vLocalXY + vec2(0.0001));
          float glintDir = pow(max(0.0, dot(dir, normalize(vec2(-0.62, 0.78)))), 5.0);
          float glintRing = smoothstep(0.84, 0.935, rNorm) * (1.0 - smoothstep(0.955, 1.0, rNorm));
          float rimGlint = glintDir * glintRing * 0.28;
          // Secondary delicate opposite rim kiss for curved sapphire thickness cue
          float backDir = pow(max(0.0, dot(dir, normalize(vec2(0.68, -0.73)))), 6.0);
          float rimBack = backDir * glintRing * 0.14;
          vec3 col = mix(uTintCool, uTintWarm, 0.35 + 0.45 * glintDir);
          float alpha = clamp(fresnel * 0.22 + outerBevel * 0.14 + rimGlint + rimBack, 0.0, 0.32);
          // Guarantee crystal-clear visibility across center, numerals, gears, and engraved text
          alpha *= mix(0.06, 1.0, smoothstep(0.42, 0.88, rNorm));
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    })
  );

  // Thin smoked-sapphire edge seal ring giving realistic curved glass thickness inside bezel
  const glassEdgeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6f85a3,
      metalness: 0.05,
      roughness: 0.18,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      envMapIntensity: 0.45,
    })
  );

  // Ultra-clear low-glare viewing glass for pendulum bay
  const cabinetGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9ab0cc,
      metalness: 0.0,
      roughness: 0.16,
      transparent: true,
      opacity: 0.055,
      clearcoat: 0.3,
      clearcoatRoughness: 0.2,
      depthWrite: false,
      envMapIntensity: 0.32,
    })
  );

  // Matte-satin dark enamel dial with crisp gold self-clarity and no broad white glare
  const dialMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.clockDial,
      emissiveMap: textures.clockDial,
      emissive: 0x523e1d,
      emissiveIntensity: 0.30,
      roughness: 0.58,
      metalness: 0.14,
      envMapIntensity: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  // Soft ground contact shadow
  const shadowPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 2.8)), mats.contactShadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  group.add(shadowPlane);

  // =========================================================================
  // 1. ROYAL PEDESTAL CABINET WITH RECESSED PENDULUM BAY (y = 0 to 1.56)
  // =========================================================================
  const footProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.22, 0.05),
    new THREE.Vector2(0.19, 0.10),
    new THREE.Vector2(0.13, 0.14),
    new THREE.Vector2(0.16, 0.17),
    new THREE.Vector2(0.0, 0.17),
  ];
  const footGeo = trackGeo(new THREE.LatheGeometry(footProfile, 20));
  [
    [-1.12, 0.56],
    [1.12, 0.56],
    [-1.12, -0.56],
    [1.12, -0.56],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, antiqueBrass);
    foot.position.set(fx, 0, fz);
    foot.castShadow = !isSoftwareGl;
    group.add(foot);
  });

  // Stepped ebony & gilded plinth base
  const plinthBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.74, 0.14, 1.50)), ebonyCabinet);
  plinthBottom.position.y = 0.22;
  plinthBottom.castShadow = !isSoftwareGl;
  plinthBottom.receiveShadow = true;
  group.add(plinthBottom);

  const plinthBrassTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.80, 0.055, 1.56)), antiqueBrass);
  plinthBrassTrim.position.y = 0.30;
  group.add(plinthBrassTrim);

  const plinthUpper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.48, 0.18, 1.32)), ebonyCabinet);
  plinthUpper.position.y = 0.41;
  plinthUpper.receiveShadow = true;
  group.add(plinthUpper);

  // Decorative brass escutcheon plaque on lower front rail
  const plaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.095, 0.04)), brightGildedGold);
  plaque.position.set(0, 0.41, 0.67);
  group.add(plaque);
  [-0.31, 0.31].forEach((rx) => {
    const rivet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), agedBronze);
    rivet.position.set(rx, 0.41, 0.692);
    group.add(rivet);
  });

  // Open cabinet frame around recessed pendulum window (y = 0.50 to 1.44)
  const cabBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.14, 0.96, 0.12)), velvetBacking);
  cabBack.position.set(0, 0.98, -0.34);
  group.add(cabBack);

  const cabBackShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.28, 0.98, 0.16)), ebonyCabinet);
  cabBackShell.position.set(0, 0.98, -0.46);
  group.add(cabBackShell);

  const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.98, 1.06));
  [-0.92, 0.92].forEach((sx) => {
    const wall = new THREE.Mesh(sideWallGeo, ebonyCabinet);
    wall.position.set(sx, 0.98, 0.0);
    wall.castShadow = !isSoftwareGl;
    wall.receiveShadow = true;
    group.add(wall);
  });

  // Interior brass bevel molding framing the pendulum window opening
  const winTopRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.44, 0.06, 0.08)), antiqueBrass);
  winTopRail.position.set(0, 1.42, 0.44);
  const winBotRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.44, 0.06, 0.08)), antiqueBrass);
  winBotRail.position.set(0, 0.53, 0.44);
  const winSideGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.92, 0.08));
  const winL = new THREE.Mesh(winSideGeo, antiqueBrass);
  winL.position.set(-0.69, 0.975, 0.44);
  const winR = new THREE.Mesh(winSideGeo, antiqueBrass);
  winR.position.set(0.69, 0.975, 0.44);
  group.add(winTopRail, winBotRail, winL, winR);

  // Subtle decorative vertical brass grille rods in front of pendulum
  const grilleGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.86, 8));
  [-0.44, 0.44].forEach((gx) => {
    const rod = new THREE.Mesh(grilleGeo, brightGildedGold);
    rod.position.set(gx, 0.975, 0.46);
    group.add(rod);
  });

  // Twin fluted antique bronze corner pilasters with brass collars & capitals
  const pilasterShaftGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.105, 0.86, 12));
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.112, 0.025, 10, 20));
  const capGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.08, 0.28));
  [
    [-1.08, 0.48],
    [1.08, 0.48],
    [-1.08, -0.44],
    [1.08, -0.44],
  ].forEach(([px, pz]) => {
    const shaft = new THREE.Mesh(pilasterShaftGeo, agedBronze);
    shaft.position.set(px, 0.97, pz);
    group.add(shaft);

    const colTop = new THREE.Mesh(collarGeo, brightGildedGold);
    colTop.rotation.x = Math.PI / 2;
    colTop.position.set(px, 1.37, pz);
    const colBot = new THREE.Mesh(collarGeo, brightGildedGold);
    colBot.rotation.x = Math.PI / 2;
    colBot.position.set(px, 0.56, pz);
    const cap = new THREE.Mesh(capGeo, antiqueBrass);
    cap.position.set(px, 1.43, pz);
    group.add(colTop, colBot, cap);
  });

  // Cabinet upper cornice cap molding cradling the drum
  const corniceLower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.58, 0.11, 1.38)), ebonyCabinet);
  corniceLower.position.y = 1.50;
  const corniceBrass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.68, 0.06, 1.46)), antiqueBrass);
  corniceBrass.position.y = 1.57;
  group.add(corniceLower, corniceBrass);

  // Faint clear viewing glass pane over pendulum bay
  const bayPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.34, 0.85)), cabinetGlass);
  bayPane.position.set(0, 0.975, 0.485);
  bayPane.renderOrder = 3;
  group.add(bayPane);

  // =========================================================================
  // 2. SWINGING ROYAL BRASS PENDULUM
  // =========================================================================
  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, 1.44, 0.02);
  group.add(pendulumPivot);

  const pRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 10)), brightGildedGold);
  pRod.position.y = -0.27;
  pendulumPivot.add(pRod);

  // Turned lenticular brass pendulum bob facing +Z
  const bobProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.008),
    new THREE.Vector2(0.175, 0.032),
    new THREE.Vector2(0.195, 0.055),
    new THREE.Vector2(0.175, 0.078),
    new THREE.Vector2(0.11, 0.102),
    new THREE.Vector2(0.0, 0.11),
  ];
  const bobGeo = trackGeo(new THREE.LatheGeometry(bobProfile, 28));
  bobGeo.rotateX(Math.PI / 2);
  bobGeo.center();
  const pBob = new THREE.Mesh(bobGeo, brightGildedGold);
  pBob.position.set(0, -0.56, 0);
  pendulumPivot.add(pBob);

  const bobRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.135, 0.012, 8, 28)), agedBronze);
  bobRing.position.set(0, -0.56, 0.048);
  pendulumPivot.add(bobRing);

  const bobFinial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.026, 0.075, 12)), antiqueBrass);
  bobFinial.rotation.x = Math.PI;
  bobFinial.position.set(0, -0.77, 0);
  pendulumPivot.add(bobFinial);

  // =========================================================================
  // 3. SCULPTED VOLUTE SCROLL BRACKETS CRADLING THE DRUM
  // =========================================================================
  const drumCenterY = 3.05;
  [-1, 1].forEach((dir) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dir * 1.18, 1.56, 0.04),
      new THREE.Vector3(dir * 1.54, 1.72, 0.10),
      new THREE.Vector3(dir * 1.74, 2.12, 0.06),
      new THREE.Vector3(dir * 1.88, 2.52, 0.02),
    ]);
    const scrollMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 24, 0.082, 10, false)),
      antiqueBrass
    );
    group.add(scrollMesh);

    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dir * 1.18, 1.58, 0.22),
      new THREE.Vector3(dir * 1.44, 1.86, 0.24),
      new THREE.Vector3(dir * 1.58, 2.26, 0.18),
    ]);
    const innerScroll = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(innerCurve, 18, 0.044, 8, false)),
      agedBronze
    );
    group.add(innerScroll);

    const rosette = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 14, 12)), brightGildedGold);
    rosette.scale.set(1, 1, 0.55);
    rosette.position.set(dir * 1.54, 1.76, 0.24);
    group.add(rosette);
  });

  // =========================================================================
  // 4. DEEP MULTI-STEPPED ROYAL CLOCK DRUM (center y = 3.05)
  // =========================================================================
  const drum = new THREE.Group();
  drum.position.set(0, drumCenterY, 0);
  group.add(drum);

  // Turned 3D brass barrel housing profile (back at z=-0.52, front bezel rim at z=+0.50)
  // Lathe revolves around Y axis; rotating X by +PI/2 maps profile Y -> +Z (front of clock)
  const casingProfile = [
    new THREE.Vector2(0.0, -0.52),
    new THREE.Vector2(1.42, -0.52),
    new THREE.Vector2(1.66, -0.44),
    new THREE.Vector2(1.76, -0.34),
    new THREE.Vector2(1.72, -0.22),
    new THREE.Vector2(1.80, -0.08),
    new THREE.Vector2(1.76, 0.10),
    new THREE.Vector2(1.84, 0.24),
    new THREE.Vector2(1.94, 0.34),
    new THREE.Vector2(1.92, 0.44),
    new THREE.Vector2(1.82, 0.50),
    new THREE.Vector2(1.70, 0.48),
    new THREE.Vector2(1.62, 0.40),
    new THREE.Vector2(1.56, 0.28),
    new THREE.Vector2(1.56, 0.20),
  ];
  const casingGeo = trackGeo(new THREE.LatheGeometry(casingProfile, 72));
  casingGeo.rotateX(Math.PI / 2);
  const casingMesh = new THREE.Mesh(casingGeo, antiqueBrass);
  casingMesh.castShadow = !isSoftwareGl;
  casingMesh.receiveShadow = true;
  drum.add(casingMesh);

  // Contrasting antique bronze mid-barrel band with engraved shadow depth
  const barrelBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.795, 0.055, 14, 72)),
    agedBronze
  );
  barrelBand.position.z = -0.02;
  drum.add(barrelBand);

  // Outer gilded front step bezel ring framing the crystal
  const frontBezel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.81, 0.088, 20, 72)),
    brightGildedGold
  );
  frontBezel.position.z = 0.46;
  drum.add(frontBezel);

  // Recessed dark antique bronze inner bezel collar
  const innerBezel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.64, 0.048, 16, 72)),
    agedBronze
  );
  innerBezel.position.z = 0.36;
  drum.add(innerBezel);

  // 36 beaded royal brass studs embedded symmetrically around the outer bezel face
  const studCount = 36;
  const studGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 8));
  const studs = new THREE.InstancedMesh(studGeo, brightGildedGold, studCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < studCount; i++) {
    const a = (i / studCount) * Math.PI * 2;
    const isHour = i % 3 === 0;
    const r = 1.81;
    dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.542);
    dummy.scale.setScalar(isHour ? 1.38 : 0.85);
    dummy.updateMatrix();
    studs.setMatrixAt(i, dummy.matrix);
  }
  studs.instanceMatrix.needsUpdate = true;
  drum.add(studs);

  // Rear brass winding plate detail (looks authentic from side/rear angles)
  const backPlate = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.38, 1.38, 0.05, 48)),
    agedBronze
  );
  backPlate.rotation.x = Math.PI / 2;
  backPlate.position.z = -0.53;
  drum.add(backPlate);

  // Outer rotating delicate scalloped brass filigree ring around the drum perimeter
  const outerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.98, 0.022, 10, 72)),
    brightGildedGold
  );
  outerRing.position.z = 0.24;
  // Attach 12 tiny ornate diamond lugs to outerRing so rotation is visibly poetic
  const lugGeo = trackGeo(new THREE.OctahedronGeometry(0.052, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, brightGildedGold);
    lug.position.set(Math.cos(a) * 1.98, Math.sin(a) * 1.98, 0);
    outerRing.add(lug);
  }
  drum.add(outerRing);

  // Exposed flanking decorative gears peeking out on left/right sides of the drum
  const gears: ClockGearRef[] = [];
  const sideGearGeo = trackGeo(createSkeletonGearGeometry(0.46, 0.068, 16, 6, 0.065));
  [-1, 1].forEach((dir) => {
    const sg = new THREE.Mesh(sideGearGeo, dir < 0 ? agedBronze : antiqueBrass);
    sg.position.set(dir * 1.78, -0.04, 0.0);
    drum.add(sg);
    gears.push({ obj: sg, speed: dir * 0.22 });

    // Protective brass bridge arch hugging each exposed side gear
    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dir * 1.78, -0.52, 0.06),
      new THREE.Vector3(dir * 2.18, -0.04, 0.06),
      new THREE.Vector3(dir * 1.78, 0.44, 0.06),
    ]);
    const bridge = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(bridgeCurve, 16, 0.028, 8, false)),
      brightGildedGold
    );
    drum.add(bridge);
  });

  // =========================================================================
  // 5. HIGH-RES ENAMEL DIAL FACE, RAISED 3D BATONS & VISIBLE INTERNAL GEARS
  // =========================================================================
  const dialR = 1.62;
  const dialZ = 0.25;
  const dialMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(dialR, 72)), dialMat);
  dialMesh.position.z = dialZ;
  drum.add(dialMesh);

  // 12 raised 3D beveled gold hour batons aligned on the outer chapter edge
  const batonGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.115, 0.028));
  const quarterBatonGeo = trackGeo(new THREE.BoxGeometry(0.056, 0.135, 0.034));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isQ = i % 3 === 0;
    const br = 1.445;
    const baton = new THREE.Mesh(isQ ? quarterBatonGeo : batonGeo, brightGildedGold);
    baton.position.set(Math.sin(a) * br, Math.cos(a) * br, dialZ + 0.015);
    baton.rotation.z = -a;
    drum.add(baton);
  }

  // Physical gilded bezel ring framing the upper skeleton gear opening
  // Aligned strictly with textures.ts skeleton cutout at (cx, cy - 170) on 1536x1536 canvas
  const skelY = (170 / 768) * dialR;
  const skelR = (152 / 768) * dialR;
  const skelRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(skelR, 0.022, 12, 48)),
    brightGildedGold
  );
  skelRim.position.set(0, skelY, dialZ + 0.018);
  drum.add(skelRim);

  // Interlocking counter-rotating 3D skeletonized gears inside the upper window
  const mainGearGeo = trackGeo(createSkeletonGearGeometry(0.17, 0.026, 16, 5, 0.026));
  const mainGear = new THREE.Mesh(mainGearGeo, brightGildedGold);
  mainGear.position.set(-0.105, skelY - 0.018, dialZ + 0.024);
  drum.add(mainGear);
  gears.push({ obj: mainGear, speed: 0.42 });

  const copperGearGeo = trackGeo(createSkeletonGearGeometry(0.125, 0.022, 12, 4, 0.024));
  const copperGear = new THREE.Mesh(copperGearGeo, roseCopper);
  copperGear.position.set(0.145, skelY - 0.055, dialZ + 0.028);
  drum.add(copperGear);
  gears.push({ obj: copperGear, speed: -0.56 });

  const escapeGearGeo = trackGeo(createSkeletonGearGeometry(0.105, 0.020, 14, 5, 0.022));
  const escapeGear = new THREE.Mesh(escapeGearGeo, antiqueBrass);
  escapeGear.position.set(0.068, skelY + 0.142, dialZ + 0.026);
  drum.add(escapeGear);
  gears.push({ obj: escapeGear, speed: 0.95 });

  // Central bronze pinion wheel visibly nestled directly beneath the hands
  const centerGearGeo = trackGeo(createSkeletonGearGeometry(0.165, 0.024, 14, 5, 0.022));
  const centerGear = new THREE.Mesh(centerGearGeo, agedBronze);
  centerGear.position.set(0, 0, dialZ + 0.022);
  drum.add(centerGear);
  gears.push({ obj: centerGear, speed: -0.18 });

  // Tiny ruby pivot jewels sitting at each exposed gear axle
  const jewelGeo = trackGeo(new THREE.SphereGeometry(0.018, 12, 10));
  [
    [-0.105, skelY - 0.018, dialZ + 0.042],
    [0.145, skelY - 0.055, dialZ + 0.044],
    [0.068, skelY + 0.142, dialZ + 0.042],
  ].forEach(([jx, jy, jz]) => {
    const jewel = new THREE.Mesh(jewelGeo, rubyJewel);
    jewel.position.set(jx, jy, jz);
    drum.add(jewel);
  });

  // Delicate brass bridge bar arching across the upper skeleton window
  const skelBridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-skelR, skelY, dialZ + 0.024),
    new THREE.Vector3(-0.08, skelY + 0.02, dialZ + 0.055),
    new THREE.Vector3(skelR, skelY - 0.02, dialZ + 0.024),
  ]);
  const skelBridge = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(skelBridgeCurve, 18, 0.010, 6, false)),
    antiqueBrass
  );
  drum.add(skelBridge);

  // =========================================================================
  // 6. VINTAGE BREGUET / CATHEDRAL 3D CLOCK HANDS (real-time synced)
  // =========================================================================
  const hourHand = new THREE.Group();
  hourHand.position.z = dialZ + 0.076;
  const hourMesh = new THREE.Mesh(
    trackGeo(createCathedralHandGeometry(0.88, 0.21, 0.068, 0.024, true)),
    brightGildedGold
  );
  hourHand.add(hourMesh);
  drum.add(hourHand);

  const minuteHand = new THREE.Group();
  minuteHand.position.z = dialZ + 0.112;
  const minuteMesh = new THREE.Mesh(
    trackGeo(createCathedralHandGeometry(1.28, 0.25, 0.052, 0.020, false)),
    brightGildedGold
  );
  minuteHand.add(minuteMesh);
  drum.add(minuteHand);

  const secondHand = new THREE.Group();
  secondHand.position.z = dialZ + 0.144;
  const secondMesh = new THREE.Mesh(trackGeo(createSecondHandGeometry(1.37, 0.34)), roseCopper);
  secondHand.add(secondMesh);
  drum.add(secondHand);

  // Tiered center pinion boss & ruby cabochon cap
  const pinCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.115, 0.045, 24)),
    agedBronze
  );
  pinCollar.rotation.x = Math.PI / 2;
  pinCollar.position.z = dialZ + 0.130;
  const pinCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.072, 0.036, 20)),
    brightGildedGold
  );
  pinCap.rotation.x = Math.PI / 2;
  pinCap.position.z = dialZ + 0.160;
  const pinRuby = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 16, 12)), rubyJewel);
  pinRuby.scale.set(1, 1, 0.65);
  pinRuby.position.z = dialZ + 0.180;
  drum.add(pinCollar, pinCap, pinRuby);

  // =========================================================================
  // 7. ANTI-GLARE DOMED SAPPHIRE CRYSTAL GLASS COVER (gap-free seal)
  // =========================================================================
  const glassOuterR = 1.73;
  const glassSphereR = 2.95;
  const thetaLen = Math.asin(glassOuterR / glassSphereR);
  const domeGeo = trackGeo(new THREE.SphereGeometry(glassSphereR, 64, 24, 0, Math.PI * 2, 0, thetaLen));
  domeGeo.rotateX(Math.PI / 2);
  const domeZOffset = 0.455 - glassSphereR * Math.cos(thetaLen);
  const domeMesh = new THREE.Mesh(domeGeo, domeGlass);
  domeMesh.position.z = domeZOffset;
  domeMesh.renderOrder = 4;
  drum.add(domeMesh);

  // Subtle beveled crystal thickness ring seated flush inside front bezel lip
  const glassEdgeRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.705, 0.018, 12, 72)),
    glassEdgeMat
  );
  glassEdgeRing.position.z = 0.45;
  glassEdgeRing.renderOrder = 4;
  drum.add(glassEdgeRing);

  // =========================================================================
  // 8. ROYAL CROWN URN FINIAL, BAIL RING & TWIN ACORN SHOULDER FINIALS
  // =========================================================================
  const urnProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.21, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.20, 0.27),
    new THREE.Vector2(0.17, 0.38),
    new THREE.Vector2(0.08, 0.46),
    new THREE.Vector2(0.12, 0.51),
    new THREE.Vector2(0.06, 0.58),
    new THREE.Vector2(0.0, 0.68),
  ];
  const urnGeo = trackGeo(new THREE.LatheGeometry(urnProfile, 28));
  const topUrn = new THREE.Mesh(urnGeo, brightGildedGold);
  topUrn.position.set(0, 1.88, 0.04);
  drum.add(topUrn);

  const carryRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.032, 12, 32)),
    antiqueBrass
  );
  carryRing.position.set(0, 2.26, 0.04);
  drum.add(carryRing);

  const acornProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.07, 0.07),
    new THREE.Vector2(0.10, 0.16),
    new THREE.Vector2(0.06, 0.25),
    new THREE.Vector2(0.0, 0.30),
  ];
  const acornGeo = trackGeo(new THREE.LatheGeometry(acornProfile, 18));
  [-1, 1].forEach((dir) => {
    const aAngle = dir * 0.58;
    const acorn = new THREE.Mesh(acornGeo, antiqueBrass);
    acorn.position.set(Math.sin(aAngle) * 1.89, Math.cos(aAngle) * 1.89, 0.06);
    acorn.rotation.z = -aAngle;
    drum.add(acorn);
  });

  // Short-range localized accent light dedicated strictly to the clock's brass & dial
  const clockLocalLight = new THREE.PointLight(0xf3d492, 1.35, 6.0, 2.0);
  clockLocalLight.position.set(0.45, 4.15, 2.65);
  group.add(clockLocalLight);

  return {
    group,
    hourHand,
    minuteHand,
    secondHand,
    outerRing,
    gears,
    pendulumPivot,
    dispose: () => {
      ownedGeos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
    },
  };
}
