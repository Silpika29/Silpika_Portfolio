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

interface GroundStationIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  postcardLaunched: boolean;
  inOrbitEnding: boolean;
}

/**
 * Miniature Contact "Ground station" diorama:
 *   - Parabolic dish tilted skyward on steel truss frame
 *   - Station control hut with warm lit windows & glowing door
 *   - Red mailbox beside walkway with envelope flag
 *   - Orbiting satellite above with solar panels & blinking beacon
 *   - Signal rings strictly traveling UPWARD from dish feed horn to satellite
 *   - Real-success postcard animation carried away by satellite
 *   - Curved Earth horizon with warm golden lights of India visible during orbital ending
 */
export const GroundStationIsland = memo(function GroundStationIsland({
  position,
  isMobile,
  postcardLaunched,
  inOrbitEnding,
}: GroundStationIslandProps) {
  const satelliteRef = useRef<THREE.Group>(null);
  const satBlinkMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);
  const postcardRef = useRef<THREE.Group>(null);
  const indiaLightsRef = useRef<THREE.InstancedMesh>(null);
  const orbitGroupRef = useRef<THREE.Group>(null);
  const launchProgressRef = useRef(0);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.6, 2.0, 88.1, isMobile ? 24 : 36), [isMobile]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 12), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.45, 0.036, 8, 28), []);
  const lightDotGeo = useMemo(() => new THREE.SphereGeometry(0.11, 8, 8), []);
  const dishGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const r = (i / 10) * 1.18;
      pts.push(new THREE.Vector2(r, r * r * 0.42));
    }
    return new THREE.LatheGeometry(pts, 20);
  }, []);

  const mats = useMemo(() => ({
    islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#B49A83', gradientMap: ramp }),
    islandTop: new THREE.MeshToonMaterial({ color: '#393334', gradientMap: ramp }),
    wall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#ECE0C9', gradientMap: ramp }),
    roof: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    dish: new THREE.MeshToonMaterial({ color: '#E8E3D6', gradientMap: ramp, side: THREE.DoubleSide }),
    metal: new THREE.MeshToonMaterial({ color: '#7D8280', gradientMap: ramp }),
    darkMetal: new THREE.MeshToonMaterial({ color: '#2B2B2E', gradientMap: ramp }),
    mailbox: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
    gold: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
    solar: new THREE.MeshToonMaterial({ color: '#2C5C78', gradientMap: ramp }),
    winLit: new THREE.MeshBasicMaterial({ color: '#FFE4A0' }),
    cream: new THREE.MeshToonMaterial({ color: PALETTE.cream, gradientMap: ramp }),
    earth: new THREE.MeshToonMaterial({ color: '#182A3B', gradientMap: ramp }),
    earthRim: new THREE.MeshBasicMaterial({ color: '#3E8C84', transparent: true, opacity: 0.35 }),
    indiaGold: new THREE.MeshBasicMaterial({ color: '#FFD662' }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  }), [glowTex, plasterTex, ramp, strataTex]);

  // Stylized warm city lights of India across the curved orbital globe backdrop
  useEffect(() => {
    if (!indiaLightsRef.current) return;
    const dummy = new THREE.Object3D();
    // Stylized peninsular cluster centered behind the station
    const dots: Array<[number, number, number, number]> = [
      // South / Tirupati / Chennai / Bengaluru / Hyderabad / Kochi
      [0.0, -0.8, 0.0, 1.35],
      [0.45, -1.1, 0.0, 1.2],
      [-0.62, -1.05, 0.0, 1.2],
      [-0.18, 0.35, 0.0, 1.15],
      [-0.85, -1.9, 0.0, 0.95],
      [0.25, -2.0, 0.0, 0.85],
      [-0.4, -1.45, 0.0, 0.9],
      // West / Mumbai / Pune / Ahmedabad
      [-2.1, 0.9, 0.0, 1.45],
      [-1.55, 0.45, 0.0, 1.1],
      [-2.25, 2.15, 0.0, 1.15],
      // East / Kolkata / Bhubaneswar / Vizag
      [2.15, 1.35, 0.0, 1.4],
      [1.45, 0.55, 0.0, 0.95],
      [0.95, -0.15, 0.0, 0.95],
      // North / Delhi / Jaipur / Lucknow
      [-1.1, 3.35, 0.0, 1.55],
      [-1.75, 2.85, 0.0, 1.05],
      [0.15, 2.95, 0.0, 1.1],
      [1.05, 2.5, 0.0, 0.95],
      // Faint highway connectors
      [-0.6, 1.65, 0.0, 0.75],
      [0.35, 1.25, 0.0, 0.75],
      [-1.25, 1.9, 0.0, 0.72],
    ];
    dots.forEach(([dx, dy, dz, s], i) => {
      dummy.position.set(dx, dy, dz);
      dummy.scale.setScalar(s);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      indiaLightsRef.current!.setMatrixAt(i, dummy.matrix);
    });
    indiaLightsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      ringGeo.dispose();
      lightDotGeo.dispose();
      dishGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boxEdges, boxGeo, cylGeo, dishGeo, lightDotGeo, mats, ringGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Gentle satellite orbit above the ground station
    const satX = Math.sin(t * 0.45) * 1.65;
    const satY = 5.05 + Math.cos(t * 0.9) * 0.16;
    const satZ = -0.35 + Math.cos(t * 0.45) * 0.4;

    if (satelliteRef.current) {
      if (postcardLaunched) {
        launchProgressRef.current = Math.min(1, launchProgressRef.current + dt * 0.25);
        const lp = launchProgressRef.current;
        satelliteRef.current.position.set(satX + lp * 8.5, satY + lp * 4.5, satZ - lp * 4.0);
        satelliteRef.current.rotation.z = lp * 0.25;
      } else {
        launchProgressRef.current = 0;
        satelliteRef.current.position.set(satX, satY, satZ);
        satelliteRef.current.rotation.set(0.18, t * 0.25, 0.08);
      }
    }

    // Signal rings strictly travel UPWARD from dish feed horn (y=2.3) -> satellite (y=5.0)
    let blink = false;
    ringRefs.current.forEach((ring, i) => {
      if (!ring) return;
      const p = (t * 0.55 + i / 3) % 1;
      ring.position.set(
        THREE.MathUtils.lerp(-0.45, satX * 0.6, p),
        THREE.MathUtils.lerp(2.15, satY - 0.15, p),
        THREE.MathUtils.lerp(-0.15, satZ, p),
      );
      const scale = 0.55 + p * 1.9;
      ring.scale.setScalar(scale);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
      if (p > 0.88) blink = true;
    });

    if (satBlinkMatRef.current) {
      satBlinkMatRef.current.color.set(blink ? '#FFF4B8' : '#E0452F');
    }

    if (postcardRef.current) {
      postcardRef.current.visible = postcardLaunched;
      if (postcardLaunched && satelliteRef.current) {
        postcardRef.current.position.set(0, -0.55, 0.15);
        postcardRef.current.rotation.z = Math.sin(t * 4) * 0.08;
      }
    }

    if (orbitGroupRef.current) {
      const targetScale = inOrbitEnding ? 1.0 : 0.72;
      const curS = THREE.MathUtils.damp(orbitGroupRef.current.scale.x, targetScale, 3.5, dt);
      orbitGroupRef.current.scale.setScalar(curS);
    }
  });

  return (
    <group position={position} name="island-ground-station">
      {/* Ground contact shadow & rock-layered base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.1, 0]} scale={[13.8, 11.4, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
      <mesh geometry={baseGeo.sideGeo} material={inkMat} scale={[1.012, 1.012, 1.012]} />
      <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />

      {/* Subtle warm walkway stone strip */}
      <mesh position={[0.75, 0.055, 1.05]} rotation={[-Math.PI / 2, 0, 0]} material={mats.wall}>
        <planeGeometry args={[3.4, 0.56]} />
      </mesh>

      {/* ==== 1. STATION HUT (warm lit windows) ==== */}
      <group position={[1.45, 0.06, -0.35]} name="ground-station-hut">
        <mesh position={[0, 0.78, 0]} scale={[2.05, 1.56, 1.65]} geometry={boxGeo} material={mats.wall} />
        <lineSegments position={[0, 0.78, 0]} scale={[2.05, 1.56, 1.65]} geometry={boxEdges} material={edgeMat} />
        <mesh position={[0, 1.64, 0]} scale={[2.28, 0.22, 1.9]} geometry={boxGeo} material={mats.roof} />
        <lineSegments position={[0, 1.64, 0]} scale={[2.28, 0.22, 1.9]} geometry={boxEdges} material={edgeMat} />
        {/* Warm lit windows & door */}
        <mesh position={[-0.48, 0.92, 0.84]} scale={[0.48, 0.42, 0.04]} geometry={boxGeo} material={mats.winLit} />
        <mesh position={[0.48, 0.92, 0.84]} scale={[0.48, 0.42, 0.04]} geometry={boxGeo} material={mats.winLit} />
        <mesh position={[0, 0.46, 0.84]} scale={[0.42, 0.82, 0.05]} geometry={boxGeo} material={mats.darkMetal} />
      </group>

      {/* ==== 2. PARABOLIC DISH TILTED SKYWARD ==== */}
      <group position={[-1.05, 0.06, -0.15]} name="ground-station-dish">
        {/* Concrete pedestal */}
        <mesh position={[0, 0.22, 0]} scale={[1.3, 0.44, 1.3]} geometry={cylGeo} material={mats.metal} />
        {/* Truss support column */}
        <mesh position={[0, 0.95, 0]} scale={[0.38, 1.25, 0.38]} geometry={cylGeo} material={mats.darkMetal} />
        {/* Dish tilted straight UP toward satellite */}
        <group position={[0.25, 1.65, 0]} rotation={[0.18, 0, -0.22]}>
          <mesh geometry={dishGeo} material={mats.dish} />
          <mesh geometry={dishGeo} material={inkMat} scale={[1.03, 1.03, 1.03]} />
          {/* Feed horn mast */}
          <mesh position={[0, 0.65, 0]} scale={[0.07, 0.92, 0.07]} geometry={cylGeo} material={mats.gold} />
          <mesh position={[0, 1.12, 0]} scale={[0.18, 0.18, 0.18]} geometry={cylGeo} material={mats.gold} />
        </group>
      </group>

      {/* ==== 3. RED MAILBOX WITH POSTCARD FLAG ==== */}
      <group position={[2.25, 0.06, 1.35]} name="ground-station-mailbox">
        <mesh position={[0, 0.56, 0]} scale={[0.1, 1.12, 0.1]} geometry={boxGeo} material={mats.darkMetal} />
        <mesh position={[0, 1.15, 0]} scale={[0.42, 0.34, 0.62]} geometry={boxGeo} material={mats.mailbox} />
        <mesh position={[0, 1.32, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.42, 0.62, 0.42]} geometry={cylGeo} material={mats.mailbox} />
        {/* Little raised yellow mail flag */}
        <mesh position={[0.23, 1.32, -0.08]} scale={[0.04, 0.28, 0.12]} geometry={boxGeo} material={mats.gold} />
      </group>

      {/* ==== 4. UPWARD SIGNAL RINGS (DISH -> SATELLITE) ==== */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            ringRefs.current[i] = el;
          }}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={ringGeo}
        >
          <meshBasicMaterial color={i % 2 === 0 ? '#F7C843' : '#6CE5D8'} transparent opacity={0.5} />
        </mesh>
      ))}

      {/* ==== 5. ORBITING SATELLITE (+ POSTCARD ON REAL SUCCESS) ==== */}
      <group ref={satelliteRef} position={[0, 5.05, -0.35]} name="ground-station-satellite">
        <mesh scale={[0.62, 0.48, 0.48]} geometry={boxGeo} material={mats.gold} />
        <lineSegments scale={[0.62, 0.48, 0.48]} geometry={boxEdges} material={edgeMat} />
        {/* Twin solar panels */}
        <mesh position={[-1.08, 0, 0]} scale={[1.38, 0.05, 0.66]} geometry={boxGeo} material={mats.solar} />
        <mesh position={[1.08, 0, 0]} scale={[1.38, 0.05, 0.66]} geometry={boxGeo} material={mats.solar} />
        {/* Blinking telemetry LED */}
        <mesh position={[0, 0.34, 0]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshBasicMaterial ref={satBlinkMatRef} color="#E0452F" />
        </mesh>
        {/* Miniature postcard carried away when real Netlify submission succeeds */}
        <group ref={postcardRef} visible={false}>
          <mesh scale={[0.68, 0.44, 0.04]} geometry={boxGeo} material={mats.cream} />
          <mesh position={[0.2, 0.08, 0.025]} scale={[0.14, 0.14, 0.02]} geometry={boxGeo} material={mats.mailbox} />
        </group>
      </group>

      {/* ==== 6. ORBITAL GLOBE + LIGHTS OF INDIA (ENDING PULL-BACK) ==== */}
      <group ref={orbitGroupRef} position={[0.8, 0.5, -16.5]} visible={inOrbitEnding} name="orbit-india-globe">
        <mesh>
          <circleGeometry args={[7.2, 48]} />
          <primitive object={mats.earth} attach="material" />
        </mesh>
        <mesh position={[0, 0, -0.05]}>
          <circleGeometry args={[7.55, 48]} />
          <primitive object={mats.earthRim} attach="material" />
        </mesh>
        <instancedMesh ref={indiaLightsRef} position={[0, 0.4, 0.12]} args={[lightDotGeo, mats.indiaGold, 20]} />
      </group>
    </group>
  );
});
