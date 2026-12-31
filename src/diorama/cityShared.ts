import * as THREE from 'three';
import { sculptGeometry } from './dioramaArt';

/**
 * Shared builders reused identically by BOTH ProjectCityIsland AND ExperienceIsland
 * so the two giant hub islands look & behave like ONE unified system.
 */

/** Builds a wide organic rounded-oval giant island base with layered rock skirt. */
export function buildGiantCityBase(rx = 23.5, rz = 15.2, depth = 3.2): {
  sideGeo: THREE.BufferGeometry;
  topGeo: THREE.BufferGeometry;
} {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.55, -depth),
    new THREE.Vector2(0.76, -depth * 0.72),
    new THREE.Vector2(0.92, -depth * 0.42),
    new THREE.Vector2(1.0, -depth * 0.12),
    new THREE.Vector2(1.01, 0),
  ];
  const sideGeo = new THREE.LatheGeometry(pts, 48);
  sideGeo.scale(rx, 1, rz);
  sculptGeometry(sideGeo, 0.025, 0.15, 7.1);

  const topGeo = new THREE.CylinderGeometry(1, 1, 0.24, 48);
  topGeo.translate(0, -0.1, 0);
  topGeo.scale(rx * 0.99, 1, rz * 0.99);
  topGeo.computeVertexNormals();
  return { sideGeo, topGeo };
}

/** Procedural crisp painted signboard texture with auto-fit font so long names never clip. */
export function makeSignTexture(text: string, accent: string, bg = '#1E1815'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
  ctx.fillStyle = '#EFE6D2';
  let fontSize = 54;
  ctx.font = `bold ${fontSize}px Georgia, serif`;
  const maxWidth = c.width - 56;
  while (fontSize > 28 && ctx.measureText(text).width > maxWidth) {
    fontSize -= 2;
    ctx.font = `bold ${fontSize}px Georgia, serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural painted parking apron texture ("P"). */
export function makeParkingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2B2521';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#EFE6D2';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 108, 108);
  ctx.fillStyle = '#F7C843';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
