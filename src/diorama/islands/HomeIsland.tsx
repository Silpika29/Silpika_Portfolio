import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  PALETTE,
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedGroundTexture,
  getPaintedHillTexture,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
  mulberry32,
} from '../dioramaArt';

interface HillSpec {
  x: number;
  z: number;
  r: number;
  h: number;
  seed: number;
}

// 7 tall dramatic rocky peaks with cliff faces (inspired by Tirumala's seven hills)
const SEVEN_HILLS: HillSpec[] = [
  { x: -5.3, z: -2.0, r: 1.85, h: 2.55, seed: 1.1 },
  { x: -3.65, z: -2.95, r: 2.2, h: 3.65, seed: 2.3 },
  { x: -1.85, z: -3.35, r: 2.0, h: 3.1, seed: 3.7 },
  { x: 0.05, z: -3.65, r: 2.5, h: 4.35, seed: 4.9 },
  { x: 2.05, z: -3.2, r: 2.1, h: 3.45, seed: 6.1 },
  { x: 3.85, z: -2.7, r: 2.2, h: 3.8, seed: 7.4 },
  { x: 5.3, z: -1.8, r: 1.75, h: 2.4, seed: 8.8 },
];

/** Build a tall steep rocky peak with angular cliff faces (NOT a soft dome or plain cone). */
function buildRockyPeakGeo(radius: number, height: number, seed: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(radius * 1.02, 0),
    new THREE.Vector2(radius * 0.88, height * 0.22), // lower forested slope
    new THREE.Vector2(radius * 0.72, height * 0.42), // cliff bench
    new THREE.Vector2(radius * 0.56, height * 0.58), // steep cliff face
    new THREE.Vector2(radius * 0.46, height * 0.78), // upper rock shoulder
    new THREE.Vector2(radius * 0.28, height * 0.94), // craggy crest
    new THREE.Vector2(radius * 0.08, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 10);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const yn = v.y / Math.max(0.01, height);
    // Angular craggy facet displacement stronger on upper cliff faces
    const ang = Math.atan2(v.z, v.x);
    const ridge = Math.sin(ang * 3 + seed) * 0.14 + Math.cos(ang * 5 - seed * 1.4) * 0.09;
    const cliffStep = yn > 0.35 ? 1 + ridge : 1 + ridge * 0.45;
    v.x *= cliffStep;
    v.z *= cliffStep;
    if (yn > 0.88) {
      v.y += Math.sin(ang * 2 + seed) * 0.12;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  const faceted = geo.toNonIndexed();
  faceted.computeVertexNormals();
  geo.dispose();
  return faceted;
}

/** Sample lower-slope height for trees so trees sit ONLY on lower slopes below cliff faces. */
function sampleHillLowerSlopeY(x: number, z: number): { y: number; frac: number } {
  let maxY = 0;
  let maxFrac = 1;
  for (const h of SEVEN_HILLS) {
    const dx = x - h.x;
    const dz = z - h.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < h.r * 1.02) {
      const t = dist / h.r;
      const frac = Math.max(0, 1 - t);
      const y = h.h * Math.pow(frac, 1.32) * 0.88;
      if (y > maxY) {
        maxY = y;
        maxFrac = y / h.h;
      }
    }
  }
  return { y: maxY, frac: maxFrac };
}

interface HouseSpec {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotY: number;
  roof: 'gable' | 'flat' | 'hip';
  wallColor: string;
  roofColor: string;
  hasTank: boolean;
  delay: number;
}

interface LampSpec {
  x: number;
  z: number;
  rotY: number;
  delay: number;
}

/** Build the curved town road spline wrapping in front of the gopuram steps. */
function buildTownRoadCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.95, 0.08, 1.55),
    new THREE.Vector3(-3.8, 0.08, 2.75),
    new THREE.Vector3(-1.4, 0.08, 3.45),
    new THREE.Vector3(0.0, 0.08, 3.55),
    new THREE.Vector3(1.6, 0.08, 3.38),
    new THREE.Vector3(3.95, 0.08, 2.65),
    new THREE.Vector3(5.85, 0.08, 1.45),
  ]);
}

function buildRoadRibbonGeometry(curve: THREE.CatmullRomCurve3, width: number, segments = 48): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const left = p.clone().addScaledVector(right, -width * 0.5);
    const rt = p.clone().addScaledVector(right, width * 0.5);
    positions.push(left.x, left.y, left.z, rt.x, rt.y, rt.z);
    uvs.push(0, t * 6, 1, t * 6);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build a sculpted gable roof prism via ExtrudeGeometry. */
function buildGableRoofGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.56, 0);
  shape.lineTo(0.56, 0);
  shape.lineTo(0, 0.42);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.1, bevelEnabled: false });
  geo.translate(0, 0, -0.55);
  geo.computeVertexNormals();
  return geo;
}

/** Build a curved South-Indian barrel-vault crest (sala) for the gopuram top. */
function buildGopuramCrestGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.48, 0);
  shape.lineTo(0.48, 0);
  shape.quadraticCurveTo(0.52, 0.34, 0, 0.56);
  shape.quadraticCurveTo(-0.52, 0.34, -0.48, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.02, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
  geo.translate(0, 0, -0.51);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Build a sculpted kalasha (gold finial) via LatheGeometry. */
function buildKalashaGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.075, 0.04),
    new THREE.Vector2(0.09, 0.12),
    new THREE.Vector2(0.06, 0.2),
    new THREE.Vector2(0.025, 0.28),
    new THREE.Vector2(0.04, 0.33),
    new THREE.Vector2(0.008, 0.44),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

/** Build a rounded arched doorway cut frame via ExtrudeGeometry. */
function buildDoorwayArchGeo(): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  outer.moveTo(-0.42, 0);
  outer.lineTo(0.42, 0);
  outer.lineTo(0.42, 0.72);
  outer.absarc(0, 0.72, 0.42, 0, Math.PI, false);
  outer.closePath();

  const inner = new THREE.Path();
  inner.moveTo(-0.26, 0);
  inner.lineTo(0.26, 0);
  inner.lineTo(0.26, 0.65);
  inner.absarc(0, 0.65, 0.26, 0, Math.PI, false);
  inner.closePath();
  outer.holes.push(inner);

  const geo = new THREE.ExtrudeGeometry(outer, { depth: 0.26, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
  geo.translate(0, 0, -0.13);
  return geo;
}

/** Build a multi-lobe low-poly tree canopy (NOT a plain sphere/cone). */
function buildTreeCanopyGeo(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.18, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const bump = 1 + 0.22 * Math.sin(v.x * 16 + v.z * 11) + 0.14 * Math.cos(v.y * 14);
    v.x *= bump * 1.1;
    v.z *= bump * 1.1;
    v.y = v.y * (v.y > 0 ? 1.25 : 0.72) + 0.06;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  const faceted = geo.toNonIndexed();
  faceted.computeVertexNormals();
  geo.dispose();
  return faceted;
}

interface HomeIslandProps {
  position: [number, number, number];
  isActive: boolean;
  isMobile: boolean;
}

export const HomeIsland = memo(function HomeIsland({
  position,
  isActive,
  isMobile,
}: HomeIslandProps) {
  const arrivalClockRef = useRef(0);
  const sunGlowRef = useRef<THREE.Mesh>(null);
  const sunRaysGroupRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Group>(null);
  const birdsRef = useRef<THREE.Group>(null);
  const autoRef = useRef<THREE.Group>(null);
  const autoProgressRef = useRef(0.15);

  const windowsInstRef = useRef<THREE.InstancedMesh>(null);
  const lampsInstRef = useRef<THREE.InstancedMesh>(null);
  const lampPolesInstRef = useRef<THREE.InstancedMesh>(null);
  const lampArmsInstRef = useRef<THREE.InstancedMesh>(null);
  const lampPoolsInstRef = useRef<THREE.InstancedMesh>(null);
  const gopuramTrimInstRef = useRef<THREE.InstancedMesh>(null);
  const treeTrunksRef = useRef<THREE.InstancedMesh>(null);
  const treeCanopiesRef = useRef<THREE.InstancedMesh>(null);
  const wallInstRef = useRef<THREE.InstancedMesh>(null);
  const gableInstRef = useRef<THREE.InstancedMesh>(null);
  const hipInstRef = useRef<THREE.InstancedMesh>(null);
  const parapetInstRef = useRef<THREE.InstancedMesh>(null);
  const tankInstRef = useRef<THREE.InstancedMesh>(null);
  const sunRaysInstRef = useRef<THREE.InstancedMesh>(null);
  const palmTrunksRef = useRef<THREE.InstancedMesh>(null);
  const palmFrondsRef = useRef<THREE.InstancedMesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const hillTex = useMemo(() => getPaintedHillTexture(), []);
  const groundTex = useMemo(() => getPaintedGroundTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  // Round layered island base
  const islandGeo = useMemo(() => buildRoundIslandGeometry(7.25, 2.35, 1.7, isMobile ? 28 : 42), [isMobile]);

  // Seven tall rocky peaks with angular cliff faces
  const hillGeos = useMemo(
    () => SEVEN_HILLS.map((h) => buildRockyPeakGeo(h.r, h.h, h.seed)),
    [],
  );

  // Curved town road
  const roadCurve = useMemo(() => buildTownRoadCurve(), []);
  const roadGeo = useMemo(() => buildRoadRibbonGeometry(roadCurve, 0.92, isMobile ? 30 : 48), [roadCurve, isMobile]);
  const roadStripeGeo = useMemo(() => buildRoadRibbonGeometry(roadCurve, 0.06, isMobile ? 30 : 48), [roadCurve, isMobile]);

  // Architectural & organic geometries
  const gopuramCrestGeo = useMemo(() => buildGopuramCrestGeo(), []);
  const kalashaGeo = useMemo(() => buildKalashaGeo(), []);
  const archGeo = useMemo(() => buildDoorwayArchGeo(), []);
  const gableGeo = useMemo(() => buildGableRoofGeo(), []);
  const hipGeo = useMemo(() => new THREE.CylinderGeometry(0.28, 0.72, 0.36, 4), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sunGeo = useMemo(() => new THREE.CircleGeometry(3.45, 72), []);
  const rayGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.08, 0);
    s.lineTo(0.08, 0);
    s.lineTo(0.012, 1.38);
    s.lineTo(-0.012, 1.38);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);
  const canopyGeo = useMemo(() => buildTreeCanopyGeo(), []);
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.03, 0.055, 0.24, 6), []);
  const palmTrunkGeo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.08, 0.42, 0.03),
      new THREE.Vector3(0.22, 0.92, 0.08),
      new THREE.Vector3(0.32, 1.28, 0.1),
    ]);
    return new THREE.TubeGeometry(c, 7, 0.045, 6, false);
  }, []);
  const palmFrondGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.22, 0.16, 0.62, -0.08);
    s.quadraticCurveTo(0.25, -0.04, 0, 0);
    return new THREE.ShapeGeometry(s, 5);
  }, []);
  const cloudPuffGeo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.5, 1);
    g.scale(1.6, 0.68, 0.7);
    return g;
  }, []);
  const lampBulbGeo = useMemo(() => new THREE.SphereGeometry(0.65, 8, 8), []);
  const unitPlaneGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  // Deterministic houses (28 desktop / 14 mobile)
  const houses = useMemo<HouseSpec[]>(() => {
    const rand = mulberry32(31415);
    const list: HouseSpec[] = [];
    const targetCount = isMobile ? 14 : 28;
    const wallColors = [PALETTE.plasterCream, '#D6B892', '#C98E6B', '#6FA59E', '#E3C37A', '#C86D52'];
    const roofColors = [PALETTE.terracotta, '#8F3E28', '#524942', '#3E8C84', '#C47733'];
    const roofs: Array<'gable' | 'flat' | 'hip'> = ['gable', 'flat', 'hip'];

    // Candidate rings around town plaza, avoiding the gopuram steps & curved road
    let attempts = 0;
    while (list.length < targetCount && attempts < 900) {
      attempts++;
      const angle = rand() * Math.PI * 1.15 - Math.PI * 0.075;
      const band = rand();
      const radius = band < 0.45 ? 1.85 + rand() * 1.9 : 3.9 + rand() * 2.55;
      const x = Math.cos(angle) * radius * (rand() > 0.5 ? 1 : -1) * 1.05;
      const z = Math.abs(Math.sin(angle)) * radius * 0.88 + 0.15;

      // Stay inside round island & outside road centerline & gopuram core
      if (Math.hypot(x, z) > 6.35) continue;
      if (Math.abs(x) < 1.55 && z < 2.25) continue;
      if (z < 0.1) continue;

      // Keep clear of the road ribbon
      let tooCloseToRoad = false;
      for (let t = 0; t <= 1; t += 0.05) {
        const rp = roadCurve.getPointAt(t);
        if (Math.hypot(x - rp.x, z - rp.z) < 0.82) {
          tooCloseToRoad = true;
          break;
        }
      }
      if (tooCloseToRoad) continue;

      // Avoid overlap with existing houses
      let overlaps = false;
      for (const other of list) {
        if (Math.hypot(x - other.x, z - other.z) < 0.96) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      list.push({
        x,
        z,
        w: 0.54 + rand() * 0.34,
        d: 0.48 + rand() * 0.28,
        h: 0.38 + rand() * 0.34,
        rotY: Math.atan2(-x, -z) + (rand() - 0.5) * 0.4,
        roof: roofs[Math.floor(rand() * roofs.length)],
        wallColor: wallColors[Math.floor(rand() * wallColors.length)],
        roofColor: roofColors[Math.floor(rand() * roofColors.length)],
        hasTank: rand() > 0.42,
        delay: (list.length / targetCount) * 1.15,
      });
    }
    return list;
  }, [isMobile, roadCurve]);

  // Street lamps hugging the curved road
  const lamps = useMemo<LampSpec[]>(() => {
    const count = isMobile ? 6 : 10;
    return Array.from({ length: count }, (_, i) => {
      const t = 0.06 + (i / (count - 1)) * 0.88;
      const p = roadCurve.getPointAt(t);
      const tan = roadCurve.getTangentAt(t).normalize();
      const normal = new THREE.Vector3(-tan.z, 0, tan.x);
      const side = i % 2 === 0 ? 1 : -1;
      const lp = p.clone().addScaledVector(normal, side * 0.58);
      return {
        x: lp.x,
        z: lp.z,
        rotY: Math.atan2(-normal.x * side, -normal.z * side),
        delay: (i / count) * 1.25,
      };
    });
  }, [isMobile, roadCurve]);

  // 240 instanced trees ONLY on lower slopes (below steep upper cliff faces!)
  const hillTrees = useMemo(() => {
    const rand = mulberry32(9907);
    const target = isMobile ? 96 : 240;
    const items: Array<{ x: number; y: number; z: number; s: number; rot: number; tint: string }> = [];
    const tints = [PALETTE.foliageDark, PALETTE.foliageMid, '#4A8268', '#2E625C'];
    let tries = 0;
    while (items.length < target && tries < 3600) {
      tries++;
      const h = SEVEN_HILLS[Math.floor(rand() * SEVEN_HILLS.length)];
      const a = rand() * Math.PI * 2;
      // Only spawn along the outer lower skirt radius (0.58..0.98)
      const r = (0.58 + Math.sqrt(rand()) * 0.4) * h.r;
      const x = h.x + Math.cos(a) * r;
      const z = h.z + Math.sin(a) * r;
      if (Math.hypot(x, z) > 6.85) continue;
      if (z > -0.7) continue;
      const { y, frac } = sampleHillLowerSlopeY(x, z);
      // Strictly keep trees off upper rocky cliff faces!
      if (y < 0.08 || frac > 0.36) continue;
      items.push({
        x,
        y: y - 0.04,
        z,
        s: 0.72 + rand() * 0.56,
        rot: rand() * Math.PI * 2,
        tint: tints[Math.floor(rand() * tints.length)],
      });
    }
    return items;
  }, [isMobile]);

  // Coconut palms around the front town
  const palms = useMemo(() => {
    const pts: Array<[number, number, number]> = [
      [-4.6, 0.05, 3.6],
      [-2.85, 0.05, 4.7],
      [-1.05, 0.05, 5.2],
      [1.8, 0.05, 4.9],
      [3.95, 0.05, 3.9],
      [5.15, 0.05, 2.55],
      [-5.35, 0.05, 2.1],
      [0.35, 0.05, 5.55],
    ];
    return isMobile ? pts.slice(0, 5) : pts;
  }, [isMobile]);

  // Precomputed window instances (2–3 lit windows per house front/side)
  const windowSpecs = useMemo(() => {
    const arr: Array<{ matrix: THREE.Matrix4; delay: number }> = [];
    const dummy = new THREE.Object3D();
    for (const h of houses) {
      const localWins: Array<[number, number, number, number]> = [
        [-h.w * 0.22, h.h * 0.56, h.d * 0.51, 0],
        [h.w * 0.22, h.h * 0.56, h.d * 0.51, 0],
      ];
      if (h.w > 0.68) {
        localWins.push([h.w * 0.51, h.h * 0.55, 0, Math.PI / 2]);
      }
      localWins.forEach(([lx, ly, lz, ry], idx) => {
        const cos = Math.cos(h.rotY);
        const sin = Math.sin(h.rotY);
        const wx = h.x + lx * cos + lz * sin;
        const wz = h.z - lx * sin + lz * cos;
        dummy.position.set(wx, ly, wz);
        dummy.rotation.set(0, h.rotY + ry, 0);
        dummy.scale.set(0.11, 0.12, 0.02);
        dummy.updateMatrix();
        arr.push({ matrix: dummy.matrix.clone(), delay: h.delay + idx * 0.09 });
      });
    }
    return arr;
  }, [houses]);

  // Shared materials
  const mats = useMemo(() => {
    return {
      islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#D7C6B2', gradientMap: ramp }),
      islandTop: new THREE.MeshToonMaterial({ map: groundTex, color: '#BDA68E', gradientMap: ramp }),
      hill: new THREE.MeshToonMaterial({ map: hillTex, color: '#D4B698', gradientMap: ramp }),
      plaster: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.plasterCream, gradientMap: ramp }),
      gopuramWarm: new THREE.MeshToonMaterial({ map: plasterTex, color: '#F0CFA0', gradientMap: ramp }),
      gopuramSaffron: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.saffron, gradientMap: ramp }),
      gopuramTeal: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.teal, gradientMap: ramp }),
      gopuramRed: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.terracotta, gradientMap: ramp }),
      gold: new THREE.MeshToonMaterial({ color: PALETTE.gold, emissive: PALETTE.saffron, emissiveIntensity: 0.35, gradientMap: ramp }),
      doorGlow: new THREE.MeshBasicMaterial({ color: '#FFE082' }),
      stone: new THREE.MeshToonMaterial({ color: '#8A7B6D', gradientMap: ramp }),
      road: new THREE.MeshToonMaterial({ color: PALETTE.road, gradientMap: ramp }),
      roadLine: new THREE.MeshBasicMaterial({ color: PALETTE.cream, transparent: true, opacity: 0.55 }),
      sun: new THREE.MeshBasicMaterial({ color: PALETTE.sun }),
      sunRay: new THREE.MeshBasicMaterial({ color: PALETTE.saffron, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
      sunGlow: new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
      trunk: new THREE.MeshToonMaterial({ color: '#4B3629', gradientMap: ramp }),
      canopy: new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: ramp }),
      palmLeaf: new THREE.MeshToonMaterial({ color: '#3E8C84', gradientMap: ramp, side: THREE.DoubleSide }),
      wallInst: new THREE.MeshToonMaterial({ map: plasterTex, color: '#FFFFFF', gradientMap: ramp }),
      roofInst: new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: ramp }),
      tank: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
      lampPost: new THREE.MeshToonMaterial({ color: '#241F1C', gradientMap: ramp }),
      lampBulb: new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
      lampPool: new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
      winInst: new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
      cloud: new THREE.MeshToonMaterial({ color: '#3A312C', gradientMap: ramp, transparent: true, opacity: 0.82 }),
      bird: new THREE.MeshBasicMaterial({ color: PALETTE.night, side: THREE.DoubleSide }),
      autoYellow: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
      autoGreen: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
      autoDark: new THREE.MeshToonMaterial({ color: PALETTE.night, gradientMap: ramp }),
    };
  }, [glowTex, groundTex, hillTex, plasterTex, ramp, strataTex]);

  useEffect(() => {
    return () => {
      islandGeo.sideGeo.dispose();
      islandGeo.topGeo.dispose();
      hillGeos.forEach((g) => g.dispose());
      roadGeo.dispose();
      roadStripeGeo.dispose();
      gopuramCrestGeo.dispose();
      kalashaGeo.dispose();
      archGeo.dispose();
      gableGeo.dispose();
      hipGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sunGeo.dispose();
      rayGeo.dispose();
      canopyGeo.dispose();
      trunkGeo.dispose();
      palmTrunkGeo.dispose();
      palmFrondGeo.dispose();
      cloudPuffGeo.dispose();
      lampBulbGeo.dispose();
      unitPlaneGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [
    archGeo, boxEdges, boxGeo, canopyGeo, cloudPuffGeo, cylGeo, gableGeo, gopuramCrestGeo,
    hillGeos, hipGeo, islandGeo, kalashaGeo, lampBulbGeo, mats, palmFrondGeo, palmTrunkGeo, rayGeo,
    roadGeo, roadStripeGeo, sunGeo, trunkGeo, unitPlaneGeo,
  ]);

  // Populate static instanced meshes once
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // 24 sun rays
    if (sunRaysInstRef.current) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 3.62, Math.sin(a) * 3.62, -0.05);
        dummy.rotation.set(0, 0, a - Math.PI / 2);
        const lenScale = i % 2 === 0 ? 1.15 : 0.72;
        dummy.scale.set(1.0, lenScale, 1.0);
        dummy.updateMatrix();
        sunRaysInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      sunRaysInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // 200+ hill trees
    if (treeTrunksRef.current && treeCanopiesRef.current) {
      hillTrees.forEach((t, i) => {
        dummy.position.set(t.x, t.y + 0.09 * t.s, t.z);
        dummy.rotation.set(0, t.rot, 0);
        dummy.scale.setScalar(t.s);
        dummy.updateMatrix();
        treeTrunksRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, t.y + 0.28 * t.s, t.z);
        dummy.rotation.set(0, t.rot, 0);
        dummy.scale.setScalar(t.s * 1.18);
        dummy.updateMatrix();
        treeCanopiesRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(t.tint);
        treeCanopiesRef.current!.setColorAt(i, color);
      });
      treeTrunksRef.current.instanceMatrix.needsUpdate = true;
      treeCanopiesRef.current.instanceMatrix.needsUpdate = true;
      if (treeCanopiesRef.current.instanceColor) treeCanopiesRef.current.instanceColor.needsUpdate = true;
    }

    // Coconut palms (trunks + 6 arched fronds per palm)
    if (palmTrunksRef.current && palmFrondsRef.current) {
      let fi = 0;
      palms.forEach(([px, py, pz], i) => {
        const yaw = i * 1.7 + 0.4;
        dummy.position.set(px, py, pz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.setScalar(0.82 + (i % 3) * 0.14);
        dummy.updateMatrix();
        palmTrunksRef.current!.setMatrixAt(i, dummy.matrix);

        const s = 0.82 + (i % 3) * 0.14;
        const crownX = px + Math.cos(yaw) * 0.32 * s + Math.sin(yaw) * 0.1 * s;
        const crownZ = pz - Math.sin(yaw) * 0.32 * s + Math.cos(yaw) * 0.1 * s;
        const crownY = py + 1.26 * s;

        for (let k = 0; k < 6; k++) {
          dummy.position.set(crownX, crownY, crownZ);
          dummy.rotation.set(0.25, yaw + (k / 6) * Math.PI * 2, -0.35);
          dummy.scale.setScalar(s * 0.92);
          dummy.updateMatrix();
          palmFrondsRef.current!.setMatrixAt(fi++, dummy.matrix);
        }
      });
      palmTrunksRef.current.instanceMatrix.needsUpdate = true;
      palmFrondsRef.current.instanceMatrix.needsUpdate = true;
    }

    // House walls, roofs, and rooftop water tanks
    const gableList: HouseSpec[] = [];
    const hipList: HouseSpec[] = [];
    const flatList: HouseSpec[] = [];
    const tankList: HouseSpec[] = [];

    if (wallInstRef.current) {
      houses.forEach((h, i) => {
        dummy.position.set(h.x, h.h * 0.5 + 0.02, h.z);
        dummy.rotation.set(0, h.rotY, 0);
        dummy.scale.set(h.w, h.h, h.d);
        dummy.updateMatrix();
        wallInstRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(h.wallColor);
        wallInstRef.current!.setColorAt(i, color);

        if (h.roof === 'gable') gableList.push(h);
        else if (h.roof === 'hip') hipList.push(h);
        else flatList.push(h);
        if (h.hasTank) tankList.push(h);
      });
      wallInstRef.current.instanceMatrix.needsUpdate = true;
      if (wallInstRef.current.instanceColor) wallInstRef.current.instanceColor.needsUpdate = true;
    }

    if (gableInstRef.current) {
      gableList.forEach((h, i) => {
        dummy.position.set(h.x, h.h + 0.02, h.z);
        dummy.rotation.set(0, h.rotY, 0);
        dummy.scale.set(h.w * 1.02, 0.72, h.d * 0.96);
        dummy.updateMatrix();
        gableInstRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(h.roofColor);
        gableInstRef.current!.setColorAt(i, color);
      });
      gableInstRef.current.instanceMatrix.needsUpdate = true;
      if (gableInstRef.current.instanceColor) gableInstRef.current.instanceColor.needsUpdate = true;
    }

    if (hipInstRef.current) {
      hipList.forEach((h, i) => {
        dummy.position.set(h.x, h.h + 0.16, h.z);
        dummy.rotation.set(0, h.rotY + Math.PI / 4, 0);
        dummy.scale.set(h.w * 0.88, 0.85, h.d * 0.88);
        dummy.updateMatrix();
        hipInstRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(h.roofColor);
        hipInstRef.current!.setColorAt(i, color);
      });
      hipInstRef.current.instanceMatrix.needsUpdate = true;
      if (hipInstRef.current.instanceColor) hipInstRef.current.instanceColor.needsUpdate = true;
    }

    if (parapetInstRef.current) {
      flatList.forEach((h, i) => {
        dummy.position.set(h.x, h.h + 0.06, h.z);
        dummy.rotation.set(0, h.rotY, 0);
        dummy.scale.set(h.w * 1.06, 0.09, h.d * 1.06);
        dummy.updateMatrix();
        parapetInstRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(h.roofColor);
        parapetInstRef.current!.setColorAt(i, color);
      });
      parapetInstRef.current.instanceMatrix.needsUpdate = true;
      if (parapetInstRef.current.instanceColor) parapetInstRef.current.instanceColor.needsUpdate = true;
    }

    if (tankInstRef.current) {
      tankList.forEach((h, i) => {
        dummy.position.set(h.x + h.w * 0.18, h.h + (h.roof === 'flat' ? 0.2 : 0.24), h.z - h.d * 0.1);
        dummy.rotation.set(0, h.rotY, 0);
        dummy.scale.set(0.16, 0.18, 0.16);
        dummy.updateMatrix();
        tankInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      tankInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // Lit window matrices (initial dim state before arrival animation)
    if (windowsInstRef.current) {
      const dimCol = new THREE.Color('#2E2620');
      windowSpecs.forEach((w, i) => {
        windowsInstRef.current!.setMatrixAt(i, w.matrix);
        windowsInstRef.current!.setColorAt(i, dimCol);
      });
      windowsInstRef.current.instanceMatrix.needsUpdate = true;
      if (windowsInstRef.current.instanceColor) windowsInstRef.current.instanceColor.needsUpdate = true;
    }

    // Street lamp poles, arms, bulbs & soft ground pools (instanced — drops 20 draw calls!)
    if (lampPolesInstRef.current && lampArmsInstRef.current && lampsInstRef.current && lampPoolsInstRef.current) {
      const dimCol = new THREE.Color('#2B231E');
      lamps.forEach((l, i) => {
        dummy.position.set(l.x, 0.4, l.z);
        dummy.rotation.set(0, l.rotY, 0);
        dummy.scale.set(0.045, 0.72, 0.045);
        dummy.updateMatrix();
        lampPolesInstRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(l.x + Math.sin(l.rotY) * 0.08, 0.76, l.z + Math.cos(l.rotY) * 0.08);
        dummy.rotation.set(0, l.rotY, Math.PI / 2);
        dummy.scale.set(0.03, 0.18, 0.03);
        dummy.updateMatrix();
        lampArmsInstRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(l.x, 0.72, l.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.14);
        dummy.updateMatrix();
        lampsInstRef.current!.setMatrixAt(i, dummy.matrix);
        lampsInstRef.current!.setColorAt(i, dimCol);

        dummy.position.set(l.x, 0.095, l.z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.setScalar(1.05);
        dummy.updateMatrix();
        lampPoolsInstRef.current!.setMatrixAt(i, dummy.matrix);
        lampPoolsInstRef.current!.setColorAt(i, new THREE.Color('#000000'));
      });
      lampPolesInstRef.current.instanceMatrix.needsUpdate = true;
      lampArmsInstRef.current.instanceMatrix.needsUpdate = true;
      lampsInstRef.current.instanceMatrix.needsUpdate = true;
      lampPoolsInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // Gopuram decorative cornice & niche accents (instanced — drops ~28 draw calls!)
    if (gopuramTrimInstRef.current) {
      const tiers = [
        { y: 1.5, w: 2.32, d: 1.72, h: 0.56 },
        { y: 2.08, w: 2.04, d: 1.52, h: 0.52 },
        { y: 2.6, w: 1.78, d: 1.32, h: 0.48 },
        { y: 3.08, w: 1.54, d: 1.16, h: 0.44 },
        { y: 3.52, w: 1.32, d: 1.0, h: 0.4 },
        { y: 3.92, w: 1.12, d: 0.86, h: 0.36 },
        { y: 4.28, w: 0.94, d: 0.72, h: 0.32 },
      ];
      let gi = 0;
      const saffron = new THREE.Color(PALETTE.saffron);
      const gold = new THREE.Color(PALETTE.gold);
      const red = new THREE.Color(PALETTE.terracotta);
      for (const tier of tiers) {
        dummy.position.set(0, tier.y - tier.h * 0.42, 0.25);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(tier.w + 0.18, 0.1, tier.d + 0.16);
        dummy.updateMatrix();
        gopuramTrimInstRef.current.setMatrixAt(gi, dummy.matrix);
        gopuramTrimInstRef.current.setColorAt(gi++, saffron);

        dummy.position.set(0, tier.y, 0.25 + tier.d * 0.51);
        dummy.scale.set(tier.w * 0.24, tier.h * 0.56, 0.06);
        dummy.updateMatrix();
        gopuramTrimInstRef.current.setMatrixAt(gi, dummy.matrix);
        gopuramTrimInstRef.current.setColorAt(gi++, gold);

        dummy.position.set(-tier.w * 0.3, tier.y, 0.25 + tier.d * 0.51);
        dummy.scale.set(tier.w * 0.14, tier.h * 0.48, 0.05);
        dummy.updateMatrix();
        gopuramTrimInstRef.current.setMatrixAt(gi, dummy.matrix);
        gopuramTrimInstRef.current.setColorAt(gi++, red);

        dummy.position.set(tier.w * 0.3, tier.y, 0.25 + tier.d * 0.51);
        dummy.scale.set(tier.w * 0.14, tier.h * 0.48, 0.05);
        dummy.updateMatrix();
        gopuramTrimInstRef.current.setMatrixAt(gi, dummy.matrix);
        gopuramTrimInstRef.current.setColorAt(gi++, red);
      }
      gopuramTrimInstRef.current.instanceMatrix.needsUpdate = true;
      if (gopuramTrimInstRef.current.instanceColor) gopuramTrimInstRef.current.instanceColor.needsUpdate = true;
    }
  }, [hillTrees, houses, lamps, palms, windowSpecs]);

  const gableCount = useMemo(() => houses.filter((h) => h.roof === 'gable').length, [houses]);
  const hipCount = useMemo(() => houses.filter((h) => h.roof === 'hip').length, [houses]);
  const flatCount = useMemo(() => houses.filter((h) => h.roof === 'flat').length, [houses]);
  const tankCount = useMemo(() => houses.filter((h) => h.hasTank).length, [houses]);

  const tempColor = useMemo(() => new THREE.Color(), []);
  const dimWinColor = useMemo(() => new THREE.Color('#2E2620'), []);
  const litWinColor = useMemo(() => new THREE.Color('#FFD970'), []);
  const litLampColor = useMemo(() => new THREE.Color('#FFF0B8'), []);
  const offPoolColor = useMemo(() => new THREE.Color('#000000'), []);
  const onPoolColor = useMemo(() => new THREE.Color('#F7C843'), []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Arrival light-up sequence: windows & lamps light one by one over 1.5s
    if (isActive) {
      arrivalClockRef.current = Math.min(1.65, arrivalClockRef.current + dt);
    } else {
      arrivalClockRef.current = Math.max(0, arrivalClockRef.current - dt * 1.4);
    }
    const clock = arrivalClockRef.current;

    if (windowsInstRef.current && clock < 1.66) {
      let dirty = false;
      for (let i = 0; i < windowSpecs.length; i++) {
        const p = Math.max(0, Math.min(1, (clock - windowSpecs[i].delay) / 0.22));
        tempColor.lerpColors(dimWinColor, litWinColor, p);
        windowsInstRef.current.setColorAt(i, tempColor);
        dirty = true;
      }
      if (dirty && windowsInstRef.current.instanceColor) {
        windowsInstRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (lampsInstRef.current && lampPoolsInstRef.current && clock < 1.66) {
      for (let i = 0; i < lamps.length; i++) {
        const p = Math.max(0, Math.min(1, (clock - lamps[i].delay) / 0.24));
        tempColor.lerpColors(dimWinColor, litLampColor, p);
        lampsInstRef.current.setColorAt(i, tempColor);
        tempColor.lerpColors(offPoolColor, onPoolColor, p * 0.72);
        lampPoolsInstRef.current.setColorAt(i, tempColor);
      }
      if (lampsInstRef.current.instanceColor) lampsInstRef.current.instanceColor.needsUpdate = true;
      if (lampPoolsInstRef.current.instanceColor) lampPoolsInstRef.current.instanceColor.needsUpdate = true;
    }

    // 2. Slow sun rays turn & soft breathing glow
    if (sunRaysGroupRef.current) {
      sunRaysGroupRef.current.rotation.z = t * 0.045;
    }
    if (sunGlowRef.current) {
      const s = 1 + Math.sin(t * 0.9) * 0.055;
      sunGlowRef.current.scale.set(11.4 * s, 11.4 * s, 1);
    }

    // 3. Drifting clouds
    if (cloudsRef.current) {
      cloudsRef.current.children.forEach((c, i) => {
        const speed = 0.22 + i * 0.07;
        c.position.x = ((c.position.x + speed * dt + 8.5) % 17) - 8.5;
      });
    }

    // 4. Flapping birds circling lazily around the sun & gopuram
    if (birdsRef.current) {
      birdsRef.current.children.forEach((b, i) => {
        const ang = t * (0.28 + i * 0.03) + i * 1.4;
        b.position.set(
          Math.cos(ang) * (3.6 + i * 0.45),
          4.1 + Math.sin(ang * 2) * 0.32 + i * 0.28,
          -2.8 + Math.sin(ang) * 1.6,
        );
        b.rotation.y = -ang;
        const flap = Math.sin(t * 7.5 + i * 2.1) * 0.42;
        if (b.children[0]) b.children[0].rotation.z = flap;
        if (b.children[1]) b.children[1].rotation.z = -flap;
      });
    }

    // 5. Tiny auto-rickshaw looping smoothly along the curved road
    if (autoRef.current) {
      autoProgressRef.current = (autoProgressRef.current + dt * 0.068) % 1;
      const p = roadCurve.getPointAt(autoProgressRef.current);
      const tan = roadCurve.getTangentAt(autoProgressRef.current).normalize();
      autoRef.current.position.set(p.x, p.y + 0.05, p.z);
      autoRef.current.rotation.y = Math.atan2(tan.x, tan.z);
    }
  });

  // 7-tier carved gopuram data (biggest object on the island!)
  const gopuramTiers = useMemo(
    () => [
      { y: 1.5, w: 2.32, d: 1.72, h: 0.56, mat: 'gopuramWarm' as const },
      { y: 2.08, w: 2.04, d: 1.52, h: 0.52, mat: 'gopuramRed' as const },
      { y: 2.6, w: 1.78, d: 1.32, h: 0.48, mat: 'gopuramWarm' as const },
      { y: 3.08, w: 1.54, d: 1.16, h: 0.44, mat: 'gopuramSaffron' as const },
      { y: 3.52, w: 1.32, d: 1.0, h: 0.4, mat: 'gopuramWarm' as const },
      { y: 3.92, w: 1.12, d: 0.86, h: 0.36, mat: 'gopuramTeal' as const },
      { y: 4.28, w: 0.94, d: 0.72, h: 0.32, mat: 'gopuramWarm' as const },
    ],
    [],
  );

  return (
    <group position={position} name="island-home-finished">
      {/* Fake painted floating contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.55, 0]} scale={[16.5, 16.5, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
      </mesh>

      {/* ============ ROUND MINIATURE ISLAND WITH ROCK LAYERS ============ */}
      <mesh geometry={islandGeo.sideGeo} material={mats.islandSide} />
      <mesh geometry={islandGeo.sideGeo} material={inkMat} scale={[1.018, 1.018, 1.018]} />
      <mesh geometry={islandGeo.topGeo} material={mats.islandTop} />

      {/* ============ HUGE SMOOTH SUN (72 segments) + 24 RAYS + GLOW ============ */}
      <group position={[0.1, 4.15, -5.2]}>
        <mesh ref={sunGlowRef} material={mats.sunGlow} position={[0, 0, -0.25]} scale={[11.4, 11.4, 1]}>
          <planeGeometry args={[1, 1]} />
        </mesh>
        <mesh geometry={sunGeo} material={mats.sun} />
        <group ref={sunRaysGroupRef}>
          <instancedMesh ref={sunRaysInstRef} args={[rayGeo, mats.sunRay, 24]} />
        </group>
      </group>

      {/* ============ SEVEN ROUNDED ROCKY HILLS + 200+ INSTANCED TREES ============ */}
      {SEVEN_HILLS.map((h, i) => (
        <group key={i} position={[h.x, -0.02, h.z]}>
          <mesh geometry={hillGeos[i]} material={mats.hill} />
          <mesh geometry={hillGeos[i]} material={inkMat} scale={[1.032, 1.028, 1.032]} />
        </group>
      ))}
      <instancedMesh ref={treeTrunksRef} args={[trunkGeo, mats.trunk, hillTrees.length]} />
      <instancedMesh ref={treeCanopiesRef} args={[canopyGeo, mats.canopy, hillTrees.length]} />

      {/* ============ CENTRE: 7-TIER CARVED GOPURAM (BIGGEST OBJECT) ============ */}
      <group position={[0, 0.04, 0.25]} name="tirupati-gopuram">
        {/* Stepped carved stone plinth */}
        <mesh position={[0, 0.14, 0]} scale={[3.25, 0.28, 2.45]} geometry={boxGeo} material={mats.stone} />
        <lineSegments position={[0, 0.14, 0]} scale={[3.25, 0.28, 2.45]} geometry={boxEdges} material={edgeMat} />

        {/* Stone steps leading down toward town road */}
        {[0, 1, 2, 3].map((s) => (
          <mesh
            key={s}
            position={[0, 0.04 + (3 - s) * 0.055, 1.32 + s * 0.22]}
            scale={[1.4, 0.07, 0.28]}
            geometry={boxGeo}
            material={mats.stone}
          />
        ))}

        {/* Ground base walls & lit arched doorway */}
        <mesh position={[0, 0.86, 0]} scale={[2.6, 1.18, 1.92]} geometry={boxGeo} material={mats.plaster} />
        <lineSegments position={[0, 0.86, 0]} scale={[2.6, 1.18, 1.92]} geometry={boxEdges} material={edgeMat} />
        {/* Warm glowing inner doorway */}
        <mesh position={[0, 0.56, 0.94]} scale={[0.56, 0.88, 0.08]} geometry={boxGeo} material={mats.doorGlow} />
        <mesh position={[0, 0.28, 0.96]} geometry={archGeo} material={mats.gopuramSaffron} />
        {/* Side pilasters */}
        <mesh position={[-0.96, 0.82, 0.98]} scale={[0.2, 1.08, 0.12]} geometry={boxGeo} material={mats.gopuramRed} />
        <mesh position={[0.96, 0.82, 0.98]} scale={[0.2, 1.08, 0.12]} geometry={boxGeo} material={mats.gopuramRed} />
        {/* Warm lantern glow spill in front of temple doorway */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 1.75]} scale={[2.4, 1.8, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={glowTex} transparent opacity={0.62} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>

        {/* 7 distinct carved tiers tapering upward (cornices & niches instanced for low draw calls) */}
        {gopuramTiers.map((tier, idx) => (
          <group key={idx} position={[0, tier.y, 0]}>
            <mesh scale={[tier.w, tier.h, tier.d]} geometry={boxGeo} material={mats[tier.mat]} />
            <lineSegments scale={[tier.w, tier.h, tier.d]} geometry={boxEdges} material={edgeMat} />
          </group>
        ))}

        {/* Barrel-vault crest (sala) + 5 gold finials (kalashas) with crisp ink outline against sun */}
        <mesh position={[0, 4.44, 0]} geometry={gopuramCrestGeo} material={mats.gopuramSaffron} />
        <mesh position={[0, 4.44, 0]} geometry={gopuramCrestGeo} material={inkMat} scale={[1.055, 1.055, 1.055]} />
        {[-0.36, -0.18, 0, 0.18, 0.36].map((kx, i) => (
          <group key={i} position={[kx, 4.96, 0]} scale={i === 2 ? 1.28 : 1.0}>
            <mesh geometry={kalashaGeo} material={mats.gold} />
            <mesh geometry={kalashaGeo} material={inkMat} scale={[1.22, 1.08, 1.22]} />
          </group>
        ))}
      </group>
      <instancedMesh ref={gopuramTrimInstRef} args={[boxGeo, mats.roofInst, 28]} />

      {/* ============ CURVED ROAD + STREET LAMPS (INSTANCED) ============ */}
      <mesh geometry={roadGeo} material={mats.road} />
      <mesh position={[0, 0.008, 0]} geometry={roadStripeGeo} material={mats.roadLine} />

      <instancedMesh ref={lampPolesInstRef} args={[cylGeo, mats.lampPost, lamps.length]} />
      <instancedMesh ref={lampArmsInstRef} args={[cylGeo, mats.lampPost, lamps.length]} />
      <instancedMesh ref={lampsInstRef} args={[lampBulbGeo, mats.lampBulb, lamps.length]} />
      <instancedMesh ref={lampPoolsInstRef} args={[unitPlaneGeo, mats.lampPool, lamps.length]} />

      {/* ============ 25+ HOUSES, VARIED ROOFS, WATER TANKS, WINDOWS, COCONUT TREES ============ */}
      <instancedMesh ref={wallInstRef} args={[boxGeo, mats.wallInst, houses.length]} />
      {gableCount > 0 && <instancedMesh ref={gableInstRef} args={[gableGeo, mats.roofInst, gableCount]} />}
      {hipCount > 0 && <instancedMesh ref={hipInstRef} args={[hipGeo, mats.roofInst, hipCount]} />}
      {flatCount > 0 && <instancedMesh ref={parapetInstRef} args={[boxGeo, mats.roofInst, flatCount]} />}
      {tankCount > 0 && <instancedMesh ref={tankInstRef} args={[cylGeo, mats.tank, tankCount]} />}
      <instancedMesh ref={windowsInstRef} args={[boxGeo, mats.winInst, windowSpecs.length]} />
      <instancedMesh ref={palmTrunksRef} args={[palmTrunkGeo, mats.trunk, palms.length]} />
      <instancedMesh ref={palmFrondsRef} args={[palmFrondGeo, mats.palmLeaf, palms.length * 6]} />

      {/* ============ TINY MOVING AUTO-RICKSHAW ============ */}
      <group ref={autoRef} name="auto-rickshaw" scale={1.28}>
        <mesh position={[0, 0.16, 0]} scale={[0.24, 0.18, 0.38]} geometry={boxGeo} material={mats.autoGreen} />
        <mesh position={[0, 0.31, -0.02]} scale={[0.23, 0.15, 0.34]} geometry={boxGeo} material={mats.autoYellow} />
        <mesh position={[0, 0.25, 0.17]} scale={[0.16, 0.1, 0.04]} geometry={boxGeo} material={mats.doorGlow} />
        <mesh position={[0, 0.06, 0.16]} rotation={[0, 0, Math.PI / 2]} scale={[0.1, 0.06, 0.1]} geometry={cylGeo} material={mats.autoDark} />
        <mesh position={[-0.12, 0.06, -0.14]} rotation={[0, 0, Math.PI / 2]} scale={[0.1, 0.05, 0.1]} geometry={cylGeo} material={mats.autoDark} />
        <mesh position={[0.12, 0.06, -0.14]} rotation={[0, 0, Math.PI / 2]} scale={[0.1, 0.05, 0.1]} geometry={cylGeo} material={mats.autoDark} />
        {/* Soft headlight cone */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0.45]} scale={[0.42, 0.58, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={glowTex} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>

      {/* ============ DRIFTING CLOUDS ============ */}
      <group ref={cloudsRef}>
        {[
          [-5.2, 5.2, -5.6, 1.0],
          [3.6, 5.75, -5.8, 0.86],
          [-0.8, 6.2, -6.1, 0.72],
        ].map(([cx, cy, cz, cs], i) => (
          <group key={i} position={[cx, cy, cz]} scale={cs}>
            <mesh geometry={cloudPuffGeo} material={mats.cloud} />
            <mesh position={[0.62, -0.1, 0.06]} scale={[0.72, 0.78, 0.9]} geometry={cloudPuffGeo} material={mats.cloud} />
            <mesh position={[-0.58, -0.08, 0.04]} scale={[0.65, 0.72, 0.9]} geometry={cloudPuffGeo} material={mats.cloud} />
          </group>
        ))}
      </group>

      {/* ============ FLAPPING BIRDS ============ */}
      <group ref={birdsRef}>
        {[0, 1, 2, 3, 4].map((i) => (
          <group key={i} scale={0.75 + (i % 2) * 0.25}>
            <mesh position={[0.12, 0, 0]} rotation={[0, 0, 0.25]} geometry={boxGeo} scale={[0.24, 0.025, 0.08]} material={mats.bird} />
            <mesh position={[-0.12, 0, 0]} rotation={[0, 0, -0.25]} geometry={boxGeo} scale={[0.24, 0.025, 0.08]} material={mats.bird} />
          </group>
        ))}
      </group>
    </group>
  );
});
