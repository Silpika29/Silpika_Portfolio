import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SilpikaCharacter } from '../SilpikaCharacter';
import { REACTOR_ELEMENTS, computeReaction } from '../skillReactorData';
import {
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

function makeLabTileTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const cells = 8;
  const sz = 512 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#3E4C50' : '#2E3A3E';
      ctx.fillRect(x * sz, y * sz, sz, sz);
      ctx.strokeStyle = '#1D2528';
      ctx.lineWidth = 3;
      ctx.strokeRect(x * sz, y * sz, sz, sz);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChalkboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1E332B';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#8C5B32';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 242);

  ctx.fillStyle = 'rgba(239,230,210,0.88)';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('f(x) → y', 44, 72);
  ctx.font = 'bold 24px monospace';
  ctx.fillStyle = '#85E2D7';
  ctx.fillText('RAG + Vector DB', 44, 128);
  ctx.fillStyle = '#F7C843';
  ctx.fillText('RF · Sensors → Risk', 44, 174);
  ctx.fillStyle = '#E8862E';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('MIX UP TO 3 ELEMENTS', 44, 218);

  // Small flask doodle on right
  ctx.strokeStyle = 'rgba(239,230,210,0.8)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(410, 54);
  ctx.lineTo(410, 98);
  ctx.lineTo(368, 186);
  ctx.lineTo(452, 186);
  ctx.lineTo(410, 98);
  ctx.stroke();
  ctx.fillStyle = 'rgba(108,229,216,0.45)';
  ctx.beginPath();
  ctx.moveTo(382, 152);
  ctx.lineTo(438, 152);
  ctx.lineTo(448, 182);
  ctx.lineTo(372, 182);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGaugeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EFE6D2';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#332A24';
  ctx.lineWidth = 8;
  ctx.stroke();
  // Arc zone
  ctx.strokeStyle = '#3E8C84';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 42, Math.PI * 0.8, Math.PI * 1.6);
  ctx.stroke();
  ctx.strokeStyle = '#E0452F';
  ctx.beginPath();
  ctx.arc(64, 64, 42, Math.PI * 1.6, Math.PI * 2.2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function colorize(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const non = g.index ? g.toNonIndexed() : g.clone();
  if (non.getAttribute('uv')) non.deleteAttribute('uv');
  const count = non.getAttribute('position').count;
  const col = new THREE.Color(hex);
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

function buildStaticLabGeo(topGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const addBox = (x: number, y: number, z: number, sx: number, sy: number, sz: number, hex: string, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(colorize(g, hex));
  };
  const addCyl = (x: number, y: number, z: number, rt: number, rb: number, h: number, hex: string, rx = 0, ry = 0, rz = 0, segs = 14) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(colorize(g, hex));
  };

  // Island top cap
  parts.push(colorize(topGeo.clone(), '#332C28'));

  // Open-front science lab walls (1.6x size!)
  addBox(0, 2.75, -3.15, 9.6, 5.5, 0.34, '#2A3A40');
  addBox(0, 0.72, -2.96, 9.6, 1.44, 0.14, '#504238'); // wainscot trim
  addBox(-4.95, 2.75, -0.75, 0.34, 5.5, 5.1, '#243238');
  addBox(4.95, 2.75, -0.75, 0.34, 5.5, 5.1, '#243238');
  // Slight ceiling fascia bar
  addBox(0, 5.45, -3.05, 10.2, 0.28, 0.65, '#C89232');

  // Flask shelves (back-right wall)
  [2.2, 3.35].forEach((sy) => {
    addBox(3.15, sy, -2.65, 2.6, 0.12, 0.72, '#6B4226');
  });
  const flasks: Array<[number, number, string]> = [
    [2.35, 2.52, '#E8862E'],
    [3.05, 2.54, '#3E8C84'],
    [3.75, 2.5, '#F7C843'],
    [2.55, 3.68, '#E0452F'],
    [3.45, 3.66, '#6CE5D8'],
  ];
  flasks.forEach(([fx, fy, fcol]) => {
    addCyl(fx, fy, -2.65, 0.12, 0.26, 0.54, fcol, 0, 0, 0, 10);
  });

  // Central reactor pedestal, top cap, exhaust vent & flanged copper pipes
  addCyl(0, 0.56, -0.25, 1.52, 1.72, 1.12, '#3D484E', 0, 0, 0, 18);
  addCyl(0, 1.16, -0.25, 1.62, 1.62, 0.16, '#C89232', 0, 0, 0, 18);
  addCyl(0, 4.46, -0.25, 1.38, 1.56, 0.42, '#C89232', 0, 0, 0, 18);
  addCyl(0, 4.92, -0.25, 0.48, 0.74, 0.65, '#3D484E', 0, 0, 0, 14);
  // Side pipes leading to back wall & lever desk
  addCyl(-1.95, 1.65, -0.85, 0.16, 0.16, 1.9, '#B87236', 0, 0.42, Math.PI / 2, 10);
  addCyl(-2.55, 2.65, -1.55, 0.15, 0.15, 2.4, '#B87236', 0, 0, 0, 10);
  addCyl(1.95, 1.45, -0.25, 0.15, 0.15, 1.7, '#B87236', 0, 0, Math.PI / 2, 10);
  addCyl(2.75, 0.95, -0.25, 0.14, 0.14, 1.2, '#B87236', 0, 0, 0, 10);

  // Control lever console (right-front) — old merged block figure removed completely!
  addBox(2.95, 0.58, 0.45, 1.35, 1.16, 0.85, '#354046');
  addBox(2.95, 1.2, 0.45, 1.42, 0.12, 0.9, '#C89232');

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Helical copper coil geometry wrapping the glass reactor (spins during reaction!). */
function buildHelicalCoilGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const ang = t * Math.PI * 5;
    pts.push(new THREE.Vector3(Math.cos(ang) * 1.48, t * 2.75, Math.sin(ang) * 1.48));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 52, 0.065, 8, false);
}

interface SkillReactorIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  isActive: boolean;
  selectedSkills: string[];
  reactionPulse: number;
  reducedMotion: boolean;
}

export const SkillReactorIsland = memo(function SkillReactorIsland({
  position,
  isMobile,
  isActive,
  selectedSkills,
  reactionPulse,
  reducedMotion,
}: SkillReactorIslandProps) {
  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const tileTex = useMemo(() => makeLabTileTexture(), []);
  const boardTex = useMemo(() => makeChalkboardTexture(), []);
  const gaugeTex = useMemo(() => makeGaugeTexture(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(7.2, 2.1, 43.2, isMobile ? 24 : 34), [isMobile]);
  const staticLabGeo = useMemo(() => buildStaticLabGeo(baseGeo.topGeo), [baseGeo.topGeo]);
  const coilGeo = useMemo(() => buildHelicalCoilGeo(), []);
  const glassGeo = useMemo(() => new THREE.CylinderGeometry(1.32, 1.32, 3.05, 20), []);
  const liquidGeo = useMemo(() => new THREE.CylinderGeometry(1.16, 1.16, 2.65, 18), []);
  const crystalGeo = useMemo(() => new THREE.OctahedronGeometry(0.32, 0), []);
  const bubbleGeo = useMemo(() => new THREE.IcosahedronGeometry(0.11, 0), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const needleGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(0.04, 0.24, 0.02);
    g.translate(0, 0.1, 0);
    return g;
  }, []);
  const leverGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(0.09, 0.72, 0.09);
    g.translate(0, 0.36, 0);
    return g;
  }, []);

  const mats = useMemo(
    () => ({
      side: new THREE.MeshToonMaterial({ map: strataTex, color: '#CFC0AA', gradientMap: ramp }),
      staticLab: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }),
      tile: new THREE.MeshBasicMaterial({ map: tileTex }),
      board: new THREE.MeshBasicMaterial({ map: boardTex }),
      gauge: new THREE.MeshBasicMaterial({ map: gaugeTex }),
      needle: new THREE.MeshBasicMaterial({ color: '#E0452F' }),
      copper: new THREE.MeshToonMaterial({ color: '#D4833B', emissive: '#6B3412', emissiveIntensity: 0.25, gradientMap: ramp }),
      glass: new THREE.MeshBasicMaterial({ color: '#9CEAE3', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
      liquid: new THREE.MeshBasicMaterial({ color: '#3E8C84', transparent: true, opacity: 0.8 }),
      bubble: new THREE.MeshBasicMaterial({ color: '#E6FFF9', transparent: true, opacity: 0.72 }),
      steam: new THREE.MeshBasicMaterial({ color: '#EFE6D2', transparent: true, opacity: 0.38, depthWrite: false }),
      glow: new THREE.MeshBasicMaterial({ map: glowTex, color: '#3E8C84', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }),
      led: new THREE.MeshBasicMaterial({ color: '#46C93A' }),
      crystal: new THREE.MeshBasicMaterial({ color: '#F7C843' }),
    }),
    [boardTex, gaugeTex, glowTex, ramp, strataTex, tileTex],
  );

  const coilRef = useRef<THREE.Mesh>(null);
  const leverRef = useRef<THREE.Mesh>(null);
  const bubbleInstRef = useRef<THREE.InstancedMesh>(null);
  const steamInstRef = useRef<THREE.InstancedMesh>(null);
  const crystalInstRef = useRef<THREE.InstancedMesh>(null);
  const needleRefs = useRef<Array<THREE.Mesh | null>>([null, null, null]);
  const [avatarWaving, setAvatarWaving] = useState(false);
  const waveTimerRef = useRef<number | null>(null);
  const reactEnergyRef = useRef(0);
  const lastPulseRef = useRef(reactionPulse);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const mixCol = useMemo(() => new THREE.Color('#3E8C84'), []);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  useEffect(() => () => {
    if (waveTimerRef.current !== null) window.clearTimeout(waveTimerRef.current);
  }, []);

  // Compute exact matching project crystals
  const reaction = useMemo(() => computeReaction(selectedSkills), [selectedSkills]);
  const mixedHexColor = useMemo(() => {
    if (selectedSkills.length === 0) return '#3E8C84';
    const sum = new THREE.Color(0, 0, 0);
    selectedSkills.forEach((id) => {
      const el = REACTOR_ELEMENTS.find((e) => e.id === id);
      tmpCol.set(el?.color ?? '#3E8C84');
      sum.r += tmpCol.r;
      sum.g += tmpCol.g;
      sum.b += tmpCol.b;
    });
    sum.multiplyScalar(1 / selectedSkills.length);
    return `#${sum.getHexString()}`;
  }, [selectedSkills, tmpCol]);

  useEffect(() => {
    if (reactionPulse > lastPulseRef.current) {
      lastPulseRef.current = reactionPulse;
      reactEnergyRef.current = reducedMotion ? 0 : 1.05;
    }
  }, [reactionPulse, reducedMotion]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      staticLabGeo.dispose();
      coilGeo.dispose();
      glassGeo.dispose();
      liquidGeo.dispose();
      crystalGeo.dispose();
      bubbleGeo.dispose();
      planeGeo.dispose();
      needleGeo.dispose();
      leverGeo.dispose();
      tileTex.dispose();
      boardTex.dispose();
      gaugeTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boardTex, bubbleGeo, coilGeo, crystalGeo, gaugeTex, glassGeo, leverGeo, liquidGeo, mats, needleGeo, planeGeo, staticLabGeo, tileTex]);

  useFrame((state, rawDelta) => {
    if (!isActive) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (reactEnergyRef.current > 0) {
      reactEnergyRef.current = Math.max(0, reactEnergyRef.current - dt);
    }
    const energy = Math.min(1, reactEnergyRef.current);

    // 1. Liquid colour blends smoothly across chosen elements!
    tmpCol.set(mixedHexColor);
    mixCol.lerp(tmpCol, Math.min(1, dt * 6));
    mats.liquid.color.copy(mixCol);
    mats.glow.color.copy(mixCol);
    mats.glow.opacity = 0.28 + energy * 0.42 + Math.sin(t * 2.4) * 0.04;

    // 2. Copper coils spin smoothly (faster during reaction!)
    if (coilRef.current && !reducedMotion) {
      coilRef.current.rotation.y += dt * (0.45 + energy * 4.2);
    }

    // 3. Lever tilts forward during reaction
    if (leverRef.current) {
      leverRef.current.rotation.x = THREE.MathUtils.damp(leverRef.current.rotation.x, energy > 0.1 ? 0.65 : -0.35, 8, dt);
    }

    // 4. Analog gauge needles climb with selection + reaction!
    const fillFrac = selectedSkills.length / 3;
    needleRefs.current.forEach((n, i) => {
      if (!n) return;
      const targetAng = 1.0 - fillFrac * 1.4 - energy * 0.65 + Math.sin(t * 3 + i * 2.1) * 0.08;
      n.rotation.z = THREE.MathUtils.damp(n.rotation.z, targetAng, 7, dt);
    });

    // 5. Blinking LED status indicator
    mats.led.color.set(Math.sin(t * (energy > 0.1 ? 12 : 3.5)) > 0 ? '#6CE5D8' : '#F7C843');

    // 6. Instanced bubbles inside liquid
    if (bubbleInstRef.current) {
      const speed = 0.35 + energy * 1.25;
      for (let i = 0; i < 14; i++) {
        const cyc = (t * speed + i / 14) % 1;
        const ang = i * 2.4 + t * 0.8;
        const r = 0.35 + (i % 3) * 0.24;
        dummy.position.set(Math.cos(ang) * r, 1.38 + cyc * 2.45, -0.25 + Math.sin(ang) * r);
        dummy.scale.setScalar(0.65 + Math.sin(cyc * Math.PI) * 0.7);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bubbleInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      bubbleInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // 7. Instanced steam puffs rising from top vent
    if (steamInstRef.current) {
      for (let i = 0; i < 8; i++) {
        const cyc = (t * (0.42 + energy * 0.6) + i / 8) % 1;
        dummy.position.set(
          Math.sin(t * 1.1 + i * 1.9) * (0.2 + cyc * 0.55),
          5.3 + cyc * 1.4,
          -0.25 + Math.cos(t * 0.9 + i * 1.7) * 0.25,
        );
        dummy.scale.setScalar((0.8 + cyc * 2.1) * (1 - cyc * 0.35));
        dummy.updateMatrix();
        steamInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      steamInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // 8. Rising result crystals (one per exact matching project!)
    if (crystalInstRef.current) {
      const count = Math.min(5, reaction.exact.length);
      crystalInstRef.current.count = count;
      crystalInstRef.current.visible = count > 0;
      for (let i = 0; i < count; i++) {
        const proj = reaction.exact[i];
        const ang = (i / Math.max(1, count)) * Math.PI * 2 + t * 0.65;
        const r = count === 1 ? 0 : 1.05;
        dummy.position.set(
          Math.cos(ang) * r,
          5.25 + Math.sin(t * 2.2 + i) * 0.14 + (1 - energy) * 0.1,
          -0.25 + Math.sin(ang) * r * 0.4,
        );
        dummy.scale.set(0.85, 1.45, 0.85);
        dummy.rotation.set(0, t * 1.5 + i, 0);
        dummy.updateMatrix();
        crystalInstRef.current.setMatrixAt(i, dummy.matrix);
        tmpCol.set(proj.crystalColor);
        crystalInstRef.current.setColorAt(i, tmpCol);
      }
      crystalInstRef.current.instanceMatrix.needsUpdate = true;
      if (crystalInstRef.current.instanceColor) crystalInstRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group position={position} name="island-skill-reactor">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.3, 0]} scale={[17.5, 15.0, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.side} />
      {/* Single merged draw call: walls, shelves, flasks, reactor pedestal/cap/pipes & lever base */}
      <mesh geometry={staticLabGeo} material={mats.staticLab} />

      {/* Reusable SilpikaCharacter in white lab coat & clear safety goggles (feet flush on floor y=0.02!) */}
      <group
        position={[-2.95, 1.13, 0.85]}
        rotation={[0, 0.34, 0]}
        name="skills-lab-avatar"
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          setAvatarWaving(true);
          if (waveTimerRef.current !== null) window.clearTimeout(waveTimerRef.current);
          waveTimerRef.current = window.setTimeout(() => setAvatarWaving(false), 2600);
        }}
      >
        <SilpikaCharacter
          pose="standing"
          outfit="lab"
          scale={1.26}
          waving={avatarWaving}
          holdingChai={false}
          reducedMotion={reducedMotion}
          showOutline={false}
        />
      </group>

      {/* Tiled lab floor & chalkboard */}
      <mesh position={[0, 0.02, -0.55]} rotation={[-Math.PI / 2, 0, 0]} scale={[9.8, 5.2, 1]} geometry={planeGeo} material={mats.tile} />
      <mesh position={[-2.25, 3.35, -2.92]} scale={[3.4, 1.7, 1]} geometry={planeGeo} material={mats.board} />

      {/* Central tall glass reactor: liquid, bubbles, spinning copper coils, soft aura */}
      <mesh position={[0, 2.58, -0.25]} geometry={liquidGeo} material={mats.liquid} />
      <mesh position={[0, 2.75, -0.25]} geometry={glassGeo} material={mats.glass} />
      <mesh ref={coilRef} position={[0, 1.38, -0.25]} geometry={coilGeo} material={mats.copper} />
      <mesh position={[0, 2.65, -0.25]} scale={[5.6, 5.6, 1]} geometry={planeGeo} material={mats.glow} />

      {/* 3 analog gauges on pedestal front + blinking LED */}
      {[-0.78, 0, 0.78].map((gx, idx) => (
        <group key={gx} position={[gx, 0.65, 1.24 + (idx === 1 ? 0.14 : -0.02)]}>
          <mesh scale={[0.56, 0.56, 1]} geometry={planeGeo} material={mats.gauge} />
          <mesh
            ref={(el) => {
              needleRefs.current[idx] = el;
            }}
            position={[0, 0, 0.02]}
            geometry={needleGeo}
            material={mats.needle}
          />
        </group>
      ))}
      <mesh position={[2.95, 1.32, 0.88]} scale={[0.2, 0.2, 0.2]} geometry={bubbleGeo} material={mats.led} />
      <mesh ref={leverRef} position={[2.95, 1.22, 0.45]} geometry={leverGeo} material={mats.copper} />

      {/* Idle life: instanced bubbles inside reactor & steam puffs above vent */}
      <instancedMesh ref={bubbleInstRef} args={[bubbleGeo, mats.bubble, 14]} />
      <instancedMesh ref={steamInstRef} args={[bubbleGeo, mats.steam, 8]} />

      {/* Rising result crystals (one per exact matching project!) */}
      <instancedMesh ref={crystalInstRef} visible={false} args={[crystalGeo, mats.crystal, 5]} />
    </group>
  );
});
