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
}

export const AboutDeskIsland = memo(function AboutDeskIsland({
  position,
  isMobile,
}: AboutDeskIslandProps) {
  const torsoRef = useRef<THREE.Mesh>(null);
  const armLRef = useRef<THREE.Mesh>(null);
  const armRRef = useRef<THREE.Mesh>(null);
  const curtainLRef = useRef<THREE.Mesh>(null);
  const curtainRRef = useRef<THREE.Mesh>(null);
  const steamRefs = useRef<Array<THREE.Mesh | null>>([]);
  const lampGlowRef = useRef<THREE.Mesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const winTex = useMemo(() => makeWindowTexture(), []);
  const posterTex = useMemo(() => makeRadarPosterTexture(), []);
  const screenTex = useMemo(() => makeLaptopScreenTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.6, 1.9, 13.7, isMobile ? 24 : 34), [isMobile]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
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
    laptopBody: new THREE.MeshToonMaterial({ color: '#2F2C2A', gradientMap: ramp }),
    laptopScreen: new THREE.MeshBasicMaterial({ map: screenTex }),
    steel: new THREE.MeshToonMaterial({ color: '#C5C9C8', gradientMap: ramp }),
    lampShade: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    lampBulb: new THREE.MeshBasicMaterial({ color: '#FFF0AC' }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    steam: new THREE.MeshBasicMaterial({ color: '#EFE6D2', transparent: true, opacity: 0.45, depthWrite: false }),
    chair: new THREE.MeshToonMaterial({ color: '#2E4F4C', gradientMap: ramp }),
    hoodie: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    pants: new THREE.MeshToonMaterial({ color: '#24201E', gradientMap: ramp }),
    skin: new THREE.MeshToonMaterial({ color: '#C68B62', gradientMap: ramp }),
    hair: new THREE.MeshToonMaterial({ color: '#221713', gradientMap: ramp }),
    bookColors: [
      new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
      new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
      new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
      new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
      new THREE.MeshToonMaterial({ color: '#5A4A6E', gradientMap: ramp }),
    ],
    pot: new THREE.MeshToonMaterial({ color: PALETTE.terracotta, gradientMap: ramp }),
    plant: new THREE.MeshToonMaterial({ color: '#3E7E5D', gradientMap: ramp }),
  }), [glowTex, plasterTex, posterTex, ramp, screenTex, strataTex, winTex]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      winTex.dispose();
      posterTex.dispose();
      screenTex.dispose();
      mats.bookColors.forEach((m) => m.dispose());
      Object.entries(mats).forEach(([k, m]) => {
        if (k !== 'bookColors' && m instanceof THREE.Material) m.dispose();
      });
    };
  }, [baseGeo, boxEdges, boxGeo, cylGeo, mats, planeGeo, posterTex, screenTex, sphereGeo, winTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Avatar breathes gently
    if (torsoRef.current) {
      torsoRef.current.scale.y = 0.72 + Math.sin(t * 1.9) * 0.025;
    }
    // Subtle alternating typing hands
    if (armLRef.current) armLRef.current.position.y = 0.96 + Math.sin(t * 9.5) * 0.022;
    if (armRRef.current) armRRef.current.position.y = 0.96 + Math.cos(t * 9.5) * 0.022;
    // Curtains drift in evening breeze
    if (curtainLRef.current) curtainLRef.current.rotation.z = Math.sin(t * 1.25) * 0.045;
    if (curtainRRef.current) curtainRRef.current.rotation.z = -Math.sin(t * 1.15 + 0.6) * 0.045;
    // Steam rises from steel tumbler
    steamRefs.current.forEach((puff, i) => {
      if (!puff) return;
      const cyc = (t * 0.55 + i / 3) % 1;
      puff.position.set(Math.sin(t * 2 + i * 2) * 0.06, 0.25 + cyc * 0.72, 0);
      const s = 0.1 + cyc * 0.16;
      puff.scale.setScalar(s);
      (puff.material as THREE.MeshBasicMaterial).opacity = (1 - cyc) * 0.48;
    });
    // Warm lamp breathing
    if (lampGlowRef.current) {
      const s = 1.15 + Math.sin(t * 2.2) * 0.08;
      lampGlowRef.current.scale.setScalar(s);
    }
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
        <lineSegments position={[0, 0.08, 0.15]} scale={[6.6, 0.16, 4.4]} geometry={boxEdges} material={edgeMat} />

        {/* Back wall */}
        <mesh position={[0, 2.15, -1.95]} scale={[6.6, 4.0, 0.22]} geometry={boxGeo} material={mats.wall} />
        <lineSegments position={[0, 2.15, -1.95]} scale={[6.6, 4.0, 0.22]} geometry={boxEdges} material={edgeMat} />
        <mesh position={[0, 4.18, -1.92]} scale={[6.82, 0.18, 0.34]} geometry={boxGeo} material={mats.wallTrim} />
        <mesh position={[0, 0.24, -1.82]} scale={[6.56, 0.16, 0.08]} geometry={boxGeo} material={mats.wallTrim} />

        {/* Left cutaway wall */}
        <mesh position={[-3.22, 2.15, 0.15]} scale={[0.22, 4.0, 4.4]} geometry={boxGeo} material={mats.wall} />
        <lineSegments position={[-3.22, 2.15, 0.15]} scale={[0.22, 4.0, 4.4]} geometry={boxEdges} material={edgeMat} />

        {/* Window with seven hills & moon */}
        <group position={[0.05, 2.55, -1.81]}>
          <mesh scale={[2.8, 1.85, 1]} geometry={planeGeo} material={mats.winSky} />
          {/* Wooden frame & mullions */}
          <mesh position={[0, 0.96, 0.04]} scale={[2.98, 0.12, 0.12]} geometry={boxGeo} material={mats.woodDark} />
          <mesh position={[0, -0.96, 0.04]} scale={[3.04, 0.14, 0.18]} geometry={boxGeo} material={mats.woodDark} />
          <mesh position={[-1.44, 0, 0.04]} scale={[0.12, 1.98, 0.12]} geometry={boxGeo} material={mats.woodDark} />
          <mesh position={[1.44, 0, 0.04]} scale={[0.12, 1.98, 0.12]} geometry={boxGeo} material={mats.woodDark} />
          <mesh position={[0, 0, 0.04]} scale={[0.07, 1.86, 0.08]} geometry={boxGeo} material={mats.woodDark} />
          {/* Moving curtains */}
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

        {/* Bookshelf on upper left back wall */}
        <group position={[-2.18, 2.85, -1.62]}>
          <mesh scale={[1.25, 0.09, 0.42]} geometry={boxGeo} material={mats.wood} />
          {[-0.45, -0.25, -0.08, 0.1, 0.3, 0.46].map((bx, i) => (
            <mesh
              key={i}
              position={[bx, 0.28 + (i % 2) * 0.04, 0]}
              scale={[0.14, 0.46 + (i % 2) * 0.08, 0.28]}
              geometry={boxGeo}
              material={mats.bookColors[i % mats.bookColors.length]}
            />
          ))}
        </group>

        {/* Radar poster on right side of back wall (NARL nod) */}
        <mesh position={[2.22, 2.65, -1.81]} scale={[1.15, 1.44, 1]} geometry={planeGeo} material={mats.poster} />

        {/* ============ WOODEN DESK ============ */}
        <group position={[0.05, 0.16, -0.95]} name="study-desk">
          {/* Desktop slab */}
          <mesh position={[0, 1.05, 0]} scale={[3.4, 0.14, 1.35]} geometry={boxGeo} material={mats.wood} />
          <lineSegments position={[0, 1.05, 0]} scale={[3.4, 0.14, 1.35]} geometry={boxEdges} material={edgeMat} />
          {/* Four desk legs */}
          {[-1.52, 1.52].map((lx) =>
            [-0.52, 0.52].map((lz) => (
              <mesh key={`${lx}-${lz}`} position={[lx, 0.52, lz]} scale={[0.14, 1.04, 0.14]} geometry={boxGeo} material={mats.woodDark} />
            )),
          )}
          {/* Side drawer */}
          <mesh position={[1.18, 0.72, 0]} scale={[0.78, 0.52, 1.15]} geometry={boxGeo} material={mats.woodDark} />

          {/* LARGE LAPTOP */}
          <group position={[-0.08, 1.13, 0.02]} name="desk-laptop">
            <mesh position={[0, 0.04, 0.14]} scale={[1.15, 0.07, 0.78]} geometry={boxGeo} material={mats.laptopBody} />
            <group position={[0, 0.08, -0.24]} rotation={[-0.18, 0, 0]}>
              <mesh position={[0, 0.42, 0]} scale={[1.15, 0.84, 0.06]} geometry={boxGeo} material={mats.laptopBody} />
              <mesh position={[0, 0.42, 0.036]} scale={[1.02, 0.68, 1]} geometry={planeGeo} material={mats.laptopScreen} />
            </group>
          </group>

          {/* DESK LAMP (warm glow) */}
          <group position={[-1.22, 1.12, -0.18]} name="desk-lamp">
            <mesh position={[0, 0.04, 0]} scale={[0.38, 0.08, 0.38]} geometry={cylGeo} material={mats.laptopBody} />
            <mesh position={[0, 0.42, 0]} rotation={[0, 0, -0.22]} scale={[0.06, 0.76, 0.06]} geometry={cylGeo} material={mats.laptopBody} />
            <mesh position={[0.16, 0.76, 0.06]} rotation={[0, 0, -0.5]} scale={[0.42, 0.28, 0.42]} geometry={cylGeo} material={mats.lampShade} />
            <mesh position={[0.24, 0.66, 0.08]} scale={[0.16, 0.16, 0.16]} geometry={sphereGeo} material={mats.lampBulb} />
            <mesh ref={lampGlowRef} position={[0.24, 0.66, 0.14]} scale={[1.15, 1.15, 1]} geometry={planeGeo} material={mats.glow} />
          </group>

          {/* STEEL TUMBLER + RISING STEAM */}
          <group position={[1.05, 1.12, 0.22]} name="steel-tumbler">
            <mesh position={[0, 0.16, 0]} scale={[0.2, 0.32, 0.2]} geometry={cylGeo} material={mats.steel} />
            {[0, 1, 2].map((si) => (
              <mesh
                key={si}
                ref={(el) => {
                  steamRefs.current[si] = el;
                }}
                position={[0, 0.38, 0]}
                geometry={sphereGeo}
              >
                <meshBasicMaterial color="#EFE6D2" transparent opacity={0.42} depthWrite={false} />
              </mesh>
            ))}
          </group>
        </group>

        {/* ============ CHAIR & SEATED AVATAR (BREATHING + TYPING) ============ */}
        <group position={[-0.02, 0.16, 0.18]} name="seated-avatar">
          {/* Chair base & legs */}
          <mesh position={[0, 0.54, 0.18]} scale={[0.78, 0.1, 0.72]} geometry={boxGeo} material={mats.chair} />
          <mesh position={[0, 1.02, 0.52]} scale={[0.76, 0.92, 0.1]} geometry={boxGeo} material={mats.chair} />
          {[-0.32, 0.32].map((cx) =>
            [-0.1, 0.44].map((cz) => (
              <mesh key={`${cx}-${cz}`} position={[cx, 0.27, cz]} scale={[0.07, 0.54, 0.07]} geometry={cylGeo} material={mats.woodDark} />
            )),
          )}
          {/* Seated legs */}
          <mesh position={[-0.14, 0.62, -0.05]} scale={[0.2, 0.2, 0.56]} geometry={boxGeo} material={mats.pants} />
          <mesh position={[0.14, 0.62, -0.05]} scale={[0.2, 0.2, 0.56]} geometry={boxGeo} material={mats.pants} />
          {/* Breathing torso */}
          <mesh ref={torsoRef} position={[0, 0.96, 0.18]} scale={[0.56, 0.72, 0.34]} geometry={boxGeo} material={mats.hoodie} />
          {/* Typing arms reaching toward laptop */}
          <mesh ref={armLRef} position={[-0.28, 0.96, -0.22]} rotation={[1.25, 0, -0.18]} scale={[0.12, 0.52, 0.12]} geometry={cylGeo} material={mats.hoodie} />
          <mesh ref={armRRef} position={[0.28, 0.96, -0.22]} rotation={[1.25, 0, 0.18]} scale={[0.12, 0.52, 0.12]} geometry={cylGeo} material={mats.hoodie} />
          {/* Head & bun */}
          <mesh position={[0, 1.54, 0.18]} scale={[0.42, 0.42, 0.42]} geometry={sphereGeo} material={mats.skin} />
          <mesh position={[0, 1.62, 0.22]} scale={[0.46, 0.36, 0.42]} geometry={sphereGeo} material={mats.hair} />
          <mesh position={[0, 1.48, 0.44]} scale={[0.22, 0.22, 0.22]} geometry={sphereGeo} material={mats.hair} />
        </group>

        {/* Potted corner plant */}
        <group position={[2.45, 0.16, -0.85]}>
          <mesh position={[0, 0.26, 0]} scale={[0.52, 0.52, 0.52]} geometry={cylGeo} material={mats.pot} />
          <mesh position={[0, 0.76, 0]} scale={[0.68, 0.62, 0.68]} geometry={sphereGeo} material={mats.plant} />
        </group>
      </group>
    </group>
  );
});
