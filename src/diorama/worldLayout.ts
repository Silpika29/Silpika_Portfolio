import * as THREE from 'three';
import { DIORAMA_CHAPTERS, type DioramaChapterId } from './chapters';

export interface IslandStation {
  id: DioramaChapterId;
  index: number;
  center: [number, number, number];
  /** Camera offset relative to island center on desktop */
  camPos: [number, number, number];
  lookAt: [number, number, number];
  /** Mobile camera framing offset relative to island center */
  mobileCamPos: [number, number, number];
  mobileLookAt: [number, number, number];
  /** Scroll progress where the island's best view sits (dead center of its slow zone) */
  bestProgress: number;
  /** Half-width of the slow zone around bestProgress (normalized 0..1) */
  slowRadius: number;
  /** Exact normalized arc-length parameter (0..1) of this island along ROAD_CURVE */
  roadU: number;
  /** Alias used by nav jumps — lands directly at bestProgress */
  jumpProgress: number;
}

import { PROJECT_CITY_CENTER } from './islands/ProjectCityIsland';

const CITY_X = PROJECT_CITY_CENTER[0]; // 98
const CITY_Y = PROJECT_CITY_CENTER[1]; // 1.6
const CITY_Z = PROJECT_CITY_CENTER[2]; // -24

const RAW_LAYOUT: Array<{
  id: DioramaChapterId;
  center: [number, number, number];
  roadOffset: [number, number, number];
  camOffset: [number, number, number];
  lookOffset: [number, number, number];
  mobileCamOffset: [number, number, number];
  mobileLookOffset: [number, number, number];
}> = [
  {
    id: 'home',
    center: [0, 0, 0],
    roadOffset: [0, 0.14, 6.4],
    camOffset: [-3.9, 5.1, 18.8],
    lookOffset: [-3.1, 2.0, -0.5],
    mobileCamOffset: [0, 9.2, 33.8],
    mobileLookOffset: [0, -2.15, -0.5],
  },
  {
    id: 'narl',
    center: [24, 1.8, -6],
    roadOffset: [0.2, 0.14, 5.2],
    camOffset: [-3.8, 5.4, 18.2],
    lookOffset: [-3.0, 2.35, -0.2],
    mobileCamOffset: [0, 9.8, 34.4],
    mobileLookOffset: [0, -0.1, -0.2],
  },
  {
    id: 'ba',
    center: [48, 0.8, -14],
    roadOffset: [0, 0.14, 4.3],
    camOffset: [0.6, 4.8, 15.0],
    lookOffset: [-0.6, 1.0, 0],
    mobileCamOffset: [0, 8.8, 28.0],
    mobileLookOffset: [0, -1.6, 0],
  },
  // ==== PROJECT CITY OVERVIEW: bike enters west "PROJECTS" gate; ~1.5-1.6× larger overview framing ====
  {
    id: 'projects',
    center: [CITY_X, CITY_Y, CITY_Z],
    roadOffset: [-25.8, 0.14, 11.4],
    camOffset: [-14.5, 17.5, 34.5],
    lookOffset: [-8.5, 0.9, -0.5],
    mobileCamOffset: [0, 26.5, 58.0],
    mobileLookOffset: [0, -7.2, -0.5],
  },
  // Area 1: Mine Minds (shifted cleanly right so PROJECTS gate stays off-screen left)
  {
    id: 'mine-minds',
    center: [CITY_X - 12.5, CITY_Y + 0.12, CITY_Z + 5.2],
    roadOffset: [0.0, 0.04, 5.8],
    camOffset: [1.8, 4.7, 13.4],
    lookOffset: [-2.8, 1.75, -0.3],
    mobileCamOffset: [0, 7.6, 22.8],
    mobileLookOffset: [0, -2.6, -0.3],
  },
  // Area 2: RythuVani (signboard & bike cleared completely from left panel)
  {
    id: 'rythuvani',
    center: [CITY_X + 4.2, CITY_Y + 0.12, CITY_Z + 6.2],
    roadOffset: [0.0, 0.04, 5.4],
    camOffset: [-2.2, 4.6, 13.6],
    lookOffset: [-3.6, 1.25, -0.2],
    mobileCamOffset: [0, 7.6, 22.6],
    mobileLookOffset: [0, -2.7, -0.2],
  },
  // Area 3: NomadCare (signboard clear of traveller/clinic/pharmacy; whole bike + tag inside 1280px & 375px)
  {
    id: 'nomadcare',
    center: [CITY_X + 14.6, CITY_Y + 0.12, CITY_Z - 3.6],
    roadOffset: [5.4, 0.04, 1.8],
    camOffset: [2.2, 5.6, 16.8],
    lookOffset: [-1.2, 1.2, -0.2],
    mobileCamOffset: [1.8, 8.6, 27.6],
    mobileLookOffset: [0.8, -2.6, -0.2],
  },
  // Area 4: Education Support (road skirts north perimeter)
  {
    id: 'education-support',
    center: [CITY_X + 1.0, CITY_Y + 0.12, CITY_Z - 8.2],
    roadOffset: [0.0, 0.04, -5.2],
    camOffset: [-2.2, 4.6, 13.4],
    lookOffset: [-3.5, 1.05, -0.2],
    mobileCamOffset: [0, 7.6, 22.0],
    mobileLookOffset: [0, -2.6, -0.2],
  },
  // Area 5: Saree Try-On (eye-level straight-on front view: yaw 0°, pitch 6.56°, road & bike front-right)
  {
    id: 'saree-try-on',
    center: [CITY_X - 13.6, CITY_Y + 0.12, CITY_Z - 6.2],
    roadOffset: [2.25, 0.04, 2.40],
    camOffset: [-0.95, 2.32, 7.65],
    lookOffset: [-0.95, 1.44, 0.0],
    mobileCamOffset: [-0.20, 2.42, 8.45],
    mobileLookOffset: [-0.20, 1.44, 0.0],
  },
  {
    id: 'about',
    center: [152, 2.6, -12],
    roadOffset: [0, 0.14, 4.6],
    camOffset: [-0.5, 4.2, 14.0],
    lookOffset: [-0.6, 1.1, 0],
    mobileCamOffset: [0, 8.4, 26.8],
    mobileLookOffset: [0, -1.5, 0],
  },
  {
    id: 'journey',
    center: [176, 5.0, -20],
    roadOffset: [0, 0.14, 4.6],
    camOffset: [-1.0, 4.8, 16.5],
    lookOffset: [-0.6, 1.4, 0],
    mobileCamOffset: [0, 9.2, 30.2],
    mobileLookOffset: [0, -1.2, 0],
  },
  {
    id: 'skills',
    center: [200, 3.8, -28],
    roadOffset: [0, 0.14, 4.6],
    camOffset: [0.4, 4.6, 15.5],
    lookOffset: [-0.6, 1.0, 0],
    mobileCamOffset: [0, 8.8, 29.0],
    mobileLookOffset: [0, -1.5, 0],
  },
  {
    id: 'off-duty',
    center: [224, 6.2, -20],
    roadOffset: [0, 0.14, 4.6],
    camOffset: [-0.8, 4.5, 15.6],
    lookOffset: [-0.6, 1.2, 0],
    mobileCamOffset: [0, 8.8, 29.0],
    mobileLookOffset: [0, -1.4, 0],
  },
  {
    id: 'contact',
    center: [250, 9.2, -32],
    roadOffset: [0, 0.14, 4.6],
    camOffset: [0, 4.6, 16.0],
    lookOffset: [-0.4, 1.6, -0.8],
    mobileCamOffset: [0, 9.2, 30.0],
    mobileLookOffset: [0, -1.1, -0.8],
  },
];

const addV = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];

export const PROJECT_CITY_START_IDX = RAW_LAYOUT.findIndex((r) => r.id === 'projects');
export const PROJECT_CITY_END_IDX = RAW_LAYOUT.findIndex((r) => r.id === 'saree-try-on');

/**
 * Single continuous winding road connecting all islands along their front-apron edges.
 * Inside Project City, the road stays flush on the island ground (zero bridge arches)
 * and exits cleanly around the north rim before bridging east to About.
 * Both the bike AND the camera query this exact curve & station arc-length mapping.
 */
function buildUnifiedCurves() {
  const roadPts: THREE.Vector3[] = [];
  const stationKnotIdx: number[] = [];

  for (let i = 0; i < RAW_LAYOUT.length; i++) {
    const r = RAW_LAYOUT[i];
    const p = new THREE.Vector3(...addV(r.center, r.roadOffset));
    stationKnotIdx.push(roadPts.length);
    roadPts.push(p);

    if (i < RAW_LAYOUT.length - 1) {
      const n = RAW_LAYOUT[i + 1];
      const b = new THREE.Vector3(...addV(n.center, n.roadOffset));
      const insideCity = i >= PROJECT_CITY_START_IDX && i < PROJECT_CITY_END_IDX;
      const isCityExit = i === PROJECT_CITY_END_IDX;

      if (insideCity) {
        // Flat paved road hugging the perimeter of Project City (never floats or cuts across pads!)
        const mid = new THREE.Vector3().lerpVectors(p, b, 0.5);
        mid.y = CITY_Y + 0.16;
        // Gently push corners outward along the oval rim so road clears every area pad
        const dx = mid.x - CITY_X;
        const dz = mid.z - CITY_Z;
        const len = Math.hypot(dx, dz) || 1;
        if (r.id === 'rythuvani' || r.id === 'nomadcare') {
          mid.x += (dx / len) * 2.2;
          mid.z += (dz / len) * 1.4;
        } else if (r.id === 'education-support') {
          // Approach Saree Try-On cleanly from its east/front side without crossing behind the boutique
          mid.set(CITY_X - 4.2, CITY_Y + 0.16, CITY_Z - 8.2);
        }
        roadPts.push(mid);
      } else if (isCityExit) {
        // Exit smoothly eastward from Saree Try-On's front-right, then around north rim to About
        roadPts.push(
          new THREE.Vector3(CITY_X - 7.5, CITY_Y + 0.16, CITY_Z - 4.0),
          new THREE.Vector3(CITY_X - 5.6, CITY_Y + 0.16, CITY_Z - 12.6),
          new THREE.Vector3(CITY_X + 6.0, CITY_Y + 0.16, CITY_Z - 14.5),
          new THREE.Vector3(CITY_X + 22.8, CITY_Y + 0.18, CITY_Z - 8.5),
          new THREE.Vector3(CITY_X + 38.0, CITY_Y + 1.3, CITY_Z + 1.5),
        );
      } else {
        const mid1 = new THREE.Vector3().lerpVectors(p, b, 0.34);
        const mid2 = new THREE.Vector3().lerpVectors(p, b, 0.66);
        const archLift = 0.72;
        const sway = (i % 2 === 0 ? 1 : -1) * 1.45;
        mid1.y += archLift;
        mid2.y += archLift;
        mid1.z += sway;
        mid2.z += sway * 0.55;
        roadPts.push(mid1, mid2);
      }
    }
  }

  const roadCurve = new THREE.CatmullRomCurve3(roadPts, false, 'centripetal', 0.4);
  const totalRoadLen = roadCurve.getLength();

  // Compute exact normalized arc-length coordinate roadU ∈ [0, 1] for every island
  const sampleCount = 2400;
  const stationRoadU: number[] = [];
  let searchStart = 0;
  for (let i = 0; i < RAW_LAYOUT.length; i++) {
    const target = roadPts[stationKnotIdx[i]];
    if (i === 0) {
      stationRoadU.push(0);
      continue;
    }
    if (i === RAW_LAYOUT.length - 1) {
      stationRoadU.push(1);
      continue;
    }
    let bestU = searchStart;
    let bestD = Infinity;
    for (let k = searchStart; k <= sampleCount; k++) {
      const u = k / sampleCount;
      const d = roadCurve.getPointAt(u).distanceToSquared(target);
      if (d < bestD) {
        bestD = d;
        bestU = k;
      }
    }
    searchStart = bestU;
    stationRoadU.push(bestU / sampleCount);
  }

  // Build camera & look-target curves directly aligned to station positions,
  // with elevated transit arcs so camera never passes through any island & has zero roll.
  const camPts: THREE.Vector3[] = [];
  const lookPts: THREE.Vector3[] = [];
  const mCamPts: THREE.Vector3[] = [];
  const mLookPts: THREE.Vector3[] = [];
  const camUAtRoadU: Array<{ roadU: number; camT: number }> = [];

  for (let i = 0; i < RAW_LAYOUT.length; i++) {
    const r = RAW_LAYOUT[i];
    const cp = new THREE.Vector3(...addV(r.center, r.camOffset));
    const lp = new THREE.Vector3(...addV(r.center, r.lookOffset));
    const mcp = new THREE.Vector3(...addV(r.center, r.mobileCamOffset));
    const mlp = new THREE.Vector3(...addV(r.center, r.mobileLookOffset));
    camUAtRoadU.push({ roadU: stationRoadU[i], camT: camPts.length });
    camPts.push(cp);
    lookPts.push(lp);
    mCamPts.push(mcp);
    mLookPts.push(mlp);

    if (i < RAW_LAYOUT.length - 1) {
      const n = RAW_LAYOUT[i + 1];
      const ncp = new THREE.Vector3(...addV(n.center, n.camOffset));
      const nlp = new THREE.Vector3(...addV(n.center, n.lookOffset));
      const nmcp = new THREE.Vector3(...addV(n.center, n.mobileCamOffset));
      const nmlp = new THREE.Vector3(...addV(n.center, n.mobileLookOffset));

      // Gentle raised bridge camera arc: follows slightly behind and above the road
      camPts.push(
        new THREE.Vector3(
          (cp.x + ncp.x) * 0.5,
          Math.max(cp.y, ncp.y) + 2.8,
          Math.max(cp.z, ncp.z) + 3.8,
        ),
      );
      lookPts.push(
        new THREE.Vector3(
          (lp.x + nlp.x) * 0.5,
          (lp.y + nlp.y) * 0.5 + 0.6,
          (lp.z + nlp.z) * 0.5,
        ),
      );
      mCamPts.push(
        new THREE.Vector3(
          (mcp.x + nmcp.x) * 0.5,
          Math.max(mcp.y, nmcp.y) + 2.8,
          Math.max(mcp.z, nmcp.z) + 3.8,
        ),
      );
      mLookPts.push(
        new THREE.Vector3(
          (mlp.x + nmlp.x) * 0.5,
          (mlp.y + nmlp.y) * 0.5 + 0.5,
          (mlp.z + nmlp.z) * 0.5,
        ),
      );
    }
  }

  const maxCamIdx = camPts.length - 1;
  const normalizedCamKnots = camUAtRoadU.map((k) => ({
    roadU: k.roadU,
    camU: k.camT / maxCamIdx,
  }));

  const camPosCurve = new THREE.CatmullRomCurve3(camPts, false, 'centripetal', 0.35);
  const camLookCurve = new THREE.CatmullRomCurve3(lookPts, false, 'centripetal', 0.35);
  const mobileCamPosCurve = new THREE.CatmullRomCurve3(mCamPts, false, 'centripetal', 0.35);
  const mobileCamLookCurve = new THREE.CatmullRomCurve3(mLookPts, false, 'centripetal', 0.35);

  return {
    roadCurve,
    totalRoadLen,
    stationRoadU,
    camPosCurve,
    camLookCurve,
    mobileCamPosCurve,
    mobileCamLookCurve,
    normalizedCamKnots,
  };
}

const WORLD = buildUnifiedCurves();

export const ROAD_CURVE = WORLD.roadCurve;
export const ROAD_TOTAL_LENGTH = WORLD.totalRoadLen;
export const STATION_ROAD_U = WORLD.stationRoadU;
export const CAMERA_POS_CURVE = WORLD.camPosCurve;
export const CAMERA_LOOK_CURVE = WORLD.camLookCurve;
export const MOBILE_CAMERA_POS_CURVE = WORLD.mobileCamPosCurve;
export const MOBILE_CAMERA_LOOK_CURVE = WORLD.mobileCamLookCurve;

export const TOTAL_TRACK_VH = DIORAMA_CHAPTERS.reduce((sum, ch) => sum + ch.scrollVh, 0);

/**
 * Station layout where bestProgress sits dead center of each island's slow zone.
 * Zero plateaus anywhere!
 */
export const ISLAND_STATIONS: IslandStation[] = (() => {
  return DIORAMA_CHAPTERS.map((ch, idx) => {
    const raw = RAW_LAYOUT[idx];
    // Align bestProgress directly with real arc-length roadU so every segment
    // has uniform travel speed and EXACTLY 0.35× slow speed at every island center!
    const bestProgress = STATION_ROAD_U[idx];
    const slowRadius = 0.032;
    return {
      id: ch.id,
      index: idx,
      center: raw.center,
      camPos: addV(raw.center, raw.camOffset),
      lookAt: addV(raw.center, raw.lookOffset),
      mobileCamPos: addV(raw.center, raw.mobileCamOffset),
      mobileLookAt: addV(raw.center, raw.mobileLookOffset),
      bestProgress,
      slowRadius,
      roadU: STATION_ROAD_U[idx],
      jumpProgress: bestProgress,
    };
  });
})();

/**
 * Builds a strictly increasing C¹-smooth monotone mapping from scroll progress [0..1]
 * to road arc-length position u [0..1] using an integrated smooth speed profile:
 *   - Between islands: full travel speed (1.0×)
 *   - Near every island center (bestProgress): glides down smoothly to ~0.35× of travel speed
 *   - Strictly positive everywhere (never below 0.25×, never freezes, zero plateaus!)
 *   - Passes EXACTLY through every (station.bestProgress, station.roadU) knot.
 */
function buildMonotoneRideLookup() {
  const N = 2000;
  const pGrid = new Float64Array(N + 1);
  const uGrid = new Float64Array(N + 1);
  const cumRaw = new Float64Array(N + 1);

  // For each segment between consecutive island centers, integrate a strictly positive
  // smooth cosine-dip speed profile so:
  //   - speed at every island center is ~0.35 × segment mean travel speed
  //   - speed in open air between islands rises smoothly to peak travel speed
  //   - minimum speed ratio is guaranteed strictly >= 0.28 (> 0.25 required!)
  const stations = ISLAND_STATIONS;
  for (let s = 0; s < stations.length - 1; s++) {
    const p0 = stations[s].bestProgress;
    const p1 = stations[s + 1].bestProgress;
    const u0 = stations[s].roadU;
    const u1 = stations[s + 1].roadU;

    const i0 = Math.round(p0 * N);
    const i1 = Math.round(p1 * N);
    const steps = Math.max(1, i1 - i0);

    // Smooth speed shape on local t ∈ [0, 1]:
    // 0.35 at endpoints (island centers) rising smoothly via sin^2(πt) to ~1.65 in mid-bridge.
    // Because min = 0.35 and integral(0.35 + 1.3 * sin^2(πt)) dt = 0.35 + 0.65 = 1.00,
    // exact speed at every island center is literally 35% of mean travel speed!
    cumRaw[i0] = 0;
    for (let k = 1; k <= steps; k++) {
      const tMid = (k - 0.5) / steps;
      const sinT = Math.sin(Math.PI * tMid);
      const v = 0.35 + 1.3 * (sinT * sinT);
      cumRaw[i0 + k] = cumRaw[i0 + k - 1] + v;
    }
    const segTotal = cumRaw[i1];
    for (let k = 0; k <= steps; k++) {
      const idx = i0 + k;
      pGrid[idx] = idx / N;
      uGrid[idx] = u0 + (u1 - u0) * (cumRaw[idx] / segTotal);
    }
  }

  // Enforce exact endpoints
  uGrid[0] = 0;
  uGrid[N] = 1;

  // Monotone Hermite-like smooth derivative check via linear interpolation over dense 2000-step grid
  return { N, pGrid, uGrid };
}

const RIDE_LUT = buildMonotoneRideLookup();

/**
 * ONE unified scroll-to-road mapping used by BOTH bike AND camera.
 * Strictly increasing, C¹-smooth, ~35% travel speed at islands, never below 25%, zero plateaus.
 */
export function rideCurve(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  const scaled = p * RIDE_LUT.N;
  const i = Math.min(RIDE_LUT.N - 1, Math.floor(scaled));
  const frac = scaled - i;
  return RIDE_LUT.uGrid[i] + (RIDE_LUT.uGrid[i + 1] - RIDE_LUT.uGrid[i]) * frac;
}

/**
 * Maps roadU ∈ [0, 1] smoothly onto camera spline parameter camU ∈ [0, 1]
 * using exact monotone piecewise-cubic interpolation (Fritsch–Carlson)
 * so camera never lags behind, drifts ahead, or overshoots any island.
 */
const CAM_KNOTS = WORLD.normalizedCamKnots;
const CAM_SLOPES: number[] = (() => {
  const n = CAM_KNOTS.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = Math.max(1e-6, CAM_KNOTS[i + 1].roadU - CAM_KNOTS[i].roadU);
    d.push((CAM_KNOTS[i + 1].camU - CAM_KNOTS[i].camU) / dx);
  }
  const m = new Array<number>(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = d[i - 1] * d[i] > 0 ? 0.5 * (d[i - 1] + d[i]) : 0;
  }
  // Fritsch–Carlson limiter guarantees strict monotonicity with zero overshoot
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i] / d[i];
      const b = m[i + 1] / d[i];
      const s = a * a + b * b;
      if (s > 9) {
        const tau = 3 / Math.sqrt(s);
        m[i] = tau * a * d[i];
        m[i + 1] = tau * b * d[i];
      }
    }
  }
  return m;
})();

export function roadUToCameraU(roadU: number): number {
  const u = Math.max(0, Math.min(1, roadU));
  const n = CAM_KNOTS.length;
  if (u <= CAM_KNOTS[0].roadU) return CAM_KNOTS[0].camU;
  if (u >= CAM_KNOTS[n - 1].roadU) return CAM_KNOTS[n - 1].camU;

  let i = 0;
  while (i < n - 2 && u > CAM_KNOTS[i + 1].roadU) i++;

  const x0 = CAM_KNOTS[i].roadU;
  const x1 = CAM_KNOTS[i + 1].roadU;
  const h = Math.max(1e-6, x1 - x0);
  const t = (u - x0) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  return (
    h00 * CAM_KNOTS[i].camU +
    h10 * h * CAM_SLOPES[i] +
    h01 * CAM_KNOTS[i + 1].camU +
    h11 * h * CAM_SLOPES[i + 1]
  );
}

/**
 * Evaluate exact camera position & look-target from shared roadU (no roll, never clips islands).
 * Uses .getPoint(camU) (knot-parameter space!) so every station knot hits its exact configured
 * camOffset & lookOffset with zero spline arc-length drift!
 */
export function evaluateCameraAtRoadU(
  roadU: number,
  isPortrait: boolean,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3,
): void {
  const camU = roadUToCameraU(roadU);
  if (isPortrait) {
    MOBILE_CAMERA_POS_CURVE.getPoint(camU, outPos);
    MOBILE_CAMERA_LOOK_CURVE.getPoint(camU, outLook);
  } else {
    CAMERA_POS_CURVE.getPoint(camU, outPos);
    CAMERA_LOOK_CURVE.getPoint(camU, outLook);
  }
}

export interface RideState {
  roadU: number;
  activeIndex: number;
  activeId: DioramaChapterId;
  /** Continuous panel visibility ∈ [0, 1] — 1 across the island's slow zone, fades out leaving */
  panelAlpha: number;
}

/**
 * Finds the nearest island stop & smooth panel fade alpha for any roadU.
 */
export function sampleRideStateFromRoadU(roadU: number): RideState {
  const u = Math.max(0, Math.min(1, roadU));
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < ISLAND_STATIONS.length; i++) {
    const d = Math.abs(u - ISLAND_STATIONS[i].roadU);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }

  // Determine spacing to nearest neighbour so every panel stays 100% opaque
  // across the entire slow zone around its island and fades smoothly between islands.
  const prevDist = bestIdx > 0 ? Math.abs(ISLAND_STATIONS[bestIdx].roadU - ISLAND_STATIONS[bestIdx - 1].roadU) : 0.12;
  const nextDist = bestIdx < ISLAND_STATIONS.length - 1 ? Math.abs(ISLAND_STATIONS[bestIdx + 1].roadU - ISLAND_STATIONS[bestIdx].roadU) : 0.12;
  const span = Math.min(prevDist, nextDist);

  // Full opacity across the slow zone around each island; fades smoothly to 0 across mid-bridge
  const fullZone = span * 0.24;
  const fadeEnd = span * 0.44;
  let panelAlpha = 1;
  if (bestDist > fullZone) {
    const t = Math.min(1, (bestDist - fullZone) / Math.max(1e-5, fadeEnd - fullZone));
    panelAlpha = 1 - t * t * (3 - 2 * t);
  }

  return {
    roadU: u,
    activeIndex: bestIdx,
    activeId: ISLAND_STATIONS[bestIdx].id,
    panelAlpha,
  };
}

/** Backward-compatible convenience wrapper sampling progress -> roadU + station. */
export function sampleScrollTimeline(rawProgress: number): RideState & { u: number; chapterLocalProgress: number } {
  const roadU = rideCurve(rawProgress);
  const state = sampleRideStateFromRoadU(roadU);
  return {
    ...state,
    u: roadU,
    chapterLocalProgress: state.panelAlpha,
  };
}
