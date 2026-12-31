import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HomeCc0Props } from './HomeCc0Props';
import {
  PALETTE,
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getInkOutlineMaterial,
  getPaintedGroundTexture,
  getPaintedHillTexture,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
  mulberry32,
} from '../dioramaArt';

export type HomeInteractTarget = 'houses' | 'gopuram' | 'sun';

export interface HomeSkyPreset {
  name: string;
  bg: string;
  sun: string;
  ray: string;
  cloud: string;
  glow: string;
}

export const HOME_SKY_PRESETS: HomeSkyPreset[] = [
  { name: 'Warm night', bg: '#15110F', sun: PALETTE.sun, ray: PALETTE.saffron, cloud: '#3A312C', glow: '#FFCE6B' },
  { name: 'Golden dusk', bg: '#2D1822', sun: '#FF9E44', ray: '#E0452F', cloud: '#5A3138', glow: '#FF7B54' },
  { name: 'Starry indigo', bg: '#0F172A', sun: '#EFE6D2', ray: '#3E8C84', cloud: '#263449', glow: '#7DE2D1' },
];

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

const GOPURAM_TIERS = [
  { y: 1.5, w: 2.32, d: 1.72, h: 0.56, color: '#F0CFA0' },
  { y: 2.08, w: 2.04, d: 1.52, h: 0.52, color: PALETTE.terracotta },
  { y: 2.6, w: 1.78, d: 1.32, h: 0.48, color: '#F0CFA0' },
  { y: 3.08, w: 1.54, d: 1.16, h: 0.44, color: PALETTE.saffron },
  { y: 3.52, w: 1.32, d: 1.0, h: 0.4, color: '#F0CFA0' },
  { y: 3.92, w: 1.12, d: 0.86, h: 0.36, color: PALETTE.teal },
  { y: 4.28, w: 0.94, d: 0.72, h: 0.32, color: '#F0CFA0' },
];

const HOVER_LABELS: Record<HomeInteractTarget, string> = {
  houses: 'Houses · Toggle window lights',
  gopuram: 'Gopuram · Soft golden glow',
  sun: 'Sun · Change the sky',
};

/** Build a tall steep rocky peak with angular cliff faces (NOT a soft dome or plain cone). */
function buildRockyPeakGeo(radius: number, height: number, seed: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(radius * 1.02, 0),
    new THREE.Vector2(radius * 0.88, height * 0.22),
    new THREE.Vector2(radius * 0.72, height * 0.42),
    new THREE.Vector2(radius * 0.56, height * 0.58),
    new THREE.Vector2(radius * 0.46, height * 0.78),
    new THREE.Vector2(radius * 0.28, height * 0.94),
    new THREE.Vector2(radius * 0.08, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 10);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const yn = v.y / Math.max(0.01, height);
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
  housesLit?: boolean;
  gopuramGlowOn?: boolean;
  skyPresetIndex?: number;
  hoveredTarget?: HomeInteractTarget | null;
  hoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onInteract?: (target: HomeInteractTarget) => void;
  onHoverChange?: (target: HomeInteractTarget | null) => void;
}

export const HomeIsland = memo(function HomeIsland({
  position,
  isActive,
  isMobile,
  housesLit = true,
  gopuramGlowOn = false,
  skyPresetIndex = 0,
  hoveredTarget = null,
  hoverLabelRef,
  onInteract,
  onHoverChange,
}: HomeIslandProps) {
  const { camera, size } = useThree();
  const arrivalClockRef = useRef(0);
  const windowWaveRef = useRef(1.8);
  const lastHousesLitRef = useRef(housesLit);
  const gopuramGlowMixRef = useRef(0);
  const sunGlowRef = useRef<THREE.Mesh>(null);
  const gopuramAuraRef = useRef<THREE.Mesh>(null);
  const gopuramGroundGlowRef = useRef<THREE.Mesh>(null);
  const sunRaysGroupRef = useRef<THREE.Group>(null);
  const autoRef = useRef<THREE.Group>(null);
  const autoProgressRef = useRef(0.15);

  const windowsInstRef = useRef<THREE.InstancedMesh>(null);
  const lampsInstRef = useRef<THREE.InstancedMesh>(null);
  const lampPolesInstRef = useRef<THREE.InstancedMesh>(null);
  const lampPoolsInstRef = useRef<THREE.InstancedMesh>(null);
  const gopuramTiersInstRef = useRef<THREE.InstancedMesh>(null);
  const gopuramStepsInstRef = useRef<THREE.InstancedMesh>(null);
  const gopuramTrimInstRef = useRef<THREE.InstancedMesh>(null);
  const kalashaInstRef = useRef<THREE.InstancedMesh>(null);
  const kalashaInkInstRef = useRef<THREE.InstancedMesh>(null);
  const cloudInstRef = useRef<THREE.InstancedMesh>(null);
  const birdInstRef = useRef<THREE.InstancedMesh>(null);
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

  const dummyTmp = useMemo(() => new THREE.Object3D(), []);
  const projTmp = useMemo(() => new THREE.Vector3(), []);
  const targetSunCol = useMemo(() => new THREE.Color(), []);
  const targetRayCol = useMemo(() => new THREE.Color(), []);
  const targetCloudCol = useMemo(() => new THREE.Color(), []);
  const targetGlowCol = useMemo(() => new THREE.Color(), []);

  const ramp = useMemo(() => getToonRamp(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const hillTex = useMemo(() => getPaintedHillTexture(), []);
  const groundTex = useMemo(() => getPaintedGroundTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);

  // Round layered island base
  const islandGeo = useMemo(() => buildRoundIslandGeometry(7.25, 2.35, 1.7, isMobile ? 28 : 42), [isMobile]);

  // Seven hills MERGED into 1 mesh + 1 ink mesh (-12 draw calls!)
  const mergedHillsGeo = useMemo(() => {
    const parts = SEVEN_HILLS.map((h) => {
      const g = buildRockyPeakGeo(h.r, h.h, h.seed);
      g.translate(h.x, -0.02, h.z);
      return g;
    });
    const merged = mergeGeometries(parts, false);
    parts.forEach((g) => g.dispose());
    return merged!;
  }, []);

  const mergedHillsInkGeo = useMemo(() => {
    const parts = SEVEN_HILLS.map((h) => {
      const g = buildRockyPeakGeo(h.r * 1.032, h.h * 1.028, h.seed);
      g.translate(h.x, -0.02, h.z);
      return g;
    });
    const merged = mergeGeometries(parts, false);
    parts.forEach((g) => g.dispose());
    return merged!;
  }, []);

  const roadCurve = useMemo(() => buildTownRoadCurve(), []);
  const roadGeo = useMemo(() => buildRoadRibbonGeometry(roadCurve, 0.92, isMobile ? 30 : 48), [roadCurve, isMobile]);
  const roadStripeGeo = useMemo(() => buildRoadRibbonGeometry(roadCurve, 0.06, isMobile ? 30 : 48), [roadCurve, isMobile]);

  const gopuramCrestGeo = useMemo(() => buildGopuramCrestGeo(), []);
  const kalashaGeo = useMemo(() => buildKalashaGeo(), []);
  const archGeo = useMemo(() => buildDoorwayArchGeo(), []);
  const gableGeo = useMemo(() => buildGableRoofGeo(), []);
  const hipGeo = useMemo(() => new THREE.CylinderGeometry(0.28, 0.72, 0.36, 4), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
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

    let attempts = 0;
    while (list.length < targetCount && attempts < 900) {
      attempts++;
      const angle = rand() * Math.PI * 1.15 - Math.PI * 0.075;
      const band = rand();
      const radius = band < 0.45 ? 1.85 + rand() * 1.9 : 3.9 + rand() * 2.55;
      const x = Math.cos(angle) * radius * (rand() > 0.5 ? 1 : -1) * 1.05;
      const z = Math.abs(Math.sin(angle)) * radius * 0.88 + 0.15;

      if (Math.hypot(x, z) > 6.35) continue;
      if (Math.abs(x) < 1.55 && z < 2.25) continue;
      if (z < 0.1) continue;

      let tooCloseToRoad = false;
      for (let t = 0; t <= 1; t += 0.05) {
        const rp = roadCurve.getPointAt(t);
        if (Math.hypot(x - rp.x, z - rp.z) < 0.82) {
          tooCloseToRoad = true;
          break;
        }
      }
      if (tooCloseToRoad) continue;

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
        delay: (list.length / targetCount) * 1.05,
      });
    }
    return list;
  }, [isMobile, roadCurve]);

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
      const r = (0.58 + Math.sqrt(rand()) * 0.4) * h.r;
      const x = h.x + Math.cos(a) * r;
      const z = h.z + Math.sin(a) * r;
      if (Math.hypot(x, z) > 6.85) continue;
      if (z > -0.7) continue;
      const { y, frac } = sampleHillLowerSlopeY(x, z);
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

  // Windows on BOTH front & back walls so EVERY house glows vividly toward the camera!
  const windowSpecs = useMemo(() => {
    const arr: Array<{ matrix: THREE.Matrix4; delay: number }> = [];
    const dummy = new THREE.Object3D();
    for (const h of houses) {
      const localWins: Array<[number, number, number, number]> = [
        [-h.w * 0.22, h.h * 0.56, h.d * 0.515, 0],
        [h.w * 0.22, h.h * 0.56, h.d * 0.515, 0],
        [-h.w * 0.22, h.h * 0.56, -h.d * 0.515, 0],
        [h.w * 0.22, h.h * 0.56, -h.d * 0.515, 0],
      ];
      if (h.w > 0.68) {
        localWins.push([h.w * 0.515, h.h * 0.55, 0, Math.PI / 2]);
      }
      localWins.forEach(([lx, ly, lz, ry], idx) => {
        const cos = Math.cos(h.rotY);
        const sin = Math.sin(h.rotY);
        const wx = h.x + lx * cos + lz * sin;
        const wz = h.z - lx * sin + lz * cos;
        dummy.position.set(wx, ly, wz);
        dummy.rotation.set(0, h.rotY + ry, 0);
        dummy.scale.set(0.13, 0.14, 0.025);
        dummy.updateMatrix();
        arr.push({ matrix: dummy.matrix.clone(), delay: h.delay + (idx % 3) * 0.07 });
      });
    }
    return arr;
  }, [houses]);

  const cloudsData = useMemo(
    () => [
      { x: -5.2, y: 5.2, z: -5.6, s: 1.0, speed: 0.22 },
      { x: 3.6, y: 5.75, z: -5.8, s: 0.86, speed: 0.29 },
      { x: -0.8, y: 6.2, z: -6.1, s: 0.72, speed: 0.36 },
    ],
    [],
  );

  // Stable materials — zero churn on hover/toggle!
  const mats = useMemo(() => {
    return {
      islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#D7C6B2', gradientMap: ramp }),
      islandTop: new THREE.MeshToonMaterial({ map: groundTex, color: '#BDA68E', gradientMap: ramp }),
      hill: new THREE.MeshToonMaterial({ map: hillTex, color: '#D4B698', gradientMap: ramp }),
      plaster: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.plasterCream, gradientMap: ramp }),
      gopuramTier: new THREE.MeshToonMaterial({ map: plasterTex, color: '#FFFFFF', gradientMap: ramp }),
      gopuramSaffron: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.saffron, gradientMap: ramp }),
      gopuramRed: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.terracotta, gradientMap: ramp }),
      gold: new THREE.MeshToonMaterial({ color: PALETTE.gold, emissive: PALETTE.saffron, emissiveIntensity: 0.35, gradientMap: ramp }),
      doorGlow: new THREE.MeshBasicMaterial({ color: '#FFE082' }),
      stone: new THREE.MeshToonMaterial({ color: '#8A7B6D', gradientMap: ramp }),
      road: new THREE.MeshToonMaterial({ color: PALETTE.road, gradientMap: ramp }),
      roadLine: new THREE.MeshBasicMaterial({ color: PALETTE.cream, transparent: true, opacity: 0.55 }),
      sun: new THREE.MeshBasicMaterial({ color: PALETTE.sun }),
      sunRay: new THREE.MeshBasicMaterial({ color: PALETTE.saffron, transparent: true, opacity: 0.76, side: THREE.DoubleSide }),
      sunGlow: new THREE.MeshBasicMaterial({ map: glowTex, color: '#FFCE6B', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
      gopuramAura: new THREE.MeshBasicMaterial({ map: glowTex, color: '#FFD447', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }),
      gopuramFloorGlow: new THREE.MeshBasicMaterial({ map: glowTex, color: '#FFCE6B', transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false }),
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

  // Update pointer cursor cleanly on hover
  useEffect(() => {
    document.body.style.cursor = hoveredTarget ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredTarget]);

  // Trigger dramatic window wave whenever user toggles housesLit
  useEffect(() => {
    if (housesLit !== lastHousesLitRef.current) {
      lastHousesLitRef.current = housesLit;
      windowWaveRef.current = 0;
    }
  }, [housesLit]);

  // Clean disposal on unmount ONLY
  useEffect(() => {
    return () => {
      islandGeo.sideGeo.dispose();
      islandGeo.topGeo.dispose();
      mergedHillsGeo.dispose();
      mergedHillsInkGeo.dispose();
      roadGeo.dispose();
      roadStripeGeo.dispose();
      gopuramCrestGeo.dispose();
      kalashaGeo.dispose();
      archGeo.dispose();
      gableGeo.dispose();
      hipGeo.dispose();
      boxGeo.dispose();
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
    archGeo, boxGeo, canopyGeo, cloudPuffGeo, cylGeo, gableGeo, gopuramCrestGeo,
    hipGeo, islandGeo, kalashaGeo, lampBulbGeo, mats, mergedHillsGeo, mergedHillsInkGeo,
    palmFrondGeo, palmTrunkGeo, rayGeo, roadGeo, roadStripeGeo, sunGeo, trunkGeo, unitPlaneGeo,
  ]);

  // Populate static instanced meshes once
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (sunRaysInstRef.current) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 3.62, Math.sin(a) * 3.62, -0.05);
        dummy.rotation.set(0, 0, a - Math.PI / 2);
        dummy.scale.set(1.0, i % 2 === 0 ? 1.15 : 0.72, 1.0);
        dummy.updateMatrix();
        sunRaysInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      sunRaysInstRef.current.instanceMatrix.needsUpdate = true;
    }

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

    if (palmTrunksRef.current && palmFrondsRef.current) {
      let fi = 0;
      palms.forEach(([px, py, pz], i) => {
        const yaw = i * 1.7 + 0.4;
        dummy.position.set(px, py, pz);
        dummy.rotation.set(0, yaw, 0);
        const s = 0.82 + (i % 3) * 0.14;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        palmTrunksRef.current!.setMatrixAt(i, dummy.matrix);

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

    if (windowsInstRef.current) {
      const dimCol = new THREE.Color('#2E2620');
      windowSpecs.forEach((w, i) => {
        windowsInstRef.current!.setMatrixAt(i, w.matrix);
        windowsInstRef.current!.setColorAt(i, dimCol);
      });
      windowsInstRef.current.instanceMatrix.needsUpdate = true;
      if (windowsInstRef.current.instanceColor) windowsInstRef.current.instanceColor.needsUpdate = true;
    }

    if (lampPolesInstRef.current && lampsInstRef.current && lampPoolsInstRef.current) {
      const dimCol = new THREE.Color('#2B231E');
      lamps.forEach((l, i) => {
        dummy.position.set(l.x, 0.4, l.z);
        dummy.rotation.set(0, l.rotY, 0);
        dummy.scale.set(0.045, 0.72, 0.045);
        dummy.updateMatrix();
        lampPolesInstRef.current!.setMatrixAt(i * 2, dummy.matrix);

        dummy.position.set(l.x + Math.sin(l.rotY) * 0.08, 0.76, l.z + Math.cos(l.rotY) * 0.08);
        dummy.rotation.set(0, l.rotY, Math.PI / 2);
        dummy.scale.set(0.03, 0.18, 0.03);
        dummy.updateMatrix();
        lampPolesInstRef.current!.setMatrixAt(i * 2 + 1, dummy.matrix);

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
      lampsInstRef.current.instanceMatrix.needsUpdate = true;
      lampPoolsInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // Instanced gopuram 7 tier bodies + ground-floor base (index 7) (-7 draw calls)
    if (gopuramTiersInstRef.current) {
      GOPURAM_TIERS.forEach((tier, i) => {
        dummy.position.set(0, tier.y, 0.25);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(tier.w, tier.h, tier.d);
        dummy.updateMatrix();
        gopuramTiersInstRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(tier.color);
        gopuramTiersInstRef.current!.setColorAt(i, color);
      });
      dummy.position.set(0, 0.9, 0.25);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(2.6, 1.18, 1.92);
      dummy.updateMatrix();
      gopuramTiersInstRef.current!.setMatrixAt(7, dummy.matrix);
      color.set(PALETTE.plasterCream);
      gopuramTiersInstRef.current!.setColorAt(7, color);

      gopuramTiersInstRef.current.instanceMatrix.needsUpdate = true;
      if (gopuramTiersInstRef.current.instanceColor) gopuramTiersInstRef.current.instanceColor.needsUpdate = true;
    }

    // Instanced gopuram 4 stone steps + stepped plinth (index 4) (-4 draw calls)
    if (gopuramStepsInstRef.current) {
      for (let s = 0; s < 4; s++) {
        dummy.position.set(0, 0.04 + (3 - s) * 0.055, 0.25 + 1.32 + s * 0.22);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.4, 0.07, 0.28);
        dummy.updateMatrix();
        gopuramStepsInstRef.current.setMatrixAt(s, dummy.matrix);
      }
      dummy.position.set(0, 0.18, 0.25);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(3.25, 0.28, 2.45);
      dummy.updateMatrix();
      gopuramStepsInstRef.current.setMatrixAt(4, dummy.matrix);
      gopuramStepsInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // Instanced 5 gold kalashas + ink outlines (-8 draw calls)
    if (kalashaInstRef.current && kalashaInkInstRef.current) {
      [-0.36, -0.18, 0, 0.18, 0.36].forEach((kx, i) => {
        const s = i === 2 ? 1.28 : 1.0;
        dummy.position.set(kx, 5.0, 0.25);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        kalashaInstRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.scale.set(s * 1.22, s * 1.08, s * 1.22);
        dummy.updateMatrix();
        kalashaInkInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      kalashaInstRef.current.instanceMatrix.needsUpdate = true;
      kalashaInkInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // Gopuram decorative cornice & niche accents
    if (gopuramTrimInstRef.current) {
      let gi = 0;
      const saffron = new THREE.Color(PALETTE.saffron);
      const gold = new THREE.Color(PALETTE.gold);
      const red = new THREE.Color(PALETTE.terracotta);
      for (const tier of GOPURAM_TIERS) {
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

    // Add the 2 ground-floor red pilasters into the trim instanced mesh? (indices 28 & 29)
    if (gopuramTrimInstRef.current) {
      const red = new THREE.Color(PALETTE.terracotta);
      [-0.96, 0.96].forEach((px, idx) => {
        dummy.position.set(px, 0.86, 1.23);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.2, 1.08, 0.12);
        dummy.updateMatrix();
        gopuramTrimInstRef.current!.setMatrixAt(28 + idx, dummy.matrix);
        gopuramTrimInstRef.current!.setColorAt(28 + idx, red);
      });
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
  const litWinColor = useMemo(() => new THREE.Color('#FFE07D'), []);
  const litLampColor = useMemo(() => new THREE.Color('#FFF0B8'), []);
  const offPoolColor = useMemo(() => new THREE.Color('#000000'), []);
  const onPoolColor = useMemo(() => new THREE.Color('#F7C843'), []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Arrival light-up sequence + interactive house window toggle wave
    if (isActive) {
      arrivalClockRef.current = Math.min(1.65, arrivalClockRef.current + dt);
    } else {
      arrivalClockRef.current = Math.max(0, arrivalClockRef.current - dt * 1.4);
    }
    const clock = arrivalClockRef.current;

    if (windowWaveRef.current < 1.65) {
      windowWaveRef.current = Math.min(1.65, windowWaveRef.current + dt * 1.35);
    }

    if (windowsInstRef.current && (clock < 1.66 || windowWaveRef.current < 1.66)) {
      const hoverBoost = hoveredTarget === 'houses' ? 0.28 : 0;
      for (let i = 0; i < windowSpecs.length; i++) {
        const arrivalP = Math.max(0, Math.min(1, (clock - windowSpecs[i].delay) / 0.22));
        const waveP = Math.max(0, Math.min(1, (windowWaveRef.current - windowSpecs[i].delay * 0.72) / 0.22));
        const targetLit = housesLit ? waveP : 1 - waveP;
        const level = Math.min(1, arrivalP * targetLit + hoverBoost);
        tempColor.lerpColors(dimWinColor, litWinColor, level);
        windowsInstRef.current.setColorAt(i, tempColor);
      }
      if (windowsInstRef.current.instanceColor) {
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

    // Gentle hover highlight on houses & gopuram
    const houseHover = hoveredTarget === 'houses' ? 0.26 : 0;
    mats.wallInst.emissive.set(hoveredTarget === 'houses' ? '#F7C843' : '#000000');
    mats.wallInst.emissiveIntensity = THREE.MathUtils.damp(mats.wallInst.emissiveIntensity, houseHover, 9, dt);

    // 2. Interactive soft golden gopuram glow
    const desiredGlow = gopuramGlowOn ? 1 : hoveredTarget === 'gopuram' ? 0.55 : 0;
    gopuramGlowMixRef.current = THREE.MathUtils.damp(gopuramGlowMixRef.current, desiredGlow, 5, dt);
    const gm = gopuramGlowMixRef.current;
    const pulse = 1 + Math.sin(t * 2.2) * 0.08;
    mats.gopuramAura.opacity = gm * 0.78 * pulse;
    mats.gopuramFloorGlow.opacity = 0.62 + gm * 0.36;
    mats.gopuramTier.emissive.set('#F7C843');
    mats.gopuramTier.emissiveIntensity = gm * 0.42;
    mats.plaster.emissive.set('#F7C843');
    mats.plaster.emissiveIntensity = gm * 0.36;
    mats.gold.emissiveIntensity = 0.35 + gm * 0.85;
    if (gopuramAuraRef.current) {
      gopuramAuraRef.current.visible = gm > 0.015;
      gopuramAuraRef.current.scale.set(9.2 * pulse, 9.2 * pulse, 1);
    }

    // 3. Interactive Sun / Sky preset color smooth transition
    const preset = HOME_SKY_PRESETS[skyPresetIndex % HOME_SKY_PRESETS.length];
    targetSunCol.set(preset.sun);
    targetRayCol.set(preset.ray);
    targetCloudCol.set(preset.cloud);
    targetGlowCol.set(preset.glow);
    mats.sun.color.lerp(targetSunCol, Math.min(1, dt * 5));
    mats.sunRay.color.lerp(targetRayCol, Math.min(1, dt * 5));
    mats.cloud.color.lerp(targetCloudCol, Math.min(1, dt * 5));
    mats.sunGlow.color.lerp(targetGlowCol, Math.min(1, dt * 5));

    if (sunRaysGroupRef.current) {
      sunRaysGroupRef.current.rotation.z = t * 0.045;
    }
    if (sunGlowRef.current) {
      const sunBoost = hoveredTarget === 'sun' ? 1.12 : 1.0;
      const s = (1 + Math.sin(t * 0.9) * 0.055) * sunBoost;
      sunGlowRef.current.scale.set(11.4 * s, 11.4 * s, 1);
    }

    // 4. Instanced drifting clouds (1 draw call!)
    if (cloudInstRef.current) {
      let ci = 0;
      for (const c of cloudsData) {
        const cx = ((c.x + t * c.speed + 8.5) % 17) - 8.5;
        dummyTmp.position.set(cx, c.y, c.z);
        dummyTmp.rotation.set(0, 0, 0);
        dummyTmp.scale.setScalar(c.s);
        dummyTmp.updateMatrix();
        cloudInstRef.current.setMatrixAt(ci++, dummyTmp.matrix);

        dummyTmp.position.set(cx + 0.62 * c.s, c.y - 0.1 * c.s, c.z + 0.06 * c.s);
        dummyTmp.scale.set(0.72 * c.s, 0.78 * c.s, 0.9 * c.s);
        dummyTmp.updateMatrix();
        cloudInstRef.current.setMatrixAt(ci++, dummyTmp.matrix);

        dummyTmp.position.set(cx - 0.58 * c.s, c.y - 0.08 * c.s, c.z + 0.04 * c.s);
        dummyTmp.scale.set(0.65 * c.s, 0.72 * c.s, 0.9 * c.s);
        dummyTmp.updateMatrix();
        cloudInstRef.current.setMatrixAt(ci++, dummyTmp.matrix);
      }
      cloudInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // 5. Instanced flapping birds (1 draw call!)
    if (birdInstRef.current) {
      let bi = 0;
      for (let i = 0; i < 5; i++) {
        const ang = t * (0.28 + i * 0.03) + i * 1.4;
        const bx = Math.cos(ang) * (3.6 + i * 0.45);
        const by = 4.1 + Math.sin(ang * 2) * 0.32 + i * 0.28;
        const bz = -2.8 + Math.sin(ang) * 1.6;
        const bs = 0.75 + (i % 2) * 0.25;
        const flap = Math.sin(t * 7.5 + i * 2.1) * 0.42;

        dummyTmp.position.set(bx + Math.cos(-ang) * 0.11 * bs, by, bz - Math.sin(-ang) * 0.11 * bs);
        dummyTmp.rotation.set(0, -ang, flap);
        dummyTmp.scale.set(0.24 * bs, 0.025 * bs, 0.08 * bs);
        dummyTmp.updateMatrix();
        birdInstRef.current.setMatrixAt(bi++, dummyTmp.matrix);

        dummyTmp.position.set(bx - Math.cos(-ang) * 0.11 * bs, by, bz + Math.sin(-ang) * 0.11 * bs);
        dummyTmp.rotation.set(0, -ang, -flap);
        dummyTmp.scale.set(0.24 * bs, 0.025 * bs, 0.08 * bs);
        dummyTmp.updateMatrix();
        birdInstRef.current.setMatrixAt(bi++, dummyTmp.matrix);
      }
      birdInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // 6. Tiny auto-rickshaw looping smoothly along the curved road
    if (autoRef.current) {
      autoProgressRef.current = (autoProgressRef.current + dt * 0.068) % 1;
      const p = roadCurve.getPointAt(autoProgressRef.current);
      const tan = roadCurve.getTangentAt(autoProgressRef.current).normalize();
      autoRef.current.position.set(p.x, p.y + 0.05, p.z);
      autoRef.current.rotation.y = Math.atan2(tan.x, tan.z);
    }

    // 7. Floating hover label projecting hovered 3D Home object
    const lblEl = hoverLabelRef?.current;
    if (lblEl) {
      if (!hoveredTarget || !isActive) {
        lblEl.style.opacity = '0';
      } else {
        const anchors: Record<HomeInteractTarget, [number, number, number]> = {
          houses: [position[0] - 2.6, position[1] + 1.45, position[2] + 3.2],
          gopuram: [position[0], position[1] + 5.75, position[2] + 0.25],
          sun: [position[0] + 0.1, position[1] + 7.65, position[2] - 5.2],
        };
        const a = anchors[hoveredTarget];
        projTmp.set(a[0], a[1], a[2]).project(camera);
        const sx = (projTmp.x * 0.5 + 0.5) * size.width;
        const sy = (-projTmp.y * 0.5 + 0.5) * size.height;
        lblEl.textContent = HOVER_LABELS[hoveredTarget];
        lblEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        lblEl.style.opacity = '1';
      }
    }
  });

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

      {/* ============ 1. INTERACTIVE HUGE SUN (72 segments) + 24 RAYS ============ */}
      <group
        position={[0.1, 4.15, -5.2]}
        name="home-interactive-sun"
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange?.('sun');
        }}
        onPointerOut={() => onHoverChange?.(null)}
        onClick={(e) => {
          e.stopPropagation();
          onInteract?.('sun');
        }}
      >
        <mesh ref={sunGlowRef} material={mats.sunGlow} position={[0, 0, -0.25]} scale={[11.4, 11.4, 1]}>
          <planeGeometry args={[1, 1]} />
        </mesh>
        <mesh geometry={sunGeo} material={mats.sun} />
        <group ref={sunRaysGroupRef}>
          <instancedMesh ref={sunRaysInstRef} args={[rayGeo, mats.sunRay, 24]} />
        </group>
      </group>

      {/* ============ SEVEN MERGED ROCKY HILLS + 200+ INSTANCED TREES ============ */}
      <mesh geometry={mergedHillsGeo} material={mats.hill} />
      <mesh geometry={mergedHillsInkGeo} material={inkMat} />
      <instancedMesh ref={treeTrunksRef} args={[trunkGeo, mats.trunk, hillTrees.length]} />
      <instancedMesh ref={treeCanopiesRef} args={[canopyGeo, mats.canopy, hillTrees.length]} />

      {/* ============ CC0 KENNEY NATURE PROPS (55.1 KB, zero external textures) ============ */}
      <HomeCc0Props />

      {/* ============ 2. INTERACTIVE 7-TIER CARVED GOPURAM ============ */}
      <group
        name="home-interactive-gopuram"
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange?.('gopuram');
        }}
        onPointerOut={() => onHoverChange?.(null)}
        onClick={(e) => {
          e.stopPropagation();
          onInteract?.('gopuram');
        }}
      >
        {/* Soft golden temple aura revealed on click/hover */}
        <mesh ref={gopuramAuraRef} visible={false} position={[0, 2.9, -0.35]} scale={[9.2, 9.2, 1]} geometry={unitPlaneGeo} material={mats.gopuramAura} />

        <group position={[0, 0.04, 0.25]} name="tirupati-gopuram">
          <mesh position={[0, 0.56, 0.94]} scale={[0.56, 0.88, 0.08]} geometry={boxGeo} material={mats.doorGlow} />
          <mesh position={[0, 0.28, 0.96]} geometry={archGeo} material={mats.gopuramSaffron} />
          <mesh ref={gopuramGroundGlowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 1.75]} scale={[2.6, 2.0, 1]} geometry={unitPlaneGeo} material={mats.gopuramFloorGlow} />

          <mesh position={[0, 4.44, 0]} geometry={gopuramCrestGeo} material={mats.gopuramSaffron} />
          <mesh position={[0, 4.44, 0]} geometry={gopuramCrestGeo} material={inkMat} scale={[1.055, 1.055, 1.055]} />
        </group>

        <instancedMesh ref={gopuramStepsInstRef} args={[boxGeo, mats.stone, 5]} />
        <instancedMesh ref={gopuramTiersInstRef} args={[boxGeo, mats.gopuramTier, 8]} />
        <instancedMesh ref={gopuramTrimInstRef} args={[boxGeo, mats.roofInst, 30]} />
        <instancedMesh ref={kalashaInstRef} args={[kalashaGeo, mats.gold, 5]} />
        <instancedMesh ref={kalashaInkInstRef} args={[kalashaGeo, inkMat, 5]} />
      </group>

      {/* ============ CURVED ROAD + STREET LAMPS (INSTANCED) ============ */}
      <mesh geometry={roadGeo} material={mats.road} />
      <mesh position={[0, 0.008, 0]} geometry={roadStripeGeo} material={mats.roadLine} />

      <instancedMesh ref={lampPolesInstRef} args={[cylGeo, mats.lampPost, lamps.length * 2]} />
      <instancedMesh ref={lampsInstRef} args={[lampBulbGeo, mats.lampBulb, lamps.length]} />
      <instancedMesh ref={lampPoolsInstRef} args={[unitPlaneGeo, mats.lampPool, lamps.length]} />

      {/* ============ 3. INTERACTIVE HOUSES (tap to toggle/wave window lights!) ============ */}
      <group
        name="home-interactive-houses"
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange?.('houses');
        }}
        onPointerOut={() => onHoverChange?.(null)}
        onClick={(e) => {
          e.stopPropagation();
          onInteract?.('houses');
        }}
      >
        <instancedMesh ref={wallInstRef} args={[boxGeo, mats.wallInst, houses.length]} />
        {gableCount > 0 && <instancedMesh ref={gableInstRef} args={[gableGeo, mats.roofInst, gableCount]} />}
        {hipCount > 0 && <instancedMesh ref={hipInstRef} args={[hipGeo, mats.roofInst, hipCount]} />}
        {flatCount > 0 && <instancedMesh ref={parapetInstRef} args={[boxGeo, mats.roofInst, flatCount]} />}
        {tankCount > 0 && <instancedMesh ref={tankInstRef} args={[cylGeo, mats.tank, tankCount]} />}
        <instancedMesh ref={windowsInstRef} args={[boxGeo, mats.winInst, windowSpecs.length]} />
      </group>

      <instancedMesh ref={palmTrunksRef} args={[palmTrunkGeo, mats.trunk, palms.length]} />
      <instancedMesh ref={palmFrondsRef} args={[palmFrondGeo, mats.palmLeaf, palms.length * 6]} />

      {/* ============ TINY MOVING AUTO-RICKSHAW ============ */}
      <group ref={autoRef} name="auto-rickshaw" scale={1.28}>
        <mesh position={[0, 0.16, 0]} scale={[0.24, 0.18, 0.38]} geometry={boxGeo} material={mats.autoGreen} />
        <mesh position={[0, 0.31, -0.02]} scale={[0.23, 0.15, 0.34]} geometry={boxGeo} material={mats.autoYellow} />
        <mesh position={[0, 0.25, 0.17]} scale={[0.16, 0.1, 0.04]} geometry={boxGeo} material={mats.doorGlow} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0.45]} scale={[0.42, 0.58, 1]} geometry={unitPlaneGeo} material={mats.gopuramFloorGlow} />
      </group>

      {/* ============ INSTANCED CLOUDS (1 draw call) & BIRDS (1 draw call) ============ */}
      <instancedMesh ref={cloudInstRef} args={[cloudPuffGeo, mats.cloud, cloudsData.length * 3]} />
      <instancedMesh ref={birdInstRef} args={[boxGeo, mats.bird, 10]} />
    </group>
  );
});
