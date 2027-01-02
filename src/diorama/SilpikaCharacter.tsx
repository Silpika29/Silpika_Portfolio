import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface SilpikaCharacterProps {
  /** Reuse across Chai stall ('seated'), About ('standing' | 'seated'), Skills ('lab'), and Bike rider ('riding') */
  pose?: 'seated' | 'standing' | 'riding';
  /** Default 'blazer' leaves Chai stall & About identical; 'lab' wears white lab coat + clear safety goggles */
  outfit?: 'blazer' | 'lab';
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  /** True while visitor sits down or greets — raises left hand to wave happily */
  waving?: boolean;
  /** True on Delivered / celebration — lifts hand warmly */
  celebrating?: boolean;
  /** Show glass chai tumbler held in right hand */
  holdingChai?: boolean;
  /** Freeze idle breathing, blinking, and sipping */
  reducedMotion?: boolean;
  /** Subtle graphic-novel dark hull outline */
  showOutline?: boolean;
}

/* ---------- Soft 5-band warm toon ramp matching photo1.jpg ---------- */
let cachedSoftRamp: THREE.DataTexture | null = null;
function getSoftToonRamp(): THREE.DataTexture {
  if (cachedSoftRamp) return cachedSoftRamp;
  const data = new Uint8Array([
    144, 134, 128, 255,
    178, 168, 162, 255,
    210, 202, 196, 255,
    238, 233, 228, 255,
    255, 252, 248, 255,
  ]);
  const tex = new THREE.DataTexture(data, 5, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedSoftRamp = tex;
  return tex;
}

/* ---------- Palette sampled from public/photos/photo1.jpg ---------- */
const SKIN_HEX = '#DDB892';
const SKIN_BLUSH = 'rgba(206, 124, 102, 0.24)';
const HAIR_HEX = '#16171C';
const HAIR_SHEEN = '#2E3240';
const BLAZER_HEX = '#242730';
const BLAZER_LAPEL_HEX = '#333742';
const SHIRT_HEX = '#F5F2EB';
const GOLD_HEX = '#EBC45C';
const TROUSER_HEX = '#1F222A';
const SHOE_HEX = '#15161B';
const OUTLINE_HEX = '#1A1412';

/* ---------- High-resolution painted face texture (u=0.5 faces +Z) ---------- */
function createFaceTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = SKIN_HEX;
  ctx.fillRect(0, 0, w, h);

  // Soft warm forehead/jaw depth matching photo1.jpg lighting
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, 'rgba(155, 112, 76, 0.14)');
  grad.addColorStop(0.32, 'rgba(255, 236, 214, 0.12)');
  grad.addColorStop(0.75, 'rgba(155, 108, 72, 0.06)');
  grad.addColorStop(1.0, 'rgba(128, 86, 56, 0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;

  // Lush natural pulled-back hairline framing the forehead closely (matching photo1.jpg!)
  ctx.fillStyle = HAIR_HEX;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, h * 0.44);
  ctx.quadraticCurveTo(cx + 155, h * 0.34, cx + 102, h * 0.39);
  ctx.quadraticCurveTo(cx + 76, h * 0.31, cx + 48, h * 0.305);
  ctx.quadraticCurveTo(cx + 10, h * 0.295, cx - 10, h * 0.312); // soft natural off-center part
  ctx.quadraticCurveTo(cx - 56, h * 0.295, cx - 82, h * 0.325);
  ctx.quadraticCurveTo(cx - 110, h * 0.36, cx - 155, h * 0.34);
  ctx.lineTo(0, h * 0.44);
  ctx.closePath();
  ctx.fill();

  // Subtle dark hair shadow right along forehead edge for natural depth
  const hlShadow = ctx.createLinearGradient(0, h * 0.3, 0, h * 0.39);
  hlShadow.addColorStop(0, 'rgba(22, 23, 28, 0.28)');
  hlShadow.addColorStop(1, 'rgba(22, 23, 28, 0)');
  ctx.fillStyle = hlShadow;
  ctx.beginPath();
  ctx.ellipse(cx, h * 0.33, 125, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft warm peach cheek blush
  [-1, 1].forEach((s) => {
    const bg = ctx.createRadialGradient(cx + s * 54, cy + 32, 4, cx + s * 54, cy + 32, 34);
    bg.addColorStop(0, SKIN_BLUSH);
    bg.addColorStop(1, 'rgba(206, 124, 102, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx + s * 54, cy + 32, 34, 0, Math.PI * 2);
    ctx.fill();
  });

  // Eyebrows: full, naturally arched dark brows completely visible on open forehead!
  [-1, 1].forEach((s) => {
    ctx.fillStyle = '#1D1714';
    ctx.beginPath();
    ctx.moveTo(cx + s * 16, cy - 30);
    ctx.quadraticCurveTo(cx + s * 48, cy - 54, cx + s * 82, cy - 30);
    ctx.quadraticCurveTo(cx + s * 82, cy - 24, cx + s * 76, cy - 22);
    ctx.quadraticCurveTo(cx + s * 48, cy - 42, cx + s * 17, cy - 22);
    ctx.closePath();
    ctx.fill();
  });

  // Expressive almond dark eyes with crisp twin highlights
  [-1, 1].forEach((s) => {
    const ex = cx + s * 48;
    const ey = cy - 4;

    ctx.strokeStyle = 'rgba(130, 86, 56, 0.45)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ex - 22, ey - 15);
    ctx.quadraticCurveTo(ex, ey - 23, ex + 22, ey - 14);
    ctx.stroke();

    ctx.fillStyle = '#F7F2EB';
    ctx.beginPath();
    ctx.moveTo(ex - 23, ey + 1);
    ctx.quadraticCurveTo(ex, ey - 18, ex + 23, ey + 1);
    ctx.quadraticCurveTo(ex, ey + 15, ex - 23, ey + 1);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.clip();
    const ig = ctx.createRadialGradient(ex, ey, 2, ex, ey, 14.8);
    ig.addColorStop(0, '#140E0B');
    ig.addColorStop(0.55, '#332018');
    ig.addColorStop(1, '#1A110C');
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(ex, ey + 0.5, 13.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#090707';
    ctx.beginPath();
    ctx.arc(ex, ey + 0.5, 6.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 4.8, ey - 4.4, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 4.8, ey + 3.6, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#140F0D';
    ctx.lineWidth = 4.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 24, ey + 1);
    ctx.quadraticCurveTo(ex, ey - 18, ex + 24, ey + 1);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 36, 26, 0.38)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(ex - 17, ey + 4);
    ctx.quadraticCurveTo(ex, ey + 14, ex + 17, ey + 4);
    ctx.stroke();
  });

  // Delicate painted nostril & tip shadow directly beneath refined 3D nose
  ctx.fillStyle = 'rgba(130, 86, 56, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 32, 11, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(105, 68, 44, 0.5)';
  ctx.beginPath();
  ctx.ellipse(cx - 6, cy + 30.5, 2.8, 1.8, 0.25, 0, Math.PI * 2);
  ctx.ellipse(cx + 6, cy + 30.5, 2.8, 1.8, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Gentle closed confident smile matching photo1.jpg
  ctx.fillStyle = '#B27468';
  ctx.beginPath();
  ctx.moveTo(cx - 28, cy + 61);
  ctx.quadraticCurveTo(cx - 12, cy + 52, cx, cy + 55);
  ctx.quadraticCurveTo(cx + 12, cy + 52, cx + 28, cy + 61);
  ctx.quadraticCurveTo(cx, cy + 65, cx - 28, cy + 61);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#BF8073';
  ctx.beginPath();
  ctx.moveTo(cx - 25, cy + 62);
  ctx.quadraticCurveTo(cx, cy + 78, cx + 25, cy + 62);
  ctx.quadraticCurveTo(cx, cy + 66, cx - 25, cy + 62);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 224, 212, 0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 68, 9, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6C3C34';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 32, cy + 58);
  ctx.quadraticCurveTo(cx, cy + 69, cx + 32, cy + 58);
  ctx.stroke();

  ctx.fillStyle = 'rgba(130, 88, 58, 0.2)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 82, 13, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------- Geometry helpers ---------- */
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

function push(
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

function buildHandWithFingers(side: 1 | -1, curled: boolean): THREE.BufferGeometry[] {
  const list: THREE.BufferGeometry[] = [];
  const palm = new THREE.SphereGeometry(0.04, 10, 8);
  palm.scale(0.95, 1.12, 0.56);
  push(list, palm, SKIN_HEX, 0, -0.028, 0);

  const fingerX = [-0.027, -0.009, 0.01, 0.027];
  const fingerLen = [0.052, 0.06, 0.054, 0.042];
  fingerX.forEach((fx, i) => {
    const fg = new THREE.CapsuleGeometry(0.0078, fingerLen[i] * 0.65, 4, 6);
    push(
      list,
      fg,
      SKIN_HEX,
      fx * side,
      curled ? -0.054 : -0.08,
      curled ? 0.025 : 0.006,
      curled ? -1.08 : -0.14,
      0,
      0,
    );
  });

  const thumb = new THREE.CapsuleGeometry(0.0092, 0.032, 4, 6);
  push(
    list,
    thumb,
    SKIN_HEX,
    -0.04 * side,
    -0.032,
    curled ? 0.022 : 0.014,
    curled ? -0.82 : -0.35,
    0,
    side * 0.52,
  );
  return list;
}

/** Smooth soft oval sculpted head (~6.5 heads tall overall, u=0.5 facing +Z). */
function buildSculptedHeadGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.146, 28, 24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Softer oval-heart proportions matching photo1.jpg (shorter forehead, gentle cheeks, soft chin)
    y *= 1.07;
    x *= 0.98;
    z *= 0.95;

    if (y < 0.01) {
      const k = Math.min(1, (-y) / 0.165);
      const squeeze = 1 - k * k * 0.27;
      x *= squeeze;
      if (z > 0) z *= 1 - k * 0.08;
      else z *= 1 - k * 0.24;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildCharacterMeshes(pose: 'seated' | 'standing' | 'riding', outfit: 'blazer' | 'lab') {
  const isLab = outfit === 'lab';
  const coatHex = isLab ? '#EFE6D2' : BLAZER_HEX;
  const lapelHex = isLab ? '#DDD2BC' : BLAZER_LAPEL_HEX;
  const innerHex = isLab ? '#3E8C84' : SHIRT_HEX;
  const cuffHex = isLab ? '#DDD2BC' : SHIRT_HEX;
  const pantsHex = isLab ? '#1F2428' : TROUSER_HEX;

  /* ---- 1. Refined 3D nose, soft ears, small gold earrings (+ optional open-rim safety goggles!) ---- */
  const faceExtras: THREE.BufferGeometry[] = [];
  const nose = new THREE.SphereGeometry(0.011, 10, 8);
  nose.scale(0.9, 1.55, 1.05);
  push(faceExtras, nose, SKIN_HEX, 0, -0.012, 0.136, -0.28, 0, 0);

  [-1, 1].forEach((s) => {
    const ear = new THREE.SphereGeometry(0.03, 8, 8);
    ear.scale(0.42, 0.92, 0.68);
    push(faceExtras, ear, SKIN_HEX, s * 0.135, -0.008, -0.006, 0, s * 0.2, 0);
    // Dainty gold stud + mini hoop earring matching photo1.jpg
    push(faceExtras, new THREE.SphereGeometry(0.009, 8, 8), GOLD_HEX, s * 0.141, -0.04, -0.002);
    push(faceExtras, new THREE.TorusGeometry(0.009, 0.0026, 5, 10), GOLD_HEX, s * 0.141, -0.05, -0.002, 0, Math.PI / 2, 0);
  });

  // Safety goggles frame for Skills lab outfit (open rims so eyes stay 100% visible!)
  if (isLab) {
    [-1, 1].forEach((s) => {
      push(faceExtras, new THREE.TorusGeometry(0.032, 0.0055, 7, 18), '#3E8C84', s * 0.044, 0.004, 0.138, 0, s * 0.24, 0);
      // Slim temple strap wrapping cleanly to the side
      push(faceExtras, new THREE.BoxGeometry(0.008, 0.013, 0.13), '#3E8C84', s * 0.118, 0.004, 0.072, 0, s * 0.42, 0);
    });
    // Centre nose bridge bar
    push(faceExtras, new THREE.BoxGeometry(0.024, 0.009, 0.01), '#3E8C84', 0, 0.005, 0.146);
  }

  /* ---- 2. Pulled-back black hair (OPEN forehead!) + soft waves + curved cheek strands ---- */
  const hairParts: THREE.BufferGeometry[] = [];
  // Back crown pulled clearly BEHIND forehead so eyebrows & hairline shine!
  const crown = new THREE.SphereGeometry(0.15, 20, 16);
  crown.scale(1.0, 0.92, 0.92);
  push(hairParts, crown, HAIR_HEX, 0, 0.068, -0.068);
  // Subtle lifted top-back sheen volumes
  const topLeft = new THREE.SphereGeometry(0.088, 14, 12);
  topLeft.scale(1.04, 0.56, 1.0);
  push(hairParts, topLeft, HAIR_SHEEN, -0.052, 0.135, -0.038, -0.1, 0, 0.22);
  const topRight = new THREE.SphereGeometry(0.09, 14, 12);
  topRight.scale(1.06, 0.58, 1.02);
  push(hairParts, topRight, HAIR_HEX, 0.052, 0.138, -0.036, -0.1, 0, -0.2);

  // Small gold hair tie accent in back
  push(hairParts, new THREE.TorusGeometry(0.058, 0.011, 8, 16), GOLD_HEX, 0, 0.018, -0.165, 0.35, 0, 0);

  // Flowing wavy black hair ribbons sweeping smoothly down behind shoulders
  const waveCurves: Array<Array<[number, number, number]>> = [
    [[0, 0.025, -0.155], [0, -0.12, -0.195], [0.02, -0.28, -0.185], [-0.01, -0.44, -0.16]],
    [[-0.072, 0.01, -0.13], [-0.11, -0.12, -0.16], [-0.125, -0.29, -0.155], [-0.11, -0.43, -0.135]],
    [[0.072, 0.01, -0.13], [0.11, -0.12, -0.16], [0.125, -0.29, -0.155], [0.11, -0.43, -0.135]],
    [[-0.12, -0.02, -0.08], [-0.152, -0.15, -0.1], [-0.145, -0.3, -0.11]],
    [[0.12, -0.02, -0.08], [0.152, -0.15, -0.1], [0.145, -0.3, -0.11]],
  ];
  waveCurves.forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const tube = new THREE.TubeGeometry(curve, 12, idx === 0 ? 0.062 : idx < 3 ? 0.048 : 0.032, 8, false);
    push(hairParts, tube, idx % 2 === 0 ? HAIR_HEX : '#1B1E27');
  });

  // Soft curved loose strands tucked gracefully behind cheeks toward collarbone (NOT covering eyes!)
  [
    [[-0.118, 0.095, 0.018], [-0.146, 0.015, 0.028], [-0.136, -0.095, 0.042], [-0.116, -0.18, 0.036]],
    [[0.118, 0.095, 0.018], [0.146, 0.015, 0.028], [0.136, -0.095, 0.042], [0.116, -0.18, 0.036]],
  ].forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    push(hairParts, new THREE.TubeGeometry(curve, 10, 0.012, 6, false), HAIR_HEX);
  });

  /* ---- 3. Sleek tailored black blazer + OPEN crisp white shirt V-front + thin gold chain ---- */
  const torsoParts: THREE.BufferGeometry[] = [];
  // Slender natural neck
  push(torsoParts, new THREE.CylinderGeometry(0.052, 0.06, 0.17, 12), SKIN_HEX, 0, 0.56, 0.004);
  // Subtle warm upper-chest collarbone skin inside open shirt V!
  const chestSkin = new THREE.SphereGeometry(0.068, 12, 10);
  chestSkin.scale(0.95, 0.68, 0.5);
  push(torsoParts, chestSkin, SKIN_HEX, 0, 0.465, 0.056);

  // Tailored torso silhouette (slimmer depth so white shirt & chain sit cleanly in front!)
  const torsoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.148, 0.01),
    new THREE.Vector2(0.128, 0.14),
    new THREE.Vector2(0.156, 0.34),
    new THREE.Vector2(0.168, 0.44),
    new THREE.Vector2(0.076, 0.49),
    new THREE.Vector2(0.0, 0.5),
  ];
  const blazerCore = new THREE.LatheGeometry(torsoPts, 18);
  blazerCore.scale(1.08, 1.0, 0.62);
  push(torsoParts, blazerCore, coatHex, 0, 0.02, -0.012);

  // Longer lab coat skirt tail below waist when wearing 'lab' outfit
  if (isLab) {
    const skirt = new THREE.CylinderGeometry(0.155, 0.182, 0.28, 16);
    skirt.scale(1.06, 1, 0.72);
    push(torsoParts, skirt, coatHex, 0, -0.1, -0.01);
  }

  // Sleek tailored shoulder caps (flush with torso, zero balloon look!)
  [-1, 1].forEach((s) => {
    const sh = new THREE.SphereGeometry(0.068, 12, 10);
    sh.scale(1.0, 0.88, 0.9);
    push(torsoParts, sh, coatHex, s * 0.166, 0.422, -0.006);
  });

  // Crisp OPEN white button-up shirt front (or teal lab undershirt!)
  const shirtPanelPts = [
    new THREE.Vector2(0.0, 0.06),
    new THREE.Vector2(0.042, 0.08),
    new THREE.Vector2(0.082, 0.25),
    new THREE.Vector2(0.09, 0.41),
    new THREE.Vector2(0.055, 0.47),
    new THREE.Vector2(0.0, 0.45),
  ];
  const shirtPanel = new THREE.LatheGeometry(shirtPanelPts, 14);
  shirtPanel.scale(1.05, 1.0, 0.55);
  push(torsoParts, shirtPanel, innerHex, 0, 0.01, 0.064);

  // Crisp folded collar flaps flanking the neck
  [-1, 1].forEach((s) => {
    const flap = new THREE.BoxGeometry(0.066, 0.082, 0.022);
    push(torsoParts, flap, coatHex === BLAZER_HEX ? SHIRT_HEX : coatHex, s * 0.054, 0.48, 0.062, 0.22, s * 0.56, s * 0.42);
  });
  // Tiny shirt placket buttons cleanly visible on front
  [0.37, 0.28, 0.19].forEach((by) => {
    push(torsoParts, new THREE.SphereGeometry(0.008, 6, 6), isLab ? '#EFE6D2' : '#DCD7CC', 0, by, 0.116);
  });

  // Thin delicate gold chain + tiny droplet pendant resting right on collarbone skin (blazer only!)
  if (!isLab) {
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.044, 0.506, 0.052),
      new THREE.Vector3(-0.034, 0.472, 0.094),
      new THREE.Vector3(0, 0.445, 0.106),
      new THREE.Vector3(0.034, 0.472, 0.094),
      new THREE.Vector3(0.044, 0.506, 0.052),
    ]);
    push(torsoParts, new THREE.TubeGeometry(chainCurve, 14, 0.0032, 6, false), GOLD_HEX);
    push(torsoParts, new THREE.SphereGeometry(0.0078, 8, 8), GOLD_HEX, 0, 0.436, 0.11);
  }

  // Sleek notched lapels framing V-opening!
  [-1, 1].forEach((s) => {
    const lapelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.086, 0.482, 0.05),
      new THREE.Vector3(s * 0.105, 0.36, 0.096),
      new THREE.Vector3(s * 0.072, 0.19, 0.105),
      new THREE.Vector3(s * 0.022, 0.08, 0.102),
    ]);
    push(torsoParts, new THREE.TubeGeometry(lapelCurve, 12, 0.026, 7, false), lapelHex);
    const pocket = new THREE.BoxGeometry(0.078, 0.02, 0.02);
    push(torsoParts, pocket, lapelHex, s * 0.106, 0.095, 0.096, 0, s * 0.25, 0);
  });
  push(torsoParts, new THREE.CylinderGeometry(0.016, 0.016, 0.014, 10), isLab ? '#8B8376' : '#0E0F12', 0.014, 0.092, 0.108, Math.PI / 2, 0, 0);

  // Tailored hips (inside lab coat when wearing 'lab', so coat flows cleanly with zero dark poke-through!)
  const hips = new THREE.SphereGeometry(0.155, 16, 12);
  hips.scale(1.08, 0.6, 0.78);
  push(torsoParts, hips, isLab ? coatHex : pantsHex, 0, 0.01, -0.008);

  /* ---- 4. Tailored trousers & shoes ---- */
  const legParts: THREE.BufferGeometry[] = [];
  [-1, 1].forEach((s) => {
    const lx = s * 0.088;
    if (pose === 'seated') {
      const thigh = new THREE.CapsuleGeometry(0.064, 0.28, 6, 10);
      push(legParts, thigh, pantsHex, lx, -0.025, 0.185, Math.PI / 2 - 0.05, 0, 0);
      const knee = new THREE.SphereGeometry(0.062, 10, 8);
      push(legParts, knee, pantsHex, lx, -0.038, 0.345);
      const calf = new THREE.CapsuleGeometry(0.049, 0.38, 6, 10);
      push(legParts, calf, pantsHex, lx, -0.28, 0.355, -0.04, 0, 0);
      const shoe = new THREE.SphereGeometry(0.058, 10, 8);
      shoe.scale(0.84, 0.6, 1.5);
      push(legParts, shoe, SHOE_HEX, lx, -0.54, 0.405);
    } else if (pose === 'riding') {
      const thigh = new THREE.CapsuleGeometry(0.062, 0.28, 6, 10);
      push(legParts, thigh, pantsHex, lx * 1.15, -0.08, 0.15, 1.15, 0, s * -0.18);
      const calf = new THREE.CapsuleGeometry(0.049, 0.32, 6, 10);
      push(legParts, calf, pantsHex, lx * 1.25, -0.32, 0.08, -0.35, 0, 0);
      const shoe = new THREE.SphereGeometry(0.056, 10, 8);
      shoe.scale(0.84, 0.6, 1.45);
      push(legParts, shoe, SHOE_HEX, lx * 1.25, -0.49, 0.04);
    } else {
      const thigh = new THREE.CapsuleGeometry(0.064, 0.32, 6, 10);
      push(legParts, thigh, pantsHex, lx, -0.22, 0);
      const calf = new THREE.CapsuleGeometry(0.05, 0.36, 6, 10);
      push(legParts, calf, pantsHex, lx, -0.62, 0);
      const shoe = new THREE.SphereGeometry(0.058, 10, 8);
      shoe.scale(0.84, 0.6, 1.5);
      push(legParts, shoe, SHOE_HEX, lx, -0.84, 0.045);
    }
  });

  /* ---- 5. Smooth rounded arms + real hands with fingers ---- */
  const buildArmGeo = (side: 1 | -1, curled: boolean) => {
    const aParts: THREE.BufferGeometry[] = [];
    push(aParts, new THREE.CapsuleGeometry(0.045, 0.21, 6, 10), coatHex, 0, -0.125, 0);
    push(aParts, new THREE.CapsuleGeometry(0.039, 0.19, 6, 10), coatHex, 0, -0.33, 0.048, -0.58, 0, 0);
    push(aParts, new THREE.CylinderGeometry(0.034, 0.036, 0.026, 10), cuffHex, 0, -0.408, 0.098, -0.58, 0, 0);
    const hand = buildHandWithFingers(side, curled);
    hand.forEach((hg) => {
      hg.translate(0, -0.432, 0.12);
      aParts.push(hg);
    });
    return mergeGeometries(aParts, false)!;
  };

  const rightArmGeo = buildArmGeo(-1, true);
  const leftArmGeo = buildArmGeo(1, false);

  const faceExtrasGeo = mergeGeometries(faceExtras, false)!;
  const hairGeo = mergeGeometries(hairParts, false)!;
  const torsoGeo = mergeGeometries(torsoParts, false)!;
  const legsGeo = mergeGeometries(legParts, false)!;
  const chaiGlassGeo = new THREE.CylinderGeometry(0.044, 0.036, 0.125, 12);
  const chaiLiquidGeo = new THREE.CylinderGeometry(0.038, 0.032, 0.088, 12);
  const goggleLensGeo = isLab
    ? mergeGeometries(
        [-1, 1].map((s) => {
          const d = new THREE.CircleGeometry(0.028, 16);
          d.rotateY(s * 0.24);
          d.translate(s * 0.044, 0.004, 0.139);
          return d.toNonIndexed();
        }),
        false,
      )!
    : null;

  [...faceExtras, ...hairParts, ...torsoParts, ...legParts].forEach((g) => g.dispose());

  return { faceExtrasGeo, hairGeo, torsoGeo, legsGeo, rightArmGeo, leftArmGeo, chaiGlassGeo, chaiLiquidGeo, goggleLensGeo };
}

export const SilpikaCharacter = memo(function SilpikaCharacter({
  pose = 'seated',
  outfit = 'blazer',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  waving = false,
  celebrating = false,
  holdingChai = true,
  reducedMotion = false,
  showOutline = true,
}: SilpikaCharacterProps) {
  const upperBodyRef = useRef<THREE.Group>(null);
  const headPivotRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const eyelidRef = useRef<THREE.Mesh>(null);
  const blinkStateRef = useRef({ nextBlinkAt: 2.6, blinking: false, t0: 0 });

  const ramp = useMemo(() => getSoftToonRamp(), []);
  const faceTex = useMemo(() => createFaceTexture(), []);
  const headGeo = useMemo(() => buildSculptedHeadGeo(), []);
  const lidGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.149, 16, 10, -0.78, 1.56, 1.24, 0.34);
    g.scale(0.98, 1.07, 0.95);
    g.rotateY(-Math.PI / 2);
    return g;
  }, []);
  const geos = useMemo(() => buildCharacterMeshes(pose, outfit), [pose, outfit]);

  const mats = useMemo(
    () => ({
      vCol: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }),
      head: new THREE.MeshToonMaterial({ map: faceTex, gradientMap: ramp }),
      eyelid: new THREE.MeshToonMaterial({ color: SKIN_HEX, gradientMap: ramp }),
      glass: new THREE.MeshToonMaterial({ color: '#DDEEE8', transparent: true, opacity: 0.45, gradientMap: ramp }),
      goggleLens: new THREE.MeshBasicMaterial({ color: '#90F2E8', transparent: true, opacity: 0.24, depthWrite: false }),
      chai: new THREE.MeshToonMaterial({ color: '#D07D38', gradientMap: ramp }),
      outline: new THREE.MeshBasicMaterial({ color: OUTLINE_HEX, side: THREE.BackSide }),
    }),
    [faceTex, ramp],
  );

  useEffect(() => {
    return () => {
      faceTex.dispose();
      headGeo.dispose();
      lidGeo.dispose();
      Object.values(geos).forEach((g) => g?.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [faceTex, geos, headGeo, lidGeo, mats]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const breath = reducedMotion ? 0 : Math.sin(t * 1.45) * 0.007;

    if (upperBodyRef.current) {
      upperBodyRef.current.position.y = breath;
      upperBodyRef.current.rotation.x = reducedMotion ? 0 : Math.sin(t * 0.72) * 0.014;
    }

    if (eyelidRef.current) {
      if (reducedMotion) {
        eyelidRef.current.visible = false;
      } else {
        const bs = blinkStateRef.current;
        if (!bs.blinking && t >= bs.nextBlinkAt) {
          bs.blinking = true;
          bs.t0 = t;
        }
        if (bs.blinking) {
          const dt = t - bs.t0;
          if (dt > 0.14) {
            bs.blinking = false;
            bs.nextBlinkAt = t + 2.8 + Math.random() * 1.9;
            eyelidRef.current.visible = false;
          } else {
            eyelidRef.current.visible = true;
          }
        }
      }
    }

    if (rightArmRef.current) {
      if (celebrating) {
        rightArmRef.current.rotation.set(-1.35, -0.18, -0.45);
      } else {
        const sipCycle = reducedMotion || !holdingChai ? 0 : Math.max(0, Math.sin(t * 0.95) - 0.68) * 3.1;
        const smoothSip = THREE.MathUtils.clamp(sipCycle, 0, 1);
        rightArmRef.current.rotation.set(-0.42 - smoothSip * 0.72, 0.16, -0.12 + smoothSip * 0.14);
      }
    }

    if (leftArmRef.current) {
      if (waving && !reducedMotion) {
        leftArmRef.current.rotation.set(-0.32, 0, 2.38 + Math.sin(t * 11.5) * 0.34);
      } else if (celebrating) {
        leftArmRef.current.rotation.set(-0.38, 0, 2.25);
      } else if (pose === 'seated') {
        leftArmRef.current.rotation.set(-0.48, -0.15, 0.18);
      } else {
        leftArmRef.current.rotation.set(-0.08, 0, 0.14);
      }
    }

    if (headPivotRef.current) {
      if (waving && !reducedMotion) {
        headPivotRef.current.rotation.set(-0.06, 0.1, Math.sin(t * 3.2) * 0.06);
      } else if (celebrating) {
        headPivotRef.current.rotation.set(-0.05, 0.06, -0.05);
      } else {
        const sipTilt = reducedMotion || !holdingChai ? 0 : Math.max(0, Math.sin(t * 0.95) - 0.68) * 0.35;
        headPivotRef.current.rotation.set(0.03 + sipTilt, Math.sin(t * 0.5) * 0.04, 0);
      }
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale} name="silpika-character">
      <mesh geometry={geos.legsGeo} material={mats.vCol} />
      {showOutline && <mesh geometry={geos.legsGeo} material={mats.outline} scale={[1.026, 1.01, 1.026]} />}

      <group ref={upperBodyRef}>
        <mesh geometry={geos.torsoGeo} material={mats.vCol} />
        {showOutline && <mesh geometry={geos.torsoGeo} material={mats.outline} scale={[1.024, 1.01, 1.028]} />}

        <group ref={headPivotRef} position={[0, 0.72, 0.012]}>
          <mesh geometry={headGeo} material={mats.head} />
          {showOutline && <mesh geometry={headGeo} material={mats.outline} scale={1.028} />}
          <mesh ref={eyelidRef} visible={false} geometry={lidGeo} material={mats.eyelid} />
          <mesh geometry={geos.faceExtrasGeo} material={mats.vCol} />
          {geos.goggleLensGeo && <mesh geometry={geos.goggleLensGeo} material={mats.goggleLens} />}
          <mesh geometry={geos.hairGeo} material={mats.vCol} />
          {showOutline && <mesh geometry={geos.hairGeo} material={mats.outline} scale={1.02} />}
        </group>

        <group ref={rightArmRef} position={[-0.185, 0.422, 0.008]}>
          <mesh geometry={geos.rightArmGeo} material={mats.vCol} />
          {holdingChai && (
            <group position={[0, -0.455, 0.165]} rotation={[0.45, 0, 0]}>
              <mesh position={[0, -0.012, 0]} geometry={geos.chaiLiquidGeo} material={mats.chai} />
              <mesh geometry={geos.chaiGlassGeo} material={mats.glass} />
            </group>
          )}
        </group>

        <group ref={leftArmRef} position={[0.185, 0.422, 0.008]}>
          <mesh geometry={geos.leftArmGeo} material={mats.vCol} />
        </group>
      </group>
    </group>
  );
});
