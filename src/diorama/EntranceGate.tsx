import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  PALETTE,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedPlasterTexture,
  getSoftGlowTexture,
  getToonRamp,
} from './dioramaArt';

export interface EntranceGateProps {
  title: 'EXPERIENCE' | 'PROJECTS';
  position: [number, number, number];
  rotationY?: number;
  /** Scale relative to bike height = 1 (1.15 keeps arch cleanly at 65-70% screen height) */
  scale?: number;
  /** Shared live arrival factor ∈ [0, 1] for Left Lamp → Right Lamp → Carved Band Glow */
  revealRef?: React.MutableRefObject<{ expGate: number; projGate: number }>;
  revealKey?: 'expGate' | 'projGate';
  name?: string;
}

/** Curved South Indian barrel-vault crest (sala), matching HomeIsland gopuram. */
function buildGopuramCrestGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.56, 0);
  shape.lineTo(0.56, 0);
  shape.quadraticCurveTo(0.6, 0.36, 0, 0.62);
  shape.quadraticCurveTo(-0.6, 0.36, -0.56, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.0,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.5);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted lathe kalasha (gold finial), identical to HomeIsland gopuram. */
function buildKalashaGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.09, 0.04),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.075, 0.24),
    new THREE.Vector2(0.032, 0.34),
    new THREE.Vector2(0.052, 0.4),
    new THREE.Vector2(0.012, 0.54),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

/** Extruded arched opening wall spanning the wide gateway (opening: 4.5 wide × 3.25 arch height). */
function buildArchSpandrelGeo(): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  outer.moveTo(-3.65, 0);
  outer.lineTo(3.65, 0);
  outer.lineTo(3.65, 3.65);
  outer.lineTo(-3.65, 3.65);
  outer.closePath();

  // Wide arched road opening (4.5 wide, gentle round crown peaking at 3.25)
  const hole = new THREE.Path();
  hole.moveTo(-2.25, 0);
  hole.lineTo(-2.25, 2.05);
  hole.quadraticCurveTo(-2.25, 3.25, 0, 3.25);
  hole.quadraticCurveTo(2.25, 3.25, 2.25, 2.05);
  hole.lineTo(2.25, 0);
  hole.closePath();
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 1.55,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.775);
  geo.computeVertexNormals();
  return geo;
}

/** Carved stone lintel band texture ("EXPERIENCE" / "PROJECTS") in cream-and-yellow serif lettering. */
function makeCarvedBandTexture(title: string): THREE.CanvasTexture {
  const w = 1360;
  const h = 280;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Terracotta carved stone band matching Home's gopuram middle band
  ctx.fillStyle = PALETTE.terracotta;
  ctx.fillRect(0, 0, w, h);

  // Subtle carved plaster grain stripes
  ctx.fillStyle = 'rgba(239, 230, 210, 0.08)';
  for (let y = 0; y < h; y += 22) {
    ctx.fillRect(0, y, w, 6);
  }

  // Saffron top/bottom carved moldings & cream inner line (same palette as Home gopuram)
  ctx.fillStyle = PALETTE.saffron;
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 24, w, 24);
  ctx.strokeStyle = PALETTE.plasterCream;
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 30, w - 36, h - 60);

  // Big carved cream-and-yellow bold serif letters filling ~82% of the band width
  const text = title.toUpperCase();
  const targetWidth = w * 0.82;
  let fontSize = 186;
  ctx.font = `900 ${fontSize}px Georgia, "Times New Roman", serif`;
  let measured = ctx.measureText(text).width;
  while (fontSize > 72 && measured > targetWidth) {
    fontSize -= 2;
    ctx.font = `900 ${fontSize}px Georgia, "Times New Roman", serif`;
    measured = ctx.measureText(text).width;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  ctx.save();
  ctx.translate(w / 2, h / 2 + 2);
  ctx.scale(1.0, 1.18);
  // Carved recessed shadow
  ctx.fillStyle = '#3B1912';
  ctx.fillText(text, 5, 9);
  // Crisp dark toon outline
  ctx.strokeStyle = '#15110F';
  ctx.lineWidth = 14;
  ctx.strokeText(text, 0, 0);
  // Warm cream-to-gold carved face gradient
  const grad = ctx.createLinearGradient(0, -70, 0, 70);
  grad.addColorStop(0, '#FFF6DA');
  grad.addColorStop(0.55, '#F7D362');
  grad.addColorStop(1, '#E8B23A');
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Small 3-tier South Indian gopuram gateway built from the EXACT same shapes,
 * textures, colors, and toon ink outlines as HomeIsland's central gopuram.
 * Stands solidly on the island rock edge with stone steps, flanking lamps,
 * miniature cream/terracotta/teal houses, and rounded low-poly trees.
 */
export const EntranceGate = memo(function EntranceGate({
  title,
  position,
  rotationY = 0,
  scale = 1.18,
  revealRef,
  revealKey,
  name,
}: EntranceGateProps) {
  const trimInstRef = useRef<THREE.InstancedMesh>(null);
  const finialInstRef = useRef<THREE.InstancedMesh>(null);
  const treeCanopyRef = useRef<THREE.InstancedMesh>(null);
  const treeTrunkRef = useRef<THREE.InstancedMesh>(null);
  const leftGlowRef = useRef<THREE.Mesh>(null);
  const rightGlowRef = useRef<THREE.Mesh>(null);
  const leftBulbRef = useRef<THREE.MeshBasicMaterial>(null);
  const rightBulbRef = useRef<THREE.MeshBasicMaterial>(null);
  const bandGlowRef = useRef<THREE.Mesh>(null);
  const lSmooth = useRef(1);
  const rSmooth = useRef(1);
  const bSmooth = useRef(1);

  const ramp = useMemo(() => getToonRamp(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);
  const bandTex = useMemo(() => makeCarvedBandTexture(title), [title]);

  const archGeo = useMemo(() => buildArchSpandrelGeo(), []);
  const crestGeo = useMemo(() => buildGopuramCrestGeo(), []);
  const kalashaGeo = useMemo(() => buildKalashaGeo(), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.45, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const mats = useMemo(
    () => ({
      plaster: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.plasterCream, gradientMap: ramp }),
      warm: new THREE.MeshToonMaterial({ map: plasterTex, color: '#F0CFA0', gradientMap: ramp }),
      terracotta: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.terracotta, gradientMap: ramp }),
      saffron: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.saffron, gradientMap: ramp }),
      teal: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.teal, gradientMap: ramp }),
      stone: new THREE.MeshToonMaterial({ color: '#8A7B6D', gradientMap: ramp }),
      gold: new THREE.MeshToonMaterial({
        color: PALETTE.gold,
        emissive: PALETTE.saffron,
        emissiveIntensity: 0.35,
        gradientMap: ramp,
      }),
      instTrim: new THREE.MeshToonMaterial({ map: plasterTex, color: '#FFFFFF', gradientMap: ramp }),
      carvedBand: new THREE.MeshBasicMaterial({ map: bandTex, color: '#FFFFFF' }),
      trunk: new THREE.MeshToonMaterial({ color: '#4B3629', gradientMap: ramp }),
      canopy: new THREE.MeshToonMaterial({ color: '#3E8C84', gradientMap: ramp }),
      winGlow: new THREE.MeshBasicMaterial({ color: '#FFE082' }),
      lampPost: new THREE.MeshToonMaterial({ color: '#241F1C', gradientMap: ramp }),
      lampGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#FFBF55',
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      bandGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#F7C843',
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    }),
    [bandTex, glowTex, plasterTex, ramp],
  );

  // Instanced carved pilasters, cornices, stone steps, side niches & bases (1 draw call!)
  const trimBoxes = useMemo(() => {
    const out: Array<{ pos: [number, number, number]; scale: [number, number, number]; col: string }> = [];
    // Stone plinth bases flanking the arched opening
    for (const s of [-1, 1]) {
      out.push({ pos: [s * 2.95, 0.22, 0], scale: [1.65, 0.44, 2.05], col: '#8A7B6D' });
      // Side stepped wing buttress walls
      out.push({ pos: [s * 4.15, 0.68, -0.05], scale: [1.05, 1.36, 1.3], col: PALETTE.plasterCream });
      out.push({ pos: [s * 4.15, 1.42, -0.05], scale: [1.18, 0.16, 1.42], col: PALETTE.terracotta });
      // Carved vertical pilasters flanking arch & piers
      out.push({ pos: [s * 2.42, 1.72, 0.8], scale: [0.24, 3.0, 0.18], col: PALETTE.saffron });
      out.push({ pos: [s * 3.45, 1.72, 0.8], scale: [0.24, 3.0, 0.18], col: PALETTE.teal });
      // Decorative arch corner terracotta blocks
      out.push({ pos: [s * 2.95, 1.4, 0.8], scale: [0.85, 0.16, 0.16], col: PALETTE.terracotta });
      out.push({ pos: [s * 2.95, 2.35, 0.8], scale: [0.85, 0.16, 0.16], col: PALETTE.teal });
    }
    // Stone steps at front threshold on BOTH sides (outside the wheel center)
    for (let st = 0; st < 3; st++) {
      out.push({ pos: [0, 0.04 + (2 - st) * 0.06, 0.96 + st * 0.28], scale: [4.8, 0.08, 0.3], col: '#8A7B6D' });
    }
    // 3 stepped gopuram tier walls + projecting cornices (Home palette!)
    const tiers = [
      { y: 4.98, w: 6.8, d: 1.5, h: 0.42, body: PALETTE.terracotta, corn: PALETTE.saffron },
      { y: 5.38, w: 5.55, d: 1.28, h: 0.36, body: PALETTE.saffron, corn: PALETTE.plasterCream },
      { y: 5.72, w: 4.25, d: 1.08, h: 0.3, body: PALETTE.teal, corn: PALETTE.gold },
    ];
    for (const tr of tiers) {
      out.push({ pos: [0, tr.y, 0], scale: [tr.w, tr.h, tr.d], col: tr.body });
      out.push({ pos: [0, tr.y + tr.h * 0.52, 0], scale: [tr.w + 0.28, 0.1, tr.d + 0.22], col: tr.corn });
      // Small carved niche pilasters along tier front
      const count = 5;
      for (let i = 0; i < count; i++) {
        const nx = -tr.w * 0.36 + (i / (count - 1)) * (tr.w * 0.72);
        out.push({ pos: [nx, tr.y, tr.d * 0.52], scale: [0.2, tr.h * 0.76, 0.1], col: PALETTE.plasterCream });
      }
    }
    return out;
  }, []);

  // 5 sculpted gold kalasha finials crowning the barrel-vault crest
  const finialXs = useMemo(() => [-1.6, -0.8, 0, 0.8, 1.6], []);

  // Small Tirupati-style trees flanking the outer edges (zero blocking of arch or letters!)
  const sideTrees = useMemo<Array<[number, number, number]>>(
    () => [
      [-4.95, 0.35, -0.5],
      [4.95, 0.35, -0.4],
      [-5.55, 0.35, -1.6],
      [5.55, 0.35, -1.5],
    ],
    [],
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    if (trimInstRef.current) {
      trimBoxes.forEach((b, i) => {
        dummy.position.set(b.pos[0], b.pos[1], b.pos[2]);
        dummy.scale.set(b.scale[0], b.scale[1], b.scale[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        trimInstRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(b.col);
        trimInstRef.current!.setColorAt(i, col);
      });
      trimInstRef.current.instanceMatrix.needsUpdate = true;
      if (trimInstRef.current.instanceColor) trimInstRef.current.instanceColor.needsUpdate = true;
    }

    if (finialInstRef.current) {
      finialXs.forEach((fx, i) => {
        dummy.position.set(fx, 6.24, 0);
        dummy.scale.setScalar(i === 2 ? 1.15 : 0.92);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        finialInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      finialInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (treeTrunkRef.current && treeCanopyRef.current) {
      sideTrees.forEach(([tx, , tz], i) => {
        dummy.position.set(tx, 0.42, tz);
        dummy.scale.set(0.16, 0.84, 0.16);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        treeTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tx, 1.05, tz);
        dummy.scale.set(1.05, 1.2, 1.05);
        dummy.rotation.set(i * 0.4, i * 0.8, 0);
        dummy.updateMatrix();
        treeCanopyRef.current!.setMatrixAt(i, dummy.matrix);
      });
      treeTrunkRef.current.instanceMatrix.needsUpdate = true;
      treeCanopyRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [finialXs, sideTrees, trimBoxes]);

  useEffect(() => {
    return () => {
      archGeo.dispose();
      crestGeo.dispose();
      kalashaGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      bandTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [archGeo, bandTex, boxEdges, boxGeo, crestGeo, cylGeo, kalashaGeo, mats, planeGeo, sphereGeo]);

  // Smooth arrival: Left lamp lights first -> Right lamp -> Carved band glow (reverses on scroll up!)
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const rawRev = revealRef && revealKey ? revealRef.current[revealKey] : 1;
    const tLeft = THREE.MathUtils.clamp(rawRev / 0.36, 0, 1);
    const tRight = THREE.MathUtils.clamp((rawRev - 0.24) / 0.36, 0, 1);
    const tBand = THREE.MathUtils.clamp((rawRev - 0.5) / 0.5, 0, 1);

    lSmooth.current = THREE.MathUtils.damp(lSmooth.current, tLeft, 8, dt);
    rSmooth.current = THREE.MathUtils.damp(rSmooth.current, tRight, 8, dt);
    bSmooth.current = THREE.MathUtils.damp(bSmooth.current, tBand, 7, dt);

    const flickL = 0.94 + Math.sin(t * 6.8) * 0.05;
    const flickR = 0.94 + Math.sin(t * 6.1 + 1.2) * 0.05;

    if (leftBulbRef.current) {
      leftBulbRef.current.color.setRGB(0.28 + lSmooth.current * 0.72, 0.2 + lSmooth.current * 0.68, 0.14 + lSmooth.current * 0.42);
    }
    if (rightBulbRef.current) {
      rightBulbRef.current.color.setRGB(0.28 + rSmooth.current * 0.72, 0.2 + rSmooth.current * 0.68, 0.14 + rSmooth.current * 0.42);
    }
    if (leftGlowRef.current) {
      leftGlowRef.current.scale.setScalar((0.4 + lSmooth.current * 1.45) * flickL);
      (leftGlowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.1 + lSmooth.current * 0.58;
    }
    if (rightGlowRef.current) {
      rightGlowRef.current.scale.setScalar((0.4 + rSmooth.current * 1.45) * flickR);
      (rightGlowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.1 + rSmooth.current * 0.58;
    }
    if (bandGlowRef.current) {
      (bandGlowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.04 + bSmooth.current * 0.28;
    }
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      scale={scale}
      name={name ?? `gopuram-gate-${title.toLowerCase()}`}
    >
      {/* 1. Main cream plaster arched gateway body with Home-matching ink outline */}
      <mesh geometry={archGeo} material={mats.plaster} />
      <mesh geometry={archGeo} material={inkMat} scale={[1.012, 1.012, 1.015]} />

      {/* 2. Carved lintel band ("EXPERIENCE" / "PROJECTS") integrated flush above the arch */}
      <mesh position={[0, 4.18, 0]} scale={[7.25, 1.36, 1.62]} geometry={boxGeo} material={mats.terracotta} />
      <lineSegments position={[0, 4.18, 0]} scale={[7.25, 1.36, 1.62]} geometry={boxEdges} material={edgeMat} />
      <mesh ref={bandGlowRef} position={[0, 4.18, 0.78]} scale={[7.9, 2.05, 1]} geometry={planeGeo} material={mats.bandGlow} />
      <mesh position={[0, 4.18, 0.82]} scale={[6.95, 1.32, 1]} geometry={planeGeo} material={mats.carvedBand} />
      <mesh position={[0, 4.18, -0.82]} rotation={[0, Math.PI, 0]} scale={[6.95, 1.32, 1]} geometry={planeGeo} material={mats.carvedBand} />

      {/* 3. Instanced pilasters, stone plinths, stone steps & 3 stepped gopuram tiers (1 draw call!) */}
      <instancedMesh ref={trimInstRef} args={[boxGeo, mats.instTrim, trimBoxes.length]} />

      {/* 4. Curved South Indian barrel-vault crest (sala) + 5 gold kalasha finials */}
      <mesh position={[0, 5.88, 0]} scale={[3.75, 0.65, 0.92]} geometry={crestGeo} material={mats.warm} />
      <mesh position={[0, 5.88, 0]} scale={[3.8, 0.68, 0.96]} geometry={crestGeo} material={inkMat} />
      <instancedMesh ref={finialInstRef} args={[kalashaGeo, mats.gold, finialXs.length]} />

      {/* 5. Flanking Home-style warm street lamps (left lights first, then right) */}
      {[-1, 1].map((side) => (
        <group key={`lamp-${side}`} position={[side * 3.15, 0, 1.25]}>
          <mesh position={[0, 0.92, 0]} scale={[0.1, 1.84, 0.1]} geometry={cylGeo} material={mats.lampPost} />
          <mesh position={[0, 1.9, 0]} scale={[0.3, 0.3, 0.3]} geometry={sphereGeo}>
            <meshBasicMaterial ref={side === -1 ? leftBulbRef : rightBulbRef} color="#FFE082" />
          </mesh>
          <mesh
            ref={side === -1 ? leftGlowRef : rightGlowRef}
            position={[0, 1.9, 0.05]}
            scale={[1.4, 1.4, 1]}
            geometry={planeGeo}
            material={mats.lampGlow}
          />
        </group>
      ))}

      {/* 6. Flanking tiny Tirupati-style houses with lit windows (outside arch & camera sightline) */}
      {[-1, 1].map((side) => (
        <group key={`house-${side}`} position={[side * 4.85, 0, 0.35]}>
          <mesh position={[0, 0.45, 0]} scale={[1.15, 0.9, 0.95]} geometry={boxGeo} material={side === -1 ? mats.plaster : mats.warm} />
          <lineSegments position={[0, 0.45, 0]} scale={[1.15, 0.9, 0.95]} geometry={boxEdges} material={edgeMat} />
          <mesh position={[0, 0.98, 0]} scale={[1.28, 0.16, 1.08]} geometry={boxGeo} material={side === -1 ? mats.terracotta : mats.teal} />
          <mesh position={[-0.22, 0.52, 0.485]} scale={[0.2, 0.22, 1]} geometry={planeGeo} material={mats.winGlow} />
          <mesh position={[0.22, 0.52, 0.485]} scale={[0.2, 0.22, 1]} geometry={planeGeo} material={mats.winGlow} />
        </group>
      ))}

      {/* 7. Instanced flanking small trees */}
      <instancedMesh ref={treeTrunkRef} args={[cylGeo, mats.trunk, sideTrees.length]} />
      <instancedMesh ref={treeCanopyRef} args={[sphereGeo, mats.canopy, sideTrees.length]} />
    </group>
  );
});
