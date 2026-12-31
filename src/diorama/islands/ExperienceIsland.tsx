import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { buildGiantCityBase, makeParkingTexture, makeSignTexture } from '../cityShared';
import {
  PALETTE,
  buildRoundedHillGeometry,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedGroundTexture,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getToonRamp,
  mulberry32,
  sculptGeometry,
} from '../dioramaArt';

export interface ExperienceAreaPlacement {
  id: 'narl' | 'ba';
  name: string;
  localPos: [number, number, number];
  groundColor: string;
  accentColor: string;
  signOffset: [number, number, number];
  parkOffset: [number, number, number];
}

export const EXPERIENCE_CITY_CENTER: [number, number, number] = [44, 1.2, -12];

export const EXPERIENCE_CITY_AREAS: ExperienceAreaPlacement[] = [
  {
    id: 'narl',
    name: 'NARL, ISRO',
    localPos: [-7.6, 0.12, 1.6],
    groundColor: '#2F4744',
    accentColor: PALETTE.sun,
    signOffset: [-1.85, 0.05, 2.75],
    parkOffset: [2.85, 0.06, 2.15],
  },
  {
    id: 'ba',
    name: 'British Airways',
    localPos: [7.6, 0.12, -1.6],
    groundColor: '#3B4454',
    accentColor: PALETTE.teal,
    signOffset: [-1.55, 0.05, 3.05],
    parkOffset: [2.85, 0.06, 2.15],
  },
];

/** Painted runway asphalt texture with center dashes & threshold keys (zero logos). */
function makeRunwayTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2A2726';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#EFE6D2';
  ctx.fillRect(12, 10, c.width - 24, 4);
  ctx.fillRect(12, c.height - 14, c.width - 24, 4);
  for (let k = 0; k < 5; k++) {
    const y = 20 + k * 19;
    ctx.fillRect(18, y, 30, 10);
    ctx.fillRect(c.width - 48, y, 30, 10);
  }
  ctx.fillStyle = '#F7C843';
  for (let x = 76; x < c.width - 76; x += 48) {
    ctx.fillRect(x, c.height / 2 - 3, 28, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Live moving canvas telemetry screen for NARL's 3 control-room monitors. */
function makeMovingScreen(kind: 'wave' | 'bars' | 'line') {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 108;
  const ctx = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (phase: number) => {
    ctx.fillStyle = '#111A1C';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#3E8C84';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, c.width - 4, c.height - 4);

    if (kind === 'wave') {
      ctx.strokeStyle = '#F7C843';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 10; x <= 150; x += 8) {
        const y = 56 + Math.sin(x * 0.08 + phase * 3) * 20;
        if (x === 10) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#E0452F';
      ctx.beginPath();
      ctx.arc(82 + Math.sin(phase) * 14, 28, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'bars') {
      for (let i = 0; i < 6; i++) {
        const h = 24 + Math.abs(Math.sin(phase * 1.9 + i * 0.9)) * 58;
        ctx.fillStyle = i === 3 ? '#E0452F' : '#3E8C84';
        ctx.fillRect(16 + i * 22, 94 - h, 14, h);
      }
    } else {
      ctx.strokeStyle = '#6CE5D8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const x = 16 + i * 26;
        const y = 78 - i * 8 + Math.sin(phase * 2.2 + i) * 7;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    tex.needsUpdate = true;
  };
  draw(0);
  return { tex, draw };
}

/** Static crisp BA chart / table monitor texture. */
function makeBaScreen(mode: 'table' | 'chart'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 108;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#111A1C';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#3E8C84';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, c.width - 4, c.height - 4);
  if (mode === 'table') {
    for (let r = 0; r < 5; r++) {
      const bad = r === 1 || r === 3;
      ctx.fillStyle = bad ? 'rgba(224,69,47,0.35)' : 'rgba(239,230,210,0.12)';
      ctx.fillRect(12, 14 + r * 17, 136, 12);
      ctx.fillStyle = bad ? '#E0452F' : '#3E8C84';
      ctx.fillRect(16, 17 + r * 17, 22, 6);
    }
  } else {
    ctx.strokeStyle = '#6CE5D8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(16, 84);
    ctx.lineTo(54, 68);
    ctx.lineTo(94, 46);
    ctx.lineTo(142, 22);
    ctx.stroke();
    ctx.fillStyle = '#F7C843';
    [[16, 84], [54, 68], [94, 46], [142, 22]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ExperienceIslandProps {
  position: [number, number, number];
  isMobile: boolean;
}

/**
 * Experience Hub Island — built with the EXACT same shared system as ProjectCityIsland:
 *   - Oval rock-strata island, ground texture, instanced trees & street lamps,
 *     west welcome gate signed "EXPERIENCE", looping road through 2 distinct round pads
 *     with standardized low front-left signboards and front-right "P" bike spots.
 *   - Pad 1: NARL, ISRO (dish, blinking antennas, control room w/ 3 moving screens,
 *     seated figure, satellite + UPWARD signal rings, fence, rocks, small hills).
 *   - Pad 2: British Airways (Forage) (runway w/ lights, parked plane + circling plane,
 *     control tower w/ rotating radar, data desk w/ chart screens, moving windsock).
 */
export const ExperienceIsland = memo(function ExperienceIsland({
  position,
  isMobile,
}: ExperienceIslandProps) {
  const treeTrunksRef = useRef<THREE.InstancedMesh>(null);
  const treeCanopiesRef = useRef<THREE.InstancedMesh>(null);
  const lampPolesRef = useRef<THREE.InstancedMesh>(null);
  const lampBulbsRef = useRef<THREE.InstancedMesh>(null);
  const padInstRef = useRef<THREE.InstancedMesh>(null);
  const signPostInstRef = useRef<THREE.InstancedMesh>(null);
  const signBoardInstRef = useRef<THREE.InstancedMesh>(null);
  const parkInstRef = useRef<THREE.InstancedMesh>(null);
  const antPoleInstRef = useRef<THREE.InstancedMesh>(null);
  const antTipInstRef = useRef<THREE.InstancedMesh>(null);
  const fencePostRef = useRef<THREE.InstancedMesh>(null);
  const rockInstRef = useRef<THREE.InstancedMesh>(null);
  const beaconInstRef = useRef<THREE.InstancedMesh>(null);

  const dishYawRef = useRef<THREE.Group>(null);
  const satRef = useRef<THREE.Group>(null);
  const satBlinkMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);
  const radarBarRef = useRef<THREE.Group>(null);
  const towerBeaconRef = useRef<THREE.MeshBasicMaterial>(null);
  const sockRef = useRef<THREE.Group>(null);
  const circlingPlaneRef = useRef<THREE.Group>(null);
  const scrTimerRef = useRef(0);

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const groundTex = useMemo(() => getPaintedGroundTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const islandGeo = useMemo(() => buildGiantCityBase(18.8, 12.0, 2.8), []);
  const gateTex = useMemo(() => makeSignTexture('EXPERIENCE', PALETTE.sun, '#15110F'), []);
  const parkTex = useMemo(() => makeParkingTexture(), []);
  const areaSignTextures = useMemo(
    () => EXPERIENCE_CITY_AREAS.map((a) => makeSignTexture(a.name, a.accentColor)),
    [],
  );
  const runwayTex = useMemo(() => makeRunwayTexture(), []);
  const mWave = useMemo(() => makeMovingScreen('wave'), []);
  const mBars = useMemo(() => makeMovingScreen('bars'), []);
  const mLine = useMemo(() => makeMovingScreen('line'), []);
  const baTableTex = useMemo(() => makeBaScreen('table'), []);
  const baChartTex = useMemo(() => makeBaScreen('chart'), []);

  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const padGeo = useMemo(() => new THREE.CylinderGeometry(4.8, 5.1, 0.22, 24), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.52, 0.04, 6, 22), []);
  const smallHillGeo = useMemo(() => buildRoundedHillGeometry(1.35, 1.35, 11, 12), []);
  const canopyGeo = useMemo(() => sculptGeometry(new THREE.IcosahedronGeometry(0.55, 1), 0.2, 2.8, 4.4), []);
  const rockGeo = useMemo(() => sculptGeometry(new THREE.DodecahedronGeometry(0.32, 0), 0.2, 2.5, 8.2), []);
  const dishGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const r = (i / 10) * 1.15;
      pts.push(new THREE.Vector2(r, r * r * 0.42));
    }
    return new THREE.LatheGeometry(pts, 18);
  }, []);

  // Perimeter decorative trees matching ProjectCityIsland (clear of BOTH pads & straight-on sightlines)
  const trees = useMemo(() => {
    const rand = mulberry32(3105);
    const count = isMobile ? 16 : 30;
    const list: Array<{ x: number; z: number; s: number; col: string }> = [];
    const cols = ['#2E625C', '#3E8C84', '#4B8258', '#264E4A'];
    let tries = 0;
    while (list.length < count && tries < 600) {
      tries++;
      const a = rand() * Math.PI * 2;
      const x = Math.cos(a) * (0.76 + rand() * 0.16) * 17.6;
      const z = Math.sin(a) * (0.76 + rand() * 0.16) * 11.0;
      if (Math.hypot(x + 16.5, z - 6.8) < 4.2) continue;
      if (
        EXPERIENCE_CITY_AREAS.some(
          (ar) =>
            Math.hypot(x - ar.localPos[0], z - ar.localPos[2]) < 6.4 ||
            (Math.abs(x - ar.localPos[0]) < 5.6 && z > ar.localPos[2] - 1.5 && z < ar.localPos[2] + 9.5) ||
            (x > ar.localPos[0] - 8.5 && x < ar.localPos[0] - 1.2 && z > ar.localPos[2] - 1.0 && z < ar.localPos[2] + 5.0),
        )
      ) {
        continue;
      }
      list.push({ x, z, s: 0.72 + rand() * 0.45, col: cols[Math.floor(rand() * cols.length)] });
    }
    return list;
  }, [isMobile]);

  const lamps = useMemo<Array<[number, number]>>(
    () => [
      [-15.2, 5.4],
      [-1.5, 8.6],
      [13.4, 5.2],
      [14.2, -5.8],
      [-2.2, -9.2],
      [-15.2, -2.8],
    ],
    [],
  );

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
    padBase: new THREE.MeshToonMaterial({ color: '#FFFFFF', gradientMap: ramp }),
    cream: new THREE.MeshToonMaterial({ map: plasterTex, color: '#ECE0C9', gradientMap: ramp }),
    warmWall: new THREE.MeshToonMaterial({ map: plasterTex, color: '#CEB99D', gradientMap: ramp }),
    navy: new THREE.MeshToonMaterial({ color: '#22324A', gradientMap: ramp }),
    teal: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
    saffron: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
    red: new THREE.MeshToonMaterial({ color: PALETTE.red, gradientMap: ramp }),
    gold: new THREE.MeshToonMaterial({ color: PALETTE.sun, gradientMap: ramp }),
    wood: new THREE.MeshToonMaterial({ color: '#6D482A', gradientMap: ramp }),
    metal: new THREE.MeshToonMaterial({ color: '#8C918E', gradientMap: ramp }),
    darkMetal: new THREE.MeshToonMaterial({ color: '#2C2B29', gradientMap: ramp }),
    dish: new THREE.MeshToonMaterial({ color: '#EAE5D9', gradientMap: ramp, side: THREE.DoubleSide }),
    solar: new THREE.MeshToonMaterial({ color: '#2C5C78', gradientMap: ramp }),
    hill: new THREE.MeshToonMaterial({ color: '#3F6354', gradientMap: ramp }),
    rock: new THREE.MeshToonMaterial({ color: '#7D6E63', gradientMap: ramp }),
    glass: new THREE.MeshBasicMaterial({ color: '#FFE39D', transparent: true, opacity: 0.78 }),
    blinkRed: new THREE.MeshBasicMaterial({ color: '#E0452F' }),
    runway: new THREE.MeshToonMaterial({ map: runwayTex, gradientMap: ramp, color: '#FFFFFF' }),
    scrWave: new THREE.MeshBasicMaterial({ map: mWave.tex }),
    scrBars: new THREE.MeshBasicMaterial({ map: mBars.tex }),
    scrLine: new THREE.MeshBasicMaterial({ map: mLine.tex }),
    baTable: new THREE.MeshBasicMaterial({ map: baTableTex }),
    baChart: new THREE.MeshBasicMaterial({ map: baChartTex }),
  }), [baChartTex, baTableTex, gateTex, groundTex, mBars.tex, mLine.tex, mWave.tex, parkTex, plasterTex, ramp, runwayTex, strataTex]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    if (padInstRef.current && signPostInstRef.current && signBoardInstRef.current && parkInstRef.current) {
      EXPERIENCE_CITY_AREAS.forEach((area, i) => {
        dummy.position.set(area.localPos[0], area.localPos[1], area.localPos[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.18, 1, 1.08);
        dummy.updateMatrix();
        padInstRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(area.groundColor);
        padInstRef.current!.setColorAt(i, col);

        const sx = area.localPos[0] + area.signOffset[0];
        const sy = area.localPos[1] + area.signOffset[1];
        const sz = area.localPos[2] + area.signOffset[2];
        dummy.position.set(sx, sy + 0.24, sz);
        dummy.scale.set(0.11, 0.48, 0.11);
        dummy.updateMatrix();
        signPostInstRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(sx, sy + 0.36, sz);
        dummy.scale.set(2.43, 0.6, 0.1);
        dummy.updateMatrix();
        signBoardInstRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(area.localPos[0] + area.parkOffset[0], area.localPos[1] + area.parkOffset[1], area.localPos[2] + area.parkOffset[2]);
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

    if (treeTrunksRef.current && treeCanopiesRef.current) {
      trees.forEach((tr, i) => {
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

    // NARL antenna field (9 antennas) + fence posts + rocks
    if (antPoleInstRef.current && antTipInstRef.current) {
      let i = 0;
      for (let gx = -1; gx <= 1; gx++) {
        for (let gz = -1; gz <= 1; gz++) {
          const ax = -2.95 + gx * 0.65;
          const az = -1.25 + gz * 0.65;
          dummy.position.set(ax, 0.9, az);
          dummy.scale.set(0.05, 1.65, 0.05);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          antPoleInstRef.current.setMatrixAt(i, dummy.matrix);
          dummy.position.set(ax, 1.76, az);
          dummy.scale.setScalar(0.13);
          dummy.updateMatrix();
          antTipInstRef.current.setMatrixAt(i, dummy.matrix);
          i++;
        }
      }
      antPoleInstRef.current.instanceMatrix.needsUpdate = true;
      antTipInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (fencePostRef.current) {
      const fPts = [
        [-3.6, 1.4], [-2.5, 1.75], [-1.4, 1.9],
        [3.1, -0.5], [3.3, 0.6],
      ];
      fPts.forEach(([fx, fz], i) => {
        dummy.position.set(fx, 0.34, fz);
        dummy.scale.set(0.08, 0.56, 0.08);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        fencePostRef.current!.setMatrixAt(i, dummy.matrix);
      });
      fencePostRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rockInstRef.current) {
      const rPts: Array<[number, number, number]> = [
        [-3.5, -0.1, 0.95], [2.4, -2.1, 0.8], [1.9, 1.6, 0.65], [-1.2, -2.4, 0.9],
      ];
      rPts.forEach(([rx, rz, s], i) => {
        dummy.position.set(rx, 0.22 * s, rz);
        dummy.scale.set(s * 1.2, s * 0.72, s);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.updateMatrix();
        rockInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rockInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // BA runway beacons (10 bulbs)
    if (beaconInstRef.current) {
      let i = 0;
      for (let bx = 0; bx < 5; bx++) {
        const x = -2.85 + bx * 1.42;
        for (const z of [-1.72, -0.36]) {
          dummy.position.set(x, 0.16, z);
          dummy.scale.setScalar(0.11);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          beaconInstRef.current.setMatrixAt(i++, dummy.matrix);
        }
      }
      beaconInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [lamps, trees]);

  useEffect(() => {
    return () => {
      islandGeo.sideGeo.dispose();
      islandGeo.topGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      sphereGeo.dispose();
      planeGeo.dispose();
      padGeo.dispose();
      ringGeo.dispose();
      smallHillGeo.dispose();
      canopyGeo.dispose();
      rockGeo.dispose();
      dishGeo.dispose();
      gateTex.dispose();
      parkTex.dispose();
      areaSignTextures.forEach((t) => t.dispose());
      runwayTex.dispose();
      mWave.tex.dispose();
      mBars.tex.dispose();
      mLine.tex.dispose();
      baTableTex.dispose();
      baChartTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [areaSignTextures, baChartTex, baTableTex, boxEdges, boxGeo, canopyGeo, cylGeo, dishGeo, gateTex, islandGeo, mBars.tex, mLine.tex, mWave.tex, mats, padGeo, parkTex, planeGeo, ringGeo, rockGeo, runwayTex, smallHillGeo, sphereGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Redraw NARL's 3 telemetry screens lightly (~6 fps for ultra-low CPU cost)
    scrTimerRef.current += dt;
    if (scrTimerRef.current > 0.16) {
      scrTimerRef.current = 0;
      mWave.draw(t);
      mBars.draw(t);
      mLine.draw(t);
    }

    if (dishYawRef.current) dishYawRef.current.rotation.y = Math.sin(t * 0.35) * 0.42;
    const satX = -0.35 + Math.sin(t * 0.45) * 0.95;
    const satY = 4.55 + Math.cos(t * 0.85) * 0.14;
    if (satRef.current) {
      satRef.current.position.set(satX, satY, -0.5);
      satRef.current.rotation.set(0.16, t * 0.25, 0.08);
    }
    let blink = false;
    ringRefs.current.forEach((ring, i) => {
      if (!ring) return;
      const p = (t * 0.55 + i / 3) % 1;
      ring.position.set(THREE.MathUtils.lerp(-0.4, satX, p), THREE.MathUtils.lerp(2.3, satY - 0.18, p), -0.55);
      ring.scale.setScalar(0.5 + p * 1.45);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
      if (p > 0.88) blink = true;
    });
    if (satBlinkMatRef.current) satBlinkMatRef.current.color.set(blink ? '#FFF4B8' : '#E0452F');
    if (radarBarRef.current) radarBarRef.current.rotation.y = t * 1.15;
    if (towerBeaconRef.current) {
      const p = 0.5 + 0.5 * Math.sin(t * 4.2);
      towerBeaconRef.current.color.setRGB(0.88, 0.24 + p * 0.24, 0.14);
    }
    if (sockRef.current) sockRef.current.rotation.y = 0.22 + Math.sin(t * 1.4) * 0.22;
    // Second plane slowly circling overhead on BA pad
    if (circlingPlaneRef.current) {
      const ang = t * 0.52;
      circlingPlaneRef.current.position.set(Math.cos(ang) * 2.85, 3.1 + Math.sin(ang * 2) * 0.18, Math.sin(ang) * 1.9 - 0.4);
      circlingPlaneRef.current.rotation.y = -ang;
    }
  });

  return (
    <group position={position} name="experience-hub-island">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.05, 0]} scale={[43, 30, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>

      {/* Shared Project-City-style oval layered rock island */}
      <mesh geometry={islandGeo.sideGeo} material={mats.side} />
      <mesh geometry={islandGeo.sideGeo} material={inkMat} scale={[1.008, 1.008, 1.008]} />
      <mesh geometry={islandGeo.topGeo} material={mats.top} />

      {/* West welcome gate signed "EXPERIENCE" (identical style to "PROJECTS" gate) */}
      <group position={[-17.6, 0.05, 7.6]} rotation={[0, -1.08, 0]} name="experience-welcome-gate">
        <mesh position={[-1.6, 1.75, 0]} scale={[0.32, 3.5, 0.32]} geometry={boxGeo} material={mats.gatePost} />
        <mesh position={[1.6, 1.75, 0]} scale={[0.32, 3.5, 0.32]} geometry={boxGeo} material={mats.gatePost} />
        <mesh position={[0, 3.65, 0]} scale={[4.1, 0.36, 0.42]} geometry={boxGeo} material={mats.gateBeam} />
        <lineSegments position={[0, 3.65, 0]} scale={[4.1, 0.36, 0.42]} geometry={boxEdges} material={edgeMat} />
        <mesh position={[0, 3.0, 0.08]} scale={[3.0, 0.85, 0.14]} geometry={boxGeo} material={mats.gatePost} />
        <mesh position={[0, 3.0, 0.17]} scale={[2.86, 0.72, 1]} geometry={planeGeo} material={mats.gateSign} />
        <mesh position={[0, 3.0, -0.01]} rotation={[0, Math.PI, 0]} scale={[2.86, 0.72, 1]} geometry={planeGeo} material={mats.gateSign} />
        <mesh position={[-1.6, 3.2, 0.25]} scale={[0.26, 0.26, 0.26]} geometry={sphereGeo} material={mats.lampBulb} />
        <mesh position={[1.6, 3.2, 0.25]} scale={[0.26, 0.26, 0.26]} geometry={sphereGeo} material={mats.lampBulb} />
      </group>

      {/* Instanced trees, lamps, pads, signboards & parking spots (identical to Project City) */}
      <instancedMesh ref={treeTrunksRef} args={[cylGeo, mats.trunk, trees.length]} />
      <instancedMesh ref={treeCanopiesRef} args={[canopyGeo, mats.canopy, trees.length]} />
      <instancedMesh ref={lampPolesRef} args={[cylGeo, mats.lampPost, lamps.length]} />
      <instancedMesh ref={lampBulbsRef} args={[sphereGeo, mats.lampBulb, lamps.length]} />
      <instancedMesh ref={padInstRef} args={[padGeo, mats.padBase, EXPERIENCE_CITY_AREAS.length]} />
      <instancedMesh ref={signPostInstRef} args={[cylGeo, mats.gatePost, EXPERIENCE_CITY_AREAS.length]} />
      <instancedMesh ref={signBoardInstRef} args={[boxGeo, mats.gatePost, EXPERIENCE_CITY_AREAS.length]} />
      <instancedMesh ref={parkInstRef} args={[planeGeo, mats.park, EXPERIENCE_CITY_AREAS.length]} />

      {/* ================================================================ */}
      {/* PAD 1: NARL, ISRO                                                */}
      {/* ================================================================ */}
      <group position={EXPERIENCE_CITY_AREAS[0].localPos} name="exp-pad-narl">
        <mesh
          position={[EXPERIENCE_CITY_AREAS[0].signOffset[0], EXPERIENCE_CITY_AREAS[0].signOffset[1] + 0.36, EXPERIENCE_CITY_AREAS[0].signOffset[2] + 0.058]}
          scale={[2.28, 0.5, 1]}
          geometry={planeGeo}
        >
          <meshBasicMaterial map={areaSignTextures[0]} color="#FFFFFF" />
        </mesh>

        {/* Small hills & rocks */}
        <mesh position={[-3.3, 0.06, -1.9]} geometry={smallHillGeo} material={mats.hill} />
        <mesh position={[2.6, 0.06, -2.1]} scale={[0.85, 0.72, 0.85]} geometry={smallHillGeo} material={mats.hill} />
        <instancedMesh ref={rockInstRef} args={[rockGeo, mats.rock, 4]} />
        <instancedMesh ref={fencePostRef} args={[boxGeo, mats.wood, 5]} />

        {/* Blinking antenna field */}
        <instancedMesh ref={antPoleInstRef} args={[cylGeo, mats.metal, 9]} />
        <instancedMesh ref={antTipInstRef} args={[sphereGeo, mats.blinkRed, 9]} />

        {/* Rotating parabolic dish tilted skyward */}
        <group position={[-0.4, 0.12, -0.55]}>
          <mesh position={[0, 0.24, 0]} scale={[1.25, 0.48, 1.25]} geometry={cylGeo} material={mats.metal} />
          <mesh position={[0, 0.92, 0]} scale={[0.34, 1.12, 0.34]} geometry={cylGeo} material={mats.darkMetal} />
          <group ref={dishYawRef} position={[0, 1.54, 0]}>
            <group rotation={[0.16, 0, -0.18]}>
              <mesh geometry={dishGeo} material={mats.dish} />
              <mesh geometry={dishGeo} material={inkMat} scale={[1.03, 1.03, 1.03]} />
              <mesh position={[0, 0.62, 0]} scale={[0.07, 0.88, 0.07]} geometry={cylGeo} material={mats.gold} />
              <mesh position={[0, 1.06, 0]} scale={[0.16, 0.16, 0.16]} geometry={sphereGeo} material={mats.gold} />
            </group>
          </group>
        </group>

        {/* Control room with 3 moving telemetry screens & seated person */}
        <group position={[1.85, 0.12, -0.15]} scale={0.86}>
          <mesh position={[0, 0.07, 0]} scale={[2.9, 0.14, 2.15]} geometry={boxGeo} material={mats.warmWall} />
          <mesh position={[0, 1.05, -0.98]} scale={[2.9, 1.9, 0.16]} geometry={boxGeo} material={mats.cream} />
          <mesh position={[-1.36, 1.05, 0]} scale={[0.16, 1.9, 2.15]} geometry={boxGeo} material={mats.cream} />
          <mesh position={[1.36, 1.05, 0]} scale={[0.16, 1.9, 2.15]} geometry={boxGeo} material={mats.cream} />
          <mesh position={[0, 2.02, 0]} scale={[3.1, 0.18, 2.35]} geometry={boxGeo} material={mats.teal} />
          <lineSegments position={[0, 2.02, 0]} scale={[3.1, 0.18, 2.35]} geometry={boxEdges} material={edgeMat} />
          <mesh position={[-0.78, 1.24, -0.88]} scale={[0.7, 0.46, 1]} geometry={planeGeo} material={mats.scrWave} />
          <mesh position={[0, 1.24, -0.88]} scale={[0.7, 0.46, 1]} geometry={planeGeo} material={mats.scrBars} />
          <mesh position={[0.78, 1.24, -0.88]} scale={[0.7, 0.46, 1]} geometry={planeGeo} material={mats.scrLine} />
          <mesh position={[0, 0.62, -0.45]} scale={[2.2, 0.08, 0.65]} geometry={boxGeo} material={mats.wood} />
          <mesh position={[0, 0.4, 0.25]} scale={[0.44, 0.08, 0.44]} geometry={boxGeo} material={mats.navy} />
          <mesh position={[0, 0.72, 0.18]} scale={[0.42, 0.56, 0.28]} geometry={boxGeo} material={mats.saffron} />
          <mesh position={[0, 1.14, 0.18]} scale={[0.32, 0.32, 0.32]} geometry={sphereGeo} material={mats.cream} />
        </group>

        {/* Satellite & upward signal rings */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} ref={(el) => { ringRefs.current[i] = el; }} rotation={[Math.PI / 2, 0, 0]} geometry={ringGeo}>
            <meshBasicMaterial color={i % 2 === 0 ? '#F7C843' : '#6CE5D8'} transparent opacity={0.5} />
          </mesh>
        ))}
        <group ref={satRef} position={[-0.35, 4.55, -0.5]}>
          <mesh scale={[0.56, 0.44, 0.44]} geometry={boxGeo} material={mats.gold} />
          <mesh position={[-0.96, 0, 0]} scale={[1.22, 0.05, 0.58]} geometry={boxGeo} material={mats.solar} />
          <mesh position={[0.96, 0, 0]} scale={[1.22, 0.05, 0.58]} geometry={boxGeo} material={mats.solar} />
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshBasicMaterial ref={satBlinkMatRef} color="#E0452F" />
          </mesh>
        </group>
      </group>

      {/* ================================================================ */}
      {/* PAD 2: BRITISH AIRWAYS (FORAGE)                                  */}
      {/* ================================================================ */}
      <group position={EXPERIENCE_CITY_AREAS[1].localPos} name="exp-pad-ba">
        <mesh
          position={[EXPERIENCE_CITY_AREAS[1].signOffset[0], EXPERIENCE_CITY_AREAS[1].signOffset[1] + 0.36, EXPERIENCE_CITY_AREAS[1].signOffset[2] + 0.058]}
          scale={[2.28, 0.5, 1]}
          geometry={planeGeo}
        >
          <meshBasicMaterial map={areaSignTextures[1]} color="#FFFFFF" />
        </mesh>

        {/* Runway with glowing lights */}
        <mesh position={[0, 0.13, -1.04]} rotation={[-Math.PI / 2, 0, 0]} material={mats.runway}>
          <planeGeometry args={[6.9, 1.48]} />
        </mesh>
        <instancedMesh ref={beaconInstRef} args={[sphereGeo, mats.lampBulb, 10]} />

        {/* Parked plane (no logos) */}
        <group position={[0.15, 0.46, -1.05]} rotation={[0, 0.14, 0]} scale={0.9}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={mats.cream}><capsuleGeometry args={[0.24, 1.9, 6, 12]} /></mesh>
          <mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.navy}><cylinderGeometry args={[0.245, 0.245, 1.8, 12]} /></mesh>
          <mesh position={[0, 0.03, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.saffron}><cylinderGeometry args={[0.248, 0.248, 1.8, 12]} /></mesh>
          <mesh position={[0.04, -0.07, 0.8]} rotation={[0, -0.22, 0]} material={mats.cream}><boxGeometry args={[0.6, 0.06, 1.45]} /></mesh>
          <mesh position={[0.04, -0.07, -0.8]} rotation={[0, 0.22, 0]} material={mats.cream}><boxGeometry args={[0.6, 0.06, 1.45]} /></mesh>
          <mesh position={[-0.98, 0.38, 0]} rotation={[0, 0, 0.34]} material={mats.navy}><boxGeometry args={[0.48, 0.72, 0.08]} /></mesh>
        </group>

        {/* Second tiny plane slowly circling overhead (no logos) */}
        <group ref={circlingPlaneRef} position={[2.2, 3.1, -0.4]} scale={0.44} name="ba-circling-plane">
          <mesh rotation={[0, 0, Math.PI / 2]} material={mats.cream}><capsuleGeometry args={[0.22, 1.5, 5, 10]} /></mesh>
          <mesh position={[0, -0.05, 0]} material={mats.saffron}><boxGeometry args={[0.5, 0.06, 1.95]} /></mesh>
          <mesh position={[-0.75, 0.26, 0]} material={mats.navy}><boxGeometry args={[0.36, 0.52, 0.08]} /></mesh>
        </group>

        {/* Control tower with rotating radar */}
        <group position={[-2.55, 0.12, 0.35]}>
          <mesh position={[0, 0.14, 0]} scale={[1.4, 0.28, 1.4]} geometry={cylGeo} material={mats.warmWall} />
          <mesh position={[0, 1.0, 0]} scale={[0.9, 1.6, 0.9]} geometry={cylGeo} material={mats.cream} />
          <mesh position={[0, 1.52, 0]} scale={[0.94, 0.18, 0.94]} geometry={cylGeo} material={mats.navy} />
          <mesh position={[0, 1.96, 0]} scale={[1.34, 0.18, 1.34]} geometry={cylGeo} material={mats.darkMetal} />
          <mesh position={[0, 2.32, 0]} scale={[1.24, 0.54, 1.24]} geometry={cylGeo} material={mats.glass} />
          <mesh position={[0, 2.66, 0]} scale={[1.4, 0.16, 1.4]} geometry={cylGeo} material={mats.navy} />
          <group ref={radarBarRef} position={[0, 2.86, 0]}>
            <mesh scale={[0.9, 0.12, 0.16]} geometry={boxGeo} material={mats.saffron} />
          </group>
          <mesh position={[0.4, 3.04, -0.2]} scale={[0.04, 0.6, 0.04]} geometry={cylGeo} material={mats.metal} />
          <mesh position={[0.4, 3.36, -0.2]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshBasicMaterial ref={towerBeaconRef} color="#E0452F" />
          </mesh>
        </group>

        {/* Data desk with chart screens */}
        <group position={[1.45, 0.12, 1.3]} rotation={[0, -0.2, 0]} scale={0.86}>
          <mesh position={[0, 0.62, 0]} scale={[2.0, 0.1, 0.88]} geometry={boxGeo} material={mats.wood} />
          <lineSegments position={[0, 0.62, 0]} scale={[2.0, 0.1, 0.88]} geometry={boxEdges} material={edgeMat} />
          <mesh position={[0.64, 0.32, 0]} scale={[0.48, 0.58, 0.76]} geometry={boxGeo} material={mats.teal} />
          <mesh position={[-0.44, 1.02, -0.08]} scale={[0.82, 0.52, 0.06]} geometry={boxGeo} material={mats.darkMetal} />
          <mesh position={[-0.44, 1.02, -0.04]} scale={[0.74, 0.44, 1]} geometry={planeGeo} material={mats.baTable} />
          <mesh position={[0.44, 1.02, -0.08]} scale={[0.82, 0.52, 0.06]} geometry={boxGeo} material={mats.darkMetal} />
          <mesh position={[0.44, 1.02, -0.04]} scale={[0.74, 0.44, 1]} geometry={planeGeo} material={mats.baChart} />
        </group>

        {/* Waving striped windsock */}
        <group position={[3.15, 0.12, -0.45]}>
          <mesh position={[0, 1.15, 0]} scale={[0.08, 2.25, 0.08]} geometry={cylGeo} material={mats.metal} />
          <group ref={sockRef} position={[0, 2.18, 0]}>
            {[0, 1, 2, 3].map((idx) => (
              <mesh
                key={idx}
                position={[0.14 + idx * 0.2, -idx * 0.03, 0]}
                rotation={[0, 0, -Math.PI / 2 + 0.12]}
                material={idx % 2 === 0 ? mats.red : mats.cream}
              >
                <cylinderGeometry args={[0.14 - idx * 0.02, 0.16 - idx * 0.02, 0.2, 8, 1, true]} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
});
