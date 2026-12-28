import * as THREE from 'three';

export const PALETTE = {
  night: '#15110F',
  cream: '#EFE6D2',
  saffron: '#E8862E',
  sun: '#F7C843',
  red: '#E0452F',
  teal: '#3E8C84',
  rockDark: '#2E231D',
  rockMid: '#4A382E',
  rockWarm: '#6D4E3B',
  rockLight: '#947056',
  hillBase: '#3A3229',
  hillTop: '#564736',
  foliageDark: '#264E4A',
  foliageMid: '#3E8C84',
  foliageWarm: '#4F9473',
  terracotta: '#B95335',
  terracottaDark: '#7C3522',
  plasterCream: '#E5D8BD',
  plasterWarm: '#C9AE8A',
  plasterOchre: '#D99E4E',
  road: '#2B2420',
  roadLine: '#EFE6D2',
  metal: '#6E706C',
  metalDark: '#3A3937',
  metalLight: '#A8A396',
  gold: '#F7C843',
} as const;

/** Deterministic pseudo-random helper (zero flicker on remounts). */
export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cachedRamp: THREE.DataTexture | null = null;
/** 4-band warm cel-shading gradient map for hand-painted toon look. */
export function getToonRamp(): THREE.DataTexture {
  if (cachedRamp) return cachedRamp;
  const data = new Uint8Array([
    72, 66, 62, 255,
    136, 128, 120, 255,
    206, 198, 188, 255,
    255, 250, 240, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedRamp = tex;
  return tex;
}

let cachedShadowTex: THREE.CanvasTexture | null = null;
/** Soft radial painted contact shadow disc texture (zero dynamic shadow-map cost). */
export function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTex) return cachedShadowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(12, 8, 6, 0.78)');
    grad.addColorStop(0.5, 'rgba(12, 8, 6, 0.34)');
    grad.addColorStop(1, 'rgba(12, 8, 6, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedShadowTex = tex;
  return tex;
}

let cachedGlowTex: THREE.CanvasTexture | null = null;
/** Soft radial painted glow texture for lamps, sun aura, and radar pulse sheen. */
export function getSoftGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowTex) return cachedGlowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 240, 195, 1)');
    grad.addColorStop(0.28, 'rgba(247, 200, 67, 0.58)');
    grad.addColorStop(0.65, 'rgba(232, 134, 46, 0.16)');
    grad.addColorStop(1, 'rgba(232, 134, 46, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedGlowTex = tex;
  return tex;
}

let cachedRockStrataTex: THREE.CanvasTexture | null = null;
/** Hand-painted rock strata texture for island sides & hills. */
export function getPaintedRockStrataTexture(): THREE.CanvasTexture {
  if (cachedRockStrataTex) return cachedRockStrataTex;
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rand = mulberry32(4207);
    ctx.fillStyle = '#4A382E';
    ctx.fillRect(0, 0, w, h);

    // Painted horizontal rock strata layers
    const bands = [
      { y: 0, hh: 36, col: '#5C4A3A' },
      { y: 36, hh: 44, col: '#7D583E' },
      { y: 80, hh: 38, col: '#3E2D24' },
      { y: 118, hh: 52, col: '#694633' },
      { y: 170, hh: 42, col: '#2E211B' },
      { y: 212, hh: 44, col: '#1E1612' },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.col;
      ctx.beginPath();
      ctx.moveTo(0, b.y);
      for (let x = 0; x <= w; x += 24) {
        const wave = Math.sin(x * 0.045 + b.y * 0.1) * 5 + (rand() - 0.5) * 4;
        ctx.lineTo(x, b.y + wave);
      }
      ctx.lineTo(w, b.y + b.hh + 8);
      ctx.lineTo(0, b.y + b.hh + 8);
      ctx.closePath();
      ctx.fill();

      // Subtle dark ink strata seam
      ctx.strokeStyle = 'rgba(21, 17, 15, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Painterly cross-hatching & brush dabs
    for (let i = 0; i < 420; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 8 + rand() * 20;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(239, 230, 210, 0.09)' : 'rgba(21, 17, 15, 0.24)';
      ctx.lineWidth = 1.2 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rand() - 0.5) * 4);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedRockStrataTex = tex;
  return tex;
}

let cachedHillTex: THREE.CanvasTexture | null = null;
/** Hand-painted warm hillside texture with subtle brushwork & ridge hatching. */
export function getPaintedHillTexture(): THREE.CanvasTexture {
  if (cachedHillTex) return cachedHillTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rand = mulberry32(8831);
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#72563F');
    grad.addColorStop(0.55, '#4A3B30');
    grad.addColorStop(1, '#2D2621');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Painterly patches (foliage moss + warm stone)
    for (let i = 0; i < 160; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rx = 10 + rand() * 24;
      const ry = 5 + rand() * 12;
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(62, 140, 132, 0.22)'
          : i % 3 === 0
            ? 'rgba(196, 152, 102, 0.14)'
            : 'rgba(21, 17, 15, 0.16)';
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine ink hatching
    for (let i = 0; i < 240; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.strokeStyle = 'rgba(21, 17, 15, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 7 + rand() * 9, y + 4 + rand() * 5);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedHillTex = tex;
  return tex;
}

let cachedGroundTex: THREE.CanvasTexture | null = null;
/** Hand-painted warm earth & cobblestone plaza ground texture. */
export function getPaintedGroundTexture(): THREE.CanvasTexture {
  if (cachedGroundTex) return cachedGroundTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rand = mulberry32(1904);
    ctx.fillStyle = '#4B3A2E';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 280; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 4 + rand() * 14;
      ctx.fillStyle =
        i % 5 === 0
          ? 'rgba(232, 134, 46, 0.08)'
          : i % 2 === 0
            ? 'rgba(130, 102, 76, 0.16)'
            : 'rgba(28, 20, 16, 0.22)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.4, r * 0.8, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedGroundTex = tex;
  return tex;
}

let cachedPlasterTex: THREE.CanvasTexture | null = null;
/** Hand-painted stucco / temple plaster texture with faint warm ink grain. */
export function getPaintedPlasterTexture(): THREE.CanvasTexture {
  if (cachedPlasterTex) return cachedPlasterTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rand = mulberry32(6012);
    ctx.fillStyle = '#EAE0CC';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 320; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(155, 118, 76, 0.09)' : 'rgba(21, 17, 15, 0.05)';
      ctx.fillRect(x, y, 2 + rand() * 8, 1 + rand() * 5);
    }
    // Delicate carved horizontal molding lines
    ctx.strokeStyle = 'rgba(21, 17, 15, 0.14)';
    ctx.lineWidth = 1.5;
    for (let y = 24; y < size; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedPlasterTex = tex;
  return tex;
}

let cachedInkMat: THREE.MeshBasicMaterial | null = null;
/** Shared inverted-hull BackSide ink outline material (#15110F). */
export function getInkOutlineMaterial(): THREE.MeshBasicMaterial {
  if (cachedInkMat) return cachedInkMat;
  cachedInkMat = new THREE.MeshBasicMaterial({
    color: PALETTE.night,
    side: THREE.BackSide,
  });
  return cachedInkMat;
}

let cachedEdgeMat: THREE.LineBasicMaterial | null = null;
/** Shared crisp ink edge material for architectural boxes/frames. */
export function getInkEdgeMaterial(): THREE.LineBasicMaterial {
  if (cachedEdgeMat) return cachedEdgeMat;
  cachedEdgeMat = new THREE.LineBasicMaterial({
    color: PALETTE.night,
    transparent: true,
    opacity: 0.85,
  });
  return cachedEdgeMat;
}

/**
 * Deterministic organic vertex displacement for rounded hills, boulders, and islands.
 * Ensures zero plain spheres/cones!
 */
export function sculptGeometry(
  geo: THREE.BufferGeometry,
  amount: number,
  freq: number,
  seed: number,
  flattenBottomY?: number,
): THREE.BufferGeometry {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * freq + seed) * Math.cos(v.y * freq * 1.13 + seed * 0.7) * Math.sin(v.z * freq * 0.91 + seed * 1.3) +
      0.45 * Math.sin((v.x + v.z) * freq * 1.9 + seed * 2.1);
    const factor = 1 + n * amount;
    v.x *= factor;
    v.z *= factor;
    if (flattenBottomY === undefined || v.y > flattenBottomY) {
      v.y *= 1 + n * amount * 0.55;
    } else {
      v.y = flattenBottomY;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Helper to create a rounded hill profile with LatheGeometry + organic sculpting. */
export function buildRoundedHillGeometry(
  radius: number,
  height: number,
  seed: number,
  segments = 18,
): THREE.BufferGeometry {
  const points: THREE.Vector2[] = [];
  const rings = 9;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    // Soft bell-shaped ridge profile (rounded summit, flared rocky foot)
    const r = radius * Math.pow(Math.cos(t * Math.PI * 0.5), 0.72) + (i === rings ? 0.04 : 0);
    const y = height * Math.sin(t * Math.PI * 0.5);
    points.push(new THREE.Vector2(Math.max(0.02, r), y));
  }
  const geo = new THREE.LatheGeometry(points, segments);
  return sculptGeometry(geo, 0.14, 1.35, seed, 0.02);
}

/** Helper to create a round layered miniature island base with bevelled rocky skirt. */
export function buildRoundIslandGeometry(
  topRadius: number,
  height: number,
  seed: number,
  segments = 40,
): { sideGeo: THREE.BufferGeometry; topGeo: THREE.BufferGeometry } {
  // Rock-layered skirt profile
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(topRadius * 0.35, -height),
    new THREE.Vector2(topRadius * 0.62, -height * 0.82),
    new THREE.Vector2(topRadius * 0.76, -height * 0.6),
    new THREE.Vector2(topRadius * 0.89, -height * 0.38),
    new THREE.Vector2(topRadius * 0.96, -height * 0.18),
    new THREE.Vector2(topRadius * 1.02, -height * 0.05),
    new THREE.Vector2(topRadius, 0.0),
  ];
  const sideGeo = new THREE.LatheGeometry(profile, segments);
  sculptGeometry(sideGeo, 0.032, 0.85, seed);

  // Gently sculpted top disc matching edge radius
  const topGeo = new THREE.CylinderGeometry(topRadius * 0.99, topRadius * 0.99, 0.16, segments, 1, false);
  topGeo.translate(0, -0.05, 0);
  sculptGeometry(topGeo, 0.022, 0.75, seed + 1.5);

  return { sideGeo, topGeo };
}
