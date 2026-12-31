import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  PALETTE,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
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

const WHEEL_RADIUS = 0.24;
const MAX_LEAN_RAD = Math.PI / 12; // max 15 degrees
const TURN_DURATION_SEC = 0.3;     // smooth 0.3s turnaround when scrolling up

/**
 * Builds visual road ribbon, lane dashes, and bridge beams directly from the
 * shared ROAD_CURVE so visuals, bike, and camera stay 100% locked together.
 */
function buildRoadVisuals() {
  const curve = ROAD_CURVE;
  const stationRoadU = STATION_ROAD_U;

  // Build continuous road ribbon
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

  // Instanced dashed centerline + small bridge support posts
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

  // Place small bridge decks & handrail posts ONLY on air/water crossings between islands
  // (skip internal Experience Hub & Project City paved road segments!)
  for (let i = 0; i < stationRoadU.length - 1; i++) {
    if (i >= EXPERIENCE_CITY_START_IDX && i < EXPERIENCE_CITY_END_IDX) continue;
    if (i >= PROJECT_CITY_START_IDX && i < PROJECT_CITY_END_IDX) continue;
    const u0 = stationRoadU[i];
    const u1 = stationRoadU[i + 1];
    // On the Project City exit road, start the bridge only past the outer island rim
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

      // Keep island aprons & arch openings completely free of bridge railing posts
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
  isMobile: boolean;
  isModalOpen: boolean;
}

export const ArchipelagoRoadAndRider = memo(function ArchipelagoRoadAndRider({
  scrollStateRef,
  bikeTagRef,
  bikeMetricsRef,
  isMobile,
  isModalOpen,
}: ArchipelagoRoadAndRiderProps) {
  const { camera, size } = useThree();
  const bikeGroupRef = useRef<THREE.Group>(null);
  const bikeTiltRef = useRef<THREE.Group>(null);
  const frontWheelRef = useRef<THREE.Mesh>(null);
  const rearWheelRef = useRef<THREE.Mesh>(null);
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

  const ramp = useMemo(() => getToonRamp(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const roadData = useMemo(() => buildRoadVisuals(), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const wheelGeo = useMemo(() => new THREE.TorusGeometry(0.24, 0.075, 6, 16), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const coneGeo = useMemo(() => new THREE.ConeGeometry(0.45, 1.8, 12, 1, true), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const mats = useMemo(() => ({
    road: new THREE.MeshToonMaterial({ color: '#332C27', gradientMap: ramp }),
    dash: new THREE.MeshBasicMaterial({ color: PALETTE.cream, transparent: true, opacity: 0.65 }),
    bridgeDeck: new THREE.MeshToonMaterial({ color: '#6E4C34', gradientMap: ramp }),
    bridgePost: new THREE.MeshToonMaterial({ color: PALETTE.cream, gradientMap: ramp }),
    // Original bright lime-emerald sports bike palette (zero logos or brand text!)
    bikeGreen: new THREE.MeshToonMaterial({ color: '#46C93A', gradientMap: ramp }),
    bikeDarkGreen: new THREE.MeshToonMaterial({ color: '#247B24', gradientMap: ramp }),
    bikeBlack: new THREE.MeshToonMaterial({ color: '#1B1817', gradientMap: ramp }),
    bikeSilver: new THREE.MeshToonMaterial({ color: '#BDB7AA', gradientMap: ramp }),
    windscreen: new THREE.MeshBasicMaterial({ color: '#8AE0D8', transparent: true, opacity: 0.6 }),
    headlight: new THREE.MeshBasicMaterial({ color: '#FFF6C8' }),
    tailLight: new THREE.MeshBasicMaterial({ color: PALETTE.red }),
    beam: new THREE.MeshBasicMaterial({
      color: '#FFE691',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    jacket: new THREE.MeshToonMaterial({ color: '#262220', gradientMap: ramp }),
    jacketStripe: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    helmet: new THREE.MeshToonMaterial({ color: PALETTE.cream, gradientMap: ramp }),
    visor: new THREE.MeshBasicMaterial({ color: '#15110F' }),
    dust: new THREE.MeshBasicMaterial({ color: '#CFC2AB', transparent: true, opacity: 0.45, depthWrite: false }),
  }), [glowTex, ramp]);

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
      roadData.roadGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      wheelGeo.dispose();
      sphereGeo.dispose();
      coneGeo.dispose();
      planeGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [boxEdges, boxGeo, coneGeo, cylGeo, mats, planeGeo, roadData, sphereGeo, wheelGeo]);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTan = useMemo(() => new THREE.Vector3(), []);
  const tmpTanAhead = useMemo(() => new THREE.Vector3(), []);
  const tmpProj = useMemo(() => new THREE.Vector3(), []);
  const tmpDummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const g = bikeGroupRef.current;
    if (!g) return;

    // Reads the EXACT SAME single-damped smoothedRoadU as the camera — ZERO separate damp/lerp!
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

    // Camera-distance-adaptive bike scale so the bike reads clearly at 13-18% screen height
    // at EVERY single stop (desktop & mobile), never disappearing tiny or bloating oversized!
    const distToCam = camera.position.distanceTo(tmpPos);
    const fovRad =
      camera instanceof THREE.PerspectiveCamera
        ? (camera.fov * Math.PI) / 180
        : (44 * Math.PI) / 180;
    const visH = 2 * Math.max(1, distToCam) * Math.tan(fovRad * 0.5);
    const targetFrac = isMobile ? 0.105 : 0.148;
    const currentBikeScale = THREE.MathUtils.clamp((targetFrac * visH) / 1.65, 0.35, isMobile ? 1.55 : 2.2);
    g.scale.setScalar(currentBikeScale);

    // Track driving direction & smoothly turn around over 0.3s when reversing on scroll up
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
    // Smooth cosine-eased 0 -> π turnaround along the road tangent (never flips!)
    const easedTurn = 0.5 - 0.5 * Math.cos(Math.PI * turnProgressRef.current);
    const tangentYaw = Math.atan2(tmpTan.x, tmpTan.z);
    g.rotation.y = tangentYaw + Math.PI * easedTurn;

    // Wheels rotate strictly by REAL distance travelled (angle = s / r)
    wheelAngleRef.current += deltaDist / WHEEL_RADIUS;
    if (frontWheelRef.current) frontWheelRef.current.rotation.z = -wheelAngleRef.current;
    if (rearWheelRef.current) rearWheelRef.current.rotation.z = -wheelAngleRef.current;

    // Lean strictly from signed horizontal road curvature, clamped to max 15°, ZERO shake when stopped
    const ds = Math.max(0.01, (uAhead - u) * ROAD_TOTAL_LENGTH);
    const crossY = tmpTan.x * tmpTanAhead.z - tmpTan.z * tmpTanAhead.x;
    const curvature = crossY / ds;
    const dirSign = easedTurn < 0.5 ? 1 : -1;
    const targetLean =
      linearSpeed > 0.25
        ? THREE.MathUtils.clamp(curvature * 1.45 * Math.min(1, linearSpeed / 12) * dirSign, -MAX_LEAN_RAD, MAX_LEAN_RAD)
        : 0;
    // Direct curvature response (no lagging extra spring when stopped)
    leanRef.current = linearSpeed > 0.25 ? targetLean : 0;
    if (bikeTiltRef.current) {
      bikeTiltRef.current.rotation.z = leanRef.current;
      bikeTiltRef.current.position.y = 0; // Zero shaking when stopped!
    }

    // Small dust trail behind rear wheel when fast (DESKTOP ONLY — disabled on phones!)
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
          tmpPos.x - tmpTan.x * dirSign * 0.72,
          tmpPos.y + 0.14,
          tmpPos.z - tmpTan.z * dirSign * 0.72,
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

    // Measure projected screen rect & height % of the bike + rider for verification (< 20%)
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

    // Project small "Silpika" real-HTML name tag position cleanly onto DOM ref (zero React re-renders!)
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

      {/* Green sports bike rider (original low-poly model, zero logos/brand text!) */}
      <group ref={bikeGroupRef} scale={bikeScale} name="silpika-sports-bike">
        <group ref={bikeTiltRef}>
          {/* Twin black sports wheels */}
          <mesh
            ref={frontWheelRef}
            position={[0, 0.28, 0.56]}
            rotation={[0, Math.PI / 2, 0]}
            geometry={wheelGeo}
            material={mats.bikeBlack}
          />
          <mesh
            ref={rearWheelRef}
            position={[0, 0.28, -0.54]}
            rotation={[0, Math.PI / 2, 0]}
            geometry={wheelGeo}
            material={mats.bikeBlack}
          />
          {/* Hub accents */}
          <mesh position={[0, 0.28, 0.56]} rotation={[0, 0, Math.PI / 2]} scale={[0.16, 0.14, 0.16]} geometry={cylGeo} material={mats.bikeGreen} />
          <mesh position={[0, 0.28, -0.54]} rotation={[0, 0, Math.PI / 2]} scale={[0.16, 0.14, 0.16]} geometry={cylGeo} material={mats.bikeGreen} />

          {/* Lower black engine frame & exhaust */}
          <mesh position={[0, 0.36, 0]} scale={[0.26, 0.28, 0.88]} geometry={boxGeo} material={mats.bikeBlack} />
          <mesh position={[0.18, 0.32, -0.45]} rotation={[0.25, 0, 0]} scale={[0.08, 0.08, 0.52]} geometry={cylGeo} material={mats.bikeSilver} />

          {/* Sculpted lime-green sport fairing & fuel tank */}
          <mesh position={[0, 0.56, 0.18]} scale={[0.32, 0.26, 0.62]} geometry={boxGeo} material={mats.bikeGreen} />
          <lineSegments position={[0, 0.56, 0.18]} scale={[0.32, 0.26, 0.62]} geometry={boxEdges} material={edgeMat} />
          {/* Sharp angled nose cowl */}
          <mesh position={[0, 0.59, 0.56]} rotation={[0.45, 0, 0]} scale={[0.28, 0.24, 0.42]} geometry={boxGeo} material={mats.bikeGreen} />
          <mesh position={[0, 0.59, 0.56]} rotation={[0.45, 0, 0]} scale={[0.3, 0.26, 0.44]} geometry={boxGeo} material={inkMat} />
          {/* Windscreen */}
          <mesh position={[0, 0.78, 0.48]} rotation={[-0.68, 0, 0]} scale={[0.24, 0.22, 0.04]} geometry={boxGeo} material={mats.windscreen} />
          {/* Sleek raised green tail */}
          <mesh position={[0, 0.62, -0.44]} rotation={[-0.22, 0, 0]} scale={[0.22, 0.14, 0.48]} geometry={boxGeo} material={mats.bikeDarkGreen} />

          {/* Headlight & ground light cone */}
          <mesh position={[0, 0.56, 0.78]} scale={[0.18, 0.08, 0.06]} geometry={boxGeo} material={mats.headlight} />
          <mesh position={[0, 0.24, 1.55]} rotation={[-Math.PI / 2 - 0.14, 0, 0]} scale={[0.68, 1.15, 0.35]} geometry={coneGeo} material={mats.beam} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 1.35]} scale={[1.2, 1.6, 1]} geometry={planeGeo} material={mats.glow} />
          {/* Tail brake light */}
          <mesh position={[0, 0.66, -0.68]} scale={[0.14, 0.05, 0.04]} geometry={boxGeo} material={mats.tailLight} />

          {/* Rider in dark riding jacket + teal stripe + full-face helmet */}
          <group position={[0, 0.7, -0.1]}>
            {/* Torso leaning forward in sport crouch */}
            <mesh position={[0, 0.22, 0.08]} rotation={[0.42, 0, 0]} scale={[0.32, 0.46, 0.24]} geometry={boxGeo} material={mats.jacket} />
            <mesh position={[0, 0.24, 0.04]} rotation={[0.42, 0, 0]} scale={[0.33, 0.1, 0.25]} geometry={boxGeo} material={mats.jacketStripe} />
            {/* Helmet */}
            <mesh position={[0, 0.54, 0.22]} scale={[0.28, 0.26, 0.32]} geometry={sphereGeo} material={mats.helmet} />
            <mesh position={[0, 0.54, 0.22]} scale={[0.3, 0.28, 0.34]} geometry={sphereGeo} material={inkMat} />
            {/* Glossy visor */}
            <mesh position={[0, 0.55, 0.36]} scale={[0.21, 0.1, 0.08]} geometry={boxGeo} material={mats.visor} />
            {/* Arms gripping handlebars */}
            <mesh position={[-0.17, 0.26, 0.28]} rotation={[1.05, 0, 0.16]} scale={[0.09, 0.38, 0.09]} geometry={cylGeo} material={mats.jacket} />
            <mesh position={[0.17, 0.26, 0.28]} rotation={[1.05, 0, -0.16]} scale={[0.09, 0.38, 0.09]} geometry={cylGeo} material={mats.jacket} />
          </group>
        </group>
      </group>
    </group>
  );
});
