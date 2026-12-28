import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  PALETTE,
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

/** Mountain sliced open flat along +Z like a cake, revealing painted rock layers! */
function buildSlicedMountainGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-4.85, 0);
  shape.lineTo(-4.45, 2.25);
  shape.lineTo(-3.55, 3.65);
  shape.lineTo(-2.1, 4.55);
  shape.lineTo(0.4, 4.65);
  shape.lineTo(2.4, 4.4);
  shape.lineTo(3.95, 3.25);
  shape.lineTo(4.75, 1.55);
  shape.lineTo(4.85, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 3.15,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 2,
  });
  // Push back so the flat cut face sits neatly around z = 0.7
  geo.translate(0, 0, -2.45);
  // Normalize UVs so strata texture reads as clean horizontal rock layers
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + 5) * 0.14, 1 - Math.max(0, Math.min(1, y / 4.7)));
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

const LEVELS = [
  { y: 0.55, xMin: -3.55, xMax: 2.15 },
  { y: 1.9, xMin: -3.35, xMax: 2.15 },
  { y: 3.22, xMin: -2.65, xMax: 2.15 },
];

interface MineMindsIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  /** Skip redundant round base & bottom shadow when mounted flush inside Project City */
  embedded?: boolean;
  /** Lightweight detail mode when not the focused area (keeps Project City < 150 draw calls) */
  simplified?: boolean;
}

export const MineMindsIsland = memo(function MineMindsIsland({
  position,
  isMobile,
  embedded = false,
  simplified = false,
}: MineMindsIslandProps) {
  const liftRef = useRef<THREE.Group>(null);
  const roverRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<Array<THREE.Mesh | null>>([]);
  const minerArmRefs = useRef<Array<THREE.Mesh | null>>([]);
  const gasRefs = useRef<Array<THREE.Group | null>>([]);
  const lampInstRef = useRef<THREE.InstancedMesh>(null);
  const lampGlowInstRef = useRef<THREE.InstancedMesh>(null);
  const timberInstRef = useRef<THREE.InstancedMesh>(null);
  const sleeperInstRef = useRef<THREE.InstancedMesh>(null);
  const mastPulseRef = useRef<THREE.Mesh>(null);
  const mastBeaconRef = useRef<THREE.Mesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.35, 1.8, 9.4, isMobile ? 26 : 36), [isMobile]);
  const mountainGeo = useMemo(() => buildSlicedMountainGeo(), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const coneGeo = useMemo(() => new THREE.ConeGeometry(0.55, 1.5, 12, 1, true), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.45, 0.04, 6, 20), []);

  // Precomputed timber posts/beams, rail sleepers, and hanging lamps across the 3 tunnel levels
  const tunnelProps = useMemo(() => {
    const timbers: THREE.Matrix4[] = [];
    const sleepers: THREE.Matrix4[] = [];
    const lamps: Array<{ x: number; y: number; phase: number }> = [];
    const dummy = new THREE.Object3D();

    LEVELS.forEach((lv, li) => {
      const span = lv.xMax - lv.xMin;
      const postCount = Math.floor(span / 1.35) + 1;
      for (let i = 0; i < postCount; i++) {
        const px = lv.xMin + 0.15 + (i / Math.max(1, postCount - 1)) * (span - 0.35);
        // Left/front vertical post
        dummy.position.set(px, lv.y + 0.42, 0.72);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.11, 0.92, 0.12);
        dummy.updateMatrix();
        timbers.push(dummy.matrix.clone());
        // Horizontal overhead beam
        if (i < postCount - 1) {
          const nextX = lv.xMin + 0.15 + ((i + 1) / Math.max(1, postCount - 1)) * (span - 0.35);
          dummy.position.set((px + nextX) * 0.5, lv.y + 0.88, 0.72);
          dummy.scale.set(nextX - px + 0.16, 0.11, 0.18);
          dummy.updateMatrix();
          timbers.push(dummy.matrix.clone());

          lamps.push({ x: (px + nextX) * 0.5, y: lv.y + 0.74, phase: li * 2.1 + i * 1.3 });
        }
      }

      // Rail sleepers
      const sleeperCount = isMobile ? 9 : 14;
      for (let s = 0; s < sleeperCount; s++) {
        const sx = lv.xMin + 0.18 + (s / (sleeperCount - 1)) * (span - 0.36);
        dummy.position.set(sx, lv.y + 0.015, 0.55);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.08, 0.04, 0.48);
        dummy.updateMatrix();
        sleepers.push(dummy.matrix.clone());
      }
    });

    return { timbers, sleepers, lamps };
  }, [isMobile]);

  const mats = useMemo(() => ({
    islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#CFBFA9', gradientMap: ramp }),
    islandTop: new THREE.MeshToonMaterial({ color: '#4A392E', gradientMap: ramp }),
    mountainCut: new THREE.MeshToonMaterial({ map: strataTex, color: '#DFC7A9', gradientMap: ramp }),
    tunnelBack: new THREE.MeshBasicMaterial({ color: '#140F0C' }),
    timber: new THREE.MeshToonMaterial({ color: '#8A562F', gradientMap: ramp }),
    rail: new THREE.MeshToonMaterial({ color: '#9EA29E', gradientMap: ramp }),
    lampBulb: new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
    lampGlow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    liftCage: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    liftCable: new THREE.MeshBasicMaterial({ color: '#C8BFA8' }),
    roverBody: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
    roverAccent: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    wheel: new THREE.MeshToonMaterial({ color: '#241F1C', gradientMap: ramp }),
    beam: new THREE.MeshBasicMaterial({
      color: '#FFE691',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    minerSuit: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
    minerHelmet: new THREE.MeshToonMaterial({ color: PALETTE.cream, gradientMap: ramp }),
    minerLamp: new THREE.MeshBasicMaterial({ color: '#FFF4B8' }),
    gas: new THREE.MeshBasicMaterial({ color: '#4AD66D', transparent: true, opacity: 0.34, depthWrite: false }),
    hutWall: new THREE.MeshToonMaterial({ color: PALETTE.cream, gradientMap: ramp }),
    hutRoof: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    hutWin: new THREE.MeshBasicMaterial({ color: '#FFD970' }),
    metal: new THREE.MeshToonMaterial({ color: '#7D807C', gradientMap: ramp }),
    pulseRing: new THREE.MeshBasicMaterial({ color: '#3E8C84', transparent: true, opacity: 0.65, depthWrite: false }),
    beacon: new THREE.MeshBasicMaterial({ color: '#F7C843' }),
  }), [glowTex, ramp, strataTex]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      mountainGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      coneGeo.dispose();
      ringGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boxEdges, boxGeo, coneGeo, cylGeo, mats, mountainGeo, planeGeo, ringGeo, sphereGeo]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (timberInstRef.current) {
      tunnelProps.timbers.forEach((m, i) => timberInstRef.current!.setMatrixAt(i, m));
      timberInstRef.current.instanceMatrix.needsUpdate = true;
    }
    if (sleeperInstRef.current) {
      tunnelProps.sleepers.forEach((m, i) => sleeperInstRef.current!.setMatrixAt(i, m));
      sleeperInstRef.current.instanceMatrix.needsUpdate = true;
    }
    if (lampInstRef.current && lampGlowInstRef.current) {
      tunnelProps.lamps.forEach((l, i) => {
        dummy.position.set(l.x, l.y, 0.72);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.11);
        dummy.updateMatrix();
        lampInstRef.current!.setMatrixAt(i, dummy.matrix);
        lampInstRef.current!.setColorAt(i, new THREE.Color('#FFE69A'));

        dummy.position.set(l.x, l.y, 0.76);
        dummy.scale.set(0.68, 0.68, 1);
        dummy.updateMatrix();
        lampGlowInstRef.current!.setMatrixAt(i, dummy.matrix);
        lampGlowInstRef.current!.setColorAt(i, new THREE.Color('#F7C843'));
      });
      lampInstRef.current.instanceMatrix.needsUpdate = true;
      lampGlowInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [tunnelProps]);

  const tempCol = useMemo(() => new THREE.Color(), []);
  const lampDim = useMemo(() => new THREE.Color('#B5762B'), []);
  const lampBright = useMemo(() => new THREE.Color('#FFF0B8'), []);

  useFrame((state) => {
    if (simplified) return;
    const t = state.clock.elapsedTime;

    // 1. Moving lift rising & lowering in vertical shaft across all 3 levels
    if (liftRef.current) {
      const liftY = 1.95 + Math.sin(t * 0.65) * 1.45;
      liftRef.current.position.y = liftY;
    }

    // 2. Rover driving smoothly on middle tunnel level with 4 turning wheels
    if (roverRef.current) {
      const rx = -0.6 + Math.sin(t * 0.52) * 1.85;
      const dir = Math.cos(t * 0.52) >= 0 ? 1 : -1;
      roverRef.current.position.x = rx;
      roverRef.current.rotation.y = dir === 1 ? 0 : Math.PI;
      wheelRefs.current.forEach((w) => {
        if (w) w.rotation.z = -rx * 4.2;
      });
    }

    // 3. Miners waving helmet-lit arms
    minerArmRefs.current.forEach((arm, i) => {
      if (arm) arm.rotation.z = 2.4 + Math.sin(t * 4.4 + i * 1.7) * 0.42;
    });

    // 4. Green gas clouds drifting organically
    gasRefs.current.forEach((g, i) => {
      if (!g) return;
      g.position.x += Math.sin(t * 0.55 + i * 1.9) * 0.002;
      const s = 0.92 + Math.sin(t * 1.2 + i) * 0.12;
      g.scale.set(s * 1.25, s * 0.85, s);
    });

    // 5. Gently flickering hanging tunnel lamps
    if (lampInstRef.current && lampGlowInstRef.current) {
      tunnelProps.lamps.forEach((l, i) => {
        const flick = 0.65 + 0.35 * Math.sin(t * 5.2 + l.phase) * Math.cos(t * 2.7 + l.phase);
        tempCol.lerpColors(lampDim, lampBright, flick);
        lampInstRef.current!.setColorAt(i, tempCol);
        lampGlowInstRef.current!.setColorAt(i, tempCol);
      });
      if (lampInstRef.current.instanceColor) lampInstRef.current.instanceColor.needsUpdate = true;
      if (lampGlowInstRef.current.instanceColor) lampGlowInstRef.current.instanceColor.needsUpdate = true;
    }

    // 6. Surface signal mast pulse when telemetry arrives
    if (mastPulseRef.current) {
      const cyc = (t * 0.72) % 1;
      const sc = 0.55 + cyc * 2.6;
      mastPulseRef.current.scale.set(sc, sc, sc);
      (mastPulseRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - cyc) * 0.75;
    }
    if (mastBeaconRef.current) {
      const b = 0.5 + 0.5 * Math.sin(t * 4.8);
      (mastBeaconRef.current.material as THREE.MeshBasicMaterial).color.set(
        b > 0.55 ? '#F7C843' : '#3E8C84',
      );
    }
  });

  const minerSpots: Array<[number, number, number]> = [
    [-2.75, 0.58, 0.56],
    [1.35, 1.93, 0.56],
    [-1.75, 3.25, 0.56],
  ];

  const gasSpots: Array<[number, number, number]> = [
    [0.55, 0.98, 0.8],
    [-2.05, 2.34, 0.8],
    [0.35, 3.62, 0.8],
  ];

  return (
    <group position={position} name="island-mine-minds-finished">
      {/* Fake painted contact shadow (skipped when flush inside Project City) */}
      {!embedded && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.95, 0]} scale={[12.5, 11.5, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>
      )}

      {/* ============ ROUND LAYERED BASE (skipped when embedded in Project City) ============ */}
      {!embedded && (
        <>
          <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
          <mesh geometry={baseGeo.sideGeo} material={inkMat} scale={[1.018, 1.018, 1.018]} />
          <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />
        </>
      )}

      {/* ============ MOUNTAIN SLICED OPEN LIKE A CAKE ============ */}
      <mesh geometry={mountainGeo} material={mats.mountainCut} />
      {!simplified && (
        <mesh geometry={mountainGeo} material={inkMat} scale={[1.022, 1.022, 1.018]} position={[0, -0.02, -0.06]} />
      )}

      {/* ============ 3 RECESSED TUNNEL LEVELS + RAILS ============ */}
      {LEVELS.map((lv, idx) => {
        const w = lv.xMax - lv.xMin;
        const cx = (lv.xMin + lv.xMax) * 0.5;
        return (
          <group key={idx}>
            <mesh position={[cx, lv.y + 0.44, 0.72]} scale={[w, 0.88, 0.14]} geometry={boxGeo} material={mats.tunnelBack} />
            {!simplified && (
              <>
                <mesh position={[cx, lv.y + 0.04, 0.44]} scale={[w, 0.035, 0.04]} geometry={boxGeo} material={mats.rail} />
                <mesh position={[cx, lv.y + 0.04, 0.66]} scale={[w, 0.035, 0.04]} geometry={boxGeo} material={mats.rail} />
              </>
            )}
          </group>
        );
      })}

      {/* Instanced timber beams, posts, rail sleepers & flickering hanging lamps */}
      <instancedMesh ref={timberInstRef} args={[boxGeo, mats.timber, tunnelProps.timbers.length]} />
      <instancedMesh ref={sleeperInstRef} args={[boxGeo, mats.timber, tunnelProps.sleepers.length]} />
      <instancedMesh ref={lampInstRef} args={[sphereGeo, mats.lampBulb, tunnelProps.lamps.length]} />
      <instancedMesh ref={lampGlowInstRef} args={[planeGeo, mats.lampGlow, tunnelProps.lamps.length]} />

      {/* ============ VERTICAL LIFT SHAFT + MOVING CAGE ============ */}
      <group position={[2.68, 0, 0.65]} name="mine-lift-shaft">
        <mesh position={[0, 2.25, 0.02]} scale={[0.96, 3.85, 0.2]} geometry={boxGeo} material={mats.tunnelBack} />
        {!simplified && (
          <>
            <mesh position={[-0.44, 2.25, 0.14]} scale={[0.07, 4.15, 0.08]} geometry={boxGeo} material={mats.metal} />
            <mesh position={[0.44, 2.25, 0.14]} scale={[0.07, 4.15, 0.08]} geometry={boxGeo} material={mats.metal} />
            <mesh position={[0, 3.1, 0.14]} scale={[0.025, 3.6, 0.025]} geometry={cylGeo} material={mats.liftCable} />
            <mesh position={[-0.38, 4.7, 0.14]} scale={[0.08, 1.05, 0.08]} geometry={boxGeo} material={mats.metal} />
            <mesh position={[0.38, 4.7, 0.14]} scale={[0.08, 1.05, 0.08]} geometry={boxGeo} material={mats.metal} />
            <mesh position={[0, 5.18, 0.14]} scale={[0.92, 0.1, 0.14]} geometry={boxGeo} material={mats.liftCage} />
          </>
        )}
        {/* Moving lift cage */}
        <group ref={liftRef} position={[0, 1.9, 0.18]}>
          <mesh scale={[0.76, 0.72, 0.36]} geometry={boxGeo} material={mats.liftCage} />
          {!simplified && <lineSegments scale={[0.76, 0.72, 0.36]} geometry={boxEdges} material={edgeMat} />}
        </group>
      </group>

      {/* ============ ROVER WITH 4 TURNING WHEELS, HEADLIGHT, ANTENNA, SENSOR BOX ============ */}
      <group ref={roverRef} position={[-0.6, 1.96, 0.86]} name="mine-minds-rover">
        <mesh position={[0, 0.22, 0]} scale={[0.72, 0.24, 0.42]} geometry={boxGeo} material={mats.roverBody} />
        {!simplified && (
          <>
            <lineSegments position={[0, 0.22, 0]} scale={[0.72, 0.24, 0.42]} geometry={boxEdges} material={edgeMat} />
            <mesh position={[0.06, 0.42, 0]} scale={[0.34, 0.2, 0.28]} geometry={boxGeo} material={mats.roverAccent} />
            <lineSegments position={[0.06, 0.42, 0]} scale={[0.34, 0.2, 0.28]} geometry={boxEdges} material={edgeMat} />
            <mesh position={[-0.22, 0.56, 0]} scale={[0.025, 0.44, 0.025]} geometry={cylGeo} material={mats.metal} />
            {[
              [-0.24, 0.11, 0.22],
              [0.24, 0.11, 0.22],
              [-0.24, 0.11, -0.22],
              [0.24, 0.11, -0.22],
            ].map(([wx, wy, wz], wi) => (
              <mesh
                key={wi}
                ref={(el) => { wheelRefs.current[wi] = el; }}
                position={[wx, wy, wz]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[0.2, 0.1, 0.2]}
                geometry={cylGeo}
                material={mats.wheel}
              />
            ))}
            <mesh position={[0.38, 0.24, 0]} scale={[0.08, 0.1, 0.16]} geometry={boxGeo} material={mats.minerLamp} />
            <mesh position={[1.08, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.55, 0.92, 0.55]} geometry={coneGeo} material={mats.beam} />
          </>
        )}
      </group>

      {/* ============ 3 WAVING MINERS WITH HELMET LAMPS ============ */}
      {!simplified && minerSpots.map(([mx, my, mz], i) => (
        <group key={i} position={[mx, my, mz + 0.34]}>
          <mesh position={[0, 0.25, 0]} scale={[0.22, 0.34, 0.18]} geometry={boxGeo} material={mats.minerSuit} />
          <mesh position={[0, 0.54, 0]} scale={[0.2, 0.2, 0.2]} geometry={sphereGeo} material={mats.minerHelmet} />
          <mesh position={[0, 0.57, 0.11]} scale={[0.09, 0.09, 0.09]} geometry={sphereGeo} material={mats.minerLamp} />
          <mesh position={[0, 0.57, 0.14]} scale={[0.32, 0.32, 1]} geometry={planeGeo} material={mats.lampGlow} />
          <mesh
            ref={(el) => { minerArmRefs.current[i] = el; }}
            position={[0.14, 0.36, 0]}
            scale={[0.07, 0.28, 0.07]}
            geometry={cylGeo}
            material={mats.minerSuit}
          />
        </group>
      ))}

      {/* ============ DRIFTING GREEN GAS CLOUDS ============ */}
      {!simplified && gasSpots.map(([gx, gy, gz], i) => (
        <group key={i} ref={(el) => { gasRefs.current[i] = el; }} position={[gx, gy, gz + 0.08]}>
          <mesh geometry={sphereGeo} scale={[0.72, 0.48, 0.4]} material={mats.gas} />
          <mesh position={[0.36, -0.06, 0.05]} geometry={sphereGeo} scale={[0.48, 0.38, 0.35]} material={mats.gas} />
          <mesh position={[-0.32, 0.08, 0.05]} geometry={sphereGeo} scale={[0.45, 0.34, 0.35]} material={mats.gas} />
        </group>
      ))}

      {/* ============ SURFACE CONTROL HUT + PULSING SIGNAL MAST ============ */}
      <group position={[-0.55, 4.62, -0.25]} name="mine-surface-hut">
        <mesh position={[0, 0.48, 0]} scale={[1.65, 0.92, 1.2]} geometry={boxGeo} material={mats.hutWall} />
        {!simplified && <lineSegments position={[0, 0.48, 0]} scale={[1.65, 0.92, 1.2]} geometry={boxEdges} material={edgeMat} />}
        <mesh position={[0, 0.98, 0]} scale={[1.9, 0.16, 1.4]} geometry={boxGeo} material={mats.hutRoof} />
        {!simplified && (
          <>
            <mesh position={[-0.36, 0.52, 0.62]} scale={[0.45, 0.32, 0.05]} geometry={boxGeo} material={mats.hutWin} />
            <mesh position={[0.36, 0.52, 0.62]} scale={[0.45, 0.32, 0.05]} geometry={boxGeo} material={mats.hutWin} />
            <mesh position={[0.65, 1.75, -0.15]} scale={[0.07, 1.55, 0.07]} geometry={cylGeo} material={mats.metal} />
            <mesh ref={mastBeaconRef} position={[0.65, 2.58, -0.15]} scale={[0.2, 0.2, 0.2]} geometry={sphereGeo} material={mats.beacon} />
            <mesh ref={mastPulseRef} position={[0.65, 2.58, -0.15]} geometry={ringGeo} material={mats.pulseRing} />
          </>
        )}
      </group>
    </group>
  );
});
