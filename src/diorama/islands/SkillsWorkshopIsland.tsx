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
import { TOOLBOXES, type ToolboxId } from '../skillsData';

/** Painted pegboard tool wall texture (wrenches, screwdriver, ruler, calipers, circuit outline). */
function makeToolWallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#2A2522';
  ctx.fillRect(0, 0, c.width, c.height);

  // Pegboard hole grid
  ctx.fillStyle = 'rgba(239,230,210,0.12)';
  for (let y = 18; y < c.height; y += 18) {
    for (let x = 18; x < c.width; x += 18) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Painted border frame
  ctx.strokeStyle = '#6E4527';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10);

  // Stylized hanging tools
  // Wrench 1 & 2
  const drawWrench = (x: number, y: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x - 6, y, 12, h);
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2A2522';
    ctx.fillRect(x - 5, y - 16, 10, 14);
  };
  drawWrench(74, 48, 92, '#A8A396');
  drawWrench(120, 56, 72, '#8F9694');

  // Screwdrivers
  ctx.fillStyle = '#E8862E';
  ctx.fillRect(178, 36, 16, 46);
  ctx.fillStyle = '#CFD4D2';
  ctx.fillRect(184, 82, 4, 62);
  ctx.fillStyle = '#3E8C84';
  ctx.fillRect(216, 40, 14, 42);
  ctx.fillStyle = '#CFD4D2';
  ctx.fillRect(221, 82, 4, 52);

  // T-square / ruler
  ctx.fillStyle = '#F7C843';
  ctx.fillRect(272, 42, 130, 18);
  ctx.strokeStyle = '#15110F';
  ctx.lineWidth = 2;
  for (let rx = 282; rx < 394; rx += 12) {
    ctx.beginPath();
    ctx.moveTo(rx, 42);
    ctx.lineTo(rx, 52);
    ctx.stroke();
  }

  // Blueprint card pinned on wall
  ctx.fillStyle = '#1F3A3D';
  ctx.fillRect(278, 86, 118, 92);
  ctx.strokeStyle = '#85E2D7';
  ctx.lineWidth = 2;
  ctx.strokeRect(284, 92, 106, 80);
  ctx.beginPath();
  ctx.moveTo(298, 144);
  ctx.lineTo(324, 118);
  ctx.lineTo(352, 132);
  ctx.lineTo(378, 106);
  ctx.stroke();

  // Hanging hammer
  ctx.fillStyle = '#9E683B';
  ctx.fillRect(444, 54, 12, 108);
  ctx.fillStyle = '#7C8285';
  ctx.fillRect(424, 38, 52, 24);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Painted front plaque label texture for each of the 5 toolboxes. */
function makeToolboxLabelTexture(text: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 80;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#15110F';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10);
  ctx.fillStyle = '#EFE6D2';
  ctx.font = 'bold 31px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface SkillsWorkshopIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  activeToolboxId: ToolboxId | null;
  onSelectToolbox: (id: ToolboxId) => void;
}

const TOOLBOX_LAYOUT: Array<{ id: ToolboxId; x: number; z: number; y: number; scale: number }> = [
  // Back row (3 boxes) raised cleanly above the front row so ALL 5 labels stay 100% readable!
  { id: 'languages', x: -2.05, z: -0.35, y: 0.78, scale: 0.96 },
  { id: 'ml-ai', x: 0.0, z: -0.35, y: 0.78, scale: 1.0 },
  { id: 'data', x: 2.05, z: -0.35, y: 0.78, scale: 0.96 },
  // Front row (2 boxes) across the lower workbench front edge
  { id: 'web-backend', x: -1.18, z: 0.88, y: 0.0, scale: 1.02 },
  { id: 'hardware-tools', x: 1.18, z: 0.88, y: 0.0, scale: 1.02 },
];

/**
 * Miniature Workshop diorama for Skills:
 *   - Round rock-strata base, open-front timber workshop shelter, warm hanging pendant lamps
 *   - Painted pegboard tool wall behind a sturdy wooden workbench
 *   - 5 large color-coded, labelled toolboxes with hinged lids that swing open when selected
 *     and clickable directly in 3D or via the HTML HUD / modal.
 */
export const SkillsWorkshopIsland = memo(function SkillsWorkshopIsland({
  position,
  isMobile,
  activeToolboxId,
  onSelectToolbox,
}: SkillsWorkshopIslandProps) {
  const lidRefs = useRef<Record<string, THREE.Group | null>>({});
  const toolRiseRefs = useRef<Record<string, THREE.Group | null>>({});
  const lampGlowRef = useRef<THREE.Mesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const toolWallTex = useMemo(() => makeToolWallTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const labelTextures = useMemo(() => {
    const out: Record<ToolboxId, THREE.CanvasTexture> = {
      languages: makeToolboxLabelTexture('Languages', TOOLBOXES[0].accent),
      'ml-ai': makeToolboxLabelTexture('ML and AI', TOOLBOXES[1].accent),
      data: makeToolboxLabelTexture('Data', TOOLBOXES[2].accent),
      'web-backend': makeToolboxLabelTexture('Web & Backend', TOOLBOXES[3].accent),
      'hardware-tools': makeToolboxLabelTexture('HW & Tools', TOOLBOXES[4].accent),
    };
    return out;
  }, []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.6, 2.0, 41.2, isMobile ? 24 : 36), [isMobile]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const mats = useMemo(() => {
    const boxMats: Record<ToolboxId, THREE.MeshToonMaterial> = {
      languages: new THREE.MeshToonMaterial({ color: TOOLBOXES[0].color, gradientMap: ramp }),
      'ml-ai': new THREE.MeshToonMaterial({ color: TOOLBOXES[1].color, gradientMap: ramp }),
      data: new THREE.MeshToonMaterial({ color: TOOLBOXES[2].color, gradientMap: ramp }),
      'web-backend': new THREE.MeshToonMaterial({ color: TOOLBOXES[3].color, gradientMap: ramp }),
      'hardware-tools': new THREE.MeshToonMaterial({ color: TOOLBOXES[4].color, gradientMap: ramp }),
    };
    const labelMats: Record<ToolboxId, THREE.MeshBasicMaterial> = {
      languages: new THREE.MeshBasicMaterial({ map: labelTextures.languages }),
      'ml-ai': new THREE.MeshBasicMaterial({ map: labelTextures['ml-ai'] }),
      data: new THREE.MeshBasicMaterial({ map: labelTextures.data }),
      'web-backend': new THREE.MeshBasicMaterial({ map: labelTextures['web-backend'] }),
      'hardware-tools': new THREE.MeshBasicMaterial({ map: labelTextures['hardware-tools'] }),
    };
    return {
      islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#BFA78F', gradientMap: ramp }),
      islandTop: new THREE.MeshToonMaterial({ color: '#4B4035', gradientMap: ramp }),
      floor: new THREE.MeshToonMaterial({ color: '#6E5038', gradientMap: ramp }),
      wall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#E2D0B6', gradientMap: ramp }),
      timber: new THREE.MeshToonMaterial({ color: '#4D311E', gradientMap: ramp }),
      bench: new THREE.MeshToonMaterial({ color: '#875731', gradientMap: ramp }),
      riser: new THREE.MeshToonMaterial({ color: '#5E3D23', gradientMap: ramp }),
      roof: new THREE.MeshToonMaterial({ color: '#2B2D30', gradientMap: ramp }),
      metal: new THREE.MeshToonMaterial({ color: '#8A8F8D', gradientMap: ramp }),
      brass: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
      toolWall: new THREE.MeshBasicMaterial({ map: toolWallTex }),
      tagGlow: new THREE.MeshBasicMaterial({ color: '#FFF0BA' }),
      lampGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      boxMats,
      labelMats,
    };
  }, [glowTex, labelTextures, plasterTex, ramp, strataTex, toolWallTex]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      planeGeo.dispose();
      toolWallTex.dispose();
      Object.values(labelTextures).forEach((t) => t.dispose());
      Object.values(mats.boxMats).forEach((m) => m.dispose());
      Object.values(mats.labelMats).forEach((m) => m.dispose());
      Object.entries(mats).forEach(([k, v]) => {
        if (k !== 'boxMats' && k !== 'labelMats' && v instanceof THREE.Material) v.dispose();
      });
    };
  }, [baseGeo, boxEdges, boxGeo, cylGeo, labelTextures, mats, planeGeo, toolWallTex]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    TOOLBOX_LAYOUT.forEach((slot) => {
      const open = activeToolboxId === slot.id;
      const lid = lidRefs.current[slot.id];
      if (lid) {
        const targetRot = open ? -1.42 : 0;
        lid.rotation.x = THREE.MathUtils.damp(lid.rotation.x, targetRot, 10, dt);
      }
      const rise = toolRiseRefs.current[slot.id];
      if (rise) {
        const targetY = open ? 0.56 + Math.sin(t * 3.2) * 0.04 : 0.05;
        rise.position.y = THREE.MathUtils.damp(rise.position.y, targetY, 9, dt);
        rise.visible = open || rise.position.y > 0.1;
      }
    });
    if (lampGlowRef.current) {
      const s = 2.6 + Math.sin(t * 2.0) * 0.12;
      lampGlowRef.current.scale.set(s, s * 0.72, 1);
    }
  });

  return (
    <group position={position} name="island-skills-workshop">
      {/* Ground contact shadow & rock-layered base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.1, 0]} scale={[13.8, 11.4, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
      <mesh geometry={baseGeo.sideGeo} material={inkMat} scale={[1.012, 1.012, 1.012]} />
      <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />

      {/* ============ OPEN-FRONT WORKSHOP SHELTER ============ */}
      <group position={[0, 0.08, -0.35]} name="workshop-building">
        {/* Plank floor slab */}
        <mesh position={[0, 0.07, 0.45]} scale={[7.1, 0.14, 4.4]} geometry={boxGeo} material={mats.floor} />
        <lineSegments position={[0, 0.07, 0.45]} scale={[7.1, 0.14, 4.4]} geometry={boxEdges} material={edgeMat} />

        {/* Back wall & painted pegboard tool wall */}
        <mesh position={[0, 2.05, -1.55]} scale={[7.1, 3.85, 0.22]} geometry={boxGeo} material={mats.wall} />
        <lineSegments position={[0, 2.05, -1.55]} scale={[7.1, 3.85, 0.22]} geometry={boxEdges} material={edgeMat} />
        <mesh position={[0, 2.98, -1.41]} scale={[5.6, 1.55, 1]} geometry={planeGeo} material={mats.toolWall} />

        {/* Side timber columns & roof overhang */}
        {[-3.38, 3.38].map((cx) => (
          <mesh key={cx} position={[cx, 2.05, 0.45]} scale={[0.24, 3.85, 0.24]} geometry={boxGeo} material={mats.timber} />
        ))}
        <mesh position={[0, 4.04, 0.25]} scale={[7.55, 0.22, 4.55]} geometry={boxGeo} material={mats.roof} />
        <lineSegments position={[0, 4.04, 0.25]} scale={[7.55, 0.22, 4.55]} geometry={boxEdges} material={edgeMat} />
        {/* Warm roof trim stripe */}
        <mesh position={[0, 3.9, 2.48]} scale={[7.58, 0.12, 0.1]} geometry={boxGeo} material={mats.brass} />

        {/* Warm hanging overhead pendant lamps */}
        {[-1.7, 1.7].map((lx) => (
          <group key={lx} position={[lx, 3.55, 0.4]}>
            <mesh position={[0, 0.22, 0]} scale={[0.04, 0.44, 0.04]} geometry={cylGeo} material={mats.roof} />
            <mesh position={[0, -0.02, 0]} scale={[0.5, 0.2, 0.5]} geometry={cylGeo} material={mats.brass} />
            <mesh position={[0, -0.1, 0]} scale={[0.18, 0.14, 0.18]} geometry={cylGeo} material={mats.tagGlow} />
          </group>
        ))}
        <mesh ref={lampGlowRef} position={[0, 2.75, 0.45]} scale={[2.6, 1.85, 1]} geometry={planeGeo} material={mats.lampGlow} />

        {/* ============ LONG WOODEN WORKBENCH ============ */}
        <group position={[0, 0.14, 0.5]} name="workshop-bench">
          {/* Bench legs */}
          {[-2.85, 2.85].map((lx) =>
            [-0.85, 0.85].map((lz) => (
              <mesh key={`${lx}-${lz}`} position={[lx, 0.48, lz]} scale={[0.18, 0.96, 0.18]} geometry={boxGeo} material={mats.timber} />
            )),
          )}
          {/* Main bench top */}
          <mesh position={[0, 0.98, 0]} scale={[6.35, 0.18, 2.45]} geometry={boxGeo} material={mats.bench} />
          <lineSegments position={[0, 0.98, 0]} scale={[6.35, 0.18, 2.45]} geometry={boxEdges} material={edgeMat} />
          {/* Raised back tier riser so ALL 3 top-row labels clear the front row cleanly */}
          <mesh position={[0, 1.46, -0.38]} scale={[5.95, 0.78, 1.05]} geometry={boxGeo} material={mats.riser} />
          <lineSegments position={[0, 1.46, -0.38]} scale={[5.95, 0.78, 1.05]} geometry={boxEdges} material={edgeMat} />

          {/* ============ 5 LARGE LABELLED TOOLBOXES ============ */}
          {TOOLBOX_LAYOUT.map((slot) => (
            <group
              key={slot.id}
              position={[slot.x, 1.07 + slot.y, slot.z]}
              scale={slot.scale}
              name={`toolbox-${slot.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectToolbox(slot.id);
              }}
            >
              {/* Box base */}
              <mesh position={[0, 0.28, 0]} scale={[1.64, 0.56, 0.88]} geometry={boxGeo} material={mats.boxMats[slot.id]} />
              <lineSegments position={[0, 0.28, 0]} scale={[1.64, 0.56, 0.88]} geometry={boxEdges} material={edgeMat} />
              {/* Front readable plaque label */}
              <mesh position={[0, 0.28, 0.448]} scale={[1.42, 0.42, 1]} geometry={planeGeo} material={mats.labelMats[slot.id]} />
              {/* Brass clasps */}
              <mesh position={[-0.45, 0.53, 0.45]} scale={[0.14, 0.12, 0.05]} geometry={boxGeo} material={mats.brass} />
              <mesh position={[0.45, 0.53, 0.45]} scale={[0.14, 0.12, 0.05]} geometry={boxGeo} material={mats.brass} />

              {/* Hinged animated lid */}
              <group
                ref={(el) => {
                  lidRefs.current[slot.id] = el;
                }}
                position={[0, 0.56, -0.44]}
              >
                <mesh position={[0, 0.08, 0.44]} scale={[1.68, 0.16, 0.92]} geometry={boxGeo} material={mats.boxMats[slot.id]} />
                <lineSegments position={[0, 0.08, 0.44]} scale={[1.68, 0.16, 0.92]} geometry={boxEdges} material={edgeMat} />
                {/* Carry handle */}
                <mesh position={[0, 0.22, 0.44]} scale={[0.52, 0.06, 0.1]} geometry={boxGeo} material={mats.metal} />
              </group>

              {/* Rising miniature glowing tags shown when toolbox lid opens */}
              <group
                ref={(el) => {
                  toolRiseRefs.current[slot.id] = el;
                }}
                position={[0, 0.05, 0]}
                visible={false}
              >
                {[-0.46, 0, 0.46].map((tx, ti) => (
                  <mesh key={ti} position={[tx, ti === 1 ? 0.28 : 0.16, 0]} scale={[0.38, 0.14, 0.06]} geometry={boxGeo} material={mats.tagGlow} />
                ))}
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
});
