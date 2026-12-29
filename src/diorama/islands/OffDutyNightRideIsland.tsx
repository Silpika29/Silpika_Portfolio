import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  PALETTE,
  buildRoundIslandGeometry,
  buildRoundedHillGeometry,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedHillTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

interface OffDutyNightRideIslandProps {
  position: [number, number, number];
  isMobile: boolean;
}

/**
 * Miniature Off duty "Night ride" diorama:
 *   - Moonlit ghat road curving along layered hills with glowing distant temple lights
 *   - Full glowing moon rising behind the ridge
 *   - Scenic viewpoint terrace with wooden rail, bench & warm lantern
 *   - Original green sports bike silhouette (zero logos) with sweeping headlight beam
 *   - Instanced cliff bollards & scrub bushes
 */
export const OffDutyNightRideIsland = memo(function OffDutyNightRideIsland({
  position,
  isMobile,
}: OffDutyNightRideIslandProps) {
  const moonHaloRef = useRef<THREE.Mesh>(null);
  const templeLightsRef = useRef<THREE.InstancedMesh>(null);
  const bollardsRef = useRef<THREE.InstancedMesh>(null);
  const bushesRef = useRef<THREE.InstancedMesh>(null);
  const headBeamRef = useRef<THREE.MeshBasicMaterial>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const hillTex = useMemo(() => getPaintedHillTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.6, 2.0, 62.4, isMobile ? 24 : 36), [isMobile]);
  const hillLeftGeo = useMemo(() => buildRoundedHillGeometry(2.65, 3.1, 14, 16), []);
  const hillCenterGeo = useMemo(() => buildRoundedHillGeometry(3.15, 3.85, 29, 16), []);
  const hillRightGeo = useMemo(() => buildRoundedHillGeometry(2.45, 2.75, 43, 16), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const tinyBulbGeo = useMemo(() => new THREE.SphereGeometry(0.068, 8, 8), []);
  const bollardGeo = useMemo(() => new THREE.BoxGeometry(0.16, 0.34, 0.16), []);
  const bushGeo = useMemo(() => new THREE.DodecahedronGeometry(0.24, 0), []);

  // Winding moonlit ghat road hugging the front slope of the hills
  const ghatRoadGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(-4.1, 0.16, 1.35),
      new THREE.Vector3(-2.1, 0.24, 0.65),
      new THREE.Vector3(-0.2, 0.36, 1.15),
      new THREE.Vector3(1.85, 0.44, 0.72),
      new THREE.Vector3(3.75, 0.42, 0.15),
    ];
    const rc = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.45);
    const segs = 40;
    const hw = 0.62;
    const pos: number[] = [];
    const idx: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= segs; i++) {
      const p = rc.getPointAt(i / segs);
      const t = rc.getTangentAt(i / segs).normalize();
      const right = new THREE.Vector3().crossVectors(t, up).normalize();
      const l = p.clone().addScaledVector(right, -hw);
      const r = p.clone().addScaledVector(right, hw);
      pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
      if (i < segs) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);

  const mats = useMemo(() => ({
    islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#9D8A7B', gradientMap: ramp }),
    islandTop: new THREE.MeshToonMaterial({ color: '#2F3D3C', gradientMap: ramp }),
    hillDark: new THREE.MeshToonMaterial({ map: hillTex, color: '#638C91', gradientMap: ramp }),
    hillMid: new THREE.MeshToonMaterial({ map: hillTex, color: '#82A699', gradientMap: ramp }),
    road: new THREE.MeshToonMaterial({ color: '#242228', gradientMap: ramp }),
    stone: new THREE.MeshToonMaterial({ color: '#9B9080', gradientMap: ramp }),
    wood: new THREE.MeshToonMaterial({ color: '#6D482B', gradientMap: ramp }),
    templeGold: new THREE.MeshBasicMaterial({ color: '#FFD86B' }),
    moon: new THREE.MeshBasicMaterial({ color: '#FFF4C8' }),
    moonHalo: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    lanternBulb: new THREE.MeshBasicMaterial({ color: '#FFE89E' }),
    bush: new THREE.MeshToonMaterial({ color: '#275951', gradientMap: ramp }),
    bikeGreen: new THREE.MeshToonMaterial({ color: '#46C93A', gradientMap: ramp }),
    bikeDark: new THREE.MeshToonMaterial({ color: '#1B1817', gradientMap: ramp }),
    cream: new THREE.MeshToonMaterial({ color: PALETTE.cream, gradientMap: ramp }),
  }), [glowTex, hillTex, ramp, strataTex]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    // Distant shimmering temple lamp trail winding up the VISIBLE front slope of the hills
    if (templeLightsRef.current) {
      const lights: Array<[number, number, number, number]> = [
        [-0.38, 3.66, -1.2, 1.55],
        [-0.08, 3.74, -1.1, 1.35],
        [0.2, 3.62, -1.08, 1.4],
        [-0.55, 3.12, -0.35, 1.1],
        [-0.2, 2.75, -0.1, 1.05],
        [0.14, 2.38, 0.14, 1.0],
        [0.44, 2.04, 0.36, 0.95],
        [0.72, 1.72, 0.56, 0.95],
        [-2.05, 2.75, -0.35, 1.15],
        [-1.78, 2.36, -0.05, 1.0],
        [2.28, 2.45, -0.25, 1.15],
        [2.52, 2.08, 0.08, 1.0],
      ];
      lights.forEach(([lx, ly, lz, s], i) => {
        dummy.position.set(lx, ly, lz);
        dummy.scale.setScalar(s);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        templeLightsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      templeLightsRef.current.instanceMatrix.needsUpdate = true;
    }

    // Cliffside stone parapet bollards along the ghat road edge
    if (bollardsRef.current) {
      const spots: Array<[number, number, number]> = [
        [-3.45, 0.32, 1.72],
        [-2.35, 0.38, 1.35],
        [-1.15, 0.44, 1.56],
        [-0.02, 0.52, 1.76],
        [1.12, 0.56, 1.55],
        [2.28, 0.58, 1.28],
        [3.35, 0.56, 0.88],
      ];
      spots.forEach(([bx, by, bz], i) => {
        dummy.position.set(bx, by, bz);
        dummy.scale.setScalar(1);
        dummy.rotation.set(0, i * 0.25, 0);
        dummy.updateMatrix();
        bollardsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bollardsRef.current.instanceMatrix.needsUpdate = true;
    }

    // Low instanced bushes softening the slopes
    if (bushesRef.current) {
      const spots: Array<[number, number, number, number]> = [
        [-3.5, 0.25, -0.25, 1.1],
        [-2.8, 0.32, -0.55, 0.85],
        [-1.4, 0.34, -0.1, 0.9],
        [0.4, 0.35, -0.02, 0.8],
        [2.85, 0.38, -0.35, 1.0],
        [3.65, 0.32, -0.78, 0.85],
        [-0.95, 0.22, 2.05, 0.72],
        [2.35, 0.22, 1.85, 0.78],
      ];
      spots.forEach(([bx, by, bz, s], i) => {
        dummy.position.set(bx, by, bz);
        dummy.scale.set(s * 1.2, s * 0.78, s);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.updateMatrix();
        bushesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bushesRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      hillLeftGeo.dispose();
      hillCenterGeo.dispose();
      hillRightGeo.dispose();
      ghatRoadGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      planeGeo.dispose();
      tinyBulbGeo.dispose();
      bollardGeo.dispose();
      bushGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [
    baseGeo,
    bollardGeo,
    boxEdges,
    boxGeo,
    bushGeo,
    cylGeo,
    ghatRoadGeo,
    hillCenterGeo,
    hillLeftGeo,
    hillRightGeo,
    mats,
    planeGeo,
    tinyBulbGeo,
  ]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (moonHaloRef.current) {
      const s = 4.6 + Math.sin(t * 1.4) * 0.25;
      moonHaloRef.current.scale.set(s, s, 1);
    }
    if (headBeamRef.current) {
      headBeamRef.current.opacity = 0.22 + Math.sin(t * 3.2) * 0.04;
    }
  });

  return (
    <group position={position} name="island-off-duty">
      {/* Ground contact shadow & rock-layered base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.1, 0]} scale={[13.8, 11.4, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
      <mesh geometry={baseGeo.sideGeo} material={inkMat} scale={[1.012, 1.012, 1.012]} />
      <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />

      {/* ==== GLOWING MOON BEHIND HILLS ==== */}
      <group position={[2.25, 4.15, -3.55]} name="ghat-moon">
        <mesh>
          <circleGeometry args={[1.08, 36]} />
          <primitive object={mats.moon} attach="material" />
        </mesh>
        <mesh ref={moonHaloRef} position={[0, 0, -0.05]} scale={[4.6, 4.6, 1]} geometry={planeGeo} material={mats.moonHalo} />
      </group>

      {/* ==== LAYERED GHAT HILLS ==== */}
      <mesh position={[-2.25, 0.02, -1.65]} geometry={hillLeftGeo} material={mats.hillDark} />
      <mesh position={[-0.08, 0.02, -1.95]} geometry={hillCenterGeo} material={mats.hillMid} />
      <mesh position={[2.35, 0.02, -1.65]} geometry={hillRightGeo} material={mats.hillDark} />

      {/* Tiny hilltop temple silhouette glowing gently on center ridge */}
      <group position={[-0.1, 3.68, -1.85]}>
        <mesh position={[0, 0.16, 0]} scale={[0.56, 0.32, 0.42]} geometry={boxGeo} material={mats.stone} />
        <mesh position={[0, 0.44, 0]} scale={[0.32, 0.28, 0.28]} geometry={boxGeo} material={mats.stone} />
        <mesh position={[0, 0.62, 0]} scale={[0.14, 0.16, 0.14]} geometry={cylGeo} material={mats.templeGold} />
      </group>

      {/* Instanced shimmering temple ridge lights */}
      <instancedMesh ref={templeLightsRef} args={[tinyBulbGeo, mats.templeGold, 12]} />

      {/* ==== CURVED MOONLIT GHAT ROAD ==== */}
      <mesh geometry={ghatRoadGeo} material={mats.road} />
      <instancedMesh ref={bollardsRef} args={[bollardGeo, mats.stone, 7]} />

      {/* ==== SCENIC VIEWPOINT TERRACE ==== */}
      <group position={[-1.45, 0.24, 1.98]} rotation={[0, 0.18, 0]} name="ghat-viewpoint">
        {/* Raised stone deck */}
        <mesh position={[0, 0.06, 0]} scale={[2.35, 0.14, 1.25]} geometry={boxGeo} material={mats.stone} />
        <lineSegments position={[0, 0.06, 0]} scale={[2.35, 0.14, 1.25]} geometry={boxEdges} material={edgeMat} />
        {/* Wooden lookout railing */}
        {[-0.95, 0, 0.95].map((rx) => (
          <mesh key={rx} position={[rx, 0.42, 0.54]} scale={[0.08, 0.62, 0.08]} geometry={boxGeo} material={mats.wood} />
        ))}
        <mesh position={[0, 0.72, 0.54]} scale={[2.1, 0.08, 0.09]} geometry={boxGeo} material={mats.wood} />
        {/* Stone bench */}
        <mesh position={[-0.38, 0.24, -0.15]} scale={[0.88, 0.16, 0.34]} geometry={boxGeo} material={mats.stone} />
        {/* Warm viewpoint lantern post */}
        <group position={[0.92, 0.12, -0.25]}>
          <mesh position={[0, 0.65, 0]} scale={[0.08, 1.3, 0.08]} geometry={cylGeo} material={mats.bikeDark} />
          <mesh position={[0, 1.34, 0]} scale={[0.26, 0.26, 0.26]} geometry={tinyBulbGeo} material={mats.lanternBulb} />
          <mesh position={[0, 1.34, 0.05]} scale={[1.4, 1.4, 1]} geometry={planeGeo} material={mats.moonHalo} />
        </group>
      </group>

      {/* ==== ORIGINAL GREEN SPORTS BIKE (NO LOGOS) ON THE GHAT ROAD ==== */}
      <group position={[0.72, 0.44, 0.95]} rotation={[0, -1.35, 0]} scale={0.95} name="ghat-night-bike">
        <mesh position={[0, 0.26, 0]} scale={[0.38, 0.34, 1.15]} geometry={boxGeo} material={mats.bikeGreen} />
        <mesh position={[0, 0.42, 0.22]} scale={[0.36, 0.24, 0.45]} geometry={boxGeo} material={mats.bikeGreen} />
        <mesh position={[0, 0.16, 0.48]} rotation={[0, 0, Math.PI / 2]} scale={[0.38, 0.14, 0.38]} geometry={cylGeo} material={mats.stone} />
        <mesh position={[0, 0.16, -0.48]} rotation={[0, 0, Math.PI / 2]} scale={[0.38, 0.14, 0.38]} geometry={cylGeo} material={mats.stone} />
        {/* Helmeted rider silhouette */}
        <mesh position={[0, 0.66, -0.04]} rotation={[0.35, 0, 0]} scale={[0.34, 0.46, 0.26]} geometry={boxGeo} material={mats.bikeDark} />
        <mesh position={[0, 0.96, 0.08]} scale={[0.3, 0.3, 0.3]} geometry={tinyBulbGeo} material={mats.cream} />
        {/* Sweeping warm headlight beam */}
        <mesh position={[0, 0.24, 1.62]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.58, 2.25, 14, 1, true]} />
          <meshBasicMaterial ref={headBeamRef} color="#FFF0B5" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>

      {/* Instanced low bushes */}
      <instancedMesh ref={bushesRef} args={[bushGeo, mats.bush, 8]} />
    </group>
  );
});
