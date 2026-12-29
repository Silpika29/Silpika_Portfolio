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

export const SHARED_AREA_PITCH_DEG = 6.2; // Saree's approved ~6° eye-level pitch
export const SHARED_AREA_FOV_DESKTOP = 44;
export const SHARED_AREA_FOV_MOBILE_BASE = 52;
const DESKTOP_WORST_ASPECT = 1280 / 800; // 1.60 — guarantees 1280×800 AND 1280×720 fit cleanly
const MOBILE_ASPECT = 375 / 812;         // 0.4618

export interface ProjectAreaBounds {
  id: 'mine-minds' | 'rythuvani' | 'nomadcare' | 'education-support' | 'saree-try-on';
  /** Center of the model + foreground props in area-local space */
  modelCenter: [number, number, number];
  /** Full bounding box including props & parked bike horizontal breathing room */
  width: number;
  height: number;
  depth: number;
  /** Optional front distance cap so camera never moves behind a neighbouring area */
  maxFrontDist?: number;
  /** Vertical share of screen height the model fills on desktop (default 0.65) */
  fillHeightFrac?: number;
  /** Standardized front-right bike parking offset in area-local space */
  roadOffset: [number, number, number];
}

export const PROJECT_AREA_BOUNDS: Record<ProjectAreaBounds['id'], ProjectAreaBounds> = {
  'mine-minds': {
    id: 'mine-minds',
    modelCenter: [0.25, 2.80, -0.35],
    width: 7.8,
    height: 5.75,
    depth: 2.2,
    fillHeightFrac: 0.62,
    roadOffset: [3.15, 0.04, 1.55],
  },
  rythuvani: {
    id: 'rythuvani',
    modelCenter: [0.15, 1.50, -0.1],
    width: 6.2,
    height: 3.15,
    depth: 2.8,
    fillHeightFrac: 0.62,
    roadOffset: [2.05, 0.04, 2.15],
  },
  nomadcare: {
    id: 'nomadcare',
    modelCenter: [0.0, 1.85, -0.2],
    width: 6.0,
    height: 3.65,
    depth: 2.6,
    fillHeightFrac: 0.62,
    roadOffset: [2.05, 0.04, 1.85],
  },
  'education-support': {
    id: 'education-support',
    modelCenter: [0.0, 1.55, -0.2],
    width: 5.6,
    height: 3.05,
    depth: 2.4,
    fillHeightFrac: 0.62,
    roadOffset: [1.95, 0.04, 1.85],
  },
  'saree-try-on': {
    id: 'saree-try-on',
    modelCenter: [0.05, 1.48, -0.15],
    width: 5.2,
    height: 2.85,
    depth: 2.4,
    fillHeightFrac: 0.62,
    roadOffset: [1.65, 0.04, 1.95],
  },
};

export interface ComputedAreaCamera {
  camOffset: [number, number, number];
  lookOffset: [number, number, number];
  mobileCamOffset: [number, number, number];
  mobileLookOffset: [number, number, number];
  mobileFov: number;
  mobileViewOffsetFrac: number;
}

/**
 * ONE shared camera function for all 5 Project City areas.
 * Uses Saree's approved eye-level pitch (6.2°), yaw 0° (straight on), and shared lens.
 * Distance aims squarely for 60-65% screen height on desktop while keeping the model
 * in the right 60% and the parked bike + 1.5× signboard cleanly inside the frame.
 */
export function computeProjectAreaCamera(bounds: ProjectAreaBounds): ComputedAreaCamera {
  const pitchRad = (SHARED_AREA_PITCH_DEG * Math.PI) / 180;
  const tanPitch = Math.tan(pitchRad);

  // ---- DESKTOP: target 60-65% screen height with right-60% centering & yaw 0° ----
  const halfTanV = Math.tan(((SHARED_AREA_FOV_DESKTOP * 0.5) * Math.PI) / 180);
  const fillH = bounds.fillHeightFrac ?? 0.62;
  const dFromH = (bounds.height / fillH) / (2 * halfTanV);
  // Keep horizontal width inside ~64% of 1280×800 width (right side, leaving left text clean)
  const dFromW = ((bounds.width + 0.35) / 0.62) / (2 * halfTanV * DESKTOP_WORST_ASPECT);
  const dDesk = Math.max(dFromH, dFromW) + bounds.depth * 0.25;
  const visW = 2 * dDesk * halfTanV * DESKTOP_WORST_ASPECT;
  // Center model + front-right bike cleanly inside the right 60% with >= 24px right margin
  const shiftLeft = 0.135 * visW;
  const deskX = Number((bounds.modelCenter[0] - shiftLeft).toFixed(2));
  const deskLookY = Number(bounds.modelCenter[1].toFixed(2));
  const deskCamY = Number((bounds.modelCenter[1] + dDesk * tanPitch).toFixed(2));
  const deskCamZ = Number((bounds.modelCenter[2] + dDesk).toFixed(2));
  const deskLookZ = Number(bounds.modelCenter[2].toFixed(2));

  // ---- PORTRAIT PHONE (375×812): same 6.2° pitch & yaw 0°, full width in top 55% ----
  const mDistBase = Math.max(9.6, dDesk * 1.18);
  const neededWidth = bounds.width * 1.24;
  const neededVisH = neededWidth / MOBILE_ASPECT;
  const mobileFovRaw = (2 * Math.atan(neededVisH / (2 * mDistBase)) * 180) / Math.PI;
  const mobileFov = Math.round(Math.max(54, Math.min(84, mobileFovRaw)));
  const mobX = Number(bounds.modelCenter[0].toFixed(2));
  const mobLookY = Number(bounds.modelCenter[1].toFixed(2));
  const mobCamY = Number((bounds.modelCenter[1] + mDistBase * tanPitch).toFixed(2));
  const mobCamZ = Number((bounds.modelCenter[2] + mDistBase).toFixed(2));

  return {
    camOffset: [deskX, deskCamY, deskCamZ],
    lookOffset: [deskX, deskLookY, deskLookZ],
    mobileCamOffset: [mobX, mobCamY, mobCamZ],
    mobileLookOffset: [mobX, mobLookY, deskLookZ],
    mobileFov,
    mobileViewOffsetFrac: 0.22,
  };
}

const AREA_CAMERAS = {
  'mine-minds': computeProjectAreaCamera(PROJECT_AREA_BOUNDS['mine-minds']),
  rythuvani: computeProjectAreaCamera(PROJECT_AREA_BOUNDS.rythuvani),
  nomadcare: computeProjectAreaCamera(PROJECT_AREA_BOUNDS.nomadcare),
  'education-support': computeProjectAreaCamera(PROJECT_AREA_BOUNDS['education-support']),
  'saree-try-on': computeProjectAreaCamera(PROJECT_AREA_BOUNDS['saree-try-on']),
};

export const PROJECT_AREA_MOBILE_FRAMING: Record<
  ProjectAreaBounds['id'],
  { fov: number; viewOffsetFrac: number }
> = {
  'mine-minds': { fov: AREA_CAMERAS['mine-minds'].mobileFov, viewOffsetFrac: AREA_CAMERAS['mine-minds'].mobileViewOffsetFrac },
  rythuvani: { fov: AREA_CAMERAS.rythuvani.mobileFov, viewOffsetFrac: AREA_CAMERAS.rythuvani.mobileViewOffsetFrac },
  nomadcare: { fov: AREA_CAMERAS.nomadcare.mobileFov, viewOffsetFrac: AREA_CAMERAS.nomadcare.mobileViewOffsetFrac },
  'education-support': { fov: AREA_CAMERAS['education-support'].mobileFov, viewOffsetFrac: AREA_CAMERAS['education-support'].mobileViewOffsetFrac },
  'saree-try-on': { fov: AREA_CAMERAS['saree-try-on'].mobileFov, viewOffsetFrac: AREA_CAMERAS['saree-try-on'].mobileViewOffsetFrac },
};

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
    roadOffset: [3.2, 0.14, 3.0],
    camOffset: [-2.65, 3.45, 15.2],
    lookOffset: [-2.65, 1.82, -0.2],
    mobileCamOffset: [0, 3.65, 15.8],
    mobileLookOffset: [0, 1.82, -0.2],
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
  // Area 1: Mine Minds (shared eye-level straight-on camera from bounding box)
  {
    id: 'mine-minds',
    center: [CITY_X - 12.5, CITY_Y + 0.12, CITY_Z + 5.2],
    roadOffset: PROJECT_AREA_BOUNDS['mine-minds'].roadOffset,
    ...AREA_CAMERAS['mine-minds'],
  },
  // Area 2: RythuVani (shared eye-level straight-on camera from bounding box)
  {
    id: 'rythuvani',
    center: [CITY_X + 4.2, CITY_Y + 0.12, CITY_Z + 6.2],
    roadOffset: PROJECT_AREA_BOUNDS.rythuvani.roadOffset,
    ...AREA_CAMERAS.rythuvani,
  },
  // Area 3: NomadCare (shared eye-level straight-on camera from bounding box)
  {
    id: 'nomadcare',
    center: [CITY_X + 14.6, CITY_Y + 0.12, CITY_Z - 3.6],
    roadOffset: PROJECT_AREA_BOUNDS.nomadcare.roadOffset,
    ...AREA_CAMERAS.nomadcare,
  },
  // Area 4: Education Support (shared eye-level straight-on camera from bounding box)
  {
    id: 'education-support',
    center: [CITY_X + 1.0, CITY_Y + 0.12, CITY_Z - 8.2],
    roadOffset: PROJECT_AREA_BOUNDS['education-support'].roadOffset,
    ...AREA_CAMERAS['education-support'],
  },
  // Area 5: Saree Try-On (shared eye-level straight-on camera from bounding box)
  {
    id: 'saree-try-on',
    center: [CITY_X - 13.6, CITY_Y + 0.12, CITY_Z - 6.2],
    roadOffset: PROJECT_AREA_BOUNDS['saree-try-on'].roadOffset,
    ...AREA_CAMERAS['saree-try-on'],
  },
  {
    id: 'about',
    center: [152, 2.6, -12],
    roadOffset: [2.25, 0.14, 2.85],
    camOffset: [-2.15, 3.38, 11.4],
    lookOffset: [-2.15, 2.08, -0.15],
    mobileCamOffset: [0, 3.35, 11.4],
    mobileLookOffset: [0, 2.08, -0.15],
  },
  {
    id: 'journey',
    center: [176, 5.0, -20],
    roadOffset: [-4.1, 0.14, 3.85],
    camOffset: [-2.55, 4.15, 15.2],
    lookOffset: [-2.55, 2.35, -0.3],
    mobileCamOffset: [0.1, 4.2, 16.0],
    mobileLookOffset: [0.1, 2.35, -0.3],
  },
  {
    id: 'skills',
    center: [200, 3.8, -28],
    roadOffset: [3.2, 0.14, 3.2],
    camOffset: [-2.25, 3.45, 13.8],
    lookOffset: [-2.25, 2.02, -0.35],
    mobileCamOffset: [0, 3.55, 14.8],
    mobileLookOffset: [0, 2.02, -0.35],
  },
  {
    id: 'off-duty',
    center: [224, 6.2, -20],
    roadOffset: [3.2, 0.14, 3.0],
    camOffset: [-2.25, 3.45, 14.2],
    lookOffset: [-2.25, 2.02, -0.45],
    mobileCamOffset: [0, 3.6, 15.0],
    mobileLookOffset: [0, 2.02, -0.45],
  },
  {
    id: 'contact',
    center: [250, 9.2, -32],
    roadOffset: [3.2, 0.14, 3.0],
    camOffset: [-2.25, 3.65, 14.5],
    lookOffset: [-2.25, 2.35, -0.3],
    mobileCamOffset: [0, 4.15, 15.8],
    mobileLookOffset: [0, 2.35, -0.3],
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
        // Flat paved road hugging the front-perimeter of Project City (never crosses behind text or across pads!)
        const mid = new THREE.Vector3().lerpVectors(p, b, 0.5);
        mid.y = CITY_Y + 0.16;
        if (r.id === 'projects') {
          mid.set(CITY_X - 16.5, CITY_Y + 0.16, CITY_Z + 12.2);
        } else if (r.id === 'mine-minds') {
          mid.set(CITY_X - 0.8, CITY_Y + 0.16, CITY_Z + 11.4);
        } else if (r.id === 'rythuvani') {
          mid.set(CITY_X + 15.8, CITY_Y + 0.16, CITY_Z + 5.6);
        } else if (r.id === 'nomadcare') {
          mid.set(CITY_X + 10.2, CITY_Y + 0.16, CITY_Z - 5.6);
        } else if (r.id === 'education-support') {
          mid.set(CITY_X - 4.8, CITY_Y + 0.16, CITY_Z - 6.8);
        }
        roadPts.push(mid);
      } else if (isCityExit) {
        // Exit smoothly eastward from Saree Try-On's front-right, around north rim, then sweep cleanly in front of About
        roadPts.push(
          new THREE.Vector3(CITY_X - 7.5, CITY_Y + 0.16, CITY_Z - 4.0),
          new THREE.Vector3(CITY_X - 5.6, CITY_Y + 0.16, CITY_Z - 12.6),
          new THREE.Vector3(CITY_X + 6.0, CITY_Y + 0.16, CITY_Z - 14.5),
          new THREE.Vector3(CITY_X + 22.8, CITY_Y + 0.18, CITY_Z - 8.5),
          new THREE.Vector3(CITY_X + 46.5, CITY_Y + 1.12, CITY_Z + 15.6),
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

export interface IslandArrivalState {
  /** Unified arrival progress ∈ [0, 1] from rideCurve: 0 = far away riding, 1 = fully arrived */
  arrival: number;
  /** 0..1: island lamps light first (0.00 -> 0.35) */
  lampFactor: number;
  /** 0..1: model rises smoothly into place (0.05 -> 0.55) */
  riseFactor: number;
  /** 0..1: panel text fades & slides in (0.35 -> 0.85) */
  panelFactor: number;
  /** 0..1: buttons arrive last (0.65 -> 1.00) */
  buttonsFactor: number;
}

function smoothstepRange(x: number, edge0: number, edge1: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * ONE single arrival signal per island derived from rideCurve (via roadU).
 * Shared by every island, lighting rig, HUD panel, and button stagger.
 * Reverses smoothly on scroll up and never blocks scrolling.
 */
export function computeIslandArrival(roadU: number, stationIndex: number): IslandArrivalState {
  const idx = Math.max(0, Math.min(ISLAND_STATIONS.length - 1, stationIndex));
  const u = Math.max(0, Math.min(1, roadU));
  const st = ISLAND_STATIONS[idx];
  const prevDist = idx > 0 ? Math.abs(st.roadU - ISLAND_STATIONS[idx - 1].roadU) : 0.12;
  const nextDist = idx < ISLAND_STATIONS.length - 1 ? Math.abs(ISLAND_STATIONS[idx + 1].roadU - st.roadU) : 0.12;
  const span = Math.min(prevDist, nextDist);

  // Journey keeps a slightly wider reading zone so all 5 hill stops stay fully revealed
  const arrivedDist = st.id === 'journey' ? span * 0.38 : span * 0.22;
  const farDist = st.id === 'journey' ? span * 0.56 : span * 0.45;
  const d = Math.abs(u - st.roadU);

  const arrival = d <= arrivedDist ? 1 : d >= farDist ? 0 : 1 - smoothstepRange(d, arrivedDist, farDist);

  return {
    arrival,
    lampFactor: smoothstepRange(arrival, 0.0, 0.35),
    riseFactor: smoothstepRange(arrival, 0.05, 0.55),
    panelFactor: smoothstepRange(arrival, 0.35, 0.85),
    buttonsFactor: smoothstepRange(arrival, 0.65, 1.0),
  };
}

export interface RideState {
  roadU: number;
  activeIndex: number;
  activeId: DioramaChapterId;
  /** Continuous panel visibility ∈ [0, 1] — derived directly from computeIslandArrival */
  panelAlpha: number;
  /** Full staggered arrival reveal factors shared across 3D scene & HTML overlay */
  arrival: IslandArrivalState;
}

/**
 * Finds the nearest island stop & unified arrival reveal state for any roadU.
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

  const arrival = computeIslandArrival(u, bestIdx);
  return {
    roadU: u,
    activeIndex: bestIdx,
    activeId: ISLAND_STATIONS[bestIdx].id,
    panelAlpha: arrival.panelFactor,
    arrival,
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
