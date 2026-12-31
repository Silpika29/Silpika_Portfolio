import { memo, Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  PALETTE,
  getContactShadowTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

export type BaInteractTarget = 'plane' | 'radar' | 'desk';

export interface BaCc0PadProps {
  /** Shared live callback triggered on click/tap/keyboard for any of the 3 objects */
  onInteract: (target: BaInteractTarget) => void;
  /** External trigger counter bumped when user activates Plane via keyboard button */
  planeTakeoffCount: number;
  /** External trigger counter bumped when user activates Tower Radar via keyboard button */
  radarPulseCount: number;
  /** Shared hover label ref (zero React re-renders per frame) */
  hoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  /** Shared hovered state */
  hoveredTarget: BaInteractTarget | null;
  onHoverChange: (target: BaInteractTarget | null) => void;
  /** Painted runway texture & crisp BA data screen materials passed from ExperienceIsland */
  runwayMat: THREE.MeshToonMaterial;
  screenMats: {
    table: THREE.MeshBasicMaterial;
    chart: THREE.MeshBasicMaterial;
  };
  /** Signboard texture passed from ExperienceIsland */
  signTexture: THREE.CanvasTexture;
  signOffset: [number, number, number];
}

// World center of BA pad in ExperienceIsland: [44, 1.2, -12] + [7.6, 0.12, -1.6]
const BA_WORLD_CENTER: [number, number, number] = [51.6, 1.32, -13.6];

// New lightweight BA CC0 GLBs (49.5 KB total) + reused NARL CC0 GLBs (0 KB extra!)
const MODEL_PATHS = [
  '/models/ba/craft_cargoA.glb',
  '/models/ba/craft_speederA.glb',
  '/models/ba/hangar_roundGlass.glb',
  '/models/narl/desk_computer.glb',
  '/models/narl/desk_chairArms.glb',
  '/models/narl/desk_computerScreen.glb',
  '/models/narl/tree_default.glb',
  '/models/narl/rock_smallA.glb',
  '/models/narl/plant_bush.glb',
] as const;

MODEL_PATHS.forEach((p) => useGLTF.preload(p));

const HOVER_LABELS: Record<BaInteractTarget, string> = {
  plane: 'Plane · Tap for takeoff',
  radar: 'Tower radar · Pulse sweep',
  desk: 'Data desk · Clean the data',
};

/** Maps raw Kenney CC0 PBR material names onto the exact same warm-night toon palette as NARL. */
function makeToonForKenney(
  orig: THREE.Material,
  ramp: THREE.DataTexture,
  highlight: boolean,
): THREE.MeshToonMaterial {
  const name = (orig.name || '').toLowerCase();
  const std = orig as THREE.MeshStandardMaterial;
  let col = '#EFE6D2';
  let map: THREE.Texture | null = null;

  if (name.includes('colormap') && std.map) {
    col = '#FFFFFF';
    map = std.map;
  } else if (name.includes('metalred') || name.includes('red')) {
    // Use saffron/amber instead of airline branding so zero brand logos or liveries appear
    col = PALETTE.saffron;
  } else if (name.includes('metaldark')) {
    // Warm blue-slate so plane & hangar base pop clearly against the dark runway
    col = '#4E626B';
  } else if (name.includes('dark')) {
    col = '#2B353B';
  } else if (name.includes('metal')) {
    col = '#EFE6D2';
  } else if (name.includes('leaf') || name.includes('grass')) {
    col = '#3E8C72';
  } else if (name.includes('wood') || name.includes('dirt')) {
    col = '#7C5A3C';
  } else if (name.includes('default')) {
    col = '#8ED6CF';
  } else if (std.color) {
    col = `#${std.color.getHexString()}`;
  }

  return new THREE.MeshToonMaterial({
    color: col,
    map,
    gradientMap: ramp,
    emissive: highlight ? '#F7C843' : '#000000',
    emissiveIntensity: highlight ? 0.52 : 0,
  });
}

function useToonClone(url: string, ramp: THREE.DataTexture) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const wrapper = new THREE.Group();
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        obj.material = makeToonForKenney(origMat, ramp, false);
        obj.frustumCulled = false;
      }
    });
    // Recenter static Kenney kit GLB so X/Z sit dead-center on [0,0] and base rests flush on Y=0
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -box.min.y, -center.z);
    wrapper.add(clone);
    return wrapper;
  }, [ramp, scene]);
}

function setGroupHighlight(group: THREE.Object3D, active: boolean, intensity = 0.52) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshToonMaterial) {
      obj.material.emissive.set(active ? '#F7C843' : '#000000');
      obj.material.emissiveIntensity = active ? intensity : 0;
    }
  });
}

/** Computes smooth takeoff -> climb -> circuit -> landing pose along local pad coordinates. */
function sampleFlightPose(p: number, outPos: THREE.Vector3): { pitch: number; yaw: number; roll: number } {
  const restX = -0.1;
  const restY = 0.16;
  const restZ = -1.04;

  // Evaluate position at parameter u in [0, 1]
  const evalPos = (u: number, target: THREE.Vector3) => {
    if (u <= 0.14) {
      // Runway roll acceleration along +X
      const k = u / 0.14;
      const ease = k * k;
      target.set(THREE.MathUtils.lerp(restX, 2.55, ease), restY + Math.max(0, k - 0.65) * 0.85, restZ);
    } else if (u <= 0.48) {
      // Climbing right-to-back arc over the airfield
      const k = (u - 0.14) / 0.34;
      const ang = THREE.MathUtils.lerp(0, Math.PI, k);
      const x = 0.0 + Math.cos(ang) * 2.65;
      const z = restZ - Math.sin(ang) * 2.1;
      const y = restY + 0.3 + Math.sin(Math.min(1, k * 1.15) * (Math.PI / 2)) * 2.95;
      target.set(x, y, z);
    } else if (u <= 0.78) {
      // Looping gently overhead back around toward the left approach
      const k = (u - 0.48) / 0.3;
      const ang = THREE.MathUtils.lerp(Math.PI, Math.PI * 1.88, k);
      const x = -0.6 + Math.cos(ang) * 1.95;
      const z = restZ - Math.sin(ang) * 1.05;
      const y = THREE.MathUtils.lerp(3.25, 1.45, k * k);
      target.set(x, y, z);
    } else {
      // Smooth touchdown back to resting spot facing +X
      const k = (u - 0.78) / 0.22;
      const ease = 1 - Math.pow(1 - k, 2);
      target.set(
        THREE.MathUtils.lerp(-2.4, restX, ease),
        THREE.MathUtils.lerp(1.45, restY, ease),
        THREE.MathUtils.lerp(restZ + 0.35, restZ, ease),
      );
    }
  };

  evalPos(p, outPos);
  const ahead = new THREE.Vector3();
  evalPos(Math.min(1, p + 0.015), ahead);
  const dx = ahead.x - outPos.x;
  const dz = ahead.z - outPos.z;
  const dy = ahead.y - outPos.y;
  const horiz = Math.max(0.0001, Math.hypot(dx, dz));

  // craft_cargoA.glb nose faces +Z natively, so yaw = atan2(dx, dz) aligns nose with travel
  const yaw = p < 0.02 || p > 0.96 ? Math.PI / 2 : Math.atan2(dx, dz);
  const pitch = p < 0.08 || p > 0.97 ? 0 : -THREE.MathUtils.clamp(Math.atan2(dy, horiz), -0.35, 0.38);
  const roll = p > 0.2 && p < 0.78 ? -0.28 * Math.sin(((p - 0.2) / 0.58) * Math.PI) : 0;

  return { pitch, yaw, roll };
}

function BaCc0Inner({
  onInteract,
  planeTakeoffCount,
  radarPulseCount,
  hoverLabelRef,
  hoveredTarget,
  onHoverChange,
  runwayMat,
  screenMats,
  signTexture,
  signOffset,
}: BaCc0PadProps) {
  const { camera, size } = useThree();
  const planeRef = useRef<THREE.Group>(null);
  const planeShadowRef = useRef<THREE.Mesh>(null);
  const circlingPlaneRef = useRef<THREE.Group>(null);
  const radarBarRef = useRef<THREE.Group>(null);
  const radarRingRef = useRef<THREE.Mesh>(null);
  const towerBeaconRef = useRef<THREE.MeshBasicMaterial>(null);
  const sockRef = useRef<THREE.Group>(null);
  const beaconInstRef = useRef<THREE.InstancedMesh>(null);

  const takeoffProgRef = useRef(1.0);
  const radarPulseRef = useRef(1.0);
  const lastTakeoffRef = useRef(planeTakeoffCount);
  const lastRadarRef = useRef(radarPulseCount);
  const flightPosTmp = useMemo(() => new THREE.Vector3(), []);
  const projTmp = useMemo(() => new THREE.Vector3(), []);

  const ramp = useMemo(() => getToonRamp(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  // Load & toon-style ALL CC0 Kenney models (3 new BA GLBs + 6 reused NARL GLBs)
  const cargoPlane = useToonClone('/models/ba/craft_cargoA.glb', ramp);
  const speederPlane = useToonClone('/models/ba/craft_speederA.glb', ramp);
  const roundHangar = useToonClone('/models/ba/hangar_roundGlass.glb', ramp);
  const desk = useToonClone('/models/narl/desk_computer.glb', ramp);
  const chair = useToonClone('/models/narl/desk_chairArms.glb', ramp);
  const screenUnit = useToonClone('/models/narl/desk_computerScreen.glb', ramp);
  const treeA = useToonClone('/models/narl/tree_default.glb', ramp);
  const treeB = useToonClone('/models/narl/tree_default.glb', ramp);
  const rockSmall = useToonClone('/models/narl/rock_smallA.glb', ramp);
  const bushA = useToonClone('/models/narl/plant_bush.glb', ramp);
  const bushB = useToonClone('/models/narl/plant_bush.glb', ramp);

  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 14), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.65, 0.055, 6, 28), []);

  // Stable materials created once — hover glow mutates emissive in place (zero disposal churn!)
  const mats = useMemo(
    () => ({
      cream: new THREE.MeshToonMaterial({
        color: '#EFE6D2',
        emissive: '#000000',
        emissiveIntensity: 0,
        gradientMap: ramp,
      }),
      navy: new THREE.MeshToonMaterial({ color: '#22324A', gradientMap: ramp }),
      darkMetal: new THREE.MeshToonMaterial({ color: '#2B353B', gradientMap: ramp }),
      metal: new THREE.MeshToonMaterial({ color: '#8C918E', gradientMap: ramp }),
      saffron: new THREE.MeshToonMaterial({
        color: PALETTE.saffron,
        emissive: '#000000',
        emissiveIntensity: 0,
        gradientMap: ramp,
      }),
      red: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
      glass: new THREE.MeshBasicMaterial({ color: '#FFE39D', transparent: true, opacity: 0.85 }),
      lampBulb: new THREE.MeshBasicMaterial({ color: '#FFE69A' }),
      warmGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#FFCE6B',
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      shadow: new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      }),
      radarRing: new THREE.MeshBasicMaterial({
        color: '#FFD447',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      }),
    }),
    [glowTex, ramp, shadowTex],
  );

  // Update emissive glow in place when hoveredTarget changes
  useEffect(() => {
    setGroupHighlight(cargoPlane, hoveredTarget === 'plane', 0.48);
    setGroupHighlight(roundHangar, hoveredTarget === 'radar', 0.46);
    setGroupHighlight(desk, hoveredTarget === 'desk', 0.42);
    setGroupHighlight(screenUnit, hoveredTarget === 'desk', 0.42);
    mats.cream.emissive.set(hoveredTarget === 'radar' ? '#F7C843' : '#000000');
    mats.cream.emissiveIntensity = hoveredTarget === 'radar' ? 0.28 : 0;
    mats.saffron.emissive.set(hoveredTarget === 'radar' ? '#FFD447' : '#000000');
    mats.saffron.emissiveIntensity = hoveredTarget === 'radar' ? 0.65 : 0;
  }, [cargoPlane, desk, hoveredTarget, mats, roundHangar, screenUnit]);

  // Place 10 glowing runway edge beacons
  useEffect(() => {
    if (!beaconInstRef.current) return;
    const dummy = new THREE.Object3D();
    let i = 0;
    for (let bx = 0; bx < 5; bx++) {
      const x = -2.85 + bx * 1.42;
      for (const z of [-1.72, -0.36]) {
        dummy.position.set(x, 0.16, z);
        dummy.scale.setScalar(0.11);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        beaconInstRef.current.setMatrixAt(i++, dummy.matrix);
      }
    }
    beaconInstRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      boxGeo.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      ringGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [boxGeo, cylGeo, mats, planeGeo, ringGeo, sphereGeo]);

  // Update pointer cursor cleanly on hover
  useEffect(() => {
    document.body.style.cursor = hoveredTarget ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredTarget]);

  // Launch plane takeoff when triggered by keyboard button
  useEffect(() => {
    if (planeTakeoffCount > lastTakeoffRef.current) {
      lastTakeoffRef.current = planeTakeoffCount;
      takeoffProgRef.current = 0;
    }
  }, [planeTakeoffCount]);

  // Trigger radar sweep ring when triggered by keyboard button
  useEffect(() => {
    if (radarPulseCount > lastRadarRef.current) {
      lastRadarRef.current = radarPulseCount;
      radarPulseRef.current = 0;
    }
  }, [radarPulseCount]);

  const handlePlaneClick = useCallback(() => {
    takeoffProgRef.current = 0;
    onInteract('plane');
  }, [onInteract]);

  const handleRadarClick = useCallback(() => {
    radarPulseRef.current = 0;
    onInteract('radar');
  }, [onInteract]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Main interactive plane takeoff / flight / landing cycle
    let planePosX = -0.1;
    let planePosY = 0.16;
    let planePosZ = -1.04;
    if (takeoffProgRef.current < 1.0) {
      takeoffProgRef.current = Math.min(1.0, takeoffProgRef.current + dt / 4.4);
      const pose = sampleFlightPose(takeoffProgRef.current, flightPosTmp);
      planePosX = flightPosTmp.x;
      planePosY = flightPosTmp.y;
      planePosZ = flightPosTmp.z;
      if (planeRef.current) {
        planeRef.current.position.set(planePosX, planePosY, planePosZ);
        planeRef.current.rotation.order = 'YXZ';
        planeRef.current.rotation.set(pose.pitch, pose.yaw, pose.roll);
      }
      if (planeShadowRef.current) {
        const alt = Math.max(0, planePosY - 0.16);
        const s = Math.max(0.32, 1 - alt * 0.22);
        planeShadowRef.current.position.set(planePosX, 0.135, planePosZ);
        planeShadowRef.current.scale.set(2.9 * s, 1.5 * s, 1);
        (planeShadowRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0.1, 0.56 - alt * 0.18);
      }
    } else if (planeRef.current) {
      planeRef.current.position.set(-0.1, 0.16, -1.04);
      planeRef.current.rotation.order = 'YXZ';
      planeRef.current.rotation.set(0, Math.PI / 2, 0);
      if (planeShadowRef.current) {
        planeShadowRef.current.position.set(-0.1, 0.135, -1.04);
        planeShadowRef.current.scale.set(2.9, 1.5, 1);
        (planeShadowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.56;
      }
    }

    // 2. Background circling speeder craft overhead
    if (circlingPlaneRef.current) {
      const ang = t * 0.48;
      const cx = Math.cos(ang) * 2.95;
      const cz = Math.sin(ang) * 1.9 - 0.65;
      circlingPlaneRef.current.position.set(cx, 3.35 + Math.sin(ang * 2) * 0.16, cz);
      // Tangent heading along orbit
      circlingPlaneRef.current.rotation.y = Math.atan2(-Math.sin(ang) * 2.95, Math.cos(ang) * 1.9);
    }

    // 3. Control tower radar continuous spin + burst pulse on click/keyboard
    const pulsing = radarPulseRef.current < 1.0;
    if (pulsing) {
      radarPulseRef.current = Math.min(1.0, radarPulseRef.current + dt * 0.72);
    }
    if (radarBarRef.current) {
      radarBarRef.current.rotation.y += dt * (pulsing ? 5.6 : 1.25);
    }
    if (radarRingRef.current) {
      if (pulsing) {
        const rp = radarPulseRef.current;
        radarRingRef.current.visible = true;
        radarRingRef.current.scale.setScalar(0.75 + rp * 3.8);
        (radarRingRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - rp) * 0.92;
      } else {
        radarRingRef.current.visible = false;
      }
    }
    if (towerBeaconRef.current) {
      const p = 0.5 + 0.5 * Math.sin(t * (pulsing ? 12 : 4.2));
      towerBeaconRef.current.color.setRGB(0.95, pulsing ? 0.78 * p + 0.2 : 0.24 + p * 0.24, 0.14);
    }

    // 4. Windsock gentle breeze
    if (sockRef.current) sockRef.current.rotation.y = 0.22 + Math.sin(t * 1.4) * 0.22;

    // 5. Floating HTML hover label tracking hovered 3D object
    const lblEl = hoverLabelRef?.current;
    if (lblEl) {
      if (!hoveredTarget) {
        lblEl.style.opacity = '0';
      } else {
        const anchors: Record<BaInteractTarget, [number, number, number]> = {
          plane: [BA_WORLD_CENTER[0] + planePosX, BA_WORLD_CENTER[1] + planePosY + 1.15, BA_WORLD_CENTER[2] + planePosZ],
          radar: [BA_WORLD_CENTER[0] - 2.55, BA_WORLD_CENTER[1] + 3.65, BA_WORLD_CENTER[2] + 0.25],
          desk: [BA_WORLD_CENTER[0] + 1.55, BA_WORLD_CENTER[1] + 1.85, BA_WORLD_CENTER[2] + 1.18],
        };
        const a = anchors[hoveredTarget];
        projTmp.set(a[0], a[1], a[2]).project(camera);
        const sx = (projTmp.x * 0.5 + 0.5) * size.width;
        const sy = (-projTmp.y * 0.5 + 0.5) * size.height;
        lblEl.textContent = HOVER_LABELS[hoveredTarget];
        lblEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        lblEl.style.opacity = '1';
      }
    }
  });

  return (
    <group name="ba-cc0-pad">
      {/* Low front-left signboard face */}
      <mesh
        position={[signOffset[0], signOffset[1] + 0.36, signOffset[2] + 0.058]}
        scale={[2.28, 0.5, 1]}
        geometry={planeGeo}
      >
        <meshBasicMaterial map={signTexture} color="#FFFFFF" />
      </mesh>

      {/* Soft painted contact shadows under hangar/tower, plane, and desk */}
      <mesh position={[-2.55, 0.125, 0.25]} rotation={[-Math.PI / 2, 0, 0]} scale={[3.0, 2.7, 1]} geometry={planeGeo} material={mats.shadow} />
      <mesh ref={planeShadowRef} position={[-0.1, 0.135, -1.04]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.9, 1.5, 1]} geometry={planeGeo} material={mats.shadow} />
      <mesh position={[1.55, 0.125, 1.18]} rotation={[-Math.PI / 2, 0, 0]} scale={[3.2, 2.2, 1]} geometry={planeGeo} material={mats.shadow} />

      {/* Reused CC0 Trees, Rocks & Bushes (Kenney Nature Kit via /models/narl/, 0 KB extra) */}
      <primitive object={treeA} position={[-3.75, 0.11, -1.75]} scale={1.05} rotation={[0, 0.4, 0]} />
      <primitive object={treeB} position={[3.45, 0.11, -2.1]} scale={0.92} rotation={[0, 2.2, 0]} />
      <primitive object={rockSmall} position={[-3.35, 0.11, 1.25]} scale={1.2} rotation={[0, 0.8, 0]} />
      <primitive object={bushA} position={[-1.45, 0.11, 1.45]} scale={1.25} />
      <primitive object={bushB} position={[3.2, 0.11, 0.55]} scale={1.25} />

      {/* Painted runway with glowing edge lights (zero logos) */}
      <mesh position={[0.1, 0.13, -1.04]} rotation={[-Math.PI / 2, 0, 0]} material={runwayMat}>
        <planeGeometry args={[6.9, 1.48]} />
      </mesh>
      <instancedMesh ref={beaconInstRef} args={[sphereGeo, mats.lampBulb, 10]} />

      {/* 1. INTERACTIVE PLANE (Kenney Space Kit craft_cargoA.glb, CC0 — zero logos) */}
      <group
        ref={planeRef}
        position={[-0.1, 0.16, -1.04]}
        rotation={[0, Math.PI / 2, 0]}
        name="ba-interactive-plane"
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange('plane');
        }}
        onPointerOut={() => onHoverChange(null)}
        onClick={(e) => {
          e.stopPropagation();
          handlePlaneClick();
        }}
      >
        <primitive object={cargoPlane} scale={1.12} />
      </group>

      {/* Background circling craft (Kenney Space Kit craft_speederA.glb, CC0 — zero logos) */}
      <group ref={circlingPlaneRef} position={[2.6, 3.35, -0.65]} name="ba-circling-plane">
        <primitive object={speederPlane} scale={0.44} />
      </group>

      {/* 2. INTERACTIVE CONTROL TOWER & RADAR (Kenney hangar_roundGlass.glb base + tower) */}
      <group
        position={[-2.55, 0.12, 0.25]}
        name="ba-interactive-radar"
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange('radar');
        }}
        onPointerOut={() => onHoverChange(null)}
        onClick={(e) => {
          e.stopPropagation();
          handleRadarClick();
        }}
      >
        {/* Sculpted CC0 round glass terminal base */}
        <primitive object={roundHangar} scale={[0.62, 0.72, 0.62]} rotation={[0, 0.35, 0]} />

        {/* Warm glowing tower deck & shaft rising cleanly from base */}
        <mesh position={[0, 1.42, 0]} scale={[0.82, 1.15, 0.82]} geometry={cylGeo} material={mats.cream} />
        <mesh position={[0, 1.72, 0]} scale={[0.86, 0.16, 0.86]} geometry={cylGeo} material={mats.navy} />
        <mesh position={[0, 2.08, 0]} scale={[1.26, 0.16, 1.26]} geometry={cylGeo} material={mats.darkMetal} />
        <mesh position={[0, 2.42, 0]} scale={[1.18, 0.52, 1.18]} geometry={cylGeo} material={mats.glass} />
        <mesh position={[0, 2.42, 0.45]} scale={[1.85, 1.25, 1]} geometry={planeGeo} material={mats.warmGlow} />
        <mesh position={[0, 2.74, 0]} scale={[1.34, 0.15, 1.34]} geometry={cylGeo} material={mats.navy} />

        {/* Rotating radar bar + golden click sweep ring */}
        <group ref={radarBarRef} position={[0, 2.95, 0]}>
          <mesh scale={[1.05, 0.14, 0.18]} geometry={boxGeo} material={mats.saffron} />
          <mesh position={[0, 0.11, 0]} scale={[0.3, 0.14, 0.24]} geometry={cylGeo} material={mats.darkMetal} />
        </group>
        <mesh
          ref={radarRingRef}
          visible={false}
          position={[0, 2.95, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={ringGeo}
          material={mats.radarRing}
        />

        {/* Beacon mast */}
        <mesh position={[0.42, 3.1, -0.2]} scale={[0.045, 0.62, 0.045]} geometry={cylGeo} material={mats.metal} />
        <mesh position={[0.42, 3.44, -0.2]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshBasicMaterial ref={towerBeaconRef} color="#E0452F" />
        </mesh>
      </group>

      {/* 3. INTERACTIVE DATA DESK (Reuses CC0 NARL desk, chair & screen + crisp BA charts!) */}
      <group
        position={[1.55, 0.12, 1.18]}
        rotation={[0, -0.2, 0]}
        name="ba-interactive-desk"
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange('desk');
        }}
        onPointerOut={() => onHoverChange(null)}
        onClick={(e) => {
          e.stopPropagation();
          onInteract('desk');
        }}
      >
        <primitive object={desk} position={[-0.1, 0, 0]} scale={1.72} rotation={[0, Math.PI, 0]} />
        <primitive object={chair} position={[0.05, 0, 0.72]} scale={1.72} rotation={[0, Math.PI, 0]} />
        <primitive object={screenUnit} position={[0.52, 0, -0.14]} scale={1.4} />

        {/* Warm ambient screen glow */}
        <mesh position={[0, 1.05, 0.18]} scale={[2.35, 1.25, 1]} geometry={planeGeo} material={mats.warmGlow} />

        {/* Twin crisp data-cleaning & chart monitors */}
        <mesh position={[-0.46, 1.12, -0.12]} scale={[0.88, 0.56, 0.07]} geometry={boxGeo} material={mats.darkMetal} />
        <mesh position={[-0.46, 1.12, -0.075]} scale={[0.78, 0.46, 1]} geometry={planeGeo} material={screenMats.table} />
        <mesh position={[0.48, 1.12, -0.12]} scale={[0.88, 0.56, 0.07]} geometry={boxGeo} material={mats.darkMetal} />
        <mesh position={[0.48, 1.12, -0.075]} scale={[0.78, 0.46, 1]} geometry={planeGeo} material={screenMats.chart} />
      </group>

      {/* Waving striped windsock */}
      <group position={[3.15, 0.12, -0.45]}>
        <mesh position={[0, 1.15, 0]} scale={[0.08, 2.25, 0.08]} geometry={cylGeo} material={mats.metal} />
        <group ref={sockRef} position={[0, 2.18, 0]}>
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
  );
}

export const BaCc0Pad = memo(function BaCc0Pad(props: BaCc0PadProps) {
  return (
    <Suspense fallback={null}>
      <BaCc0Inner {...props} />
    </Suspense>
  );
});
