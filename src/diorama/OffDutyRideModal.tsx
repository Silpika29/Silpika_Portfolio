import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AnimatePresence, motion } from 'framer-motion';
import {
  instantiateSportBike,
  loadBikeGltf,
  subscribeBikeProgress,
  type LoadedBikeRig,
} from './bikeModelLoader';
import { buildProceduralHelmet, type ProceduralHelmetRig } from './buildProceduralHelmet';
import type { OffDutyAudio } from './offDutyAudio';
import {
  BIKE_MODEL_CREDIT,
  OFF_DUTY_BADGES,
  RIDE_ZONES,
  loadBestDistanceM,
  saveBestDistanceM,
} from './offDutyData';

interface OffDutyRideModalProps {
  open: boolean;
  bikeColorHex: string;
  helmetColorHex: string;
  audioRef: React.MutableRefObject<OffDutyAudio | null>;
  reducedMotion?: boolean;
  onClose: () => void;
}

type SegmentPattern = 'straight' | 'leftCurve' | 'rightCurve' | 'hillUp' | 'hillDown';
type ControlKey = 'left' | 'right' | 'accel' | 'brake';
type CameraMode = 'chase' | 'handlebar';

interface RoadSeg {
  id: number;
  pattern: SegmentPattern;
  sStart: number; // cumulative arc distance from ride start (m)
  length: number;
  /** World-space origin point & orientation at start of segment */
  x0: number;
  y0: number;
  z0: number;
  yaw0: number;
  slope0: number;
  /** Delta yaw & elevation change across the segment */
  dYaw: number;
  dY: number;
  zoneIdx: number;
}

interface StarPickup {
  s: number;
  lat: number;
  collected: boolean;
  x: number;
  y: number;
  z: number;
}

declare global {
  interface Window {
    __OFFDUTY_RIDE_DEBUG__?: {
      speedKmh: number;
      distM: number;
      bestDistM: number;
      zoneName: string;
      zoneIdx: number;
      cameraMode: CameraMode;
      leanDeg: number;
      yawRad: number;
      latOffset: number;
      offRoad: boolean;
      drawCalls: number;
      fps: number;
      poolGaps: number;
      stars: number;
      badgesCount: number;
      quality: 'high' | 'low';
      paused: boolean;
      heapMB: number | null;
      setTestDistanceM: (m: number) => void;
    };
  }
}

const SEG_COUNT = 22;
const SEG_LEN = 26;
const ROAD_HALF_W = 4.6;
const SHOULDER_W = 2.4;
const RAIL_HALF_W = ROAD_HALF_W + SHOULDER_W;
const TOP_SPEED_KMH = 140;
const MAX_LEAN_RAD = (35 * Math.PI) / 180;
const ZONE_LEN_M = 1000;
const ORIGIN_SHIFT_DIST = 200;

const PATTERNS: SegmentPattern[] = ['straight', 'leftCurve', 'rightCurve', 'hillUp', 'hillDown'];

function pickNextPattern(prev: SegmentPattern, idx: number): SegmentPattern {
  // Deterministic-feeling random choice that NEVER repeats the same pattern twice in a row
  const pool = PATTERNS.filter((p) => p !== prev);
  if (idx % 3 === 0 && prev !== 'straight') return 'straight';
  return pool[Math.floor(Math.random() * pool.length)];
}

function makeAsphaltTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#252428';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle hand-painted asphalt speckle grain
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 30 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Subtle tyre wear bands
  ctx.fillStyle = 'rgba(18,17,20,0.28)';
  ctx.fillRect(110, 0, 74, 512);
  ctx.fillRect(328, 0, 74, 512);
  // Edge lines (cream)
  ctx.fillStyle = '#EFE6D2';
  ctx.fillRect(18, 0, 12, 512);
  ctx.fillRect(482, 0, 12, 512);
  // Dashed centre line (warm yellow)
  ctx.fillStyle = '#F7C843';
  ctx.fillRect(250, 32, 12, 180);
  ctx.fillRect(250, 290, 12, 180);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Evaluates a point (world x,y,z) and tangent yaw/slope along segment `seg` at local t in [0,1]. */
function evalSegAt(
  seg: RoadSeg,
  t: number,
  lat = 0,
): { x: number; y: number; z: number; yaw: number; slope: number } {
  const yaw = seg.yaw0 + seg.dYaw * t;
  // Approximate smooth arc integration (exact midpoint sampling for small dYaw)
  const steps = 6;
  let cx = seg.x0;
  let cz = seg.z0;
  const ds = (seg.length * t) / steps;
  for (let i = 0; i < steps; i++) {
    const midT = ((i + 0.5) / steps) * t;
    const my = seg.yaw0 + seg.dYaw * midT;
    cx -= Math.sin(my) * ds;
    cz -= Math.cos(my) * ds;
  }
  const smoothY = t * t * (3 - 2 * t);
  const cy = seg.y0 + seg.dY * smoothY;
  const slope = (seg.dY / seg.length) * (6 * t * (1 - t));
  // Lateral perpendicular right vector for heading (-sin yaw, 0, -cos yaw) is (cos yaw, 0, -sin yaw)
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  return { x: cx + rx * lat, y: cy, z: cz + rz * lat, yaw, slope };
}

function buildCombinedRibbonGeo(
  segments: RoadSeg[],
  halfWidth: number,
  mode: 'road' | 'railL' | 'railR',
): THREE.BufferGeometry {
  const slices = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vBase = 0;

  for (const seg of segments) {
    for (let i = 0; i <= slices; i++) {
      const t = i / slices;
      if (mode === 'road') {
        const l = evalSegAt(seg, t, -halfWidth);
        const r = evalSegAt(seg, t, halfWidth);
        positions.push(l.x, l.y, l.z, r.x, r.y, r.z);
        uvs.push(0, t * 2, 1, t * 2);
      } else {
        const side = mode === 'railL' ? -RAIL_HALF_W : RAIL_HALF_W;
        const p = evalSegAt(seg, t, side);
        positions.push(p.x, p.y + 0.08, p.z, p.x, p.y + 0.72, p.z);
        uvs.push(0, t, 1, t);
      }
      if (i < slices) {
        const a = vBase + i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    vBase += (slices + 1) * 2;
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function formatDist(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(2)} km`;
  return `${Math.round(m)} m`;
}

function computeGear(speedKmh: number): number {
  if (speedKmh < 3) return 0;
  if (speedKmh < 26) return 1;
  if (speedKmh < 52) return 2;
  if (speedKmh < 80) return 3;
  if (speedKmh < 110) return 4;
  return 5;
}

function buildRiderBody(helmetHex: string): {
  group: THREE.Group;
  helmet: ProceduralHelmetRig;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const jacketMat = new THREE.MeshStandardMaterial({ color: '#1f262a', roughness: 0.75, metalness: 0.08 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#18191d', roughness: 0.85, metalness: 0.05 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#E8862E', roughness: 0.45, metalness: 0.2 });
  mats.push(jacketMat, pantsMat, stripeMat);

  // Torso leaning forward in sport-bike tuck
  const torsoGeo = new THREE.BoxGeometry(0.38, 0.54, 0.24);
  geos.push(torsoGeo);
  const torso = new THREE.Mesh(torsoGeo, jacketMat);
  torso.position.set(0, 1.18, -0.18);
  torso.rotation.x = 0.52;
  group.add(torso);

  // Accent stripe across back
  const stripeGeo = new THREE.BoxGeometry(0.24, 0.08, 0.04);
  geos.push(stripeGeo);
  const stripe = new THREE.Mesh(stripeGeo, stripeMat);
  stripe.position.set(0, 1.24, -0.3);
  stripe.rotation.x = 0.52;
  group.add(stripe);

  // Arms reaching forward to handlebars
  const armGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.46, 8);
  geos.push(armGeo);
  [-0.21, 0.21].forEach((ax) => {
    const arm = new THREE.Mesh(armGeo, jacketMat);
    arm.position.set(ax, 1.12, 0.05);
    arm.rotation.x = 1.28;
    group.add(arm);
  });

  // Legs hugging fuel tank
  const legGeo = new THREE.CylinderGeometry(0.072, 0.058, 0.48, 8);
  geos.push(legGeo);
  [-0.2, 0.2].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(lx, 0.72, -0.12);
    leg.rotation.x = -0.35;
    group.add(leg);
  });

  // Glossy full-face helmet + glass visor!
  const helmet = buildProceduralHelmet(helmetHex);
  helmet.group.position.set(0, 1.38, 0.02);
  helmet.group.rotation.x = 0.16;
  group.add(helmet.group);

  return {
    group,
    helmet,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      helmet.dispose();
    },
  };
}

export function OffDutyRideModal({
  open,
  bikeColorHex,
  helmetColorHex,
  audioRef,
  reducedMotion = false,
  onClose,
}: OffDutyRideModalProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [loadProgress, setLoadProgress] = useState(0);
  const [bikeLoaded, setBikeLoaded] = useState(false);
  const [paused, setPaused] = useState(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [stars, setStars] = useState(0);
  const [bestDistM, setBestDistM] = useState<number>(() => loadBestDistanceM());
  const [zoneName, setZoneName] = useState(RIDE_ZONES[0].name);
  const [badgeToast, setBadgeToast] = useState<{ label: string; line: string } | null>(null);
  const [offRoadUi, setOffRoadUi] = useState(false);
  const [heldUi, setHeldUi] = useState<Record<ControlKey, boolean>>({
    left: false,
    right: false,
    accel: false,
    brake: false,
  });

  // Direct DOM refs updated inside rAF (zero React re-renders per frame!)
  const speedTextRef = useRef<SVGTextElement | null>(null);
  const needleRef = useRef<SVGGElement | null>(null);
  const gearTextRef = useRef<SVGTextElement | null>(null);
  const distTextRef = useRef<HTMLSpanElement | null>(null);
  const bestDistRef = useRef<HTMLSpanElement | null>(null);

  // Control state shared with 3D loop (multi-touch pointer map!)
  const ctrlRef = useRef<{
    keys: Record<ControlKey, boolean>;
    pointers: Map<number, ControlKey>;
    cameraMode: CameraMode;
    paused: boolean;
  }>({
    keys: { left: false, right: false, accel: false, brake: false },
    pointers: new Map(),
    cameraMode: 'chase',
    paused: false,
  });

  const syncHeldUi = useCallback(() => {
    const c = ctrlRef.current;
    const pVals = new Set(c.pointers.values());
    setHeldUi({
      left: c.keys.left || pVals.has('left'),
      right: c.keys.right || pVals.has('right'),
      accel: c.keys.accel || pVals.has('accel'),
      brake: c.keys.brake || pVals.has('brake'),
    });
  }, []);

  const bikeRigRef = useRef<LoadedBikeRig | null>(null);
  const riderRef = useRef<{ group: THREE.Group; helmet: ProceduralHelmetRig; dispose: () => void } | null>(null);
  const badgeTimerRef = useRef<number | null>(null);
  const resetFnRef = useRef<(() => void) | null>(null);

  const togglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      ctrlRef.current.paused = next;
      if (next) audioRef.current?.stopEngine();
      else audioRef.current?.startEngine();
      return next;
    });
  }, [audioRef]);

  const toggleCamera = useCallback(() => {
    setCameraMode((prev) => {
      const next: CameraMode = prev === 'chase' ? 'handlebar' : 'chase';
      ctrlRef.current.cameraMode = next;
      return next;
    });
  }, []);

  const triggerHorn = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playHorn();
  }, [audioRef]);

  const handleExit = useCallback(() => {
    audioRef.current?.stopEngine();
    onClose();
  }, [audioRef, onClose]);

  useEffect(() => {
    bikeRigRef.current?.paintMaterials.forEach((m) => m.color.set(bikeColorHex));
  }, [bikeColorHex]);

  useEffect(() => {
    riderRef.current?.helmet.setColor(helmetColorHex);
  }, [helmetColorHex]);

  // Keyboard bindings
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleExit();
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        toggleCamera();
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        triggerHorn();
        return;
      }
      const k = ctrlRef.current.keys;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        k.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        k.right = true;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (!k.accel) {
          audioRef.current?.unlock();
          if (!ctrlRef.current.paused) audioRef.current?.startEngine();
        }
        k.accel = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        k.brake = true;
      } else {
        return;
      }
      syncHeldUi();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = ctrlRef.current.keys;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') k.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') k.right = false;
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') k.accel = false;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') k.brake = false;
      else return;
      syncHeldUi();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [open, audioRef, handleExit, syncHeldUi, toggleCamera, togglePause, triggerHorn]);

  // Auto-pause on hidden tab
  useEffect(() => {
    if (!open) return;
    const onVis = () => {
      if (document.hidden) {
        audioRef.current?.stopEngine();
        ctrlRef.current.paused = true;
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [open, audioRef]);

  // Main Endless 3D Three.js World
  useEffect(() => {
    if (!open || reducedMotion) return;
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    setBikeLoaded(false);
    setPaused(false);
    ctrlRef.current.paused = false;
    ctrlRef.current.cameraMode = 'chase';
    setCameraMode('chase');
    setStars(0);
    setBadgeToast(null);
    setZoneName(RIDE_ZONES[0].name);
    setOffRoadUi(false);

    const unsubProg = subscribeBikeProgress(setLoadProgress);

    const width = Math.max(320, host.clientWidth);
    const height = Math.max(240, host.clientHeight);
    let dpr = Math.min(1.5, window.devicePixelRatio || 1);
    let quality: 'high' | 'low' = 'high';

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(RIDE_ZONES[0].skyHex);
    const fogColor = new THREE.Color(RIDE_ZONES[0].fogHex);
    const groundColor = new THREE.Color(RIDE_ZONES[0].groundHex);
    scene.background = skyColor;
    scene.fog = new THREE.Fog(fogColor, 45, 290);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.12, 340);

    // Lighting
    const hemi = new THREE.HemisphereLight('#ffe9c4', '#2a3338', 1.1);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight('#fff1cf', 2.0);
    dir.position.set(18, 32, 24);
    scene.add(dir);

    // Ground plane that moves with origin shifts
    const groundGeo = new THREE.PlaneGeometry(900, 900);
    const groundMat = new THREE.MeshStandardMaterial({ color: groundColor, roughness: 0.95, metalness: 0.0 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.35;
    scene.add(ground);

    // Moon & Starfield (follow bike horizontally so always on horizon!)
    const skyGroup = new THREE.Group();
    scene.add(skyGroup);
    const moonGeo = new THREE.SphereGeometry(14, 24, 18);
    const moonMat = new THREE.MeshBasicMaterial({ color: RIDE_ZONES[0].sunMoonHex, fog: false });
    const moon = new THREE.Mesh(moonGeo, moonMat);
    moon.position.set(78, 72, -230);
    skyGroup.add(moon);

    const starPos = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 440;
      starPos[i * 3 + 1] = 28 + Math.random() * 140;
      starPos[i * 3 + 2] = -60 - Math.random() * 220;
    }
    const skyStarGeo = new THREE.BufferGeometry();
    skyStarGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const skyStarMat = new THREE.PointsMaterial({ color: '#fff6d6', size: 1.8, sizeAttenuation: true, fog: false });
    skyGroup.add(new THREE.Points(skyStarGeo, skyStarMat));

    // Distant Tirupati 7-tier Gopuram silhouette on the far horizon (visible in Zone 0!)
    const gopGroup = new THREE.Group();
    const gopGeos: THREE.BufferGeometry[] = [];
    const gopMat = new THREE.MeshBasicMaterial({ color: '#8a4c2a', fog: false });
    const gopLightMat = new THREE.MeshBasicMaterial({ color: '#F7C843', fog: false });
    for (let t = 0; t < 7; t++) {
      const w = 14 * (1 - t * 0.09);
      const b = new THREE.BoxGeometry(w, 4.2, 6);
      gopGeos.push(b);
      const m = new THREE.Mesh(b, t % 2 === 0 ? gopMat : gopLightMat);
      m.position.y = t * 3.8 + 2.1;
      gopGroup.add(m);
    }
    gopGroup.position.set(-22, 4, -225);
    skyGroup.add(gopGroup);

    // Asphalt texture & road materials
    const asphaltTex = makeAsphaltTexture();
    const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88, metalness: 0.04 });
    const railMat = new THREE.MeshStandardMaterial({ color: '#b4afa4', roughness: 0.55, metalness: 0.45, side: THREE.DoubleSide });

    // Pooled Road Segments MERGED into 3 single draw-call meshes (saves ~63 draw calls!)
    const segments: RoadSeg[] = [];
    let lastPattern: SegmentPattern = 'straight';

    const combinedRoadMesh = new THREE.Mesh(new THREE.BufferGeometry(), roadMat);
    const combinedRailLMesh = new THREE.Mesh(new THREE.BufferGeometry(), railMat);
    const combinedRailRMesh = new THREE.Mesh(new THREE.BufferGeometry(), railMat);
    scene.add(combinedRoadMesh, combinedRailLMesh, combinedRailRMesh);

    function rebuildRoadMeshes() {
      combinedRoadMesh.geometry.dispose();
      combinedRoadMesh.geometry = buildCombinedRibbonGeo(segments, ROAD_HALF_W, 'road');
      combinedRailLMesh.geometry.dispose();
      combinedRailLMesh.geometry = buildCombinedRibbonGeo(segments, ROAD_HALF_W, 'railL');
      combinedRailRMesh.geometry.dispose();
      combinedRailRMesh.geometry = buildCombinedRibbonGeo(segments, ROAD_HALF_W, 'railR');
    }

    function configureSeg(seg: RoadSeg, prev: RoadSeg | null, nextPattern: SegmentPattern, sStart: number) {
      seg.pattern = nextPattern;
      seg.sStart = sStart;
      seg.length = SEG_LEN;
      seg.zoneIdx = Math.floor(sStart / ZONE_LEN_M) % RIDE_ZONES.length;

      if (prev) {
        const endPt = evalSegAt(prev, 1, 0);
        seg.x0 = endPt.x;
        seg.y0 = endPt.y;
        seg.z0 = endPt.z;
        seg.yaw0 = endPt.yaw;
        seg.slope0 = endPt.slope;
      } else {
        seg.x0 = 0;
        seg.y0 = 0;
        seg.z0 = 12;
        seg.yaw0 = 0;
        seg.slope0 = 0;
      }

      if (nextPattern === 'leftCurve') {
        seg.dYaw = 0.28;
        seg.dY = 0;
      } else if (nextPattern === 'rightCurve') {
        seg.dYaw = -0.28;
        seg.dY = 0;
      } else if (nextPattern === 'hillUp') {
        seg.dYaw = 0;
        seg.dY = seg.y0 < 14 ? 2.6 : -0.6;
      } else if (nextPattern === 'hillDown') {
        seg.dYaw = 0;
        seg.dY = seg.y0 > 1.8 ? -2.4 : 0.4;
      } else {
        seg.dYaw = 0;
        seg.dY = 0;
      }
    }

    for (let i = 0; i < SEG_COUNT; i++) {
      const seg: RoadSeg = {
        id: i,
        pattern: 'straight',
        sStart: i * SEG_LEN,
        length: SEG_LEN,
        x0: 0,
        y0: 0,
        z0: 0,
        yaw0: 0,
        slope0: 0,
        dYaw: 0,
        dY: 0,
        zoneIdx: 0,
      };
      const pat: SegmentPattern = i < 3 ? 'straight' : pickNextPattern(lastPattern, i);
      lastPattern = pat;
      configureSeg(seg, i === 0 ? null : segments[i - 1], pat, i * SEG_LEN);
      segments.push(seg);
    }
    rebuildRoadMeshes();

    // INSTANCED SCENERY (keeps total draw calls WAY under 150!)
    const maxPoles = SEG_COUNT * 2;
    const poleGeo = new THREE.CylinderGeometry(0.09, 0.12, 5.2, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#45484c', roughness: 0.6, metalness: 0.5 });
    const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, maxPoles);
    scene.add(poleInst);

    const lampGeo = new THREE.BoxGeometry(0.55, 0.22, 0.35);
    const lampMat = new THREE.MeshBasicMaterial({ color: '#FFE08A' });
    const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, maxPoles);
    scene.add(lampInst);

    const refGeo = new THREE.BoxGeometry(0.2, 0.18, 0.2);
    const refMat = new THREE.MeshBasicMaterial({ color: '#FF9E3A' });
    const refInst = new THREE.InstancedMesh(refGeo, refMat, SEG_COUNT * 4);
    scene.add(refInst);

    const treeGeo = new THREE.ConeGeometry(1.5, 4.4, 7);
    const treeMat = new THREE.MeshStandardMaterial({ color: '#244634', roughness: 0.9 });
    const treeInst = new THREE.InstancedMesh(treeGeo, treeMat, SEG_COUNT * 2);
    scene.add(treeInst);

    const bldgGeo = new THREE.BoxGeometry(4.4, 9.0, 4.4);
    const bldgMat = new THREE.MeshStandardMaterial({ color: '#272936', roughness: 0.72, metalness: 0.15 });
    const bldgInst = new THREE.InstancedMesh(bldgGeo, bldgMat, SEG_COUNT * 2);
    scene.add(bldgInst);

    // Collectible Stars (instanced rotating octahedrons!)
    const starPickupGeo = new THREE.OctahedronGeometry(0.55, 0);
    const starPickupMat = new THREE.MeshStandardMaterial({
      color: '#F7C843',
      emissive: '#E8862E',
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.4,
    });
    const STAR_POOL = 14;
    const starInst = new THREE.InstancedMesh(starPickupGeo, starPickupMat, STAR_POOL);
    scene.add(starInst);
    const starPickups: StarPickup[] = [];
    for (let i = 0; i < STAR_POOL; i++) {
      starPickups.push({ s: 55 + i * 48, lat: ((i % 3) - 1) * 2.1, collected: false, x: 0, y: 1.2, z: 0 });
    }

    // Wind streaks & off-road dust particles (instanced!)
    const windGeo = new THREE.BoxGeometry(0.05, 0.05, 2.2);
    const windMat = new THREE.MeshBasicMaterial({ color: '#EFE6D2', transparent: true, opacity: 0.35 });
    const WIND_COUNT = 26;
    const windInst = new THREE.InstancedMesh(windGeo, windMat, WIND_COUNT);
    scene.add(windInst);
    const windOffsets = Array.from({ length: WIND_COUNT }, () => ({
      x: (Math.random() - 0.5) * 9,
      y: 0.6 + Math.random() * 2.8,
      z: -Math.random() * 28,
    }));

    const dustGeo = new THREE.IcosahedronGeometry(0.22, 0);
    const dustMat = new THREE.MeshBasicMaterial({ color: '#A5947B', transparent: true, opacity: 0.58 });
    const DUST_COUNT = 16;
    const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, DUST_COUNT);
    scene.add(dustInst);
    const dustState = Array.from({ length: DUST_COUNT }, () => ({ x: 0, y: -10, z: 0, life: 0 }));

    // Player Bike + Rider Assembly
    const bikeGroup = new THREE.Group();
    const leanPivot = new THREE.Group();
    bikeGroup.add(leanPivot);
    scene.add(bikeGroup);

    // Headlight beam & tail light glow
    const beamGeo = new THREE.ConeGeometry(2.1, 14, 16, 1, true);
    const bCan = document.createElement('canvas');
    bCan.width = 32;
    bCan.height = 128;
    const bCtx = bCan.getContext('2d')!;
    const bg = bCtx.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, 'rgba(255,244,195,0.65)');
    bg.addColorStop(1, 'rgba(255,244,195,0)');
    bCtx.fillStyle = bg;
    bCtx.fillRect(0, 0, 32, 128);
    const beamTex = new THREE.CanvasTexture(bCan);
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: '#fff1b8',
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(0, 0.72, -7.8);
    leanPivot.add(beam);

    const tailGlowGeo = new THREE.SphereGeometry(0.065, 10, 8);
    const tailGlowMat = new THREE.MeshBasicMaterial({
      color: '#ff2b2b',
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tailGlow = new THREE.Mesh(tailGlowGeo, tailGlowMat);
    tailGlow.position.set(0, 0.87, 0.86);
    leanPivot.add(tailGlow);

    // Build seated rider with glossy full-face helmet + glass visor facing forward (-Z)!
    const rider = buildRiderBody(helmetColorHex);
    rider.group.rotation.y = Math.PI;
    riderRef.current = rider;
    leanPivot.add(rider.group);

    // Load bike.glb!
    loadBikeGltf()
      .then((gltf) => {
        if (disposed) return;
        const rig = instantiateSportBike(gltf, bikeColorHex, { hideSideStand: true });
        // Orient bike forward (-Z)! Raw bike.glb faces +Z so rotateY(Math.PI)
        rig.root.rotation.y = Math.PI;
        const box = new THREE.Box3().setFromObject(rig.root);
        rig.root.position.y = -box.min.y;
        leanPivot.add(rig.root);
        bikeRigRef.current = rig;
        setBikeLoaded(true);
      })
      .catch(() => {
        // Keep rider visible even if network fails
        setBikeLoaded(true);
      });

    // Helper: place instanced scenery along current segment pool
    const dummy = new THREE.Object3D();
    function rebuildInstancedProps() {
      let pIdx = 0;
      let rIdx = 0;
      let tIdx = 0;
      let bIdx = 0;
      for (const seg of segments) {
        const zIdx = seg.zoneIdx;
        // Street poles left & right
        [0.25, 0.75].forEach((t, k) => {
          const side = k === 0 ? -1 : 1;
          const pt = evalSegAt(seg, t, side * (ROAD_HALF_W + 1.1));
          dummy.position.set(pt.x, pt.y + 2.6, pt.z);
          dummy.rotation.set(0, pt.yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          poleInst.setMatrixAt(pIdx, dummy.matrix);

          dummy.position.set(pt.x - Math.cos(pt.yaw) * side * 0.45, pt.y + 5.15, pt.z + Math.sin(pt.yaw) * side * 0.45);
          dummy.updateMatrix();
          lampInst.setMatrixAt(pIdx, dummy.matrix);
          pIdx++;
        });
        // Road edge reflectors
        [0.2, 0.8].forEach((t) => {
          [-1, 1].forEach((side) => {
            const pt = evalSegAt(seg, t, side * (ROAD_HALF_W + 0.15));
            dummy.position.set(pt.x, pt.y + 0.12, pt.z);
            dummy.rotation.set(0, pt.yaw, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            refInst.setMatrixAt(rIdx++, dummy.matrix);
          });
        });
        // Trees (zones 0,1,3) or village huts/city towers (zones 1,4)
        [-1, 1].forEach((side) => {
          const pt = evalSegAt(seg, 0.5, side * (RAIL_HALF_W + 4.8 + ((seg.id * 7) % 5)));
          if (zIdx === 4) {
            // City towers
            dummy.scale.set(1.2, 1.0 + ((seg.id * 3) % 3) * 0.75, 1.2);
            dummy.position.set(pt.x, pt.y + 4.5 * dummy.scale.y - 0.35, pt.z);
            dummy.rotation.set(0, pt.yaw, 0);
            dummy.updateMatrix();
            bldgInst.setMatrixAt(bIdx++, dummy.matrix);
            dummy.scale.setScalar(0.001);
            dummy.position.set(0, -100, 0);
            dummy.updateMatrix();
            treeInst.setMatrixAt(tIdx++, dummy.matrix);
          } else if (zIdx === 2) {
            // River bridge: open water view (hide trees/buildings)
            dummy.scale.setScalar(0.001);
            dummy.position.set(0, -100, 0);
            dummy.updateMatrix();
            treeInst.setMatrixAt(tIdx++, dummy.matrix);
            bldgInst.setMatrixAt(bIdx++, dummy.matrix);
          } else {
            dummy.position.set(pt.x, pt.y + 2.0, pt.z);
            dummy.rotation.set(0, seg.id * 0.9, 0);
            dummy.scale.setScalar(0.9 + ((seg.id * 11) % 4) * 0.25);
            dummy.updateMatrix();
            treeInst.setMatrixAt(tIdx++, dummy.matrix);
            if (zIdx === 1 && seg.id % 2 === 0) {
              // Village huts in Fields
              const hp = evalSegAt(seg, 0.3, side * (RAIL_HALF_W + 9));
              dummy.position.set(hp.x, hp.y + 1.2, hp.z);
              dummy.scale.set(0.85, 0.3, 0.85);
              dummy.updateMatrix();
              bldgInst.setMatrixAt(bIdx++, dummy.matrix);
            } else {
              dummy.scale.setScalar(0.001);
              dummy.position.set(0, -100, 0);
              dummy.updateMatrix();
              bldgInst.setMatrixAt(bIdx++, dummy.matrix);
            }
          }
        });
      }
      poleInst.instanceMatrix.needsUpdate = true;
      lampInst.instanceMatrix.needsUpdate = true;
      refInst.instanceMatrix.needsUpdate = true;
      treeInst.instanceMatrix.needsUpdate = true;
      bldgInst.instanceMatrix.needsUpdate = true;
    }

    rebuildInstancedProps();

    // Simulation state (STRICTLY NO AUTO-STEER!)
    const sim = {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0, // 0 = looking straight down -Z
      speedKmh: 0,
      lean: 0,
      distM: 0,
      stars: 0,
      wheelAngle: 0,
      offRoad: false,
      lastSegIdx: 0,
      zoneIdx: 0,
      badgesUnlocked: new Set<string>(),
      poolGaps: 0,
      dustCursor: 0,
      fpsFrames: 0,
      fpsTime: 0,
      fps: 60,
      lowFpsStreak: 0,
      bestDist: loadBestDistanceM(),
    };

    const resetRide = () => {
      sim.x = 0;
      sim.y = 0;
      sim.z = 0;
      sim.yaw = 0;
      sim.speedKmh = 0;
      sim.lean = 0;
      sim.distM = 0;
      sim.stars = 0;
      sim.offRoad = false;
      sim.zoneIdx = 0;
      sim.poolGaps = 0;
      sim.badgesUnlocked.clear();
      setStars(0);
      setBadgeToast(null);
      setZoneName(RIDE_ZONES[0].name);
      lastPattern = 'straight';
      for (let i = 0; i < SEG_COUNT; i++) {
        const pat: SegmentPattern = i < 3 ? 'straight' : pickNextPattern(lastPattern, i);
        lastPattern = pat;
        configureSeg(segments[i], i === 0 ? null : segments[i - 1], pat, i * SEG_LEN);
      }
      rebuildRoadMeshes();
      starPickups.forEach((st, i) => {
        st.s = 55 + i * 48;
        st.lat = ((i % 3) - 1) * 2.1;
        st.collected = false;
      });
      rebuildInstancedProps();
    };
    resetFnRef.current = resetRide;

    // Find closest road segment to (x, z) for ground height, off-road check, guard rail pushback (NOT auto-steer!)
    function findNearestRoadInfo(px: number, pz: number) {
      let bestSeg = segments[0];
      let bestT = 0;
      let bestDistSq = Infinity;
      let bestLat = 0;
      let bestY = 0;
      let bestYaw = 0;
      for (const seg of segments) {
        for (let k = 0; k <= 5; k++) {
          const t = k / 5;
          const pt = evalSegAt(seg, t, 0);
          const dx = px - pt.x;
          const dz = pz - pt.z;
          const dsq = dx * dx + dz * dz;
          if (dsq < bestDistSq) {
            bestDistSq = dsq;
            bestSeg = seg;
            bestT = t;
            // Signed lateral distance along right vector (cos yaw, -sin yaw)
            bestLat = dx * Math.cos(pt.yaw) - dz * Math.sin(pt.yaw);
            bestY = pt.y;
            bestYaw = pt.yaw;
          }
        }
      }
      return { seg: bestSeg, t: bestT, lat: bestLat, y: bestY, yaw: bestYaw };
    }

    function shiftWorldToOrigin(sx: number, sy: number, sz: number) {
      sim.x -= sx;
      sim.y -= sy;
      sim.z -= sz;
      for (const seg of segments) {
        seg.x0 -= sx;
        seg.y0 -= sy;
        seg.z0 -= sz;
      }
      rebuildRoadMeshes();
      rebuildInstancedProps();
    }

    function recyclePassedSegments(currentSeg: RoadSeg) {
      let recycled = false;
      while (segments[0].sStart + segments[0].length < currentSeg.sStart - SEG_LEN * 2) {
        const old = segments.shift()!;
        const tail = segments[segments.length - 1];
        const nextPat = pickNextPattern(lastPattern, Math.round(tail.sStart / SEG_LEN));
        lastPattern = nextPat;
        configureSeg(old, tail, nextPat, tail.sStart + tail.length);
        segments.push(old);
        recycled = true;
      }
      if (recycled) {
        // Check exact continuity (gap audit!)
        for (let i = 1; i < segments.length; i++) {
          const prevEnd = evalSegAt(segments[i - 1], 1, 0);
          const dx = prevEnd.x - segments[i].x0;
          const dz = prevEnd.z - segments[i].z0;
          if (Math.hypot(dx, dz) > 0.25) sim.poolGaps++;
        }
        rebuildRoadMeshes();
        rebuildInstancedProps();
      }
    }

    // Resize listener
    const onResize = () => {
      const w = Math.max(320, host.clientWidth);
      const h = Math.max(240, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Scratch colors for smooth zone blending
    const targetSky = new THREE.Color();
    const targetFog = new THREE.Color();
    const targetGround = new THREE.Color();
    const targetMoon = new THREE.Color();

    let rafId = 0;
    let lastTs = performance.now();

    const step = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      // Rolling FPS + automatic quality step-down on slow phones
      sim.fpsFrames++;
      sim.fpsTime += dt;
      if (sim.fpsTime >= 1.0) {
        sim.fps = Math.round(sim.fpsFrames / sim.fpsTime);
        sim.fpsFrames = 0;
        sim.fpsTime = 0;
        if (sim.fps < 26 && quality === 'high') {
          sim.lowFpsStreak++;
          if (sim.lowFpsStreak >= 3) {
            quality = 'low';
            dpr = 1.0;
            renderer.setPixelRatio(dpr);
          }
        }
      }

      if (!ctrlRef.current.paused) {
        const pVals = new Set(ctrlRef.current.pointers.values());
        const accel = ctrlRef.current.keys.accel || pVals.has('accel');
        const brake = ctrlRef.current.keys.brake || pVals.has('brake');
        const left = ctrlRef.current.keys.left || pVals.has('left');
        const right = ctrlRef.current.keys.right || pVals.has('right');

        // Gradual acceleration, aerodynamic drag, stronger braking, off-road drag!
        const speedNorm = sim.speedKmh / TOP_SPEED_KMH;
        const drag = (0.14 + speedNorm * 0.42) * 32;
        if (accel) {
          sim.speedKmh += (34 - speedNorm * 14) * dt;
        } else if (brake) {
          sim.speedKmh -= 78 * dt;
        } else {
          sim.speedKmh -= drag * dt;
        }
        if (sim.offRoad) {
          sim.speedKmh -= 28 * dt; // slows gently off-road
        }
        sim.speedKmh = Math.max(0, Math.min(TOP_SPEED_KMH, sim.speedKmh));

        // STRICTLY NO AUTO-STEER: bike goes straight unless player presses left or right!
        const steer = (left ? 1 : 0) - (right ? 1 : 0);
        const targetLean = steer * MAX_LEAN_RAD;
        sim.lean += (targetLean - sim.lean) * Math.min(1, dt * 6.5);
        const speedTurnFactor = Math.min(1, sim.speedKmh / 35);
        sim.yaw += sim.lean * 0.85 * speedTurnFactor * dt;

        // Forward movement along heading (-sin yaw, -cos yaw)
        const speedMs = (sim.speedKmh / 3.6) * 1.15;
        const moveDist = speedMs * dt;
        sim.x -= Math.sin(sim.yaw) * moveDist;
        sim.z -= Math.cos(sim.yaw) * moveDist;
        sim.distM += moveDist;
        sim.wheelAngle += moveDist / 0.34;

        // Check nearest road for elevation, off-road dust, guard-rail gentle pushback
        const info = findNearestRoadInfo(sim.x, sim.z);
        sim.y = info.y;
        sim.offRoad = Math.abs(info.lat) > ROAD_HALF_W;
        if (Math.abs(info.lat) > RAIL_HALF_W) {
          // Gentle guard-rail push back — NO crash!
          const pushSign = Math.sign(info.lat);
          const excess = Math.abs(info.lat) - RAIL_HALF_W;
          sim.x -= Math.cos(info.yaw) * pushSign * excess * 0.85;
          sim.z += Math.sin(info.yaw) * pushSign * excess * 0.85;
          sim.speedKmh = Math.max(12, sim.speedKmh * 0.92);
        }

        setOffRoadUi(sim.offRoad);

        // Origin shift to eliminate jitter far from origin
        if (Math.hypot(sim.x, sim.z) > ORIGIN_SHIFT_DIST) {
          shiftWorldToOrigin(sim.x, sim.y, sim.z);
        }
        recyclePassedSegments(info.seg);

        // Update Zone every 1 km forever with smooth sky/fog/ground fade
        const zoneIdx = Math.floor(sim.distM / ZONE_LEN_M) % RIDE_ZONES.length;
        if (zoneIdx !== sim.zoneIdx) {
          sim.zoneIdx = zoneIdx;
          setZoneName(RIDE_ZONES[zoneIdx].name);
        }
        const zCfg = RIDE_ZONES[zoneIdx];
        targetSky.set(zCfg.skyHex);
        targetFog.set(zCfg.fogHex);
        targetGround.set(zCfg.groundHex);
        targetMoon.set(zCfg.sunMoonHex);
        skyColor.lerp(targetSky, Math.min(1, dt * 1.4));
        fogColor.lerp(targetFog, Math.min(1, dt * 1.4));
        groundColor.lerp(targetGround, Math.min(1, dt * 1.4));
        moonMat.color.lerp(targetMoon, Math.min(1, dt * 1.4));
        gopGroup.visible = zoneIdx === 0;

        // Best distance persistence
        if (Math.round(sim.distM) > sim.bestDist) {
          sim.bestDist = saveBestDistanceM(sim.distM);
          setBestDistM(sim.bestDist);
        }

        // Five badges appear ONCE each with real lines from content.ts
        for (const badge of OFF_DUTY_BADGES) {
          if (sim.distM >= badge.unlockAtM && !sim.badgesUnlocked.has(badge.id)) {
            sim.badgesUnlocked.add(badge.id);
            setBadgeToast({ label: badge.label, line: badge.line });
            audioRef.current?.playBadgeChime();
            if (badgeTimerRef.current !== null) window.clearTimeout(badgeTimerRef.current);
            badgeTimerRef.current = window.setTimeout(() => setBadgeToast(null), 3500);
          }
        }

        // Collectible Stars placed along segments ahead
        for (let i = 0; i < STAR_POOL; i++) {
          const st = starPickups[i];
          if (st.s < sim.distM - 10) {
            st.s = sim.distM + 260 + Math.random() * 140;
            st.lat = (Math.random() - 0.5) * 6.0;
            st.collected = false;
          }
          const seg = segments.find((sg) => st.s >= sg.sStart && st.s <= sg.sStart + sg.length);
          if (seg && !st.collected) {
            const localT = (st.s - seg.sStart) / seg.length;
            const pt = evalSegAt(seg, localT, st.lat);
            st.x = pt.x;
            st.y = pt.y + 1.05 + Math.sin(ts * 0.005 + i) * 0.18;
            st.z = pt.z;
            if (Math.hypot(st.x - sim.x, st.z - sim.z) < 2.2) {
              st.collected = true;
              sim.stars++;
              setStars(sim.stars);
              audioRef.current?.playStarChime();
            }
            dummy.position.set(st.x, st.y, st.z);
            dummy.rotation.set(0, ts * 0.003 + i, 0);
            dummy.scale.setScalar(1);
          } else {
            dummy.position.set(0, -100, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          starInst.setMatrixAt(i, dummy.matrix);
        }
        starInst.instanceMatrix.needsUpdate = true;

        // Dust puffs off-road
        if (sim.offRoad && sim.speedKmh > 12 && quality === 'high') {
          const ds = dustState[sim.dustCursor++ % DUST_COUNT];
          ds.x = sim.x + (Math.random() - 0.5) * 0.8;
          ds.y = sim.y + 0.2;
          ds.z = sim.z + 0.9;
          ds.life = 0.65;
        }
        for (let i = 0; i < DUST_COUNT; i++) {
          const ds = dustState[i];
          if (ds.life > 0) {
            ds.life -= dt;
            ds.y += dt * 0.9;
            dummy.position.set(ds.x, ds.y, ds.z);
            dummy.scale.setScalar((0.6 + (1 - ds.life) * 1.4));
          } else {
            dummy.position.set(0, -100, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          dustInst.setMatrixAt(i, dummy.matrix);
        }
        dustInst.instanceMatrix.needsUpdate = true;

        // High-speed wind streaks
        for (let i = 0; i < WIND_COUNT; i++) {
          const w = windOffsets[i];
          if (sim.speedKmh > 42 && quality === 'high') {
            w.z += speedMs * dt * 1.4;
            if (w.z > 6) {
              w.z = -24 - Math.random() * 14;
              w.x = (Math.random() - 0.5) * 9;
            }
            const sx = sim.x + Math.cos(sim.yaw) * w.x - Math.sin(sim.yaw) * w.z;
            const sz = sim.z - Math.sin(sim.yaw) * w.x - Math.cos(sim.yaw) * w.z;
            dummy.position.set(sx, sim.y + w.y, sz);
            dummy.rotation.set(0, sim.yaw, 0);
            dummy.scale.set(1, 1, 0.8 + speedNorm * 1.4);
          } else {
            dummy.position.set(0, -100, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          windInst.setMatrixAt(i, dummy.matrix);
        }
        windInst.instanceMatrix.needsUpdate = true;

        // Update Audio
        audioRef.current?.updateEngine(speedNorm, computeGear(sim.speedKmh), brake);

        // Animate Bike Rig (wheels spin, fork steers subtly, lean smoothly!)
        bikeGroup.position.set(sim.x, sim.y, sim.z);
        bikeGroup.rotation.y = sim.yaw;
        leanPivot.rotation.z = sim.lean;
        if (bikeRigRef.current) {
          if (bikeRigRef.current.frontWheel) bikeRigRef.current.frontWheel.rotation.x = sim.wheelAngle;
          if (bikeRigRef.current.rearWheel) bikeRigRef.current.rearWheel.rotation.x = sim.wheelAngle;
          if (bikeRigRef.current.fork) bikeRigRef.current.fork.rotation.y = sim.lean * 0.22;
        }
        tailGlowMat.opacity = brake ? 1.0 : 0.72;
        ground.position.set(sim.x, sim.y - 0.35, sim.z);
        skyGroup.position.set(sim.x, sim.y, sim.z);

        // Camera: Chase view (low behind bike & rider) OR Handlebar view!
        const shake = sim.offRoad && sim.speedKmh > 12 ? (Math.random() - 0.5) * 0.08 : 0;
        const targetFov = 56 + speedNorm * 12;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
          camera.updateProjectionMatrix();
        }
        if (ctrlRef.current.cameraMode === 'chase') {
          rider.group.visible = true;
          beam.visible = true;
          const backDist = 4.25;
          camera.position.set(
            sim.x + Math.sin(sim.yaw) * backDist + shake,
            sim.y + 1.62 + Math.abs(shake),
            sim.z + Math.cos(sim.yaw) * backDist,
          );
          camera.lookAt(
            sim.x - Math.sin(sim.yaw) * 6.5,
            sim.y + 1.02,
            sim.z - Math.cos(sim.yaw) * 6.5,
          );
        } else {
          // Handlebar cockpit view!
          rider.group.visible = false;
          beam.visible = false;
          camera.position.set(
            sim.x - Math.sin(sim.yaw) * 0.32 + shake * 0.5,
            sim.y + 1.24 + Math.abs(shake) * 0.5,
            sim.z - Math.cos(sim.yaw) * 0.32,
          );
          camera.lookAt(
            sim.x - Math.sin(sim.yaw) * 18,
            sim.y + 1.06,
            sim.z - Math.cos(sim.yaw) * 18,
          );
        }

        // Update HUD directly via refs (zero React re-render per frame!)
        if (speedTextRef.current) speedTextRef.current.textContent = String(Math.round(sim.speedKmh));
        if (gearTextRef.current) {
          const g = computeGear(sim.speedKmh);
          gearTextRef.current.textContent = g === 0 ? 'N' : String(g);
        }
        if (needleRef.current) {
          const deg = -120 + (sim.speedKmh / TOP_SPEED_KMH) * 240;
          needleRef.current.setAttribute('transform', `rotate(${deg.toFixed(1)} 56 52)`);
        }
        if (distTextRef.current) distTextRef.current.textContent = formatDist(sim.distM);
        if (bestDistRef.current) bestDistRef.current.textContent = formatDist(sim.bestDist);
      }

      renderer.render(scene, camera);

      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      window.__OFFDUTY_RIDE_DEBUG__ = {
        speedKmh: Math.round(sim.speedKmh),
        distM: Math.round(sim.distM),
        bestDistM: sim.bestDist,
        zoneName: RIDE_ZONES[sim.zoneIdx].name,
        zoneIdx: sim.zoneIdx,
        cameraMode: ctrlRef.current.cameraMode,
        leanDeg: Number(((sim.lean * 180) / Math.PI).toFixed(1)),
        yawRad: Number(sim.yaw.toFixed(3)),
        latOffset: Number(findNearestRoadInfo(sim.x, sim.z).lat.toFixed(2)),
        offRoad: sim.offRoad,
        drawCalls: renderer.info.render.calls,
        fps: sim.fps,
        poolGaps: sim.poolGaps,
        stars: sim.stars,
        badgesCount: sim.badgesUnlocked.size,
        quality,
        paused: ctrlRef.current.paused,
        heapMB: mem ? Number((mem.usedJSHeapSize / 1048576).toFixed(1)) : null,
        setTestDistanceM: (m: number) => {
          sim.distM = m;
          const zi = Math.floor(m / ZONE_LEN_M) % RIDE_ZONES.length;
          sim.zoneIdx = zi;
          setZoneName(RIDE_ZONES[zi].name);
          segments.forEach((sg, idx) => {
            sg.sStart = m + (idx - 2) * SEG_LEN;
            sg.zoneIdx = Math.floor(Math.max(0, sg.sStart) / ZONE_LEN_M) % RIDE_ZONES.length;
          });
          rebuildInstancedProps();
        },
      };

      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);

    return () => {
      disposed = true;
      unsubProg();
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      if (badgeTimerRef.current !== null) window.clearTimeout(badgeTimerRef.current);
      delete window.__OFFDUTY_RIDE_DEBUG__;
      audioRef.current?.stopEngine();
      bikeRigRef.current?.dispose();
      bikeRigRef.current = null;
      rider.dispose();
      riderRef.current = null;
      combinedRoadMesh.geometry.dispose();
      combinedRailLMesh.geometry.dispose();
      combinedRailRMesh.geometry.dispose();
      gopGeos.forEach((g) => g.dispose());
      gopMat.dispose();
      gopLightMat.dispose();
      [groundGeo, moonGeo, skyStarGeo, poleGeo, lampGeo, refGeo, treeGeo, bldgGeo, starPickupGeo, windGeo, dustGeo, beamGeo, tailGlowGeo].forEach((g) => g.dispose());
      [groundMat, moonMat, skyStarMat, roadMat, railMat, poleMat, lampMat, refMat, treeMat, bldgMat, starPickupMat, windMat, dustMat, beamMat, tailGlowMat].forEach((m) => m.dispose());
      asphaltTex.dispose();
      beamTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reducedMotion]);

  // Multi-touch safe pointer handlers for ALWAYS-visible 90px buttons
  const onCtrlDown = (ctrl: ControlKey) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (ctrl === 'accel') {
      audioRef.current?.unlock();
      if (!ctrlRef.current.paused) audioRef.current?.startEngine();
    }
    ctrlRef.current.pointers.set(e.pointerId, ctrl);
    syncHeldUi();
  };
  const onCtrlUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    ctrlRef.current.pointers.delete(e.pointerId);
    syncHeldUi();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="offduty-ride-title"
          data-offduty-modal
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[95] bg-[#0B0F1A] text-[#EFE6D2] flex flex-col overflow-hidden"
        >
          {/* Compact Top HUD Bar */}
          <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2 bg-[#15110F]/90 border-b border-[#EFE6D2]/15">
            <div className="flex items-center gap-3 min-w-0">
              <div>
                <p className="poster-eyebrow text-[10px] sm:text-[11px] text-[#F7C843] m-0 whitespace-nowrap">
                  Zone · {zoneName}
                </p>
                <h2 id="offduty-ride-title" className="poster-display text-[18px] sm:text-[22px] leading-none m-0">
                  Endless ride
                </h2>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 text-[11px] sm:text-[12px] poster-body">
                <span>
                  Dist <strong ref={distTextRef} data-ride-dist className="text-[#F7C843] tabular-nums">0 m</strong>
                </span>
                <span className="hidden sm:inline text-[#EFE6D2]/70">
                  Best <strong ref={bestDistRef} data-ride-best className="text-[#EFE6D2] tabular-nums">{formatDist(bestDistM)}</strong>
                </span>
                <span data-ride-stars className="text-[#F7C843] font-bold tabular-nums">
                  ★ {stars}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                data-ride-view-btn
                onClick={toggleCamera}
                className="min-h-[38px] px-2.5 sm:px-3 border border-[#EFE6D2]/30 bg-[#1B1613] hover:border-[#F7C843] poster-body text-[11.5px] sm:text-[12.5px] font-semibold text-[#EFE6D2] cursor-pointer"
              >
                {cameraMode === 'chase' ? 'Chase (V)' : 'Bars (V)'}
              </button>
              <button
                type="button"
                data-ride-horn-btn
                onClick={triggerHorn}
                className="min-h-[38px] px-2.5 border border-[#EFE6D2]/30 bg-[#1B1613] hover:border-[#F7C843] poster-body text-[11.5px] sm:text-[12.5px] font-semibold text-[#EFE6D2] cursor-pointer"
              >
                Horn
              </button>
              <button
                type="button"
                data-ride-pause-btn
                onClick={togglePause}
                className="min-h-[38px] px-2.5 sm:px-3 border border-[#F7C843]/55 bg-[#1B1613] hover:bg-[#F7C843] hover:text-[#15110F] poster-body text-[11.5px] sm:text-[12.5px] font-bold text-[#F7C843] cursor-pointer"
              >
                {paused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                data-offduty-close
                onClick={handleExit}
                className="min-h-[38px] px-2.5 sm:px-3 border border-[#EFE6D2]/35 bg-[#1B1613] hover:border-[#E0452F] poster-body text-[11.5px] sm:text-[12.5px] font-semibold text-[#EFE6D2] cursor-pointer"
              >
                Exit
              </button>
            </div>
          </header>

          {reducedMotion ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 gap-3 max-w-[640px] mx-auto">
              <p className="poster-body text-[15px] text-[#EFE6D2]/85 text-center m-0">
                Reduced motion is enabled. Here are the five ride lines directly:
              </p>
              {OFF_DUTY_BADGES.map((b) => (
                <div key={b.id} className="w-full border-l-4 border-[#F7C843] bg-[#181412] px-4 py-2.5">
                  <p className="poster-eyebrow text-[11px] text-[#F7C843] m-0">{b.label}</p>
                  <p className="poster-body text-[14.5px] text-[#EFE6D2] m-0">{b.line}</p>
                </div>
              ))}
              <button type="button" onClick={handleExit} className="poster-btn-primary min-h-[50px] px-6">
                Back to garage
              </button>
            </div>
          ) : (
            <div className="relative flex-1 min-h-0 overflow-hidden select-none">
              <div ref={hostRef} data-ride-canvas-host className="w-full h-full" />

              {/* Loading progress overlay while bike.glb streams */}
              {!bikeLoaded && (
                <div
                  data-ride-loader
                  className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#0B0F1A]/88 px-6"
                >
                  <p className="poster-eyebrow text-[12px] text-[#F7C843] m-0">
                    Loading Sport Motorcycle · {loadProgress}%
                  </p>
                  <div className="w-full max-w-[280px] h-2 bg-[#2B2524] overflow-hidden">
                    <div className="h-full bg-[#F7C843] transition-[width] duration-150" style={{ width: `${loadProgress}%` }} />
                  </div>
                </div>
              )}

              {/* Subtle off-road edge tint */}
              {offRoadUi && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 border-[5px] border-[#E8862E]/60"
                />
              )}

              {/* One-time Badge Toast (5 verified content.ts lines) */}
              <AnimatePresence>
                {badgeToast && (
                  <motion.div
                    data-offduty-badge-toast
                    initial={{ opacity: 0, y: -14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,460px)] border-2 border-[#F7C843] bg-[#15110F]/94 px-4 py-2.5 text-center shadow-2xl"
                  >
                    <p className="poster-eyebrow text-[10px] text-[#F7C843] m-0">
                      Badge · {badgeToast.label}
                    </p>
                    <p className="poster-body text-[13.5px] sm:text-[14.5px] text-[#EFE6D2] m-0 mt-0.5">
                      {badgeToast.line}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Analog Speedometer centered above bottom edge */}
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 hidden sm:block">
                <svg viewBox="0 0 112 108" className="w-[104px] h-[100px] drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)]">
                  <circle cx="56" cy="52" r="46" fill="#141316" fillOpacity="0.88" stroke="#EFE6D2" strokeWidth="2.5" />
                  {Array.from({ length: 9 }).map((_, idx) => {
                    const a = ((-120 + idx * 30) * Math.PI) / 180;
                    return (
                      <line
                        key={idx}
                        x1={56 + Math.sin(a) * 34}
                        y1={52 - Math.cos(a) * 34}
                        x2={56 + Math.sin(a) * 42}
                        y2={52 - Math.cos(a) * 42}
                        stroke={idx >= 7 ? '#E0452F' : '#EFE6D2'}
                        strokeWidth="2.4"
                      />
                    );
                  })}
                  <g ref={needleRef} transform="rotate(-120 56 52)">
                    <line x1="56" y1="52" x2="56" y2="17" stroke="#F7C843" strokeWidth="3.2" strokeLinecap="round" />
                    <circle cx="56" cy="52" r="5" fill="#E8862E" />
                  </g>
                  <text ref={speedTextRef} data-offduty-speed x="56" y="74" fill="#F7C843" fontSize="17" fontWeight="bold" fontFamily="Georgia, serif" textAnchor="middle">
                    0
                  </text>
                  <text x="56" y="84" fill="#EFE6D2" opacity="0.7" fontSize="6.5" fontWeight="bold" textAnchor="middle">KM/H</text>
                  <text ref={gearTextRef} data-offduty-gear x="56" y="96" fill="#6FE0C4" fontSize="11" fontWeight="bold" textAnchor="middle">
                    N
                  </text>
                </svg>
              </div>

              {/* ALWAYS-VISIBLE MULTI-TOUCH CONTROLS: Left/Right (bottom-left), Brake/Accelerate (bottom-right) */}
              <div className="absolute inset-x-2 sm:inset-x-4 bottom-2.5 sm:bottom-4 z-20 flex items-end justify-between pointer-events-none">
                <div className="flex items-center gap-1.5 sm:gap-2.5 pointer-events-auto">
                  <button
                    type="button"
                    data-ctrl="left"
                    onPointerDown={onCtrlDown('left')}
                    onPointerUp={onCtrlUp}
                    onPointerCancel={onCtrlUp}
                    aria-label="Steer Left (A or Left Arrow)"
                    className={`w-[78px] h-[78px] sm:w-[90px] sm:h-[90px] border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer touch-none select-none transition-all ${
                      heldUi.left
                        ? 'bg-[#F7C843] border-[#EFE6D2] text-[#15110F] shadow-[0_0_22px_rgba(247,200,67,0.85)]'
                        : 'bg-[#15110F]/82 border-[#EFE6D2]/40 text-[#EFE6D2]'
                    }`}
                  >
                    <span className="text-[22px] leading-none font-bold">←</span>
                    <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase leading-none">LEFT</span>
                    <span className="text-[9px] opacity-75">A / ←</span>
                  </button>
                  <button
                    type="button"
                    data-ctrl="right"
                    onPointerDown={onCtrlDown('right')}
                    onPointerUp={onCtrlUp}
                    onPointerCancel={onCtrlUp}
                    aria-label="Steer Right (D or Right Arrow)"
                    className={`w-[78px] h-[78px] sm:w-[90px] sm:h-[90px] border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer touch-none select-none transition-all ${
                      heldUi.right
                        ? 'bg-[#F7C843] border-[#EFE6D2] text-[#15110F] shadow-[0_0_22px_rgba(247,200,67,0.85)]'
                        : 'bg-[#15110F]/82 border-[#EFE6D2]/40 text-[#EFE6D2]'
                    }`}
                  >
                    <span className="text-[22px] leading-none font-bold">→</span>
                    <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase leading-none">RIGHT</span>
                    <span className="text-[9px] opacity-75">D / →</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2.5 pointer-events-auto">
                  <button
                    type="button"
                    data-ctrl="brake"
                    onPointerDown={onCtrlDown('brake')}
                    onPointerUp={onCtrlUp}
                    onPointerCancel={onCtrlUp}
                    aria-label="Brake (S or Down Arrow)"
                    className={`w-[78px] h-[78px] sm:w-[90px] sm:h-[90px] border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer touch-none select-none transition-all ${
                      heldUi.brake
                        ? 'bg-[#E0452F] border-[#EFE6D2] text-[#EFE6D2] shadow-[0_0_22px_rgba(224,69,47,0.85)]'
                        : 'bg-[#15110F]/82 border-[#E0452F]/70 text-[#F59A8B]'
                    }`}
                  >
                    <span className="text-[22px] leading-none font-bold">↓</span>
                    <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase leading-none">BRAKE</span>
                    <span className="text-[9px] opacity-75">S / ↓</span>
                  </button>
                  <button
                    type="button"
                    data-ctrl="accel"
                    onPointerDown={onCtrlDown('accel')}
                    onPointerUp={onCtrlUp}
                    onPointerCancel={onCtrlUp}
                    aria-label="Accelerate (W or Up Arrow)"
                    style={{ color: '#15110F' }}
                    className={`w-[78px] h-[78px] sm:w-[90px] sm:h-[90px] border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer touch-none select-none transition-all ${
                      heldUi.accel
                        ? 'bg-[#46C93A] border-[#EFE6D2] shadow-[0_0_24px_rgba(70,201,58,0.9)]'
                        : 'bg-[#F7C843] border-[#F7C843]'
                    }`}
                  >
                    <span className="text-[22px] leading-none font-bold text-[#15110F]">↑</span>
                    <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase leading-none text-[#15110F]">
                      ACCEL
                    </span>
                    <span className="text-[9px] font-semibold text-[#15110F]/80">W / ↑</span>
                  </button>
                </div>
              </div>

              {/* Pause Overlay */}
              {paused && (
                <div
                  data-ride-pause-menu
                  className="absolute inset-0 z-30 bg-[#15110F]/84 backdrop-blur-sm flex items-center justify-center p-4"
                >
                  <div className="w-full max-w-[420px] border-2 border-[#F7C843] bg-[#181412] p-5 flex flex-col gap-3 text-center shadow-2xl">
                    <p className="poster-eyebrow text-[11px] text-[#F7C843] m-0">Paused</p>
                    <h3 className="poster-display text-[32px] leading-none m-0">Take a breather</h3>
                    <p className="poster-body text-[13px] text-[#EFE6D2]/75 m-0">
                      Best distance: <strong className="text-[#F7C843]">{formatDist(bestDistM)}</strong> · Stars: <strong className="text-[#F7C843]">{stars}</strong>
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button type="button" onClick={togglePause} className="poster-btn-primary min-h-[48px] px-5">
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resetFnRef.current?.();
                          togglePause();
                        }}
                        className="poster-btn-secondary min-h-[48px] px-4"
                      >
                        Restart
                      </button>
                      <button
                        type="button"
                        onClick={handleExit}
                        className="border border-[#EFE6D2]/35 bg-[#221D1A] text-[#EFE6D2] min-h-[48px] px-4 poster-body text-[14px] font-semibold cursor-pointer"
                      >
                        Exit
                      </button>
                    </div>
                    <p className="m-0 pt-2 border-t border-[#EFE6D2]/12 poster-body text-[10.5px] text-[#EFE6D2]/58">
                      3D bike credit: {BIKE_MODEL_CREDIT}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
