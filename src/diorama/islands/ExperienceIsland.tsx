import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  PALETTE,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedGroundTexture,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
  sculptGeometry,
} from '../dioramaArt';

/** Builds a wide organic rounded-oval rock-strata island holding BOTH NARL (left) & BA (right). */
function buildExperienceBase(rx = 10.6, rz = 4.6, depth = 2.4): {
  sideGeo: THREE.BufferGeometry;
  topGeo: THREE.BufferGeometry;
} {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.45, -depth),
    new THREE.Vector2(0.72, -depth * 0.72),
    new THREE.Vector2(0.89, -depth * 0.42),
    new THREE.Vector2(0.99, -depth * 0.12),
    new THREE.Vector2(1.01, 0),
  ];
  const sideGeo = new THREE.LatheGeometry(pts, 44);
  sideGeo.scale(rx, 1, rz);
  sculptGeometry(sideGeo, 0.024, 0.25, 11.3);

  const topGeo = new THREE.CylinderGeometry(1, 1, 0.2, 44);
  topGeo.translate(0, -0.08, 0);
  topGeo.scale(rx * 0.99, 1, rz * 0.99);
  topGeo.computeVertexNormals();
  return { sideGeo, topGeo };
}

/** Painted runway asphalt texture with center dashes, threshold keys, and skid streaks. */
function makeRunwayTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2A2726';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#EFE6D2';
  ctx.fillRect(12, 10, c.width - 24, 4);
  ctx.fillRect(12, c.height - 14, c.width - 24, 4);
  for (let k = 0; k < 5; k++) {
    const y = 20 + k * 19;
    ctx.fillRect(18, y, 30, 10);
    ctx.fillRect(c.width - 48, y, 30, 10);
  }
  ctx.fillStyle = '#F7C843';
  for (let x = 76; x < c.width - 76; x += 48) {
    ctx.fillRect(x, c.height / 2 - 3, 28, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Painted monitor texture (telemetry waveforms for NARL OR table/chart for BA). */
function makeScreenTex(kind: 'wave' | 'bars' | 'table' | 'chart'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 110;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#111A1C';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#3E8C84';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, c.width - 4, c.height - 4);

  if (kind === 'wave') {
    ctx.strokeStyle = '#F7C843';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 10; x <= 150; x += 8) {
      const y = 58 + Math.sin(x * 0.09) * 20;
      if (x === 10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#E0452F';
    ctx.beginPath();
    ctx.arc(82, 30, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'bars') {
    const vals = [34, 62, 45, 78, 52, 68];
    vals.forEach((v, i) => {
      ctx.fillStyle = i === 3 ? '#E0452F' : '#3E8C84';
      ctx.fillRect(16 + i * 22, 92 - v * 0.85, 14, v * 0.85);
    });
  } else if (kind === 'table') {
    for (let r = 0; r < 5; r++) {
      const bad = r === 1 || r === 3;
      ctx.fillStyle = bad ? 'rgba(224,69,47,0.35)' : 'rgba(239,230,210,0.12)';
      ctx.fillRect(12, 14 + r * 17, 136, 12);
      ctx.fillStyle = bad ? '#E0452F' : '#3E8C84';
      ctx.fillRect(16, 17 + r * 17, 22, 6);
    }
  } else {
    ctx.strokeStyle = '#6CE5D8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(16, 86);
    ctx.lineTo(54, 68);
    ctx.lineTo(94, 48);
    ctx.lineTo(142, 24);
    ctx.stroke();
    ctx.fillStyle = '#F7C843';
    [
      [16, 86], [54, 68], [94, 48], [142, 24],
    ].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ExperienceIslandProps {
  position: [number, number, number];
  isMobile: boolean;
}

/**
 * Unified "Experience" diorama island merging NARL (left half) + British Airways Forage (right half):
 *   - Left: rotating parabolic dish tilted skyward, 9-antenna grid with blinking tips,
 *     open-wall control room (desk, chair, 3 screens, seated figure), orbiting satellite,
 *     and upward signal rings from dish feed horn to satellite.
 *   - Right: painted runway, original airliner plane (no logos), octagonal control tower
 *     with rotating radar & beacon, dual-screen data desk, waving striped windsock.
 *   - Joined by a paved connecting road & instanced wooden/metal fence along the seam.
 */
export const ExperienceIsland = memo(function ExperienceIsland({
  position,
  isMobile: _isMobile,
}: ExperienceIslandProps) {
  const dishYawRef = useRef<THREE.Group>(null);
  const satRef = useRef<THREE.Group>(null);
  const satBlinkMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);
  const tipInstRef = useRef<THREE.InstancedMesh>(null);
  const antPoleInstRef = useRef<THREE.InstancedMesh>(null);
  const fencePostRef = useRef<THREE.InstancedMesh>(null);
  const fenceRailRef = useRef<THREE.InstancedMesh>(null);
  const beaconInstRef = useRef<THREE.InstancedMesh>(null);
  const radarBarRef = useRef<THREE.Group>(null);
  const towerBeaconRef = useRef<THREE.MeshBasicMaterial>(null);
  const sockRef = useRef<THREE.Group>(null);
  const planeRef = useRef<THREE.Group>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const groundTex = useMemo(() => getPaintedGroundTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const runwayTex = useMemo(() => makeRunwayTexture(), []);
  const scrWave = useMemo(() => makeScreenTex('wave'), []);
  const scrBars = useMemo(() => makeScreenTex('bars'), []);
  const scrTable = useMemo(() => makeScreenTex('table'), []);
  const scrChart = useMemo(() => makeScreenTex('chart'), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const islandGeo = useMemo(() => buildExperienceBase(10.6, 4.6, 2.4), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.55, 0.04, 6, 24), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const dishGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const r = (i / 10) * 1.18;
      pts.push(new THREE.Vector2(r, r * r * 0.42));
    }
    return new THREE.LatheGeometry(pts, 18);
  }, []);

  const mats = useMemo(() => ({
    rock: new THREE.MeshToonMaterial({ map: strataTex, color: '#B49A83', gradientMap: ramp }),
    ground: new THREE.MeshToonMaterial({ map: groundTex, color: '#6E7D6A', gradientMap: ramp }),
    road: new THREE.MeshToonMaterial({ color: '#2F2A26', gradientMap: ramp }),
    runway: new THREE.MeshToonMaterial({ map: runwayTex, gradientMap: ramp, color: '#FFFFFF' }),
    cream: new THREE.MeshToonMaterial({ map: plasterTex, color: '#ECE0C9', gradientMap: ramp }),
    warmWall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#CEB99D', gradientMap: ramp }),
    navy: new THREE.MeshToonMaterial({ color: '#22324A', gradientMap: ramp }),
    teal: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    saffron: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    red: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
    gold: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
    wood: new THREE.MeshToonMaterial({ color: '#6D482A', gradientMap: ramp }),
    metal: new THREE.MeshToonMaterial({ color: '#8C918E', gradientMap: ramp }),
    darkMetal: new THREE.MeshToonMaterial({ color: '#2C2B29', gradientMap: ramp }),
    dish: new THREE.MeshToonMaterial({ color: '#EAE5D9', gradientMap: ramp, side: THREE.DoubleSide }),
    solar: new THREE.MeshToonMaterial({ color: '#2C5C78', gradientMap: ramp }),
    glass: new THREE.MeshBasicMaterial({ color: '#FFE39D', transparent: true, opacity: 0.78 }),
    lampGlow: new THREE.MeshBasicMaterial({ color: '#FFF0B8' }),
    blinkRed: new THREE.MeshBasicMaterial({ color: '#E0452F' }),
    scrWave: new THREE.MeshBasicMaterial({ map: scrWave }),
    scrBars: new THREE.MeshBasicMaterial({ map: scrBars }),
    scrTable: new THREE.MeshBasicMaterial({ map: scrTable }),
    scrChart: new THREE.MeshBasicMaterial({ map: scrChart }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  }), [glowTex, groundTex, plasterTex, ramp, runwayTex, scrBars, scrChart, scrTable, scrWave, strataTex]);

  // Populate instanced NARL antenna grid, joining fence, and BA runway beacons
  useEffect(() => {
    const dummy = new THREE.Object3D();

    // 3x3 antenna grid on far-left rear of NARL half
    if (antPoleInstRef.current && tipInstRef.current) {
      let i = 0;
      for (let gx = -1; gx <= 1; gx++) {
        for (let gz = -1; gz <= 1; gz++) {
          const ax = -7.85 + gx * 0.78;
          const az = -1.25 + gz * 0.78;
          dummy.position.set(ax, 0.92, az);
          dummy.scale.set(0.055, 1.72, 0.055);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          antPoleInstRef.current.setMatrixAt(i, dummy.matrix);

          dummy.position.set(ax, 1.82, az);
          dummy.scale.setScalar(0.14);
          dummy.updateMatrix();
          tipInstRef.current.setMatrixAt(i, dummy.matrix);
          i++;
        }
      }
      antPoleInstRef.current.instanceMatrix.needsUpdate = true;
      tipInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // Center dividing fence along x ≈ 0 joining NARL & BA halves (open gap for road!)
    if (fencePostRef.current && fenceRailRef.current) {
      const posts = [
        [-0.25, -2.55], [-0.25, -1.65], [-0.25, -0.75],
        [-0.25, 1.85], [-0.25, 2.75],
      ];
      posts.forEach(([px, pz], i) => {
        dummy.position.set(px, 0.34, pz);
        dummy.scale.set(0.09, 0.68, 0.09);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        fencePostRef.current!.setMatrixAt(i, dummy.matrix);
      });
      const rails = [
        [-0.25, -1.65, 1.9],
        [-0.25, 2.3, 1.0],
      ];
      rails.forEach(([rx, rz, len], i) => {
        dummy.position.set(rx, 0.44, rz);
        dummy.scale.set(0.06, 0.08, len);
        dummy.updateMatrix();
        fenceRailRef.current!.setMatrixAt(i, dummy.matrix);
      });
      fencePostRef.current.instanceMatrix.needsUpdate = true;
      fenceRailRef.current.instanceMatrix.needsUpdate = true;
    }

    // BA runway edge beacons (10 bulbs)
    if (beaconInstRef.current) {
      let i = 0;
      for (let bx = 0; bx < 5; bx++) {
        const x = 2.0 + bx * 1.48;
        for (const z of [-1.75, -0.25]) {
          dummy.position.set(x, 0.14, z);
          dummy.scale.setScalar(0.12);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          beaconInstRef.current.setMatrixAt(i++, dummy.matrix);
        }
      }
      beaconInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useEffect(() => {
    return () => {
      islandGeo.sideGeo.dispose();
      islandGeo.topGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      ringGeo.dispose();
      planeGeo.dispose();
      dishGeo.dispose();
      runwayTex.dispose();
      scrWave.dispose();
      scrBars.dispose();
      scrTable.dispose();
      scrChart.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [boxEdges, boxGeo, cylGeo, dishGeo, islandGeo, mats, planeGeo, ringGeo, runwayTex, scrBars, scrChart, scrTable, scrWave, sphereGeo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (dishYawRef.current) {
      dishYawRef.current.rotation.y = Math.sin(t * 0.35) * 0.38;
    }
    const satX = -4.6 + Math.sin(t * 0.45) * 1.1;
    const satY = 4.65 + Math.cos(t * 0.85) * 0.14;
    if (satRef.current) {
      satRef.current.position.set(satX, satY, -0.5);
      satRef.current.rotation.set(0.16, t * 0.28, 0.08);
    }
    // Signals strictly travel UPWARD from NARL dish feed horn -> orbiting satellite
    let blink = false;
    ringRefs.current.forEach((ring, i) => {
      if (!ring) return;
      const p = (t * 0.52 + i / 3) % 1;
      ring.position.set(
        THREE.MathUtils.lerp(-5.3, satX, p),
        THREE.MathUtils.lerp(2.25, satY - 0.18, p),
        -0.55,
      );
      ring.scale.setScalar(0.5 + p * 1.55);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
      if (p > 0.88) blink = true;
    });
    if (satBlinkMatRef.current) {
      satBlinkMatRef.current.color.set(blink ? '#FFF4B8' : '#E0452F');
    }
    if (radarBarRef.current) radarBarRef.current.rotation.y = t * 1.15;
    if (towerBeaconRef.current) {
      const p = 0.5 + 0.5 * Math.sin(t * 4.2);
      towerBeaconRef.current.color.setRGB(0.88, 0.24 + p * 0.24, 0.14);
    }
    if (sockRef.current) sockRef.current.rotation.y = 0.22 + Math.sin(t * 1.4) * 0.22;
    if (planeRef.current) {
      planeRef.current.position.x = 4.45 + Math.sin(t * 0.32) * 0.16;
    }
  });

  return (
    <group position={position} name="island-experience-merged">
      {/* Ground contact shadow & wide oval rock-strata island base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.55, 0]} scale={[24, 11.5, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh geometry={islandGeo.sideGeo} material={mats.rock} />
      <mesh geometry={islandGeo.sideGeo} material={inkMat} scale={[1.008, 1.008, 1.008]} />
      <mesh geometry={islandGeo.topGeo} material={mats.ground} />

      {/* Center joining road bridging NARL (left) & BA Forage (right) */}
      <mesh position={[0, 0.08, 0.65]} rotation={[-Math.PI / 2, 0, 0]} material={mats.road}>
        <planeGeometry args={[14.2, 0.92]} />
      </mesh>
      {/* Center instanced dividing fence with open road gap */}
      <instancedMesh ref={fencePostRef} args={[boxGeo, mats.wood, 5]} />
      <instancedMesh ref={fenceRailRef} args={[boxGeo, mats.cream, 2]} />

      {/* ================================================================= */}
      {/* LEFT HALF: NARL, ISRO RADAR STATION                               */}
      {/* ================================================================= */}
      <group name="exp-narl-half">
        {/* Instanced 3x3 thin antennas + blinking red tips */}
        <instancedMesh ref={antPoleInstRef} args={[cylGeo, mats.metal, 9]} />
        <instancedMesh ref={tipInstRef} args={[sphereGeo, mats.blinkRed, 9]} />

        {/* Large parabolic dish tilted skyward */}
        <group position={[-5.3, 0.08, -0.55]}>
          <mesh position={[0, 0.24, 0]} scale={[1.3, 0.48, 1.3]} geometry={cylGeo} material={mats.metal} />
          <mesh position={[0, 0.92, 0]} scale={[0.36, 1.15, 0.36]} geometry={cylGeo} material={mats.darkMetal} />
          <group ref={dishYawRef} position={[0, 1.55, 0]}>
            <group rotation={[0.16, 0, -0.18]}>
              <mesh geometry={dishGeo} material={mats.dish} />
              <mesh geometry={dishGeo} material={inkMat} scale={[1.03, 1.03, 1.03]} />
              <mesh position={[0, 0.62, 0]} scale={[0.07, 0.88, 0.07]} geometry={cylGeo} material={mats.gold} />
              <mesh position={[0, 1.08, 0]} scale={[0.16, 0.16, 0.16]} geometry={sphereGeo} material={mats.gold} />
            </group>
          </group>
        </group>

        {/* Open-front control room: desk, chair, 3 live telemetry screens, seated figure */}
        <group position={[-2.55, 0.08, -0.35]}>
          <mesh position={[0, 0.07, 0]} scale={[3.0, 0.14, 2.25]} geometry={boxGeo} material={mats.warmWall} />
          <mesh position={[0, 1.05, -1.04]} scale={[3.0, 1.9, 0.16]} geometry={boxGeo} material={mats.cream} />
          <mesh position={[-1.42, 1.05, 0]} scale={[0.16, 1.9, 2.25]} geometry={boxGeo} material={mats.cream} />
          <mesh position={[1.42, 1.05, 0]} scale={[0.16, 1.9, 2.25]} geometry={boxGeo} material={mats.cream} />
          <mesh position={[0, 2.04, 0]} scale={[3.22, 0.18, 2.45]} geometry={boxGeo} material={mats.teal} />
          <lineSegments position={[0, 2.04, 0]} scale={[3.22, 0.18, 2.45]} geometry={boxEdges} material={edgeMat} />
          {/* 3 glowing telemetry screens */}
          <mesh position={[-0.78, 1.24, -0.92]} scale={[0.72, 0.48, 1]} geometry={planeGeo} material={mats.scrWave} />
          <mesh position={[0, 1.24, -0.92]} scale={[0.72, 0.48, 1]} geometry={planeGeo} material={mats.scrBars} />
          <mesh position={[0.78, 1.24, -0.92]} scale={[0.72, 0.48, 1]} geometry={planeGeo} material={mats.scrChart} />
          {/* Desk, chair, seated figure */}
          <mesh position={[0, 0.62, -0.5]} scale={[2.25, 0.08, 0.68]} geometry={boxGeo} material={mats.wood} />
          <mesh position={[0, 0.4, 0.25]} scale={[0.45, 0.08, 0.45]} geometry={boxGeo} material={mats.navy} />
          <mesh position={[0, 0.72, 0.18]} scale={[0.42, 0.56, 0.28]} geometry={boxGeo} material={mats.saffron} />
          <mesh position={[0, 1.15, 0.18]} scale={[0.32, 0.32, 0.32]} geometry={sphereGeo} material={mats.cream} />
        </group>

        {/* Upward signal rings (strictly dish -> satellite) */}
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => { ringRefs.current[i] = el; }}
            rotation={[Math.PI / 2, 0, 0]}
            geometry={ringGeo}
          >
            <meshBasicMaterial color={i % 2 === 0 ? '#F7C843' : '#6CE5D8'} transparent opacity={0.5} />
          </mesh>
        ))}

        {/* Orbiting satellite with solar panels */}
        <group ref={satRef} position={[-4.6, 4.65, -0.5]}>
          <mesh scale={[0.56, 0.44, 0.44]} geometry={boxGeo} material={mats.gold} />
          <mesh position={[-0.96, 0, 0]} scale={[1.22, 0.05, 0.58]} geometry={boxGeo} material={mats.solar} />
          <mesh position={[0.96, 0, 0]} scale={[1.22, 0.05, 0.58]} geometry={boxGeo} material={mats.solar} />
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshBasicMaterial ref={satBlinkMatRef} color="#E0452F" />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* RIGHT HALF: BRITISH AIRWAYS (FORAGE) RUNWAY, PLANE, TOWER & DESK  */}
      {/* ================================================================= */}
      <group name="exp-ba-half">
        {/* Painted small runway */}
        <mesh position={[4.95, 0.09, -1.0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.runway}>
          <planeGeometry args={[7.2, 1.55]} />
        </mesh>
        <instancedMesh ref={beaconInstRef} args={[sphereGeo, mats.lampGlow, 10]} />

        {/* Original low-poly airliner plane (clearly visible between tower & desk, no logos) */}
        <group ref={planeRef} position={[4.45, 0.44, -1.05]} rotation={[0, 0.18, 0]} scale={0.98}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={mats.cream}>
            <capsuleGeometry args={[0.24, 2.0, 6, 12]} />
          </mesh>
          <mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.navy}>
            <cylinderGeometry args={[0.245, 0.245, 1.9, 12]} />
          </mesh>
          <mesh position={[0, 0.03, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.saffron}>
            <cylinderGeometry args={[0.248, 0.248, 1.9, 12]} />
          </mesh>
          <mesh position={[0.04, -0.07, 0.85]} rotation={[0, -0.22, 0]} material={mats.cream}>
            <boxGeometry args={[0.65, 0.06, 1.52]} />
          </mesh>
          <mesh position={[0.04, -0.07, -0.85]} rotation={[0, 0.22, 0]} material={mats.cream}>
            <boxGeometry args={[0.65, 0.06, 1.52]} />
          </mesh>
          <mesh position={[-1.02, 0.4, 0]} rotation={[0, 0, 0.34]} material={mats.navy}>
            <boxGeometry args={[0.5, 0.78, 0.08]} />
          </mesh>
        </group>

        {/* Control tower with glowing cab, rotating radar bar & pulsing beacon */}
        <group position={[1.95, 0.08, 0.45]}>
          <mesh position={[0, 0.14, 0]} scale={[1.45, 0.28, 1.45]} geometry={cylGeo} material={mats.warmWall} />
          <mesh position={[0, 1.05, 0]} scale={[0.92, 1.65, 0.92]} geometry={cylGeo} material={mats.cream} />
          <mesh position={[0, 1.58, 0]} scale={[0.96, 0.18, 0.96]} geometry={cylGeo} material={mats.navy} />
          <mesh position={[0, 2.02, 0]} scale={[1.38, 0.18, 1.38]} geometry={cylGeo} material={mats.darkMetal} />
          <mesh position={[0, 2.38, 0]} scale={[1.28, 0.56, 1.28]} geometry={cylGeo} material={mats.glass} />
          <mesh position={[0, 2.74, 0]} scale={[1.44, 0.16, 1.44]} geometry={cylGeo} material={mats.navy} />
          <group ref={radarBarRef} position={[0, 2.94, 0]}>
            <mesh scale={[0.92, 0.12, 0.16]} geometry={boxGeo} material={mats.saffron} />
          </group>
          <mesh position={[0.42, 3.12, -0.2]} scale={[0.04, 0.65, 0.04]} geometry={cylGeo} material={mats.metal} />
          <mesh position={[0.42, 3.46, -0.2]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshBasicMaterial ref={towerBeaconRef} color="#E0452F" />
          </mesh>
        </group>

        {/* Dual-screen data desk (shifted right so plane stays 100% clear) */}
        <group position={[6.55, 0.08, 1.45]} rotation={[0, -0.22, 0]} scale={0.9}>
          <mesh position={[0, 0.62, 0]} scale={[2.0, 0.1, 0.88]} geometry={boxGeo} material={mats.wood} />
          <lineSegments position={[0, 0.62, 0]} scale={[2.0, 0.1, 0.88]} geometry={boxEdges} material={edgeMat} />
          <mesh position={[0.64, 0.32, 0]} scale={[0.48, 0.58, 0.76]} geometry={boxGeo} material={mats.teal} />
          <mesh position={[-0.44, 1.02, -0.08]} scale={[0.82, 0.52, 0.06]} geometry={boxGeo} material={mats.darkMetal} />
          <mesh position={[-0.44, 1.02, -0.04]} scale={[0.74, 0.44, 1]} geometry={planeGeo} material={mats.scrTable} />
          <mesh position={[0.44, 1.02, -0.08]} scale={[0.82, 0.52, 0.06]} geometry={boxGeo} material={mats.darkMetal} />
          <mesh position={[0.44, 1.02, -0.04]} scale={[0.74, 0.44, 1]} geometry={planeGeo} material={mats.scrChart} />
        </group>

        {/* Striped windsock */}
        <group position={[8.65, 0.08, -0.45]}>
          <mesh position={[0, 1.2, 0]} scale={[0.08, 2.35, 0.08]} geometry={cylGeo} material={mats.metal} />
          <group ref={sockRef} position={[0, 2.28, 0]}>
            {[0, 1, 2, 3].map((idx) => (
              <mesh
                key={idx}
                position={[0.14 + idx * 0.2, -idx * 0.03, 0]}
                rotation={[0, 0, -Math.PI / 2 + 0.12]}
                material={idx % 2 === 0 ? mats.red : mats.cream}
              >
                <cylinderGeometry args={[0.14 - idx * 0.02, 0.16 - idx * 0.02, 0.2, 8, 1, true]} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
});
