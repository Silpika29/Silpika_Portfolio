import { memo, Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  PALETTE,
  getContactShadowTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

export type NarlInteractTarget = 'dish' | 'screens' | 'satellite' | 'avatar';

export interface NarlCc0PadProps {
  /** Shared live callback triggered on click/tap/keyboard for any of the 4 objects */
  onInteract: (target: NarlInteractTarget) => void;
  /** External trigger counter bumped when user activates Dish via keyboard button */
  dishPulseCount: number;
  /** External trigger counter bumped when user activates Avatar via keyboard button */
  avatarWaveCount: number;
  /** Shared hover label ref (zero React re-renders per frame) */
  hoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  /** Shared hovered state */
  hoveredTarget: NarlInteractTarget | null;
  onHoverChange: (target: NarlInteractTarget | null) => void;
  /** Moving telemetry canvas textures passed from ExperienceIsland */
  screenMats: {
    wave: THREE.MeshBasicMaterial;
    bars: THREE.MeshBasicMaterial;
    line: THREE.MeshBasicMaterial;
  };
  /** Signboard texture passed from ExperienceIsland */
  signTexture: THREE.CanvasTexture;
  signOffset: [number, number, number];
}

const MODEL_PATHS = [
  '/models/narl/satelliteDish_large.glb',
  '/models/narl/satelliteDish_detailed.glb',
  '/models/narl/hangar_smallA.glb',
  '/models/narl/desk_computer.glb',
  '/models/narl/desk_chairArms.glb',
  '/models/narl/desk_computerScreen.glb',
  '/models/narl/machine_wireless.glb',
  '/models/narl/tree_default.glb',
  '/models/narl/rock_largeA.glb',
  '/models/narl/rock_smallA.glb',
  '/models/narl/plant_bush.glb',
  '/models/narl/character-female-a.glb',
] as const;

MODEL_PATHS.forEach((p) => useGLTF.preload(p));

const HOVER_LABELS: Record<NarlInteractTarget, string> = {
  dish: 'Dish · Turn & send signal',
  screens: 'Screens · Spot the anomaly',
  satellite: 'Satellite · Internship fact',
  avatar: 'Avatar · Wave & role',
};

/** Maps raw Kenney CC0 PBR material names onto one cohesive warm-night toon palette. */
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
    col = PALETTE.terracotta;
  } else if (name.includes('metaldark')) {
    col = '#2E3A42';
  } else if (name.includes('dark')) {
    col = '#1E2326';
  } else if (name.includes('metal')) {
    col = '#EFE6D2';
  } else if (name.includes('leaf') || name.includes('grass')) {
    col = '#3E8C72';
  } else if (name.includes('wood') || name.includes('dirt')) {
    col = '#7C5A3C';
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

function useToonClone(url: string, ramp: THREE.DataTexture, highlight: boolean, isSkinned = false) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const wrapper = new THREE.Group();
    const clone = isSkinned ? skeletonClone(scene) : scene.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        obj.material = makeToonForKenney(origMat, ramp, highlight);
        obj.frustumCulled = false;
      }
    });
    if (!isSkinned) {
      // Recenter static Kenney kit GLB so X/Z sit dead-center on [0,0] and base rests flush on Y=0
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const center = box.getCenter(new THREE.Vector3());
      clone.position.set(-center.x, -box.min.y, -center.z);
    }
    wrapper.add(clone);
    return wrapper;
  }, [highlight, isSkinned, ramp, scene]);
}

function NarlCc0Inner({
  onInteract,
  dishPulseCount,
  avatarWaveCount,
  hoverLabelRef,
  hoveredTarget,
  onHoverChange,
  screenMats,
  signTexture,
  signOffset,
}: NarlCc0PadProps) {
  const { camera, size } = useThree();
  const dishYawRef = useRef<THREE.Group>(null);
  const satRef = useRef<THREE.Group>(null);
  const satBlinkMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const avatarGroupRef = useRef<THREE.Group>(null);
  const pointerYawRef = useRef(0);
  const pulseProgressRef = useRef(1.2);
  const waveTimerRef = useRef(0);
  const projTmp = useMemo(() => new THREE.Vector3(), []);
  const lastPulseCountRef = useRef(dishPulseCount);
  const lastWaveCountRef = useRef(avatarWaveCount);

  const ramp = useMemo(() => getToonRamp(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  // Load & toon-style ALL CC0 Kenney models
  const dishLarge = useToonClone('/models/narl/satelliteDish_large.glb', ramp, hoveredTarget === 'dish');
  const dishAux = useToonClone('/models/narl/satelliteDish_detailed.glb', ramp, false);
  const hangar = useToonClone('/models/narl/hangar_smallA.glb', ramp, false);
  const desk = useToonClone('/models/narl/desk_computer.glb', ramp, false);
  const chair = useToonClone('/models/narl/desk_chairArms.glb', ramp, false);
  const screenUnit = useToonClone('/models/narl/desk_computerScreen.glb', ramp, hoveredTarget === 'screens');
  const wireless = useToonClone('/models/narl/machine_wireless.glb', ramp, false);
  const treeA = useToonClone('/models/narl/tree_default.glb', ramp, false);
  const treeB = useToonClone('/models/narl/tree_default.glb', ramp, false);
  const rockBig = useToonClone('/models/narl/rock_largeA.glb', ramp, false);
  const rockSmall = useToonClone('/models/narl/rock_smallA.glb', ramp, false);
  const bushA = useToonClone('/models/narl/plant_bush.glb', ramp, false);
  const bushB = useToonClone('/models/narl/plant_bush.glb', ramp, false);
  const avatar = useToonClone('/models/narl/character-female-a.glb', ramp, hoveredTarget === 'avatar', true);

  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.52, 0.042, 6, 24), []);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);

  const mats = useMemo(
    () => ({
      creamWall: new THREE.MeshToonMaterial({ color: '#EFE6D2', gradientMap: ramp }),
      tealRoof: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
      warmFloor: new THREE.MeshToonMaterial({ color: '#5E4B3B', gradientMap: ramp }),
      gold: new THREE.MeshToonMaterial({
        color: PALETTE.sun,
        emissive: hoveredTarget === 'satellite' ? '#F7C843' : '#000000',
        emissiveIntensity: hoveredTarget === 'satellite' ? 0.6 : 0,
        gradientMap: ramp,
      }),
      solar: new THREE.MeshToonMaterial({
        color: '#216A73',
        emissive: hoveredTarget === 'satellite' ? '#4CD4C5' : '#000000',
        emissiveIntensity: hoveredTarget === 'satellite' ? 0.45 : 0,
        gradientMap: ramp,
      }),
      warmGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#FFCE6B',
        transparent: true,
        opacity: 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      shadow: new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
      pulseRing: new THREE.MeshBasicMaterial({
        color: '#FFD447',
        transparent: true,
        opacity: 0,
      }),
    }),
    [glowTex, hoveredTarget, ramp, shadowTex],
  );

  useEffect(() => {
    return () => {
      boxGeo.dispose();
      planeGeo.dispose();
      ringGeo.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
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

  // Fire dish signal burst when keyboard button activates dish
  useEffect(() => {
    if (dishPulseCount > lastPulseCountRef.current) {
      lastPulseCountRef.current = dishPulseCount;
      pulseProgressRef.current = 0;
    }
  }, [dishPulseCount]);

  // Trigger friendly wave when keyboard button activates avatar
  useEffect(() => {
    if (avatarWaveCount > lastWaveCountRef.current) {
      lastWaveCountRef.current = avatarWaveCount;
      waveTimerRef.current = 2.0;
    }
  }, [avatarWaveCount]);

  const handleDishClick = useCallback(() => {
    pulseProgressRef.current = 0;
    onInteract('dish');
  }, [onInteract]);

  const handleAvatarClick = useCallback(() => {
    waveTimerRef.current = 2.0;
    onInteract('avatar');
  }, [onInteract]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Dish smoothly tracks pointer yaw when hovered/moving on pad, else slow scan
    const targetYaw = hoveredTarget === 'dish' ? pointerYawRef.current : Math.sin(t * 0.35) * 0.42;
    if (dishYawRef.current) {
      dishYawRef.current.rotation.y = THREE.MathUtils.damp(dishYawRef.current.rotation.y, targetYaw, 6, dt);
    }

    // Orbiting satellite above the station
    const satX = -0.35 + Math.sin(t * 0.45) * 0.9;
    const satY = 4.65 + Math.cos(t * 0.85) * 0.14;
    if (satRef.current) {
      satRef.current.position.set(satX, satY, -0.45);
      satRef.current.rotation.set(0.16, t * 0.25, 0.08);
    }

    // Continuous upward signal rings from dish to satellite
    let blink = false;
    ringRefs.current.forEach((ring, i) => {
      if (!ring) return;
      const p = (t * 0.55 + i / 3) % 1;
      ring.position.set(
        THREE.MathUtils.lerp(-0.55, satX, p),
        THREE.MathUtils.lerp(2.4, satY - 0.18, p),
        -0.45,
      );
      ring.scale.setScalar(0.5 + p * 1.45);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
      if (p > 0.88) blink = true;
    });

    // Bright golden pulse burst triggered by clicking Dish!
    if (pulseRingRef.current) {
      if (pulseProgressRef.current < 1.0) {
        pulseProgressRef.current = Math.min(1.0, pulseProgressRef.current + dt * 1.15);
        const pp = pulseProgressRef.current;
        pulseRingRef.current.visible = true;
        pulseRingRef.current.position.set(
          THREE.MathUtils.lerp(-0.55, satX, pp),
          THREE.MathUtils.lerp(2.15, satY - 0.1, pp),
          -0.45,
        );
        pulseRingRef.current.scale.setScalar(0.6 + pp * 2.35);
        (pulseRingRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - pp) * 0.98;
        if (pp > 0.78) blink = true;
      } else {
        pulseRingRef.current.visible = false;
      }
    }

    if (satBlinkMatRef.current) {
      satBlinkMatRef.current.color.set(blink ? '#FFF4B8' : '#E0452F');
    }

    // Friendly excited wave bounce on Avatar when clicked/tapped!
    if (avatarGroupRef.current) {
      if (waveTimerRef.current > 0) {
        waveTimerRef.current = Math.max(0, waveTimerRef.current - dt);
        avatarGroupRef.current.rotation.z = Math.sin(t * 14) * 0.16;
        avatarGroupRef.current.position.y = 0.14 + Math.abs(Math.sin(t * 9)) * 0.14;
      } else {
        avatarGroupRef.current.rotation.z = THREE.MathUtils.damp(avatarGroupRef.current.rotation.z, 0, 8, dt);
        avatarGroupRef.current.position.y = THREE.MathUtils.damp(avatarGroupRef.current.position.y, 0.14, 8, dt);
      }
    }

    // Floating HTML hover label tracking hovered 3D object
    const lblEl = hoverLabelRef?.current;
    if (lblEl) {
      if (!hoveredTarget) {
        lblEl.style.opacity = '0';
      } else {
        const anchors: Record<NarlInteractTarget, [number, number, number]> = {
          dish: [36.4 - 0.55, 1.32 + 2.8, -10.4 - 0.45],
          screens: [36.4 + 1.9, 1.32 + 2.1, -10.4 - 0.2],
          satellite: [36.4 + satX, 1.32 + satY + 0.55, -10.4 - 0.45],
          avatar: [36.4 + 0.95, 1.32 + 1.65, -10.4 + 1.15],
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
    <group name="narl-cc0-pad">
      {/* Low front-left signboard face */}
      <mesh
        position={[signOffset[0], signOffset[1] + 0.36, signOffset[2] + 0.058]}
        scale={[2.28, 0.5, 1]}
        geometry={planeGeo}
      >
        <meshBasicMaterial map={signTexture} color="#FFFFFF" />
      </mesh>

      {/* Soft painted contact shadows under main assets */}
      <mesh position={[-0.55, 0.125, -0.45]} rotation={[-Math.PI / 2, 0, 0]} scale={[3.2, 3.0, 1]} geometry={planeGeo} material={mats.shadow} />
      <mesh position={[1.85, 0.125, -0.2]} rotation={[-Math.PI / 2, 0, 0]} scale={[3.6, 2.8, 1]} geometry={planeGeo} material={mats.shadow} />
      <mesh position={[-2.9, 0.125, -0.9]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.4, 2.4, 1]} geometry={planeGeo} material={mats.shadow} />

      {/* CC0 Trees, Rocks & Bushes (Kenney Nature Kit, CC0) */}
      <primitive object={treeA} position={[-3.35, 0.11, -1.6]} scale={1.1} rotation={[0, 0.6, 0]} />
      <primitive object={treeB} position={[3.35, 0.11, -1.7]} scale={0.95} rotation={[0, 1.9, 0]} />
      <primitive object={rockBig} position={[-2.4, 0.11, 0.85]} scale={1.25} rotation={[0, 0.5, 0]} />
      <primitive object={rockSmall} position={[0.45, 0.11, 1.35]} scale={1.35} rotation={[0, 1.2, 0]} />
      <primitive object={bushA} position={[-1.95, 0.11, -1.75]} scale={1.45} />
      <primitive object={bushB} position={[3.05, 0.11, 0.75]} scale={1.35} />

      {/* Secondary radar dish & wireless relay (Kenney Space Kit, CC0) */}
      <primitive object={dishAux} position={[-2.35, 0.12, -0.75]} scale={1.75} rotation={[0, 0.45, 0]} />
      <primitive object={wireless} position={[-1.5, 0.12, -1.85]} scale={1.25} rotation={[0, 0.25, 0]} />

      {/* 1. INTERACTIVE MAIN DISH (Kenney Space Kit satelliteDish_large.glb, CC0) */}
      <group
        position={[-0.55, 0.12, -0.45]}
        name="narl-interactive-dish"
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange('dish');
        }}
        onPointerMove={(e) => {
          e.stopPropagation();
          pointerYawRef.current = THREE.MathUtils.clamp((e.point.x - (36.4 - 0.55)) * 0.6, -1.1, 1.1);
        }}
        onPointerOut={() => onHoverChange(null)}
        onClick={(e) => {
          e.stopPropagation();
          handleDishClick();
        }}
      >
        <group ref={dishYawRef}>
          <primitive object={dishLarge} position={[0, 0, 0]} scale={2.6} rotation={[0, Math.PI - 0.35, 0]} />
        </group>
      </group>

      {/* 2. CONTROL ROOM (Kenney Space Kit hangar_smallA.glb behind + open warm control room front!) */}
      <group position={[1.85, 0.12, -0.2]} name="narl-control-room">
        {/* CC0 Hangar shell framing rear */}
        <primitive object={hangar} position={[0, 0, -1.25]} scale={[1.38, 1.55, 0.42]} />

        {/* Open-front cream plaster control room with warm window glow */}
        <mesh position={[0, 0.06, 0]} scale={[2.65, 0.12, 1.85]} geometry={boxGeo} material={mats.warmFloor} />
        <mesh position={[0, 0.96, -0.84]} scale={[2.65, 1.75, 0.14]} geometry={boxGeo} material={mats.creamWall} />
        <mesh position={[-1.26, 0.96, 0]} scale={[0.14, 1.75, 1.85]} geometry={boxGeo} material={mats.creamWall} />
        <mesh position={[1.26, 0.96, 0]} scale={[0.14, 1.75, 1.85]} geometry={boxGeo} material={mats.creamWall} />
        <mesh position={[0, 1.88, 0]} scale={[2.82, 0.16, 2.02]} geometry={boxGeo} material={mats.tealRoof} />

        {/* Soft warm interior glow */}
        <mesh position={[0, 1.05, 0.12]} scale={[2.45, 1.55, 1]} geometry={planeGeo} material={mats.warmGlow} />

        {/* CC0 Desk & Chair (Kenney Space Kit, CC0) */}
        <primitive object={desk} position={[-0.25, 0.12, -0.28]} scale={2.05} />
        <primitive object={chair} position={[0.05, 0.12, 0.35]} scale={2.05} rotation={[0, Math.PI, 0]} />

        {/* INTERACTIVE SCREENS (CC0 desk_computerScreen.glb + 3 live moving telemetry monitors!) */}
        <group
          name="narl-interactive-screens"
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverChange('screens');
          }}
          onPointerOut={() => onHoverChange(null)}
          onClick={(e) => {
            e.stopPropagation();
            onInteract('screens');
          }}
        >
          <primitive object={screenUnit} position={[0.55, 0.12, -0.28]} scale={1.7} />
          <mesh position={[-0.72, 1.24, -0.76]} scale={[0.66, 0.44, 1]} geometry={planeGeo} material={screenMats.wave} />
          <mesh position={[0.0, 1.24, -0.76]} scale={[0.66, 0.44, 1]} geometry={planeGeo} material={screenMats.bars} />
          <mesh position={[0.72, 1.24, -0.76]} scale={[0.66, 0.44, 1]} geometry={planeGeo} material={screenMats.line} />
        </group>
      </group>

      {/* 3. INTERACTIVE AVATAR (Kenney Mini Characters character-female-a.glb, CC0) */}
      <group
        ref={avatarGroupRef}
        position={[1.05, 0.14, 1.05]}
        name="narl-interactive-avatar"
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange('avatar');
        }}
        onPointerOut={() => onHoverChange(null)}
        onClick={(e) => {
          e.stopPropagation();
          handleAvatarClick();
        }}
      >
        <primitive object={avatar} scale={1.75} rotation={[0, 0.25, 0]} />
      </group>

      {/* Upward signal rings + dish-click golden burst */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => { ringRefs.current[i] = el; }} rotation={[Math.PI / 2, 0, 0]} geometry={ringGeo}>
          <meshBasicMaterial color={i % 2 === 0 ? '#F7C843' : '#6CE5D8'} transparent opacity={0.5} />
        </mesh>
      ))}
      <mesh ref={pulseRingRef} visible={false} rotation={[Math.PI / 2, 0, 0]} geometry={ringGeo} material={mats.pulseRing} />

      {/* 4. INTERACTIVE SATELLITE */}
      <group
        ref={satRef}
        position={[-0.35, 4.65, -0.45]}
        name="narl-interactive-satellite"
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange('satellite');
        }}
        onPointerOut={() => onHoverChange(null)}
        onClick={(e) => {
          e.stopPropagation();
          onInteract('satellite');
        }}
      >
        <mesh scale={[0.58, 0.44, 0.44]} geometry={boxGeo} material={mats.gold} />
        <mesh position={[-0.98, 0, 0]} scale={[1.24, 0.05, 0.58]} geometry={boxGeo} material={mats.solar} />
        <mesh position={[0.98, 0, 0]} scale={[1.24, 0.05, 0.58]} geometry={boxGeo} material={mats.solar} />
        <mesh position={[0, 0.3, 0]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshBasicMaterial ref={satBlinkMatRef} color="#E0452F" />
        </mesh>
      </group>
    </group>
  );
}

export const NarlCc0Pad = memo(function NarlCc0Pad(props: NarlCc0PadProps) {
  return (
    <Suspense fallback={null}>
      <NarlCc0Inner {...props} />
    </Suspense>
  );
});
