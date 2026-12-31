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
  /** Start of stationary PARK window ∈ [0, 1] */
  parkStart: number;
  /** End of stationary PARK window ∈ [0, 1] */
  parkEnd: number;
  /** Front-edge road arc-length parameter at parkStart */
  parkRoadUStart: number;
  /** Front-edge road arc-length parameter at parkEnd */
  parkRoadUEnd: number;
  /** Scroll progress center of this stop's PARK window */
  bestProgress: number;
  /** Half-width of the PARK window around bestProgress (normalized 0..1) */
  slowRadius: number;
  /** Exact normalized arc-length parameter (0..1) of this island along ROAD_CURVE */
  roadU: number;
  /** Alias used by nav jumps — lands dead center inside PARK */
  jumpProgress: number;
}

import { EXPERIENCE_CITY_CENTER } from './islands/ExperienceIsland';
import { PROJECT_CITY_CENTER } from './islands/ProjectCityIsland';

const EXP_X = EXPERIENCE_CITY_CENTER[0]; // 44
const EXP_Y = EXPERIENCE_CITY_CENTER[1]; // 1.2
const EXP_Z = EXPERIENCE_CITY_CENTER[2]; // -12

const CITY_X = PROJECT_CITY_CENTER[0]; // 98
const CITY_Y = PROJECT_CITY_CENTER[1]; // 1.6
const CITY_Z = PROJECT_CITY_CENTER[2]; // -24

export const GATE_SCALE = 1.05;
export const EXPERIENCE_GATE_LOCAL: [number, number, number] = [-19.2, 0.05, 13.0];
export const PROJECTS_GATE_LOCAL: [number, number, number] = [-23.8, 0.05, 14.5];
export const EXPERIENCE_GATE_WORLD: [number, number, number] = [
  EXP_X + EXPERIENCE_GATE_LOCAL[0],
  EXP_Y + EXPERIENCE_GATE_LOCAL[1],
  EXP_Z + EXPERIENCE_GATE_LOCAL[2],
];
export const PROJECTS_GATE_WORLD: [number, number, number] = [
  CITY_X + PROJECTS_GATE_LOCAL[0],
  CITY_Y + PROJECTS_GATE_LOCAL[1],
  CITY_Z + PROJECTS_GATE_LOCAL[2],
];

export const SHARED_AREA_PITCH_DEG = 6.2; // Saree's approved ~6° eye-level pitch
export const SHARED_AREA_FOV_DESKTOP = 44;
export const SHARED_AREA_FOV_MOBILE_BASE = 52;
const DESKTOP_WORST_ASPECT = 1280 / 800; // 1.60 — guarantees 1280×800 AND 1280×720 fit cleanly
const MOBILE_ASPECT = 375 / 812;         // 0.4618

export interface ProjectAreaBounds {
  id: 'narl' | 'ba' | 'mine-minds' | 'rythuvani' | 'nomadcare' | 'education-support' | 'saree-try-on';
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

export const EXPERIENCE_AREA_BOUNDS: Record<'narl' | 'ba', ProjectAreaBounds> = {
  narl: {
    id: 'narl',
    modelCenter: [0.05, 2.38, -0.35],
    width: 7.4,
    height: 4.95,
    depth: 3.1,
    fillHeightFrac: 0.62,
    roadOffset: [2.85, 0.06, 2.15],
  },
  ba: {
    id: 'ba',
    modelCenter: [0.05, 1.85, -0.25],
    width: 7.4,
    height: 3.85,
    depth: 2.9,
    fillHeightFrac: 0.62,
    roadOffset: [2.85, 0.06, 2.15],
  },
};

export const PROJECT_AREA_BOUNDS: Record<'mine-minds' | 'rythuvani' | 'nomadcare' | 'education-support' | 'saree-try-on', ProjectAreaBounds> = {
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
  narl: computeProjectAreaCamera(EXPERIENCE_AREA_BOUNDS.narl),
  ba: computeProjectAreaCamera(EXPERIENCE_AREA_BOUNDS.ba),
  'mine-minds': computeProjectAreaCamera(PROJECT_AREA_BOUNDS['mine-minds']),
  rythuvani: computeProjectAreaCamera(PROJECT_AREA_BOUNDS.rythuvani),
  nomadcare: computeProjectAreaCamera(PROJECT_AREA_BOUNDS.nomadcare),
  'education-support': computeProjectAreaCamera(PROJECT_AREA_BOUNDS['education-support']),
  'saree-try-on': computeProjectAreaCamera(PROJECT_AREA_BOUNDS['saree-try-on']),
};

export const EXPERIENCE_AREA_MOBILE_FRAMING: Record<
  'narl' | 'ba',
  { fov: number; viewOffsetFrac: number }
> = {
  narl: { fov: AREA_CAMERAS.narl.mobileFov, viewOffsetFrac: 0.25 },
  ba: { fov: AREA_CAMERAS.ba.mobileFov, viewOffsetFrac: 0.24 },
};

export const PROJECT_AREA_MOBILE_FRAMING: Record<
  'mine-minds' | 'rythuvani' | 'nomadcare' | 'education-support' | 'saree-try-on',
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
  // ==== EXPERIENCE ENTRANCE GATE STOP: straight front, eye level, arch centred at 70% screen height ====
  {
    id: 'experience-gate',
    center: EXPERIENCE_GATE_WORLD,
    roadOffset: [-6.6, 0.08, 2.2],
    camOffset: [0, 3.6, 13.25],
    lookOffset: [0, 3.6, 0],
    mobileCamOffset: [0, 3.6, 20.6],
    mobileLookOffset: [0, 3.6, 0],
  },
  // ==== EXPERIENCE HUB OVERVIEW: camera is INSIDE past the gate showing both pads cleanly ====
  {
    id: 'experience',
    center: [EXP_X, EXP_Y, EXP_Z],
    roadOffset: [-15.2, 0.14, 7.6],
    camOffset: [-9.2, 12.2, 24.5],
    lookOffset: [-7.5, 0.6, -1.2],
    mobileCamOffset: [-2.0, 21.5, 58.0],
    mobileLookOffset: [-2.0, -7.2, 0.0],
  },
  // Experience Area 1: NARL, ISRO (shared eye-level straight-on camera from bounding box)
  {
    id: 'narl',
    center: [EXP_X - 7.6, EXP_Y + 0.12, EXP_Z + 1.6],
    roadOffset: EXPERIENCE_AREA_BOUNDS.narl.roadOffset,
    ...AREA_CAMERAS.narl,
  },
  // Experience Area 2: British Airways (Forage) (shared eye-level straight-on camera from bounding box)
  {
    id: 'ba',
    center: [EXP_X + 7.6, EXP_Y + 0.12, EXP_Z - 1.6],
    roadOffset: EXPERIENCE_AREA_BOUNDS.ba.roadOffset,
    ...AREA_CAMERAS.ba,
  },
  // ==== PROJECT CITY ENTRANCE GATE STOP: straight front, eye level, arch centred at 70% screen height ====
  {
    id: 'projects-gate',
    center: PROJECTS_GATE_WORLD,
    roadOffset: [-6.6, 0.08, 2.2],
    camOffset: [0, 3.6, 13.25],
    lookOffset: [0, 3.6, 0],
    mobileCamOffset: [0, 3.6, 20.6],
    mobileLookOffset: [0, 3.6, 0],
  },
  // ==== PROJECT CITY OVERVIEW: camera is INSIDE past the gate showing all 5 areas cleanly ====
  {
    id: 'projects',
    center: [CITY_X, CITY_Y, CITY_Z],
    roadOffset: [-18.5, 0.14, 11.2],
    camOffset: [-11.5, 16.2, 29.5],
    lookOffset: [-9.0, 0.6, -2.5],
    mobileCamOffset: [-2.5, 26.5, 58.0],
    mobileLookOffset: [-2.5, -7.2, -0.5],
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
    roadOffset: [2.2, 0.14, 4.15],
    camOffset: [-2.55, 4.15, 15.2],
    lookOffset: [-2.55, 2.35, -0.3],
    mobileCamOffset: [0.1, 4.2, 16.0],
    mobileLookOffset: [0.1, 2.35, -0.3],
  },
  {
    id: 'skills',
    center: [200, 3.8, -28],
    roadOffset: [3.2, 0.14, 3.2],
    camOffset: [-3.4, 3.9, 15.2],
    lookOffset: [-3.4, 2.75, -0.45],
    mobileCamOffset: [0, 4.1, 16.4],
    mobileLookOffset: [0, 2.85, -0.45],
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

export const EXPERIENCE_CITY_START_IDX = RAW_LAYOUT.findIndex((r) => r.id === 'experience');
export const EXPERIENCE_CITY_END_IDX = RAW_LAYOUT.findIndex((r) => r.id === 'ba');
export const PROJECT_CITY_START_IDX = RAW_LAYOUT.findIndex((r) => r.id === 'projects');
export const PROJECT_CITY_END_IDX = RAW_LAYOUT.findIndex((r) => r.id === 'saree-try-on');

/**
 * Single continuous winding road connecting all islands along their front-apron edges.
 * Inside Experience Hub & Project City, the road stays flush on the island ground (zero bridge arches)
 * and exits cleanly around the perimeter before bridging east.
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
      const insideExpCity = i >= EXPERIENCE_CITY_START_IDX && i < EXPERIENCE_CITY_END_IDX;
      const insideCity = i >= PROJECT_CITY_START_IDX && i < PROJECT_CITY_END_IDX;
      const isCityExit = i === PROJECT_CITY_END_IDX;

      if (r.id === 'experience-gate' && n.id === 'experience') {
        // Curve cleanly from left waiting spot, straight through the center of the EXPERIENCE arch opening
        roadPts.push(
          new THREE.Vector3(EXPERIENCE_GATE_WORLD[0], EXPERIENCE_GATE_WORLD[1] + 0.08, EXPERIENCE_GATE_WORLD[2] + 3.2),
          new THREE.Vector3(EXPERIENCE_GATE_WORLD[0], EXPERIENCE_GATE_WORLD[1] + 0.08, EXPERIENCE_GATE_WORLD[2] - 2.4),
        );
      } else if (r.id === 'projects-gate' && n.id === 'projects') {
        // Curve cleanly from left waiting spot, straight through the center of the PROJECTS arch opening
        roadPts.push(
          new THREE.Vector3(PROJECTS_GATE_WORLD[0], PROJECTS_GATE_WORLD[1] + 0.08, PROJECTS_GATE_WORLD[2] + 3.2),
          new THREE.Vector3(PROJECTS_GATE_WORLD[0], PROJECTS_GATE_WORLD[1] + 0.08, PROJECTS_GATE_WORLD[2] - 2.4),
        );
      } else if (insideExpCity) {
        // Flat paved road hugging the front edge of Experience Hub pads (zero bridge arches)
        const mid = new THREE.Vector3().lerpVectors(p, b, 0.5);
        mid.y = EXP_Y + 0.16;
        if (r.id === 'experience') {
          mid.set(EXP_X - 11.4, EXP_Y + 0.16, EXP_Z + 7.2);
        } else if (r.id === 'narl') {
          mid.set(EXP_X + 1.8, EXP_Y + 0.16, EXP_Z + 4.4);
        }
        roadPts.push(mid);
      } else if (insideCity) {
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
 * ONE unified timeline table (Phase 2 & 3):
 *   - PARK (~57% of each stop): camera pos & look target IDENTICAL every frame (0px drift, zero parallax);
 *     bike still glides strictly forward along the island's front-edge road segment on every wheel notch.
 *   - TRAVEL (~43% between stops): single easeInOutCubic transition with gentle upward lift arc,
 *     no roll, no passing through models; bike crosses the connecting road smoothly.
 *   - Pure function of scroll progress p ∈ [0, 1]: same progress, same view, up or down.
 */
export const ISLAND_STATIONS: IslandStation[] = (() => {
  const N = DIORAMA_CHAPTERS.length; // 17 stops (including 2 entrance gate stops)
  const parkWidth = 0.039; // 17 * 0.039 = 0.663 (~66.3% PARK, ~33.7% TRAVEL)
  const travelWidth = (1 - N * parkWidth) / Math.max(1, N - 1); // ~0.0211

  return DIORAMA_CHAPTERS.map((ch, idx) => {
    const raw = RAW_LAYOUT[idx];
    const parkStart = idx === 0 ? 0 : idx * (parkWidth + travelWidth);
    const parkEnd = idx === N - 1 ? 1 : parkStart + parkWidth;
    const bestProgress = (parkStart + parkEnd) * 0.5;
    const roadU = STATION_ROAD_U[idx];
    const prevGap = idx > 0 ? Math.abs(roadU - STATION_ROAD_U[idx - 1]) : 0.04;
    const nextGap = idx < N - 1 ? Math.abs(STATION_ROAD_U[idx + 1] - roadU) : 0.04;
    const maxHalf = Math.min(prevGap, nextGap) * 0.18;
    const halfSpan = Math.min(0.0022, maxHalf);
    const parkRoadUStart = idx === 0 ? 0 : Math.max(0, roadU - halfSpan);
    const parkRoadUEnd = idx === N - 1 ? 1 : Math.min(1, roadU + halfSpan);

    return {
      id: ch.id,
      index: idx,
      center: raw.center,
      camPos: addV(raw.center, raw.camOffset),
      lookAt: addV(raw.center, raw.lookOffset),
      mobileCamPos: addV(raw.center, raw.mobileCamOffset),
      mobileLookAt: addV(raw.center, raw.mobileLookOffset),
      parkStart,
      parkEnd,
      parkRoadUStart,
      parkRoadUEnd,
      bestProgress,
      slowRadius: parkWidth * 0.5,
      roadU,
      jumpProgress: bestProgress,
    };
  });
})();

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export interface TimelineSample {
  progress: number;
  phase: 'park' | 'travel';
  activeIndex: number;
  activeId: DioramaChapterId;
  parkStart: number;
  parkEnd: number;
  /** Strictly increasing bike road parameter ∈ [0, 1] — advances on EVERY wheel notch even while PARK! */
  roadU: number;
  /** 1 inside PARK, smoothly fades out in TRAVEL */
  panelAlpha: number;
  /** Travel factor 0 inside PARK, sin(π*t) arc peaking at mid-bridge */
  travelArc: number;
  arrival: IslandArrivalState;
}

/**
 * Pure function mapping scroll progress p ∈ [0, 1] to exact bike roadU, PARK/TRAVEL phase,
 * and camera state. Strictly increasing roadU everywhere (zero plateaus, zero jumps).
 */
export function evaluateTimelineAtProgress(
  rawProgress: number,
  isPortrait: boolean,
  outPos?: THREE.Vector3,
  outLook?: THREE.Vector3,
): TimelineSample {
  const p = Math.max(0, Math.min(1, rawProgress));
  const N = ISLAND_STATIONS.length;

  for (let i = 0; i < N; i++) {
    const st = ISLAND_STATIONS[i];
    // 1. Inside PARK window: IDENTICAL camera every frame, bike glides gently along front road
    if (p >= st.parkStart && p <= st.parkEnd) {
      const localT = (p - st.parkStart) / Math.max(1e-6, st.parkEnd - st.parkStart);
      const roadU = st.parkRoadUStart + (st.parkRoadUEnd - st.parkRoadUStart) * localT;
      if (outPos && outLook) {
        const cp = isPortrait ? st.mobileCamPos : st.camPos;
        const cl = isPortrait ? st.mobileLookAt : st.lookAt;
        outPos.set(cp[0], cp[1], cp[2]);
        outLook.set(cl[0], cl[1], cl[2]);
      }
      return {
        progress: p,
        phase: 'park',
        activeIndex: st.index,
        activeId: st.id,
        parkStart: st.parkStart,
        parkEnd: st.parkEnd,
        roadU,
        panelAlpha: 1,
        travelArc: 0,
        arrival: { arrival: 1, lampFactor: 1, riseFactor: 1, panelFactor: 1, buttonsFactor: 1 },
      };
    }

    // 2. Inside TRAVEL window between stop i and stop i+1
    if (i < N - 1) {
      const next = ISLAND_STATIONS[i + 1];
      if (p > st.parkEnd && p < next.parkStart) {
        const t = (p - st.parkEnd) / Math.max(1e-6, next.parkStart - st.parkEnd);
        const e = easeInOutCubic(t);
        const arc = Math.sin(Math.PI * t);
        const roadU = st.parkRoadUEnd + (next.parkRoadUStart - st.parkRoadUEnd) * t;
        const insideExpCity = i >= EXPERIENCE_CITY_START_IDX && i < EXPERIENCE_CITY_END_IDX;
        const insideCity = i >= PROJECT_CITY_START_IDX && i < PROJECT_CITY_END_IDX;
        const isGatePass =
          (st.id === 'experience-gate' && next.id === 'experience') ||
          (st.id === 'projects-gate' && next.id === 'projects');

        if (outPos && outLook) {
          const aPos = isPortrait ? st.mobileCamPos : st.camPos;
          const bPos = isPortrait ? next.mobileCamPos : next.camPos;
          const aLook = isPortrait ? st.mobileLookAt : st.lookAt;
          const bLook = isPortrait ? next.mobileLookAt : next.lookAt;

          if (isGatePass) {
            // Smooth fly-through straight through the center of the 4.5 × 3.5 arch opening,
            // then rise smoothly to the overview (reverses identically on scroll up!).
            const g = st.id === 'experience-gate' ? EXPERIENCE_GATE_WORLD : PROJECTS_GATE_WORLD;
            const midPos: [number, number, number] = [g[0], g[1] + 2.25, g[2] - 0.6];
            const midLook: [number, number, number] = [g[0] + 2.2, g[1] + 2.15, g[2] - 12.0];
            if (t < 0.5) {
              const k = easeInOutCubic(t / 0.5);
              outPos.set(
                aPos[0] + (midPos[0] - aPos[0]) * k,
                aPos[1] + (midPos[1] - aPos[1]) * k,
                aPos[2] + (midPos[2] - aPos[2]) * k,
              );
              outLook.set(
                aLook[0] + (midLook[0] - aLook[0]) * k,
                aLook[1] + (midLook[1] - aLook[1]) * k,
                aLook[2] + (midLook[2] - aLook[2]) * k,
              );
            } else {
              const k = easeInOutCubic((t - 0.5) / 0.5);
              outPos.set(
                midPos[0] + (bPos[0] - midPos[0]) * k,
                midPos[1] + (bPos[1] - midPos[1]) * k,
                midPos[2] + (bPos[2] - midPos[2]) * k,
              );
              outLook.set(
                midLook[0] + (bLook[0] - midLook[0]) * k,
                midLook[1] + (bLook[1] - midLook[1]) * k,
                midLook[2] + (bLook[2] - midLook[2]) * k,
              );
            }
          } else {
            const liftY = insideExpCity || insideCity ? 1.35 * arc : 3.2 * arc;
            outPos.set(
              aPos[0] + (bPos[0] - aPos[0]) * e,
              aPos[1] + (bPos[1] - aPos[1]) * e + liftY,
              aPos[2] + (bPos[2] - aPos[2]) * e + (insideExpCity || insideCity ? 0.9 * arc : 2.1 * arc),
            );
            outLook.set(
              aLook[0] + (bLook[0] - aLook[0]) * e,
              aLook[1] + (bLook[1] - aLook[1]) * e,
              aLook[2] + (bLook[2] - aLook[2]) * e,
            );
          }
        }

        const nearStop = t < 0.5 ? st : next;
        return {
          progress: p,
          phase: 'travel',
          activeIndex: next.index,
          activeId: next.id,
          parkStart: nearStop.parkStart,
          parkEnd: nearStop.parkEnd,
          roadU,
          panelAlpha: 0,
          travelArc: arc,
          arrival: { arrival: 0, lampFactor: 1, riseFactor: 1, panelFactor: 0, buttonsFactor: 0 },
        };
      }
    }
  }

  // Fallback clamp to final stop
  const last = ISLAND_STATIONS[N - 1];
  if (outPos && outLook) {
    const cp = isPortrait ? last.mobileCamPos : last.camPos;
    const cl = isPortrait ? last.mobileLookAt : last.lookAt;
    outPos.set(cp[0], cp[1], cp[2]);
    outLook.set(cl[0], cl[1], cl[2]);
  }
  return {
    progress: 1,
    phase: 'park',
    activeIndex: last.index,
    activeId: last.id,
    parkStart: last.parkStart,
    parkEnd: last.parkEnd,
    roadU: 1,
    panelAlpha: 1,
    travelArc: 0,
    arrival: { arrival: 1, lampFactor: 1, riseFactor: 1, panelFactor: 1, buttonsFactor: 1 },
  };
}

/** Strictly increasing scroll-to-road mapping derived directly from the single PARK/TRAVEL timeline table. */
export function rideCurve(progress: number): number {
  return evaluateTimelineAtProgress(progress, false).roadU;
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
