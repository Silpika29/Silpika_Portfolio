import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { DioramaChapterId } from './chapters';

interface BlockDef {
  pos: [number, number, number];
  size: [number, number, number];
  rot?: [number, number, number];
  tone?: 'base' | 'mid' | 'light' | 'accent';
  shape?: 'box' | 'cyl' | 'cone' | 'sphere' | 'torus';
}

const ACCENT_BY_CHAPTER: Record<DioramaChapterId, string> = {
  home: '#F7C843',
  narl: '#3E8C84',
  ba: '#E8862E',
  projects: '#E0452F',
  about: '#F7C843',
  journey: '#E8862E',
  skills: '#3E8C84',
  'off-duty': '#EFE6D2',
  contact: '#3E8C84',
};

const TONE_HEX = {
  base: '#38302B',
  mid: '#5E544C',
  light: '#8E8276',
  darkInk: '#15110F',
};

// Shared cached geometries & toon ramp so draw calls and memory stay tiny
let cachedRamp: THREE.DataTexture | null = null;
function getToonRamp(): THREE.DataTexture {
  if (cachedRamp) return cachedRamp;
  const data = new Uint8Array([
    85, 85, 85, 255,
    158, 158, 158, 255,
    245, 245, 245, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedRamp = tex;
  return tex;
}

let cachedShadowTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTex) return cachedShadowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(10, 7, 5, 0.72)');
    grad.addColorStop(0.55, 'rgba(10, 7, 5, 0.28)');
    grad.addColorStop(1, 'rgba(10, 7, 5, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedShadowTex = tex;
  return tex;
}

const SHARED_GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  boxEdges: new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  cone: new THREE.ConeGeometry(0.55, 1, 6),
  sphere: new THREE.IcosahedronGeometry(0.5, 1),
  torus: new THREE.TorusGeometry(0.5, 0.14, 6, 14),
  shadowPlane: new THREE.PlaneGeometry(1, 1),
};

const EDGE_MAT = new THREE.LineBasicMaterial({
  color: TONE_HEX.darkInk,
  transparent: true,
  opacity: 0.72,
});

function getGreyBlocks(id: DioramaChapterId): BlockDef[] {
  switch (id) {
    case 'home':
      return [
        // Stepped plinth
        { pos: [0, -0.5, 0], size: [13.5, 1.0, 9.2], tone: 'base' },
        { pos: [0, 0.1, 0], size: [12.0, 0.35, 8.0], tone: 'mid' },
        // Seven hills silhouette
        { pos: [-4.4, 1.3, -2.1], size: [3.2, 2.2, 2.6], tone: 'mid', shape: 'cone' },
        { pos: [-2.8, 1.8, -2.5], size: [3.6, 3.2, 2.8], tone: 'light', shape: 'cone' },
        { pos: [-1.1, 1.5, -2.3], size: [3.0, 2.5, 2.4], tone: 'mid', shape: 'cone' },
        { pos: [0.6, 2.1, -2.7], size: [3.8, 3.8, 3.0], tone: 'light', shape: 'cone' },
        { pos: [2.4, 1.6, -2.4], size: [3.1, 2.7, 2.4], tone: 'mid', shape: 'cone' },
        { pos: [4.0, 1.3, -2.1], size: [2.9, 2.2, 2.2], tone: 'mid', shape: 'cone' },
        { pos: [5.2, 0.9, -1.7], size: [2.2, 1.4, 2.0], tone: 'base', shape: 'cone' },
        // Huge sun disc block behind hills (cylinder radius on X/Z, thickness on Y before X-rotation)
        { pos: [0.4, 3.3, -4.1], size: [5.4, 0.45, 5.4], tone: 'accent', shape: 'cyl', rot: [Math.PI / 2, 0, 0] },
        // Gopuram tower massing
        { pos: [0, 1.05, 0.3], size: [1.5, 1.7, 1.2], tone: 'light' },
        { pos: [0, 2.25, 0.3], size: [1.1, 0.9, 0.9], tone: 'light' },
        { pos: [0, 2.9, 0.3], size: [0.7, 0.55, 0.65], tone: 'accent' },
        // Town house blocks
        { pos: [-3.4, 0.65, 1.4], size: [1.1, 0.85, 1.0], tone: 'light' },
        { pos: [-2.0, 0.55, 2.1], size: [1.0, 0.65, 0.9], tone: 'mid' },
        { pos: [2.2, 0.6, 1.8], size: [1.2, 0.75, 1.0], tone: 'light' },
        { pos: [3.7, 0.52, 1.2], size: [0.95, 0.6, 0.85], tone: 'mid' },
        { pos: [-1.1, 0.5, 2.6], size: [0.7, 0.55, 0.7], tone: 'mid' },
        { pos: [1.2, 0.55, 2.5], size: [0.85, 0.65, 0.75], tone: 'light' },
      ];
    case 'narl':
      return [
        { pos: [0, -0.45, 0], size: [9.8, 0.9, 7.6], tone: 'base' },
        // Radar station room block (open cutaway front)
        { pos: [-1.2, 1.3, -2.35], size: [5.4, 2.6, 0.45], tone: 'mid' },
        { pos: [-3.7, 1.3, -0.7], size: [0.45, 2.6, 3.6], tone: 'mid' },
        { pos: [1.3, 1.3, -0.7], size: [0.45, 2.6, 3.6], tone: 'mid' },
        { pos: [-1.2, 2.7, -0.75], size: [5.7, 0.25, 3.9], tone: 'light' },
        // Sensor screens visible inside cutaway
        { pos: [-1.9, 1.25, -1.6], size: [2.5, 1.35, 0.25], tone: 'accent' },
        { pos: [0.2, 1.1, -1.6], size: [1.25, 1.05, 0.25], tone: 'light' },
        { pos: [-1.2, 0.42, 0.1], size: [4.2, 0.65, 1.1], tone: 'light' },
        // Rotating dish massing
        { pos: [2.9, 0.95, 0.2], size: [1.0, 1.9, 1.0], tone: 'mid', shape: 'cyl' },
        { pos: [2.9, 2.55, 0.2], size: [2.7, 0.55, 2.7], tone: 'light', shape: 'cone', rot: [Math.PI * 0.72, 0, -0.25] },
        { pos: [2.9, 3.1, 0.4], size: [0.45, 0.45, 0.45], tone: 'accent', shape: 'sphere' },
      ];
    case 'ba':
      return [
        { pos: [0, -0.45, 0], size: [11.5, 0.9, 7.4], tone: 'base' },
        // Runway strip
        { pos: [0, 0.08, -1.2], size: [10.4, 0.16, 2.3], tone: 'mid' },
        { pos: [-2.8, 0.18, -1.2], size: [1.4, 0.05, 0.22], tone: 'light' },
        { pos: [0, 0.18, -1.2], size: [1.4, 0.05, 0.22], tone: 'light' },
        { pos: [2.8, 0.18, -1.2], size: [1.4, 0.05, 0.22], tone: 'light' },
        // Miniature aircraft massing
        { pos: [-1.4, 0.75, -1.2], size: [2.6, 0.65, 0.65], tone: 'light' },
        { pos: [-1.3, 0.75, -1.2], size: [0.9, 0.12, 2.7], tone: 'accent' },
        { pos: [-2.5, 1.25, -1.2], size: [0.45, 0.75, 0.16], tone: 'accent' },
        // Data desk massing
        { pos: [1.8, 0.65, 1.6], size: [3.2, 1.1, 1.4], tone: 'mid' },
        { pos: [1.8, 1.5, 1.5], size: [1.5, 0.95, 0.22], tone: 'accent' },
      ];
    case 'projects': {
      // 5 side-by-side miniature islands: Mine Minds, RythuVani, NomadCare, Education Support, Saree Try-On
      const islands: BlockDef[] = [];
      const xPositions = [-12.0, -6.0, 0.0, 6.0, 12.0];
      xPositions.forEach((x, idx) => {
        islands.push({ pos: [x, -0.45, 0], size: [5.0, 0.9, 5.2], tone: 'base' });
        if (idx === 0) {
          // Mine Minds: cutaway + rover block
          islands.push({ pos: [x, 0.95, -0.7], size: [4.2, 2.0, 2.6], tone: 'mid' });
          islands.push({ pos: [x + 0.3, 0.35, 1.2], size: [1.3, 0.65, 1.0], tone: 'accent' });
        } else if (idx === 1) {
          // RythuVani: field + tower/phone block
          islands.push({ pos: [x - 0.5, 0.15, 0.2], size: [3.6, 0.28, 3.6], tone: 'mid' });
          islands.push({ pos: [x + 1.0, 1.15, -0.6], size: [0.95, 1.9, 0.35], tone: 'accent' });
        } else if (idx === 2) {
          // NomadCare: travel room + cross/beacon
          islands.push({ pos: [x, 0.95, -0.4], size: [3.8, 1.9, 3.2], tone: 'mid' });
          islands.push({ pos: [x, 2.15, -0.4], size: [1.1, 0.6, 0.6], tone: 'accent' });
        } else if (idx === 3) {
          // Education Support: village huts + lantern threads
          islands.push({ pos: [x - 1.1, 0.65, -0.4], size: [1.3, 1.2, 1.2], tone: 'light' });
          islands.push({ pos: [x + 1.0, 0.65, -0.6], size: [1.3, 1.2, 1.2], tone: 'light' });
          islands.push({ pos: [x, 1.1, 0.8], size: [0.85, 0.85, 0.85], tone: 'accent', shape: 'sphere' });
        } else {
          // Saree Try-On: boutique arch + rack silhouettes
          islands.push({ pos: [x, 1.1, -0.6], size: [3.6, 2.2, 2.6], tone: 'mid' });
          islands.push({ pos: [x - 0.8, 0.95, 0.85], size: [0.7, 1.5, 0.35], tone: 'accent' });
          islands.push({ pos: [x + 0.1, 0.95, 0.85], size: [0.7, 1.5, 0.35], tone: 'light' });
          islands.push({ pos: [x + 1.0, 0.95, 0.85], size: [0.7, 1.5, 0.35], tone: 'accent' });
        }
      });
      return islands;
    }
    case 'about':
      return [
        { pos: [0, -0.45, 0], size: [9.0, 0.9, 7.0], tone: 'base' },
        // Room back wall with window frame
        { pos: [0, 1.6, -2.5], size: [7.6, 3.3, 0.5], tone: 'mid' },
        { pos: [0, 1.85, -2.18], size: [3.6, 1.8, 0.25], tone: 'accent' },
        // Night desk & laptop massing
        { pos: [0, 0.55, 0.5], size: [4.6, 1.1, 2.0], tone: 'light' },
        { pos: [-0.2, 1.55, 0.2], size: [2.1, 1.2, 0.18], tone: 'accent', rot: [-0.12, 0, 0] },
        { pos: [-0.2, 1.12, 0.95], size: [2.1, 0.12, 1.25], tone: 'mid' },
        // Lamp massing
        { pos: [1.7, 1.65, 0.2], size: [0.3, 1.2, 0.3], tone: 'mid', shape: 'cyl' },
        { pos: [1.7, 2.3, 0.2], size: [0.95, 0.6, 0.95], tone: 'accent', shape: 'cone' },
      ];
    case 'journey':
      return [
        { pos: [0, -0.45, 0], size: [12.4, 0.9, 7.6], tone: 'base' },
        // 5 upright graphic-novel milestone slabs climbing left -> right
        { pos: [-4.4, 1.1, 0.6], size: [1.9, 2.3, 0.45], tone: 'mid', rot: [0, 0.18, 0] },
        { pos: [-2.2, 1.55, 0.0], size: [1.9, 2.6, 0.45], tone: 'light', rot: [0, 0.08, 0] },
        { pos: [0.0, 2.0, -0.5], size: [2.0, 2.9, 0.45], tone: 'accent', rot: [0, 0, 0] },
        { pos: [2.2, 2.35, -0.9], size: [1.9, 2.7, 0.45], tone: 'light', rot: [0, -0.08, 0] },
        { pos: [4.4, 2.75, -1.2], size: [2.0, 3.0, 0.45], tone: 'accent', rot: [0, -0.18, 0] },
      ];
    case 'skills':
      return [
        { pos: [0, -0.45, 0], size: [11.2, 0.9, 7.0], tone: 'base' },
        // Workshop back wall
        { pos: [0, 1.4, -2.1], size: [9.8, 2.8, 0.45], tone: 'mid' },
        // 5 toolboxes lined up
        { pos: [-3.6, 0.65, 0.5], size: [1.55, 1.2, 1.2], tone: 'accent' },
        { pos: [-1.8, 0.65, 0.5], size: [1.55, 1.2, 1.2], tone: 'light' },
        { pos: [0.0, 0.65, 0.5], size: [1.55, 1.2, 1.2], tone: 'accent' },
        { pos: [1.8, 0.65, 0.5], size: [1.55, 1.2, 1.2], tone: 'light' },
        { pos: [3.6, 0.65, 0.5], size: [1.55, 1.2, 1.2], tone: 'accent' },
      ];
    case 'off-duty':
      return [
        { pos: [0, -0.45, 0], size: [11.0, 0.9, 7.2], tone: 'base' },
        // Winding ghat road block
        { pos: [0, 0.12, 0.8], size: [10.0, 0.25, 2.2], tone: 'mid' },
        // Hills backdrop
        { pos: [-3.0, 1.35, -1.8], size: [3.6, 2.5, 2.6], tone: 'mid', shape: 'cone' },
        { pos: [2.2, 1.6, -2.1], size: [4.2, 3.0, 2.8], tone: 'light', shape: 'cone' },
        // Moon disc (radius on X/Z, thickness on Y before X-rotation)
        { pos: [-0.8, 3.6, -2.9], size: [2.5, 0.3, 2.5], tone: 'accent', shape: 'cyl', rot: [Math.PI / 2, 0, 0] },
        // Bike silhouette block
        { pos: [-0.6, 0.72, 0.8], size: [1.8, 0.65, 0.55], tone: 'light' },
        { pos: [-1.2, 0.45, 0.8], size: [0.65, 0.65, 0.22], tone: 'accent', shape: 'torus' },
        { pos: [0.05, 0.45, 0.8], size: [0.65, 0.65, 0.22], tone: 'accent', shape: 'torus' },
      ];
    case 'contact':
      return [
        { pos: [0, -0.45, 0], size: [9.8, 0.9, 7.6], tone: 'base' },
        // Ground station room & antenna
        { pos: [-1.8, 1.0, 0], size: [3.6, 2.0, 2.8], tone: 'mid' },
        { pos: [1.6, 1.15, -0.2], size: [0.8, 2.2, 0.8], tone: 'light', shape: 'cyl' },
        { pos: [1.6, 2.5, -0.2], size: [2.2, 0.5, 2.2], tone: 'accent', shape: 'cone', rot: [Math.PI * 0.65, 0.2, 0] },
        // Orbital miniature globe hovering above for pull-back
        { pos: [0, 5.2, -3.5], size: [3.4, 3.4, 3.4], tone: 'light', shape: 'sphere' },
      ];
  }
}

interface GreyBlockIslandProps {
  id: DioramaChapterId;
  position: [number, number, number];
  isActive: boolean;
}

export const GreyBlockIsland = memo(function GreyBlockIsland({
  id,
  position,
  isActive,
}: GreyBlockIslandProps) {
  const groupRef = useRef<THREE.Group>(null);
  const scaleRef = useRef(0.94);

  const blocks = useMemo(() => getGreyBlocks(id), [id]);
  const ramp = useMemo(() => getToonRamp(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);

  const materials = useMemo(() => {
    const accentHex = ACCENT_BY_CHAPTER[id];
    return {
      base: new THREE.MeshToonMaterial({ color: TONE_HEX.base, gradientMap: ramp }),
      mid: new THREE.MeshToonMaterial({ color: TONE_HEX.mid, gradientMap: ramp }),
      light: new THREE.MeshToonMaterial({ color: TONE_HEX.light, gradientMap: ramp }),
      accent: new THREE.MeshToonMaterial({
        color: accentHex,
        gradientMap: ramp,
        emissive: accentHex,
        emissiveIntensity: 0.14,
      }),
    };
  }, [id, ramp]);

  useEffect(() => {
    return () => {
      materials.base.dispose();
      materials.mid.dispose();
      materials.light.dispose();
      materials.accent.dispose();
    };
  }, [materials]);

  // Smooth gentle arrival lift/scale without touching React state
  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const targetScale = isActive ? 1.0 : 0.96;
    scaleRef.current = THREE.MathUtils.damp(scaleRef.current, targetScale, 5.5, Math.min(delta, 0.05));
    g.scale.setScalar(scaleRef.current);
  });

  const shadowWidth = id === 'projects' ? 30 : 14;
  const shadowDepth = id === 'projects' ? 8 : 10;

  return (
    <group ref={groupRef} position={position} name={`island-${id}`}>
      {/* Fake soft contact shadow beneath floating island (zero dynamic shadow-map cost) */}
      <mesh
        geometry={SHARED_GEO.shadowPlane}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -1.35, 0]}
        scale={[shadowWidth, shadowDepth, 1]}
      >
        <meshBasicMaterial map={shadowTex} transparent opacity={0.55} depthWrite={false} />
      </mesh>

      {blocks.map((block, i) => {
        const mat = materials[block.tone ?? 'mid'];
        const shape = block.shape ?? 'box';
        const geo = SHARED_GEO[shape];
        return (
          <group key={i} position={block.pos} rotation={block.rot ?? [0, 0, 0]} scale={block.size}>
            <mesh geometry={geo} material={mat} />
            {shape === 'box' && (
              <lineSegments geometry={SHARED_GEO.boxEdges} material={EDGE_MAT} />
            )}
          </group>
        );
      })}
    </group>
  );
});
