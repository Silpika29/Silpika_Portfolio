import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  PALETTE,
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedGroundTexture,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

/** Painted canvas texture for the runway asphalt with center dashes, threshold keys, and skid marks. */
function makeRunwayTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#2B2827';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle asphalt grain
  for (let i = 0; i < 1600; i++) {
    const x = (i * 197) % c.width;
    const y = (i * 89) % c.height;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(239,230,210,0.045)' : 'rgba(15,12,10,0.18)';
    ctx.fillRect(x, y, 4, 2);
  }

  // Painted cream side boundary lines
  ctx.fillStyle = '#EFE6D2';
  ctx.fillRect(24, 18, c.width - 48, 8);
  ctx.fillRect(24, c.height - 26, c.width - 48, 8);

  // Threshold piano keys on both ends
  for (let k = 0; k < 5; k++) {
    const y = 38 + k * 38;
    ctx.fillRect(36, y, 64, 20);
    ctx.fillRect(c.width - 100, y, 64, 20);
  }

  // Soft tire touchdown skid streaks
  ctx.fillStyle = 'rgba(12, 10, 9, 0.35)';
  ctx.fillRect(140, 96, 170, 14);
  ctx.fillRect(140, 146, 170, 14);

  // Centerline dashes
  ctx.fillStyle = '#F7C843';
  for (let x = 148; x < c.width - 148; x += 96) {
    ctx.fillRect(x, c.height / 2 - 6, 56, 12);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Painted screen texture for the data desk monitors (table + noisy/clean chart). */
function makeDataScreenTexture(mode: 'table' | 'chart'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 176;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#121B1D';
  ctx.fillRect(0, 0, c.width, c.height);

  // Top bar
  ctx.fillStyle = '#1F3A3D';
  ctx.fillRect(0, 0, c.width, 28);
  ctx.fillStyle = '#F7C843';
  ctx.fillRect(12, 10, 10, 8);
  ctx.fillStyle = '#EFE6D2';
  ctx.fillRect(30, 11, 88, 6);

  if (mode === 'table') {
    // Tabular rows with red flagged anomalies
    for (let r = 0; r < 6; r++) {
      const y = 40 + r * 21;
      const isBad = r === 1 || r === 4;
      ctx.fillStyle = isBad ? 'rgba(224,69,47,0.28)' : 'rgba(239,230,210,0.08)';
      ctx.fillRect(12, y, 232, 15);
      ctx.fillStyle = isBad ? '#E0452F' : '#3E8C84';
      ctx.fillRect(16, y + 4, 24, 7);
      ctx.fillStyle = '#EFE6D2';
      ctx.fillRect(50, y + 5, 62, 5);
      ctx.fillRect(124, y + 5, 42, 5);
      ctx.fillStyle = isBad ? '#F7C843' : '#8AD3C9';
      ctx.fillRect(184, y + 5, 48, 5);
    }
  } else {
    // Grid lines
    ctx.strokeStyle = 'rgba(239,230,210,0.12)';
    ctx.lineWidth = 1;
    for (let gy = 48; gy < 160; gy += 28) {
      ctx.beginPath();
      ctx.moveTo(16, gy);
      ctx.lineTo(240, gy);
      ctx.stroke();
    }
    // Crisp teal trend line
    ctx.strokeStyle = '#3E8C84';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const pts = [
      [22, 134], [62, 118], [102, 102], [142, 92], [182, 74], [228, 56],
    ];
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    // Highlight points + one red outlier dot
    pts.forEach(([x, y]) => {
      ctx.fillStyle = '#F7C843';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#E0452F';
    ctx.beginPath();
    ctx.arc(102, 46, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface BritishAirwaysIslandProps {
  position: [number, number, number];
  isMobile: boolean;
}

/**
 * Miniature British Airways (Forage) airfield & data desk diorama.
 * Includes: layered rock island, painted runway with beacon lights, original low-poly airliner,
 * control tower with rotating radar & glowing glass cab, windsock waving in breeze,
 * front data desk with dual screens & seated analyst, plus subtle low shrubs.
 * Zero brand logos, toon shaded with ink outlines, instanced repeated lights/foliage.
 */
export const BritishAirwaysIsland = memo(function BritishAirwaysIsland({
  position,
  isMobile,
}: BritishAirwaysIslandProps) {
  const radarBarRef = useRef<THREE.Group>(null);
  const beaconMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const planeRef = useRef<THREE.Group>(null);
  const sockRef = useRef<THREE.Group>(null);
  const sockSegRefs = useRef<Array<THREE.Mesh | null>>([]);
  const navGreenRef = useRef<THREE.MeshBasicMaterial>(null);
  const runwayBeaconsRef = useRef<THREE.InstancedMesh>(null);
  const bushesRef = useRef<THREE.InstancedMesh>(null);
  const railPostsRef = useRef<THREE.InstancedMesh>(null);

  const toonRamp = useMemo(() => getToonRamp(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const rockTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const groundTex = useMemo(() => getPaintedGroundTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const runwayTex = useMemo(() => makeRunwayTexture(), []);
  const tableScreenTex = useMemo(() => makeDataScreenTexture('table'), []);
  const chartScreenTex = useMemo(() => makeDataScreenTexture('chart'), []);

  const island = useMemo(() => buildRoundIslandGeometry(5.6, 2.35, 317, isMobile ? 28 : 40), [isMobile]);

  const mats = useMemo(() => {
    const mk = (color: string, map?: THREE.Texture) =>
      new THREE.MeshToonMaterial({ color, gradientMap: toonRamp, map });
    return {
      rock: new THREE.MeshToonMaterial({ map: rockTex, gradientMap: toonRamp, color: '#B08C6E' }),
      ground: new THREE.MeshToonMaterial({ map: groundTex, gradientMap: toonRamp, color: '#83A88F' }),
      apron: mk('#3B3633'),
      runway: new THREE.MeshToonMaterial({ map: runwayTex, gradientMap: toonRamp, color: '#FFFFFF' }),
      cream: mk(PALETTE.plasterCream, plasterTex),
      warmWall: mk('#CBB99B', plasterTex),
      navy: mk('#22324A'),
      saffron: mk(PALETTE.saffron),
      teal: mk(PALETTE.teal),
      red: mk(PALETTE.red),
      darkMetal: mk('#2C2B29'),
      metal: mk('#8D918D'),
      wood: mk('#6B4429'),
      woodDark: mk('#422918'),
      glass: new THREE.MeshBasicMaterial({ color: '#FFE39D', transparent: true, opacity: 0.78 }),
      screenTable: new THREE.MeshBasicMaterial({ map: tableScreenTex }),
      screenChart: new THREE.MeshBasicMaterial({ map: chartScreenTex }),
      lampGlow: new THREE.MeshBasicMaterial({ color: '#FFF0BA' }),
      bush: mk('#2F6E61'),
    };
  }, [chartScreenTex, groundTex, plasterTex, rockTex, runwayTex, tableScreenTex, toonRamp]);

  const bushGeo = useMemo(() => new THREE.DodecahedronGeometry(0.28, 0), []);
  const beaconGeo = useMemo(() => new THREE.SphereGeometry(0.068, 8, 8), []);
  const railPostGeo = useMemo(() => new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), []);
  const towerGlassEdges = useMemo(() => {
    const c = new THREE.CylinderGeometry(0.86, 0.68, 0.68, 8);
    const e = new THREE.EdgesGeometry(c);
    c.dispose();
    return e;
  }, []);
  const deskEdges = useMemo(() => {
    const b = new THREE.BoxGeometry(2.05, 0.1, 0.92);
    const e = new THREE.EdgesGeometry(b);
    b.dispose();
    return e;
  }, []);

  // Populate instanced runway beacons, perimeter shrubs, and tower balcony railing posts
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (runwayBeaconsRef.current) {
      let idx = 0;
      for (let i = 0; i < 6; i++) {
        const x = -3.6 + i * 1.44;
        for (const z of [-1.85, -0.05]) {
          dummy.position.set(x, 0.12, z);
          dummy.scale.setScalar(1);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          runwayBeaconsRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      runwayBeaconsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (bushesRef.current) {
      const bushCoords: Array<[number, number, number, number]> = [
        [-4.15, 0.16, 0.85, 1.0],
        [-3.75, 0.15, 1.28, 0.72],
        [-4.25, 0.18, -2.25, 1.1],
        [-3.25, 0.14, -2.55, 0.8],
        [3.65, 0.16, -2.25, 0.95],
        [4.05, 0.15, -1.78, 0.72],
        [3.92, 0.15, 0.78, 0.85],
        [-1.35, 0.13, -2.75, 0.88],
        [0.45, 0.13, -2.85, 0.72],
        [-2.75, 0.14, 1.95, 0.68],
      ];
      bushCoords.forEach(([x, y, z, s], i) => {
        dummy.position.set(x, y, z);
        dummy.scale.set(s * 1.25, s * 0.78, s);
        dummy.rotation.set(0, i * 0.8, 0);
        dummy.updateMatrix();
        bushesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bushesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (railPostsRef.current) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 0.96, 2.38, Math.sin(a) * 0.96);
        dummy.scale.setScalar(1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        railPostsRef.current.setMatrixAt(i, dummy.matrix);
      }
      railPostsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  // Dispose island-local GPU resources on unmount
  useEffect(() => {
    return () => {
      island.sideGeo.dispose();
      island.topGeo.dispose();
      bushGeo.dispose();
      beaconGeo.dispose();
      railPostGeo.dispose();
      towerGlassEdges.dispose();
      deskEdges.dispose();
      runwayTex.dispose();
      tableScreenTex.dispose();
      chartScreenTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [
    beaconGeo,
    bushGeo,
    chartScreenTex,
    deskEdges,
    island.sideGeo,
    island.topGeo,
    mats,
    railPostGeo,
    runwayTex,
    tableScreenTex,
    towerGlassEdges,
  ]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (radarBarRef.current) {
      radarBarRef.current.rotation.y = t * 1.15;
    }
    if (beaconMatRef.current) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
      beaconMatRef.current.color.setRGB(0.88, 0.25 + pulse * 0.22, 0.16);
    }
    if (navGreenRef.current) {
      const flash = Math.sin(t * 5.0) > 0.65 ? 1 : 0.45;
      navGreenRef.current.color.setRGB(0.24 * flash, 0.92 * flash, 0.55 * flash);
    }
    // Gentle idle taxi bob on the runway plane
    if (planeRef.current) {
      planeRef.current.position.x = -0.15 + Math.sin(t * 0.35) * 0.18;
      planeRef.current.position.y = 0.42 + Math.abs(Math.sin(t * 1.6)) * 0.015;
    }
    // Windsock gentle fluttering ripple
    if (sockRef.current) {
      sockRef.current.rotation.y = 0.25 + Math.sin(t * 1.1) * 0.22;
    }
    sockSegRefs.current.forEach((seg, idx) => {
      if (!seg) return;
      seg.position.y = -idx * 0.045 + Math.sin(t * 4.8 - idx * 0.9) * (0.015 + idx * 0.009);
      seg.rotation.z = Math.sin(t * 4.2 - idx * 0.8) * 0.08;
    });
  });

  return (
    <group position={position} name="british-airways-island">
      {/* Round rock-layered miniature island base */}
      <mesh geometry={island.sideGeo} material={mats.rock} />
      <mesh geometry={island.topGeo} material={mats.ground} />

      {/* Warm contact-shadow tarmac apron beneath runway & tower */}
      <mesh position={[0, 0.055, -0.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8.4, 3.6]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.42} depthWrite={false} />
      </mesh>

      {/* ==== 1. SMALL RUNWAY ==== */}
      <group position={[0, 0.06, -0.95]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={mats.runway}>
          <planeGeometry args={[8.35, 1.92]} />
        </mesh>
        {/* Slight asphalt bevel lip */}
        <mesh position={[0, -0.025, 0]} material={mats.apron}>
          <boxGeometry args={[8.48, 0.045, 2.02]} />
        </mesh>
      </group>

      {/* Instanced glowing runway edge beacons */}
      <instancedMesh ref={runwayBeaconsRef} args={[beaconGeo, mats.lampGlow, 12]} />

      {/* ==== 2. ORIGINAL MINIATURE AIRLINER (clearly visible center runway, no logos) ==== */}
      <group ref={planeRef} position={[-0.15, 0.42, -0.95]} rotation={[0, 0.14, 0]} scale={[1.1, 1.1, 1.1]}>
        {/* Contact shadow under fuselage */}
        <mesh position={[0, -0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.4, 1.6]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>

        {/* Sculpted fuselage (cream body + navy belly stripe + ink hull) */}
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.cream}>
          <capsuleGeometry args={[0.25, 2.25, 8, 16]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} scale={[1.045, 1.03, 1.045]} material={inkMat}>
          <capsuleGeometry args={[0.25, 2.25, 8, 16]} />
        </mesh>
        {/* Accent stripe along fuselage */}
        <mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.navy}>
          <cylinderGeometry args={[0.256, 0.256, 2.1, 16]} />
        </mesh>
        <mesh position={[0, 0.03, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.saffron}>
          <cylinderGeometry args={[0.258, 0.258, 2.1, 16]} />
        </mesh>

        {/* Cockpit dark curved visor */}
        <mesh position={[1.18, 0.11, 0]} rotation={[0, 0, -0.45]} material={mats.navy}>
          <boxGeometry args={[0.24, 0.12, 0.26]} />
        </mesh>

        {/* Main swept wings */}
        <mesh position={[0.05, -0.07, 0.92]} rotation={[0, -0.24, 0]} material={mats.cream}>
          <boxGeometry args={[0.72, 0.06, 1.72]} />
        </mesh>
        <mesh position={[0.05, -0.07, -0.92]} rotation={[0, 0.24, 0]} material={mats.cream}>
          <boxGeometry args={[0.72, 0.06, 1.72]} />
        </mesh>
        {/* Wingtip saffron winglets + nav lights */}
        <mesh position={[-0.18, 0.08, 1.72]} rotation={[0.2, 0, 0]} material={mats.saffron}>
          <boxGeometry args={[0.26, 0.28, 0.05]} />
        </mesh>
        <mesh position={[-0.18, 0.08, -1.72]} rotation={[-0.2, 0, 0]} material={mats.saffron}>
          <boxGeometry args={[0.26, 0.28, 0.05]} />
        </mesh>
        <mesh position={[-0.15, -0.06, 1.78]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshBasicMaterial ref={navGreenRef} color="#3EEA8C" />
        </mesh>
        <mesh position={[-0.15, -0.06, -1.78]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshBasicMaterial color="#E0452F" />
        </mesh>

        {/* Under-wing twin jet engines */}
        {[-0.64, 0.64].map((zOff, i) => (
          <group key={i} position={[0.24, -0.17, zOff]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={mats.metal}>
              <cylinderGeometry args={[0.105, 0.09, 0.44, 12]} />
            </mesh>
            <mesh position={[0.22, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.darkMetal}>
              <cylinderGeometry args={[0.08, 0.08, 0.04, 10]} />
            </mesh>
          </group>
        ))}

        {/* Tail vertical stabilizer & horizontal tailplane */}
        <mesh position={[-1.12, 0.44, 0]} rotation={[0, 0, 0.34]} material={mats.navy}>
          <boxGeometry args={[0.56, 0.84, 0.08]} />
        </mesh>
        <mesh position={[-1.12, 0.44, 0]} rotation={[0, 0, 0.34]} scale={[1.08, 1.05, 1.35]} material={inkMat}>
          <boxGeometry args={[0.56, 0.84, 0.08]} />
        </mesh>
        <mesh position={[-1.2, 0.56, 0]} rotation={[0, 0, 0.34]} material={mats.saffron}>
          <boxGeometry args={[0.2, 0.46, 0.095]} />
        </mesh>
        <mesh position={[-1.14, 0.06, 0]} material={mats.cream}>
          <boxGeometry args={[0.38, 0.05, 1.15]} />
        </mesh>

        {/* Tricycle landing gear flush on runway */}
        {[
          [0.95, -0.24, 0],
          [-0.08, -0.24, 0.34],
          [-0.08, -0.24, -0.34],
        ].map(([gx, gy, gz], i) => (
          <group key={i} position={[gx, gy, gz]}>
            <mesh material={mats.darkMetal}>
              <cylinderGeometry args={[0.025, 0.025, 0.2, 6]} />
            </mesh>
            <mesh position={[0, -0.055, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkMetal}>
              <cylinderGeometry args={[0.065, 0.065, 0.06, 10]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ==== 3. CONTROL TOWER (left-rear anchoring silhouette) ==== */}
      <group position={[-3.25, 0.06, 0.42]}>
        {/* Contact shadow */}
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.8, 2.8]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
        </mesh>
        {/* Base plinth */}
        <mesh position={[0, 0.14, 0]} material={mats.warmWall}>
          <cylinderGeometry args={[0.92, 1.05, 0.28, 8]} />
        </mesh>
        {/* Tapered concrete shaft */}
        <mesh position={[0, 1.15, 0]} material={mats.cream}>
          <cylinderGeometry args={[0.46, 0.64, 1.85, 8]} />
        </mesh>
        <mesh position={[0, 1.15, 0]} scale={[1.04, 1.01, 1.04]} material={inkMat}>
          <cylinderGeometry args={[0.46, 0.64, 1.85, 8]} />
        </mesh>
        {/* Painted accent stripe rings */}
        <mesh position={[0, 1.72, 0]} material={mats.navy}>
          <cylinderGeometry args={[0.505, 0.515, 0.18, 8]} />
        </mesh>
        <mesh position={[0, 0.85, 0]} material={mats.teal}>
          <cylinderGeometry args={[0.59, 0.6, 0.14, 8]} />
        </mesh>
        {/* Lit doorway at foot */}
        <mesh position={[0, 0.44, 0.62]} material={mats.navy}>
          <boxGeometry args={[0.28, 0.44, 0.08]} />
        </mesh>
        {/* Observation balcony collar */}
        <mesh position={[0, 2.18, 0]} material={mats.darkMetal}>
          <cylinderGeometry args={[1.0, 0.64, 0.2, 8]} />
        </mesh>
        {/* Instanced balcony railing posts */}
        <instancedMesh ref={railPostsRef} args={[railPostGeo, mats.metal, 8]} />
        {/* Balcony ring handrail */}
        <mesh position={[0, 2.52, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.metal}>
          <torusGeometry args={[0.96, 0.024, 6, 16]} />
        </mesh>
        {/* Glowing observation cab (angled octagonal glass) */}
        <mesh position={[0, 2.6, 0]} material={mats.glass}>
          <cylinderGeometry args={[0.84, 0.66, 0.66, 8]} />
        </mesh>
        <lineSegments position={[0, 2.6, 0]} geometry={towerGlassEdges} material={edgeMat} />
        {/* Warm interior glow sprite */}
        <sprite position={[0, 2.6, 0.45]} scale={[2.3, 1.5, 1]}>
          <spriteMaterial map={glowTex} transparent opacity={0.38} depthWrite={false} />
        </sprite>
        {/* Roof cap */}
        <mesh position={[0, 3.01, 0]} material={mats.navy}>
          <cylinderGeometry args={[0.94, 0.9, 0.16, 8]} />
        </mesh>
        <mesh position={[0, 3.01, 0]} scale={[1.04, 1.08, 1.04]} material={inkMat}>
          <cylinderGeometry args={[0.94, 0.9, 0.16, 8]} />
        </mesh>
        {/* Rotating roof radar bar */}
        <group ref={radarBarRef} position={[0, 3.22, 0]}>
          <mesh material={mats.metal}>
            <cylinderGeometry args={[0.07, 0.09, 0.24, 8]} />
          </mesh>
          <mesh position={[0, 0.16, 0]} material={mats.saffron}>
            <boxGeometry args={[1.08, 0.13, 0.18]} />
          </mesh>
        </group>
        {/* Red obstruction beacon antenna */}
        <mesh position={[0.45, 3.44, -0.25]} material={mats.metal}>
          <cylinderGeometry args={[0.022, 0.03, 0.72, 6]} />
        </mesh>
        <mesh position={[0.45, 3.82, -0.25]}>
          <sphereGeometry args={[0.095, 10, 10]} />
          <meshBasicMaterial ref={beaconMatRef} color="#E0452F" />
        </mesh>
      </group>

      {/* ==== 4. DATA DESK WITH DUAL SCREENS (prominent front-right, clear of plane) ==== */}
      <group position={[2.05, 0.06, 1.52]} rotation={[0, -0.26, 0]} scale={[0.92, 0.92, 0.92]}>
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.8, 1.75]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.55} depthWrite={false} />
        </mesh>
        {/* Subtle raised wooden deck mat */}
        <mesh position={[0, 0.035, 0]} material={mats.woodDark}>
          <boxGeometry args={[2.55, 0.07, 1.55]} />
        </mesh>
        {/* Desk legs */}
        {[
          [-0.9, 0.36, -0.36],
          [0.9, 0.36, -0.36],
          [-0.9, 0.36, 0.36],
          [0.9, 0.36, 0.36],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} material={mats.darkMetal}>
            <cylinderGeometry args={[0.045, 0.045, 0.68, 6]} />
          </mesh>
        ))}
        {/* Desk top with ink outline */}
        <mesh position={[0, 0.72, 0]} material={mats.wood}>
          <boxGeometry args={[2.05, 0.1, 0.92]} />
        </mesh>
        <lineSegments position={[0, 0.72, 0]} geometry={deskEdges} material={edgeMat} />
        {/* Side drawer pedestal */}
        <mesh position={[0.68, 0.38, 0]} material={mats.teal}>
          <boxGeometry args={[0.48, 0.56, 0.78]} />
        </mesh>

        {/* Left monitor: tabular records with red anomaly flags */}
        <group position={[-0.46, 1.15, -0.1]} rotation={[0, 0.18, 0]}>
          <mesh material={mats.darkMetal}>
            <boxGeometry args={[0.92, 0.62, 0.07]} />
          </mesh>
          <mesh position={[0, 0, 0.038]} material={mats.screenTable}>
            <planeGeometry args={[0.84, 0.54]} />
          </mesh>
          <mesh position={[0, -0.34, -0.02]} material={mats.metal}>
            <cylinderGeometry args={[0.04, 0.06, 0.24, 6]} />
          </mesh>
        </group>

        {/* Right monitor: crisp trend chart with outlier dot */}
        <group position={[0.48, 1.15, -0.08]} rotation={[0, -0.22, 0]}>
          <mesh material={mats.darkMetal}>
            <boxGeometry args={[0.92, 0.62, 0.07]} />
          </mesh>
          <mesh position={[0, 0, 0.038]} material={mats.screenChart}>
            <planeGeometry args={[0.84, 0.54]} />
          </mesh>
          <mesh position={[0, -0.34, -0.02]} material={mats.metal}>
            <cylinderGeometry args={[0.04, 0.06, 0.24, 6]} />
          </mesh>
        </group>

        {/* Keyboard & glowing desk lamp */}
        <mesh position={[-0.08, 0.785, 0.22]} material={mats.darkMetal}>
          <boxGeometry args={[0.58, 0.035, 0.2]} />
        </mesh>
        <group position={[-0.86, 0.77, -0.12]}>
          <mesh position={[0, 0.03, 0]} material={mats.darkMetal}>
            <cylinderGeometry args={[0.12, 0.14, 0.06, 10]} />
          </mesh>
          <mesh position={[0.05, 0.28, 0]} rotation={[0, 0, -0.28]} material={mats.metal}>
            <cylinderGeometry args={[0.02, 0.02, 0.52, 6]} />
          </mesh>
          <mesh position={[0.14, 0.52, 0]} rotation={[0, 0, -0.58]} material={mats.saffron}>
            <coneGeometry args={[0.14, 0.22, 10]} />
          </mesh>
          <sprite position={[0.18, 0.44, 0.06]} scale={[0.95, 0.95, 1]}>
            <spriteMaterial map={glowTex} transparent opacity={0.48} depthWrite={false} />
          </sprite>
        </group>

        {/* Coffee mug */}
        <mesh position={[0.78, 0.84, 0.26]} material={mats.cream}>
          <cylinderGeometry args={[0.065, 0.055, 0.14, 10]} />
        </mesh>

        {/* Low desk chair in front */}
        <group position={[-0.12, 0.07, 0.76]}>
          <mesh position={[0, 0.34, 0]} material={mats.navy}>
            <boxGeometry args={[0.46, 0.09, 0.44]} />
          </mesh>
          <mesh position={[0, 0.62, 0.2]} material={mats.navy}>
            <boxGeometry args={[0.44, 0.52, 0.08]} />
          </mesh>
          <mesh position={[0, 0.17, 0]} material={mats.darkMetal}>
            <cylinderGeometry args={[0.04, 0.06, 0.32, 6]} />
          </mesh>
        </group>
      </group>

      {/* ==== 5. STRIPED WINDSOCK (right-rear edge) ==== */}
      <group position={[3.55, 0.06, -0.45]}>
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.85, 0.85]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.48} depthWrite={false} />
        </mesh>
        {/* Pole base & tall steel mast */}
        <mesh position={[0, 0.08, 0]} material={mats.warmWall}>
          <cylinderGeometry args={[0.16, 0.22, 0.16, 8]} />
        </mesh>
        <mesh position={[0, 1.38, 0]} material={mats.metal}>
          <cylinderGeometry args={[0.036, 0.05, 2.55, 8]} />
        </mesh>
        <mesh position={[0, 2.66, 0]} material={mats.darkMetal}>
          <sphereGeometry args={[0.065, 8, 8]} />
        </mesh>
        {/* Fluttering orange & cream segmented fabric sock */}
        <group ref={sockRef} position={[0, 2.56, 0]}>
          {[0, 1, 2, 3, 4].map((idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                sockSegRefs.current[idx] = el;
              }}
              position={[0.16 + idx * 0.2, -idx * 0.045, 0]}
              rotation={[0, 0, -Math.PI / 2 + 0.16]}
              material={idx % 2 === 0 ? mats.red : mats.cream}
            >
              <cylinderGeometry
                args={[0.16 - idx * 0.02, 0.18 - idx * 0.02, 0.21, 10, 1, true]}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Small hangar silhouette tucked far rear-right for airport depth */}
      <group position={[2.85, 0.06, -2.55]}>
        <mesh position={[0, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.warmWall}>
          <cylinderGeometry args={[0.72, 0.72, 1.45, 10, 1, false, 0, Math.PI]} />
        </mesh>
        <mesh position={[0, 0.01, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1.04, 1.03, 1.04]} material={inkMat}>
          <cylinderGeometry args={[0.72, 0.72, 1.45, 10, 1, false, 0, Math.PI]} />
        </mesh>
        <mesh position={[0, 0.28, 0.68]} material={mats.darkMetal}>
          <boxGeometry args={[1.05, 0.56, 0.06]} />
        </mesh>
      </group>

      {/* Instanced low painted perimeter shrubs */}
      <instancedMesh ref={bushesRef} args={[bushGeo, mats.bush, 10]} />
    </group>
  );
});
