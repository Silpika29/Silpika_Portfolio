import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  PALETTE,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedGroundTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
  mulberry32,
  sculptGeometry,
} from '../dioramaArt';
import { MineMindsIsland } from './MineMindsIsland';
import { NomadCareIsland } from './NomadCareIsland';
import { RythuVaniIsland } from './RythuVaniIsland';

export interface CityAreaPlacement {
  id: 'mine-minds' | 'rythuvani' | 'nomadcare' | 'education-support' | 'saree-try-on';
  name: string;
  localPos: [number, number, number];
  groundColor: string;
  accentColor: string;
  signOffset: [number, number, number];
  parkOffset: [number, number, number];
}

export const PROJECT_CITY_CENTER: [number, number, number] = [98, 1.6, -24];

export const PROJECT_CITY_AREAS: CityAreaPlacement[] = [
  {
    id: 'mine-minds',
    name: 'Mine Minds',
    localPos: [-12.5, 0.12, 5.2],
    groundColor: '#523C2F',
    accentColor: PALETTE.sun,
    signOffset: [-2.2, 0.05, 4.9],
    parkOffset: [3.6, 0.06, 5.1],
  },
  {
    id: 'rythuvani',
    name: 'RythuVani',
    localPos: [4.2, 0.12, 6.2],
    groundColor: '#3C6E4E',
    accentColor: PALETTE.teal,
    signOffset: [-2.4, 0.05, 4.9],
    parkOffset: [3.8, 0.06, 4.8],
  },
  {
    id: 'nomadcare',
    name: 'NomadCare',
    localPos: [14.6, 0.12, -3.6],
    groundColor: '#3E5B63',
    accentColor: PALETTE.red,
    signOffset: [-3.1, 0.05, 3.8],
    parkOffset: [3.4, 0.06, 4.0],
  },
  {
    id: 'education-support',
    name: 'Education Support',
    localPos: [1.0, 0.12, -8.2],
    groundColor: '#69533E',
    accentColor: PALETTE.saffron,
    signOffset: [0.0, 0.05, 4.2],
    parkOffset: [3.5, 0.06, 4.0],
  },
  {
    id: 'saree-try-on',
    name: 'Saree Try-On',
    localPos: [-13.6, 0.12, -6.2],
    groundColor: '#6E4752',
    accentColor: PALETTE.sun,
    signOffset: [0.2, 0.05, 3.8],
    parkOffset: [3.2, 0.06, 3.9],
  },
];

/** Builds a wide organic rounded-oval giant island (~4x area of a normal chapter island). */
function buildGiantCityBase(rx = 23.5, rz = 15.2, depth = 3.2): {
  sideGeo: THREE.BufferGeometry;
  topGeo: THREE.BufferGeometry;
} {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.55, -depth),
    new THREE.Vector2(0.76, -depth * 0.72),
    new THREE.Vector2(0.92, -depth * 0.42),
    new THREE.Vector2(1.0, -depth * 0.12),
    new THREE.Vector2(1.01, 0),
  ];
  const sideGeo = new THREE.LatheGeometry(pts, 48);
  sideGeo.scale(rx, 1, rz);
  sculptGeometry(sideGeo, 0.025, 0.15, 7.1);

  const topGeo = new THREE.CylinderGeometry(1, 1, 0.24, 48);
  topGeo.translate(0, -0.1, 0);
  topGeo.scale(rx * 0.99, 1, rz * 0.99);
  topGeo.computeVertexNormals();
  return { sideGeo, topGeo };
}

/** Procedural crisp painted signboard texture with auto-fit font so long names never clip. */
function makeSignTexture(text: string, accent: string, bg = '#1E1815'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
  ctx.fillStyle = '#EFE6D2';
  let fontSize = 54;
  ctx.font = `bold ${fontSize}px Georgia, serif`;
  const maxWidth = c.width - 56;
  while (fontSize > 28 && ctx.measureText(text).width > maxWidth) {
    fontSize -= 2;
    ctx.font = `bold ${fontSize}px Georgia, serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural painted parking apron texture ("P"). */
function makeParkingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2B2521';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#EFE6D2';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 108, 108);
  ctx.fillStyle = '#F7C843';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ProjectCityIslandProps {
  position: [number, number, number];
  activeSubId: string;
  isMobile: boolean;
}

export const ProjectCityIsland = memo(function ProjectCityIsland({
  position,
  activeSubId,
  isMobile,
}: ProjectCityIslandProps) {
  const treeTrunksRef = useRef<THREE.InstancedMesh>(null);
  const treeCanopiesRef = useRef<THREE.InstancedMesh>(null);
  const lampPolesRef = useRef<THREE.InstancedMesh>(null);
  const lampBulbsRef = useRef<THREE.InstancedMesh>(null);
  const padInstRef = useRef<THREE.InstancedMesh>(null);
  const signPostInstRef = useRef<THREE.InstancedMesh>(null);
  const signBoardInstRef = useRef<THREE.InstancedMesh>(null);
  const parkInstRef = useRef<THREE.InstancedMesh>(null);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const groundTex = useMemo(() => getPaintedGroundTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const cityGeo = useMemo(() => buildGiantCityBase(23.5, 15.2, 3.2), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const padGeo = useMemo(() => new THREE.CylinderGeometry(4.8, 5.1, 0.22, 24), []);
  const canopyGeo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.55, 1);
    return sculptGeometry(g, 0.2, 2.8, 4.4);
  }, []);

  const gateTex = useMemo(() => makeSignTexture('PROJECTS', PALETTE.sun, '#15110F'), []);
  const parkTex = useMemo(() => makeParkingTexture(), []);
  const areaSignTextures = useMemo(
    () => PROJECT_CITY_AREAS.map((a) => makeSignTexture(a.name, a.accentColor)),
    [],
  );

  // Decorative perimeter trees (instanced — only 2 draw calls!)
  const cityTrees = useMemo(() => {
    const rand = mulberry32(2026);
    const count = isMobile ? 24 : 52;
    const list: Array<{ x: number; z: number; s: number; col: string }> = [];
    const cols = ['#2E625C', '#3E8C84', '#4B8258', '#264E4A'];
    let tries = 0;
    while (list.length < count && tries < 900) {
      tries++;
      const a = rand() * Math.PI * 2;
      const rx = (0.72 + rand() * 0.22) * 22.0;
      const rz = (0.72 + rand() * 0.22) * 14.0;
      const x = Math.cos(a) * rx;
      const z = Math.sin(a) * rz;
      // Clear of gate entrance & all 5 areas
      if (Math.hypot(x + 21.5, z - 8.5) < 4.5) continue;
      if (PROJECT_CITY_AREAS.some((ar) => Math.hypot(x - ar.localPos[0], z - ar.localPos[2]) < 6.4)) continue;
      list.push({
        x,
        z,
        s: 0.72 + rand() * 0.55,
        col: cols[Math.floor(rand() * cols.length)],
      });
    }
    return list;
  }, [isMobile]);

  // Warm street lamps lining Project City perimeter plazas
  const lamps = useMemo<Array<[number, number]>>(() => {
    return [
      [-20.5, 6.2],
      [-17.8, 9.8],
      [-6.8, 8.8],
      [8.8, 9.4],
      [18.8, 1.5],
      [10.2, -9.8],
      [-6.5, -10.8],
      [-18.8, -1.8],
    ];
  }, []);

  const mats = useMemo(() => ({
    side: new THREE.MeshToonMaterial({ map: strataTex, color: '#CFC0AA', gradientMap: ramp }),
    top: new THREE.MeshToonMaterial({ map: groundTex, color: '#8A7662', gradientMap: ramp }),
    gatePost: new THREE.MeshToonMaterial({ color: '#6E4C34', gradientMap: ramp }),
    gateBeam: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    gateSign: new THREE.MeshBasicMaterial({ map: gateTex }),
    park: new THREE.MeshBasicMaterial({ map: parkTex }),
    trunk: new THREE.MeshToonMaterial({ color: '#4B3629', gradientMap: ramp }),
    canopy: new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: ramp }),
    lampPost: new THREE.MeshToonMaterial({ color: '#241F1C', gradientMap: ramp }),
    lampBulb: new THREE.MeshBasicMaterial({ color: '#FFE69A' }),
    glow: new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    dimBlock: new THREE.MeshToonMaterial({ color: '#3E352F', gradientMap: ramp }),
    activeBlock: new THREE.MeshToonMaterial({ color: '#7D6A5B', gradientMap: ramp }),
    accentBlock: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    dimAccent: new THREE.MeshToonMaterial({ color: '#6E4B28', gradientMap: ramp }),
    padBase: new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: ramp }),
  }), [gateTex, glowTex, groundTex, parkTex, ramp, strataTex]);

  // Show full detail only for the active area (overview uses crisp simplified silhouettes < 150 draw calls)
  const isOverview = activeSubId === 'projects-overview';

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    if (padInstRef.current && signPostInstRef.current && signBoardInstRef.current && parkInstRef.current) {
      PROJECT_CITY_AREAS.forEach((area, i) => {
        const isCurrent = isOverview || activeSubId === area.id;
        const padScaleXZ =
          area.id === 'mine-minds' || area.id === 'rythuvani'
            ? 1.22
            : area.id === 'nomadcare'
              ? 1.12
              : 1;
        const padScaleZ =
          area.id === 'mine-minds' || area.id === 'rythuvani'
            ? 1.15
            : area.id === 'nomadcare'
              ? 1.08
              : 1;
        dummy.position.set(area.localPos[0], area.localPos[1], area.localPos[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(padScaleXZ, 1, padScaleZ);
        dummy.updateMatrix();
        padInstRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(isCurrent ? area.groundColor : '#2C2520');
        padInstRef.current!.setColorAt(i, col);

        const sx = area.localPos[0] + area.signOffset[0];
        const sy = area.localPos[1] + area.signOffset[1];
        const sz = area.localPos[2] + area.signOffset[2];
        dummy.position.set(sx, sy + 0.72, sz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.09, 1.44, 0.09);
        dummy.updateMatrix();
        signPostInstRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(sx, sy + 1.42, sz);
        dummy.scale.set(2.35, 0.62, 0.08);
        dummy.updateMatrix();
        signBoardInstRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(
          area.localPos[0] + area.parkOffset[0],
          area.localPos[1] + area.parkOffset[1],
          area.localPos[2] + area.parkOffset[2],
        );
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1.15, 1.15, 1);
        dummy.updateMatrix();
        parkInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      padInstRef.current.instanceMatrix.needsUpdate = true;
      if (padInstRef.current.instanceColor) padInstRef.current.instanceColor.needsUpdate = true;
      signPostInstRef.current.instanceMatrix.needsUpdate = true;
      signBoardInstRef.current.instanceMatrix.needsUpdate = true;
      parkInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [activeSubId, isOverview]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    if (treeTrunksRef.current && treeCanopiesRef.current) {
      cityTrees.forEach((tr, i) => {
        dummy.position.set(tr.x, 0.42 * tr.s, tr.z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(0.22 * tr.s, 0.85 * tr.s, 0.22 * tr.s);
        dummy.updateMatrix();
        treeTrunksRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tr.x, 1.05 * tr.s, tr.z);
        dummy.scale.setScalar(tr.s);
        dummy.updateMatrix();
        treeCanopiesRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(tr.col);
        treeCanopiesRef.current!.setColorAt(i, col);
      });
      treeTrunksRef.current.instanceMatrix.needsUpdate = true;
      treeCanopiesRef.current.instanceMatrix.needsUpdate = true;
      if (treeCanopiesRef.current.instanceColor) treeCanopiesRef.current.instanceColor.needsUpdate = true;
    }

    if (lampPolesRef.current && lampBulbsRef.current) {
      lamps.forEach(([lx, lz], i) => {
        dummy.position.set(lx, 0.9, lz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.09, 1.8, 0.09);
        dummy.updateMatrix();
        lampPolesRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(lx, 1.85, lz);
        dummy.scale.setScalar(0.28);
        dummy.updateMatrix();
        lampBulbsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      lampPolesRef.current.instanceMatrix.needsUpdate = true;
      lampBulbsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [cityTrees, lamps]);

  useEffect(() => {
    return () => {
      cityGeo.sideGeo.dispose();
      cityGeo.topGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      padGeo.dispose();
      canopyGeo.dispose();
      gateTex.dispose();
      parkTex.dispose();
      areaSignTextures.forEach((t) => t.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [areaSignTextures, boxEdges, boxGeo, canopyGeo, cityGeo, cylGeo, gateTex, mats, padGeo, parkTex, planeGeo, sphereGeo]);

  return (
    <group position={position} name="project-city-island">
      {/* Fake painted contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.45, 0]} scale={[54, 38, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>

      {/* ============ GIANT 4× ROUNDED-OVAL ISLAND ============ */}
      <mesh geometry={cityGeo.sideGeo} material={mats.side} />
      <mesh geometry={cityGeo.sideGeo} material={inkMat} scale={[1.008, 1.008, 1.008]} />
      <mesh geometry={cityGeo.topGeo} material={mats.top} />

      {/* ============ WELCOME GATE SIGNED "PROJECTS" ============ */}
      <group position={[-26.2, 0.05, 11.4]} rotation={[0, -1.18, 0]} name="projects-welcome-gate">
        <mesh position={[-1.6, 1.75, 0]} scale={[0.32, 3.5, 0.32]} geometry={boxGeo} material={mats.gatePost} />
        <mesh position={[1.6, 1.75, 0]} scale={[0.32, 3.5, 0.32]} geometry={boxGeo} material={mats.gatePost} />
        <mesh position={[0, 3.65, 0]} scale={[4.1, 0.36, 0.42]} geometry={boxGeo} material={mats.gateBeam} />
        <lineSegments position={[0, 3.65, 0]} scale={[4.1, 0.36, 0.42]} geometry={boxEdges} material={edgeMat} />
        {/* Crisp "PROJECTS" signboard facing incoming bike */}
        <mesh position={[0, 3.0, 0.08]} scale={[3.0, 0.85, 0.14]} geometry={boxGeo} material={mats.gatePost} />
        <mesh position={[0, 3.0, 0.17]} scale={[2.86, 0.72, 1]} geometry={planeGeo} material={mats.gateSign} />
        <mesh position={[0, 3.0, -0.01]} rotation={[0, Math.PI, 0]} scale={[2.86, 0.72, 1]} geometry={planeGeo} material={mats.gateSign} />
        {/* Warm gate lanterns */}
        <mesh position={[-1.6, 3.2, 0.25]} scale={[0.26, 0.26, 0.26]} geometry={sphereGeo} material={mats.lampBulb} />
        <mesh position={[1.6, 3.2, 0.25]} scale={[0.26, 0.26, 0.26]} geometry={sphereGeo} material={mats.lampBulb} />
      </group>

      {/* ============ INSTANCED TREES & STREET LAMPS ============ */}
      <instancedMesh ref={treeTrunksRef} args={[cylGeo, mats.trunk, cityTrees.length]} />
      <instancedMesh ref={treeCanopiesRef} args={[canopyGeo, mats.canopy, cityTrees.length]} />
      <instancedMesh ref={lampPolesRef} args={[cylGeo, mats.lampPost, lamps.length]} />
      <instancedMesh ref={lampBulbsRef} args={[sphereGeo, mats.lampBulb, lamps.length]} />

      {/* ============ INSTANCED AREA PADS, SIGN POSTS, BOARDS & PARKING SPOTS ============ */}
      <instancedMesh ref={padInstRef} args={[padGeo, mats.padBase, PROJECT_CITY_AREAS.length]} />
      <instancedMesh ref={signPostInstRef} args={[cylGeo, mats.gatePost, PROJECT_CITY_AREAS.length]} />
      <instancedMesh ref={signBoardInstRef} args={[boxGeo, mats.gatePost, PROJECT_CITY_AREAS.length]} />
      <instancedMesh ref={parkInstRef} args={[planeGeo, mats.park, PROJECT_CITY_AREAS.length]} />

      {/* ============ 5 DISTINCT PROJECT AREAS ============ */}
      {PROJECT_CITY_AREAS.map((area, idx) => {
        const isCurrent = isOverview || activeSubId === area.id;
        const heroActive = activeSubId === area.id;
        const blockMat = isCurrent ? mats.activeBlock : mats.dimBlock;
        const accentMat = isCurrent ? mats.accentBlock : mats.dimAccent;
        return (
          <group key={area.id} position={area.localPos} name={`city-area-${area.id}`}>
            {/* Signboard label face with auto-fitted name */}
            <mesh
              position={[area.signOffset[0], area.signOffset[1] + 1.42, area.signOffset[2] + 0.048]}
              scale={[2.22, 0.52, 1]}
              geometry={planeGeo}
            >
              <meshBasicMaterial map={areaSignTextures[idx]} color={isCurrent ? '#FFFFFF' : '#8A8078'} />
            </mesh>

            {/* Existing finished areas (Step 1): Mine Minds & RythuVani */}
            {area.id === 'mine-minds' && (
              <group scale={0.78} position={[0, 0.14, -0.35]}>
                <MineMindsIsland
                  position={[0, 0, 0]}
                  isMobile={isMobile}
                  embedded
                  simplified={!heroActive}
                />
              </group>
            )}
            {area.id === 'rythuvani' && (
              <group scale={0.76} position={[0, 0.14, -0.2]}>
                <RythuVaniIsland
                  position={[0, 0, 0]}
                  isMobile={isMobile}
                  embedded
                  simplified={!heroActive}
                />
              </group>
            )}

            {/* NomadCare finished diorama (Step 2) */}
            {area.id === 'nomadcare' && (
              <group scale={0.8} position={[0, 0.14, -0.25]}>
                <NomadCareIsland
                  position={[0, 0, 0]}
                  isMobile={isMobile}
                  embedded
                  simplified={!heroActive}
                />
              </group>
            )}

            {/* Clean placeholder massings for Steps 3 & 4 */}
            {area.id === 'education-support' && (
              <group position={[0, 0.12, -0.2]}>
                <mesh position={[0, 0.85, -0.5]} scale={[3.4, 1.6, 1.8]} geometry={boxGeo} material={blockMat} />
                {isCurrent && <lineSegments position={[0, 0.85, -0.5]} scale={[3.4, 1.6, 1.8]} geometry={boxEdges} material={edgeMat} />}
                <mesh position={[-1.3, 0.65, 1.3]} scale={[0.55, 0.55, 0.55]} geometry={sphereGeo} material={accentMat} />
                <mesh position={[1.3, 0.65, 1.3]} scale={[0.55, 0.55, 0.55]} geometry={sphereGeo} material={accentMat} />
              </group>
            )}
            {area.id === 'saree-try-on' && (
              <group position={[0, 0.12, -0.3]}>
                <mesh position={[0, 1.0, -0.4]} scale={[3.2, 1.9, 2.2]} geometry={boxGeo} material={blockMat} />
                {isCurrent && <lineSegments position={[0, 1.0, -0.4]} scale={[3.2, 1.9, 2.2]} geometry={boxEdges} material={edgeMat} />}
                {[-0.8, 0, 0.8].map((sx, si) => (
                  <mesh key={si} position={[sx, 0.8, 1.25]} scale={[0.55, 1.35, 0.2]} geometry={boxGeo} material={accentMat} />
                ))}
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
});
