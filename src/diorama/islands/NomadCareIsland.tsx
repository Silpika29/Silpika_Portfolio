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

function buildGableRoofGeo(w = 2.35, h = 0.78, d = 1.75): THREE.BufferGeometry {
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

/** Builds a clean painted awning canvas texture (teal & cream stripes). */
function makeAwningTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3E8C84' : '#EFE6D2';
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface NomadCareIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  /** Skip redundant round base & bottom shadow when mounted flush inside Project City */
  embedded?: boolean;
  /** Lightweight detail mode when not the focused area (keeps Project City < 150 draw calls) */
  simplified?: boolean;
}

const PALM_SPOTS: Array<{ x: number; z: number; h: number; lean: number; rot: number }> = [
  { x: -3.55, z: 0.75, h: 2.35, lean: 0.22, rot: 0.4 },
  { x: 3.55, z: -0.25, h: 2.15, lean: -0.18, rot: 2.1 },
  { x: -0.25, z: -2.55, h: 2.5, lean: 0.16, rot: 4.0 },
];

export const NomadCareIsland = memo(function NomadCareIsland({
  position,
  isMobile,
  embedded = false,
  simplified = false,
}: NomadCareIslandProps) {
  const planeGroupRef = useRef<THREE.Group>(null);
  const wingLightLRef = useRef<THREE.Mesh>(null);
  const wingLightRRef = useRef<THREE.Mesh>(null);
  const phoneRingRef = useRef<THREE.Mesh>(null);
  const frondInstRef = useRef<THREE.InstancedMesh>(null);
  const trunkInstRef = useRef<THREE.InstancedMesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const awningTex = useMemo(() => makeAwningTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.2, 1.85, 4.9, isMobile ? 24 : 34), [isMobile]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 8), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.32, 0.032, 6, 18), []);
  const roofGeo = useMemo(() => buildGableRoofGeo(2.55, 0.85, 1.85), []);
  const frondGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(0.28, 0.04, 1.15);
    g.translate(0, 0, 0.58);
    return g;
  }, []);

  const activePalms = useMemo(() => (isMobile ? PALM_SPOTS.slice(0, 2) : PALM_SPOTS), [isMobile]);

  const mats = useMemo(() => ({
    islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#CFC2B0', gradientMap: ramp }),
    islandTop: new THREE.MeshToonMaterial({ color: '#39575C', gradientMap: ramp }),
    walkway: new THREE.MeshToonMaterial({ color: '#6E6459', gradientMap: ramp }),
    guestWall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#E2C59B', gradientMap: ramp }),
    guestRoof: new THREE.MeshToonMaterial({ color: PALETTE.terracotta, gradientMap: ramp }),
    clinicWall: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.cream, gradientMap: ramp }),
    clinicTrim: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    clinicRoof: new THREE.MeshToonMaterial({ color: '#2F6863', gradientMap: ramp }),
    medRed: new THREE.MeshBasicMaterial({ color: PALETTE.red }),
    pharmWall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#EFE6D2', gradientMap: ramp }),
    pharmAwning: new THREE.MeshToonMaterial({ map: awningTex, gradientMap: ramp }),
    pharmCross: new THREE.MeshBasicMaterial({ color: '#45B7A6' }),
    wood: new THREE.MeshToonMaterial({ color: '#654029', gradientMap: ramp }),
    metal: new THREE.MeshToonMaterial({ color: '#2C2623', gradientMap: ramp }),
    lampBulb: new THREE.MeshBasicMaterial({ color: '#FFE699' }),
    winGlow: new THREE.MeshBasicMaterial({ color: '#FFD973' }),
    phoneGlow: new THREE.MeshBasicMaterial({ color: '#9FF2EA' }),
    jacket: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    pants: new THREE.MeshToonMaterial({ color: '#2D2826', gradientMap: ramp }),
    pack: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    suitcase: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
    skin: new THREE.MeshToonMaterial({ color: '#C68B62', gradientMap: ramp }),
    hair: new THREE.MeshToonMaterial({ color: '#261C18', gradientMap: ramp }),
    trunk: new THREE.MeshToonMaterial({ color: '#7A5638', gradientMap: ramp }),
    frond: new THREE.MeshToonMaterial({ color: '#3E8C6E', gradientMap: ramp }),
    planeBody: new THREE.MeshToonMaterial({ color: PALETTE.cream, gradientMap: ramp }),
    planeAccent: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    planeWing: new THREE.MeshToonMaterial({ color: '#D9D0BE', gradientMap: ramp }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    ring: new THREE.MeshBasicMaterial({
      color: '#7CE8DE',
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  }), [awningTex, glowTex, plasterTex, ramp, strataTex]);

  // Populate instanced palm trunks (3 segments each) & arching fronds (6 per palm) = 2 draw calls total!
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const segs = 3;
    const frondsPerPalm = 6;
    if (trunkInstRef.current) {
      let ti = 0;
      activePalms.forEach((p) => {
        for (let s = 0; s < segs; s++) {
          const frac = (s + 0.5) / segs;
          const xOff = Math.sin(p.rot) * p.lean * frac * frac;
          const zOff = Math.cos(p.rot) * p.lean * frac * frac;
          dummy.position.set(p.x + xOff, 0.08 + frac * p.h, p.z + zOff);
          dummy.rotation.set(Math.cos(p.rot) * p.lean * frac * 0.55, 0, -Math.sin(p.rot) * p.lean * frac * 0.55);
          const r = 0.2 - frac * 0.07;
          dummy.scale.set(r, p.h / segs + 0.08, r);
          dummy.updateMatrix();
          trunkInstRef.current!.setMatrixAt(ti++, dummy.matrix);
        }
      });
      trunkInstRef.current.instanceMatrix.needsUpdate = true;
    }
    if (frondInstRef.current) {
      let fi = 0;
      activePalms.forEach((p) => {
        const tx = p.x + Math.sin(p.rot) * p.lean;
        const tz = p.z + Math.cos(p.rot) * p.lean;
        const ty = 0.08 + p.h;
        for (let f = 0; f < frondsPerPalm; f++) {
          const ang = (f / frondsPerPalm) * Math.PI * 2 + p.rot * 0.5;
          dummy.position.set(tx, ty, tz);
          dummy.rotation.set(0.32 + (f % 2) * 0.12, ang, 0);
          dummy.scale.set(1, 1, 0.92 + (f % 2) * 0.18);
          dummy.updateMatrix();
          frondInstRef.current!.setMatrixAt(fi++, dummy.matrix);
        }
      });
      frondInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [activePalms]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      ringGeo.dispose();
      roofGeo.dispose();
      frondGeo.dispose();
      awningTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [awningTex, baseGeo, boxEdges, boxGeo, cylGeo, frondGeo, mats, planeGeo, ringGeo, roofGeo, sphereGeo]);

  useFrame((state) => {
    if (simplified) return;
    const t = state.clock.elapsedTime;

    // Circling miniature airplane overhead with gentle bank angle (kept inside eye-level frame)
    if (planeGroupRef.current) {
      const a = t * 0.52;
      const rx = 2.95;
      const rz = 1.85;
      const x = Math.cos(a) * rx;
      const z = Math.sin(a) * rz;
      const y = 3.38 + Math.sin(a * 2) * 0.14;
      planeGroupRef.current.position.set(x, y, z);
      // Tangent heading & gentle inward banking roll
      const vx = -Math.sin(a) * rx;
      const vz = Math.cos(a) * rz;
      planeGroupRef.current.rotation.set(0, Math.atan2(vx, vz), 0.24);
    }

    // Soft nav-light blink on airplane wings
    const blink = Math.sin(t * 7.2) > 0.35;
    if (wingLightLRef.current) {
      (wingLightLRef.current.material as THREE.MeshBasicMaterial).color.set(blink ? '#FF5B4D' : '#5E201C');
    }
    if (wingLightRRef.current) {
      (wingLightRRef.current.material as THREE.MeshBasicMaterial).color.set(blink ? '#5CE0B8' : '#1E4D3F');
    }

    // Subtle expanding phone signal ring near traveller
    if (phoneRingRef.current) {
      const cyc = (t * 0.65) % 1;
      const sc = 0.45 + cyc * 1.9;
      phoneRingRef.current.scale.set(sc, sc, sc);
      (phoneRingRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - cyc) * 0.68;
    }
  });

  return (
    <group position={position} name="island-nomadcare-finished">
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

      {/* Courtyard walkway */}
      {!simplified && (
        <>
          <mesh position={[0.1, 0.05, 0.55]} scale={[6.0, 0.08, 1.5]} geometry={boxGeo} material={mats.walkway} />
          <mesh position={[-1.4, 0.05, -0.35]} scale={[1.5, 0.08, 2.2]} geometry={boxGeo} material={mats.walkway} />
        </>
      )}

      {/* ============ GUEST HOUSE WITH LIT WINDOWS ============ */}
      <group position={[-2.05, 0.08, -1.25]} name="nomad-guest-house">
        <mesh position={[0, 0.92, 0]} scale={[2.25, 1.84, 1.58]} geometry={boxGeo} material={mats.guestWall} />
        {!simplified && <lineSegments position={[0, 0.92, 0]} scale={[2.25, 1.84, 1.58]} geometry={boxEdges} material={edgeMat} />}
        <mesh position={[0, 1.84, 0]} geometry={roofGeo} material={mats.guestRoof} />
        {!simplified && (
          <>
            <mesh position={[0, 1.84, 0]} scale={[1.03, 1.03, 1.03]} geometry={roofGeo} material={inkMat} />
            <mesh position={[0, 0.45, 0.8]} scale={[0.44, 0.84, 0.05]} geometry={boxGeo} material={mats.wood} />
            <mesh position={[-0.68, 0.72, 0.8]} scale={[0.38, 0.36, 0.05]} geometry={boxGeo} material={mats.winGlow} />
            <mesh position={[0.68, 0.72, 0.8]} scale={[0.38, 0.36, 0.05]} geometry={boxGeo} material={mats.winGlow} />
            <mesh position={[0, 1.38, 0.8]} scale={[0.52, 0.34, 0.05]} geometry={boxGeo} material={mats.winGlow} />
          </>
        )}
      </group>

      {/* ============ CLINIC WITH BOLD RED MEDICAL CROSS ============ */}
      <group position={[1.55, 0.08, -1.25]} name="nomad-clinic">
        {!simplified && <mesh position={[0, 0.12, 0]} scale={[2.65, 0.24, 2.0]} geometry={boxGeo} material={mats.walkway} />}
        <mesh position={[0, 1.05, 0]} scale={[2.45, 1.65, 1.72]} geometry={boxGeo} material={mats.clinicWall} />
        {!simplified && (
          <>
            <lineSegments position={[0, 1.05, 0]} scale={[2.45, 1.65, 1.72]} geometry={boxEdges} material={edgeMat} />
            <mesh position={[0, 0.42, 0.87]} scale={[2.46, 0.24, 0.04]} geometry={boxGeo} material={mats.clinicTrim} />
            <mesh position={[0, 0.65, 0.87]} scale={[0.6, 0.82, 0.05]} geometry={boxGeo} material={mats.phoneGlow} />
            <mesh position={[-0.78, 0.92, 0.87]} scale={[0.42, 0.36, 0.05]} geometry={boxGeo} material={mats.winGlow} />
            <mesh position={[0.78, 0.92, 0.87]} scale={[0.42, 0.36, 0.05]} geometry={boxGeo} material={mats.winGlow} />
          </>
        )}
        <mesh position={[0, 1.92, 0]} scale={[2.62, 0.18, 1.88]} geometry={boxGeo} material={mats.clinicRoof} />
        {/* Prominent 3D medical cross on front roof parapet */}
        <group position={[0, 2.38, 0.86]}>
          <mesh scale={[0.72, 0.22, 0.14]} geometry={boxGeo} material={mats.medRed} />
          <mesh scale={[0.22, 0.72, 0.14]} geometry={boxGeo} material={mats.medRed} />
        </group>
      </group>

      {/* ============ PHARMACY WITH STRIPED AWNING & GREEN CROSS ============ */}
      <group position={[2.05, 0.08, 1.35]} rotation={[0, -0.2, 0]} name="nomad-pharmacy">
        <mesh position={[0, 0.68, 0]} scale={[1.85, 1.36, 1.35]} geometry={boxGeo} material={mats.pharmWall} />
        {!simplified && (
          <>
            <lineSegments position={[0, 0.68, 0]} scale={[1.85, 1.36, 1.35]} geometry={boxEdges} material={edgeMat} />
            <mesh position={[0, 0.98, 0.82]} rotation={[0.42, 0, 0]} scale={[1.92, 0.08, 0.62]} geometry={boxGeo} material={mats.pharmAwning} />
            <mesh position={[0, 0.52, 0.69]} scale={[1.18, 0.58, 0.05]} geometry={boxGeo} material={mats.winGlow} />
            <group position={[0.68, 1.72, 0.66]}>
              <mesh scale={[0.42, 0.13, 0.08]} geometry={boxGeo} material={mats.pharmCross} />
              <mesh scale={[0.13, 0.42, 0.08]} geometry={boxGeo} material={mats.pharmCross} />
            </group>
          </>
        )}
        <mesh position={[0, 1.4, 0]} scale={[1.98, 0.14, 1.48]} geometry={boxGeo} material={mats.clinicTrim} />
      </group>

      {/* ============ TRAVELLER WITH SUITCASE & GLOWING PHONE ============ */}
      <group position={[-0.65, 0.08, 1.55]} rotation={[0, 0.25, 0]} name="nomad-traveller">
        {!simplified && (
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={[1.6, 1.4, 1]} geometry={planeGeo} material={mats.glow} />
            <mesh position={[-0.1, 0.24, 0]} scale={[0.13, 0.46, 0.13]} geometry={boxGeo} material={mats.pants} />
            <mesh position={[0.1, 0.24, 0]} scale={[0.13, 0.46, 0.13]} geometry={boxGeo} material={mats.pants} />
            <mesh position={[0, 0.72, -0.2]} scale={[0.32, 0.44, 0.18]} geometry={boxGeo} material={mats.pack} />
            <mesh position={[0, 1.2, -0.04]} scale={[0.32, 0.18, 0.32]} geometry={sphereGeo} material={mats.hair} />
            <mesh position={[0.24, 0.78, 0.16]} rotation={[0.75, 0, -0.25]} scale={[0.09, 0.36, 0.09]} geometry={cylGeo} material={mats.jacket} />
            <group position={[0.32, 0.94, 0.34]}>
              <mesh scale={[0.11, 0.19, 0.035]} geometry={boxGeo} material={mats.phoneGlow} />
              <mesh ref={phoneRingRef} position={[0, 0.04, 0.04]} geometry={ringGeo} material={mats.ring} />
            </group>
          </>
        )}
        <mesh position={[0, 0.68, 0]} scale={[0.38, 0.52, 0.26]} geometry={boxGeo} material={mats.jacket} />
        <mesh position={[0, 1.12, 0]} scale={[0.28, 0.28, 0.28]} geometry={sphereGeo} material={mats.skin} />
        {/* Rolling red suitcase beside traveller */}
        <group position={[-0.48, 0, 0.05]}>
          <mesh position={[0, 0.32, 0]} scale={[0.42, 0.56, 0.24]} geometry={boxGeo} material={mats.suitcase} />
          {!simplified && (
            <>
              <lineSegments position={[0, 0.32, 0]} scale={[0.42, 0.56, 0.24]} geometry={boxEdges} material={edgeMat} />
              <mesh position={[0, 0.68, 0]} scale={[0.05, 0.26, 0.05]} geometry={cylGeo} material={mats.metal} />
              <mesh position={[0, 0.81, 0]} scale={[0.22, 0.05, 0.06]} geometry={boxGeo} material={mats.metal} />
            </>
          )}
        </group>
      </group>

      {/* ============ INSTANCED PALM TREES (TRUNKS + FRONDS = 2 DRAW CALLS) ============ */}
      <instancedMesh ref={trunkInstRef} args={[cylGeo, mats.trunk, activePalms.length * 3]} />
      <instancedMesh ref={frondInstRef} args={[frondGeo, mats.frond, activePalms.length * 6]} />

      {/* ============ STREET LAMPS ============ */}
      {!simplified && [
        [-2.25, 1.35],
        [0.45, 0.35],
      ].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0.08, lz]}>
          <mesh position={[0, 0.85, 0]} scale={[0.07, 1.7, 0.07]} geometry={cylGeo} material={mats.metal} />
          <mesh position={[0, 1.76, 0]} scale={[0.24, 0.24, 0.24]} geometry={sphereGeo} material={mats.lampBulb} />
          <mesh position={[0, 1.76, 0]} scale={[0.92, 0.92, 1]} geometry={planeGeo} material={mats.glow} />
        </group>
      ))}

      {/* ============ CIRCLING AIRPLANE OVERHEAD ============ */}
      {!simplified && (
        <group ref={planeGroupRef} position={[2.25, 3.38, 0.25]} name="nomad-airplane">
          {/* Fuselage */}
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.3, 1.65, 0.3]} geometry={cylGeo} material={mats.planeBody} />
          <mesh position={[0, 0, 0.92]} scale={[0.24, 0.24, 0.36]} geometry={sphereGeo} material={mats.planeAccent} />
          {/* Main wings */}
          <mesh position={[0, -0.02, 0.08]} scale={[2.15, 0.07, 0.42]} geometry={boxGeo} material={mats.planeWing} />
          {/* Tail wings & vertical fin */}
          <mesh position={[0, 0.02, -0.72]} scale={[0.88, 0.06, 0.24]} geometry={boxGeo} material={mats.planeWing} />
          <mesh position={[0, 0.26, -0.7]} scale={[0.07, 0.48, 0.28]} geometry={boxGeo} material={mats.planeAccent} />
          {/* Blinking wingtip nav lights */}
          <mesh ref={wingLightLRef} position={[-1.08, 0.02, 0.08]} scale={[0.1, 0.1, 0.1]} geometry={sphereGeo}>
            <meshBasicMaterial color="#FF5B4D" />
          </mesh>
          <mesh ref={wingLightRRef} position={[1.08, 0.02, 0.08]} scale={[0.1, 0.1, 0.1]} geometry={sphereGeo}>
            <meshBasicMaterial color="#5CE0B8" />
          </mesh>
        </group>
      )}
    </group>
  );
});
