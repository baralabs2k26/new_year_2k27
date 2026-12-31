import * as THREE from 'three';
import type { MaterialLibrary } from './materials';

/**
 * Decorative environmental props unique to each of the 8 quote chapters
 * (placed safely outside the central walkway).
 */
export function buildQuoteAtmosphereProps(
  quoteIdx: number,
  accentColor: number,
  mats: MaterialLibrary
): THREE.Group {
  const g = new THREE.Group();
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.68,
    roughness: 0.38,
    metalness: 0.25,
  });

  if (quoteIdx === 0 || quoteIdx === 2) {
    // Floating orbital rings & diamond prisms
    [-5.8, 5.8].forEach((sx, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.035, 8, 32), mats.brushedGold);
      ring.position.set(sx, 3.6 + i * 0.4, -2.5);
      ring.rotation.set(0.6, 0.4, 0.2);
      g.add(ring);

      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), accentMat);
      prism.position.set(sx, 3.6 + i * 0.4, -2.5);
      g.add(prism);
    });
  } else if (quoteIdx === 1 || quoteIdx === 3) {
    // Hanging warm festival lanterns along upper flanks
    [-5.4, -3.9, 3.9, 5.4].forEach((lx, i) => {
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 12, 10),
        accentMat
      );
      lantern.scale.set(0.88, 1.28, 0.88);
      lantern.position.set(lx, 4.4 + (i % 2) * 0.85, -3 + (i % 2) * 1.4);
      g.add(lantern);
    });
  } else if (quoteIdx === 4) {
    // Serene stacked zen stone cairns with glowing jade seams
    [-6.2, 6.2].forEach((sx) => {
      [0.42, 0.28, 0.18].forEach((r, idx) => {
        const stone = new THREE.Mesh(
          new THREE.SphereGeometry(r, 12, 10),
          idx === 1 ? accentMat : mats.obsidianStone
        );
        stone.scale.set(1.25, 0.52, 1.1);
        stone.position.set(sx, 0.22 + idx * 0.36, -2.2);
        g.add(stone);
      });
    });
  } else if (quoteIdx === 5) {
    // Sculpted twilight ribbon arches flanking side
    [-6.0, 6.0].forEach((sx) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0, -2),
        new THREE.Vector3(sx * 0.9, 2.8, -3.4),
        new THREE.Vector3(sx * 1.05, 5.2, -1.6),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.055, 8, false), accentMat));
    });
  } else {
    // Ascending gilded celebration pillars for Chapters 7 & 8
    [-6.2, 6.2].forEach((sx) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.6, 0.45), mats.obsidianStone);
      pillar.position.set(sx, 1.3, -2.8);
      g.add(pillar);
      const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.polishedGold);
      topStar.position.set(sx, 3.0, -2.8);
      g.add(topStar);
    });
  }

  return g;
}
