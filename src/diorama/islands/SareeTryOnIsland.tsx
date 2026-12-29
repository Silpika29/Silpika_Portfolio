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

interface SareeSwatch {
  color: string;
  trim: string;
}

/** Colors matching the 5 seeded sarees in Saree_Try_On_Virtually/virtual-saree-backend/backend/seed.py */
const SEEDED_SAREES: SareeSwatch[] = [
  { color: '#B82E2E', trim: '#F7C843' }, // Crimson Bridal Banarasi (Red)
  { color: '#E0AF32', trim: '#8E2020' }, // Golden Kanjivaram Masterpiece (Gold)
  { color: '#3B78B5', trim: '#EFE6D2' }, // Azure Daily Wear Cotton (Blue)
  { color: '#2F8A64', trim: '#F7C843' }, // Emerald Green Chiffon (Green)
  { color: '#253A6E', trim: '#E8B838' }, // Midnight Blue Georgette (Navy)
];

const MANNEQUIN_SPOTS: Array<{ x: number; z: number; rotY: number; swatch: SareeSwatch }> = [
  { x: -1.15, z: 0.95, rotY: 0.25, swatch: SEEDED_SAREES[0] }, // Red Banarasi
  { x: 0.0, z: 1.35, rotY: 0.0, swatch: SEEDED_SAREES[1] }, // Gold Kanjivaram
  { x: 1.15, z: 0.95, rotY: -0.25, swatch: SEEDED_SAREES[3] }, // Green Chiffon
];

interface SareeTryOnIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  /** Skip redundant round base & bottom shadow when mounted flush inside Project City */
  embedded?: boolean;
  /** Lightweight detail mode when not the focused area (keeps Project City < 150 draw calls) */
  simplified?: boolean;
}

export const SareeTryOnIsland = memo(function SareeTryOnIsland({
  position,
  isMobile,
  embedded = false,
  simplified = false,
}: SareeTryOnIslandProps) {
  const drapeRefs = useRef<Array<THREE.Group | null>>([]);
  const scanLineRef = useRef<THREE.Mesh>(null);
  const lanternGlowRefs = useRef<Array<THREE.Mesh | null>>([]);
  const pedestalInstRef = useRef<THREE.InstancedMesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.0, 1.85, 9.7, isMobile ? 24 : 34), [isMobile]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const skirtGeo = useMemo(() => new THREE.CylinderGeometry(0.18, 0.34, 0.78, 10), []);
  const torsoGeo = useMemo(() => new THREE.CylinderGeometry(0.2, 0.14, 0.42, 10), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const drapeGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(0.32, 1.05, 0.045, 1, 4, 1);
    g.translate(0, -0.525, 0);
    return g;
  }, []);

  const mats = useMemo(() => ({
    islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#CFC0AA', gradientMap: ramp }),
    islandTop: new THREE.MeshToonMaterial({ color: '#5A3A44', gradientMap: ramp }),
    floor: new THREE.MeshToonMaterial({ color: '#8A5D68', gradientMap: ramp }),
    step: new THREE.MeshToonMaterial({ color: '#CBB89D', gradientMap: ramp }),
    wall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#F2E5CE', gradientMap: ramp }),
    wallTrim: new THREE.MeshToonMaterial({ color: '#5E2432', gradientMap: ramp }),
    wood: new THREE.MeshToonMaterial({ color: '#5A3722', gradientMap: ramp }),
    brass: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
    awnRed: new THREE.MeshToonMaterial({ color: '#B8342A', gradientMap: ramp }),
    awnCream: new THREE.MeshToonMaterial({ color: '#EFE6D2', gradientMap: ramp }),
    winGlow: new THREE.MeshBasicMaterial({ color: '#FFE08A' }),
    mirrorGlass: new THREE.MeshBasicMaterial({ color: '#2B5B60' }),
    scanBar: new THREE.MeshBasicMaterial({ color: '#6CF0E2', transparent: true, opacity: 0.85 }),
    cameraBody: new THREE.MeshToonMaterial({ color: '#23201E', gradientMap: ramp }),
    cameraLens: new THREE.MeshBasicMaterial({ color: '#5CD6CC' }),
    mannequinForm: new THREE.MeshToonMaterial({ color: '#DFC7A8', gradientMap: ramp }),
    pot: new THREE.MeshToonMaterial({ color: PALETTE.terracotta, gradientMap: ramp }),
    plant: new THREE.MeshToonMaterial({ color: '#3E7E5D', gradientMap: ramp }),
    lanternCore: new THREE.MeshBasicMaterial({ color: '#FFE89E' }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    sareeMats: SEEDED_SAREES.map((s) => ({
      body: new THREE.MeshToonMaterial({ color: s.color, gradientMap: ramp }),
      trim: new THREE.MeshToonMaterial({ color: s.trim, gradientMap: ramp }),
    })),
  }), [glowTex, plasterTex, ramp, strataTex]);

  useEffect(() => {
    if (!pedestalInstRef.current) return;
    const dummy = new THREE.Object3D();
    MANNEQUIN_SPOTS.forEach((m, i) => {
      dummy.position.set(m.x, 0.28, m.z);
      dummy.rotation.set(0, m.rotY, 0);
      dummy.scale.set(0.86, 0.22, 0.86);
      dummy.updateMatrix();
      pedestalInstRef.current!.setMatrixAt(i, dummy.matrix);
    });
    pedestalInstRef.current.instanceMatrix.needsUpdate = true;
  }, [simplified]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      skirtGeo.dispose();
      torsoGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      drapeGeo.dispose();
      mats.sareeMats.forEach((s) => {
        s.body.dispose();
        s.trim.dispose();
      });
      Object.entries(mats).forEach(([k, m]) => {
        if (k !== 'sareeMats' && m instanceof THREE.Material) m.dispose();
      });
    };
  }, [baseGeo, boxEdges, boxGeo, cylGeo, drapeGeo, mats, planeGeo, skirtGeo, sphereGeo, torsoGeo]);

  useFrame((state) => {
    if (simplified) return;
    const t = state.clock.elapsedTime;
    // Gentle breeze swaying the 5 hanging sarees on the boutique rail
    for (let i = 0; i < drapeRefs.current.length; i++) {
      const grp = drapeRefs.current[i];
      if (!grp) continue;
      grp.rotation.x = Math.sin(t * 1.45 + i * 0.85) * 0.08 + 0.03;
      grp.rotation.z = Math.cos(t * 0.9 + i * 1.1) * 0.025;
    }
    // Gentle vertical pose-tracking scan bar inside the virtual try-on mirror
    if (scanLineRef.current) {
      scanLineRef.current.position.y = 1.05 + Math.sin(t * 1.9) * 0.56;
    }
    // Warm flicker on boutique lanterns
    for (let i = 0; i < lanternGlowRefs.current.length; i++) {
      const gl = lanternGlowRefs.current[i];
      if (gl) {
        const s = 0.95 + Math.sin(t * 2.6 + i * 2.1) * 0.08;
        gl.scale.setScalar(s);
      }
    }
  });

  const awningStripes = [-1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6];

  return (
    <group position={position} name="saree-try-on-island">
      {!embedded && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.15, 0]} scale={[12.5, 10.5, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={shadowTex} transparent opacity={0.55} depthWrite={false} />
          </mesh>
          <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
          <mesh geometry={baseGeo.sideGeo} material={inkMat} scale={[1.01, 1.01, 1.01]} />
          <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />
        </>
      )}

      {/* ============ BOUTIQUE COURTYARD DECK & FRONT STEPS ============ */}
      <mesh position={[0, 0.08, 0.25]} scale={[5.6, 0.16, 4.1]} geometry={boxGeo} material={mats.floor} />
      {!simplified && <lineSegments position={[0, 0.08, 0.25]} scale={[5.6, 0.16, 4.1]} geometry={boxEdges} material={edgeMat} />}
      <mesh position={[0, 0.06, 2.55]} scale={[2.6, 0.12, 0.55]} geometry={boxGeo} material={mats.step} />

      {simplified ? (
        /* Lightweight silhouette when another area or overview is active (keeps Project City < 150 draw calls) */
        <group name="saree-boutique-lod">
          <mesh position={[0, 1.4, -0.95]} scale={[4.2, 2.5, 1.8]} geometry={boxGeo} material={mats.wall} />
          <mesh position={[0, 2.72, -0.9]} scale={[4.48, 0.28, 2.02]} geometry={boxGeo} material={mats.wallTrim} />
          <mesh position={[0, 2.1, 0.33]} rotation={[0.38, 0, 0]} scale={[4.05, 0.12, 0.92]} geometry={boxGeo} material={mats.awnRed} />
          <mesh position={[-1.15, 0.85, 0.95]} geometry={skirtGeo} material={mats.sareeMats[0].body} />
          <mesh position={[0.0, 0.85, 1.35]} geometry={skirtGeo} material={mats.sareeMats[1].body} />
          <mesh position={[1.15, 0.85, 0.95]} geometry={skirtGeo} material={mats.sareeMats[3].body} />
          <mesh position={[2.22, 1.16, 0.72]} rotation={[0, -0.46, 0]} scale={[0.98, 1.82, 0.08]} geometry={boxGeo} material={mats.mirrorGlass} />
        </group>
      ) : (
        <>

      {/* ============ BOUTIQUE STOREFRONT BUILDING ============ */}
      <group position={[0, 0.16, -0.95]} name="saree-boutique-building">
        {/* Main cream plaster box */}
        <mesh position={[0, 1.25, 0]} scale={[4.2, 2.5, 1.8]} geometry={boxGeo} material={mats.wall} />
        {!simplified && <lineSegments position={[0, 1.25, 0]} scale={[4.2, 2.5, 1.8]} geometry={boxEdges} material={edgeMat} />}

        {/* Maroon roofline cornice & plinth trim */}
        <mesh position={[0, 2.56, 0.05]} scale={[4.48, 0.22, 2.02]} geometry={boxGeo} material={mats.wallTrim} />
        <mesh position={[0, 2.74, 0.05]} scale={[4.1, 0.16, 1.75]} geometry={boxGeo} material={mats.brass} />
        <mesh position={[0, 0.12, 0.02]} scale={[4.3, 0.24, 1.88]} geometry={boxGeo} material={mats.wallTrim} />

        {/* Glowing central doorway & display windows */}
        <mesh position={[0, 0.88, 0.91]} scale={[1.15, 1.56, 0.04]} geometry={planeGeo} material={mats.winGlow} />
        <mesh position={[0, 1.72, 0.94]} scale={[1.38, 0.14, 0.12]} geometry={boxGeo} material={mats.brass} />
        {[-1.32, 1.32].map((wx, i) => (
          <group key={i} position={[wx, 1.05, 0.91]}>
            <mesh scale={[0.92, 1.08, 0.04]} geometry={planeGeo} material={mats.winGlow} />
            <mesh position={[0, 0.56, 0.02]} scale={[1.04, 0.08, 0.08]} geometry={boxGeo} material={mats.wood} />
            <mesh position={[0, -0.56, 0.02]} scale={[1.04, 0.1, 0.12]} geometry={boxGeo} material={mats.wood} />
          </group>
        ))}

        {/* Carved storefront pillars */}
        {[-2.02, -0.7, 0.7, 2.02].map((px, i) => (
          <mesh key={i} position={[px, 1.18, 0.95]} scale={[0.14, 2.36, 0.14]} geometry={boxGeo} material={mats.wood} />
        ))}

        {/* Striped fabric boutique awning */}
        <group position={[0, 2.1, 1.28]} rotation={[0.38, 0, 0]}>
          {simplified ? (
            <mesh scale={[4.05, 0.1, 0.92]} geometry={boxGeo} material={mats.awnRed} />
          ) : (
            awningStripes.map((ax, i) => (
              <mesh
                key={i}
                position={[ax, 0, 0]}
                scale={[0.42, 0.1, 0.92]}
                geometry={boxGeo}
                material={i % 2 === 0 ? mats.awnRed : mats.awnCream}
              />
            ))
          )}
          <mesh position={[0, -0.06, 0.46]} scale={[4.05, 0.12, 0.04]} geometry={boxGeo} material={mats.brass} />
        </group>

        {/* Boutique roof finials (golden brass domes) */}
        {[-1.55, 0, 1.55].map((fx, i) => (
          <mesh key={i} position={[fx, 2.95, 0.05]} scale={[0.28, 0.34, 0.28]} geometry={sphereGeo} material={mats.brass} />
        ))}
      </group>

      {/* ============ 3 DRESSED MANNEQUINS (INSTANCED PEDESTALS) ============ */}
      <instancedMesh ref={pedestalInstRef} args={[cylGeo, mats.wood, MANNEQUIN_SPOTS.length]} />
      {MANNEQUIN_SPOTS.map((m, idx) => {
        const sareeMat =
          idx === 0 ? mats.sareeMats[0] : idx === 1 ? mats.sareeMats[1] : mats.sareeMats[3];
        return (
          <group key={idx} position={[m.x, 0.39, m.z]} rotation={[0, m.rotY, 0]} name={`mannequin-${idx}`}>
            {/* Brass trim ring on pedestal */}
            <mesh position={[0, 0.01, 0]} scale={[0.88, 0.05, 0.88]} geometry={cylGeo} material={mats.brass} />
            {/* Stand pole */}
            <mesh position={[0, 0.35, 0]} scale={[0.07, 0.7, 0.07]} geometry={cylGeo} material={mats.brass} />
            {/* Draped saree skirt */}
            <mesh position={[0, 0.56, 0]} geometry={skirtGeo} material={sareeMat.body} />
            {/* Gold/contrast zari hem border */}
            <mesh position={[0, 0.21, 0]} scale={[0.7, 0.08, 0.7]} geometry={cylGeo} material={sareeMat.trim} />
            {/* Torso / blouse */}
            <mesh position={[0, 1.12, 0]} geometry={torsoGeo} material={sareeMat.body} />
            {/* Diagonal draped pallu sash across torso */}
            <mesh position={[0.02, 1.13, 0.14]} rotation={[0, 0, -0.52]} scale={[0.16, 0.58, 0.08]} geometry={boxGeo} material={sareeMat.trim} />
            {/* Neck & wooden dress-form finial */}
            <mesh position={[0, 1.4, 0]} scale={[0.09, 0.14, 0.09]} geometry={cylGeo} material={mats.mannequinForm} />
            <mesh position={[0, 1.54, 0]} scale={[0.2, 0.22, 0.2]} geometry={sphereGeo} material={mats.mannequinForm} />
          </group>
        );
      })}

      {/* ============ HANGING SAREES RACK (5 REAL SEEDED SAREES) ============ */}
      <group position={[-2.2, 0.16, 0.65]} rotation={[0, 0.42, 0]} name="saree-hanging-rack">
        {/* Uprights & brass crossbar */}
        <mesh position={[-0.98, 0.8, 0]} scale={[0.08, 1.6, 0.08]} geometry={cylGeo} material={mats.wood} />
        <mesh position={[0.98, 0.8, 0]} scale={[0.08, 1.6, 0.08]} geometry={cylGeo} material={mats.wood} />
        <mesh position={[-0.98, 0.04, 0]} scale={[0.28, 0.08, 0.5]} geometry={boxGeo} material={mats.wood} />
        <mesh position={[0.98, 0.04, 0]} scale={[0.28, 0.08, 0.5]} geometry={boxGeo} material={mats.wood} />
        <mesh position={[0, 1.55, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.06, 2.08, 0.06]} geometry={cylGeo} material={mats.brass} />

        {/* 5 swaying saree drapes */}
        {SEEDED_SAREES.map((_, i) => (
          <group
            key={i}
            ref={(el) => {
              drapeRefs.current[i] = el;
            }}
            position={[-0.76 + i * 0.38, 1.52, 0]}
          >
            <mesh geometry={drapeGeo} material={mats.sareeMats[i].body} />
            <mesh position={[0, -0.96, 0]} scale={[0.33, 0.12, 0.055]} geometry={boxGeo} material={mats.sareeMats[i].trim} />
          </group>
        ))}
      </group>

      {/* ============ VIRTUAL TRY-ON MIRROR & CAMERA POD ============ */}
      <group position={[2.22, 0.16, 0.72]} rotation={[0, -0.46, 0]} name="tryon-mirror-station">
        {/* Standing mirror frame */}
        <mesh position={[0, 0.06, 0]} scale={[1.1, 0.12, 0.42]} geometry={boxGeo} material={mats.wood} />
        <mesh position={[0, 1.08, -0.02]} scale={[1.04, 1.92, 0.1]} geometry={boxGeo} material={mats.brass} />
        <mesh position={[0, 1.08, 0.04]} scale={[0.86, 1.72, 0.02]} geometry={planeGeo} material={mats.mirrorGlass} />
        {/* Moving pose-scan line */}
        <mesh ref={scanLineRef} position={[0, 1.08, 0.055]} scale={[0.8, 0.05, 0.02]} geometry={planeGeo} material={mats.scanBar} />
        {/* Tiny webcam tripod stand facing the mannequins */}
        {!simplified && (
          <group position={[-0.1, 0, 0.62]}>
            <mesh position={[0, 0.48, 0]} scale={[0.05, 0.96, 0.05]} geometry={cylGeo} material={mats.cameraBody} />
            <mesh position={[0, 0.98, 0]} scale={[0.24, 0.14, 0.14]} geometry={boxGeo} material={mats.cameraBody} />
            <mesh position={[-0.08, 0.98, -0.08]} scale={[0.08, 0.08, 0.04]} geometry={sphereGeo} material={mats.cameraLens} />
          </group>
        )}
      </group>

      {/* ============ WARM BOUTIQUE LANTERNS & POTTED PLANTS ============ */}
      {[-3.25, 3.25].map((lx, i) => (
        <group key={i} position={[lx, 0.16, 1.55]}>
          <mesh position={[0, 0.72, 0]} scale={[0.07, 1.44, 0.07]} geometry={cylGeo} material={mats.wood} />
          <mesh position={[0, 1.5, 0]} scale={[0.26, 0.3, 0.26]} geometry={sphereGeo} material={mats.lanternCore} />
          {!simplified && (
            <mesh
              ref={(el) => {
                lanternGlowRefs.current[i] = el;
              }}
              position={[0, 1.5, 0]}
              scale={[1.05, 1.05, 1.05]}
              geometry={planeGeo}
              material={mats.glow}
            />
          )}
        </group>
      ))}

      {!simplified &&
        [-2.35, 2.35].map((px, i) => (
          <group key={i} position={[px, 0.16, 1.9]}>
            <mesh position={[0, 0.18, 0]} scale={[0.38, 0.36, 0.38]} geometry={cylGeo} material={mats.pot} />
            <mesh position={[0, 0.52, 0]} scale={[0.48, 0.42, 0.48]} geometry={sphereGeo} material={mats.plant} />
          </group>
        ))}
        </>
      )}
    </group>
  );
});
