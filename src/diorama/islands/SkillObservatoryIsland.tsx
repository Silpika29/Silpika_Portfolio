import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  PALETTE,
  buildRoundIslandGeometry,
  buildRoundedHillGeometry,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
  mulberry32,
} from '../dioramaArt';

interface SkillObservatoryIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  selectedSkills: string[];
  lastSelectedSkill: string | null;
  starLabelRefs?: React.MutableRefObject<Array<HTMLDivElement | null>>;
}

/**
 * Hilltop "Skill Observatory" miniature diorama (replaces Workshop):
 *   - Round layered rock island with rounded hilltop crest, small pine trees & boulders
 *   - Cylindrical plaster observatory tower with rotating teal dome & brass telescope
 *   - Small wooden viewing deck, warm railing lantern & avatar looking upward at the sky
 *   - Deep starry sky arc with all skill stars subtly twinkling
 *   - Selected stars flare bright gold and draw glowing constellation lines between them
 *   - Telescope smoothly turns & pitches to aim at the last tapped skill star
 */
export const SkillObservatoryIsland = memo(function SkillObservatoryIsland({
  position,
  isMobile,
  selectedSkills,
  lastSelectedSkill,
  starLabelRefs,
}: SkillObservatoryIslandProps) {
  const { camera, size } = useThree();
  const projTmp = useMemo(() => new THREE.Vector3(), []);
  const domeYawRef = useRef<THREE.Group>(null);
  const scopePitchRef = useRef<THREE.Group>(null);
  const avatarHeadRef = useRef<THREE.Mesh>(null);
  const skyStarsRef = useRef<THREE.InstancedMesh>(null);
  const treeTrunksRef = useRef<THREE.InstancedMesh>(null);
  const treeCanopiesRef = useRef<THREE.InstancedMesh>(null);
  const rockInstRef = useRef<THREE.InstancedMesh>(null);
  const postInstRef = useRef<THREE.InstancedMesh>(null);
  const starHaloRefs = useRef<Array<THREE.Mesh | null>>([]);
  const lineRef = useRef<THREE.Line>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(5.6, 2.0, 77.4, isMobile ? 24 : 36), [isMobile]);
  const hillGeo = useMemo(() => buildRoundedHillGeometry(3.8, 1.35, 21.8, 18), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 14), []);
  const domeGeo = useMemo(() => new THREE.SphereGeometry(1.38, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const starGeo = useMemo(() => new THREE.OctahedronGeometry(0.14, 0), []);
  const canopyGeo = useMemo(() => new THREE.DodecahedronGeometry(0.5, 0), []);
  const rockGeo = useMemo(() => new THREE.DodecahedronGeometry(0.32, 0), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const skyArcGeo = useMemo(() => new THREE.SphereGeometry(8.8, 28, 16, Math.PI * 0.14, Math.PI * 0.72, Math.PI * 0.16, Math.PI * 0.36), []);

  const lineGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    return g;
  }, []);

  const lineObj = useMemo(() => {
    const mat = new THREE.LineBasicMaterial({ color: '#F7C843', transparent: true, opacity: 0.95 });
    return new THREE.Line(lineGeo, mat);
  }, [lineGeo]);

  const mats = useMemo(() => ({
    islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#BFA78F', gradientMap: ramp }),
    islandTop: new THREE.MeshToonMaterial({ color: '#293935', gradientMap: ramp }),
    hill: new THREE.MeshToonMaterial({ color: '#314D44', gradientMap: ramp }),
    stone: new THREE.MeshToonMaterial({ color: '#6E665C', gradientMap: ramp }),
    plaster: new THREE.MeshToonMaterial({ map: plasterTex, color: '#EFE6D2', gradientMap: ramp }),
    dome: new THREE.MeshToonMaterial({ color: '#3E8C84', gradientMap: ramp }),
    brass: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
    darkMetal: new THREE.MeshToonMaterial({ color: '#20262A', gradientMap: ramp }),
    wood: new THREE.MeshToonMaterial({ color: '#6F4A2D', gradientMap: ramp }),
    trunk: new THREE.MeshToonMaterial({ color: '#5A3A24', gradientMap: ramp }),
    canopy: new THREE.MeshToonMaterial({ color: '#2D6B53', gradientMap: ramp }),
    rock: new THREE.MeshToonMaterial({ color: '#6D655E', gradientMap: ramp }),
    saffron: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    navy: new THREE.MeshToonMaterial({ color: '#1F3047', gradientMap: ramp }),
    doorGlow: new THREE.MeshBasicMaterial({ color: '#FFDF8C' }),
    lampBulb: new THREE.MeshBasicMaterial({ color: '#FFF4C2' }),
    skyBackdrop: new THREE.MeshBasicMaterial({
      color: '#0D1322',
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.88,
    }),
    dimStar: new THREE.MeshBasicMaterial({ color: '#EFE6D2', transparent: true, opacity: 0.62 }),
    litStar: new THREE.MeshBasicMaterial({ color: '#FFF5B8' }),
    starHalo: new THREE.MeshBasicMaterial({
      map: glowTex,
      color: '#F7C843',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  }), [glowTex, plasterTex, ramp, strataTex]);

  const bgStars = useMemo(() => {
    const rng = mulberry32(99123);
    const count = isMobile ? 16 : 28;
    const list: Array<{ pos: [number, number, number]; s: number }> = [];
    for (let i = 0; i < count; i++) {
      const a = Math.PI * 0.16 + rng() * Math.PI * 0.68;
      const y = 2.6 + rng() * 4.4;
      const r = 6.2 + rng() * 1.4;
      list.push({
        pos: [Math.cos(a) * r, y, -Math.sin(a) * r + 1.2],
        s: 0.35 + rng() * 0.65,
      });
    }
    return list;
  }, [isMobile]);

  const trees = useMemo(() => [
    { x: -3.9, z: -0.9, s: 0.88 },
    { x: -3.2, z: -2.2, s: 0.95 },
    { x: -2.1, z: -2.9, s: 0.82 },
    { x: 2.3, z: -2.7, s: 0.92 },
    { x: 3.4, z: -1.7, s: 0.84 },
    { x: 3.9, z: 0.4, s: 0.78 },
  ], []);

  const rocks = useMemo(() => [
    { x: -3.1, y: 0.2, z: 1.5, s: 1.0 },
    { x: 2.8, y: 0.2, z: 1.4, s: 1.15 },
    { x: 1.6, y: 0.85, z: -1.4, s: 0.8 },
    { x: -1.8, y: 0.72, z: -1.6, s: 0.9 },
  ], []);

  // Use balanced non-overlapping constellation coordinates across the dome sky

  // Update Three.js BufferGeometry when selected stars change (spread cleanly for zero label overlap!)
  const constellationCoords = useMemo(() => {
    const n = selectedSkills.length;
    if (n === 1) return [[0.0, 5.65, -0.65] as [number, number, number]];
    if (n === 2) return [[-2.35, 5.15, -0.55] as [number, number, number], [2.35, 5.15, -0.55] as [number, number, number]];
    if (n >= 3) {
      return [
        [-2.55, 5.05, -0.55] as [number, number, number],
        [0.0, 5.92, -0.75] as [number, number, number],
        [2.55, 5.05, -0.55] as [number, number, number],
      ];
    }
    return [] as Array<[number, number, number]>;
  }, [selectedSkills.length]);

  useEffect(() => {
    const posAttr = lineGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    if (constellationCoords.length >= 2) {
      for (let i = 0; i < 3; i++) {
        const p = constellationCoords[Math.min(i, constellationCoords.length - 1)];
        arr[i * 3] = p[0];
        arr[i * 3 + 1] = p[1];
        arr[i * 3 + 2] = p[2];
      }
      lineGeo.setDrawRange(0, constellationCoords.length);
      posAttr.needsUpdate = true;
    } else {
      lineGeo.setDrawRange(0, 0);
    }
  }, [constellationCoords, lineGeo]);

  // Populate instanced stars, trees, rocks & deck railing posts
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (skyStarsRef.current) {
      bgStars.forEach((st, i) => {
        dummy.position.set(st.pos[0], st.pos[1], st.pos[2]);
        dummy.scale.setScalar(st.s);
        dummy.rotation.set(i * 0.4, i * 0.7, 0);
        dummy.updateMatrix();
        skyStarsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      skyStarsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (treeTrunksRef.current && treeCanopiesRef.current) {
      trees.forEach((tr, i) => {
        dummy.position.set(tr.x, 0.36 * tr.s, tr.z);
        dummy.scale.set(0.14 * tr.s, 0.72 * tr.s, 0.14 * tr.s);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        treeTrunksRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tr.x, 0.94 * tr.s, tr.z);
        dummy.scale.set(0.88 * tr.s, 1.05 * tr.s, 0.88 * tr.s);
        dummy.rotation.set(i * 0.5, i * 0.9, 0);
        dummy.updateMatrix();
        treeCanopiesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      treeTrunksRef.current.instanceMatrix.needsUpdate = true;
      treeCanopiesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rockInstRef.current) {
      rocks.forEach((rk, i) => {
        dummy.position.set(rk.x, rk.y, rk.z);
        dummy.scale.setScalar(rk.s);
        dummy.rotation.set(i * 0.3, i * 1.1, 0);
        dummy.updateMatrix();
        rockInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rockInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (postInstRef.current) {
      [-2.35, -1.65, -0.95, 1.45, 2.15].forEach((px, i) => {
        dummy.position.set(px, 1.24, 1.52);
        dummy.scale.set(0.08, 0.62, 0.08);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        postInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      postInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [bgStars, rocks, trees]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      hillGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      domeGeo.dispose();
      sphereGeo.dispose();
      starGeo.dispose();
      canopyGeo.dispose();
      rockGeo.dispose();
      planeGeo.dispose();
      skyArcGeo.dispose();
      lineGeo.dispose();
      (lineObj.material as THREE.Material).dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boxEdges, boxGeo, canopyGeo, cylGeo, domeGeo, hillGeo, lineGeo, lineObj, mats, planeGeo, rockGeo, skyArcGeo, sphereGeo, starGeo]);

  // Smoothly turn the observatory dome & pitch the telescope toward the last tapped skill star
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    let targetYaw = -0.35 + Math.sin(t * 0.16) * 0.18;
    let targetPitch = 0.62;
    if (lastSelectedSkill && constellationCoords.length > 0) {
      const idx = Math.max(0, selectedSkills.indexOf(lastSelectedSkill));
      const sp = constellationCoords[idx] ?? constellationCoords[constellationCoords.length - 1];
      const dx = sp[0] - 0.15;
      const dy = sp[1] - 3.0;
      const dz = sp[2] - (-0.45);
      // Telescope tube points toward -Z; negate dx so right-handed +Y rotation aims toward the star
      targetYaw = Math.atan2(-dx, -dz);
      const horiz = Math.max(0.5, Math.hypot(dx, dz));
      targetPitch = Math.max(0.28, Math.min(1.08, Math.atan2(dy, horiz) + 0.35));
    }

    if (domeYawRef.current) {
      domeYawRef.current.rotation.y = THREE.MathUtils.damp(domeYawRef.current.rotation.y, targetYaw, 6.5, dt);
    }
    if (scopePitchRef.current) {
      scopePitchRef.current.rotation.x = THREE.MathUtils.damp(scopePitchRef.current.rotation.x, targetPitch, 6.5, dt);
    }
    if (avatarHeadRef.current) {
      avatarHeadRef.current.rotation.x = -0.45 + Math.sin(t * 0.9) * 0.06;
    }
    // Gentle shimmer on lit star halos + project real-HTML constellation skill labels above dome
    starHaloRefs.current.forEach((halo, i) => {
      if (!halo) return;
      const s = 0.9 + Math.sin(t * 3.1 + i * 1.4) * 0.16;
      halo.scale.set(s, s, 1);
    });
    if (starLabelRefs) {
      for (let i = 0; i < 3; i++) {
        const el = starLabelRefs.current[i];
        if (!el) continue;
        const sk = selectedSkills[i];
        const sp = constellationCoords[i];
        if (!sk || !sp) {
          el.style.opacity = '0';
          continue;
        }
        projTmp.set(position[0] + sp[0], position[1] + sp[1] + 0.34, position[2] + sp[2]);
        projTmp.project(camera);
        const onScreen = projTmp.z >= -1 && projTmp.z <= 1;
        if (onScreen) {
          const sx = (projTmp.x * 0.5 + 0.5) * size.width;
          const sy = (-projTmp.y * 0.5 + 0.5) * size.height;
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          el.style.opacity = '1';
        } else {
          el.style.opacity = '0';
        }
      }
    }
  });

  return (
    <group position={position} name="island-skill-observatory">
      {/* Ground contact shadow & rock-layered base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.1, 0]} scale={[13.8, 11.4, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.islandSide} />
      <mesh geometry={baseGeo.sideGeo} material={inkMat} scale={[1.012, 1.012, 1.012]} />
      <mesh geometry={baseGeo.topGeo} material={mats.islandTop} />

      {/* Deep starry sky dome arc behind the hilltop */}
      <mesh position={[0, 1.3, 1.3]} geometry={skyArcGeo} material={mats.skyBackdrop} />
      <instancedMesh ref={skyStarsRef} args={[starGeo, mats.dimStar, bgStars.length]} />

      {/* Interactive skill constellation star points (balanced wide arc above dome!) */}
      <group name="observatory-constellation-stars">
        {selectedSkills.map((sk, idx) => {
          const sp = constellationCoords[idx];
          if (!sp) return null;
          return (
            <group key={sk} position={sp}>
              <mesh geometry={starGeo} scale={1.9} material={mats.litStar} />
              <mesh
                ref={(el) => {
                  starHaloRefs.current[idx] = el;
                }}
                geometry={planeGeo}
                material={mats.starHalo}
              />
            </group>
          );
        })}
        {/* Glowing constellation lines connecting 2 or 3 selected stars */}
        <primitive ref={lineRef} object={lineObj} visible={selectedSkills.length >= 2} />
      </group>

      {/* Rounded hilltop crest, instanced pines & boulders */}
      <mesh position={[0, 0.08, -0.35]} scale={[1.05, 0.92, 0.92]} geometry={hillGeo} material={mats.hill} />
      <instancedMesh ref={treeTrunksRef} args={[cylGeo, mats.trunk, trees.length]} />
      <instancedMesh ref={treeCanopiesRef} args={[canopyGeo, mats.canopy, trees.length]} />
      <instancedMesh ref={rockInstRef} args={[rockGeo, mats.rock, rocks.length]} />

      {/* Small wooden viewing deck overlooking the starry ridge */}
      <group position={[0, 0.88, 0.95]} name="observatory-deck">
        <mesh position={[-0.1, 0, 0.1]} scale={[5.05, 0.14, 1.55]} geometry={boxGeo} material={mats.wood} />
        <lineSegments position={[-0.1, 0, 0.1]} scale={[5.05, 0.14, 1.55]} geometry={boxEdges} material={edgeMat} />
        {/* Top horizontal handrails */}
        <mesh position={[-1.65, 0.62, 0.58]} scale={[1.55, 0.06, 0.07]} geometry={boxGeo} material={mats.wood} />
        <mesh position={[1.8, 0.62, 0.58]} scale={[0.85, 0.06, 0.07]} geometry={boxGeo} material={mats.wood} />
        {/* Warm deck lantern */}
        <mesh position={[-2.35, 0.78, 0.58]} scale={[0.2, 0.2, 0.2]} geometry={sphereGeo} material={mats.lampBulb} />
      </group>
      <instancedMesh ref={postInstRef} args={[boxGeo, mats.wood, 5]} />

      {/* Avatar standing on the deck looking up at the starry sky */}
      <group position={[-1.45, 0.95, 1.15]} name="observatory-avatar">
        {/* Boots & legs */}
        <mesh position={[-0.08, 0.24, 0]} scale={[0.14, 0.48, 0.16]} geometry={boxGeo} material={mats.navy} />
        <mesh position={[0.08, 0.24, 0]} scale={[0.14, 0.48, 0.16]} geometry={boxGeo} material={mats.navy} />
        {/* Warm saffron jacket */}
        <mesh position={[0, 0.7, 0]} scale={[0.4, 0.52, 0.26]} geometry={boxGeo} material={mats.saffron} />
        <lineSegments position={[0, 0.7, 0]} scale={[0.4, 0.52, 0.26]} geometry={boxEdges} material={edgeMat} />
        {/* Head tilted upward gazing at the constellation */}
        <mesh ref={avatarHeadRef} position={[0, 1.14, 0]} scale={[0.36, 0.36, 0.36]} geometry={sphereGeo} material={mats.plaster} />
      </group>

      {/* Main Hilltop Observatory Tower + Rotating Dome + Brass Telescope */}
      <group position={[0.15, 1.0, -0.45]} name="observatory-tower">
        {/* Stone plinth */}
        <mesh position={[0, 0.22, 0]} scale={[3.05, 0.44, 3.05]} geometry={cylGeo} material={mats.stone} />
        {/* Plaster cylindrical tower */}
        <mesh position={[0, 1.12, 0]} scale={[2.62, 1.62, 2.62]} geometry={cylGeo} material={mats.plaster} />
        <mesh position={[0, 1.12, 0]} scale={[2.67, 1.65, 2.67]} geometry={cylGeo} material={inkMat} />
        {/* Warm brass collar band */}
        <mesh position={[0, 1.88, 0]} scale={[2.74, 0.14, 2.74]} geometry={cylGeo} material={mats.brass} />
        {/* Glowing arched doorway facing the deck */}
        <mesh position={[0, 0.78, 1.32]} scale={[0.56, 0.92, 0.08]} geometry={boxGeo} material={mats.doorGlow} />
        {/* Rotating domed roof + brass-and-cream telescope pointing at selected star */}
        <group ref={domeYawRef} position={[0, 1.94, 0]}>
          <mesh geometry={domeGeo} material={mats.dome} />
          <mesh geometry={domeGeo} material={inkMat} scale={[1.018, 1.018, 1.018]} />
          {/* Dark observing slit */}
          <mesh position={[0, 0.76, -0.58]} rotation={[0.55, 0, 0]} scale={[0.42, 0.85, 0.9]} geometry={boxGeo} material={mats.darkMetal} />
          {/* Pivoting telescope tube poking cleanly through slit */}
          <group ref={scopePitchRef} position={[0, 0.86, -0.1]}>
            <mesh position={[0, 0.55, -0.75]} rotation={[-Math.PI / 2 + 0.55, 0, 0]} scale={[0.26, 1.85, 0.26]} geometry={cylGeo} material={mats.brass} />
            <mesh position={[0, 0.98, -1.52]} rotation={[-Math.PI / 2 + 0.55, 0, 0]} scale={[0.34, 0.22, 0.34]} geometry={cylGeo} material={mats.darkMetal} />
          </group>
        </group>
      </group>
    </group>
  );
});
