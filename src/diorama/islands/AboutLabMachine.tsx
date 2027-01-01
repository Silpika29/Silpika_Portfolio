import { memo, Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { AboutCardId } from '../aboutTrainData';
import {
  PALETTE,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

export interface AboutLabProps {
  fedCards: AboutCardId[];
  pulseCount: number;
  isActive: boolean;
  hoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onFeedNext: () => void;
}

const ABOUT_ROOM_WORLD: [number, number, number] = [152, 2.68, -12.15];

// Reuse ONLY our two compact CC0 Kenney Furniture GLBs for the cosy lab (22.6 KB total!)
const LAB_MODELS = [
  '/models/about/desk.glb',
  '/models/about/pottedPlant.glb',
] as const;

LAB_MODELS.forEach((p) => useGLTF.preload(p));

function makeToon(orig: THREE.Material, ramp: THREE.DataTexture): THREE.MeshToonMaterial {
  const name = (orig.name || '').toLowerCase();
  const std = orig as THREE.MeshStandardMaterial;
  let col = '#EFE6D2';
  if (name.includes('wooddark')) col = '#4A2E1A';
  else if (name.includes('wood')) col = '#7C5131';
  else if (name.includes('plant')) col = '#3E8C72';
  else if (name.includes('metal')) col = '#C9C4BA';
  else if (std.color) col = `#${std.color.getHexString()}`;
  return new THREE.MeshToonMaterial({ color: col, gradientMap: ramp });
}

function useCenteredModel(url: string, ramp: THREE.DataTexture) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const wrapper = new THREE.Group();
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        obj.material = makeToon(origMat, ramp);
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

// 3-layer physical neural network topology (4 -> 5 -> 3 = 12 nodes, 35 wires)
interface NodeDef { x: number; y: number; z: number; layer: 0 | 1 | 2; }
const NN_NODES: NodeDef[] = [
  // Layer 0: Input (4)
  { x: -0.95, y: 0.72, z: 0, layer: 0 },
  { x: -0.95, y: 1.24, z: 0, layer: 0 },
  { x: -0.95, y: 1.76, z: 0, layer: 0 },
  { x: -0.95, y: 2.28, z: 0, layer: 0 },
  // Layer 1: Hidden (5)
  { x: 0.0, y: 0.56, z: 0.06, layer: 1 },
  { x: 0.0, y: 1.03, z: -0.05, layer: 1 },
  { x: 0.0, y: 1.5, z: 0.06, layer: 1 },
  { x: 0.0, y: 1.97, z: -0.05, layer: 1 },
  { x: 0.0, y: 2.44, z: 0.06, layer: 1 },
  // Layer 2: Output (3)
  { x: 0.95, y: 0.95, z: 0, layer: 2 },
  { x: 0.95, y: 1.5, z: 0, layer: 2 },
  { x: 0.95, y: 2.05, z: 0, layer: 2 },
];

const NN_EDGES: Array<[number, number]> = [];
for (let i = 0; i < 4; i++) {
  for (let h = 4; h < 9; h++) NN_EDGES.push([i, h]);
}
for (let h = 4; h < 9; h++) {
  for (let o = 9; o < 12; o++) NN_EDGES.push([h, o]);
}

function AboutLabInner({
  fedCards,
  pulseCount,
  isActive,
  hoverLabelRef,
  onFeedNext,
}: AboutLabProps) {
  const { camera, size } = useThree();
  const ramp = useMemo(() => getToonRamp(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const deskAsset = useCenteredModel('/models/about/desk.glb', ramp);
  const plantAsset = useCenteredModel('/models/about/pottedPlant.glb', ramp);

  const deskScale: [number, number, number] = [3.4, 2.55, 2.0];
  const deskTopY = deskAsset.size.y * deskScale[1];

  const hasRoots = fedCards.includes('roots');
  const hasStudy = fedCards.includes('study');
  const hasBuild = fedCards.includes('build');
  const hasTeamwork = fedCards.includes('teamwork');
  const hasOffDuty = fedCards.includes('off-duty');
  const trainedCount = fedCards.length;
  const complete = trainedCount >= 5;

  const nodesInstRef = useRef<THREE.InstancedMesh>(null);
  const pulsesInstRef = useRef<THREE.InstancedMesh>(null);
  const frameInstRef = useRef<THREE.InstancedMesh>(null);
  const steamInstRef = useRef<THREE.InstancedMesh>(null);
  const nnGlowRef = useRef<THREE.Mesh>(null);
  const avatarGroupRef = useRef<THREE.Group>(null);
  const waveArmRef = useRef<THREE.Group>(null);
  const badgeRef = useRef<THREE.Group>(null);
  const roverRef = useRef<THREE.Group>(null);
  const hillsRef = useRef<THREE.Group>(null);
  const booksRef = useRef<THREE.Group>(null);
  const bikeRef = useRef<THREE.Group>(null);

  const hoveredRef = useRef(false);
  const burstRef = useRef(0);
  const lastPulseRef = useRef(pulseCount);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const dimNodeCol = useMemo(() => new THREE.Color('#39454B'), []);
  const activeColors = useMemo(
    () => [new THREE.Color('#E8862E'), new THREE.Color('#F7C843'), new THREE.Color('#3E8C84')],
    [],
  );
  const projTmp = useMemo(() => new THREE.Vector3(), []);

  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 12), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const torusGeo = useMemo(() => new THREE.TorusGeometry(0.42, 0.075, 8, 20), []);

  // Merged low-draw-call geometries for spawned props & avatar so 5/5 stays under 150 draw calls!
  const hillsMergedGeo = useMemo(() => {
    const mk = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
      const g = new THREE.IcosahedronGeometry(0.5, 1);
      g.scale(sx, sy, sz);
      g.translate(x, y, z);
      return g;
    };
    const parts = [mk(-0.2, 0.2, 0, 0.28, 0.3, 0.28), mk(0.02, 0.28, -0.04, 0.32, 0.44, 0.3), mk(0.22, 0.18, 0.02, 0.26, 0.26, 0.26)];
    const m = mergeGeometries(parts, false)!;
    parts.forEach((p) => p.dispose());
    return m;
  }, []);

  const roverWheelsGeo = useMemo(() => {
    const pts: Array<[number, number, number]> = [
      [-0.18, 0.08, 0.18], [0.18, 0.08, 0.18], [-0.18, 0.08, -0.18], [0.18, 0.08, -0.18],
    ];
    const parts = pts.map(([x, y, z]) => {
      const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
      g.rotateX(Math.PI / 2);
      g.scale(0.16, 0.16, 0.06);
      g.translate(x, y, z);
      return g;
    });
    const m = mergeGeometries(parts, false)!;
    parts.forEach((p) => p.dispose());
    return m;
  }, []);

  const bikeWheelsGeo = useMemo(() => {
    const parts = [-0.28, 0.28].map((x) => {
      const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
      g.rotateX(Math.PI / 2);
      g.scale(0.24, 0.24, 0.08);
      g.translate(x, 0.12, 0);
      return g;
    });
    const m = mergeGeometries(parts, false)!;
    parts.forEach((p) => p.dispose());
    return m;
  }, []);

  const bikeBodyGeo = useMemo(() => {
    const a = new THREE.BoxGeometry(0.72, 0.2, 0.2);
    a.translate(0, 0.24, 0);
    const b = new THREE.BoxGeometry(0.24, 0.2, 0.18);
    b.rotateZ(-0.4);
    b.translate(0.24, 0.34, 0);
    const m = mergeGeometries([a, b], false)!;
    a.dispose();
    b.dispose();
    return m;
  }, []);

  const avatarLegsGeo = useMemo(() => {
    const a = new THREE.BoxGeometry(0.16, 0.84, 0.18);
    a.translate(-0.12, 0.42, 0);
    const b = new THREE.BoxGeometry(0.16, 0.84, 0.18);
    b.translate(0.12, 0.42, 0);
    const m = mergeGeometries([a, b], false)!;
    a.dispose();
    b.dispose();
    return m;
  }, []);

  const avatarTorsoAndArmGeo = useMemo(() => {
    const t = new THREE.BoxGeometry(0.5, 0.68, 0.3).toNonIndexed();
    t.translate(0, 1.15, 0);
    const a = new THREE.CylinderGeometry(0.5, 0.5, 1, 10).toNonIndexed();
    a.scale(0.13, 0.56, 0.13);
    a.rotateZ(-0.18);
    a.translate(0.34, 1.1, 0);
    const m = mergeGeometries([t, a], false)!;
    t.dispose();
    a.dispose();
    return m;
  }, []);

  const avatarHairGeo = useMemo(() => {
    const a = new THREE.IcosahedronGeometry(0.5, 1);
    a.scale(0.46, 0.34, 0.42);
    a.translate(0, 1.82, -0.04);
    const b = new THREE.IcosahedronGeometry(0.5, 1);
    b.scale(0.21, 0.21, 0.21);
    b.translate(0, 1.66, -0.26);
    const m = mergeGeometries([a, b], false)!;
    a.dispose();
    b.dispose();
    return m;
  }, []);

  const booksInstRef = useRef<THREE.InstancedMesh>(null);

  // Build single LineSegments geometry for all 35 neural-network wires (1 draw call!)
  const wiresGeo = useMemo(() => {
    const pts: number[] = [];
    for (const [a, b] of NN_EDGES) {
      pts.push(NN_NODES[a].x, NN_NODES[a].y, NN_NODES[a].z);
      pts.push(NN_NODES[b].x, NN_NODES[b].y, NN_NODES[b].z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);

  const mats = useMemo(
    () => ({
      frame: new THREE.MeshToonMaterial({ color: '#2F3A40', gradientMap: ramp }),
      node: new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
      wire: new THREE.LineBasicMaterial({ color: '#4E6B6B', transparent: true, opacity: 0.72 }),
      pulse: new THREE.MeshBasicMaterial({ color: '#FFD447' }),
      nnGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#4CE0D2',
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      steel: new THREE.MeshToonMaterial({ color: '#D8D6D0', gradientMap: ramp }),
      steam: new THREE.MeshBasicMaterial({ color: '#EFE6D2', transparent: true, opacity: 0.45, depthWrite: false }),
      hoodie: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
      pants: new THREE.MeshToonMaterial({ color: '#24201E', gradientMap: ramp }),
      skin: new THREE.MeshToonMaterial({ color: '#C68B62', gradientMap: ramp }),
      hair: new THREE.MeshToonMaterial({ color: '#221713', gradientMap: ramp }),
      saffron: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
      sun: new THREE.MeshToonMaterial({ color: PALETTE.sun, emissive: PALETTE.saffron, emissiveIntensity: 0.45, gradientMap: ramp }),
      hill: new THREE.MeshToonMaterial({ color: '#5E8A6E', gradientMap: ramp }),
      red: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
      teal: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
      cream: new THREE.MeshToonMaterial({ color: '#EFE6D2', gradientMap: ramp }),
      bikeGreen: new THREE.MeshToonMaterial({ color: '#46C93A', gradientMap: ramp }),
      dark: new THREE.MeshToonMaterial({ color: '#1C1B19', gradientMap: ramp }),
    }),
    [glowTex, ramp],
  );

  useEffect(() => {
    if (booksInstRef.current) {
      const specs: Array<[number, number, number, number, number, number, number, string]> = [
        [0, 0.07, 0, 0, 0.52, 0.13, 0.36, PALETTE.red],
        [0.02, 0.19, -0.01, 0.14, 0.48, 0.11, 0.34, PALETTE.teal],
        [-0.02, 0.3, 0.01, -0.1, 0.44, 0.1, 0.32, PALETTE.sun],
      ];
      specs.forEach(([x, y, z, ry, sx, sy, sz, hex], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, ry, 0);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        booksInstRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(hex);
        booksInstRef.current!.setColorAt(i, col);
      });
      booksInstRef.current.instanceMatrix.needsUpdate = true;
      if (booksInstRef.current.instanceColor) booksInstRef.current.instanceColor.needsUpdate = true;
    }
  }, [col, dummy]);

  // Build static steel pedestal & frame of the neural-network lab machine + dedicated upper bike shelf!
  useEffect(() => {
    if (!frameInstRef.current) return;
    const parts: Array<[number, number, number, number, number, number]> = [
      [0, 0.14, 0, 2.55, 0.28, 0.92], // heavy pedestal
      [-1.18, 1.48, 0, 0.14, 2.52, 0.22], // left pillar
      [1.18, 1.48, 0, 0.14, 2.52, 0.22], // right pillar
      [0, 2.74, 0, 2.52, 0.14, 0.26], // top beam
      [0, 0.32, 0.25, 1.35, 0.1, 0.34], // card feed slot lip
      [-3.46, 3.49, -3.47, 1.85, 0.09, 0.56], // green bike display shelf flush against wall under window
    ];
    parts.forEach(([x, y, z, sx, sy, sz], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      frameInstRef.current!.setMatrixAt(i, dummy.matrix);
    });
    frameInstRef.current.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  // Trigger pulse burst when a new card is fed
  useEffect(() => {
    if (pulseCount > lastPulseRef.current) {
      lastPulseRef.current = pulseCount;
      burstRef.current = 2.2;
    }
  }, [pulseCount]);

  useEffect(() => {
    return () => {
      boxGeo.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      torusGeo.dispose();
      wiresGeo.dispose();
      hillsMergedGeo.dispose();
      roverWheelsGeo.dispose();
      bikeWheelsGeo.dispose();
      bikeBodyGeo.dispose();
      avatarLegsGeo.dispose();
      avatarTorsoAndArmGeo.dispose();
      avatarHairGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [avatarHairGeo, avatarLegsGeo, avatarTorsoAndArmGeo, bikeBodyGeo, bikeWheelsGeo, boxGeo, cylGeo, hillsMergedGeo, mats, planeGeo, roverWheelsGeo, sphereGeo, torusGeo, wiresGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (burstRef.current > 0) burstRef.current = Math.max(0, burstRef.current - dt);
    const boost = burstRef.current > 0 ? 1 : 0;

    // 1. Update 12 neural nodes (progressive awakening from 0/5 -> 5/5!)
    if (nodesInstRef.current) {
      const litRatio = trainedCount / 5;
      for (let i = 0; i < NN_NODES.length; i++) {
        const n = NN_NODES[i];
        const isLit = (i + 1) / NN_NODES.length <= litRatio + 0.02 || complete;
        const pulseScale = isLit
          ? 0.25 + Math.sin(t * (3.5 + boost * 4) + i * 0.8) * (0.025 + boost * 0.04)
          : 0.2;
        dummy.position.set(n.x, n.y, n.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(pulseScale);
        dummy.updateMatrix();
        nodesInstRef.current.setMatrixAt(i, dummy.matrix);
        if (isLit) {
          col.copy(activeColors[n.layer]);
          if (boost > 0) col.lerp(new THREE.Color('#FFFFFF'), 0.35);
          nodesInstRef.current.setColorAt(i, col);
        } else {
          nodesInstRef.current.setColorAt(i, dimNodeCol);
        }
      }
      nodesInstRef.current.instanceMatrix.needsUpdate = true;
      if (nodesInstRef.current.instanceColor) nodesInstRef.current.instanceColor.needsUpdate = true;
    }

    // 2. Wire color & glow aura brighten as model trains
    mats.wire.color.set(complete ? '#6CE5D8' : trainedCount > 0 ? '#F7C843' : '#4E6B6B');
    mats.wire.opacity = 0.45 + (trainedCount / 5) * 0.45 + boost * 0.1;
    mats.nnGlow.color.set(complete ? '#FFD447' : boost > 0 ? '#FFD447' : '#4CE0D2');
    mats.nnGlow.opacity = 0.22 + (trainedCount / 5) * 0.48 + boost * 0.26;
    if (nnGlowRef.current) {
      const s = 3.2 + (trainedCount / 5) * 1.15 + Math.sin(t * 2.1) * 0.18;
      nnGlowRef.current.scale.set(s * 1.25, s, 1);
    }

    // 3. Travelling signal pulses along wires (12 pulses, faster during feed burst!)
    if (pulsesInstRef.current) {
      const activePulses = trainedCount > 0 || boost > 0;
      for (let i = 0; i < 12; i++) {
        if (!activePulses) {
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          pulsesInstRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const edge = NN_EDGES[(i * 3 + Math.floor(t * 0.5)) % NN_EDGES.length];
        const a = NN_NODES[edge[0]];
        const b = NN_NODES[edge[1]];
        const speed = 0.65 + boost * 1.1 + (complete ? 0.35 : 0);
        const p = (t * speed + i / 12) % 1;
        dummy.position.set(
          THREE.MathUtils.lerp(a.x, b.x, p),
          THREE.MathUtils.lerp(a.y, b.y, p),
          THREE.MathUtils.lerp(a.z, b.z, p) + 0.04,
        );
        dummy.scale.setScalar(0.085 + boost * 0.045);
        dummy.updateMatrix();
        pulsesInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      pulsesInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // 4. Steaming tumbler puffs (1 instanced draw call!)
    if (steamInstRef.current) {
      for (let i = 0; i < 4; i++) {
        const cyc = (t * 0.5 + i / 4) % 1;
        dummy.position.set(Math.sin(t * 2 + i * 1.5) * 0.05, 0.32 + cyc * 0.65, 0);
        dummy.scale.setScalar(0.08 + cyc * 0.13);
        dummy.updateMatrix();
        steamInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      steamInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // 5. Avatar beside the machine — stands & waves excitedly at 5/5!
    if (avatarGroupRef.current) {
      avatarGroupRef.current.position.y = complete ? Math.abs(Math.sin(t * 5.2)) * 0.1 : Math.sin(t * 1.8) * 0.015;
    }
    if (waveArmRef.current) {
      waveArmRef.current.rotation.z = complete
        ? 2.25 + Math.sin(t * 10.5) * 0.38
        : 0.2 + (boost > 0 ? Math.sin(t * 8) * 0.3 + 0.85 : 0);
    }

    // 6. Gentle pop-in scale for the 5 newly trained room objects
    const pop = (ref: React.RefObject<THREE.Group | null>, show: boolean) => {
      if (!ref.current) return;
      const target = show ? 1 : 0.0001;
      const cur = THREE.MathUtils.damp(ref.current.scale.x, target, 9, dt);
      ref.current.visible = cur > 0.02;
      ref.current.scale.setScalar(cur);
    };
    pop(hillsRef, hasRoots);
    pop(booksRef, hasStudy);
    pop(roverRef, hasBuild);
    pop(badgeRef, hasTeamwork);
    pop(bikeRef, hasOffDuty);
    if (badgeRef.current && hasTeamwork) badgeRef.current.rotation.z = Math.sin(t * 1.8) * 0.06;

    // 7. Floating hover label when pointing at the neural machine
    const lblEl = hoverLabelRef?.current;
    if (lblEl) {
      if (hoveredRef.current && isActive) {
        projTmp.set(ABOUT_ROOM_WORLD[0] - 1.25, ABOUT_ROOM_WORLD[1] + 2.45, ABOUT_ROOM_WORLD[2] + 0.1).project(camera);
        const sx = (projTmp.x * 0.5 + 0.5) * size.width;
        const sy = (-projTmp.y * 0.5 + 0.5) * size.height;
        lblEl.textContent = complete ? 'Model trained · 5/5' : 'Neural machine · Feed next card';
        lblEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        lblEl.style.opacity = '1';
      }
    }
  });

  return (
    <group position={[0, 0.16, 0]} name="about-train-lab">
      {/* ============ 1. HERO NEURAL-NETWORK MACHINE (compact so all wall photos stay clear!) ============ */}
      <group
        position={[-1.25, 0, -0.05]}
        scale={0.78}
        name="neural-network-machine"
        onPointerOver={(e) => {
          e.stopPropagation();
          hoveredRef.current = true;
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          hoveredRef.current = false;
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onFeedNext();
        }}
      >
        <mesh ref={nnGlowRef} position={[0, 1.5, -0.25]} scale={[4.2, 3.2, 1]} geometry={planeGeo} material={mats.nnGlow} />
        <instancedMesh ref={frameInstRef} args={[boxGeo, mats.frame, 6]} />
        <lineSegments geometry={wiresGeo} material={mats.wire} />
        <instancedMesh ref={nodesInstRef} args={[sphereGeo, mats.node, NN_NODES.length]} />
        <instancedMesh ref={pulsesInstRef} args={[sphereGeo, mats.pulse, 12]} />
      </group>

      {/* ============ 2. AVATAR BESIDE MACHINE (STANDS & WAVES AT 5/5!) ============ */}
      <group position={[-3.15, 0, 0.45]} rotation={[0, 0.42, 0]} scale={0.95} name="lab-avatar">
        <group ref={avatarGroupRef}>
          <mesh geometry={avatarLegsGeo} material={mats.pants} />
          <mesh geometry={avatarTorsoAndArmGeo} material={mats.hoodie} />
          <group ref={waveArmRef} position={[-0.32, 1.38, 0]}>
            <mesh position={[0, -0.28, 0]} scale={[0.13, 0.58, 0.13]} geometry={cylGeo} material={mats.hoodie} />
            <mesh position={[0, -0.58, 0]} scale={[0.13, 0.13, 0.13]} geometry={sphereGeo} material={mats.skin} />
          </group>
          <mesh position={[0, 1.72, 0]} scale={[0.42, 0.42, 0.42]} geometry={sphereGeo} material={mats.skin} />
          <mesh geometry={avatarHairGeo} material={mats.hair} />
        </group>
      </group>

      {/* ============ 3. CC0 KENNEY DESK, PLANT & STEAMING TUMBLER ============ */}
      <group position={[1.4, 0, 0.55]} scale={0.86} name="lab-desk">
        <primitive object={deskAsset.wrapper} scale={deskScale} rotation={[0, Math.PI, 0]} />

        {/* Always-present steel tumbler with rising steam */}
        <group position={[0.92, deskTopY, 0.24]} name="lab-tumbler">
          <mesh position={[0, 0.16, 0]} scale={[0.2, 0.32, 0.2]} geometry={cylGeo} material={mats.steel} />
          <instancedMesh ref={steamInstRef} args={[sphereGeo, mats.steam, 4]} />
        </group>

        {/* CARD 1 (Roots): Mini seven-hills diorama plaque */}
        <group ref={hillsRef} position={[-0.78, deskTopY, -0.06]} visible={false} name="spawn-roots-hills">
          <mesh position={[0, 0.04, 0]} scale={[0.76, 0.08, 0.5]} geometry={boxGeo} material={mats.cream} />
          <mesh geometry={hillsMergedGeo} material={mats.hill} />
        </group>

        {/* CARD 2 (Study): Stacked college books */}
        <group ref={booksRef} position={[-0.08, deskTopY, 0.1]} visible={false} name="spawn-study-books">
          <instancedMesh ref={booksInstRef} args={[boxGeo, mats.node, 3]} />
        </group>

        {/* CARD 3 (Build): Mini Mine Minds rover */}
        <group ref={roverRef} position={[0.46, deskTopY, -0.08]} rotation={[0, -0.35, 0]} visible={false} name="spawn-build-rover">
          <mesh position={[0, 0.18, 0]} scale={[0.5, 0.18, 0.34]} geometry={boxGeo} material={mats.saffron} />
          <mesh position={[0.1, 0.32, 0]} scale={[0.22, 0.12, 0.2]} geometry={boxGeo} material={mats.teal} />
          <mesh geometry={roverWheelsGeo} material={mats.dark} />
        </group>
      </group>

      {/* CARD 4 (Teamwork): Glowing GLITCH club badge mounted cleanly on open back wall space */}
      <group ref={badgeRef} position={[1.72, 1.78, -2.92]} scale={0.92} visible={false} name="spawn-teamwork-badge">
        <mesh geometry={torusGeo} material={mats.sun} />
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.72, 0.08, 0.72]} geometry={cylGeo} material={mats.teal} />
      </group>

      {/* CARD 5 (Off duty): Mini green sports bike on shelf flush beneath the seven-hills window */}
      <group ref={bikeRef} position={[-3.95, 2.78, -2.72]} rotation={[0, 0.08, 0]} scale={1.15} visible={false} name="spawn-offduty-bike">
        <mesh geometry={bikeBodyGeo} material={mats.bikeGreen} />
        <mesh geometry={bikeWheelsGeo} material={mats.dark} />
      </group>

      {/* CC0 Potted plant right-front corner */}
      <primitive object={plantAsset.wrapper} position={[3.95, 0, 1.1]} scale={2.15} rotation={[0, -0.35, 0]} />
    </group>
  );
}

export const AboutLabMachine = memo(function AboutLabMachine(props: AboutLabProps) {
  return (
    <Suspense fallback={null}>
      <AboutLabInner {...props} />
    </Suspense>
  );
});
