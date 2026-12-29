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

/** Painted flag texture reading "What's next" at the top of the hill. */
function makeWhatsNextFlagTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F7C843';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#15110F';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, c.width - 14, c.height - 14);
  ctx.fillStyle = '#15110F';
  ctx.font = 'bold 74px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("What's next", c.width / 2, c.height / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Hill surface height helper so road, stops, lamps, and summit flag sit flush on the terrain. */
function hillHeight(x: number, z: number): number {
  const climb = THREE.MathUtils.clamp((x + 4.4) / 8.8, 0, 1);
  const ridge = Math.exp(-Math.pow((z + 0.6) / 4.2, 2)) * 0.65;
  return 0.14 + climb * 3.15 + ridge * climb;
}

/** Strictly increasing monotone curve slowing smoothly near each of the 3 education stops. */
export function journeyHillCurve(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  // 3 stops at u ≈ 0.16, 0.50, 0.84; derivative stays strictly positive
  return x - Math.sin(x * Math.PI * 6) * 0.015;
}

const STOP_U = [0.16, 0.5, 0.84];

interface JourneyHillIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  activeStop: number;
  journeyProgressRef: React.MutableRefObject<number>;
}

/**
 * Journey hill diorama (EDUCATION ONLY — 3 stops):
 *   1. Class X (2020-21, 84%) — school & flag
 *   2. Class XII (2022-23, 91.6%) — college block & books
 *   3. B.Tech AI & ML, Panimalar (2023-27, CGPA 8.86/10) — campus gate, laptop & graduation cap
 * Plus 3 progressive roadside lamps, tiny green bike climbing the hill, and "What's next" summit flag.
 */
export const JourneyHillIsland = memo(function JourneyHillIsland({
  position,
  isMobile,
  activeStop,
  journeyProgressRef,
}: JourneyHillIslandProps) {
  const bikeRef = useRef<THREE.Group>(null);
  const flagRef = useRef<THREE.Mesh>(null);
  const schoolFlagRef = useRef<THREE.Mesh>(null);
  const tasselRef = useRef<THREE.Mesh>(null);
  const lampBulbRefs = useRef<Array<THREE.Mesh | null>>([]);
  const lampGlowRefs = useRef<Array<THREE.Mesh | null>>([]);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const nextFlagTex = useMemo(() => makeWhatsNextFlagTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(6.3, 1.95, 19.3, isMobile ? 24 : 36), [isMobile]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  // Build sloped winding hill terrain + CatmullRom uphill road spline
  const { hillGeo, roadCurve, roadGeo, stopCoords } = useMemo(() => {
    const hg = new THREE.BoxGeometry(10.8, 3.6, 7.0, 14, 1, 8);
    const pos = hg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      if (vy > 0) {
        const edgeFade = Math.max(0.15, 1 - Math.pow(vz / 4.2, 2) * 0.55);
        pos.setY(i, hillHeight(vx, vz) * edgeFade);
      } else {
        pos.setY(i, -0.08);
      }
    }
    hg.computeVertexNormals();

    // Winding uphill road climbing past all 3 education stops
    const pts: THREE.Vector3[] = [
      new THREE.Vector3(-4.2, hillHeight(-4.2, 1.95) + 0.08, 1.95),
      new THREE.Vector3(-2.6, hillHeight(-2.6, 1.25) + 0.08, 1.25),
      new THREE.Vector3(-1.1, hillHeight(-1.1, 0.25) + 0.08, 0.25),
      new THREE.Vector3(0.4, hillHeight(0.4, -0.35) + 0.08, -0.35),
      new THREE.Vector3(2.0, hillHeight(2.0, 0.55) + 0.08, 0.55),
      new THREE.Vector3(3.45, hillHeight(3.45, -0.35) + 0.08, -0.35),
      new THREE.Vector3(4.35, hillHeight(4.35, -0.95) + 0.08, -0.95),
    ];
    const rc = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.45);

    const segs = 64;
    const hw = 0.36;
    const rPos: number[] = [];
    const rIdx: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= segs; i++) {
      const p = rc.getPointAt(i / segs);
      const t = rc.getTangentAt(i / segs).normalize();
      const right = new THREE.Vector3().crossVectors(t, up).normalize();
      const l = p.clone().addScaledVector(right, -hw);
      const r = p.clone().addScaledVector(right, hw);
      rPos.push(l.x, l.y, l.z, r.x, r.y, r.z);
      if (i < segs) {
        const a = i * 2;
        rIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    rg.setIndex(rIdx);
    rg.computeVertexNormals();

    const sc = STOP_U.map((u) => {
      const p = rc.getPointAt(u);
      return [p.x, p.y, p.z] as [number, number, number];
    });

    return { hillGeo: hg, roadCurve: rc, roadGeo: rg, stopCoords: sc };
  }, []);

  const mats = useMemo(() => ({
    islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#CFC0AA', gradientMap: ramp }),
    islandTop: new THREE.MeshToonMaterial({ color: '#4B5740', gradientMap: ramp }),
    hill: new THREE.MeshToonMaterial({ color: '#3E6B4B', gradientMap: ramp }),
    road: new THREE.MeshToonMaterial({ color: '#2E2825', gradientMap: ramp }),
    wall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#F0E2C8', gradientMap: ramp }),
    roof: new THREE.MeshToonMaterial({ color: PALETTE.terracotta, gradientMap: ramp }),
    teal: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    saffron: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    sun: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
    red: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
    navy: new THREE.MeshToonMaterial({ color: '#1F2B3D', gradientMap: ramp }),
    metal: new THREE.MeshToonMaterial({ color: '#2E2926', gradientMap: ramp }),
    white: new THREE.MeshToonMaterial({ color: '#EFE6D2', gradientMap: ramp }),
    winLit: new THREE.MeshBasicMaterial({ color: '#FFE39C' }),
    screen: new THREE.MeshBasicMaterial({ color: '#6CF0E2' }),
    flag: new THREE.MeshToonMaterial({ map: nextFlagTex, gradientMap: ramp, side: THREE.DoubleSide }),
    bikeGreen: new THREE.MeshToonMaterial({ color: '#46C93A', gradientMap: ramp }),
    bikeBlack: new THREE.MeshToonMaterial({ color: '#1B1817', gradientMap: ramp }),
    lampLit: new THREE.MeshBasicMaterial({ color: '#FFE694' }),
    lampOff: new THREE.MeshToonMaterial({ color: '#4E4742', gradientMap: ramp }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  }), [glowTex, nextFlagTex, plasterTex, ramp, strataTex]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      hillGeo.dispose();
      roadGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      nextFlagTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boxEdges, boxGeo, cylGeo, hillGeo, mats, nextFlagTex, planeGeo, roadGeo, sphereGeo]);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTan = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Animate tiny green bike climbing the hill smoothly from Stop 1 -> Stop 3
    if (bikeRef.current) {
      const localU = journeyHillCurve(journeyProgressRef.current);
      roadCurve.getPointAt(localU, tmpPos);
      roadCurve.getTangentAt(localU, tmpTan).normalize();
      bikeRef.current.position.set(tmpPos.x, tmpPos.y + 0.14, tmpPos.z);
      bikeRef.current.rotation.y = Math.atan2(tmpTan.x, tmpTan.z);
    }
    // Flags & tassel gently flutter
    if (flagRef.current) flagRef.current.rotation.y = Math.sin(t * 2.4) * 0.12;
    if (schoolFlagRef.current) schoolFlagRef.current.rotation.y = Math.sin(t * 3.1) * 0.18;
    if (tasselRef.current) tasselRef.current.rotation.z = Math.sin(t * 2.7) * 0.16;
    // Passed lamps glow warmly
    lampBulbRefs.current.forEach((bulb, i) => {
      if (!bulb) return;
      const lit = i <= activeStop;
      bulb.material = lit ? mats.lampLit : mats.lampOff;
      const glow = lampGlowRefs.current[i];
      if (glow) glow.visible = lit;
    });
  });

  // Top-of-hill summit position for "What's next" flag
  const summitX = 4.25;
  const summitZ = -1.25;
  const summitY = hillHeight(summitX, summitZ);

  return (
    <group position={position} name="island-journey-hill">
      {/* Contact shadow & rock-strata round island base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, 0]} scale={[15.5, 12.6, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.56} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
      <mesh geometry={baseGeo.sideGeo} material={inkMat} scale={[1.012, 1.012, 1.012]} />
      <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />

      {/* Sloped hill & winding uphill road */}
      <mesh geometry={hillGeo} material={mats.hill} />
      <mesh geometry={roadGeo} material={mats.road} />

      {/* ============ 3 EDUCATION MILESTONE STOP MODELS ============ */}

      {/* Stop 1 (2020-21, 84%): Class X — school with lit windows & flag */}
      <group position={[stopCoords[0][0] - 0.15, stopCoords[0][1] - 0.16, stopCoords[0][2] - 1.05]} name="stop-class-x">
        <mesh position={[0, 0.52, 0]} scale={[1.5, 1.04, 0.96]} geometry={boxGeo} material={mats.wall} />
        <lineSegments position={[0, 0.52, 0]} scale={[1.5, 1.04, 0.96]} geometry={boxEdges} material={edgeMat} />
        <mesh position={[0, 1.1, 0]} scale={[1.66, 0.16, 1.1]} geometry={boxGeo} material={mats.roof} />
        {/* Warm lit windows & door */}
        <mesh position={[-0.42, 0.62, 0.49]} scale={[0.26, 0.3, 0.04]} geometry={boxGeo} material={mats.winLit} />
        <mesh position={[0.42, 0.62, 0.49]} scale={[0.26, 0.3, 0.04]} geometry={boxGeo} material={mats.winLit} />
        <mesh position={[0, 0.32, 0.49]} scale={[0.28, 0.58, 0.05]} geometry={boxGeo} material={mats.navy} />
        {/* School flagpole & waving gold flag */}
        <mesh position={[0.92, 0.85, 0.25]} scale={[0.06, 1.65, 0.06]} geometry={cylGeo} material={mats.metal} />
        <mesh ref={schoolFlagRef} position={[1.18, 1.48, 0.25]} scale={[0.52, 0.28, 0.04]} geometry={boxGeo} material={mats.sun} />
      </group>

      {/* Stop 2 (2022-23, 91.6%): Class XII — taller college block & books */}
      <group position={[stopCoords[1][0], stopCoords[1][1] - 0.18, stopCoords[1][2] - 1.12]} name="stop-class-xii">
        <mesh position={[0, 0.68, 0]} scale={[1.68, 1.36, 1.02]} geometry={boxGeo} material={mats.wall} />
        <lineSegments position={[0, 0.68, 0]} scale={[1.68, 1.36, 1.02]} geometry={boxEdges} material={edgeMat} />
        <mesh position={[0, 1.42, 0]} scale={[1.82, 0.16, 1.16]} geometry={boxGeo} material={mats.teal} />
        {/* Upper & lower warm lit windows */}
        {[-0.48, 0, 0.48].map((wx) => (
          <mesh key={`u-${wx}`} position={[wx, 0.96, 0.52]} scale={[0.26, 0.26, 0.04]} geometry={boxGeo} material={mats.winLit} />
        ))}
        {[-0.48, 0.48].map((wx) => (
          <mesh key={`l-${wx}`} position={[wx, 0.42, 0.52]} scale={[0.26, 0.26, 0.04]} geometry={boxGeo} material={mats.winLit} />
        ))}
        <mesh position={[0, 0.3, 0.52]} scale={[0.3, 0.56, 0.05]} geometry={boxGeo} material={mats.navy} />
        {/* Stack of 3 books beside college block */}
        <mesh position={[1.12, 0.12, 0.25]} scale={[0.56, 0.15, 0.4]} geometry={boxGeo} material={mats.red} />
        <mesh position={[1.12, 0.27, 0.25]} scale={[0.5, 0.15, 0.36]} geometry={boxGeo} material={mats.sun} />
        <mesh position={[1.12, 0.42, 0.25]} scale={[0.46, 0.14, 0.34]} geometry={boxGeo} material={mats.teal} />
      </group>

      {/* Stop 3 (2023-27, CGPA 8.86/10): B.Tech AI & ML — campus gate, laptop & graduation cap */}
      <group position={[stopCoords[2][0] - 0.35, stopCoords[2][1] - 0.2, stopCoords[2][2] - 1.12]} name="stop-btech">
        {/* Campus gate */}
        <mesh position={[-0.78, 0.72, 0]} scale={[0.26, 1.44, 0.26]} geometry={boxGeo} material={mats.saffron} />
        <mesh position={[0.78, 0.72, 0]} scale={[0.26, 1.44, 0.26]} geometry={boxGeo} material={mats.saffron} />
        <mesh position={[0, 1.5, 0]} scale={[2.0, 0.3, 0.34]} geometry={boxGeo} material={mats.teal} />
        <lineSegments position={[0, 1.5, 0]} scale={[2.0, 0.3, 0.34]} geometry={boxEdges} material={edgeMat} />

        {/* Glowing miniature laptop in front of gate */}
        <group position={[-0.25, 0.06, 0.28]}>
          <mesh position={[0, 0.05, 0.2]} scale={[0.78, 0.09, 0.52]} geometry={boxGeo} material={mats.metal} />
          <mesh position={[0, 0.36, -0.02]} rotation={[-0.22, 0, 0]} scale={[0.76, 0.56, 0.05]} geometry={boxGeo} material={mats.metal} />
          <mesh position={[0, 0.36, 0.02]} rotation={[-0.22, 0, 0]} scale={[0.64, 0.42, 1]} geometry={planeGeo} material={mats.screen} />
        </group>

        {/* Graduation cap (mortarboard + gold button + dangling tassel) */}
        <group position={[0.72, 0.3, 0.34]} rotation={[0.06, -0.35, -0.08]} name="graduation-cap">
          {/* Skullcap base */}
          <mesh position={[0, 0, 0]} scale={[0.48, 0.28, 0.48]} geometry={cylGeo} material={mats.navy} />
          {/* Flat mortarboard diamond */}
          <mesh position={[0, 0.18, 0]} rotation={[0, Math.PI / 4, 0]} scale={[0.76, 0.07, 0.76]} geometry={boxGeo} material={mats.navy} />
          <lineSegments position={[0, 0.18, 0]} rotation={[0, Math.PI / 4, 0]} scale={[0.76, 0.07, 0.76]} geometry={boxEdges} material={edgeMat} />
          {/* Gold top button & swinging tassel */}
          <mesh position={[0, 0.23, 0]} scale={[0.1, 0.06, 0.1]} geometry={cylGeo} material={mats.sun} />
          <mesh ref={tasselRef} position={[0.24, 0.02, 0.22]} scale={[0.05, 0.32, 0.05]} geometry={cylGeo} material={mats.sun} />
        </group>
      </group>

      {/* ============ 3 ROADSIDE MILESTONE LAMPS (LIGHT UP AS PASSED) ============ */}
      {stopCoords.map(([sx, sy, sz], i) => (
        <group key={i} position={[sx + 0.5, sy, sz + 0.45]} name={`journey-lamp-${i}`}>
          <mesh position={[0, 0.46, 0]} scale={[0.07, 0.92, 0.07]} geometry={cylGeo} material={mats.metal} />
          <mesh
            ref={(el) => { lampBulbRefs.current[i] = el; }}
            position={[0, 0.98, 0]}
            scale={[0.24, 0.24, 0.24]}
            geometry={sphereGeo}
            material={i <= activeStop ? mats.lampLit : mats.lampOff}
          />
          <mesh
            ref={(el) => { lampGlowRefs.current[i] = el; }}
            position={[0, 0.98, 0]}
            scale={[0.98, 0.98, 1]}
            geometry={planeGeo}
            material={mats.glow}
            visible={i <= activeStop}
          />
        </group>
      ))}

      {/* ============ TOP OF HILL FLAG: "What's next" ============ */}
      <group position={[summitX, summitY, summitZ]} name="journey-summit-flag">
        <mesh position={[0, 1.0, 0]} scale={[0.08, 2.0, 0.08]} geometry={cylGeo} material={mats.metal} />
        <mesh
          ref={flagRef}
          position={[0.76, 1.62, 0]}
          scale={[1.48, 0.56, 1]}
          geometry={planeGeo}
          material={mats.flag}
        />
      </group>

      {/* ============ TINY GREEN BIKE CLIMBING THE HILL ============ */}
      <group ref={bikeRef} scale={0.62} name="journey-hill-bike">
        <mesh position={[0, 0.24, 0]} scale={[0.3, 0.28, 0.82]} geometry={boxGeo} material={mats.bikeGreen} />
        <mesh position={[0, 0.14, 0.34]} rotation={[0, 0, Math.PI / 2]} scale={[0.24, 0.1, 0.24]} geometry={cylGeo} material={mats.bikeBlack} />
        <mesh position={[0, 0.14, -0.34]} rotation={[0, 0, Math.PI / 2]} scale={[0.24, 0.1, 0.24]} geometry={cylGeo} material={mats.bikeBlack} />
        <mesh position={[0, 0.52, -0.04]} scale={[0.26, 0.26, 0.26]} geometry={sphereGeo} material={mats.white} />
      </group>
    </group>
  );
});
