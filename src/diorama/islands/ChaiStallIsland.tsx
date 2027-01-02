import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  getCachedBikeGltf,
  instantiateCompactIslandBike,
  loadBikeGltf,
  type LoadedBikeRig,
} from '../bikeModelLoader';
import {
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
  mulberry32,
} from '../dioramaArt';

export type ChaiInteractTarget =
  | 'seat'
  | 'kettle'
  | 'radio'
  | 'postbox'
  | 'jar'
  | 'bike'
  | 'dog';

export const CHAI_HOVER_LABELS: Record<ChaiInteractTarget, string> = {
  seat: 'Your seat · Sit & chat',
  kettle: 'Kettle · Whistle & steam',
  radio: 'Radio · Soft tune on/off',
  postbox: 'Postbox · Copy email',
  jar: 'Biscuit jar · Pop a biscuit',
  bike: 'Bike · Honk horn',
  dog: 'Dog · Pet to wag tail',
};

interface ChaiStallIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  isActive: boolean;
  reducedMotion: boolean;
  bikeColorHex: string;
  seated: boolean;
  pourTriggerCount: number;
  kettlePulseCount: number;
  radioOn: boolean;
  jarPulseCount: number;
  dogWagCount: number;
  bikeHornCount: number;
  deliveredPulseCount: number;
  inOrbitEnding: boolean;
  hoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onInteract: (target: ChaiInteractTarget) => void;
}

/* ---------- Hand-painted procedural canvas textures ---------- */

function createRedSoilTexture(): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(9104);

  const g = ctx.createRadialGradient(s * 0.5, s * 0.5, 45, s * 0.5, s * 0.5, s * 0.56);
  g.addColorStop(0, '#9B5436');
  g.addColorStop(0.65, '#7F3F26');
  g.addColorStop(1, '#582B1B');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 360; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 6 + rand() * 24;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(176, 102, 62, 0.1)' : 'rgba(62, 28, 18, 0.12)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 180; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 1.0 + rand() * 1.9;
    ctx.fillStyle = rand() > 0.25 ? 'rgba(195, 157, 120, 0.45)' : 'rgba(78, 122, 88, 0.45)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodGrainTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(4112);

  ctx.fillStyle = '#8C5832';
  ctx.fillRect(0, 0, w, h);

  for (let p = 0; p < 4; p++) {
    const py = p * 64;
    ctx.fillStyle = p % 2 === 0 ? '#976138' : '#83512E';
    ctx.fillRect(0, py + 2, w, 60);
    ctx.fillStyle = '#4B2B17';
    ctx.fillRect(0, py, w, 3);
    for (let i = 0; i < 24; i++) {
      const y = py + 5 + rand() * 54;
      ctx.strokeStyle = rand() > 0.45 ? 'rgba(65, 36, 18, 0.35)' : 'rgba(204, 146, 88, 0.22)';
      ctx.lineWidth = 1 + rand() * 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + (rand() - 0.5) * 6, w * 0.7, y + (rand() - 0.5) * 6, w, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createThatchTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(7733);

  ctx.fillStyle = '#B88D48';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 950; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 18 + rand() * 44;
    ctx.strokeStyle = rand() > 0.45 ? '#D4AA5A' : rand() > 0.25 ? '#916A2E' : '#6B4B1E';
    ctx.lineWidth = 1.6 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 14, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignboardTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#7C231B';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#EFE6D2';
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = '#F7C843';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  [
    [54, 54],
    [w - 54, 54],
    [54, h - 54],
    [w - 54, h - 54],
  ].forEach(([dx, dy]) => {
    ctx.fillStyle = '#F7C843';
    ctx.beginPath();
    ctx.arc(dx, dy, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.font = 'bold 108px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#2B0D09';
  ctx.strokeText('Chai and a chat', w / 2, h / 2 + 4);
  ctx.fillStyle = '#FFD966';
  ctx.fillText('Chai and a chat', w / 2, h / 2 + 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createYourSeatTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(21, 17, 15, 0.92)';
  ctx.fillRect(10, 14, w - 20, h - 28);
  ctx.strokeStyle = '#F7C843';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 14, w - 20, h - 28);
  ctx.font = 'bold 74px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFD966';
  ctx.fillText('Your seat', w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRadioFaceTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3E8C84';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#EFE6D2';
  ctx.fillRect(14, 14, 128, 100);
  ctx.strokeStyle = '#2B2420';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(22, 24 + i * 11);
    ctx.lineTo(134, 24 + i * 11);
    ctx.stroke();
  }
  ctx.fillStyle = '#1D1815';
  ctx.fillRect(156, 20, 86, 36);
  ctx.fillStyle = '#F7C843';
  ctx.fillRect(184, 24, 5, 28);
  ctx.fillStyle = '#D9B25F';
  ctx.beginPath();
  ctx.arc(178, 86, 18, 0, Math.PI * 2);
  ctx.arc(224, 86, 14, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------- Geometry merge helpers ---------- */

function colorize(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const non = g.index ? g.toNonIndexed() : g.clone();
  if (!non.attributes.normal) non.computeVertexNormals();
  for (const attr of Object.keys(non.attributes)) {
    if (attr !== 'position' && attr !== 'normal') non.deleteAttribute(attr);
  }
  const col = new THREE.Color(hex);
  const count = non.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  non.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.dispose();
  return non;
}

function addPart(
  list: THREE.BufferGeometry[],
  g: THREE.BufferGeometry,
  hex: string,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  list.push(colorize(g, hex));
}

function keepTextured(g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const non = g.index ? g.toNonIndexed() : g.clone();
  if (!non.attributes.normal) non.computeVertexNormals();
  if (rx) non.rotateX(rx);
  if (ry) non.rotateY(ry);
  if (rz) non.rotateZ(rz);
  non.translate(x, y, z);
  g.dispose();
  return non;
}

function buildStaticChaiGeo() {
  const parts: THREE.BufferGeometry[] = [];
  const thatchParts: THREE.BufferGeometry[] = [];
  const woodParts: THREE.BufferGeometry[] = [];

  // Curved footpath joining stall front to main road edge
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const fx = THREE.MathUtils.lerp(0.2, 2.5, t);
    const fz = THREE.MathUtils.lerp(2.2, 4.7, t);
    const stone = new THREE.CylinderGeometry(0.75 + (i % 2) * 0.14, 0.85, 0.08, 9);
    stone.scale(1.25, 1, 0.85);
    addPart(parts, stone, i % 2 === 0 ? '#C7A984' : '#B89570', fx, 0.04, fz, 0, i * 0.4, 0);
  }

  // Edge boulders anchoring cliff rim
  [
    [-5.5, 0.3, -1.9, 1.35, 0.82, 1.0],
    [-4.8, 0.24, 2.2, 0.85, 0.62, 0.78],
    [5.2, 0.28, -1.6, 1.15, 0.78, 0.92],
    [4.6, 0.22, 2.6, 0.72, 0.48, 0.72],
    [-1.4, 0.18, -3.5, 1.1, 0.55, 0.8],
  ].forEach(([bx, by, bz, sx, sy, sz]) => {
    const b = new THREE.DodecahedronGeometry(0.62, 0);
    b.scale(sx, sy, sz);
    addPart(parts, b, '#654D3E', bx, by, bz);
  });

  // 4 Bamboo posts with node rings
  const postCoords: Array<[number, number, number]> = [
    [-2.15, 3.2, -1.3],
    [2.15, 3.2, -1.3],
    [-2.15, 2.85, 0.95],
    [2.15, 2.85, 0.95],
  ];
  postCoords.forEach(([px, h, pz]) => {
    addPart(parts, new THREE.CylinderGeometry(0.11, 0.13, h, 10), '#C6A35B', px, h / 2, pz);
    for (let ny = 0.55; ny < h - 0.2; ny += 0.62) {
      addPart(parts, new THREE.TorusGeometry(0.125, 0.022, 6, 12), '#8E6B32', px, ny, pz, Math.PI / 2, 0, 0);
    }
  });
  addPart(parts, new THREE.CylinderGeometry(0.085, 0.085, 4.95, 8), '#C29D54', 0, 2.88, 0.95, 0, 0, Math.PI / 2);
  addPart(parts, new THREE.CylinderGeometry(0.085, 0.085, 4.95, 8), '#B68F49', 0, 3.2, -1.3, 0, 0, Math.PI / 2);
  addPart(parts, new THREE.CylinderGeometry(0.08, 0.08, 2.9, 8), '#B68F49', -2.15, 3.04, -0.18, Math.PI / 2 + 0.14, 0, 0);
  addPart(parts, new THREE.CylinderGeometry(0.08, 0.08, 2.9, 8), '#B68F49', 2.15, 3.04, -0.18, Math.PI / 2 + 0.14, 0, 0);
  [-1, 1].forEach((s) => {
    addPart(parts, new THREE.CylinderGeometry(0.055, 0.055, 0.92, 7), '#A68341', s * 1.78, 2.48, 0.95, 0, 0, s * 0.78);
  });

  // Slatted warm bamboo back wall
  for (let i = 0; i < 16; i++) {
    const bx = -2.0 + i * 0.266;
    addPart(parts, new THREE.CylinderGeometry(0.068, 0.072, 2.15, 7), i % 2 === 0 ? '#A87C44' : '#966D3A', bx, 1.1, -1.28);
  }
  woodParts.push(keepTextured(new THREE.BoxGeometry(3.85, 0.09, 0.42), 0, 1.92, -1.04));

  // Layered thatched roof (3 stepped overhanging tiers + ridge pole!)
  thatchParts.push(keepTextured(new THREE.BoxGeometry(5.65, 0.34, 3.55), 0, 3.38, -0.14, 0.14, 0, 0));
  thatchParts.push(keepTextured(new THREE.BoxGeometry(5.05, 0.36, 2.7), 0, 3.74, -0.18, 0.14, 0, 0));
  thatchParts.push(keepTextured(new THREE.BoxGeometry(3.95, 0.32, 1.75), 0, 4.06, -0.22, 0.12, 0, 0));
  addPart(parts, new THREE.CylinderGeometry(0.11, 0.11, 4.5, 9), '#8F6A2E', 0, 4.24, -0.24, 0, 0, Math.PI / 2);
  // Straw fringe tucked behind signboard so "Chai and a chat" is 100% readable!
  for (let i = 0; i < 14; i++) {
    const sx = -2.6 + i * 0.4;
    if (Math.abs(sx) < 1.95) continue;
    addPart(parts, new THREE.ConeGeometry(0.24, 0.32, 6), i % 2 === 0 ? '#C79B4F' : '#A97F3A', sx, 3.04, 1.56, Math.PI, 0, 0);
  }

  // Signboard frame backing (mounted cleanly IN FRONT of roof eaves at z=1.74!)
  addPart(parts, new THREE.BoxGeometry(3.82, 0.88, 0.09), '#241B17', 0, 3.16, 1.72);

  // Wooden main counter with grain + lower plinth + vertical slats
  woodParts.push(keepTextured(new THREE.BoxGeometry(4.45, 0.16, 1.24), 0, 1.18, 0.38));
  woodParts.push(keepTextured(new THREE.BoxGeometry(4.15, 0.96, 0.98), 0, 0.62, 0.35));
  addPart(parts, new THREE.BoxGeometry(4.32, 0.14, 1.12), '#5A3620', 0, 0.08, 0.35);
  for (let i = -3; i <= 3; i++) {
    addPart(parts, new THREE.BoxGeometry(0.08, 0.88, 0.06), '#6A3F23', i * 0.58, 0.62, 0.85);
  }

  // Tea / sugar / ginger tins on rear shelf
  addPart(parts, new THREE.CylinderGeometry(0.16, 0.16, 0.28, 10), '#3E8C84', -1.55, 2.1, -1.04);
  addPart(parts, new THREE.CylinderGeometry(0.15, 0.15, 0.26, 10), '#E0452F', -1.16, 2.09, -1.04);
  addPart(parts, new THREE.CylinderGeometry(0.15, 0.15, 0.3, 10), '#F7C843', -0.78, 2.11, -1.04);

  // Aluminium milk can
  addPart(parts, new THREE.CylinderGeometry(0.28, 0.32, 0.64, 12), '#C4C8CA', 1.56, 0.4, -0.58);
  addPart(parts, new THREE.CylinderGeometry(0.18, 0.28, 0.18, 12), '#D8DCDE', 1.56, 0.81, -0.58);
  addPart(parts, new THREE.CylinderGeometry(0.21, 0.2, 0.1, 12), '#B0B5B8', 1.56, 0.94, -0.58);
  addPart(parts, new THREE.TorusGeometry(0.08, 0.02, 6, 10), '#8B9093', 1.24, 0.68, -0.58, 0, Math.PI / 2, 0);
  addPart(parts, new THREE.TorusGeometry(0.08, 0.02, 6, 10), '#8B9093', 1.88, 0.68, -0.58, 0, Math.PI / 2, 0);

  // Banana bunch hanging from right bamboo post
  addPart(parts, new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), '#6F502A', 1.98, 2.66, 0.95);
  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2;
    addPart(
      parts,
      new THREE.TorusGeometry(0.16, 0.046, 6, 10, Math.PI * 0.78),
      b % 2 === 0 ? '#F7C843' : '#E3B02F',
      1.98 + Math.cos(ba) * 0.09,
      2.38 - (b % 2) * 0.06,
      0.95 + Math.sin(ba) * 0.09,
      0,
      ba,
      -0.8,
    );
  }

  // Stove base + burner lugs
  addPart(parts, new THREE.BoxGeometry(0.76, 0.12, 0.68), '#2E3134', -1.08, 1.32, 0.28);
  addPart(parts, new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12), '#1E2022', -1.08, 1.4, 0.28);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    addPart(parts, new THREE.BoxGeometry(0.08, 0.08, 0.18), '#43464A', -1.08 + Math.cos(a) * 0.2, 1.42, 0.28 + Math.sin(a) * 0.2, 0, -a, 0);
  }

  // 6 glass tumblers neatly arranged on brass tray
  addPart(parts, new THREE.CylinderGeometry(0.56, 0.52, 0.04, 16), '#B98D46', 0.28, 1.28, 0.42);
  [
    [-0.14, 0.3], [0.14, 0.3], [0.42, 0.3],
    [-0.14, 0.54], [0.14, 0.54], [0.42, 0.54],
  ].forEach(([tx, tz]) => {
    addPart(parts, new THREE.CylinderGeometry(0.08, 0.065, 0.22, 10), '#DDE8E4', 0.28 + tx, 1.41, tz);
    addPart(parts, new THREE.CylinderGeometry(0.072, 0.072, 0.04, 10), '#D48A45', 0.28 + tx, 1.49, tz);
  });

  // Low wooden table in front of counter + avatar's tumbler
  woodParts.push(keepTextured(new THREE.BoxGeometry(1.52, 0.1, 0.9), 0.1, 0.72, 2.28));
  [
    [-0.52, 1.94], [0.72, 1.94], [-0.52, 2.62], [0.72, 2.62],
  ].forEach(([lx, lz]) => {
    addPart(parts, new THREE.CylinderGeometry(0.06, 0.05, 0.68, 8), '#6C4224', lx, 0.34, lz);
  });
  addPart(parts, new THREE.CylinderGeometry(0.075, 0.06, 0.2, 10), '#DDE8E4', -0.22, 0.87, 2.28);
  addPart(parts, new THREE.CylinderGeometry(0.066, 0.066, 0.035, 10), '#D48A45', -0.22, 0.94, 2.28);

  // Two turned wooden stools
  [-0.98, 1.18].forEach((sx) => {
    woodParts.push(keepTextured(new THREE.CylinderGeometry(0.36, 0.34, 0.09, 12), sx, 0.6, 2.34));
    for (let l = 0; l < 3; l++) {
      const la = (l / 3) * Math.PI * 2 + 0.3;
      addPart(
        parts,
        new THREE.CylinderGeometry(0.048, 0.042, 0.62, 7),
        '#694022',
        sx + Math.cos(la) * 0.2,
        0.3,
        2.34 + Math.sin(la) * 0.2,
        Math.sin(la) * 0.12,
        0,
        -Math.cos(la) * 0.12,
      );
    }
  });

  // Draped black wire along roof eaves + hanging bulb cords
  for (let i = 0; i < 4; i++) {
    const x = -1.6 + i * 1.06;
    addPart(parts, new THREE.CylinderGeometry(0.014, 0.014, 1.08, 6), '#1C1917', x + 0.53, 2.75, 1.38, 0, 0, Math.PI / 2);
  }
  [-1.6, -0.8, 0.0, 0.8, 1.6].forEach((bx) => {
    addPart(parts, new THREE.CylinderGeometry(0.014, 0.014, 0.28, 5), '#1C1917', bx, 2.61, 1.38);
  });

  // Street lamp on left side behind postbox
  addPart(parts, new THREE.CylinderGeometry(0.075, 0.12, 4.4, 8), '#2E3438', -3.65, 2.2, 1.05);
  addPart(parts, new THREE.BoxGeometry(0.18, 0.16, 0.18), '#434A50', -3.65, 4.35, 1.05);
  addPart(parts, new THREE.BoxGeometry(0.12, 0.1, 0.95), '#2E3438', -3.28, 4.38, 1.05, 0, Math.PI / 2, 0);
  addPart(parts, new THREE.ConeGeometry(0.28, 0.22, 10), '#24292C', -2.85, 4.24, 1.05);

  // Neem tree gnarled trunk & primary branches
  addPart(parts, new THREE.CylinderGeometry(0.28, 0.42, 2.9, 9), '#5A3F2B', -4.25, 1.45, -1.65, 0.06, 0, -0.08);
  addPart(parts, new THREE.CylinderGeometry(0.16, 0.24, 1.9, 8), '#5A3F2B', -3.55, 2.85, -1.35, 0.12, 0, -0.68);
  addPart(parts, new THREE.CylinderGeometry(0.15, 0.22, 1.85, 8), '#5A3F2B', -4.95, 2.75, -1.85, -0.08, 0, 0.62);
  addPart(parts, new THREE.CylinderGeometry(0.14, 0.2, 1.75, 8), '#5A3F2B', -4.15, 3.25, -2.25, -0.58, 0, 0.08);

  // Seven rolling hills silhouette behind the chai stall
  const hillSpecs: Array<[number, number, number, number, number, number, string]> = [
    [-6.2, 1.1, -4.6, 2.5, 2.1, 1.4, '#2A2322'],
    [-3.8, 1.65, -5.0, 2.4, 2.85, 1.5, '#332A27'],
    [-1.4, 1.35, -5.2, 2.6, 2.4, 1.4, '#2C2423'],
    [1.1, 1.9, -5.1, 2.7, 3.2, 1.6, '#372D29'],
    [3.5, 1.45, -4.9, 2.4, 2.55, 1.5, '#2E2624'],
    [5.8, 1.2, -4.6, 2.5, 2.2, 1.4, '#292221'],
    [0.0, 1.0, -4.4, 3.4, 1.8, 1.2, '#3D312C'],
  ];
  hillSpecs.forEach(([hx, hy, hz, sx, sy, sz, hex]) => {
    const h = new THREE.SphereGeometry(1, 14, 10);
    h.scale(sx, sy, sz);
    addPart(parts, h, hex, hx, hy, hz);
  });

  // Biscuit jar opaque contents & lids merged into static mesh (popping biscuit stays animated!)
  addPart(parts, new THREE.CylinderGeometry(0.095, 0.095, 0.24, 9), '#E3A44E', -0.48, 1.42, 0.12);
  addPart(parts, new THREE.CylinderGeometry(0.12, 0.12, 0.06, 9), '#D63229', -0.48, 1.67, 0.12);
  addPart(parts, new THREE.CylinderGeometry(0.08, 0.08, 0.18, 9), '#E3A44E', -0.14, 1.38, 0.16);
  addPart(parts, new THREE.CylinderGeometry(0.1, 0.1, 0.06, 9), '#F7C843', -0.14, 1.61, 0.16);

  // Merged static glass shells for both biscuit jars
  const jarGlass1 = keepTextured(new THREE.CylinderGeometry(0.13, 0.13, 0.38, 10), -0.48, 1.46, 0.12);
  const jarGlass2 = keepTextured(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 10), -0.14, 1.43, 0.16);

  // Merged single geometry for ALL 8 contact shadow discs (saves 7 draw calls!)
  const shadowDefs: Array<[number, number, number, number, number]> = [
    [0, -2.5, 0, 18.2, 15.6],
    [0, 0.02, 0.3, 5.4, 2.9],
    [-0.98, 0.02, 2.34, 1.3, 1.3],
    [1.18, 0.02, 2.34, 1.3, 1.3],
    [0.1, 0.02, 2.28, 2.0, 1.3],
    [-2.85, 0.02, 1.78, 1.1, 1.1],
    [-1.95, 0.02, 2.55, 1.2, 1.0],
    [3.4, 0.02, 0.55, 2.2, 1.2],
  ];
  const shadowGeos = shadowDefs.map(([cx, cy, cz, sx, sz]) => {
    const p = new THREE.PlaneGeometry(sx, sz);
    p.rotateX(-Math.PI / 2);
    p.translate(cx, cy, cz);
    return p.toNonIndexed();
  });

  // Merged single kettle geometry (body + spout + arched handle = 1 draw call!)
  const kettleParts: THREE.BufferGeometry[] = [];
  const kPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.2, 0.0),
    new THREE.Vector2(0.24, 0.12),
    new THREE.Vector2(0.21, 0.25),
    new THREE.Vector2(0.12, 0.32),
    new THREE.Vector2(0.14, 0.36),
    new THREE.Vector2(0.0, 0.39),
  ];
  addPart(kettleParts, new THREE.LatheGeometry(kPts, 16), '#E8B84B');
  addPart(kettleParts, new THREE.CylinderGeometry(0.032, 0.048, 0.24, 8), '#E8B84B', 0.23, 0.2, 0, 0, 0, -0.78);
  addPart(kettleParts, new THREE.TorusGeometry(0.19, 0.022, 6, 16, Math.PI), '#24201E', 0, 0.32, 0, 0, 0, 0);

  // Merged classic India red postbox (1 draw call!)
  const pbParts: THREE.BufferGeometry[] = [];
  addPart(pbParts, new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12), '#24201E', 0, 0.12, 0);
  addPart(pbParts, new THREE.CylinderGeometry(0.28, 0.28, 1.3, 14), '#D63229', 0, 0.85, 0);
  addPart(pbParts, new THREE.SphereGeometry(0.31, 14, 10), '#D63229', 0, 1.5, 0);
  addPart(pbParts, new THREE.BoxGeometry(0.28, 0.08, 0.04), '#24201E', 0, 1.16, 0.285);
  addPart(pbParts, new THREE.BoxGeometry(0.24, 0.2, 0.02), '#F7C843', 0, 0.94, 0.285);

  // Merged sleeping dog body + head + ears (1 draw call, tail separate for wag!)
  const dogParts: THREE.BufferGeometry[] = [];
  const dBody = new THREE.SphereGeometry(0.5, 12, 9);
  dBody.scale(0.72, 0.34, 0.5);
  addPart(dogParts, dBody, '#C68B4C', 0, 0.18, 0);
  const dHead = new THREE.SphereGeometry(0.5, 12, 9);
  dHead.scale(0.32, 0.26, 0.28);
  addPart(dogParts, dHead, '#C68B4C', 0.32, 0.24, 0.08);
  const earL = new THREE.SphereGeometry(0.5, 8, 6);
  earL.scale(0.12, 0.18, 0.08);
  addPart(dogParts, earL, '#24201E', 0.34, 0.2, 0.22);
  const earR = new THREE.SphereGeometry(0.5, 8, 6);
  earR.scale(0.12, 0.18, 0.08);
  addPart(dogParts, earR, '#24201E', 0.34, 0.2, -0.06);

  // Merged avatar torso/legs & head/hair/eyes (2 draw calls total for torso + animated head!)
  const avTorsoParts: THREE.BufferGeometry[] = [];
  addPart(avTorsoParts, new THREE.BoxGeometry(0.38, 0.16, 0.46), '#24201E', 0, 0.08, 0.24);
  addPart(avTorsoParts, new THREE.BoxGeometry(0.42, 0.56, 0.28), '#3E8C84', 0, 0.42, 0);
  addPart(avTorsoParts, new THREE.CylinderGeometry(0.1, 0.12, 0.08, 8), '#EFE6D2', 0, 0.72, 0);

  const avHeadParts: THREE.BufferGeometry[] = [];
  const headSp = new THREE.SphereGeometry(0.2, 12, 10);
  headSp.scale(0.95, 0.96, 0.92);
  addPart(avHeadParts, headSp, '#E6B995');
  const hairCap = new THREE.SphereGeometry(0.215, 12, 10);
  hairCap.scale(1.0, 0.74, 0.98);
  addPart(avHeadParts, hairCap, '#1F1714', 0, 0.07, -0.03);
  const ponytail = new THREE.SphereGeometry(0.11, 10, 8);
  ponytail.scale(0.85, 1.35, 0.85);
  addPart(avHeadParts, ponytail, '#1F1714', 0, -0.06, -0.2);
  addPart(avHeadParts, new THREE.SphereGeometry(0.025, 6, 6), '#1F1714', -0.065, -0.01, 0.17);
  addPart(avHeadParts, new THREE.SphereGeometry(0.025, 6, 6), '#1F1714', 0.065, -0.01, 0.17);

  // Merged second tumbler (glass + chai fill = 1 draw call!)
  const tum2Parts: THREE.BufferGeometry[] = [];
  addPart(tum2Parts, new THREE.CylinderGeometry(0.075, 0.06, 0.2, 10), '#DDE8E4', 0, 0.1, 0);
  addPart(tum2Parts, new THREE.CylinderGeometry(0.068, 0.068, 0.04, 10), '#D48A45', 0, 0.17, 0);

  // Merged Neem tree canopy
  const leafParts: THREE.BufferGeometry[] = [];
  [
    [-4.2, 4.15, -1.65, 1.35, 0.9],
    [-3.15, 3.85, -1.2, 1.05, 0.78],
    [-5.15, 3.7, -1.85, 1.1, 0.82],
    [-4.15, 4.65, -2.35, 1.25, 0.86],
    [-3.65, 4.5, -1.45, 0.95, 0.74],
    [-4.85, 4.25, -1.45, 0.92, 0.72],
  ].forEach(([x, y, z, rx, ry], i) => {
    const s = new THREE.DodecahedronGeometry(1, 0);
    s.scale(rx, ry, rx * 0.82);
    addPart(leafParts, s, i % 2 === 0 ? '#3E8C62' : '#2C6A4A', x, y, z);
  });

  const mergedColor = mergeGeometries(parts, false)!;
  const thatchGeo = mergeGeometries(thatchParts, false)!;
  const woodGeo = mergeGeometries(woodParts, false)!;
  const jarGlassGeo = mergeGeometries([jarGlass1, jarGlass2], false)!;
  const shadowsGeo = mergeGeometries(shadowGeos, false)!;
  const kettleGeo = mergeGeometries(kettleParts, false)!;
  const postboxGeo = mergeGeometries(pbParts, false)!;
  const dogGeo = mergeGeometries(dogParts, false)!;
  const avTorsoGeo = mergeGeometries(avTorsoParts, false)!;
  const avHeadGeo = mergeGeometries(avHeadParts, false)!;
  const tum2Geo = mergeGeometries(tum2Parts, false)!;
  const leafClusterGeo = mergeGeometries(leafParts, false)!;

  [
    ...parts, ...thatchParts, ...woodParts, jarGlass1, jarGlass2,
    ...shadowGeos, ...kettleParts, ...pbParts, ...dogParts,
    ...avTorsoParts, ...avHeadParts, ...tum2Parts, ...leafParts,
  ].forEach((g) => g.dispose());

  return {
    mergedColor,
    thatchGeo,
    woodGeo,
    jarGlassGeo,
    shadowsGeo,
    kettleGeo,
    postboxGeo,
    dogGeo,
    avTorsoGeo,
    avHeadGeo,
    tum2Geo,
    leafClusterGeo,
  };
}

/* ---------- Main Chai Stall Island Component ---------- */

export const ChaiStallIsland = memo(function ChaiStallIsland({
  position,
  isMobile,
  isActive,
  reducedMotion,
  bikeColorHex,
  seated,
  pourTriggerCount,
  kettlePulseCount,
  radioOn,
  jarPulseCount,
  dogWagCount,
  bikeHornCount,
  deliveredPulseCount,
  inOrbitEnding,
  hoverLabelRef,
  onInteract,
}: ChaiStallIslandProps) {
  const [hovered, setHovered] = useState<ChaiInteractTarget | null>(null);

  const bulbsInstRef = useRef<THREE.InstancedMesh>(null);
  const bulbGlowsInstRef = useRef<THREE.InstancedMesh>(null);
  const steamInstRef = useRef<THREE.InstancedMesh>(null);
  const arrivalStartRef = useRef<number | null>(null);
  const avatarGroupRef = useRef<THREE.Group>(null);
  const avatarHeadRef = useRef<THREE.Mesh>(null);
  const avatarArmRef = useRef<THREE.Group>(null);
  const waveUntilRef = useRef(0);
  const thumbsUntilRef = useRef(0);
  const kettleGroupRef = useRef<THREE.Group>(null);
  const kettleWhistleRef = useRef(0);
  const pourStreamRef = useRef<THREE.Mesh>(null);
  const pourTimerRef = useRef(0);
  const secondTumblerRef = useRef<THREE.Mesh>(null);
  const seatGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const seatLabelRef = useRef<THREE.Mesh>(null);
  const biscuitRef = useRef<THREE.Mesh>(null);
  const biscuitTimerRef = useRef(0);
  const radioNoteRef = useRef<THREE.Mesh>(null);
  const radioGroupRef = useRef<THREE.Group>(null);
  const dogTailRef = useRef<THREE.Group>(null);
  const dogWagTimerRef = useRef(0);
  const bikeGroupRef = useRef<THREE.Group>(null);
  const bikeHornTimerRef = useRef(0);
  const canopyGroupRef = useRef<THREE.Group>(null);
  const mothsRef = useRef<THREE.InstancedMesh>(null);
  const orbitGroupRef = useRef<THREE.Group>(null);
  const indiaLightsRef = useRef<THREE.InstancedMesh>(null);
  const stoveFlameRef = useRef<THREE.Mesh>(null);

  const prevPourRef = useRef(pourTriggerCount);
  const prevKettleRef = useRef(kettlePulseCount);
  const prevJarRef = useRef(jarPulseCount);
  const prevDogRef = useRef(dogWagCount);
  const prevHornRef = useRef(bikeHornCount);
  const prevDeliveredRef = useRef(deliveredPulseCount);

  const [bikeRig, setBikeRig] = useState<LoadedBikeRig | null>(() => {
    const cached = getCachedBikeGltf();
    if (!cached) return null;
    const rig = instantiateCompactIslandBike(cached, bikeColorHex);
    const box = new THREE.Box3().setFromObject(rig.root);
    const center = box.getCenter(new THREE.Vector3());
    rig.root.position.set(-center.x, -box.min.y, -center.z);
    return rig;
  });

  useEffect(() => {
    if (bikeRig) return;
    let alive = true;
    loadBikeGltf()
      .then((gltf) => {
        if (!alive) return;
        const rig = instantiateCompactIslandBike(gltf, bikeColorHex);
        const box = new THREE.Box3().setFromObject(rig.root);
        const center = box.getCenter(new THREE.Vector3());
        rig.root.position.set(-center.x, -box.min.y, -center.z);
        setBikeRig(rig);
      })
      .catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bikeRig?.paintMaterials.forEach((m) => m.color.set(bikeColorHex));
  }, [bikeColorHex, bikeRig]);

  useEffect(() => () => bikeRig?.dispose(), [bikeRig]);

  useEffect(() => {
    if (isActive) {
      arrivalStartRef.current = performance.now();
      waveUntilRef.current = performance.now() + 2600;
    } else {
      arrivalStartRef.current = null;
    }
  }, [isActive]);

  useEffect(() => {
    if (pourTriggerCount !== prevPourRef.current) {
      prevPourRef.current = pourTriggerCount;
      pourTimerRef.current = reducedMotion ? 0.01 : 1.35;
    }
  }, [pourTriggerCount, reducedMotion]);

  useEffect(() => {
    if (kettlePulseCount !== prevKettleRef.current) {
      prevKettleRef.current = kettlePulseCount;
      kettleWhistleRef.current = 1.4;
    }
  }, [kettlePulseCount]);

  useEffect(() => {
    if (jarPulseCount !== prevJarRef.current) {
      prevJarRef.current = jarPulseCount;
      biscuitTimerRef.current = 1.15;
    }
  }, [jarPulseCount]);

  useEffect(() => {
    if (dogWagCount !== prevDogRef.current) {
      prevDogRef.current = dogWagCount;
      dogWagTimerRef.current = 2.4;
    }
  }, [dogWagCount]);

  useEffect(() => {
    if (bikeHornCount !== prevHornRef.current) {
      prevHornRef.current = bikeHornCount;
      bikeHornTimerRef.current = 0.55;
    }
  }, [bikeHornCount]);

  useEffect(() => {
    if (deliveredPulseCount !== prevDeliveredRef.current) {
      prevDeliveredRef.current = deliveredPulseCount;
      thumbsUntilRef.current = performance.now() + 3400;
    }
  }, [deliveredPulseCount]);

  useEffect(() => {
    document.body.style.cursor = hovered && isActive ? 'pointer' : '';
    const el = hoverLabelRef?.current;
    if (el) {
      if (hovered && isActive) {
        el.textContent = CHAI_HOVER_LABELS[hovered];
        el.style.opacity = '1';
      } else {
        el.style.opacity = '0';
      }
    }
    return () => { document.body.style.cursor = ''; };
  }, [hovered, hoverLabelRef, isActive]);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const soilTex = useMemo(() => createRedSoilTexture(), []);
  const woodTex = useMemo(() => createWoodGrainTexture(), []);
  const thatchTex = useMemo(() => createThatchTexture(), []);
  const signTex = useMemo(() => createSignboardTexture(), []);
  const seatLabelTex = useMemo(() => createYourSeatTexture(), []);
  const radioFaceTex = useMemo(() => createRadioFaceTexture(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(7.2, 2.3, 94.7, isMobile ? 24 : 34), [isMobile]);
  const g = useMemo(() => buildStaticChaiGeo(), []);

  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sphereGeo = useMemo(() => new THREE.SphereGeometry(0.5, 12, 10), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.55, 0.06, 8, 24), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const mats = useMemo(
    () => ({
      side: new THREE.MeshToonMaterial({ map: strataTex, color: '#947864', gradientMap: ramp }),
      soil: new THREE.MeshToonMaterial({ map: soilTex, gradientMap: ramp }),
      staticCol: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }),
      vColHover: new THREE.MeshToonMaterial({ vertexColors: true, emissive: '#E8A42E', emissiveIntensity: 0.42, gradientMap: ramp }),
      wood: new THREE.MeshToonMaterial({ map: woodTex, gradientMap: ramp }),
      thatch: new THREE.MeshToonMaterial({ map: thatchTex, gradientMap: ramp }),
      sign: new THREE.MeshBasicMaterial({ map: signTex }),
      seatLabel: new THREE.MeshBasicMaterial({ map: seatLabelTex, transparent: true }),
      radioFace: new THREE.MeshBasicMaterial({ map: radioFaceTex }),
      glass: new THREE.MeshToonMaterial({ color: '#DCEBE6', transparent: true, opacity: 0.56, gradientMap: ramp }),
      biscuit: new THREE.MeshToonMaterial({ color: '#E3A44E', gradientMap: ramp }),
      dogFur: new THREE.MeshToonMaterial({ color: '#C68B4C', gradientMap: ramp }),
      skin: new THREE.MeshToonMaterial({ color: '#E6B995', gradientMap: ramp }),
      kurta: new THREE.MeshToonMaterial({ color: '#3E8C84', gradientMap: ramp }),
      shadow: new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.48, depthWrite: false }),
      glow: new THREE.MeshBasicMaterial({ map: glowTex, color: '#FFE08A', transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
      bulb: new THREE.MeshBasicMaterial({ color: '#FFE694' }),
      steam: new THREE.MeshBasicMaterial({ color: '#EFE6D2', transparent: true, opacity: 0.34, depthWrite: false }),
      moon: new THREE.MeshBasicMaterial({ color: '#FFF2C6' }),
      moth: new THREE.MeshBasicMaterial({ color: '#FFEBB0' }),
      townGold: new THREE.MeshBasicMaterial({ color: '#FFD86B' }),
      earth: new THREE.MeshToonMaterial({ color: '#142638', gradientMap: ramp }),
      earthRim: new THREE.MeshBasicMaterial({ color: '#45A9A0', transparent: true, opacity: 0.42 }),
      pour: new THREE.MeshBasicMaterial({ color: '#D98B3B', transparent: true, opacity: 0.92 }),
      flame: new THREE.MeshBasicMaterial({ color: '#FF9633', transparent: true, opacity: 0.85 }),
      seatGlow: new THREE.MeshBasicMaterial({ color: '#FFD966', transparent: true, opacity: 0.5 }),
      radioHover: new THREE.MeshToonMaterial({ color: '#FFE06B', emissive: '#F7C843', emissiveIntensity: 0.45, gradientMap: ramp }),
    }),
    [glowTex, radioFaceTex, ramp, seatLabelTex, shadowTex, signTex, soilTex, strataTex, thatchTex, woodTex],
  );

  useEffect(() => {
    if (!indiaLightsRef.current) return;
    const dummy = new THREE.Object3D();
    const dots: Array<[number, number, number, number]> = [
      [0.0, -0.8, 0.0, 1.4], [0.45, -1.1, 0.0, 1.25], [-0.62, -1.05, 0.0, 1.25],
      [-0.18, 0.35, 0.0, 1.15], [-0.85, -1.9, 0.0, 1.0], [0.25, -2.0, 0.0, 0.9],
      [-2.1, 0.9, 0.0, 1.5], [-1.55, 0.45, 0.0, 1.15], [-2.25, 2.15, 0.0, 1.15],
      [2.15, 1.35, 0.0, 1.45], [1.45, 0.55, 0.0, 1.0], [0.95, -0.15, 0.0, 0.95],
      [-1.1, 3.35, 0.0, 1.6], [-1.75, 2.85, 0.0, 1.05], [0.15, 2.95, 0.0, 1.1],
      [1.05, 2.5, 0.0, 0.95], [-0.6, 1.65, 0.0, 0.8], [0.35, 1.25, 0.0, 0.8],
    ];
    dots.forEach(([dx, dy, dz, s], i) => {
      dummy.position.set(dx, dy, dz);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      indiaLightsRef.current!.setMatrixAt(i, dummy.matrix);
    });
    indiaLightsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      Object.values(g).forEach((geo) => geo.dispose());
      boxGeo.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      ringGeo.dispose();
      planeGeo.dispose();
      soilTex.dispose();
      woodTex.dispose();
      thatchTex.dispose();
      signTex.dispose();
      seatLabelTex.dispose();
      radioFaceTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boxGeo, cylGeo, g, mats, planeGeo, radioFaceTex, ringGeo, seatLabelTex, signTex, soilTex, sphereGeo, thatchTex, woodTex]);

  const tmpDummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const bulbX = useMemo(() => [-1.6, -0.8, 0.0, 0.8, 1.6], []);

  useFrame((state, rawDelta) => {
    if (!isActive) return;

    const dt = Math.min(rawDelta, 0.05);
    const t = reducedMotion ? 0.5 : state.clock.elapsedTime;
    const now = performance.now();

    if (pourTimerRef.current > 0) pourTimerRef.current = Math.max(0, pourTimerRef.current - dt);
    if (kettleWhistleRef.current > 0) kettleWhistleRef.current = Math.max(0, kettleWhistleRef.current - dt);
    if (biscuitTimerRef.current > 0) biscuitTimerRef.current = Math.max(0, biscuitTimerRef.current - dt);
    if (dogWagTimerRef.current > 0) dogWagTimerRef.current = Math.max(0, dogWagTimerRef.current - dt);
    if (bikeHornTimerRef.current > 0) bikeHornTimerRef.current = Math.max(0, bikeHornTimerRef.current - dt);

    // 5 swaying bulbs light one by one over 0.8s (single InstancedMesh each = 2 draw calls!)
    const elapsedArr =
      reducedMotion || arrivalStartRef.current === null ? 2.0 : (now - arrivalStartRef.current) / 1000;
    if (bulbsInstRef.current && bulbGlowsInstRef.current) {
      bulbX.forEach((bx, i) => {
        const thresh = i * 0.16;
        const lit = THREE.MathUtils.clamp((elapsedArr - thresh) / 0.18, 0, 1);
        const sway = reducedMotion ? 0 : Math.sin(t * 1.4 + i * 0.9) * 0.04;
        tmpDummy.position.set(bx + sway, 2.45, 1.38);
        tmpDummy.rotation.set(0, 0, sway * 1.5);
        tmpDummy.scale.set(0.17, 0.2, 0.17);
        tmpDummy.updateMatrix();
        bulbsInstRef.current!.setMatrixAt(i, tmpDummy.matrix);
        tmpColor.set('#FFE694').multiplyScalar(0.28 + lit * 0.72);
        bulbsInstRef.current!.setColorAt(i, tmpColor);

        tmpDummy.scale.setScalar(lit * (1.28 + Math.sin(t * 2.1 + i) * 0.08));
        tmpDummy.updateMatrix();
        bulbGlowsInstRef.current!.setMatrixAt(i, tmpDummy.matrix);
      });
      bulbsInstRef.current.instanceMatrix.needsUpdate = true;
      if (bulbsInstRef.current.instanceColor) bulbsInstRef.current.instanceColor.needsUpdate = true;
      bulbGlowsInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (stoveFlameRef.current && !reducedMotion) {
      stoveFlameRef.current.scale.set(0.38 * (0.92 + Math.sin(t * 18) * 0.12), 0.08, 0.38);
    }

    // Brass kettle (whistle bounce + elevated chai pour toward 2nd tumbler!)
    const whistling = kettleWhistleRef.current > 0;
    if (kettleGroupRef.current) {
      if (pourTimerRef.current > 0.15) {
        kettleGroupRef.current.position.set(0.18, 2.04, 2.18);
        kettleGroupRef.current.rotation.z = -0.68;
      } else {
        kettleGroupRef.current.position.set(-1.08, 1.43 + (whistling ? Math.sin(t * 42) * 0.025 : 0), 0.28);
        kettleGroupRef.current.rotation.z = whistling ? Math.sin(t * 36) * 0.05 : 0;
      }
    }

    // Instanced steam curls above kettle (1 draw call!)
    if (steamInstRef.current) {
      for (let i = 0; i < 4; i++) {
        const spd = whistling ? 1.5 : 0.42;
        const p = (t * spd + i / 4) % 1;
        tmpDummy.position.set(
          -0.92 + Math.sin(t * 1.8 + i * 1.6) * 0.1,
          1.84 + p * (whistling ? 1.5 : 0.95),
          0.28 + Math.cos(t * 1.4 + i) * 0.08,
        );
        const s = (1 - p * 0.45) * (0.14 + p * (whistling ? 0.34 : 0.22));
        tmpDummy.scale.setScalar(s);
        tmpDummy.rotation.set(0, 0, 0);
        tmpDummy.updateMatrix();
        steamInstRef.current.setMatrixAt(i, tmpDummy.matrix);
      }
      steamInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (pourStreamRef.current) {
      pourStreamRef.current.visible = pourTimerRef.current > 0.15;
    }

    if (secondTumblerRef.current) {
      const show = seated || pourTimerRef.current > 0;
      secondTumblerRef.current.visible = show;
      if (show) {
        secondTumblerRef.current.scale.setScalar(
          THREE.MathUtils.lerp(secondTumblerRef.current.scale.x, 1, Math.min(1, dt * 8)),
        );
      }
    }

    if (seatGlowMatRef.current) {
      seatGlowMatRef.current.opacity = seated ? 0 : (hovered === 'seat' ? 0.85 : 0.42 + Math.sin(t * 3) * 0.16);
    }
    if (seatLabelRef.current) {
      seatLabelRef.current.visible = !seated;
      if (!seated && !reducedMotion) seatLabelRef.current.position.y = 1.15 + Math.sin(t * 2.4) * 0.06;
    }

    if (biscuitRef.current) {
      if (biscuitTimerRef.current > 0) {
        const p = 1 - biscuitTimerRef.current / 1.15;
        biscuitRef.current.visible = true;
        biscuitRef.current.position.y = 1.55 + Math.sin(p * Math.PI) * 0.72;
        biscuitRef.current.rotation.z = p * Math.PI * 2;
      } else {
        biscuitRef.current.visible = false;
      }
    }

    if (radioGroupRef.current) {
      radioGroupRef.current.scale.setScalar(radioOn && !reducedMotion ? 1 + Math.sin(t * 10) * 0.035 : 1);
    }
    if (radioNoteRef.current) {
      radioNoteRef.current.visible = radioOn;
      if (radioOn && !reducedMotion) radioNoteRef.current.position.y = 1.72 + ((t * 0.6) % 1) * 0.55;
    }

    if (canopyGroupRef.current && !reducedMotion) {
      canopyGroupRef.current.rotation.z = Math.sin(t * 0.85) * 0.022;
      canopyGroupRef.current.rotation.x = Math.cos(t * 0.65) * 0.015;
    }

    if (mothsRef.current && !reducedMotion) {
      const mCount = isMobile ? 4 : 7;
      for (let i = 0; i < mCount; i++) {
        const ang = t * (1.8 + (i % 3) * 0.45) + i * 1.1;
        const rad = 0.34 + (i % 3) * 0.14;
        tmpDummy.position.set(-2.85 + Math.cos(ang) * rad, 3.95 + Math.sin(t * 3.1 + i) * 0.18, 1.05 + Math.sin(ang) * rad);
        tmpDummy.scale.setScalar(0.055 + (i % 2) * 0.02);
        tmpDummy.rotation.set(0, -ang, Math.sin(t * 28 + i) * 0.5);
        tmpDummy.updateMatrix();
        mothsRef.current.setMatrixAt(i, tmpDummy.matrix);
      }
      mothsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (dogTailRef.current) {
      const speed = dogWagTimerRef.current > 0 ? 18 : 2.2;
      const amp = dogWagTimerRef.current > 0 ? 0.65 : 0.12;
      dogTailRef.current.rotation.y = reducedMotion ? 0 : Math.sin(t * speed) * amp;
    }

    if (bikeGroupRef.current) {
      bikeGroupRef.current.position.y =
        0.08 + (bikeHornTimerRef.current > 0 ? Math.sin(bikeHornTimerRef.current * 24) * 0.055 : 0);
    }

    if (avatarHeadRef.current && avatarArmRef.current && avatarGroupRef.current) {
      const waving = now < waveUntilRef.current;
      const thumbs = now < thumbsUntilRef.current;
      if (thumbs) {
        avatarHeadRef.current.rotation.x = -0.06;
        avatarArmRef.current.rotation.set(0.35, 0, -2.15);
      } else if (waving && !reducedMotion) {
        avatarHeadRef.current.rotation.x = -0.14;
        avatarArmRef.current.rotation.set(0, 0, -2.25 + Math.sin(t * 14) * 0.35);
      } else {
        const sip = reducedMotion ? 0 : Math.max(0, Math.sin(t * 0.85) - 0.55) * 1.8;
        avatarHeadRef.current.rotation.x = 0.04 + sip * 0.18;
        avatarArmRef.current.rotation.set(-0.35 - sip * 0.55, 0, -0.32);
      }
      avatarGroupRef.current.position.y = reducedMotion ? 0.62 : 0.62 + Math.sin(t * 2.0) * 0.015;
    }

    if (orbitGroupRef.current) {
      const targetS = inOrbitEnding ? 1.12 : 0.7;
      orbitGroupRef.current.scale.setScalar(
        THREE.MathUtils.damp(orbitGroupRef.current.scale.x, targetS, 3.2, dt),
      );
    }
  });

  const makeHandlers = (target: ChaiInteractTarget) => ({
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHovered(target);
    },
    onPointerOut: () => setHovered((cur) => (cur === target ? null : cur)),
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onInteract(target);
    },
  });

  return (
    <group position={position} name="island-chai-stall">
      {/* 1.6x rock base + red soil + merged contact shadows (3 draw calls) */}
      <mesh geometry={baseGeo.sideGeo} material={mats.side} />
      <mesh geometry={baseGeo.topGeo} material={mats.soil} />
      <mesh geometry={g.shadowsGeo} material={mats.shadow} />

      {/* Merged static stall geometry (3 draw calls: vertex-color + wood + thatch) */}
      <mesh geometry={g.mergedColor} material={mats.staticCol} />
      <mesh geometry={g.woodGeo} material={mats.wood} />
      <mesh geometry={g.thatchGeo} material={mats.thatch} />

      {/* Signboard "Chai and a chat" mounted cleanly IN FRONT of eaves (100% readable!) */}
      <mesh position={[0, 3.16, 1.78]} scale={[3.7, 0.8, 1]} geometry={planeGeo} material={mats.sign} />

      {/* 5 Swaying Edison Bulbs + Glow Halos (2 instanced draw calls total!) */}
      <instancedMesh ref={bulbsInstRef} args={[sphereGeo, mats.bulb, 5]} />
      <instancedMesh ref={bulbGlowsInstRef} args={[planeGeo, mats.glow, 5]} />

      {/* Stove warm flame */}
      <mesh ref={stoveFlameRef} position={[-1.08, 1.44, 0.28]} scale={[0.38, 0.08, 0.38]} geometry={sphereGeo} material={mats.flame} />

      {/* INTERACTIVE 1: Brass Kettle (merged 1 draw call!) */}
      <group ref={kettleGroupRef} position={[-1.08, 1.43, 0.28]} name="chai-kettle" {...makeHandlers('kettle')}>
        <mesh geometry={g.kettleGeo} material={hovered === 'kettle' ? mats.vColHover : mats.staticCol} />
      </group>

      {/* Instanced steam puffs (1 draw call!) */}
      <instancedMesh ref={steamInstRef} args={[sphereGeo, mats.steam, 4]} />

      {/* Golden chai pouring stream */}
      <mesh ref={pourStreamRef} visible={false} position={[0.46, 1.38, 2.28]} scale={[0.05, 1.02, 0.05]} geometry={cylGeo} material={mats.pour} />

      {/* INTERACTIVE 2: Small Retro Radio */}
      <group ref={radioGroupRef} position={[1.38, 1.44, 0.28]} rotation={[0, -0.25, 0]} name="chai-radio" {...makeHandlers('radio')}>
        <mesh scale={[0.68, 0.36, 0.3]} geometry={boxGeo} material={hovered === 'radio' ? mats.radioHover : mats.kurta} />
        <mesh position={[0, 0, 0.155]} scale={[0.62, 0.3, 1]} geometry={planeGeo} material={mats.radioFace} />
      </group>
      <mesh ref={radioNoteRef} visible={false} position={[1.38, 1.85, 0.28]} scale={[0.14, 0.14, 0.14]} geometry={sphereGeo} material={mats.moon} />

      {/* INTERACTIVE 3: Biscuit Jars (merged glass = 1 draw call!) + popping biscuit */}
      <mesh geometry={g.jarGlassGeo} material={mats.glass} {...makeHandlers('jar')} />
      <mesh ref={biscuitRef} visible={false} position={[-0.48, 1.65, 0.12]} scale={[0.22, 0.06, 0.18]} geometry={cylGeo} material={mats.biscuit} />

      {/* Seated Avatar (looks up & waves on arrival, sips, thumbs up on Delivered!) */}
      <group ref={avatarGroupRef} position={[-0.98, 0.62, 2.34]} rotation={[0, 0.42, 0]} name="chai-avatar">
        <mesh geometry={g.avTorsoGeo} material={mats.staticCol} />
        <mesh ref={avatarHeadRef} position={[0, 0.9, 0]} geometry={g.avHeadGeo} material={mats.staticCol} />
        <group ref={avatarArmRef} position={[0.26, 0.56, 0.06]}>
          <mesh position={[0, -0.18, 0]} scale={[0.12, 0.42, 0.12]} geometry={cylGeo} material={mats.kurta} />
          <mesh position={[0, -0.38, 0.04]} scale={[0.12, 0.12, 0.12]} geometry={sphereGeo} material={mats.skin} />
        </group>
      </group>

      {/* INTERACTIVE 4: "Your seat" stool glow + floating label */}
      <group position={[1.18, 0.62, 2.34]} name="chai-your-seat" {...makeHandlers('seat')}>
        <mesh position={[0, 0.2, 0]} visible={false}>
          <cylinderGeometry args={[0.75, 0.75, 1.35, 10]} />
          <meshBasicMaterial />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} scale={[0.78, 0.78, 1]} geometry={ringGeo}>
          <meshBasicMaterial ref={seatGlowMatRef} color="#FFD966" transparent opacity={0.5} />
        </mesh>
        <mesh ref={seatLabelRef} position={[0, 1.15, 0]} scale={[1.38, 0.42, 1]} geometry={planeGeo} material={mats.seatLabel} />
      </group>

      {/* Second glass tumbler (appears when seated or poured — 1 draw call!) */}
      <mesh ref={secondTumblerRef} visible={false} position={[0.46, 0.77, 2.28]} scale={0.01} geometry={g.tum2Geo} material={mats.staticCol} />

      {/* INTERACTIVE 5: Classic Red India Postbox (1 draw call!) */}
      <mesh
        position={[-2.85, 0.04, 1.78]}
        name="chai-postbox"
        geometry={g.postboxGeo}
        material={hovered === 'postbox' ? mats.vColHover : mats.staticCol}
        {...makeHandlers('postbox')}
      />

      {/* INTERACTIVE 6: Sleeping Dog curled by street lamp (body 1 call + wagging tail!) */}
      <group position={[-1.95, 0.06, 2.55]} rotation={[0, 0.55, 0]} name="chai-dog" {...makeHandlers('dog')}>
        <mesh geometry={g.dogGeo} material={hovered === 'dog' ? mats.vColHover : mats.staticCol} />
        <group ref={dogTailRef} position={[-0.36, 0.22, -0.05]}>
          <mesh position={[-0.14, 0.08, 0]} rotation={[0, 0, 0.85]} scale={[0.09, 0.32, 0.09]} geometry={cylGeo} material={mats.dogFur} />
        </group>
      </group>

      {/* Street lamp glow + instanced moths */}
      <mesh position={[-2.85, 3.85, 1.05]} scale={[2.4, 2.4, 1]} geometry={planeGeo} material={mats.glow} />
      <instancedMesh ref={mothsRef} args={[boxGeo, mats.moth, isMobile ? 4 : 7]} />

      {/* Swaying Neem tree canopy */}
      <group ref={canopyGroupRef}>
        <mesh geometry={g.leafClusterGeo} material={mats.staticCol} />
      </group>

      {/* INTERACTIVE 7: Shared-colour green sport bike.glb tucked cleanly behind apron right */}
      <group
        ref={bikeGroupRef}
        position={[3.4, 0.08, 0.55]}
        rotation={[0, -0.78, 0]}
        scale={1.08}
        name="chai-bike"
        {...makeHandlers('bike')}
      >
        {bikeRig && <primitive object={bikeRig.root} />}
      </group>

      {/* Warm full moon glowing behind seven hills */}
      <mesh position={[2.8, 6.2, -7.2]} scale={[2.25, 2.25, 1]} geometry={sphereGeo} material={mats.moon} />
      <mesh position={[2.8, 6.2, -7.3]} scale={[5.6, 5.6, 1]} geometry={planeGeo} material={mats.glow} />

      {/* Reversible Orbital Earth Globe + Lights of India */}
      <group ref={orbitGroupRef} position={[0.6, 0.8, -18.5]} visible={inOrbitEnding} name="orbit-india-globe">
        <mesh>
          <circleGeometry args={[8.5, 48]} />
          <primitive object={mats.earth} attach="material" />
        </mesh>
        <mesh position={[0, 0, -0.05]}>
          <circleGeometry args={[8.95, 48]} />
          <primitive object={mats.earthRim} attach="material" />
        </mesh>
        <instancedMesh ref={indiaLightsRef} position={[0, 0.5, 0.12]} args={[sphereGeo, mats.townGold, 18]} />
      </group>
    </group>
  );
});
