import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { AboutLabMachine } from './AboutLabMachine';
import {
  AboutGalleryFrames,
  GALLERY_LEFT_WALL,
  GALLERY_RIGHT_WALL,
} from './AboutGalleryFrames';
import type { AboutCardId } from '../aboutTrainData';
import {
  PALETTE,
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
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
  ctx.fillStyle = '#EFE6D2';
  [[42, 34], [98, 62], [160, 28], [218, 80], [285, 42], [340, 74], [462, 48]].forEach(([sx, sy], i) => {
    ctx.globalAlpha = 0.5 + (i % 3) * 0.18;
    ctx.beginPath();
    ctx.arc(sx, sy, i % 2 === 0 ? 2.5 : 1.6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  const moonGlow = ctx.createRadialGradient(388, 76, 12, 388, 76, 78);
  moonGlow.addColorStop(0, 'rgba(247, 200, 67, 0.55)');
  moonGlow.addColorStop(1, 'rgba(247, 200, 67, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(280, 0, 220, 180);
  ctx.fillStyle = '#FFF3C4';
  ctx.beginPath();
  ctx.arc(388, 76, 30, 0, Math.PI * 2);
  ctx.fill();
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

/** Warm woven rug texture under the neural-network lab machine & avatar. */
function makeRugTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6E2D24';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#EFE6D2';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 476, 220);
  ctx.strokeStyle = '#F7C843';
  ctx.lineWidth = 5;
  ctx.strokeRect(36, 36, 440, 184);
  // Subtle geometric center diamond pattern
  ctx.fillStyle = '#3E8C84';
  ctx.beginPath();
  ctx.moveTo(256, 62);
  ctx.lineTo(356, 128);
  ctx.lineTo(256, 194);
  ctx.lineTo(156, 128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#F7C843';
  ctx.lineWidth = 4;
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface AboutDeskIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  isActive?: boolean;
  fedCards?: AboutCardId[];
  pulseCount?: number;
  hoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onFeedNext?: () => void;
  onOpenPhoto?: (id: number) => void;
}

export const AboutDeskIsland = memo(function AboutDeskIsland({
  position,
  isMobile,
  isActive = false,
  fedCards = [],
  pulseCount = 0,
  hoverLabelRef,
  onFeedNext,
  onOpenPhoto,
}: AboutDeskIslandProps) {
  const ceilingGlowRef = useRef<THREE.Mesh>(null);
  const trimInstRef = useRef<THREE.InstancedMesh>(null);
  const sideWallInstRef = useRef<THREE.InstancedMesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const winTex = useMemo(() => makeWindowTexture(), []);
  const rugTex = useMemo(() => makeRugTexture(), []);

  // Larger island base for the 1.6× gallery lab room
  const baseGeo = useMemo(() => buildRoundIslandGeometry(8.4, 2.2, 13.7, isMobile ? 26 : 36), [isMobile]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 14), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const mats = useMemo(
    () => ({
      islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#CFC0AA', gradientMap: ramp }),
      islandTop: new THREE.MeshToonMaterial({ color: '#3E332B', gradientMap: ramp }),
      floor: new THREE.MeshToonMaterial({ color: '#7D583B', gradientMap: ramp }),
      rug: new THREE.MeshToonMaterial({ map: rugTex, gradientMap: ramp }),
      wall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#E8DAC2', gradientMap: ramp }),
      wallTrim: new THREE.MeshToonMaterial({ color: '#543A29', gradientMap: ramp }),
      woodDark: new THREE.MeshToonMaterial({ color: '#452A18', gradientMap: ramp }),
      winSky: new THREE.MeshBasicMaterial({ map: winTex }),
      brass: new THREE.MeshToonMaterial({ color: PALETTE.sun, emissive: PALETTE.saffron, emissiveIntensity: 0.35, gradientMap: ramp }),
      bulb: new THREE.MeshBasicMaterial({ color: '#FFF0AC' }),
      ceilingGlow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: '#FFE082',
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    }),
    [glowTex, plasterTex, ramp, rugTex, strataTex, winTex],
  );

  // Populate static back/angled walls, window frame & trims in instanced meshes (tiny draw calls!)
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (sideWallInstRef.current) {
      // 0: back wall
      dummy.position.set(0, 2.86, -3.12);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(10.65, 5.4, 0.24);
      dummy.updateMatrix();
      sideWallInstRef.current.setMatrixAt(0, dummy.matrix);
      // 1: left angled side wall ("Childhood")
      dummy.position.set(GALLERY_LEFT_WALL.pos[0], 2.86, GALLERY_LEFT_WALL.pos[2]);
      dummy.rotation.set(0, GALLERY_LEFT_WALL.rotY, 0);
      dummy.scale.set(5.2, 5.4, 0.22);
      dummy.updateMatrix();
      sideWallInstRef.current.setMatrixAt(1, dummy.matrix);
      // 2: right angled side wall ("Leadership")
      dummy.position.set(GALLERY_RIGHT_WALL.pos[0], 2.86, GALLERY_RIGHT_WALL.pos[2]);
      dummy.rotation.set(0, GALLERY_RIGHT_WALL.rotY, 0);
      dummy.scale.set(5.2, 5.4, 0.22);
      dummy.updateMatrix();
      sideWallInstRef.current.setMatrixAt(2, dummy.matrix);
      sideWallInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (trimInstRef.current) {
      const bars: Array<[number, number, number, number, number, number]> = [
        [0, 5.58, -3.08, 10.85, 0.2, 0.36],
        [0, 0.28, -2.98, 10.6, 0.18, 0.08],
        [0, 5.58, -0.55, 11.6, 0.14, 0.22],
        [0, 5.36, -0.55, 0.06, 0.44, 0.06], // pendant cord folded in (-1 draw call!)
        [-3.95, 3.85 + 0.72, -2.91, 2.26, 0.1, 0.1],
        [-3.95, 3.85 - 0.72, -2.91, 2.32, 0.12, 0.16],
        [-3.95 - 1.08, 3.85, -2.91, 0.1, 1.48, 0.1],
        [-3.95 + 1.08, 3.85, -2.91, 0.1, 1.48, 0.1],
        [-3.95, 3.85, -2.91, 0.06, 1.38, 0.07],
      ];
      bars.forEach(([x, y, z, sx, sy, sz], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        trimInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trimInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      boxGeo.dispose();
      cylGeo.dispose();
      planeGeo.dispose();
      winTex.dispose();
      rugTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boxGeo, cylGeo, mats, planeGeo, rugTex, winTex]);

  useFrame((state) => {
    if (ceilingGlowRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 1.6) * 0.05;
      ceilingGlowRef.current.scale.set(5.6 * s, 3.6 * s, 1);
    }
  });

  return (
    <group position={position} name="island-about-gallery-lab">
      {/* Soft contact shadow & round layered island base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.5, 0]} scale={[20.5, 16.5, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
      <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />

      {/* ============ 1.6× OPEN-FRONT GALLERY LAB ROOM ============ */}
      <group position={[0, 0.08, 0]} name="about-gallery-room">
        {/* Warm wooden floor + cozy woven rug */}
        <mesh position={[0, 0.08, -0.15]} scale={[13.4, 0.16, 6.2]} geometry={boxGeo} material={mats.floor} />
        <mesh position={[-1.15, 0.17, 0.15]} rotation={[-Math.PI / 2, 0, 0]} scale={[5.9, 3.3, 1]} geometry={planeGeo} material={mats.rug} />

        {/* Instanced back wall + 2 slightly angled side walls + trims/window-frame/pendant cord */}
        <instancedMesh ref={sideWallInstRef} args={[boxGeo, mats.wall, 3]} />
        <instancedMesh ref={trimInstRef} args={[boxGeo, mats.wallTrim, 9]} />

        {/* Moonlit seven-hills window tucked upper-left back wall */}
        <mesh position={[-3.95, 3.85, -2.97]} scale={[2.12, 1.36, 1]} geometry={planeGeo} material={mats.winSky} />

        {/* Hanging warm ceiling pendant lamp */}
        <group position={[0, 5.2, -0.55]} name="ceiling-pendant-lamp">
          <mesh position={[0, -0.14, 0]} scale={[0.92, 0.28, 0.92]} geometry={cylGeo} material={mats.brass} />
          <mesh position={[0, -0.26, 0]} scale={[0.32, 0.2, 0.32]} geometry={cylGeo} material={mats.bulb} />
          <mesh ref={ceilingGlowRef} position={[0, -1.25, 0.25]} scale={[5.6, 3.6, 1]} geometry={planeGeo} material={mats.ceilingGlow} />
        </group>

        {/* All 4 gallery wall title boards, 7 uncropped photo frames, trophy shelf, bike poster & helmet */}
        <AboutGalleryFrames
          isActive={isActive}
          hoverLabelRef={hoverLabelRef}
          onOpenPhoto={onOpenPhoto ?? (() => {})}
        />

        {/* Hero neural-network machine, avatar, CC0 desk, steaming tumbler & 5 trainable props */}
        <AboutLabMachine
          fedCards={fedCards}
          pulseCount={pulseCount}
          isActive={isActive}
          hoverLabelRef={hoverLabelRef}
          onFeedNext={onFeedNext ?? (() => {})}
        />
      </group>
    </group>
  );
});
