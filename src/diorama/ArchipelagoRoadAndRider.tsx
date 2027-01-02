import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  getCachedBikeGltf,
  instantiateCompactIslandBike,
  loadBikeGltf,
  type LoadedBikeRig,
} from './bikeModelLoader';
import { buildProceduralHelmet } from './buildProceduralHelmet';
import {
  PALETTE,
  getSoftGlowTexture,
  getToonRamp,
} from './dioramaArt';
import {
  EXPERIENCE_CITY_END_IDX,
  EXPERIENCE_CITY_START_IDX,
  EXPERIENCE_GATE_WORLD,
  ISLAND_STATIONS,
  PROJECT_CITY_END_IDX,
  PROJECT_CITY_START_IDX,
  PROJECTS_GATE_WORLD,
  ROAD_CURVE,
  ROAD_TOTAL_LENGTH,
  STATION_ROAD_U,
} from './worldLayout';
import type { ScreenRect, ScrollStateRef } from './DioramaCanvas';

const WHEEL_RADIUS = 0.31;
const MAX_LEAN_RAD = Math.PI / 12; // max 15 degrees
const TURN_DURATION_SEC = 0.3;     // smooth 0.3s turnaround when scrolling up

function limbBetween(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radiusTop: number,
  radiusBot: number,
  hex: string,
): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.01, dir.length());
  const g = new THREE.CylinderGeometry(radiusTop, radiusBot, len, 10);
  const non = g.index ? g.toNonIndexed() : g.clone();
  g.dispose();
  if (!non.attributes.normal) non.computeVertexNormals();
  for (const attr of Object.keys(non.attributes)) {
    if (attr !== 'position' && attr !== 'normal') non.deleteAttribute(attr);
  }
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  non.applyMatrix4(new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1)));

  const col = new THREE.Color(hex);
  const count = non.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  non.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return non;
}

function boxColored(
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  rx: number,
  hex: string,
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
  const non = g.index ? g.toNonIndexed() : g.clone();
  g.dispose();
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
  return non;
}

function sphereColored(x: number, y: number, z: number, r: number, hex: string): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, 1);
  g.translate(x, y, z);
  const non = g.index ? g.toNonIndexed() : g.clone();
  g.dispose();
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
  return non;
}

/**
 * Seated rider geometry matched to exact measured bike.glb coordinates (+Z = forward, tyres on y=0):
 *  - Seat_Black contact: [0, 0.80, -0.28]
 *  - Handlebar Grip centers: [±0.28, 0.89, +0.34]
 *  - Sport footpegs: [±0.21, 0.38, -0.28]
 * Merged into 1 single vertex-colored mesh (1 draw call!) for lean budget.
 */
function buildSeatedRiderGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const jacket = '#242220';
  const stripe = '#3E8C84';
  const pants = '#1B1C20';
  const glove = '#191817';
  const boot = '#151414';

  // Pelvis seated cleanly on Seat_Black
  parts.push(boxColored(0, 0.84, -0.28, 0.28, 0.14, 0.22, 0.2, pants));
  // Torso leaning forward in natural sport-bike crouch toward handlebars
  parts.push(boxColored(0, 1.04, -0.1, 0.32, 0.44, 0.22, 0.68, jacket));
  // Teal jacket back stripe
  parts.push(boxColored(0, 1.08, -0.19, 0.24, 0.08, 0.08, 0.68, stripe));
  // Neck column meeting helmet base
  parts.push(limbBetween(new THREE.Vector3(0, 1.18, 0.02), new THREE.Vector3(0, 1.29, 0.12), 0.055, 0.06, '#2e2b29'));

  // Arms: shoulders -> elbows -> gloved hands ON exact bike.glb handlebar grips!
  for (const s of [-1, 1]) {
    const sh = new THREE.Vector3(s * 0.18, 1.14, 0.03);
    const el = new THREE.Vector3(s * 0.26, 0.99, 0.16);
    const hand = new THREE.Vector3(s * 0.28, 0.89, 0.34);
    parts.push(limbBetween(sh, el, 0.058, 0.048, jacket));
    parts.push(limbBetween(el, hand, 0.048, 0.038, jacket));
    parts.push(sphereColored(s * 0.18, 1.14, 0.03, 0.062, jacket)); // shoulder cap
    parts.push(sphereColored(hand.x, hand.y, hand.z, 0.046, glove)); // gloved hand gripping bar

    // Legs: hips -> knees hugging fuel tank -> calves -> boots ON exact footpegs!
    const hip = new THREE.Vector3(s * 0.13, 0.83, -0.28);
    const knee = new THREE.Vector3(s * 0.22, 0.64, -0.02);
    const ankle = new THREE.Vector3(s * 0.21, 0.38, -0.28);
    parts.push(limbBetween(hip, knee, 0.072, 0.06, pants));
    parts.push(limbBetween(knee, ankle, 0.058, 0.048, pants));
    parts.push(sphereColored(knee.x, knee.y, knee.z, 0.058, pants)); // knee pad
    // Boot resting squarely forward on the peg
    parts.push(boxColored(ankle.x, ankle.y, ankle.z + 0.05, 0.09, 0.08, 0.2, 0.05, boot));
  }

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/**
 * Builds visual road ribbon, lane dashes, and bridge beams directly from the
 * shared ROAD_CURVE so visuals, bike, and camera stay 100% locked together.
 */
function buildRoadVisuals() {
  const curve = ROAD_CURVE;
  const stationRoadU = STATION_ROAD_U;

  const segments = 240;
  const halfW = 0.52;
  const roadPos: number[] = [];
  const roadIdx: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();

    const l = p.clone().addScaledVector(right, -halfW);
    const r = p.clone().addScaledVector(right, halfW);
    roadPos.push(l.x, l.y, l.z, r.x, r.y, r.z);

    if (i < segments) {
      const a = i * 2;
      roadIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
  roadGeo.setIndex(roadIdx);
  roadGeo.computeVertexNormals();

  const dashMatrices: THREE.Matrix4[] = [];
  const postMatrices: THREE.Matrix4[] = [];
  const deckMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  const dashCount = 120;
  for (let i = 0; i < dashCount; i++) {
    const t = (i + 0.5) / dashCount;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    dummy.position.set(p.x, p.y + 0.025, p.z);
    dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
    dummy.scale.set(0.08, 0.015, 0.72);
    dummy.updateMatrix();
    dashMatrices.push(dummy.matrix.clone());
  }

  for (let i = 0; i < stationRoadU.length - 1; i++) {
    if (i >= EXPERIENCE_CITY_START_IDX && i < EXPERIENCE_CITY_END_IDX) continue;
    if (i >= PROJECT_CITY_START_IDX && i < PROJECT_CITY_END_IDX) continue;
    const u0 = stationRoadU[i];
    const u1 = stationRoadU[i + 1];
    const startFrac = i === PROJECT_CITY_END_IDX ? 0.56 : 0;
    const steps = 6;
    for (let s = 1; s < steps; s++) {
      const frac = s / steps;
      if (frac < startFrac) continue;
      const u = THREE.MathUtils.lerp(u0, u1, frac);
      const p = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();
      const yaw = Math.atan2(tan.x, tan.z);

      const distExpGate = Math.hypot(p.x - EXPERIENCE_GATE_WORLD[0], p.z - EXPERIENCE_GATE_WORLD[2]);
      const distProjGate = Math.hypot(p.x - PROJECTS_GATE_WORLD[0], p.z - PROJECTS_GATE_WORLD[2]);
      if (distExpGate < 8.5 || distProjGate < 8.5) continue;
      const onIslandApron = ISLAND_STATIONS.some((st) => {
        if (st.id === 'experience-gate' || st.id === 'projects-gate') return false;
        const dx = p.x - st.center[0];
        const dz = p.z - st.center[2];
        return Math.hypot(dx, dz) < 5.6;
      });
      if (onIslandApron) continue;

      dummy.position.set(p.x, p.y - 0.12, p.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1.26, 0.18, 0.55);
      dummy.updateMatrix();
      deckMatrices.push(dummy.matrix.clone());

      for (const side of [-1, 1]) {
        const pp = p.clone().addScaledVector(right, side * 0.58);
        dummy.position.set(pp.x, pp.y + 0.16, pp.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(0.08, 0.36, 0.08);
        dummy.updateMatrix();
        postMatrices.push(dummy.matrix.clone());
      }
    }
  }

  return { curve, roadGeo, dashMatrices, postMatrices, deckMatrices };
}

interface DustPuff {
  active: boolean;
  pos: THREE.Vector3;
  age: number;
  life: number;
  scale: number;
}

const DUST_COUNT = 16;

interface ArchipelagoRoadAndRiderProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  bikeTagRef: React.RefObject<HTMLDivElement | null>;
  bikeMetricsRef?: React.MutableRefObject<{ heightPct: number; rect: ScreenRect | null }>;
  bikeColorHex?: string;
  helmetColorHex?: string;
  isMobile: boolean;
  isModalOpen: boolean;
}

export const ArchipelagoRoadAndRider = memo(function ArchipelagoRoadAndRider({
  scrollStateRef,
  bikeTagRef,
  bikeMetricsRef,
  bikeColorHex = '#2EB838',
  helmetColorHex = '#EFE6D2',
  isMobile,
  isModalOpen,
}: ArchipelagoRoadAndRiderProps) {
  const { camera, size } = useThree();
  const bikeGroupRef = useRef<THREE.Group>(null);
  const bikeTiltRef = useRef<THREE.Group>(null);
  const dashInstRef = useRef<THREE.InstancedMesh>(null);
  const postInstRef = useRef<THREE.InstancedMesh>(null);
  const deckInstRef = useRef<THREE.InstancedMesh>(null);
  const dustInstRef = useRef<THREE.InstancedMesh>(null);

  const prevURef = useRef(0);
  const wheelAngleRef = useRef(0);
  const targetTurnRef = useRef(0); // 0 = forward, 1 = reversed (scrolling up)
  const turnProgressRef = useRef(0);
  const leanRef = useRef(0);
  const dustSpawnTimerRef = useRef(0);
  const dustIdxRef = useRef(0);
  const dustPoolRef = useRef<DustPuff[]>(
    Array.from({ length: DUST_COUNT }, () => ({
      active: false,
      pos: new THREE.Vector3(0, -100, 0),
      age: 0,
      life: 0.7,
      scale: 0.1,
    })),
  );

  // Reuse the EXACT SAME cached bike.glb promise (zero double download!)
  const [bikeRig, setBikeRig] = useState<LoadedBikeRig | null>(() => {
    const cached = getCachedBikeGltf();
    if (!cached) return null;
    const rig = instantiateCompactIslandBike(cached, bikeColorHex, {
      separateWheels: true,
      hideSideStand: true,
    });
    const box = new THREE.Box3().setFromObject(rig.root);
    rig.root.position.y = -box.min.y;
    return rig;
  });

  useEffect(() => {
    if (bikeRig) return;
    let alive = true;
    loadBikeGltf()
      .then((gltf) => {
        if (!alive) return;
        const rig = instantiateCompactIslandBike(gltf, bikeColorHex, {
          separateWheels: true,
          hideSideStand: true,
        });
        const box = new THREE.Box3().setFromObject(rig.root);
        rig.root.position.y = -box.min.y;
        setBikeRig(rig);
      })
      .catch(() => {
        // leave empty on offline error
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Same glossy procedural full-face helmet + curved glass visor!
  const helmetRig = useMemo(() => buildProceduralHelmet(helmetColorHex), []);
  const riderGeo = useMemo(() => buildSeatedRiderGeo(), []);

  const ramp = useMemo(() => getToonRamp(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const roadData = useMemo(() => buildRoadVisuals(), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const coneGeo = useMemo(() => new THREE.ConeGeometry(0.52, 2.2, 12, 1, true), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const mats = useMemo(() => ({
    road: new THREE.MeshToonMaterial({ color: '#332C27', gradientMap: ramp }),
    dash: new THREE.MeshBasicMaterial({ color: PALETTE.cream, transparent: true, opacity: 0.65 }),
    bridgeDeck: new THREE.MeshToonMaterial({ color: '#6E4C34', gradientMap: ramp }),
    bridgePost: new THREE.MeshToonMaterial({ color: PALETTE.cream, gradientMap: ramp }),
    rider: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }),
    tailLight: new THREE.MeshBasicMaterial({ color: '#ff2f2f', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
    beam: new THREE.MeshBasicMaterial({
      color: '#FFE691',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    dust: new THREE.MeshBasicMaterial({ color: '#CFC2AB', transparent: true, opacity: 0.45, depthWrite: false }),
  }), [glowTex, ramp]);

  // Live saved colour sync (paint only — never touches tyres, chrome or glass!)
  useEffect(() => {
    bikeRig?.paintMaterials.forEach((m) => m.color.set(bikeColorHex));
  }, [bikeColorHex, bikeRig]);

  useEffect(() => {
    helmetRig.setColor(helmetColorHex);
  }, [helmetColorHex, helmetRig]);

  useEffect(() => {
    if (dashInstRef.current) {
      roadData.dashMatrices.forEach((m, i) => dashInstRef.current!.setMatrixAt(i, m));
      dashInstRef.current.instanceMatrix.needsUpdate = true;
    }
    if (postInstRef.current) {
      roadData.postMatrices.forEach((m, i) => postInstRef.current!.setMatrixAt(i, m));
      postInstRef.current.instanceMatrix.needsUpdate = true;
    }
    if (deckInstRef.current) {
      roadData.deckMatrices.forEach((m, i) => deckInstRef.current!.setMatrixAt(i, m));
      deckInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [roadData]);

  useEffect(() => {
    return () => {
      bikeRig?.dispose();
    };
  }, [bikeRig]);

  useEffect(() => {
    return () => {
      roadData.roadGeo.dispose();
      riderGeo.dispose();
      helmetRig.dispose();
      boxGeo.dispose();
      sphereGeo.dispose();
      coneGeo.dispose();
      planeGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [boxGeo, coneGeo, helmetRig, mats, planeGeo, riderGeo, roadData, sphereGeo]);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTan = useMemo(() => new THREE.Vector3(), []);
  const tmpTanAhead = useMemo(() => new THREE.Vector3(), []);
  const tmpProj = useMemo(() => new THREE.Vector3(), []);
  const tmpDummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const g = bikeGroupRef.current;
    if (!g) return;

    const u = Math.max(0.0001, Math.min(0.9999, scrollStateRef.current.smoothedRoadU));
    const du = u - prevURef.current;
    const deltaDist = du * ROAD_TOTAL_LENGTH;
    const linearSpeed = Math.abs(deltaDist) / Math.max(0.0001, dt);
    prevURef.current = u;

    roadData.curve.getPointAt(u, tmpPos);
    roadData.curve.getTangentAt(u, tmpTan).normalize();
    const uAhead = Math.min(0.9999, u + 0.01);
    roadData.curve.getTangentAt(uAhead, tmpTanAhead).normalize();

    g.position.set(tmpPos.x, tmpPos.y + 0.04, tmpPos.z);

    // Same camera-distance-adaptive height (13-18% screen height desktop, crisp compact phone)
    const distToCam = camera.position.distanceTo(tmpPos);
    const fovRad =
      camera instanceof THREE.PerspectiveCamera
        ? (camera.fov * Math.PI) / 180
        : (44 * Math.PI) / 180;
    const visH = 2 * Math.max(1, distToCam) * Math.tan(fovRad * 0.5);
    const targetFrac = isMobile ? 0.105 : 0.148;
    const currentBikeScale = THREE.MathUtils.clamp((targetFrac * visH) / 1.65, 0.35, isMobile ? 1.55 : 2.2);
    g.scale.setScalar(currentBikeScale);

    // Smooth 0.3s turnaround along road tangent when scrolling up
    if (Math.abs(deltaDist) > 0.0025) {
      targetTurnRef.current = deltaDist >= 0 ? 0 : 1;
    }
    if (turnProgressRef.current !== targetTurnRef.current) {
      const step = dt / TURN_DURATION_SEC;
      if (turnProgressRef.current < targetTurnRef.current) {
        turnProgressRef.current = Math.min(targetTurnRef.current, turnProgressRef.current + step);
      } else {
        turnProgressRef.current = Math.max(targetTurnRef.current, turnProgressRef.current - step);
      }
    }
    const easedTurn = 0.5 - 0.5 * Math.cos(Math.PI * turnProgressRef.current);
    const tangentYaw = Math.atan2(tmpTan.x, tmpTan.z);
    g.rotation.y = tangentYaw + Math.PI * easedTurn;

    // Spin real bike.glb front & rear wheels strictly by distance travelled!
    wheelAngleRef.current += deltaDist / WHEEL_RADIUS;
    if (bikeRig?.frontWheel) bikeRig.frontWheel.rotation.x = wheelAngleRef.current;
    if (bikeRig?.rearWheel) bikeRig.rearWheel.rotation.x = wheelAngleRef.current;

    // Lean strictly from horizontal road curvature, clamped to max 15°, zero shake when stopped
    const ds = Math.max(0.01, (uAhead - u) * ROAD_TOTAL_LENGTH);
    const crossY = tmpTan.x * tmpTanAhead.z - tmpTan.z * tmpTanAhead.x;
    const curvature = crossY / ds;
    const dirSign = easedTurn < 0.5 ? 1 : -1;
    const targetLean =
      linearSpeed > 0.25
        ? THREE.MathUtils.clamp(curvature * 1.45 * Math.min(1, linearSpeed / 12) * dirSign, -MAX_LEAN_RAD, MAX_LEAN_RAD)
        : 0;
    leanRef.current = linearSpeed > 0.25 ? targetLean : 0;
    if (bikeTiltRef.current) {
      bikeTiltRef.current.rotation.z = leanRef.current;
      bikeTiltRef.current.position.y = 0;
    }

    // Small dust trail behind rear wheel when fast (desktop only)
    if (!isMobile && dustInstRef.current) {
      dustSpawnTimerRef.current += dt;
      if (linearSpeed > 5.0 && dustSpawnTimerRef.current >= 0.055 && !isModalOpen) {
        dustSpawnTimerRef.current = 0;
        const puff = dustPoolRef.current[dustIdxRef.current % DUST_COUNT];
        dustIdxRef.current++;
        puff.active = true;
        puff.age = 0;
        puff.life = 0.5;
        puff.pos.set(
          tmpPos.x - tmpTan.x * dirSign * 0.9,
          tmpPos.y + 0.14,
          tmpPos.z - tmpTan.z * dirSign * 0.9,
        );
        puff.scale = 0.14;
      }

      for (let i = 0; i < DUST_COUNT; i++) {
        const puff = dustPoolRef.current[i];
        if (!puff.active) {
          tmpDummy.position.set(0, -100, 0);
          tmpDummy.scale.setScalar(0.001);
        } else {
          puff.age += dt;
          if (puff.age >= puff.life) {
            puff.active = false;
            tmpDummy.position.set(0, -100, 0);
            tmpDummy.scale.setScalar(0.001);
          } else {
            const k = puff.age / puff.life;
            puff.pos.y += dt * 0.28;
            tmpDummy.position.copy(puff.pos);
            tmpDummy.scale.setScalar(puff.scale * (1 + k * 2.2) * (1 - k * 0.7));
          }
        }
        tmpDummy.updateMatrix();
        dustInstRef.current.setMatrixAt(i, tmpDummy.matrix);
      }
      dustInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // Measure projected screen rect & height % of bike + rider
    if (bikeMetricsRef) {
      const halfW = 0.85 * currentBikeScale;
      const topY = 1.65 * currentBikeScale;
      const pBot = tmpProj.set(tmpPos.x, tmpPos.y, tmpPos.z).project(camera);
      const syBot = (-pBot.y * 0.5 + 0.5) * size.height;
      const sxCenter = (pBot.x * 0.5 + 0.5) * size.width;
      const pTop = tmpProj.set(tmpPos.x, tmpPos.y + topY, tmpPos.z).project(camera);
      const syTop = (-pTop.y * 0.5 + 0.5) * size.height;
      const pRight = tmpProj.set(tmpPos.x + halfW, tmpPos.y + topY * 0.5, tmpPos.z).project(camera);
      const sxRight = (pRight.x * 0.5 + 0.5) * size.width;
      const pxH = Math.max(0, syBot - syTop);
      const pxHalfW = Math.max(8, Math.abs(sxRight - sxCenter));
      bikeMetricsRef.current.heightPct = Number(((pxH / Math.max(1, size.height)) * 100).toFixed(2));
      bikeMetricsRef.current.rect = {
        left: Number((sxCenter - pxHalfW).toFixed(1)),
        top: Number(syTop.toFixed(1)),
        right: Number((sxCenter + pxHalfW).toFixed(1)),
        bottom: Number(syBot.toFixed(1)),
        width: Number((pxHalfW * 2).toFixed(1)),
        height: Number(pxH.toFixed(1)),
      };
    }

    // Project "Silpika" real-HTML name tag above rider helmet
    const tagEl = bikeTagRef.current;
    if (tagEl) {
      const atGate =
        scrollStateRef.current.activeId === 'experience-gate' ||
        scrollStateRef.current.activeId === 'projects-gate';
      if (isModalOpen || atGate) {
        tagEl.style.opacity = '0';
      } else {
        const tagHeight = 1.85 * currentBikeScale;
        tmpProj.set(tmpPos.x, tmpPos.y + tagHeight, tmpPos.z);
        tmpProj.project(camera);
        const onScreen =
          tmpProj.z >= -1 &&
          tmpProj.z <= 1 &&
          tmpProj.x >= -1.05 &&
          tmpProj.x <= 1.05 &&
          tmpProj.y >= -1.05 &&
          tmpProj.y <= 1.05;
        if (onScreen) {
          const sx = (tmpProj.x * 0.5 + 0.5) * size.width;
          const sy = (-tmpProj.y * 0.5 + 0.5) * size.height;
          const safeLeft = !isMobile && sx < 460;
          const safeEdgeX = sx < 44 || sx > size.width - 44;
          const safeTopBottom = sy < 72 || sy > size.height - 64;
          tagEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          tagEl.style.opacity = safeLeft || safeEdgeX || safeTopBottom ? '0' : '1';
        } else {
          tagEl.style.opacity = '0';
        }
      }
    }
  });

  const bikeScale = isMobile ? 0.55 : 0.85;

  return (
    <group name="archipelago-road-and-rider">
      {/* Winding road connecting all islands */}
      <mesh geometry={roadData.roadGeo} material={mats.road} />
      <instancedMesh ref={dashInstRef} args={[boxGeo, mats.dash, roadData.dashMatrices.length]} frustumCulled={false} />
      <instancedMesh ref={deckInstRef} args={[boxGeo, mats.bridgeDeck, roadData.deckMatrices.length]} frustumCulled={false} />
      <instancedMesh ref={postInstRef} args={[boxGeo, mats.bridgePost, roadData.postMatrices.length]} frustumCulled={false} />

      {/* Desktop-only dust trail */}
      {!isMobile && (
        <instancedMesh ref={dustInstRef} args={[sphereGeo, mats.dust, DUST_COUNT]} frustumCulled={false} />
      )}

      {/* REAL bike.glb + properly seated rider + glossy procedural full-face helmet */}
      <group ref={bikeGroupRef} scale={bikeScale} name="silpika-sports-bike">
        <group ref={bikeTiltRef}>
          {bikeRig && <primitive object={bikeRig.root} />}

          {/* Rider seated cleanly: hands on exact handlebar grips, feet on exact pegs */}
          <mesh geometry={riderGeo} material={mats.rider} />

          {/* Glossy procedural full-face helmet + curved glass visor facing +Z forward */}
          <primitive
            object={helmetRig.group}
            position={[0, 1.24, 0.14]}
            rotation={[0.16, 0, 0]}
            scale={0.96}
          />

          {/* Subtle headlight light cone & ground glow pointing forward (+Z) */}
          <mesh position={[0, 0.42, 1.9]} rotation={[-Math.PI / 2 - 0.14, 0, 0]} scale={[0.72, 1.15, 0.35]} geometry={coneGeo} material={mats.beam} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 1.5]} scale={[1.25, 1.65, 1]} geometry={planeGeo} material={mats.glow} />
          {/* Compact tail brake glow */}
          <mesh position={[0, 0.88, -0.92]} scale={0.14} geometry={sphereGeo} material={mats.tailLight} />
        </group>
      </group>
    </group>
  );
});
