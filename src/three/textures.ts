import * as THREE from 'three';

export interface ProceduralTextureSet {
  goldColor: THREE.CanvasTexture;
  goldRoughness: THREE.CanvasTexture;
  goldBump: THREE.CanvasTexture;
  marbleColor: THREE.CanvasTexture;
  marbleRoughness: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  smokeSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  clockDial: THREE.CanvasTexture;
  waxSeal: THREE.CanvasTexture;
  skyBackdrop: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Brushed Metallic Gold (rich burnished champagne gold, not neon yellow)
  const [gColC, gColCtx] = makeCanvas(512, 512);
  const gGrad = gColCtx.createLinearGradient(0, 0, 512, 512);
  gGrad.addColorStop(0, '#99711f');
  gGrad.addColorStop(0.35, '#d4af55');
  gGrad.addColorStop(0.65, '#a87d28');
  gGrad.addColorStop(1, '#dfc06c');
  gColCtx.fillStyle = gGrad;
  gColCtx.fillRect(0, 0, 512, 512);

  const [gRoughC, gRoughCtx] = makeCanvas(512, 512);
  gRoughCtx.fillStyle = '#4e4e4e';
  gRoughCtx.fillRect(0, 0, 512, 512);

  const [gBumpC, gBumpCtx] = makeCanvas(512, 512);
  gBumpCtx.fillStyle = '#808080';
  gBumpCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 900; i++) {
    const y = Math.random() * 512;
    const len = 80 + Math.random() * 432;
    const x = Math.random() * (512 - len);
    const bright = Math.random() > 0.5;
    gColCtx.fillStyle = bright ? 'rgba(245,224,168,0.06)' : 'rgba(92,62,12,0.1)';
    gColCtx.fillRect(x, y, len, 1);

    const rv = Math.floor(54 + Math.random() * 58);
    gRoughCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    gRoughCtx.fillRect(x, y, len, 1.2);

    const bv = Math.floor(110 + Math.random() * 36);
    gBumpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    gBumpCtx.fillRect(x, y, len, 1);
  }

  const goldColor = new THREE.CanvasTexture(gColC);
  goldColor.colorSpace = THREE.SRGBColorSpace;
  goldColor.wrapS = goldColor.wrapT = THREE.RepeatWrapping;
  goldColor.repeat.set(2, 2);
  goldColor.anisotropy = aniso;

  const goldRoughness = new THREE.CanvasTexture(gRoughC);
  goldRoughness.wrapS = goldRoughness.wrapT = THREE.RepeatWrapping;
  goldRoughness.repeat.set(2, 2);
  goldRoughness.anisotropy = aniso;

  const goldBump = new THREE.CanvasTexture(gBumpC);
  goldBump.wrapS = goldBump.wrapT = THREE.RepeatWrapping;
  goldBump.repeat.set(2, 2);

  // 2. Dark Obsidian Marble Floor with restrained veining and satin roughness
  const [mColC, mColCtx] = makeCanvas(512, 512);
  mColCtx.fillStyle = '#05070e';
  mColCtx.fillRect(0, 0, 512, 512);

  const [mRoughC, mRoughCtx] = makeCanvas(512, 512);
  mRoughCtx.fillStyle = '#9c9c9c';
  mRoughCtx.fillRect(0, 0, 512, 512);

  // Architectural floor tile seams
  mColCtx.strokeStyle = 'rgba(184, 146, 52, 0.08)';
  mColCtx.lineWidth = 2;
  mRoughCtx.strokeStyle = '#c8c8c8';
  mRoughCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    mColCtx.beginPath();
    mColCtx.moveTo(i, 0);
    mColCtx.lineTo(i, 512);
    mColCtx.moveTo(0, i);
    mColCtx.lineTo(512, i);
    mColCtx.stroke();

    mRoughCtx.beginPath();
    mRoughCtx.moveTo(i, 0);
    mRoughCtx.lineTo(i, 512);
    mRoughCtx.moveTo(0, i);
    mRoughCtx.lineTo(512, i);
    mRoughCtx.stroke();
  }

  // Organic subtle veining
  for (let v = 0; v < 22; v++) {
    let px = Math.random() * 512;
    let py = Math.random() * 512;
    const isGold = v % 7 === 0;
    mColCtx.strokeStyle = isGold ? 'rgba(180, 142, 58, 0.07)' : 'rgba(42, 54, 88, 0.09)';
    mColCtx.lineWidth = isGold ? 1.0 : 1.5;
    mColCtx.beginPath();
    mColCtx.moveTo(px, py);
    for (let s = 0; s < 14; s++) {
      px += (Math.random() - 0.35) * 44;
      py += (Math.random() - 0.35) * 44;
      mColCtx.lineTo(px, py);
    }
    mColCtx.stroke();
  }

  // Subtle tile roughness variation (satin, low-glare obsidian)
  for (let tx = 0; tx < 4; tx++) {
    for (let ty = 0; ty < 4; ty++) {
      const lum = Math.floor(138 + Math.random() * 42);
      mRoughCtx.fillStyle = `rgba(${lum},${lum},${lum},0.48)`;
      mRoughCtx.fillRect(tx * 128 + 2, ty * 128 + 2, 124, 124);
    }
  }

  const marbleColor = new THREE.CanvasTexture(mColC);
  marbleColor.colorSpace = THREE.SRGBColorSpace;
  marbleColor.wrapS = marbleColor.wrapT = THREE.RepeatWrapping;
  marbleColor.repeat.set(16, 28);
  marbleColor.anisotropy = aniso;

  const marbleRoughness = new THREE.CanvasTexture(mRoughC);
  marbleRoughness.wrapS = marbleRoughness.wrapT = THREE.RepeatWrapping;
  marbleRoughness.repeat.set(16, 28);
  marbleRoughness.anisotropy = aniso;

  // 3. Soft Radial Glow Sprite (particles & sparks)
  const [glC, glCtx] = makeCanvas(128, 128);
  const glGrad = glCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  glGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  glGrad.addColorStop(0.22, 'rgba(255, 240, 200, 0.92)');
  glGrad.addColorStop(0.55, 'rgba(255, 200, 100, 0.25)');
  glGrad.addColorStop(1, 'rgba(255, 180, 60, 0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(glC);
  glowSprite.colorSpace = THREE.SRGBColorSpace;

  // 4. Soft Firework Smoke Puff
  const [smC, smCtx] = makeCanvas(128, 128);
  const smGrad = smCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  smGrad.addColorStop(0, 'rgba(180, 185, 210, 0.34)');
  smGrad.addColorStop(0.5, 'rgba(110, 120, 150, 0.14)');
  smGrad.addColorStop(1, 'rgba(40, 45, 70, 0)');
  smCtx.fillStyle = smGrad;
  smCtx.fillRect(0, 0, 128, 128);
  const smokeSprite = new THREE.CanvasTexture(smC);
  smokeSprite.colorSpace = THREE.SRGBColorSpace;

  // 5. Contact Shadow Radial Texture
  const [csC, csCtx] = makeCanvas(256, 256);
  const csGrad = csCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
  csGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  csGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.34)');
  csGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(csC);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 6. Royal Antique Mechanical Clock Dial (high-resolution guilloché enamel & gold)
  const [cdC, cdCtx] = makeCanvas(1536, 1536);
  const cx = 768;
  const cy = 768;

  // Deep midnight-navy & smoked-charcoal enamel base with warm center vignette
  const dialBg = cdCtx.createRadialGradient(cx, cy, 40, cx, cy, 760);
  dialBg.addColorStop(0, '#171f36');
  dialBg.addColorStop(0.45, '#0c1122');
  dialBg.addColorStop(0.8, '#070a15');
  dialBg.addColorStop(1, '#04060d');
  cdCtx.fillStyle = dialBg;
  cdCtx.beginPath();
  cdCtx.arc(cx, cy, 764, 0, Math.PI * 2);
  cdCtx.fill();

  // Subtle sunburst engine-turned guilloché engraving in inner medallion
  cdCtx.save();
  cdCtx.strokeStyle = 'rgba(218, 178, 86, 0.08)';
  cdCtx.lineWidth = 2;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    cdCtx.beginPath();
    cdCtx.moveTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110);
    cdCtx.lineTo(cx + Math.cos(a) * 490, cy + Math.sin(a) * 490);
    cdCtx.stroke();
  }
  cdCtx.restore();

  // Antique satin gold chapter ring band behind Roman numerals
  const bandGrad = cdCtx.createRadialGradient(cx, cy, 495, cx, cy, 735);
  bandGrad.addColorStop(0, 'rgba(30, 26, 20, 0.96)');
  bandGrad.addColorStop(0.08, 'rgba(138, 102, 34, 0.32)');
  bandGrad.addColorStop(0.5, 'rgba(182, 140, 56, 0.24)');
  bandGrad.addColorStop(0.92, 'rgba(118, 86, 28, 0.34)');
  bandGrad.addColorStop(1, 'rgba(18, 14, 10, 0.98)');
  cdCtx.fillStyle = bandGrad;
  cdCtx.beginPath();
  cdCtx.arc(cx, cy, 736, 0, Math.PI * 2);
  cdCtx.arc(cx, cy, 495, 0, Math.PI * 2, true);
  cdCtx.fill();

  // Delicate concentric engraved brass rings
  const ringSpecs: [number, number, string][] = [
    [736, 8, 'rgba(232, 194, 104, 0.88)'],
    [714, 3.5, 'rgba(218, 178, 84, 0.72)'],
    [662, 3, 'rgba(218, 178, 84, 0.65)'],
    [504, 5, 'rgba(232, 194, 104, 0.85)'],
    [484, 2.5, 'rgba(196, 158, 68, 0.55)'],
    [352, 2.5, 'rgba(196, 158, 68, 0.42)'],
    [186, 2.5, 'rgba(218, 178, 84, 0.5)'],
  ];
  ringSpecs.forEach(([r, lw, col]) => {
    cdCtx.strokeStyle = col;
    cdCtx.lineWidth = lw;
    cdCtx.beginPath();
    cdCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cdCtx.stroke();
  });

  // Railroad minute track (60 crisp divisions + diamond quarter marks)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isQuarter = i % 15 === 0;
    const isHour = i % 5 === 0;
    const r0 = isHour ? 662 : 668;
    const r1 = 714;
    cdCtx.strokeStyle = isHour ? '#f4d686' : 'rgba(234, 198, 114, 0.62)';
    cdCtx.lineWidth = isQuarter ? 10 : isHour ? 7 : 3;
    cdCtx.beginPath();
    cdCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    cdCtx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    cdCtx.stroke();

    // Fine beaded outer pearl dot at each hour
    if (isHour) {
      cdCtx.fillStyle = '#f8e2a2';
      cdCtx.beginPath();
      cdCtx.arc(cx + Math.cos(a) * 725, cy + Math.sin(a) * 725, isQuarter ? 6.5 : 4.5, 0, Math.PI * 2);
      cdCtx.fill();
    }
  }

  // Ornate Roman numerals (sharp, bold, legible antique serif)
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  cdCtx.textAlign = 'center';
  cdCtx.textBaseline = 'middle';
  romans.forEach((num, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const nr = 584;
    const nx = cx + Math.cos(a) * nr;
    const ny = cy + Math.sin(a) * nr;
    cdCtx.save();
    cdCtx.translate(nx, ny);
    // Keep numerals subtly radial while keeping VI/V/VII comfortable to read upright
    const radialAngle = a + Math.PI / 2;
    cdCtx.rotate(i >= 4 && i <= 8 ? radialAngle + Math.PI : radialAngle);
    cdCtx.font = '700 86px Georgia, "Times New Roman", serif';
    // Deep engraved shadow + dark recessed outline for razor-sharp readability
    cdCtx.lineJoin = 'round';
    cdCtx.lineWidth = 5;
    cdCtx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
    cdCtx.strokeText(num, 0, 0);
    cdCtx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    cdCtx.fillText(num, 2, 4);
    cdCtx.fillStyle = '#f8e1a2';
    cdCtx.fillText(num, 0, 0);
    cdCtx.restore();
  });

  // Recessed dark skeleton opening behind visible rotating gears (upper center)
  cdCtx.fillStyle = 'rgba(4, 6, 12, 0.94)';
  cdCtx.strokeStyle = 'rgba(220, 180, 88, 0.80)';
  cdCtx.lineWidth = 4;
  cdCtx.beginPath();
  cdCtx.arc(cx, cy - 170, 152, 0, Math.PI * 2);
  cdCtx.fill();
  cdCtx.stroke();

  // Delicate engraved royal compass rose centered on pinion
  cdCtx.fillStyle = 'rgba(218, 178, 86, 0.34)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isCard = i % 3 === 0;
    const len = isCard ? 162 : 104;
    cdCtx.beginPath();
    cdCtx.moveTo(cx, cy);
    cdCtx.lineTo(cx + Math.cos(a - 0.12) * 42, cy + Math.sin(a - 0.12) * 42);
    cdCtx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    cdCtx.lineTo(cx + Math.cos(a + 0.12) * 42, cy + Math.sin(a + 0.12) * 42);
    cdCtx.closePath();
    cdCtx.fill();
  }

  // Helper to render evenly letter-spaced engraved horology text
  const drawTrackedText = (
    text: string,
    y: number,
    tracking: number,
    font: string,
    fillStyle: string | CanvasGradient
  ) => {
    cdCtx.save();
    cdCtx.font = font;
    cdCtx.textAlign = 'left';
    cdCtx.textBaseline = 'middle';
    const chars = Array.from(text);
    const widths = chars.map((ch) => cdCtx.measureText(ch).width);
    const totalW = widths.reduce((sum, w) => sum + w, 0) + tracking * Math.max(0, chars.length - 1);
    let x = cx - totalW / 2;

    // Pass 1: dark recessed engraving groove
    cdCtx.lineJoin = 'round';
    cdCtx.lineWidth = 4;
    cdCtx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
    cdCtx.fillStyle = 'rgba(0, 0, 0, 0.76)';
    chars.forEach((ch, idx) => {
      cdCtx.strokeText(ch, x, y + 1);
      cdCtx.fillText(ch, x + 1, y + 3);
      x += widths[idx] + tracking;
    });

    // Pass 2: luminous satin vintage gold inlay
    x = cx - totalW / 2;
    cdCtx.fillStyle = fillStyle;
    chars.forEach((ch, idx) => {
      cdCtx.fillText(ch, x, y);
      x += widths[idx] + tracking;
    });
    cdCtx.restore();
  };

  // Delicate engraved gold rule + center diamond above "2027"
  cdCtx.strokeStyle = 'rgba(222, 184, 96, 0.62)';
  cdCtx.lineWidth = 2;
  cdCtx.beginPath();
  cdCtx.moveTo(cx - 118, cy + 206);
  cdCtx.lineTo(cx - 18, cy + 206);
  cdCtx.moveTo(cx + 18, cy + 206);
  cdCtx.lineTo(cx + 118, cy + 206);
  cdCtx.stroke();
  cdCtx.fillStyle = '#efd282';
  cdCtx.beginPath();
  cdCtx.moveTo(cx, cy + 199);
  cdCtx.lineTo(cx + 7, cy + 206);
  cdCtx.lineTo(cx, cy + 213);
  cdCtx.lineTo(cx - 7, cy + 206);
  cdCtx.closePath();
  cdCtx.fill();

  // Filigree scroll accents framing "2027" cleanly left & right
  cdCtx.strokeStyle = 'rgba(218, 178, 86, 0.56)';
  cdCtx.lineWidth = 2.6;
  [-1, 1].forEach((dir) => {
    cdCtx.beginPath();
    cdCtx.moveTo(cx + dir * 138, cy + 272);
    cdCtx.bezierCurveTo(
      cx + dir * 184,
      cy + 272,
      cx + dir * 198,
      cy + 240,
      cx + dir * 234,
      cy + 252
    );
    cdCtx.stroke();
    cdCtx.fillStyle = 'rgba(232, 194, 102, 0.78)';
    cdCtx.beginPath();
    cdCtx.arc(cx + dir * 238, cy + 253, 3.8, 0, Math.PI * 2);
    cdCtx.fill();
  });

  // Engraved metallic gold vertical sheen gradient for special "2027" title
  const yearGrad = cdCtx.createLinearGradient(0, cy + 226, 0, cy + 306);
  yearGrad.addColorStop(0, '#fae8b4');
  yearGrad.addColorStop(0.5, '#e8c468');
  yearGrad.addColorStop(1, '#c79a3a');

  drawTrackedText('2027', cy + 266, 12, '700 84px Georgia, "Times New Roman", serif', yearGrad);

  // Fine lower separator rule flanking a micro bead
  cdCtx.strokeStyle = 'rgba(216, 178, 90, 0.50)';
  cdCtx.lineWidth = 1.6;
  cdCtx.beginPath();
  cdCtx.moveTo(cx - 176, cy + 318);
  cdCtx.lineTo(cx - 12, cy + 318);
  cdCtx.moveTo(cx + 12, cy + 318);
  cdCtx.lineTo(cx + 176, cy + 318);
  cdCtx.stroke();
  cdCtx.fillStyle = 'rgba(240, 208, 122, 0.78)';
  cdCtx.beginPath();
  cdCtx.arc(cx, cy + 318, 3.2, 0, Math.PI * 2);
  cdCtx.fill();

  // Special engraved subtitle neatly centered in lower antique dial
  drawTrackedText(
    'THE YEAR OF NEW BEGINNINGS',
    cy + 350,
    2.6,
    '600 23px Georgia, "Times New Roman", serif',
    '#f2d68a'
  );

  const clockDial = new THREE.CanvasTexture(cdC);
  clockDial.colorSpace = THREE.SRGBColorSpace;
  clockDial.anisotropy = aniso;

  // 7. Wax Seal Relief Texture
  const [wsC, wsCtx] = makeCanvas(256, 256);
  const wGrad = wsCtx.createRadialGradient(110, 100, 10, 128, 128, 120);
  wGrad.addColorStop(0, '#f7d982');
  wGrad.addColorStop(0.55, '#c4962c');
  wGrad.addColorStop(1, '#7a5812');
  wsCtx.fillStyle = wGrad;
  wsCtx.beginPath();
  wsCtx.arc(128, 128, 122, 0, Math.PI * 2);
  wsCtx.fill();
  wsCtx.strokeStyle = 'rgba(255, 244, 200, 0.7)';
  wsCtx.lineWidth = 4;
  wsCtx.beginPath();
  wsCtx.arc(128, 128, 96, 0, Math.PI * 2);
  wsCtx.stroke();
  wsCtx.fillStyle = '#5c3f0a';
  wsCtx.font = '700 46px Georgia, serif';
  wsCtx.textAlign = 'center';
  wsCtx.textBaseline = 'middle';
  wsCtx.fillText('27', 128, 130);
  const waxSeal = new THREE.CanvasTexture(wsC);
  waxSeal.colorSpace = THREE.SRGBColorSpace;
  waxSeal.anisotropy = aniso;

  // 8. Soft Horizon Gradient Sky Dome Texture
  const [skC, skCtx] = makeCanvas(32, 256);
  const skGrad = skCtx.createLinearGradient(0, 0, 0, 256);
  skGrad.addColorStop(0, '#04050c');
  skGrad.addColorStop(0.45, '#090e22');
  skGrad.addColorStop(0.75, '#171936');
  skGrad.addColorStop(1, '#080912');
  skCtx.fillStyle = skGrad;
  skCtx.fillRect(0, 0, 32, 256);
  const skyBackdrop = new THREE.CanvasTexture(skC);
  skyBackdrop.colorSpace = THREE.SRGBColorSpace;

  return {
    goldColor,
    goldRoughness,
    goldBump,
    marbleColor,
    marbleRoughness,
    glowSprite,
    smokeSprite,
    contactShadow,
    clockDial,
    waxSeal,
    skyBackdrop,
    dispose: () => {
      goldColor.dispose();
      goldRoughness.dispose();
      goldBump.dispose();
      marbleColor.dispose();
      marbleRoughness.dispose();
      glowSprite.dispose();
      smokeSprite.dispose();
      contactShadow.dispose();
      clockDial.dispose();
      waxSeal.dispose();
      skyBackdrop.dispose();
    },
  };
}
