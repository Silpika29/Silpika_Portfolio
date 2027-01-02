import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  getCachedBikeGltf,
  instantiateCompactIslandBike,
  loadBikeGltf,
  type LoadedBikeRig,
} from '../bikeModelLoader';
import {
  PALETTE,
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

interface GroundStationIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  isActive: boolean;
  bikeColorHex: string;
  postcardLaunched: boolean;
  signalBurstCount: number;
  inOrbitEnding: boolean;
  onTapMailbox: () => void;
  onAvatarWave?: () => void;
}

function colorize(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const non = g.index ? g.toNonIndexed() : g.clone();
  if (!non.attributes.normal) non.computeVertexNormals();
  for (const attr of Object.keys(non.attributes)) {
    if (attr !== 'position' && attr !== 'normal') non.deleteAttribute(attr);
  }
  const col = new THREE.Color(hex);
  const count = non.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  non.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.dispose();
  return non;
}

function buildStaticStationGeo(topGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const addBox = (x: number, y: number, z: number, sx: number, sy: number, sz: number, hex: string, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(colorize(g, hex));
  };
  const addCyl = (x: number, y: number, z: number, rt: number, rb: number, h: number, hex: string, rx = 0, ry = 0, rz = 0, segs = 10) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(colorize(g, hex));
  };

  // Rocky hilltop top surface & walkway stone path
  parts.push(colorize(topGeo.clone(), '#343033'));
  addBox(0.95, 0.05, 1.35, 4.4, 0.08, 0.85, '#B6A891');
  addBox(-1.45, 0.05, 0.45, 2.2, 0.08, 0.85, '#9E9281');

  // Rocky cliff boulders hugging edges
  [
    [-4.8, 0.35, -1.8, 1.2, 0.85, 1.0],
    [-3.9, 0.28, 2.2, 0.9, 0.65, 0.85],
    [4.4, 0.32, -1.6, 1.15, 0.78, 0.95],
    [1.6, 0.22, -3.2, 1.4, 0.6, 0.9],
  ].forEach(([bx, by, bz, sx, sy, sz]) => {
    const g = new THREE.DodecahedronGeometry(0.65, 0);
    g.scale(sx, sy, sz);
    g.translate(bx, by, bz);
    parts.push(colorize(g, '#524943'));
  });

  // Control hut with warm interior frame & lit console screens
  addBox(1.85, 1.15, -0.65, 2.85, 2.25, 2.15, '#E4D8C1'); // cream plaster walls
  addBox(1.85, 2.38, -0.65, 3.22, 0.28, 2.52, '#3E8C84'); // teal roof
  addBox(1.85, 0.65, 0.45, 0.64, 1.28, 0.08, '#2B282A'); // doorway
  addBox(1.12, 1.36, 0.45, 0.72, 0.62, 0.06, '#FFE49C'); // warm left window
  addBox(2.58, 1.36, 0.45, 0.72, 0.62, 0.06, '#7FE3D6'); // glowing monitor screen window!
  addBox(1.85, 2.02, 0.48, 2.55, 0.14, 0.12, '#8C5B32'); // awning trim

  // Concrete dish pedestal & steel truss tower
  addCyl(-1.55, 0.3, -0.35, 1.25, 1.42, 0.6, '#706E6A', 0, 0, 0, 12);
  addCyl(-1.55, 1.25, -0.35, 0.32, 0.48, 1.5, '#34363A', 0, 0, 0, 10);

  // Tall antenna mast behind hut
  addCyl(3.55, 2.35, -1.55, 0.08, 0.24, 4.7, '#646A6E', 0, 0, 0, 8);
  addBox(3.55, 3.15, -1.55, 1.1, 0.08, 0.08, '#9A9F9E');
  addBox(3.55, 3.75, -1.55, 0.78, 0.08, 0.08, '#9A9F9E');

  // Ground cables snaking between dish, hut, and antenna mast
  addBox(-0.35, 0.08, -0.55, 2.1, 0.07, 0.1, '#1E1D1F', 0, 0.18, 0);
  addBox(2.85, 0.08, -1.15, 1.45, 0.07, 0.1, '#1E1D1F', 0, -0.42, 0);

  // Wooden safety fence along rear cliff ridge
  for (let i = 0; i < 6; i++) {
    const fx = -3.8 + i * 1.4;
    const fz = -3.3 + Math.sin(i * 0.6) * 0.35;
    addBox(fx, 0.48, fz, 0.12, 0.92, 0.12, '#7A5434');
    if (i < 5) {
      addBox(fx + 0.7, 0.72, fz + 0.04, 1.45, 0.08, 0.08, '#8E623C');
      addBox(fx + 0.7, 0.42, fz + 0.04, 1.45, 0.08, 0.08, '#8E623C');
    }
  }

  // Warm hilltop street lamp beside walkway
  addCyl(0.18, 1.65, 1.95, 0.07, 0.1, 3.3, '#2D3134', 0, 0, 0, 8);
  addBox(0.18, 3.25, 1.75, 0.14, 0.1, 0.65, '#2D3134');
  addBox(0.18, 3.16, 1.52, 0.32, 0.14, 0.28, '#FFE49C');

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/**
 * 1.6x Rocky hilltop "Ground station" Contact diorama:
 *   - Parabolic dish on steel frame that tracks pointer & bursts upward on Transmit
 *   - Control hut with warm window + glowing screen window
 *   - Tappable red mailbox with yellow flag -> opens Signal form
 *   - Tall antenna mast with blinking beacon, cables, fence, lamp
 *   - Seated-then-waving avatar (tappable/hoverable)
 *   - Shared-colour bike.glb parked neatly on the hilltop apron
 *   - Orbiting satellite with solar panels + upward signal beam/rings
 *   - Town lights far below + curved Earth globe with lights of India for "Rise to orbit"
 */
export const GroundStationIsland = memo(function GroundStationIsland({
  position,
  isMobile,
  isActive,
  bikeColorHex,
  postcardLaunched,
  signalBurstCount,
  inOrbitEnding,
  onTapMailbox,
  onAvatarWave,
}: GroundStationIslandProps) {
  const { pointer } = useThree();
  const dishPivotRef = useRef<THREE.Group>(null);
  const satRef = useRef<THREE.Group>(null);
  const satBlinkMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const mastBlinkMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);
  const beamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const mailboxRef = useRef<THREE.Group>(null);
  const avatarGroupRef = useRef<THREE.Group>(null);
  const avatarArmRef = useRef<THREE.Mesh>(null);
  const orbitGroupRef = useRef<THREE.Group>(null);
  const townLightsRef = useRef<THREE.InstancedMesh>(null);
  const indiaLightsRef = useRef<THREE.InstancedMesh>(null);

  const [mailboxHovered, setMailboxHovered] = useState(false);
  const [avatarWaving, setAvatarWaving] = useState(false);
  const burstRef = useRef(0);
  const prevBurstRef = useRef(signalBurstCount);
  const waveTimerRef = useRef(0);

  // Reuse cached bike.glb (zero second download!)
  const [bikeRig, setBikeRig] = useState<LoadedBikeRig | null>(() => {
    const cached = getCachedBikeGltf();
    if (!cached) return null;
    const rig = instantiateCompactIslandBike(cached, bikeColorHex);
    const box = new THREE.Box3().setFromObject(rig.root);
    const center = box.getCenter(new THREE.Vector3());
    rig.root.position.set(-center.x, -box.min.y, -center.z);
    return rig;
  });

  useEffect(() => {
    if (bikeRig) return;
    let alive = true;
    loadBikeGltf()
      .then((gltf) => {
        if (!alive) return;
        const rig = instantiateCompactIslandBike(gltf, bikeColorHex);
        const box = new THREE.Box3().setFromObject(rig.root);
        const center = box.getCenter(new THREE.Vector3());
        rig.root.position.set(-center.x, -box.min.y, -center.z);
        setBikeRig(rig);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bikeRig?.paintMaterials.forEach((m) => m.color.set(bikeColorHex));
  }, [bikeColorHex, bikeRig]);

  useEffect(() => {
    return () => {
      bikeRig?.dispose();
    };
  }, [bikeRig]);

  useEffect(() => {
    if (signalBurstCount !== prevBurstRef.current) {
      prevBurstRef.current = signalBurstCount;
      burstRef.current = 1.6;
    }
  }, [signalBurstCount]);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(7.2, 2.3, 88.1, isMobile ? 24 : 34), [isMobile]);
  const staticStationGeo = useMemo(() => buildStaticStationGeo(baseGeo.topGeo), [baseGeo.topGeo]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.52, 0.04, 8, 28), []);
  const lightDotGeo = useMemo(() => new THREE.SphereGeometry(0.11, 8, 8), []);
  const beamGeo = useMemo(() => new THREE.ConeGeometry(1.15, 4.4, 16, 1, true), []);
  const dishGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const r = (i / 10) * 1.48;
      pts.push(new THREE.Vector2(r, r * r * 0.36));
    }
    return new THREE.LatheGeometry(pts, 22);
  }, []);

  const mats = useMemo(
    () => ({
      side: new THREE.MeshToonMaterial({ map: strataTex, color: '#9D8A7B', gradientMap: ramp }),
      staticStation: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }),
      dish: new THREE.MeshToonMaterial({ color: '#EAE4D6', gradientMap: ramp, side: THREE.DoubleSide }),
      gold: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
      mailbox: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
      mailboxHover: new THREE.MeshToonMaterial({ color: '#FF6B52', emissive: '#E0452F', emissiveIntensity: 0.4, gradientMap: ramp }),
      darkMetal: new THREE.MeshToonMaterial({ color: '#242327', gradientMap: ramp }),
      solar: new THREE.MeshToonMaterial({ color: '#255B7E', gradientMap: ramp }),
      avatarBody: new THREE.MeshToonMaterial({ color: '#3E8C84', gradientMap: ramp }),
      avatarHead: new THREE.MeshToonMaterial({ color: '#E8BFA0', gradientMap: ramp }),
      hair: new THREE.MeshToonMaterial({ color: '#201815', gradientMap: ramp }),
      glow: new THREE.MeshBasicMaterial({ map: glowTex, color: '#FFE08A', transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
      townGold: new THREE.MeshBasicMaterial({ color: '#FFD86B' }),
      earth: new THREE.MeshToonMaterial({ color: '#142638', gradientMap: ramp }),
      earthRim: new THREE.MeshBasicMaterial({ color: '#45A9A0', transparent: true, opacity: 0.42 }),
    }),
    [glowTex, ramp, strataTex],
  );

  // Twinkling town lights below the cliff edge
  useEffect(() => {
    if (!townLightsRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = 6.2 + (i % 3) * 1.4;
      dummy.position.set(Math.cos(a) * r, -2.5 - (i % 2) * 0.6, Math.sin(a) * r * 0.55 - 1.5);
      dummy.scale.setScalar(0.65 + (i % 3) * 0.32);
      dummy.updateMatrix();
      townLightsRef.current.setMatrixAt(i, dummy.matrix);
    }
    townLightsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  // Lights of India globe dots for orbital ending
  useEffect(() => {
    if (!indiaLightsRef.current) return;
    const dummy = new THREE.Object3D();
    const dots: Array<[number, number, number, number]> = [
      [0.0, -0.8, 0.0, 1.4], [0.45, -1.1, 0.0, 1.25], [-0.62, -1.05, 0.0, 1.25],
      [-0.18, 0.35, 0.0, 1.15], [-0.85, -1.9, 0.0, 1.0], [0.25, -2.0, 0.0, 0.9],
      [-2.1, 0.9, 0.0, 1.5], [-1.55, 0.45, 0.0, 1.15], [-2.25, 2.15, 0.0, 1.15],
      [2.15, 1.35, 0.0, 1.45], [1.45, 0.55, 0.0, 1.0], [0.95, -0.15, 0.0, 0.95],
      [-1.1, 3.35, 0.0, 1.6], [-1.75, 2.85, 0.0, 1.05], [0.15, 2.95, 0.0, 1.1],
      [1.05, 2.5, 0.0, 0.95], [-0.6, 1.65, 0.0, 0.8], [0.35, 1.25, 0.0, 0.8],
    ];
    dots.forEach(([dx, dy, dz, s], i) => {
      dummy.position.set(dx, dy, dz);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      indiaLightsRef.current!.setMatrixAt(i, dummy.matrix);
    });
    indiaLightsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      staticStationGeo.dispose();
      boxGeo.dispose();
      cylGeo.dispose();
      ringGeo.dispose();
      lightDotGeo.dispose();
      beamGeo.dispose();
      dishGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, beamGeo, boxGeo, cylGeo, dishGeo, lightDotGeo, mats, ringGeo, staticStationGeo]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (burstRef.current > 0) burstRef.current = Math.max(0, burstRef.current - dt);
    if (waveTimerRef.current > 0) {
      waveTimerRef.current = Math.max(0, waveTimerRef.current - dt);
      if (waveTimerRef.current === 0) setAvatarWaving(false);
    }

    // Dish subtly tracks pointer horizontally/vertically (locks upward during Transmit burst!)
    if (dishPivotRef.current && isActive) {
      const targetRotY = burstRef.current > 0 ? 0 : pointer.x * 0.42;
      const targetRotX = burstRef.current > 0 ? 0.05 : 0.22 - pointer.y * 0.16;
      dishPivotRef.current.rotation.y += (targetRotY - dishPivotRef.current.rotation.y) * Math.min(1, dt * 4);
      dishPivotRef.current.rotation.x += (targetRotX - dishPivotRef.current.rotation.x) * Math.min(1, dt * 4);
    }

    // Orbiting satellite above
    const satX = Math.sin(t * 0.42) * 1.9;
    const satY = 6.15 + Math.cos(t * 0.85) * 0.18;
    const satZ = -0.35 + Math.cos(t * 0.42) * 0.35;
    if (satRef.current) {
      satRef.current.position.set(satX, satY, satZ);
      satRef.current.rotation.set(0.16, t * 0.28, 0.06);
    }

    // Antenna mast red blinking light
    if (mastBlinkMatRef.current) {
      mastBlinkMatRef.current.color.set(Math.sin(t * 4.5) > 0.2 ? '#FF5E42' : '#5E1812');
    }

    // Upward signal beam + expanding rings (brighter on Transmit burst!)
    const activeBurst = burstRef.current > 0;
    if (beamMatRef.current) {
      beamMatRef.current.opacity = activeBurst ? 0.34 + Math.sin(t * 22) * 0.06 : 0.09;
    }

    let satBlink = activeBurst;
    ringRefs.current.forEach((ring, i) => {
      if (!ring) return;
      const speed = activeBurst ? 1.15 : 0.52;
      const p = (t * speed + i / 3) % 1;
      ring.position.set(
        THREE.MathUtils.lerp(-1.55, satX * 0.72, p),
        THREE.MathUtils.lerp(2.75, satY - 0.18, p),
        THREE.MathUtils.lerp(-0.35, satZ, p),
      );
      ring.scale.setScalar(0.55 + p * (activeBurst ? 2.2 : 1.75));
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (activeBurst ? 0.95 : 0.55);
      if (p > 0.86) satBlink = true;
    });

    if (satBlinkMatRef.current) {
      satBlinkMatRef.current.color.set(satBlink || postcardLaunched ? '#FFF4B8' : '#E0452F');
    }

    // Avatar stands slightly taller & waves right arm when hovered/tapped!
    if (avatarGroupRef.current && avatarArmRef.current) {
      const targetY = avatarWaving ? 0.28 : 0.08;
      avatarGroupRef.current.position.y += (targetY - avatarGroupRef.current.position.y) * Math.min(1, dt * 8);
      avatarArmRef.current.rotation.z = avatarWaving
        ? -2.35 + Math.sin(t * 14) * 0.35
        : -0.4;
    }

    // Mailbox gentle pop when hovered
    if (mailboxRef.current) {
      const targetScale = mailboxHovered ? 1.12 : 1.0;
      mailboxRef.current.scale.setScalar(
        THREE.MathUtils.lerp(mailboxRef.current.scale.x, targetScale, Math.min(1, dt * 10)),
      );
    }

    // Curved India night globe glides into view on "Rise to orbit"
    if (orbitGroupRef.current) {
      const targetS = inOrbitEnding ? 1.12 : 0.7;
      orbitGroupRef.current.scale.setScalar(
        THREE.MathUtils.damp(orbitGroupRef.current.scale.x, targetS, 3.2, dt),
      );
    }
  });

  const triggerAvatarWave = () => {
    setAvatarWaving(true);
    waveTimerRef.current = 3.2;
    onAvatarWave?.();
  };

  return (
    <group position={position} name="island-ground-station">
      {/* Ground contact shadow & 1.6x rocky hilltop */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.5, 0]} scale={[17.8, 15.2, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.side} />
      <mesh geometry={staticStationGeo} material={mats.staticStation} />
      <mesh position={[0.18, 2.95, 1.52]} scale={[4.0, 4.0, 1]} geometry={planeGeoFallback} material={mats.glow} />

      {/* Blinking antenna mast beacon */}
      <mesh position={[3.55, 4.82, -1.55]} geometry={lightDotGeo}>
        <meshBasicMaterial ref={mastBlinkMatRef} color="#FF5E42" />
      </mesh>

      {/* Large parabolic dish tracking pointer */}
      <group ref={dishPivotRef} position={[-1.55, 2.02, -0.35]} name="ground-station-dish">
        <mesh geometry={dishGeo} material={mats.dish} />
        <mesh position={[0, 0.78, 0]} scale={[0.08, 1.05, 0.08]} geometry={cylGeo} material={mats.gold} />
        <mesh position={[0, 1.32, 0]} scale={[0.2, 0.2, 0.2]} geometry={cylGeo} material={mats.gold} />
      </group>

      {/* Tappable red mailbox with yellow flag -> opens Signal form! */}
      <group
        ref={mailboxRef}
        position={[2.75, 0.06, 1.55]}
        name="ground-station-mailbox"
        onPointerOver={(e) => {
          e.stopPropagation();
          setMailboxHovered(true);
          if (isActive) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setMailboxHovered(false);
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onTapMailbox();
        }}
      >
        <mesh position={[0, 0.62, 0]} scale={[0.12, 1.24, 0.12]} geometry={boxGeo} material={mats.darkMetal} />
        <mesh
          position={[0, 1.28, 0]}
          scale={[0.52, 0.42, 0.76]}
          geometry={boxGeo}
          material={mailboxHovered ? mats.mailboxHover : mats.mailbox}
        />
        <mesh
          position={[0, 1.48, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.52, 0.76, 0.52]}
          geometry={cylGeo}
          material={mailboxHovered ? mats.mailboxHover : mats.mailbox}
        />
        <mesh position={[0.29, 1.5, -0.1]} scale={[0.05, 0.34, 0.16]} geometry={boxGeo} material={mats.gold} />
      </group>

      {/* Seated-then-waving Avatar (hover/tap waves!) */}
      <group
        ref={avatarGroupRef}
        position={[0.75, 0.08, 0.92]}
        name="ground-station-avatar"
        onPointerOver={(e) => {
          e.stopPropagation();
          triggerAvatarWave();
          if (isActive) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          triggerAvatarWave();
        }}
      >
        <mesh position={[0, 0.55, 0]} scale={[0.42, 0.68, 0.28]} geometry={boxGeo} material={mats.avatarBody} />
        <mesh position={[0, 1.12, 0]} scale={[0.38, 0.38, 0.38]} geometry={boxGeo} material={mats.avatarHead} />
        <mesh position={[0, 1.32, -0.02]} scale={[0.4, 0.14, 0.4]} geometry={boxGeo} material={mats.hair} />
        {/* Waving right arm */}
        <mesh
          ref={avatarArmRef}
          position={[0.29, 0.74, 0]}
          scale={[0.12, 0.46, 0.12]}
          geometry={boxGeo}
          material={mats.avatarBody}
        />
      </group>

      {/* Shared-colour sport bike.glb parked neatly on hilltop left apron */}
      <group position={[-3.35, 0.08, 0.95]} rotation={[0, 0.78, 0]} scale={1.12} name="station-bike">
        {bikeRig && <primitive object={bikeRig.root} />}
      </group>

      {/* Upward signal beam & expanding rings */}
      <mesh position={[-1.05, 4.35, -0.35]} geometry={beamGeo}>
        <meshBasicMaterial
          ref={beamMatRef}
          color="#6CE5D8"
          transparent
          opacity={0.09}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            ringRefs.current[i] = el;
          }}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={ringGeo}
        >
          <meshBasicMaterial color={i % 2 === 0 ? '#F7C843' : '#6CE5D8'} transparent opacity={0.55} />
        </mesh>
      ))}

      {/* Orbiting Satellite with Solar Panels */}
      <group ref={satRef} position={[0, 6.15, -0.35]} name="ground-station-satellite">
        <mesh scale={[0.72, 0.56, 0.56]} geometry={boxGeo} material={mats.gold} />
        <mesh position={[-1.25, 0, 0]} scale={[1.65, 0.06, 0.76]} geometry={boxGeo} material={mats.solar} />
        <mesh position={[1.25, 0, 0]} scale={[1.65, 0.06, 0.76]} geometry={boxGeo} material={mats.solar} />
        <mesh position={[0, 0.4, 0]} geometry={lightDotGeo}>
          <meshBasicMaterial ref={satBlinkMatRef} color="#E0452F" />
        </mesh>
      </group>

      {/* Twinkling town lights far below the cliff */}
      <instancedMesh ref={townLightsRef} args={[lightDotGeo, mats.townGold, 24]} />

      {/* Orbital Earth Globe + Lights of India (ending pull-back, reversible!) */}
      <group ref={orbitGroupRef} position={[0.6, 0.8, -18.5]} visible={inOrbitEnding} name="orbit-india-globe">
        <mesh>
          <circleGeometry args={[8.5, 48]} />
          <primitive object={mats.earth} attach="material" />
        </mesh>
        <mesh position={[0, 0, -0.05]}>
          <circleGeometry args={[8.95, 48]} />
          <primitive object={mats.earthRim} attach="material" />
        </mesh>
        <instancedMesh ref={indiaLightsRef} position={[0, 0.5, 0.12]} args={[lightDotGeo, mats.townGold, 18]} />
      </group>
    </group>
  );
});

const planeGeoFallback = new THREE.PlaneGeometry(1, 1);
