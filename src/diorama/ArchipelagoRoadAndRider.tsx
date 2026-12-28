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
import { ISLAND_STATIONS, sampleScrollTimeline } from './worldLayout';
import type { ScrollStateRef } from './DioramaCanvas';

/**
 * Builds one continuous winding road connecting all islands along their
 * front-apron edges so the bike never passes through any hill, building, or wall.
 */
function buildRoadCurveAndBridges() {
  const pts: THREE.Vector3[] = [];
  // Station-to-road anchor offset (sits cleanly on front apron / road edge!)
  const stationOffset = (id: string, c: [number, number, number]): THREE.Vector3 => {
    if (id === 'home') return new THREE.Vector3(c[0] + 0.0, c[1] + 0.14, c[2] + 6.4);
    if (id === 'narl') return new THREE.Vector3(c[0] + 0.2, c[1] + 0.14, c[2] + 5.2);
    if (id === 'ba') return new THREE.Vector3(c[0] + 0.0, c[1] + 0.14, c[2] + 4.3);
    if (id === 'projects') return new THREE.Vector3(c[0] - 12.0, c[1] + 0.14, c[2] + 4.8); // Mine Minds
    if (id === 'rythuvani') return new THREE.Vector3(c[0] + 0.0, c[1] + 0.14, c[2] + 5.2);
    return new THREE.Vector3(c[0] + 0.0, c[1] + 0.14, c[2] + 4.6);
  };

  const stationIndices: number[] = [];

  for (let i = 0; i < ISLAND_STATIONS.length; i++) {
    const s = ISLAND_STATIONS[i];
    stationIndices.push(pts.length);
    pts.push(stationOffset(s.id, s.center));

    if (i < ISLAND_STATIONS.length - 1) {
      const next = ISLAND_STATIONS[i + 1];
      const a = stationOffset(s.id, s.center);
      const b = stationOffset(next.id, next.center);
      // Graceful winding bridge arc between islands
      const mid1 = new THREE.Vector3().lerpVectors(a, b, 0.34);
      const mid2 = new THREE.Vector3().lerpVectors(a, b, 0.66);
      const archLift = 0.72;
      const sway = (i % 2 === 0 ? 1 : -1) * 1.45;
      mid1.y += archLift;
      mid2.y += archLift;
      mid1.z += sway;
      mid2.z += sway * 0.55;
      pts.push(mid1, mid2);
    }
  }

  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.4);
  const maxIdx = pts.length - 1;
  const stationRoadU = stationIndices.map((idx) => idx / maxIdx);

  // Build continuous road ribbon + bridge side rails
  const segments = 240;
  const halfW = 0.52;
  const roadPos: number[] = [];
  const roadIdx: number[] = [];
  const railPos: number[] = [];
  const railIdx: number[] = [];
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

    // Raised curb/rail strips along bridge edges
    const lb = l.clone(); lb.y += 0.14;
    const rb = r.clone(); rb.y += 0.14;
    railPos.push(lb.x, lb.y, lb.z, rb.x, rb.y, rb.z);
    if (i < segments) {
      const a = i * 2;
      railIdx.push(a, a + 2, a + 1);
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

  // Place small bridge decks & handrail posts between islands
  for (let i = 0; i < stationRoadU.length - 1; i++) {
    const u0 = stationRoadU[i];
    const u1 = stationRoadU[i + 1];
    const steps = 6;
    for (let s = 1; s < steps; s++) {
      const u = THREE.MathUtils.lerp(u0, u1, s / steps);
      const p = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();
      const yaw = Math.atan2(tan.x, tan.z);

      // Underside timber/stone bridge beam
      dummy.position.set(p.x, p.y - 0.12, p.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1.26, 0.18, 0.55);
      dummy.updateMatrix();
      deckMatrices.push(dummy.matrix.clone());

      // Left & right low bridge posts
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

  return { curve, stationRoadU, roadGeo, dashMatrices, postMatrices, deckMatrices };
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
  isMobile: boolean;
  isModalOpen: boolean;
}

export const ArchipelagoRoadAndRider = memo(function ArchipelagoRoadAndRider({
  scrollStateRef,
  bikeTagRef,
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

  const bikeURef = useRef(0);
  const wheelAngleRef = useRef(0);
  const facingSignRef = useRef<1 | -1>(1);
  const currentYawRef = useRef(0);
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

  const roadData = useMemo(() => buildRoadCurveAndBridges(), []);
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

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const g = bikeGroupRef.current;
    if (!g) return;

    // When a game or modal is open, the bike waits cleanly!
    const sample = sampleScrollTimeline(scrollStateRef.current.rawProgress);
    let targetU = roadData.stationRoadU[sample.activeIndex] ?? 0;
    // Map inter-island scroll cleanly onto the connecting road span
    const st = ISLAND_STATIONS[sample.activeIndex];
    if (st && sample.activeIndex < ISLAND_STATIONS.length - 1 && scrollStateRef.current.rawProgress > st.restEnd) {
      const next = ISLAND_STATIONS[sample.activeIndex + 1];
      const frac = Math.max(0, Math.min(1, (scrollStateRef.current.rawProgress - st.restEnd) / Math.max(0.0001, next.restStart - st.restEnd)));
      targetU = THREE.MathUtils.lerp(roadData.stationRoadU[sample.activeIndex], roadData.stationRoadU[sample.activeIndex + 1], frac);
    }

    const prevU = bikeURef.current;
    if (!isModalOpen) {
      bikeURef.current = THREE.MathUtils.damp(bikeURef.current, targetU, 4.6, dt);
    }
    const u = Math.max(0.001, Math.min(0.999, bikeURef.current));
    const du = (u - prevU) / Math.max(0.0001, dt);
    const speed = Math.abs(du);

    roadData.curve.getPointAt(u, tmpPos);
    roadData.curve.getTangentAt(u, tmpTan).normalize();
    roadData.curve.getTangentAt(Math.min(0.999, u + 0.015), tmpTanAhead).normalize();

    g.position.set(tmpPos.x, tmpPos.y + 0.04, tmpPos.z);

    // Flip direction cleanly when scrolling UP!
    if (speed > 0.008) {
      facingSignRef.current = du >= 0 ? 1 : -1;
    }

    const forwardYaw = Math.atan2(tmpTan.x * facingSignRef.current, tmpTan.z * facingSignRef.current);
    // Smooth shortest-angle yaw turn
    let deltaYaw = forwardYaw - currentYawRef.current;
    while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
    while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
    currentYawRef.current += deltaYaw * Math.min(1, dt * 10);
    g.rotation.y = currentYawRef.current;

    // Wheel spin proportional to speed
    wheelAngleRef.current += du * 95 * dt;
    if (frontWheelRef.current) frontWheelRef.current.rotation.z = -wheelAngleRef.current;
    if (rearWheelRef.current) rearWheelRef.current.rotation.z = -wheelAngleRef.current;

    // Lean into curves when moving; gentle idle bob when parked at an island
    const curveCross = tmpTan.x * tmpTanAhead.z - tmpTan.z * tmpTanAhead.x;
    const targetLean = speed > 0.012
      ? THREE.MathUtils.clamp(curveCross * 4.5 * Math.min(1.2, speed * 12) * facingSignRef.current, -0.32, 0.32)
      : 0;
    leanRef.current = THREE.MathUtils.damp(leanRef.current, targetLean, 7.0, dt);

    if (bikeTiltRef.current) {
      bikeTiltRef.current.rotation.z = leanRef.current;
      const idleBob = speed < 0.008 ? Math.sin(t * 7.5) * 0.01 : 0;
      bikeTiltRef.current.position.y = idleBob;
    }

    // Small dust trail behind rear wheel when fast (DESKTOP ONLY — disabled on phones!)
    if (!isMobile && dustInstRef.current) {
      dustSpawnTimerRef.current += dt;
      if (speed > 0.035 && dustSpawnTimerRef.current >= 0.055 && !isModalOpen) {
        dustSpawnTimerRef.current = 0;
        const puff = dustPoolRef.current[dustIdxRef.current % DUST_COUNT];
        dustIdxRef.current++;
        puff.active = true;
        puff.age = 0;
        puff.life = 0.55;
        puff.pos.set(
          tmpPos.x - tmpTan.x * facingSignRef.current * 0.72,
          tmpPos.y + 0.14,
          tmpPos.z - tmpTan.z * facingSignRef.current * 0.72,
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

    // Project small "Silpika" real-HTML name tag position cleanly onto DOM ref (zero React re-renders!)
    const tagEl = bikeTagRef.current;
    if (tagEl) {
      if (isModalOpen) {
        tagEl.style.opacity = '0';
      } else {
        tmpProj.set(tmpPos.x, tmpPos.y + (isMobile ? 1.55 : 1.95), tmpPos.z);
        tmpProj.project(camera);
        const onScreen = tmpProj.z >= -1 && tmpProj.z <= 1 && tmpProj.x >= -1.05 && tmpProj.x <= 1.05 && tmpProj.y >= -1.05 && tmpProj.y <= 1.05;
        if (onScreen) {
          const sx = (tmpProj.x * 0.5 + 0.5) * size.width;
          const sy = (-tmpProj.y * 0.5 + 0.5) * size.height;
          // Keep strictly clear of left-side desktop heading/button column & bottom rail
          const safeLeft = !isMobile && sx < 430;
          const safeTopBottom = sy < 72 || sy > size.height - 64;
          tagEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          tagEl.style.opacity = safeLeft || safeTopBottom ? '0' : '1';
        } else {
          tagEl.style.opacity = '0';
        }
      }
    }
  });

  const bikeScale = isMobile ? 0.72 : 1.02;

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
