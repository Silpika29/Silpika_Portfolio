import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  PALETTE,
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

function buildSchoolRoofGeo(w = 3.9, h = 1.05, d = 2.05): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.5, 0);
  s.lineTo(w * 0.5, 0);
  s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d * 0.5);
  g.computeVertexNormals();
  return g;
}

function buildThreadGeo(from: [number, number, number], to: [number, number, number]): THREE.BufferGeometry {
  const midX = (from[0] + to[0]) * 0.5;
  const midZ = (from[2] + to[2]) * 0.5;
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...from),
    new THREE.Vector3(midX, Math.max(from[1], to[1]) + 0.65, midZ),
    new THREE.Vector3(...to),
  );
  return new THREE.TubeGeometry(curve, 14, 0.032, 5, false);
}

interface EducationSupportIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  /** Skip redundant round base & bottom shadow when mounted flush inside Project City */
  embedded?: boolean;
  /** Lightweight detail mode when not the focused area (keeps Project City < 150 draw calls) */
  simplified?: boolean;
}

export const EducationSupportIsland = memo(function EducationSupportIsland({
  position,
  isMobile,
  embedded = false,
  simplified = false,
}: EducationSupportIslandProps) {
  const lanternBulbRefs = useRef<Array<THREE.Mesh | null>>([]);
  const lanternGlowRefs = useRef<Array<THREE.Mesh | null>>([]);
  const postInstRef = useRef<THREE.InstancedMesh>(null);
  const flagRef = useRef<THREE.Mesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.2, 1.85, 7.3, isMobile ? 24 : 34), [isMobile]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 8), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const roofGeo = useMemo(() => buildSchoolRoofGeo(3.9, 1.05, 2.05), []);

  // Connecting golden/teal threads from front row toward the School doorway
  const threadGeos = useMemo(
    () => [
      buildThreadGeo([-0.65, 0.85, 1.45], [-0.45, 0.85, -0.35]),
      buildThreadGeo([0.45, 0.9, 1.45], [0.0, 0.85, -0.35]),
      buildThreadGeo([1.85, 0.85, 1.45], [0.45, 0.85, -0.35]),
    ],
    [],
  );

  const lanternSpots: Array<[number, number]> = useMemo(
    () => [
      [-2.45, 0.35],
      [2.45, 0.35],
      [-2.55, 2.05],
    ],
    [],
  );

  const mats = useMemo(() => ({
    islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#CFC0AA', gradientMap: ramp }),
    islandTop: new THREE.MeshToonMaterial({ color: '#5D4C3B', gradientMap: ramp }),
    courtyard: new THREE.MeshToonMaterial({ color: '#7D6A54', gradientMap: ramp }),
    schoolWall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#EFE1C6', gradientMap: ramp }),
    schoolTrim: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    schoolRoof: new THREE.MeshToonMaterial({ color: PALETTE.terracotta, gradientMap: ramp }),
    wood: new THREE.MeshToonMaterial({ color: '#684226', gradientMap: ramp }),
    metal: new THREE.MeshToonMaterial({ color: '#2B2420', gradientMap: ramp }),
    gold: new THREE.MeshBasicMaterial({ color: PALETTE.sun }),
    winGlow: new THREE.MeshBasicMaterial({ color: '#FFD86D' }),
    lanternCore: new THREE.MeshBasicMaterial({ color: '#FFE89E' }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    board: new THREE.MeshToonMaterial({ color: '#213B38', gradientMap: ramp }),
    chalk: new THREE.MeshBasicMaterial({ color: '#EFE6D2' }),
    bookA: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
    bookB: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    volunteer: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    expert: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    sponsor: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
    skin: new THREE.MeshToonMaterial({ color: '#C68B62', gradientMap: ramp }),
    hair: new THREE.MeshToonMaterial({ color: '#251A16', gradientMap: ramp }),
    pants: new THREE.MeshToonMaterial({ color: '#2A2522', gradientMap: ramp }),
    bush: new THREE.MeshToonMaterial({ color: '#3E7E5D', gradientMap: ramp }),
    threadA: new THREE.MeshBasicMaterial({ color: PALETTE.sun, transparent: true, opacity: 0.72 }),
    threadB: new THREE.MeshBasicMaterial({ color: '#6CE0D4', transparent: true, opacity: 0.72 }),
    flag: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp, side: THREE.DoubleSide }),
  }), [glowTex, plasterTex, ramp, strataTex]);

  useEffect(() => {
    if (!postInstRef.current) return;
    const dummy = new THREE.Object3D();
    lanternSpots.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 0.75, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.08, 1.5, 0.08);
      dummy.updateMatrix();
      postInstRef.current!.setMatrixAt(i, dummy.matrix);
    });
    postInstRef.current.instanceMatrix.needsUpdate = true;
  }, [lanternSpots]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      roofGeo.dispose();
      threadGeos.forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boxEdges, boxGeo, cylGeo, mats, planeGeo, roofGeo, sphereGeo, threadGeos]);

  useFrame((state) => {
    if (simplified) return;
    const t = state.clock.elapsedTime;
    // Gentle warm pulse on study lanterns
    lanternSpots.forEach((_, i) => {
      const pulse = 0.88 + Math.sin(t * 2.6 + i * 1.4) * 0.14;
      const bulb = lanternBulbRefs.current[i];
      if (bulb) bulb.scale.setScalar(0.28 * pulse);
      const glow = lanternGlowRefs.current[i];
      if (glow) glow.scale.set(1.05 * pulse, 1.05 * pulse, 1);
    });
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(t * 3.1) * 0.18;
    }
  });

  return (
    <group position={position} name="island-education-support-finished">
      {/* Fake painted contact shadow (skipped when flush inside Project City) */}
      {!embedded && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.0, 0]} scale={[11.8, 10.8, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.6} depthWrite={false} />
        </mesh>
      )}

      {/* Round layered base (skipped when embedded in Project City) */}
      {!embedded && (
        <>
          <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
          <mesh geometry={baseGeo.sideGeo} material={inkMat} scale={[1.018, 1.018, 1.018]} />
          <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />
        </>
      )}

      {/* Warm stone courtyard + roadside corner with small path leading to the school */}
      {!simplified && (
        <>
          <mesh position={[0, 0.04, 0.55]} scale={[5.9, 0.08, 3.3]} geometry={boxGeo} material={mats.courtyard} />
          {/* Roadside corner book stall tucked cleanly behind/left of the 4-person front row */}
          <group position={[-2.55, 0.08, 0.35]} rotation={[0, 0.25, 0]} name="edu-roadside-corner">
            <mesh position={[0, 0.36, 0]} scale={[1.15, 0.68, 0.62]} geometry={boxGeo} material={mats.wood} />
            <mesh position={[0, 0.74, 0]} scale={[1.32, 0.1, 0.78]} geometry={boxGeo} material={mats.schoolRoof} />
            <mesh position={[-0.25, 0.75, 0.36]} scale={[0.24, 0.08, 0.18]} geometry={boxGeo} material={mats.bookB} />
            <mesh position={[0.15, 0.75, 0.36]} scale={[0.22, 0.08, 0.16]} geometry={boxGeo} material={mats.bookA} />
          </group>
          {/* Child standing side by side at the left of the front row holding a book */}
          <group position={[-1.72, 0.08, 1.55]} name="edu-child">
            <mesh position={[-0.06, 0.15, 0]} scale={[0.1, 0.3, 0.1]} geometry={boxGeo} material={mats.pants} />
            <mesh position={[0.06, 0.15, 0]} scale={[0.1, 0.3, 0.1]} geometry={boxGeo} material={mats.pants} />
            <mesh position={[0, 0.48, 0]} scale={[0.28, 0.38, 0.2]} geometry={boxGeo} material={mats.volunteer} />
            <mesh position={[0, 0.80, 0]} scale={[0.22, 0.22, 0.22]} geometry={sphereGeo} material={mats.skin} />
            <mesh position={[0, 0.87, -0.03]} scale={[0.24, 0.13, 0.24]} geometry={sphereGeo} material={mats.hair} />
            <mesh position={[0.20, 0.50, 0.14]} scale={[0.18, 0.15, 0.05]} geometry={boxGeo} material={mats.gold} />
          </group>
          {/* Stepping stone path leading from roadside corner to the school doorway */}
          {[
            [-1.75, 2.15],
            [-1.18, 1.52],
            [-0.65, 0.92],
            [-0.22, 0.22],
          ].map(([px, pz], i) => (
            <mesh key={i} position={[px, 0.09, pz]} scale={[0.56, 0.04, 0.42]} geometry={boxGeo} material={mats.schoolWall} />
          ))}
        </>
      )}

      {/* ============ VILLAGE SCHOOL WITH BELL CUPOLA & LIT WINDOWS ============ */}
      <group position={[0, 0.08, -1.25]} name="edu-school">
        <mesh position={[0, 0.92, 0]} scale={[3.55, 1.8, 1.72]} geometry={boxGeo} material={mats.schoolWall} />
        {!simplified && (
          <>
            <lineSegments position={[0, 0.92, 0]} scale={[3.55, 1.8, 1.72]} geometry={boxEdges} material={edgeMat} />
            <mesh position={[0, 0.24, 0.87]} scale={[3.56, 0.28, 0.04]} geometry={boxGeo} material={mats.schoolTrim} />
          </>
        )}
        <mesh position={[0, 1.82, 0]} geometry={roofGeo} material={mats.schoolRoof} />
        {!simplified && <mesh position={[0, 1.82, 0]} scale={[1.025, 1.025, 1.025]} geometry={roofGeo} material={inkMat} />}
        {/* Bell cupola on ridge & doorway (full detail when focused, keeping RythuVani < 140 draw calls) */}
        {!simplified && (
          <>
            <mesh position={[0, 2.95, 0]} scale={[0.56, 0.42, 0.56]} geometry={boxGeo} material={mats.schoolWall} />
            <mesh position={[0, 3.24, 0]} scale={[0.72, 0.14, 0.72]} geometry={boxGeo} material={mats.schoolRoof} />
            <mesh position={[0, 2.92, 0]} scale={[0.2, 0.2, 0.2]} geometry={sphereGeo} material={mats.gold} />
            <mesh position={[0, 0.54, 0.87]} scale={[0.64, 0.96, 0.05]} geometry={boxGeo} material={mats.wood} />
            <mesh position={[-1.12, 0.92, 0.87]} scale={[0.52, 0.48, 0.05]} geometry={boxGeo} material={mats.winGlow} />
            <mesh position={[1.12, 0.92, 0.87]} scale={[0.52, 0.48, 0.05]} geometry={boxGeo} material={mats.winGlow} />
            <mesh position={[-1.12, 0.92, -0.87]} scale={[0.52, 0.48, 0.05]} geometry={boxGeo} material={mats.winGlow} />
            <mesh position={[1.12, 0.92, -0.87]} scale={[0.52, 0.48, 0.05]} geometry={boxGeo} material={mats.winGlow} />
            {/* Tiny rooftop school pennant */}
            <mesh position={[1.42, 2.45, 0.35]} scale={[0.05, 1.05, 0.05]} geometry={cylGeo} material={mats.metal} />
            <mesh ref={flagRef} position={[1.64, 2.86, 0.35]} scale={[0.42, 0.22, 0.03]} geometry={boxGeo} material={mats.flag} />
          </>
        )}
      </group>

      {/* ============ INSTANCED STUDY LANTERN POSTS + WARM LANTERNS ============ */}
      <instancedMesh ref={postInstRef} args={[cylGeo, mats.metal, lanternSpots.length]} />
      {!simplified && lanternSpots.map(([lx, lz], i) => (
        <group key={i} position={[lx, 1.56, lz]}>
          <mesh
            ref={(el) => { lanternBulbRefs.current[i] = el; }}
            scale={[0.28, 0.28, 0.28]}
            geometry={sphereGeo}
            material={mats.lanternCore}
          />
          <mesh
            ref={(el) => { lanternGlowRefs.current[i] = el; }}
            scale={[1.05, 1.05, 1]}
            geometry={planeGeo}
            material={mats.glow}
          />
        </group>
      ))}

      {/* ============ CONNECTING LIGHT THREADS (3 ROLES -> SCHOOL) ============ */}
      {!simplified && threadGeos.map((g, i) => (
        <mesh key={i} geometry={g} material={i === 1 ? mats.threadB : mats.threadA} />
      ))}

      {/* ============ VOLUNTEER (FRONT ROW #2 — HOLDING STACK OF BOOKS) ============ */}
      <group position={[-0.65, 0.08, 1.55]} rotation={[0, 0.12, 0]} name="edu-volunteer">
        {!simplified && (
          <>
            <mesh position={[-0.08, 0.2, 0]} scale={[0.12, 0.4, 0.12]} geometry={boxGeo} material={mats.pants} />
            <mesh position={[0.08, 0.2, 0]} scale={[0.12, 0.4, 0.12]} geometry={boxGeo} material={mats.pants} />
            <mesh position={[0, 1.15, -0.04]} scale={[0.3, 0.16, 0.3]} geometry={sphereGeo} material={mats.hair} />
            {/* Stack of books */}
            <mesh position={[0.24, 0.68, 0.18]} scale={[0.28, 0.08, 0.22]} geometry={boxGeo} material={mats.bookA} />
            <mesh position={[0.24, 0.77, 0.18]} scale={[0.26, 0.08, 0.2]} geometry={boxGeo} material={mats.bookB} />
          </>
        )}
        <mesh position={[0, 0.64, 0]} scale={[0.36, 0.48, 0.24]} geometry={boxGeo} material={mats.volunteer} />
        {!simplified && <mesh position={[0, 1.06, 0]} scale={[0.26, 0.26, 0.26]} geometry={sphereGeo} material={mats.skin} />}
      </group>

      {/* ============ EXPERT (FRONT ROW #3 — CHALKBOARD EASEL) ============ */}
      <group position={[0.45, 0.08, 1.55]} name="edu-expert">
        {!simplified && (
          <>
            <mesh position={[-0.08, 0.2, 0]} scale={[0.12, 0.4, 0.12]} geometry={boxGeo} material={mats.pants} />
            <mesh position={[0.08, 0.2, 0]} scale={[0.12, 0.4, 0.12]} geometry={boxGeo} material={mats.pants} />
            <mesh position={[0, 1.15, -0.04]} scale={[0.3, 0.16, 0.3]} geometry={sphereGeo} material={mats.hair} />
            {/* Miniature chalkboard easel */}
            <group position={[0.58, 0, -0.08]} rotation={[0, -0.25, 0]}>
              <mesh position={[0, 0.66, 0]} scale={[0.74, 0.56, 0.06]} geometry={boxGeo} material={mats.board} />
              <lineSegments position={[0, 0.66, 0]} scale={[0.74, 0.56, 0.06]} geometry={boxEdges} material={edgeMat} />
              <mesh position={[0, 0.76, 0.04]} scale={[0.42, 0.05, 0.01]} geometry={boxGeo} material={mats.chalk} />
              <mesh position={[-0.08, 0.62, 0.04]} scale={[0.3, 0.04, 0.01]} geometry={boxGeo} material={mats.chalk} />
              <mesh position={[-0.24, 0.24, 0]} scale={[0.05, 0.48, 0.05]} geometry={cylGeo} material={mats.wood} />
              <mesh position={[0.24, 0.24, 0]} scale={[0.05, 0.48, 0.05]} geometry={cylGeo} material={mats.wood} />
            </group>
          </>
        )}
        <mesh position={[0, 0.64, 0]} scale={[0.36, 0.48, 0.24]} geometry={boxGeo} material={mats.expert} />
        {!simplified && <mesh position={[0, 1.06, 0]} scale={[0.26, 0.26, 0.26]} geometry={sphereGeo} material={mats.skin} />}
      </group>

      {/* ============ SPONSOR (FRONT ROW #4 — SUPPLY CRATE & GLOWING TABLET) ============ */}
      <group position={[1.85, 0.08, 1.55]} rotation={[0, -0.18, 0]} name="edu-sponsor">
        {!simplified && (
          <>
            <mesh position={[-0.08, 0.2, 0]} scale={[0.12, 0.4, 0.12]} geometry={boxGeo} material={mats.pants} />
            <mesh position={[0.08, 0.2, 0]} scale={[0.12, 0.4, 0.12]} geometry={boxGeo} material={mats.pants} />
            <mesh position={[0, 1.15, -0.04]} scale={[0.3, 0.16, 0.3]} geometry={sphereGeo} material={mats.hair} />
            {/* Sponsor crate with glowing learning tablet */}
            <mesh position={[-0.48, 0.22, 0.18]} scale={[0.48, 0.38, 0.42]} geometry={boxGeo} material={mats.wood} />
            <mesh position={[-0.48, 0.44, 0.18]} scale={[0.34, 0.04, 0.26]} geometry={boxGeo} material={mats.winGlow} />
          </>
        )}
        <mesh position={[0, 0.64, 0]} scale={[0.36, 0.48, 0.24]} geometry={boxGeo} material={mats.sponsor} />
        {!simplified && <mesh position={[0, 1.06, 0]} scale={[0.26, 0.26, 0.26]} geometry={sphereGeo} material={mats.skin} />}
      </group>

      {/* ============ SHADE BUSHES ============ */}
      {!simplified && (
        <>
          <mesh position={[-2.65, 0.32, -1.55]} scale={[0.85, 0.68, 0.8]} geometry={sphereGeo} material={mats.bush} />
          <mesh position={[2.65, 0.32, -1.55]} scale={[0.85, 0.68, 0.8]} geometry={sphereGeo} material={mats.bush} />
        </>
      )}
    </group>
  );
});
