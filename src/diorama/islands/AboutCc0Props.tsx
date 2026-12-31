import { memo, Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  PALETTE,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

export type AboutInteractTarget = 'laptop' | 'lamp' | 'tumbler';

export interface AboutCc0Props {
  lampOn: boolean;
  steamBoostCount: number;
  hoveredTarget: AboutInteractTarget | null;
  hoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  isActive: boolean;
  screenMat: THREE.MeshBasicMaterial;
  onInteract: (target: AboutInteractTarget) => void;
  onHoverChange: (target: AboutInteractTarget | null) => void;
}

// World origin of the open room inside AboutDeskIsland:
// About island center [152, 2.6, -12] + room offset [0, 0.08, -0.15]
const ABOUT_ROOM_WORLD: [number, number, number] = [152, 2.68, -12.15];

const MODEL_PATHS = [
  '/models/about/desk.glb',
  '/models/about/laptop.glb',
  '/models/about/chairDesk.glb',
  '/models/about/lampRoundTable.glb',
  '/models/about/pottedPlant.glb',
] as const;

MODEL_PATHS.forEach((p) => useGLTF.preload(p));

const HOVER_LABELS: Record<AboutInteractTarget, string> = {
  laptop: 'Laptop · Open typing',
  lamp: 'Lamp · Toggle light',
  tumbler: 'Tumbler · Steam burst',
};

function makeAboutToon(orig: THREE.Material, ramp: THREE.DataTexture): THREE.MeshToonMaterial {
  const name = (orig.name || '').toLowerCase();
  const std = orig as THREE.MeshStandardMaterial;
  let col = '#EFE6D2';
  let map: THREE.Texture | null = null;

  if (name.includes('colormap') && std.map) {
    col = '#FFFFFF';
    map = std.map;
  } else if (name.includes('wooddark')) {
    col = '#4A2E1A';
  } else if (name.includes('wood')) {
    col = '#7C5131';
  } else if (name.includes('plant')) {
    col = '#3E8C72';
  } else if (name.includes('lamp')) {
    col = PALETTE.sun;
  } else if (name.includes('carpetdarker')) {
    col = PALETTE.terracotta;
  } else if (name.includes('carpetwhite')) {
    col = '#EFE6D2';
  } else if (name.includes('carpet')) {
    col = '#2E5C57';
  } else if (name.includes('metaldark')) {
    col = '#26292B';
  } else if (name.includes('metalmedium')) {
    col = '#637178';
  } else if (name.includes('metal')) {
    col = '#D5D0C5';
  } else if (std.color) {
    col = `#${std.color.getHexString()}`;
  }

  return new THREE.MeshToonMaterial({
    color: col,
    map,
    gradientMap: ramp,
    emissive: '#000000',
    emissiveIntensity: 0,
  });
}

function useCenteredAboutModel(url: string, ramp: THREE.DataTexture) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const wrapper = new THREE.Group();
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        obj.material = makeAboutToon(origMat, ramp);
        obj.frustumCulled = false;
      }
    });
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -box.min.y, -center.z);
    wrapper.add(clone);
    return { wrapper, size: box.getSize(new THREE.Vector3()) };
  }, [ramp, scene]);
}

function setGroupHighlight(group: THREE.Object3D, active: boolean, color = '#F7C843', intensity = 0.52) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshToonMaterial) {
      obj.material.emissive.set(active ? color : '#000000');
      obj.material.emissiveIntensity = active ? intensity : 0;
    }
  });
}

function AboutCc0Inner({
  lampOn,
  steamBoostCount,
  hoveredTarget,
  hoverLabelRef,
  isActive,
  screenMat,
  onInteract,
  onHoverChange,
}: AboutCc0Props) {
  const { camera, size } = useThree();
  const steamInstRef = useRef<THREE.InstancedMesh>(null);
  const lampGlowRef = useRef<THREE.Mesh>(null);
  const deskPoolRef = useRef<THREE.Mesh>(null);
  const torsoRef = useRef<THREE.Mesh>(null);
  const armLRef = useRef<THREE.Mesh>(null);
  const armRRef = useRef<THREE.Mesh>(null);
  const steamBoostTimerRef = useRef(0);
  const lastSteamBoostRef = useRef(steamBoostCount);
  const projTmp = useMemo(() => new THREE.Vector3(), []);
  const dummyTmp = useMemo(() => new THREE.Object3D(), []);
  const steamColTmp = useMemo(() => new THREE.Color('#EFE6D2'), []);

  const ramp = useMemo(() => getToonRamp(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  // Load 6 self-contained Kenney Furniture Kit CC0 GLBs (78.8 KB total)
  const deskAsset = useCenteredAboutModel('/models/about/desk.glb', ramp);
  const laptopAsset = useCenteredAboutModel('/models/about/laptop.glb', ramp);
  const chairAsset = useCenteredAboutModel('/models/about/chairDesk.glb', ramp);
  const lampAsset = useCenteredAboutModel('/models/about/lampRoundTable.glb', ramp);
  const plantAsset = useCenteredAboutModel('/models/about/pottedPlant.glb', ramp);

  // Exact scaled desk surface Y so laptop, lamp, tumbler & books rest flush!
  const deskScale: [number, number, number] = [4.6, 3.0, 2.5];
  const deskTopY = deskAsset.size.y * deskScale[1];

  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 14), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const mats = useMemo(
    () => ({
      steel: new THREE.MeshToonMaterial({
        color: '#D8D6D0',
        emissive: '#000000',
        emissiveIntensity: 0,
        gradientMap: ramp,
      }),
      coffee: new THREE.MeshToonMaterial({ color: '#4A2B18', gradientMap: ramp }),
      hoodie: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
      pants: new THREE.MeshToonMaterial({ color: '#24201E', gradientMap: ramp }),
      skin: new THREE.MeshToonMaterial({ color: '#C68B62', gradientMap: ramp }),
      hair: new THREE.MeshToonMaterial({ color: '#221713', gradientMap: ramp }),
      lampGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#FFE082',
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      deskPool: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#FFCE6B',
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      steam: new THREE.MeshBasicMaterial({
        color: '#EFE6D2',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    }),
    [glowTex, ramp],
  );

  useEffect(() => {
    return () => {
      boxGeo.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [boxGeo, cylGeo, mats, planeGeo, sphereGeo]);

  // Pointer cursor & hover glow updates in place (zero disposal churn!)
  useEffect(() => {
    document.body.style.cursor = hoveredTarget && isActive ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredTarget, isActive]);

  useEffect(() => {
    setGroupHighlight(laptopAsset.wrapper, hoveredTarget === 'laptop', '#F7C843', 0.52);
    setGroupHighlight(
      lampAsset.wrapper,
      hoveredTarget === 'lamp' || lampOn,
      lampOn ? '#FFD447' : '#F7C843',
      hoveredTarget === 'lamp' ? 0.55 : lampOn ? 0.28 : 0,
    );
    mats.steel.emissive.set(hoveredTarget === 'tumbler' ? '#F7C843' : '#000000');
    mats.steel.emissiveIntensity = hoveredTarget === 'tumbler' ? 0.52 : 0;
  }, [hoveredTarget, lampAsset, lampOn, laptopAsset, mats]);

  // Trigger rising steam burst from keyboard button
  useEffect(() => {
    if (steamBoostCount > lastSteamBoostRef.current) {
      lastSteamBoostRef.current = steamBoostCount;
      steamBoostTimerRef.current = 3.2;
    }
  }, [steamBoostCount]);

  const handleTumblerClick = useCallback(() => {
    steamBoostTimerRef.current = 3.2;
    onInteract('tumbler');
  }, [onInteract]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Seated avatar breathing + subtle alternating typing hands
    if (torsoRef.current) torsoRef.current.scale.y = 0.68 + Math.sin(t * 1.9) * 0.025;
    if (armLRef.current) armLRef.current.position.y = 0.94 + Math.sin(t * 9.5) * 0.022;
    if (armRRef.current) armRRef.current.position.y = 0.94 + Math.cos(t * 9.5) * 0.022;

    // Lamp glow breathing / smooth OFF fade
    const targetLamp = lampOn ? 1 : 0;
    mats.lampGlow.opacity = THREE.MathUtils.damp(mats.lampGlow.opacity, targetLamp * (0.64 + Math.sin(t * 2.1) * 0.06), 7, dt);
    mats.deskPool.opacity = THREE.MathUtils.damp(mats.deskPool.opacity, targetLamp * 0.52, 7, dt);
    if (lampGlowRef.current) lampGlowRef.current.visible = mats.lampGlow.opacity > 0.02;
    if (deskPoolRef.current) deskPoolRef.current.visible = mats.deskPool.opacity > 0.02;

    // Rising curling steam puffs from steel tumbler (extra tall/warm on click!)
    if (steamBoostTimerRef.current > 0) {
      steamBoostTimerRef.current = Math.max(0, steamBoostTimerRef.current - dt);
    }
    const boost = steamBoostTimerRef.current > 0 ? 1.0 : 0.0;
    if (steamInstRef.current) {
      for (let i = 0; i < 5; i++) {
        const speed = 0.48 + boost * 0.42;
        const cyc = (t * speed + i / 5) % 1;
        const rise = cyc * (0.72 + boost * 0.65);
        dummyTmp.position.set(
          Math.sin(t * (2.2 + boost) + i * 1.4) * (0.06 + boost * 0.06),
          0.34 + rise,
          Math.cos(t * 1.8 + i) * 0.03,
        );
        const s = (0.1 + cyc * 0.16) * (1 + boost * 0.65) * (1 - cyc * 0.25);
        dummyTmp.scale.setScalar(s);
        dummyTmp.updateMatrix();
        steamInstRef.current.setMatrixAt(i, dummyTmp.matrix);
        const shade = (1 - cyc) * (0.78 + boost * 0.22);
        steamColTmp.setRGB(0.94 * shade, 0.9 * shade, 0.82 * shade);
        steamInstRef.current.setColorAt(i, steamColTmp);
      }
      steamInstRef.current.instanceMatrix.needsUpdate = true;
      if (steamInstRef.current.instanceColor) steamInstRef.current.instanceColor.needsUpdate = true;
    }

    // Floating HTML hover label tracking hovered 3D object
    const lblEl = hoverLabelRef?.current;
    if (lblEl) {
      if (!hoveredTarget || !isActive) {
        lblEl.style.opacity = '0';
      } else {
        const anchors: Record<AboutInteractTarget, [number, number, number]> = {
          laptop: [ABOUT_ROOM_WORLD[0] - 0.05, ABOUT_ROOM_WORLD[1] + deskTopY + 1.05, ABOUT_ROOM_WORLD[2] - 0.85],
          lamp: [ABOUT_ROOM_WORLD[0] - 1.25, ABOUT_ROOM_WORLD[1] + deskTopY + 1.25, ABOUT_ROOM_WORLD[2] - 1.1],
          tumbler: [ABOUT_ROOM_WORLD[0] + 1.08, ABOUT_ROOM_WORLD[1] + deskTopY + 0.95, ABOUT_ROOM_WORLD[2] - 0.72],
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
    <group position={[0, 0.16, 0]} name="about-cc0-props">
      {/* CC0 Desk (Kenney Furniture Kit desk.glb, CC0) */}
      <group position={[0.05, 0, -0.95]} name="study-desk">
        <primitive object={deskAsset.wrapper} scale={deskScale} rotation={[0, Math.PI, 0]} />

        {/* Soft warm light spill cast onto the desktop when Lamp is ON */}
        <mesh
          ref={deskPoolRef}
          position={[-0.75, deskTopY + 0.015, 0.08]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[2.6, 1.5, 1]}
          geometry={planeGeo}
          material={mats.deskPool}
        />

        {/* 1. INTERACTIVE LAPTOP (Kenney Furniture Kit laptop.glb, CC0) */}
        <group
          position={[-0.22, deskTopY, 0.02]}
          name="about-interactive-laptop"
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverChange('laptop');
          }}
          onPointerOut={() => onHoverChange(null)}
          onClick={(e) => {
            e.stopPropagation();
            onInteract('laptop');
          }}
        >
          <primitive object={laptopAsset.wrapper} scale={1.78} rotation={[0, Math.PI, 0]} />
          {/* Crisp glowing code screen angled flush against the laptop lid */}
          <mesh position={[0, 0.42, -0.22]} rotation={[-0.14, 0, 0]} scale={[0.92, 0.54, 1]} geometry={planeGeo} material={screenMat} />
        </group>

        {/* 2. INTERACTIVE LAMP (Kenney Furniture Kit lampRoundTable.glb, CC0) */}
        <group
          position={[-1.25, deskTopY, -0.15]}
          name="about-interactive-lamp"
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverChange('lamp');
          }}
          onPointerOut={() => onHoverChange(null)}
          onClick={(e) => {
            e.stopPropagation();
            onInteract('lamp');
          }}
        >
          <primitive object={lampAsset.wrapper} scale={2.8} />
          <mesh ref={lampGlowRef} position={[0, 0.62, 0.16]} scale={[1.85, 1.85, 1]} geometry={planeGeo} material={mats.lampGlow} />
        </group>

        {/* 3. INTERACTIVE STEEL TUMBLER + CURLING STEAM */}
        <group
          position={[1.05, deskTopY, 0.22]}
          name="about-interactive-tumbler"
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverChange('tumbler');
          }}
          onPointerOut={() => onHoverChange(null)}
          onClick={(e) => {
            e.stopPropagation();
            handleTumblerClick();
          }}
        >
          <mesh position={[0, 0.16, 0]} scale={[0.21, 0.32, 0.21]} geometry={cylGeo} material={mats.steel} />
          <mesh position={[0, 0.31, 0]} scale={[0.23, 0.04, 0.23]} geometry={cylGeo} material={mats.steel} />
          <mesh position={[0, 0.33, 0]} scale={[0.17, 0.015, 0.17]} geometry={cylGeo} material={mats.coffee} />
          <instancedMesh ref={steamInstRef} args={[sphereGeo, mats.steam, 5]} />
        </group>
      </group>

      {/* CC0 Desk Chair (chairDesk.glb, CC0) + upright cozy seated typing avatar */}
      <group position={[0.18, 0, 0.28]} rotation={[0, -0.34, 0]} name="about-chair-and-avatar">
        <primitive object={chairAsset.wrapper} position={[0, 0, 0.08]} scale={2.25} rotation={[0, Math.PI, 0]} />
        {/* Seated legs */}
        <mesh position={[-0.13, 0.58, -0.14]} scale={[0.18, 0.18, 0.5]} geometry={boxGeo} material={mats.pants} />
        <mesh position={[0.13, 0.58, -0.14]} scale={[0.18, 0.18, 0.5]} geometry={boxGeo} material={mats.pants} />
        {/* Breathing torso */}
        <mesh ref={torsoRef} position={[0, 0.94, 0.05]} scale={[0.52, 0.68, 0.32]} geometry={boxGeo} material={mats.hoodie} />
        {/* Typing arms reaching toward laptop */}
        <mesh ref={armLRef} position={[-0.26, 0.94, -0.3]} rotation={[1.25, 0, -0.18]} scale={[0.11, 0.48, 0.11]} geometry={cylGeo} material={mats.hoodie} />
        <mesh ref={armRRef} position={[0.26, 0.94, -0.3]} rotation={[1.25, 0, 0.18]} scale={[0.11, 0.48, 0.11]} geometry={cylGeo} material={mats.hoodie} />
        {/* Head & hair bun clearly visible above chair backrest */}
        <mesh position={[0, 1.5, 0.04]} scale={[0.42, 0.42, 0.42]} geometry={sphereGeo} material={mats.skin} />
        <mesh position={[0, 1.58, 0.08]} scale={[0.46, 0.36, 0.42]} geometry={sphereGeo} material={mats.hair} />
        <mesh position={[0, 1.44, 0.3]} scale={[0.22, 0.22, 0.22]} geometry={sphereGeo} material={mats.hair} />
      </group>

      {/* CC0 Potted Corner Plant (pottedPlant.glb, CC0) */}
      <primitive object={plantAsset.wrapper} position={[2.45, 0, -0.82]} scale={2.5} rotation={[0, -0.4, 0]} />
    </group>
  );
}

export const AboutCc0Props = memo(function AboutCc0Props(props: AboutCc0Props) {
  return (
    <Suspense fallback={null}>
      <AboutCc0Inner {...props} />
    </Suspense>
  );
});
