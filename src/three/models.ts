import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import type { ProceduralTextureSet } from './textures';

/**
 * Helper to add a grounded soft radial contact shadow plane at y = 0.015.
 */
function addContactShadow(
  group: THREE.Group,
  mats: MaterialLibrary,
  rx: number,
  rz: number,
  y = 0.015
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mats.contactShadowMat);
  mesh.position.y = y;
  mesh.renderOrder = 1;
  group.add(mesh);
  return mesh;
}

/**
 * Build mathematically clean beveled 3D digit shapes for "2", "0", "7"
 * (zero external font JSON fetch, guaranteed crisp luxury silhouette).
 */
function makeDigit2Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-1.05, 0.0);
  s.lineTo(1.08, 0.0);
  s.lineTo(1.08, 0.56);
  s.lineTo(-0.22, 0.56);
  s.quadraticCurveTo(0.45, 1.15, 0.78, 1.56);
  s.quadraticCurveTo(1.08, 1.94, 1.08, 2.42);
  s.quadraticCurveTo(1.08, 3.2, 0.04, 3.2);
  s.quadraticCurveTo(-0.96, 3.2, -1.04, 2.24);
  s.lineTo(-0.46, 2.16);
  s.quadraticCurveTo(-0.4, 2.66, 0.04, 2.66);
  s.quadraticCurveTo(0.48, 2.66, 0.48, 2.34);
  s.quadraticCurveTo(0.48, 2.02, 0.16, 1.66);
  s.quadraticCurveTo(-0.22, 1.24, -1.05, 0.48);
  s.closePath();
  return s;
}

function makeDigit0Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.absellipse(0, 1.6, 1.04, 1.62, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, 1.6, 0.5, 1.04, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);
  return s;
}

function makeDigit7Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-1.02, 3.16);
  s.lineTo(1.08, 3.16);
  s.lineTo(1.08, 2.64);
  s.quadraticCurveTo(0.28, 1.48, -0.02, 0.0);
  s.lineTo(-0.68, 0.0);
  s.quadraticCurveTo(-0.32, 1.38, 0.36, 2.6);
  s.lineTo(-1.02, 2.6);
  s.closePath();
  return s;
}

/**
 * 1. Massive Metallic 3D "2027" Monument (composite 10-part sculpture on stepped plinth)
 */
export function build2027Monument(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Monument2027';

  // Stepped obsidian & gold plinth base (bottom-center flush at y = 0)
  const plinthBottom = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.42, 3.6), mats.obsidianStone);
  plinthBottom.position.y = 0.21;
  plinthBottom.receiveShadow = true;
  plinthBottom.castShadow = true;
  group.add(plinthBottom);

  const plinthTrim1 = new THREE.Mesh(new THREE.BoxGeometry(12.36, 0.08, 3.74), mats.brushedGold);
  plinthTrim1.position.y = 0.42;
  group.add(plinthTrim1);

  const plinthTop = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.48, 2.6), mats.satinNavy);
  plinthTop.position.y = 0.68;
  plinthTop.receiveShadow = true;
  plinthTop.castShadow = true;
  group.add(plinthTop);

  // Recessed glowing amber uplight strip along front plinth edge
  const uplightStrip = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.05, 0.08), mats.amberEmissive);
  uplightStrip.position.set(0, 0.92, 1.12);
  group.add(uplightStrip);

  // Gold top rail frame supporting the digits
  const rail = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.12, 2.2), mats.brushedGold);
  rail.position.y = 0.96;
  rail.castShadow = true;
  group.add(rail);

  // Extruded beveled gold digits: 2 0 2 7
  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.68,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.07,
    bevelSegments: 4,
    curveSegments: 24,
  };

  const shapes = [
    { shape: makeDigit2Shape(), x: -3.72 },
    { shape: makeDigit0Shape(), x: -1.24 },
    { shape: makeDigit2Shape(), x: 1.24 },
    { shape: makeDigit7Shape(), x: 3.7 },
  ];

  const digitsGroup = new THREE.Group();
  digitsGroup.position.y = 1.04;

  shapes.forEach(({ shape, x }) => {
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.translate(0, 0, -0.34);
    const mesh = new THREE.Mesh(geo, mats.polishedGold);
    mesh.position.x = x;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    digitsGroup.add(mesh);

    // Inner obsidian backing silhouette for crisp depth separation
    const backGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 16,
    });
    backGeo.translate(0, 0, -0.44);
    const backMesh = new THREE.Mesh(backGeo, mats.obsidianStone);
    backMesh.position.x = x;
    digitsGroup.add(backMesh);
  });

  group.add(digitsGroup);

  // Flanking gold monument obelisk lamps
  [-5.6, 5.6].forEach((sideX) => {
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.9, 6), mats.obsidianStone);
    pylon.position.set(sideX, 1.37, 0.6);
    pylon.castShadow = true;
    group.add(pylon);

    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.amberEmissive);
    cap.position.set(sideX, 2.52, 0.6);
    group.add(cap);
  });

  // Grand golden halo arc behind 2027
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(6.15, 0.08, 12, 80, Math.PI),
    mats.brushedGold
  );
  halo.position.set(0, 0.96, -1.35);
  group.add(halo);

  addContactShadow(group, mats, 7.2, 2.8);
  return group;
}

/**
 * 2. Grand Entry Portal Archway (composite 12-part doorway with animated veil & doors)
 */
export interface PortalRig {
  group: THREE.Group;
  leftDoor: THREE.Group;
  rightDoor: THREE.Group;
  innerRing: THREE.Mesh;
  veilMesh: THREE.Mesh;
}

export function buildEntryPortal(mats: MaterialLibrary): PortalRig {
  const group = new THREE.Group();
  group.name = 'EntryPortal';

  // Stepped wide threshold base
  const base = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.26, 2.6), mats.obsidianStone);
  base.position.y = 0.13;
  base.receiveShadow = true;
  group.add(base);

  const baseGold = new THREE.Mesh(new THREE.BoxGeometry(8.92, 0.06, 2.7), mats.brushedGold);
  baseGold.position.y = 0.27;
  group.add(baseGold);

  // Twin fluted obsidian pillars + gold capitals & plinths
  [-3.1, 3.1].forEach((px) => {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 1.18), mats.obsidianStone);
    plinth.position.set(px, 0.58, 0);
    plinth.castShadow = true;
    group.add(plinth);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 4.9, 12), mats.satinNavy);
    shaft.position.set(px, 3.3, 0);
    shaft.castShadow = true;
    group.add(shaft);

    const collarBot = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.07, 10, 24), mats.polishedGold);
    collarBot.rotation.x = Math.PI / 2;
    collarBot.position.set(px, 0.94, 0);
    group.add(collarBot);

    const collarTop = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 10, 24), mats.polishedGold);
    collarTop.rotation.x = Math.PI / 2;
    collarTop.position.set(px, 5.65, 0);
    group.add(collarTop);

    const capital = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 1.22), mats.brushedGold);
    capital.position.set(px, 5.88, 0);
    group.add(capital);

    // Side glowing brazier lanterns
    const brazierBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.0, 8), mats.obsidianStone);
    brazierBase.position.set(px + (px < 0 ? -1.1 : 1.1), 0.78, 0.65);
    group.add(brazierBase);

    const flameOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), mats.amberEmissive);
    flameOrb.position.set(px + (px < 0 ? -1.1 : 1.1), 1.5, 0.65);
    group.add(flameOrb);
  });

  // Curved vaulted main arch ring
  const archOuter = new THREE.Mesh(
    new THREE.TorusGeometry(3.1, 0.34, 16, 64, Math.PI),
    mats.obsidianStone
  );
  archOuter.position.y = 5.75;
  archOuter.castShadow = true;
  group.add(archOuter);

  const archGoldTrim = new THREE.Mesh(
    new THREE.TorusGeometry(2.74, 0.09, 12, 64, Math.PI),
    mats.polishedGold
  );
  archGoldTrim.position.set(0, 5.75, 0.24);
  group.add(archGoldTrim);

  // Keystone emblem at crown
  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.polishedGold);
  keystone.scale.set(0.8, 1.25, 0.55);
  keystone.position.set(0, 8.95, 0.16);
  group.add(keystone);

  // Inner spinning celestial ring
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.42, 0.045, 10, 64),
    mats.amberEmissive
  );
  innerRing.position.set(0, 3.65, -0.08);
  group.add(innerRing);

  // Animated shimmering portal veil
  const veilGeo = new THREE.CircleGeometry(2.55, 48);
  const veilMesh = new THREE.Mesh(veilGeo, mats.portalVeilMat);
  veilMesh.position.set(0, 3.65, -0.14);
  veilMesh.renderOrder = 2;
  group.add(veilMesh);

  // Hinged double luxury doors that swing open on entry
  const leftDoor = new THREE.Group();
  leftDoor.position.set(-2.5, 0.3, 0.1);
  const lPanel = new THREE.Mesh(new THREE.BoxGeometry(2.46, 5.1, 0.14), mats.satinNavy);
  lPanel.position.set(1.23, 2.55, 0);
  const lFrame = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.14, 0.18), mats.brushedGold);
  lFrame.position.set(1.24, 5.04, 0);
  const lHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.85, 12), mats.polishedGold);
  lHandle.position.set(2.16, 2.4, 0.15);
  const lTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.7, 0.18), mats.brushedGold);
  lTrim.position.set(2.44, 2.45, 0);
  leftDoor.add(lPanel, lFrame, lHandle, lTrim);

  const rightDoor = new THREE.Group();
  rightDoor.position.set(2.5, 0.3, 0.1);
  const rPanel = new THREE.Mesh(new THREE.BoxGeometry(2.46, 5.1, 0.14), mats.satinNavy);
  rPanel.position.set(-1.23, 2.55, 0);
  const rFrame = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.14, 0.18), mats.brushedGold);
  rFrame.position.set(-1.24, 5.04, 0);
  const rHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.85, 12), mats.polishedGold);
  rHandle.position.set(-2.16, 2.4, 0.15);
  const rTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.7, 0.18), mats.brushedGold);
  rTrim.position.set(-2.44, 2.45, 0);
  rightDoor.add(rPanel, rFrame, rHandle, rTrim);

  group.add(leftDoor, rightDoor);

  addContactShadow(group, mats, 5.2, 2.2);
  return { group, leftDoor, rightDoor, innerRing, veilMesh };
}

/**
 * 3. Quote Sanctuary Archway along the celestial pathway
 */
export function buildSanctuaryArch(
  mats: MaterialLibrary,
  accentColor: number
): THREE.Group {
  const group = new THREE.Group();

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.72,
    roughness: 0.34,
    metalness: 0.25,
  });

  [-3.8, 3.8].forEach((sx) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.75), mats.obsidianStone);
    base.position.set(sx, 0.225, 0);
    group.add(base);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.4, 10), mats.satinNavy);
    post.position.set(sx, 2.65, 0);
    group.add(post);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.8, 0.07), accentMat);
    strip.position.set(sx + (sx < 0 ? 0.2 : -0.2), 2.65, 0.15);
    group.add(strip);
  });

  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(3.8, 0.13, 12, 56, Math.PI),
    mats.brushedGold
  );
  arch.position.y = 4.85;
  group.add(arch);

  const innerLight = new THREE.Mesh(
    new THREE.TorusGeometry(3.62, 0.045, 8, 56, Math.PI),
    accentMat
  );
  innerLight.position.set(0, 4.85, 0.08);
  group.add(innerLight);

  return group;
}

/**
 * 4. Composite 3D Astronomical New Year Clock (10-part luxury horology centerpiece)
 */
export interface ClockRig {
  group: THREE.Group;
  hourHand: THREE.Object3D;
  minuteHand: THREE.Object3D;
  secondHand: THREE.Object3D;
  outerRing: THREE.Mesh;
}

export function build3DClock(
  mats: MaterialLibrary,
  textures: ProceduralTextureSet
): ClockRig {
  const group = new THREE.Group();
  group.name = 'NewYearClock';

  // Pedestal base
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.85, 0.42, 24), mats.obsidianStone);
  plinth.position.y = 0.21;
  plinth.receiveShadow = true;
  group.add(plinth);

  const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.055, 10, 40), mats.polishedGold);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = 0.42;
  group.add(plinthRing);

  // Curved brass cradle yoke
  const yokeLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.2, 12), mats.brushedGold);
  yokeLeft.position.set(-1.35, 1.45, 0);
  yokeLeft.rotation.z = -0.14;
  group.add(yokeLeft);

  const yokeRight = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.2, 12), mats.brushedGold);
  yokeRight.position.set(1.35, 1.45, 0);
  yokeRight.rotation.z = 0.14;
  group.add(yokeRight);

  // Clock head group centered at y = 2.65
  const head = new THREE.Group();
  head.position.y = 2.65;
  group.add(head);

  const caseBody = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.68, 0.46, 48), mats.satinNavy);
  caseBody.rotation.x = Math.PI / 2;
  caseBody.castShadow = true;
  head.add(caseBody);

  const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.14, 16, 64), mats.polishedGold);
  bezel.position.z = 0.2;
  head.add(bezel);

  // Back rim ring
  const backBezel = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.1, 12, 48), mats.brushedGold);
  backBezel.position.z = -0.22;
  head.add(backBezel);

  // Crown finial at top
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 16), mats.polishedGold);
  crown.position.y = 1.9;
  head.add(crown);

  // Procedural dial face
  const dialMat = new THREE.MeshStandardMaterial({
    map: textures.clockDial,
    metalness: 0.35,
    roughness: 0.42,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(1.56, 64), dialMat);
  dial.position.z = 0.235;
  head.add(dial);

  // Raised gold hands with pivot centered at 0,0
  const hourHand = new THREE.Group();
  hourHand.position.z = 0.28;
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.86, 0.04), mats.polishedGold);
  hBar.position.y = 0.36;
  hourHand.add(hBar);
  head.add(hourHand);

  const minuteHand = new THREE.Group();
  minuteHand.position.z = 0.31;
  const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.22, 0.04), mats.polishedGold);
  mBar.position.y = 0.52;
  minuteHand.add(mBar);
  head.add(minuteHand);

  const secondHand = new THREE.Group();
  secondHand.position.z = 0.34;
  const sBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.38, 0.025), mats.amberEmissive);
  sBar.position.y = 0.52;
  secondHand.add(sBar);
  head.add(secondHand);

  // Center pinion cap
  const pinion = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 20), mats.polishedGold);
  pinion.rotation.x = Math.PI / 2;
  pinion.position.z = 0.32;
  head.add(pinion);

  // Glass crystal front cover
  const crystal = new THREE.Mesh(new THREE.CircleGeometry(1.58, 48), mats.crystalGlass);
  crystal.position.z = 0.39;
  crystal.renderOrder = 4;
  head.add(crystal);

  // Orbiting delicate gold astrolabe ring
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.028, 10, 64), mats.brushedGold);
  outerRing.position.y = 0;
  outerRing.rotation.x = 0.38;
  head.add(outerRing);

  addContactShadow(group, mats, 2.3, 2.3);
  return { group, hourHand, minuteHand, secondHand, outerRing };
}

/**
 * 5. Interactive Wishing Crystal Orb Shrine (raycastable interactive hero object)
 */
export interface WishOrbRig {
  group: THREE.Group;
  core: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  hitTarget: THREE.Mesh;
}

export function buildWishOrbShrine(mats: MaterialLibrary): WishOrbRig {
  const group = new THREE.Group();
  group.name = 'WishOrbShrine';

  // Stepped obsidian & brass lotus pedestal
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.65, 0.32, 12), mats.obsidianStone);
  base1.position.y = 0.16;
  group.add(base1);

  const trim1 = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.05, 8, 32), mats.brushedGold);
  trim1.rotation.x = Math.PI / 2;
  trim1.position.y = 0.32;
  group.add(trim1);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 1.25, 12), mats.satinNavy);
  column.position.y = 0.94;
  group.add(column);

  // Three sculpted brass cradle arms via TubeGeometry
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.44, 1.48, Math.sin(a) * 0.44),
      new THREE.Vector3(Math.cos(a) * 1.12, 2.02, Math.sin(a) * 1.12),
      new THREE.Vector3(Math.cos(a) * 1.26, 2.65, Math.sin(a) * 1.26),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.065, 8, false), mats.polishedGold);
    group.add(arm);
  }

  // Radiant faceted crystal core
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.66, 0), mats.violetEmissive);
  core.position.y = 2.68;
  group.add(core);

  // Outer transparent crystal shell
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), mats.crystalGlass);
  shell.position.y = 2.68;
  shell.renderOrder = 3;
  group.add(shell);

  // Orbiting astrolabe rings
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.032, 10, 48), mats.polishedGold);
  ringA.position.y = 2.68;
  ringA.rotation.x = 0.72;
  group.add(ringA);

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.024, 10, 48), mats.amberEmissive);
  ringB.position.y = 2.68;
  ringB.rotation.y = 0.85;
  group.add(ringB);

  // Invisible simplified raycast target on layer 1
  const hitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitTarget.position.y = 2.68;
  hitTarget.layers.set(1);
  hitTarget.userData = { action: 'wish_orb' };
  group.add(hitTarget);

  addContactShadow(group, mats, 1.95, 1.95);
  return { group, core, ringA, ringB, hitTarget };
}

/**
 * 6. Composite 3D Greeting Envelope & Sliding Card (used in Wish Creator & Receiver Experience)
 */
export interface EnvelopeRig {
  group: THREE.Group;
  flapPivot: THREE.Group;
  cardMesh: THREE.Group;
  sealMesh: THREE.Mesh;
  hitTarget: THREE.Mesh;
}

export function build3DEnvelope(mats: MaterialLibrary): EnvelopeRig {
  const group = new THREE.Group();
  group.name = 'GreetingEnvelope3D';

  // Pedestal stand underneath
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 0.36, 32), mats.obsidianStone);
  ped.position.y = 0.18;
  group.add(ped);

  const pedGold = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.045, 10, 48), mats.brushedGold);
  pedGold.rotation.x = Math.PI / 2;
  pedGold.position.y = 0.36;
  group.add(pedGold);

  // Floating envelope body pivot
  const envGroup = new THREE.Group();
  envGroup.position.set(0, 2.25, 0);
  group.add(envGroup);

  const envW = 4.2;
  const envH = 2.65;
  const envD = 0.22;

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(envW, envH, 0.06), mats.satinNavy);
  backWall.position.z = -envD / 2;
  envGroup.add(backWall);

  // Front lower pocket panel with gold trim
  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(envW, envH * 0.96, 0.06), mats.satinNavy);
  frontPanel.position.set(0, -0.05, envD / 2);
  envGroup.add(frontPanel);

  // Gold horizontal trim borders
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(envW + 0.04, 0.06, envD + 0.04), mats.polishedGold);
  topTrim.position.set(0, envH / 2 - 0.02, 0);
  envGroup.add(topTrim);

  const botTrim = new THREE.Mesh(new THREE.BoxGeometry(envW + 0.06, 0.08, envD + 0.06), mats.polishedGold);
  botTrim.position.set(0, -envH / 2, 0);
  envGroup.add(botTrim);

  [-envW / 2, envW / 2].forEach((sx) => {
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, envH + 0.04, envD + 0.05), mats.polishedGold);
    sideRail.position.set(sx, 0, 0);
    envGroup.add(sideRail);
  });

  // Inner sliding ivory & gold greeting card
  const cardMesh = new THREE.Group();
  const cardPaper = new THREE.Mesh(new THREE.BoxGeometry(envW * 0.86, envH * 0.86, 0.05), mats.ivoryPaper);
  const cardBorder = new THREE.Mesh(new THREE.BoxGeometry(envW * 0.8, envH * 0.78, 0.06), mats.brushedGold);
  const cardInner = new THREE.Mesh(new THREE.BoxGeometry(envW * 0.74, envH * 0.7, 0.07), mats.ivoryPaper);
  cardMesh.add(cardPaper, cardBorder, cardInner);
  cardMesh.position.set(0, -0.08, 0.0);
  envGroup.add(cardMesh);

  // Hinged top triangular flap pivoting at top edge
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, envH / 2, envD / 2 + 0.02);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-envW / 2, 0);
  flapShape.lineTo(envW / 2, 0);
  flapShape.lineTo(0, -envH * 0.56);
  flapShape.closePath();

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  const flapMesh = new THREE.Mesh(flapGeo, mats.satinNavy);
  flapPivot.add(flapMesh);

  // Gold V-edge accents on flap
  const leftEdgeCurve = new THREE.LineCurve3(
    new THREE.Vector3(-envW / 2, 0, 0.06),
    new THREE.Vector3(0, -envH * 0.56, 0.06)
  );
  const rightEdgeCurve = new THREE.LineCurve3(
    new THREE.Vector3(envW / 2, 0, 0.06),
    new THREE.Vector3(0, -envH * 0.56, 0.06)
  );
  flapPivot.add(new THREE.Mesh(new THREE.TubeGeometry(leftEdgeCurve, 4, 0.032, 6, false), mats.polishedGold));
  flapPivot.add(new THREE.Mesh(new THREE.TubeGeometry(rightEdgeCurve, 4, 0.032, 6, false), mats.polishedGold));

  // Embossed 27 gold wax seal attached to flap tip
  const sealGeo = new THREE.CylinderGeometry(0.42, 0.44, 0.08, 28);
  sealGeo.rotateX(Math.PI / 2);
  const sealMesh = new THREE.Mesh(sealGeo, mats.waxSealMat);
  sealMesh.position.set(0, -envH * 0.54, 0.08);
  flapPivot.add(sealMesh);

  envGroup.add(flapPivot);

  const hitTarget = new THREE.Mesh(
    new THREE.BoxGeometry(envW + 0.4, envH + 0.5, 0.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitTarget.position.y = 2.25;
  hitTarget.layers.set(1);
  hitTarget.userData = { action: 'envelope' };
  group.add(hitTarget);

  addContactShadow(group, mats, 2.6, 1.8);
  return { group, flapPivot, cardMesh, sealMesh, hitTarget };
}

/**
 * 7. Instanced Runway Lantern Bollards lining the grand celestial walkway
 */
export function buildPathwayLanterns(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  const zPositions: number[] = [];
  for (let z = 18; z >= -160; z -= 9) {
    zPositions.push(z);
  }
  const count = zPositions.length * 2;

  const postGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.95, 8);
  const posts = new THREE.InstancedMesh(postGeo, mats.obsidianStone, count);

  const orbGeo = new THREE.OctahedronGeometry(0.14, 0);
  const orbs = new THREE.InstancedMesh(orbGeo, mats.amberEmissive, count);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let idx = 0;

  zPositions.forEach((z, zi) => {
    [-5.4, 5.4].forEach((x) => {
      dummy.position.set(x, 0.475, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.92 + ((zi * 7) % 10) * 0.018);
      dummy.updateMatrix();
      posts.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 1.08, z);
      dummy.rotation.set(0, (idx * 0.7) % Math.PI, 0);
      dummy.scale.setScalar(0.9 + ((zi * 3) % 6) * 0.04);
      dummy.updateMatrix();
      orbs.setMatrixAt(idx, dummy.matrix);

      color.setHex(zi % 4 === 0 ? 0xffe6a3 : 0xf5b947);
      orbs.setColorAt(idx, color);
      idx++;
    });
  });

  posts.instanceMatrix.needsUpdate = true;
  orbs.instanceMatrix.needsUpdate = true;
  if (orbs.instanceColor) orbs.instanceColor.needsUpdate = true;
  posts.computeBoundingSphere();
  orbs.computeBoundingSphere();

  group.add(posts, orbs);
  return group;
}

/**
 * 8. Distant Horizon Architectural Silhouette Ring (prevents empty void)
 */
export function buildHorizonSkyline(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  const count = 48;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const towers = new THREE.InstancedMesh(geo, mats.obsidianStone, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const radius = 128 + (i % 5) * 14;
    const h = 10 + ((i * 37) % 28);
    const w = 6 + ((i * 13) % 10);
    dummy.position.set(Math.cos(angle) * radius, h / 2 - 1, Math.sin(angle) * radius - 65);
    dummy.rotation.set(0, -angle, 0);
    dummy.scale.set(w, h, w * 0.7);
    dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);
  }
  towers.instanceMatrix.needsUpdate = true;
  towers.computeBoundingSphere();
  group.add(towers);
  return group;
}
