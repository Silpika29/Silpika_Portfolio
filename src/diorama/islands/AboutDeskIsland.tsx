import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { AboutCc0Props, type AboutInteractTarget } from './AboutCc0Props';
import {
  PALETTE,
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getInkOutlineMaterial,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getToonRamp,
} from '../dioramaArt';

/** Painted window backdrop: moonlit night sky & seven Tirumala hills. */
function makeWindowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, c.height);
  sky.addColorStop(0, '#12101A');
  sky.addColorStop(0.65, '#1F2138');
  sky.addColorStop(1, '#362D3B');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle stars
  ctx.fillStyle = '#EFE6D2';
  const stars = [
    [42, 34], [98, 62], [160, 28], [218, 80], [285, 42],
    [340, 74], [462, 48], [418, 102], [132, 114], [256, 22],
  ];
  stars.forEach(([sx, sy], i) => {
    ctx.globalAlpha = 0.45 + (i % 3) * 0.2;
    ctx.beginPath();
    ctx.arc(sx, sy, i % 2 === 0 ? 2.4 : 1.6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // Glowing full moon
  const moonGlow = ctx.createRadialGradient(388, 76, 12, 388, 76, 78);
  moonGlow.addColorStop(0, 'rgba(247, 200, 67, 0.55)');
  moonGlow.addColorStop(1, 'rgba(247, 200, 67, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(280, 0, 220, 180);
  ctx.fillStyle = '#FFF3C4';
  ctx.beginPath();
  ctx.arc(388, 76, 30, 0, Math.PI * 2);
  ctx.fill();

  // Seven layered hill silhouettes
  ctx.fillStyle = '#2B2330';
  ctx.beginPath();
  ctx.moveTo(0, 320);
  ctx.lineTo(0, 225);
  ctx.quadraticCurveTo(60, 165, 115, 215);
  ctx.quadraticCurveTo(175, 140, 240, 205);
  ctx.quadraticCurveTo(300, 155, 365, 210);
  ctx.quadraticCurveTo(435, 150, 512, 200);
  ctx.lineTo(512, 320);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1D1720';
  ctx.beginPath();
  ctx.moveTo(0, 320);
  ctx.lineTo(0, 255);
  ctx.quadraticCurveTo(85, 205, 155, 248);
  ctx.quadraticCurveTo(225, 195, 295, 245);
  ctx.quadraticCurveTo(385, 198, 465, 245);
  ctx.lineTo(512, 232);
  ctx.lineTo(512, 320);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Stylized radar poster referencing NARL, ISRO. */
function makeRadarPosterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#172226';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#3E8C84';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 304);

  // Signal arcs going upward
  ctx.strokeStyle = '#F7C843';
  ctx.lineWidth = 4;
  for (let r = 34; r <= 102; r += 26) {
    ctx.beginPath();
    ctx.arc(128, 178, r, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  }
  // Dish curve
  ctx.strokeStyle = '#EFE6D2';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 210, 46, Math.PI * 0.15, Math.PI * 0.85, false);
  ctx.stroke();
  // Stand
  ctx.fillStyle = '#E8862E';
  ctx.fillRect(122, 248, 12, 34);
  ctx.fillRect(94, 276, 68, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Subtle glowing laptop code screen texture. */
function makeLaptopScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#151B1E';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#3E8C84';
  ctx.fillRect(0, 0, 256, 20);
  const lines = [
    { w: 120, col: '#F7C843' },
    { w: 165, col: '#8AE0D8' },
    { w: 96, col: '#EFE6D2' },
    { w: 148, col: '#E8862E' },
    { w: 112, col: '#8AE0D8' },
  ];
  lines.forEach((l, i) => {
    ctx.fillStyle = l.col;
    ctx.fillRect(20, 36 + i * 22, l.w, 8);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface AboutDeskIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  isActive?: boolean;
  lampOn?: boolean;
  steamBoostCount?: number;
  hoveredTarget?: AboutInteractTarget | null;
  hoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onInteract?: (target: AboutInteractTarget) => void;
  onHoverChange?: (target: AboutInteractTarget | null) => void;
}

export const AboutDeskIsland = memo(function AboutDeskIsland({
  position,
  isMobile,
  isActive = false,
  lampOn = true,
  steamBoostCount = 0,
  hoveredTarget = null,
  hoverLabelRef,
  onInteract,
  onHoverChange,
}: AboutDeskIslandProps) {
  const curtainLRef = useRef<THREE.Mesh>(null);
  const curtainRRef = useRef<THREE.Mesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const winTex = useMemo(() => makeWindowTexture(), []);
  const posterTex = useMemo(() => makeRadarPosterTexture(), []);
  const screenTex = useMemo(() => makeLaptopScreenTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const shelfBooksInstRef = useRef<THREE.InstancedMesh>(null);
  const winFrameInstRef = useRef<THREE.InstancedMesh>(null);
  const wallInstRef = useRef<THREE.InstancedMesh>(null);
  const trimInstRef = useRef<THREE.InstancedMesh>(null);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.6, 1.9, 13.7, isMobile ? 24 : 34), [isMobile]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const mats = useMemo(() => ({
    islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#CFC0AA', gradientMap: ramp }),
    islandTop: new THREE.MeshToonMaterial({ color: '#3E332B', gradientMap: ramp }),
    floor: new THREE.MeshToonMaterial({ color: '#7D583B', gradientMap: ramp }),
    wall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#E8DAC2', gradientMap: ramp }),
    wallTrim: new THREE.MeshToonMaterial({ color: '#543A29', gradientMap: ramp }),
    wood: new THREE.MeshToonMaterial({ color: '#6E4527', gradientMap: ramp }),
    woodDark: new THREE.MeshToonMaterial({ color: '#452A18', gradientMap: ramp }),
    winSky: new THREE.MeshBasicMaterial({ map: winTex }),
    curtain: new THREE.MeshToonMaterial({ color: '#F2E7D2', gradientMap: ramp, side: THREE.DoubleSide }),
    poster: new THREE.MeshBasicMaterial({ map: posterTex }),
    laptopScreen: new THREE.MeshBasicMaterial({ map: screenTex }),
    booksInst: new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: ramp }),
  }), [plasterTex, posterTex, ramp, screenTex, strataTex, winTex]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    if (shelfBooksInstRef.current) {
      const palette = [PALETTE.red, PALETTE.teal, PALETTE.sun, PALETTE.saffron, '#5A4A6E'];
      [-0.45, -0.25, -0.08, 0.1, 0.3, 0.46].forEach((bx, i) => {
        dummy.position.set(-2.18 + bx, 2.85 + 0.28 + (i % 2) * 0.04, -1.62);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.14, 0.46 + (i % 2) * 0.08, 0.28);
        dummy.updateMatrix();
        shelfBooksInstRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(palette[i % palette.length]);
        shelfBooksInstRef.current!.setColorAt(i, col);
      });
      shelfBooksInstRef.current.instanceMatrix.needsUpdate = true;
      if (shelfBooksInstRef.current.instanceColor) shelfBooksInstRef.current.instanceColor.needsUpdate = true;
    }
    if (winFrameInstRef.current) {
      const bars: Array<[number, number, number, number, number, number]> = [
        [0, 0.96, 0.04, 2.98, 0.12, 0.12],
        [0, -0.96, 0.04, 3.04, 0.14, 0.18],
        [-1.44, 0, 0.04, 0.12, 1.98, 0.12],
        [1.44, 0, 0.04, 0.12, 1.98, 0.12],
        [0, 0, 0.04, 0.07, 1.86, 0.08],
      ];
      bars.forEach(([x, y, z, sx, sy, sz], i) => {
        dummy.position.set(0.05 + x, 2.55 + y, -1.81 + z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        winFrameInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      winFrameInstRef.current.instanceMatrix.needsUpdate = true;
    }
    if (wallInstRef.current) {
      dummy.position.set(0, 2.15, -1.95);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(6.6, 4.0, 0.22);
      dummy.updateMatrix();
      wallInstRef.current.setMatrixAt(0, dummy.matrix);
      dummy.position.set(-3.22, 2.15, 0.15);
      dummy.scale.set(0.22, 4.0, 4.4);
      dummy.updateMatrix();
      wallInstRef.current.setMatrixAt(1, dummy.matrix);
      wallInstRef.current.instanceMatrix.needsUpdate = true;
    }
    if (trimInstRef.current) {
      dummy.position.set(0, 4.18, -1.92);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(6.82, 0.18, 0.34);
      dummy.updateMatrix();
      trimInstRef.current.setMatrixAt(0, dummy.matrix);
      dummy.position.set(0, 0.24, -1.82);
      dummy.scale.set(6.56, 0.16, 0.08);
      dummy.updateMatrix();
      trimInstRef.current.setMatrixAt(1, dummy.matrix);
      trimInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      boxGeo.dispose();
      planeGeo.dispose();
      winTex.dispose();
      posterTex.dispose();
      screenTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boxGeo, mats, planeGeo, posterTex, screenTex, winTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (curtainLRef.current) curtainLRef.current.rotation.z = Math.sin(t * 1.25) * 0.045;
    if (curtainRRef.current) curtainRRef.current.rotation.z = -Math.sin(t * 1.15 + 0.6) * 0.045;
  });

  return (
    <group position={position} name="island-about-desk">
      {/* Contact shadow & round base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, 0]} scale={[14.2, 11.8, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
      <mesh geometry={baseGeo.sideGeo} material={inkMat} scale={[1.012, 1.012, 1.012]} />
      <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />

      {/* ============ OPEN-FRONT ROOM ============ */}
      <group position={[0, 0.08, -0.15]} name="my-desk-room">
        {/* Floor */}
        <mesh position={[0, 0.08, 0.15]} scale={[6.6, 0.16, 4.4]} geometry={boxGeo} material={mats.floor} />
        <instancedMesh ref={wallInstRef} args={[boxGeo, mats.wall, 2]} />
        <instancedMesh ref={trimInstRef} args={[boxGeo, mats.wallTrim, 2]} />

        {/* Window with seven hills & moon */}
        <group position={[0.05, 2.55, -1.81]}>
          <mesh scale={[2.8, 1.85, 1]} geometry={planeGeo} material={mats.winSky} />
          <mesh
            ref={curtainLRef}
            position={[-1.22, 0.02, 0.12]}
            scale={[0.42, 2.02, 0.05]}
            geometry={boxGeo}
            material={mats.curtain}
          />
          <mesh
            ref={curtainRRef}
            position={[1.22, 0.02, 0.12]}
            scale={[0.42, 2.02, 0.05]}
            geometry={boxGeo}
            material={mats.curtain}
          />
        </group>
        <instancedMesh ref={winFrameInstRef} args={[boxGeo, mats.woodDark, 5]} />

        {/* Bookshelf on upper left back wall (instanced books — 1 draw call!) */}
        <mesh position={[-2.18, 2.85, -1.62]} scale={[1.25, 0.09, 0.42]} geometry={boxGeo} material={mats.wood} />
        <instancedMesh ref={shelfBooksInstRef} args={[boxGeo, mats.booksInst, 6]} />

        {/* Radar poster on right side of back wall (NARL nod) */}
        <mesh position={[2.22, 2.65, -1.81]} scale={[1.15, 1.44, 1]} geometry={planeGeo} material={mats.poster} />

        {/* CC0 Desk, Laptop, Lamp, Tumbler, Chair, Seated Avatar, Books & Plant */}
        <AboutCc0Props
          lampOn={lampOn}
          steamBoostCount={steamBoostCount}
          hoveredTarget={hoveredTarget}
          hoverLabelRef={hoverLabelRef}
          isActive={isActive}
          screenMat={mats.laptopScreen}
          onInteract={onInteract ?? (() => {})}
          onHoverChange={onHoverChange ?? (() => {})}
        />
      </group>
    </group>
  );
});
