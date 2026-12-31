import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getSoftGlowTexture, getToonRamp } from './dioramaArt';

export interface EntranceGateProps {
  title: 'EXPERIENCE' | 'PROJECTS';
  position: [number, number, number];
  rotationY?: number;
  /** Scale relative to bike height = 1 (default 1.2 matches bike height ~1.2 units) */
  scale?: number;
  /** Shared live arrival factor ∈ [0, 1] for Left Lamp → Right Lamp → Board Glow */
  revealRef?: React.MutableRefObject<{ expGate: number; projGate: number }>;
  revealKey?: 'expGate' | 'projGate';
  name?: string;
}

const STONE = '#C9A77A';
const SHADE = '#8A6A45';
const BOARD_BG = '#8E1F1B';
const BORDER = '#EFE6D2';
const LETTERS = '#FFD447';
const MARIGOLD_ORANGE = '#F28C28';
const MARIGOLD_YELLOW = '#F7C843';

/**
 * Ultra-crisp high-resolution (1300x280) painted gateway name board texture.
 * Bold serif, all caps, filling 80% of board width with crisp dark outline.
 * Rendered with MeshBasicMaterial so scene lighting never dims or shifts colors.
 */
function makeGateBoardTexture(title: string): THREE.CanvasTexture {
  const w = 1300;
  const h = 280;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = BOARD_BG;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = LETTERS;
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Bold serif all-caps letters filling 80% of board width (1040px)
  const text = title.toUpperCase();
  const targetWidth = w * 0.8;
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
  ctx.miterLimit = 2;

  ctx.save();
  ctx.translate(w / 2, h / 2 + 4);
  ctx.scale(1.0, 1.24);
  ctx.fillStyle = 'rgba(21, 17, 15, 0.78)';
  ctx.fillText(text, 4, 8);
  ctx.strokeStyle = '#15110F';
  ctx.lineWidth = 18;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = LETTERS;
  ctx.fillText(text, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

interface BoxInst {
  pos: [number, number, number];
  scale: [number, number, number];
  col: string;
}

/**
 * Shared South Indian gateway arch reused identically for EXPERIENCE and PROJECTS.
 * Heavily instanced (~15 draw calls total!) while preserving every architectural detail.
 * Exact proportions (relative to bike height = 1):
 *   - Total height: 6.0   (top of central finial)
 *   - Total width:  8.0   (outer side walls)
 *   - Road opening: 4.5 wide × 3.5 high
 *   - Name board:   6.5 wide × 1.4 high, flat to camera
 */
export const EntranceGate = memo(function EntranceGate({
  title,
  position,
  rotationY = 0,
  scale = 1.2,
  revealRef,
  revealKey,
  name,
}: EntranceGateProps) {
  const stoneInstRef = useRef<THREE.InstancedMesh>(null);
  const finialBaseRef = useRef<THREE.InstancedMesh>(null);
  const finialTipRef = useRef<THREE.InstancedMesh>(null);
  const leftFlameRef = useRef<THREE.Mesh>(null);
  const rightFlameRef = useRef<THREE.Mesh>(null);
  const leftGlowRef = useRef<THREE.Mesh>(null);
  const rightGlowRef = useRef<THREE.Mesh>(null);
  const leftUplightRef = useRef<THREE.Mesh>(null);
  const rightUplightRef = useRef<THREE.Mesh>(null);
  const boardGlowRef = useRef<THREE.Mesh>(null);
  const garlandLeftRef = useRef<THREE.Group>(null);
  const garlandRightRef = useRef<THREE.Group>(null);
  const marigoldLeftRef = useRef<THREE.InstancedMesh>(null);
  const marigoldRightRef = useRef<THREE.InstancedMesh>(null);
  const leafInstRef = useRef<THREE.InstancedMesh>(null);
  const flagLeftRef = useRef<THREE.Group>(null);
  const flagRightRef = useRef<THREE.Group>(null);
  const leftLightSmooth = useRef(1);
  const rightLightSmooth = useRef(1);
  const boardGlowSmooth = useRef(1);

  const ramp = useMemo(() => getToonRamp(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const boardTex = useMemo(() => makeGateBoardTexture(title), [title]);

  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 12), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const coneGeo = useMemo(() => new THREE.ConeGeometry(0.45, 1.0, 6), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const mats = useMemo(
    () => ({
      instStone: new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: ramp }),
      brass: new THREE.MeshToonMaterial({ color: '#D9A84E', gradientMap: ramp }),
      gold: new THREE.MeshToonMaterial({ color: LETTERS, gradientMap: ramp }),
      boardBack: new THREE.MeshToonMaterial({ color: BOARD_BG, gradientMap: ramp }),
      boardFace: new THREE.MeshBasicMaterial({ map: boardTex, color: '#FFFFFF' }),
      flagCloth: new THREE.MeshToonMaterial({ color: '#E0452F', gradientMap: ramp, side: THREE.DoubleSide }),
      pot: new THREE.MeshToonMaterial({ color: '#B85A33', gradientMap: ramp }),
      plant: new THREE.MeshToonMaterial({ color: '#3E8C62', gradientMap: ramp }),
      marigold: new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: ramp }),
      mangoLeaf: new THREE.MeshToonMaterial({ color: '#2F7A44', gradientMap: ramp }),
      flame: new THREE.MeshBasicMaterial({ color: '#FFF0A0' }),
      warmGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#FFAA44',
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      boardGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#FFD447',
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      uplightGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#FFC05A',
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    }),
    [boardTex, glowTex, ramp],
  );

  // ALL static stone masonry boxes merged into ONE InstancedMesh (1 draw call!)
  const stoneBoxes = useMemo<BoxInst[]>(() => {
    const out: BoxInst[] = [];
    for (const side of [-1, 1]) {
      const px = side * 2.72;
      // 3-step base
      out.push({ pos: [px, 0.08, 0], scale: [1.38, 0.16, 1.38], col: SHADE });
      out.push({ pos: [px, 0.24, 0], scale: [1.2, 0.16, 1.2], col: STONE });
      out.push({ pos: [px, 0.4, 0], scale: [1.04, 0.16, 1.04], col: SHADE });
      // Shaft + 2 carved bands
      out.push({ pos: [px, 1.82, 0], scale: [0.92, 2.68, 0.92], col: STONE });
      out.push({ pos: [px, 1.3, 0], scale: [1.04, 0.16, 1.04], col: SHADE });
      out.push({ pos: [px, 2.22, 0], scale: [1.04, 0.16, 1.04], col: SHADE });
      // Capital
      out.push({ pos: [px, 3.24, 0], scale: [1.12, 0.16, 1.12], col: SHADE });
      out.push({ pos: [px, 3.41, 0], scale: [1.28, 0.18, 1.28], col: STONE });
      // Short side wall (extends to ±4.0 => total width 8.0)
      out.push({ pos: [px + side * 0.86, 0.72, -0.05], scale: [0.84, 1.44, 0.62], col: STONE });
      out.push({ pos: [px + side * 0.86, 1.5, -0.05], scale: [0.92, 0.14, 0.72], col: SHADE });
      // Brass lamp bracket
      out.push({ pos: [px, 2.42, 0.52], scale: [0.14, 0.08, 0.28], col: '#D9A84E' });
    }
    // Cross-lintel, cornice & 3 stepped South Indian crown tiers
    out.push({ pos: [0, 4.2, 0], scale: [7.15, 1.44, 0.96], col: SHADE });
    out.push({ pos: [0, 3.55, 0], scale: [7.55, 0.16, 1.18], col: STONE });
    out.push({ pos: [0, 5.02, 0], scale: [6.8, 0.2, 1.08], col: STONE });
    out.push({ pos: [0, 5.22, 0], scale: [5.45, 0.2, 0.92], col: SHADE });
    out.push({ pos: [0, 5.4, 0], scale: [4.05, 0.16, 0.76], col: STONE });
    // Braided cord across opening top
    out.push({ pos: [0, 3.44, 0.56], scale: [4.42, 0.04, 0.04], col: '#5A3D22' });
    return out;
  }, []);

  // 5 gold finials instanced (2 draw calls total!)
  const finials = useMemo(
    () =>
      [-1.6, -0.8, 0, 0.8, 1.6].map((fx, idx) => ({
        x: fx,
        h: idx === 2 ? 0.52 : idx === 1 || idx === 3 ? 0.42 : 0.34,
      })),
    [],
  );

  // Separate left & right marigold garlands for gentle opposite-phase sway
  const { leftMarigolds, rightMarigolds } = useMemo(() => {
    const build = (side: -1 | 1) => {
      const list: Array<{ pos: [number, number, number]; s: number; col: string }> = [];
      const n = 11;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const x = side * (2.22 - t * 0.92);
        const y = 3.45 - Math.sin(t * Math.PI * 0.85) * 0.82 - t * 0.15;
        list.push({
          pos: [x, y, 0.62],
          s: 0.19,
          col: i % 2 === 0 ? MARIGOLD_ORANGE : MARIGOLD_YELLOW,
        });
      }
      for (let k = 0; k < 5; k++) {
        list.push({
          pos: [side * 2.26, 3.25 - k * 0.22, 0.62],
          s: 0.17,
          col: k % 2 === 0 ? MARIGOLD_YELLOW : MARIGOLD_ORANGE,
        });
      }
      return list;
    };
    return { leftMarigolds: build(-1), rightMarigolds: build(1) };
  }, []);

  const leafPositions = useMemo(() => {
    const list: Array<[number, number, number]> = [];
    const n = 15;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const x = -2.1 + u * 4.2;
      const sag = Math.sin(u * Math.PI) * 0.14;
      list.push([x, 3.36 - sag, 0.56]);
    }
    return list;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    if (stoneInstRef.current) {
      stoneBoxes.forEach((b, i) => {
        dummy.position.set(b.pos[0], b.pos[1], b.pos[2]);
        dummy.scale.set(b.scale[0], b.scale[1], b.scale[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        stoneInstRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(b.col);
        stoneInstRef.current!.setColorAt(i, col);
      });
      stoneInstRef.current.instanceMatrix.needsUpdate = true;
      if (stoneInstRef.current.instanceColor) stoneInstRef.current.instanceColor.needsUpdate = true;
    }

    if (finialBaseRef.current && finialTipRef.current) {
      finials.forEach((f, i) => {
        dummy.position.set(f.x, 5.48 + f.h * 0.32, 0);
        dummy.scale.set(0.18, f.h * 0.55, 0.18);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        finialBaseRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(f.x, 5.48 + f.h * 0.68, 0);
        dummy.scale.set(0.16, f.h * 0.62, 0.16);
        dummy.updateMatrix();
        finialTipRef.current!.setMatrixAt(i, dummy.matrix);
      });
      finialBaseRef.current.instanceMatrix.needsUpdate = true;
      finialTipRef.current.instanceMatrix.needsUpdate = true;
    }

    const fillGarland = (mesh: THREE.InstancedMesh | null, list: typeof leftMarigolds) => {
      if (!mesh) return;
      list.forEach((m, i) => {
        dummy.position.set(m.pos[0], m.pos[1], m.pos[2]);
        dummy.scale.setScalar(m.s);
        dummy.rotation.set(i * 0.4, i * 0.6, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        col.set(m.col);
        mesh.setColorAt(i, col);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    fillGarland(marigoldLeftRef.current, leftMarigolds);
    fillGarland(marigoldRightRef.current, rightMarigolds);

    if (leafInstRef.current) {
      leafPositions.forEach((p, i) => {
        dummy.position.set(p[0], p[1], p[2]);
        dummy.scale.set(0.18, 0.38, 0.08);
        dummy.rotation.set(0, 0, Math.PI + (i % 2 === 0 ? 0.08 : -0.08));
        dummy.updateMatrix();
        leafInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      leafInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [finials, leafPositions, leftMarigolds, rightMarigolds, stoneBoxes]);

  useEffect(() => {
    return () => {
      boardTex.dispose();
      boxGeo.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      coneGeo.dispose();
      planeGeo.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [boardTex, boxGeo, coneGeo, cylGeo, mats, planeGeo, sphereGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    const rawRev = revealRef && revealKey ? revealRef.current[revealKey] : 1;
    const tLeft = THREE.MathUtils.clamp((rawRev - 0.0) / 0.35, 0, 1);
    const tRight = THREE.MathUtils.clamp((rawRev - 0.25) / 0.35, 0, 1);
    const tBoard = THREE.MathUtils.clamp((rawRev - 0.52) / 0.48, 0, 1);

    leftLightSmooth.current = THREE.MathUtils.damp(leftLightSmooth.current, tLeft, 8, dt);
    rightLightSmooth.current = THREE.MathUtils.damp(rightLightSmooth.current, tRight, 8, dt);
    boardGlowSmooth.current = THREE.MathUtils.damp(boardGlowSmooth.current, tBoard, 7, dt);

    const lOn = leftLightSmooth.current;
    const rOn = rightLightSmooth.current;
    const bOn = boardGlowSmooth.current;

    const flickerL = 0.94 + Math.sin(t * 7.2) * 0.05 + Math.cos(t * 11.1) * 0.03;
    const flickerR = 0.94 + Math.sin(t * 6.6 + 1.4) * 0.05 + Math.cos(t * 10.3 + 0.7) * 0.03;

    if (leftFlameRef.current) {
      leftFlameRef.current.scale.set(0.14 * (0.25 + lOn * 0.75), 0.26 * (0.2 + lOn * 0.8) * flickerL, 0.14 * (0.25 + lOn * 0.75));
    }
    if (rightFlameRef.current) {
      rightFlameRef.current.scale.set(0.14 * (0.25 + rOn * 0.75), 0.26 * (0.2 + rOn * 0.8) * flickerR, 0.14 * (0.25 + rOn * 0.75));
    }
    if (leftGlowRef.current) {
      leftGlowRef.current.scale.setScalar((0.35 + lOn * 1.15) * flickerL);
      (leftGlowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.12 + lOn * 0.52;
    }
    if (rightGlowRef.current) {
      rightGlowRef.current.scale.setScalar((0.35 + rOn * 1.15) * flickerR);
      (rightGlowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.12 + rOn * 0.52;
    }
    if (leftUplightRef.current) {
      (leftUplightRef.current.material as THREE.MeshBasicMaterial).opacity = 0.08 + lOn * 0.34;
    }
    if (rightUplightRef.current) {
      (rightUplightRef.current.material as THREE.MeshBasicMaterial).opacity = 0.08 + rOn * 0.34;
    }
    if (boardGlowRef.current) {
      boardGlowRef.current.scale.set(7.6, 2.35, 1);
      (boardGlowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.08 + bOn * 0.44;
    }

    const sway = Math.sin(t * 1.25) * 0.035;
    if (garlandLeftRef.current) garlandLeftRef.current.rotation.z = sway;
    if (garlandRightRef.current) garlandRightRef.current.rotation.z = -sway * 0.9;
    if (flagLeftRef.current) flagLeftRef.current.rotation.y = Math.sin(t * 2.1) * 0.18;
    if (flagRightRef.current) flagRightRef.current.rotation.y = -Math.sin(t * 2.1 + 0.9) * 0.18;
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      scale={scale}
      name={name ?? `entrance-gate-${title.toLowerCase()}`}
    >
      {/* 1. ALL stone pillars, 3-step bases, bands, capitals, side walls, beam, 3 tiers & cord (1 draw call!) */}
      <instancedMesh ref={stoneInstRef} args={[boxGeo, mats.instStone, stoneBoxes.length]} />

      {/* 2. 5 gold finials (2 draw calls total!) */}
      <instancedMesh ref={finialBaseRef} args={[sphereGeo, mats.gold, finials.length]} />
      <instancedMesh ref={finialTipRef} args={[coneGeo, mats.gold, finials.length]} />

      {/* 3. Brass lamp bowls, warm pillar uplights, flickering flames, pots, plants & waving flags */}
      {[-1, 1].map((side) => {
        const px = side * 2.72;
        return (
          <group key={side} position={[px, 0, 0]}>
            <mesh
              ref={side === -1 ? leftUplightRef : rightUplightRef}
              position={[0, 1.65, 0.62]}
              scale={[1.85, 3.3, 1]}
              geometry={planeGeo}
              material={mats.uplightGlow}
            />
            <group position={[0, 2.52, 0.64]}>
              <mesh scale={[0.38, 0.14, 0.38]} geometry={cylGeo} material={mats.brass} />
              <mesh
                ref={side === -1 ? leftFlameRef : rightFlameRef}
                position={[0, 0.16, 0]}
                scale={[0.14, 0.26, 0.14]}
                geometry={coneGeo}
                material={mats.flame}
              />
              <mesh
                ref={side === -1 ? leftGlowRef : rightGlowRef}
                position={[0, 0.18, 0.04]}
                scale={[1.2, 1.2, 1]}
                geometry={planeGeo}
                material={mats.warmGlow}
              />
            </group>
            {/* Potted plant flanking each side wall */}
            <group position={[side * 0.9, 0, 0.72]}>
              <mesh position={[0, 0.24, 0]} scale={[0.48, 0.48, 0.48]} geometry={cylGeo} material={mats.pot} />
              <mesh position={[0, 0.58, 0]} scale={[0.58, 0.52, 0.58]} geometry={sphereGeo} material={mats.plant} />
            </group>
            {/* Waving small temple flag */}
            <group position={[side * 0.53, 4.92, 0]}>
              <mesh position={[0, 0.45, 0]} scale={[0.06, 0.9, 0.06]} geometry={cylGeo} material={mats.brass} />
              <group ref={side === -1 ? flagLeftRef : flagRightRef} position={[0, 0.72, 0]}>
                <mesh position={[side * 0.28, 0, 0]} scale={[0.56, 0.28, 0.03]} geometry={planeGeo} material={mats.flagCloth} />
              </group>
            </group>
          </group>
        );
      })}

      {/* 4. Name board: 6.5 wide × 1.4 high, flat to camera, unaffected by scene lighting */}
      <mesh ref={boardGlowRef} position={[0, 4.2, 0.48]} scale={[7.6, 2.35, 1]} geometry={planeGeo} material={mats.boardGlow} />
      <mesh position={[0, 4.2, 0.52]} scale={[6.5, 1.4, 0.1]} geometry={boxGeo} material={mats.boardBack} />
      <mesh position={[0, 4.2, 0.58]} scale={[6.5, 1.4, 1]} geometry={planeGeo} material={mats.boardFace} />
      <mesh position={[0, 4.2, -0.52]} rotation={[0, Math.PI, 0]} scale={[6.5, 1.4, 1]} geometry={planeGeo} material={mats.boardFace} />

      {/* 5. 2 swaying marigold garlands + mango-leaf toran string */}
      <group ref={garlandLeftRef} position={[-2.2, 3.45, 0]}>
        <group position={[2.2, -3.45, 0]}>
          <instancedMesh ref={marigoldLeftRef} args={[sphereGeo, mats.marigold, leftMarigolds.length]} />
        </group>
      </group>
      <group ref={garlandRightRef} position={[2.2, 3.45, 0]}>
        <group position={[-2.2, -3.45, 0]}>
          <instancedMesh ref={marigoldRightRef} args={[sphereGeo, mats.marigold, rightMarigolds.length]} />
        </group>
      </group>
      <instancedMesh ref={leafInstRef} args={[coneGeo, mats.mangoLeaf, leafPositions.length]} />
    </group>
  );
});
