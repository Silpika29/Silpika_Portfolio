import * as THREE from 'three';
import { DIORAMA_CHAPTERS, type DioramaChapterId } from './chapters';

export interface IslandStation {
  id: DioramaChapterId;
  index: number;
  center: [number, number, number];
  /** Camera resting offset relative to island center on desktop */
  camPos: [number, number, number];
  lookAt: [number, number, number];
  /** Optional subtle end-of-rest look/cam drift (used for Projects pan & Contact orbit pullback) */
  restEndCamPos?: [number, number, number];
  restEndLookAt?: [number, number, number];
  /** Scroll progress range [start, end] within the diorama track (0..1) */
  scrollStart: number;
  scrollEnd: number;
  /** Center resting progress where nav jumps land */
  jumpProgress: number;
  /** Plateau range inside [scrollStart, scrollEnd] where camera holds gently */
  restStart: number;
  restEnd: number;
}

const RAW_LAYOUT: Array<{
  id: DioramaChapterId;
  center: [number, number, number];
  camOffset: [number, number, number];
  lookOffset: [number, number, number];
  restEndCamOffset?: [number, number, number];
  restEndLookOffset?: [number, number, number];
}> = [
  {
    id: 'home',
    center: [0, 0, 0],
    // Place diorama cleanly in the right 65% of the desktop screen; left 35% holds real HTML text
    camOffset: [-3.9, 5.1, 18.8],
    lookOffset: [-3.1, 2.0, -0.5],
  },
  {
    id: 'narl',
    center: [24, 1.8, -6],
    // Pull back slightly so the upward signal rings + orbiting satellite sit clearly in frame
    camOffset: [-3.8, 5.4, 18.2],
    lookOffset: [-3.0, 2.35, -0.2],
  },
  {
    id: 'ba',
    center: [48, 0.8, -14],
    camOffset: [0.6, 4.8, 15.0],
    lookOffset: [-0.6, 1.0, 0],
  },
  {
    id: 'projects',
    center: [78, 1.6, -22],
    // First stop right on Mine Minds (world x = 66) in right 65%
    camOffset: [-15.6, 4.4, 16.5],
    lookOffset: [-15.2, 2.35, 0],
  },
  {
    id: 'rythuvani',
    center: [80, 1.6, -22],
    // Second stop right on RythuVani (world x = 80) in right 65%
    camOffset: [-3.4, 4.9, 16.0],
    lookOffset: [-2.9, 1.35, 0],
  },
  {
    id: 'about',
    center: [120, 2.6, -12],
    camOffset: [-0.5, 4.2, 14.0],
    lookOffset: [-0.6, 1.1, 0],
  },
  {
    id: 'journey',
    center: [144, 5.0, -20],
    camOffset: [-1.0, 4.8, 16.5],
    lookOffset: [-0.6, 1.4, 0],
  },
  {
    id: 'skills',
    center: [168, 3.8, -28],
    camOffset: [0.4, 4.6, 15.5],
    lookOffset: [-0.6, 1.0, 0],
  },
  {
    id: 'off-duty',
    center: [192, 6.2, -20],
    camOffset: [-0.8, 4.5, 15.6],
    lookOffset: [-0.6, 1.2, 0],
  },
  {
    id: 'contact',
    center: [218, 9.2, -32],
    // Rests squarely on ground station, then smoothly pulls back toward orbit view
    camOffset: [0, 4.6, 16.0],
    lookOffset: [-0.4, 1.6, -0.8],
    restEndCamOffset: [-5.0, 14.5, 29.5],
    restEndLookOffset: [-3.0, 1.0, -1.0],
  },
];

export const ISLAND_STATIONS: IslandStation[] = (() => {
  const totalVh = DIORAMA_CHAPTERS.reduce((sum, ch) => sum + ch.scrollVh, 0);
  let cursor = 0;

  return DIORAMA_CHAPTERS.map((ch, idx) => {
    const raw = RAW_LAYOUT[idx];
    const span = ch.scrollVh / totalVh;
    const scrollStart = cursor;
    const scrollEnd = cursor + span;
    cursor = scrollEnd;

    // Give a generous resting plateau at the heart of each chapter
    const pad = idx === 0 ? 0.0 : span * 0.2;
    const restStart = scrollStart + pad;
    const restEnd = idx === DIORAMA_CHAPTERS.length - 1 ? scrollEnd : scrollEnd - span * 0.16;
    const jumpProgress =
      idx === 0
        ? 0.015
        : idx === DIORAMA_CHAPTERS.length - 1
          ? restStart + (restEnd - restStart) * 0.35
          : (restStart + restEnd) * 0.5;

    const add = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [
      a[0] + b[0],
      a[1] + b[1],
      a[2] + b[2],
    ];

    return {
      id: ch.id,
      index: idx,
      center: raw.center,
      camPos: add(raw.center, raw.camOffset),
      lookAt: add(raw.center, raw.lookOffset),
      restEndCamPos: raw.restEndCamOffset ? add(raw.center, raw.restEndCamOffset) : undefined,
      restEndLookAt: raw.restEndLookOffset ? add(raw.center, raw.restEndLookOffset) : undefined,
      scrollStart,
      scrollEnd,
      jumpProgress,
      restStart,
      restEnd,
    };
  });
})();

export const TOTAL_TRACK_VH = DIORAMA_CHAPTERS.reduce((sum, ch) => sum + ch.scrollVh, 0);

/**
 * Single continuous CatmullRom spline for camera position and look target.
 * Includes elevated transit control points midway between stations so the
 * camera always arcs cleanly over open air and never clips through any island.
 */
function buildSplineCurves() {
  const posPoints: THREE.Vector3[] = [];
  const lookPoints: THREE.Vector3[] = [];
  const stationU: Array<{ restStartU: number; restEndU: number }> = [];

  for (let i = 0; i < ISLAND_STATIONS.length; i++) {
    const s = ISLAND_STATIONS[i];
    const startIdx = posPoints.length;
    posPoints.push(new THREE.Vector3(...s.camPos));
    lookPoints.push(new THREE.Vector3(...s.lookAt));

    if (s.restEndCamPos && s.restEndLookAt) {
      posPoints.push(new THREE.Vector3(...s.restEndCamPos));
      lookPoints.push(new THREE.Vector3(...s.restEndLookAt));
    }

    const endIdx = posPoints.length - 1;
    stationU.push({ restStartU: startIdx, restEndU: endIdx });

    // Elevated midpoint arc to next station (guarantees clear sightline & zero clipping)
    if (i < ISLAND_STATIONS.length - 1) {
      const next = ISLAND_STATIONS[i + 1];
      const fromPos = s.restEndCamPos ?? s.camPos;
      const fromLook = s.restEndLookAt ?? s.lookAt;
      const midPos = new THREE.Vector3(
        (fromPos[0] + next.camPos[0]) * 0.5,
        Math.max(fromPos[1], next.camPos[1]) + 3.6,
        Math.max(fromPos[2], next.camPos[2]) + 4.8,
      );
      const midLook = new THREE.Vector3(
        (fromLook[0] + next.lookAt[0]) * 0.5,
        (fromLook[1] + next.lookAt[1]) * 0.5 + 1.1,
        (fromLook[2] + next.lookAt[2]) * 0.5,
      );
      posPoints.push(midPos);
      lookPoints.push(midLook);
    }
  }

  const maxIdx = posPoints.length - 1;
  const normalizedStations = stationU.map((st) => ({
    startU: st.restStartU / maxIdx,
    endU: st.restEndU / maxIdx,
  }));

  const posCurve = new THREE.CatmullRomCurve3(posPoints, false, 'centripetal', 0.35);
  const lookCurve = new THREE.CatmullRomCurve3(lookPoints, false, 'centripetal', 0.35);

  return { posCurve, lookCurve, normalizedStations };
}

const SPLINE = buildSplineCurves();
export const CAMERA_POS_CURVE = SPLINE.posCurve;
export const CAMERA_LOOK_CURVE = SPLINE.lookCurve;
const STATION_U = SPLINE.normalizedStations;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export interface SplineSample {
  u: number;
  activeIndex: number;
  activeId: DioramaChapterId;
  chapterLocalProgress: number;
}

/**
 * Maps linear scroll progress (0..1) through smooth travel + rest plateaus.
 * Strictly monotonic & symmetric, so scrolling up reverses the exact same flight.
 */
export function sampleScrollTimeline(rawProgress: number): SplineSample {
  const p = Math.max(0, Math.min(1, rawProgress));

  for (let i = 0; i < ISLAND_STATIONS.length; i++) {
    const st = ISLAND_STATIONS[i];
    const uRange = STATION_U[i];

    // Inside travel-in segment before this station's restStart
    if (p < st.restStart && i > 0) {
      const prev = ISLAND_STATIONS[i - 1];
      const prevU = STATION_U[i - 1].endU;
      const denom = Math.max(0.0001, st.restStart - prev.restEnd);
      const local = Math.max(0, Math.min(1, (p - prev.restEnd) / denom));
      const eased = easeInOutCubic(local);
      return {
        u: THREE.MathUtils.lerp(prevU, uRange.startU, eased),
        activeIndex: local < 0.45 ? i - 1 : i,
        activeId: local < 0.45 ? prev.id : st.id,
        chapterLocalProgress: local < 0.45 ? 1 : 0,
      };
    }

    // Inside this station's resting plateau
    if (p <= st.restEnd || i === ISLAND_STATIONS.length - 1) {
      const denom = Math.max(0.0001, st.restEnd - st.restStart);
      const local = Math.max(0, Math.min(1, (p - st.restStart) / denom));
      const u =
        uRange.startU === uRange.endU
          ? uRange.startU
          : THREE.MathUtils.lerp(uRange.startU, uRange.endU, easeInOutCubic(local));
      return {
        u,
        activeIndex: i,
        activeId: st.id,
        chapterLocalProgress: local,
      };
    }
  }

  const last = ISLAND_STATIONS[ISLAND_STATIONS.length - 1];
  return {
    u: 1,
    activeIndex: last.index,
    activeId: last.id,
    chapterLocalProgress: 1,
  };
}

/**
 * Generates instanced connector stepping-stone transforms bridging adjacent islands
 * so the world reads as one continuous miniature archipelago.
 */
export function buildBridgeSteppingStones(): THREE.Matrix4[] {
  const matrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < ISLAND_STATIONS.length - 1; i++) {
    const a = new THREE.Vector3(...ISLAND_STATIONS[i].center);
    const b = new THREE.Vector3(...ISLAND_STATIONS[i + 1].center);
    const steps = 6;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const pos = new THREE.Vector3().lerpVectors(a, b, t);
      pos.y -= 1.0 + Math.sin(t * Math.PI) * 0.45;
      pos.z += Math.sin(t * Math.PI) * 2.4;
      dummy.position.copy(pos);
      dummy.rotation.set(0, t * 0.9 + i * 0.4, 0);
      const sc = 0.75 + Math.sin(t * Math.PI) * 0.35;
      dummy.scale.set(sc * 1.3, 0.35, sc * 0.95);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    }
  }
  return matrices;
}
