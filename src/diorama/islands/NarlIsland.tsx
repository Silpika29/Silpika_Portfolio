import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  PALETTE,
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getInkEdgeMaterial,
  getInkOutlineMaterial,
  getPaintedGroundTexture,
  getPaintedPlasterTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
  sculptGeometry,
} from '../dioramaArt';

/** True parabolic dish profile built via LatheGeometry. */
function buildParabolicDishGeo(radius = 1.68, depth = 0.72): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = Math.max(0.03, t * radius);
    const y = t * t * depth;
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

/** Organic multi-lobe sculpted bush cluster (never plain spheres/cones). */
function buildBushGeo(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.32, 1);
  return sculptGeometry(geo, 0.24, 3.2, seed, -0.05);
}

/** Sculpted boulder geometry. */
function buildRockGeo(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.28, 1);
  geo.scale(1.25, 0.78, 1.0);
  return sculptGeometry(geo, 0.22, 2.8, seed, -0.06);
}

/** Creates an offscreen canvas + CanvasTexture for one live telemetry monitor. */
function createMonitorScreen(kind: 'line' | 'radar' | 'bars') {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;

  const draw = (time: number) => {
    ctx.fillStyle = '#0F1817';
    ctx.fillRect(0, 0, 192, 128);

    // Subtle grid
    ctx.strokeStyle = 'rgba(62, 140, 132, 0.22)';
    ctx.lineWidth = 1;
    for (let x = 16; x < 192; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    for (let y = 16; y < 128; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(192, y);
      ctx.stroke();
    }

    if (kind === 'line') {
      // Safe band
      ctx.fillStyle = 'rgba(62, 140, 132, 0.2)';
      ctx.fillRect(8, 52, 176, 40);
      // Scrolling atmospheric waveform with a rule-based spike
      ctx.strokeStyle = '#F7C843';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const px = 8 + (i / 32) * 176;
        const phase = time * 2.2 + i * 0.45;
        let py = 72 + Math.sin(phase) * 12 + Math.cos(phase * 0.7) * 5;
        const spikeSlot = (Math.floor(time * 0.9) * 3 + 12) % 28;
        if (Math.abs(i - spikeSlot) < 1.2) py = 24;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.fillStyle = '#E0452F';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('RULE FLAG', 10, 18);
    } else if (kind === 'radar') {
      const cx = 96;
      const cy = 66;
      ctx.strokeStyle = '#3E8C84';
      ctx.lineWidth = 1.6;
      [18, 34, 50].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      // Rotating sweep wedge
      const a = time * 1.45;
      ctx.fillStyle = 'rgba(247, 200, 67, 0.28)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 50, a - 0.55, a);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#F7C843';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 50, cy + Math.sin(a) * 50);
      ctx.stroke();
      // Echo blips
      ctx.fillStyle = '#E0452F';
      ctx.beginPath();
      ctx.arc(cx + 22, cy - 16, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EFE6D2';
      ctx.beginPath();
      ctx.arc(cx - 28, cy + 12, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bar chart + threshold line
      for (let i = 0; i < 8; i++) {
        const h = 24 + Math.abs(Math.sin(time * 1.8 + i * 0.9)) * 66;
        const bx = 16 + i * 21;
        ctx.fillStyle = h > 72 ? '#E0452F' : '#3E8C84';
        ctx.fillRect(bx, 114 - h, 14, h);
      }
      ctx.strokeStyle = '#F7C843';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10, 42);
      ctx.lineTo(182, 42);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Monitor border frame
    ctx.strokeStyle = '#3E8C84';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 189, 125);
    tex.needsUpdate = true;
  };

  draw(0);
  return { tex, draw };
}

interface NarlIslandProps {
  position: [number, number, number];
  isMobile: boolean;
}

export const NarlIsland = memo(function NarlIsland({ position, isMobile }: NarlIslandProps) {
  const dishYawRef = useRef<THREE.Group>(null);
  const ringsRef = useRef<THREE.Group>(null);
  const satelliteOrbitRef = useRef<THREE.Group>(null);
  const satBlinkRef = useRef<THREE.Mesh>(null);
  const tipInstRef = useRef<THREE.InstancedMesh>(null);
  const antPoleInstRef = useRef<THREE.InstancedMesh>(null);
  const antCrossInstRef = useRef<THREE.InstancedMesh>(null);
  const fencePostInstRef = useRef<THREE.InstancedMesh>(null);
  const fenceRailInstRef = useRef<THREE.InstancedMesh>(null);
  const screenTimerRef = useRef(0);

  const ramp = useMemo(() => getToonRamp(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const groundTex = useMemo(() => getPaintedGroundTexture(), []);
  const plasterTex = useMemo(() => getPaintedPlasterTexture(), []);
  const inkMat = useMemo(() => getInkOutlineMaterial(), []);
  const edgeMat = useMemo(() => getInkEdgeMaterial(), []);

  const islandGeo = useMemo(() => buildRoundIslandGeometry(6.05, 2.0, 5.2, isMobile ? 28 : 38), [isMobile]);
  const dishGeo = useMemo(() => buildParabolicDishGeo(1.58, 0.68), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const boxEdges = useMemo(() => new THREE.EdgesGeometry(boxGeo), [boxGeo]);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 10), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.95, 0.045, 6, 28), []);
  const bushGeoA = useMemo(() => buildBushGeo(2.2), []);
  const bushGeoB = useMemo(() => buildBushGeo(7.7), []);
  const rockGeo = useMemo(() => buildRockGeo(4.1), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 1), []);

  // Curved path from front gate to control room & dish
  const pathGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, 0.07, 4.85),
      new THREE.Vector3(-0.45, 0.07, 2.75),
      new THREE.Vector3(-0.9, 0.07, 1.3),
      new THREE.Vector3(1.15, 0.07, 0.9),
      new THREE.Vector3(2.3, 0.07, -0.1),
    ]);
    const pts: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    const segs = 28;
    const width = 0.78;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();
      const l = p.clone().addScaledVector(right, -width * 0.5);
      const r = p.clone().addScaledVector(right, width * 0.5);
      pts.push(l.x, l.y, l.z, r.x, r.y, r.z);
      uvs.push(0, t * 4, 1, t * 4);
      if (i < segs) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);

  // 3 live animated monitor screens
  const screens = useMemo(
    () => [
      createMonitorScreen('line'),
      createMonitorScreen('radar'),
      createMonitorScreen('bars'),
    ],
    [],
  );

  // Antenna grid positions shifted cleanly left so control room cutaway stays unobstructed!
  const antennas = useMemo(() => {
    const cols = isMobile ? 3 : 4;
    const rows = isMobile ? 2 : 3;
    const list: Array<{ x: number; z: number; h: number; phase: number }> = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        list.push({
          x: -4.75 + c * (isMobile ? 0.65 : 0.56),
          z: 0.95 + r * (isMobile ? 0.85 : 0.72),
          h: 1.28 + ((r + c) % 2) * 0.22,
          phase: r * 1.3 + c * 0.85,
        });
      }
    }
    return list;
  }, [isMobile]);

  // Fence posts arcing along rear & side perimeter
  const fencePosts = useMemo(() => {
    const list: Array<{ x: number; z: number; rotY: number }> = [];
    const total = isMobile ? 12 : 18;
    for (let i = 0; i < total; i++) {
      const a = Math.PI * 0.14 + (i / (total - 1)) * Math.PI * 1.72;
      const r = 5.45;
      list.push({ x: Math.cos(a) * r, z: -Math.sin(a) * r, rotY: -a });
    }
    return list;
  }, [isMobile]);

  const mats = useMemo(() => {
    return {
      islandSide: new THREE.MeshToonMaterial({ map: strataTex, color: '#D3C3AF', gradientMap: ramp }),
      islandTop: new THREE.MeshToonMaterial({ map: groundTex, color: '#B49F89', gradientMap: ramp }),
      path: new THREE.MeshToonMaterial({ color: '#7D6F61', gradientMap: ramp }),
      wall: new THREE.MeshToonMaterial({ map: plasterTex, color: PALETTE.plasterCream, gradientMap: ramp }),
      wallTrim: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
      roof: new THREE.MeshToonMaterial({ color: '#4A433C', gradientMap: ramp }),
      floor: new THREE.MeshToonMaterial({ color: '#39322C', gradientMap: ramp }),
      desk: new THREE.MeshToonMaterial({ color: '#8A5C38', gradientMap: ramp }),
      chair: new THREE.MeshToonMaterial({ color: PALETTE.terracotta, gradientMap: ramp }),
      figureShirt: new THREE.MeshToonMaterial({ color: PALETTE.saffron, gradientMap: ramp }),
      figureDark: new THREE.MeshToonMaterial({ color: '#2F2521', gradientMap: ramp }),
      metal: new THREE.MeshToonMaterial({ color: PALETTE.metalLight, gradientMap: ramp }),
      metalDark: new THREE.MeshToonMaterial({ color: PALETTE.metalDark, gradientMap: ramp }),
      dishInner: new THREE.MeshToonMaterial({ color: PALETTE.cream, gradientMap: ramp, side: THREE.FrontSide }),
      dishOuter: new THREE.MeshToonMaterial({ color: '#6E746F', gradientMap: ramp, side: THREE.BackSide }),
      satBody: new THREE.MeshToonMaterial({ color: PALETTE.gold, gradientMap: ramp }),
      satPanel: new THREE.MeshToonMaterial({ color: PALETTE.teal, gradientMap: ramp }),
      satBlink: new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
      beaconOn: new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
      ring: new THREE.MeshBasicMaterial({ color: PALETTE.teal, transparent: true, opacity: 0.55 }),
      bush: new THREE.MeshToonMaterial({ color: PALETTE.foliageMid, gradientMap: ramp }),
      bushDark: new THREE.MeshToonMaterial({ color: PALETTE.foliageDark, gradientMap: ramp }),
      rock: new THREE.MeshToonMaterial({ color: '#7E7266', gradientMap: ramp }),
      screenFrame: new THREE.MeshToonMaterial({ color: '#1F1B18', gradientMap: ramp }),
      screen0: new THREE.MeshBasicMaterial({ map: screens[0].tex }),
      screen1: new THREE.MeshBasicMaterial({ map: screens[1].tex }),
      screen2: new THREE.MeshBasicMaterial({ map: screens[2].tex }),
    };
  }, [groundTex, plasterTex, ramp, screens, strataTex]);

  useEffect(() => {
    return () => {
      islandGeo.sideGeo.dispose();
      islandGeo.topGeo.dispose();
      dishGeo.dispose();
      boxGeo.dispose();
      boxEdges.dispose();
      cylGeo.dispose();
      ringGeo.dispose();
      bushGeoA.dispose();
      bushGeoB.dispose();
      rockGeo.dispose();
      sphereGeo.dispose();
      pathGeo.dispose();
      screens.forEach((s) => s.tex.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [boxEdges, boxGeo, bushGeoA, bushGeoB, cylGeo, dishGeo, islandGeo, mats, pathGeo, ringGeo, rockGeo, screens, sphereGeo]);

  // Seed instanced antennas, tips & fence once (saves ~70 draw calls!)
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (tipInstRef.current) {
      antennas.forEach((a, i) => {
        dummy.position.set(a.x, a.h + 0.08, a.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.11);
        dummy.updateMatrix();
        tipInstRef.current!.setMatrixAt(i, dummy.matrix);
        tipInstRef.current!.setColorAt(i, new THREE.Color(PALETTE.red));
      });
      tipInstRef.current.instanceMatrix.needsUpdate = true;
      if (tipInstRef.current.instanceColor) tipInstRef.current.instanceColor.needsUpdate = true;
    }

    if (antPoleInstRef.current) {
      antennas.forEach((a, i) => {
        dummy.position.set(a.x, a.h * 0.5 + 0.04, a.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.045, a.h, 0.045);
        dummy.updateMatrix();
        antPoleInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      antPoleInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (antCrossInstRef.current) {
      let ci = 0;
      antennas.forEach((a) => {
        dummy.position.set(a.x, a.h * 0.8 + 0.04, a.z);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(0.025, 0.42, 0.025);
        dummy.updateMatrix();
        antCrossInstRef.current!.setMatrixAt(ci++, dummy.matrix);

        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        antCrossInstRef.current!.setMatrixAt(ci++, dummy.matrix);
      });
      antCrossInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (fencePostInstRef.current) {
      fencePosts.forEach((fp, i) => {
        dummy.position.set(fp.x, 0.46, fp.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.07, 0.84, 0.07);
        dummy.updateMatrix();
        fencePostInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      fencePostInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (fenceRailInstRef.current) {
      let ri = 0;
      for (let i = 0; i < fencePosts.length - 1; i++) {
        const fp = fencePosts[i];
        const next = fencePosts[i + 1];
        const dx = next.x - fp.x;
        const dz = next.z - fp.z;
        const len = Math.hypot(dx, dz);
        const ang = Math.atan2(dx, dz);

        dummy.position.set(fp.x + dx * 0.5, 0.66, fp.z + dz * 0.5);
        dummy.rotation.set(0, ang, 0);
        dummy.scale.set(0.03, 0.04, len);
        dummy.updateMatrix();
        fenceRailInstRef.current!.setMatrixAt(ri++, dummy.matrix);

        dummy.position.set(fp.x + dx * 0.5, 0.38, fp.z + dz * 0.5);
        dummy.updateMatrix();
        fenceRailInstRef.current!.setMatrixAt(ri++, dummy.matrix);
      }
      fenceRailInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [antennas, fencePosts]);

  const tempCol = useMemo(() => new THREE.Color(), []);
  const tipOff = useMemo(() => new THREE.Color('#3B1D1A'), []);
  const tipRed = useMemo(() => new THREE.Color('#FF5A3D'), []);
  const tipSun = useMemo(() => new THREE.Color('#FFD970'), []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Slow rotating parabolic dish tilted toward sky
    if (dishYawRef.current) {
      dishYawRef.current.rotation.y = Math.sin(t * 0.25) * 0.45;
    }

    // 2. Orbiting satellite directly above the radar station
    const satX = Math.cos(t * 0.45) * 1.45;
    const satZ = Math.sin(t * 0.45) * 0.9;
    const satY = 6.95 + Math.sin(t * 0.9) * 0.14;
    if (satelliteOrbitRef.current) {
      satelliteOrbitRef.current.position.set(2.35 + satX, satY, -0.35 + satZ);
      satelliteOrbitRef.current.rotation.y = -t * 0.45;
    }

    // 3. Signal rings start at dish feed tip (y ≈ 3.7) and travel STRICTLY UPWARD to the satellite!
    // Growing and fading; triggers a small blink on the satellite when each arrives!
    let arrivalPulse = 0;
    if (ringsRef.current) {
      ringsRef.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh;
        const cycle = (t * 0.48 + i / 3) % 1;
        const rx = THREE.MathUtils.lerp(2.35, 2.35 + satX, cycle);
        const ry = THREE.MathUtils.lerp(3.85, satY - 0.18, cycle);
        const rz = THREE.MathUtils.lerp(-0.35, -0.35 + satZ, cycle);
        mesh.position.set(rx, ry, rz);
        const sc = 0.28 + cycle * 1.05;
        mesh.scale.set(sc, sc, sc);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(cycle * Math.PI) * 0.78;
        if (cycle > 0.88) {
          arrivalPulse = Math.max(arrivalPulse, (cycle - 0.88) / 0.12);
        }
      });
    }
    if (satBlinkRef.current) {
      const bm = satBlinkRef.current.material as THREE.MeshBasicMaterial;
      bm.color.set(arrivalPulse > 0.18 ? '#FFF4B8' : '#3E8C84');
      satBlinkRef.current.scale.setScalar(0.14 + arrivalPulse * 0.12);
    }

    // 3. Asynchronous blinking antenna beacon tips
    if (tipInstRef.current) {
      antennas.forEach((a, i) => {
        const blink = Math.pow(0.5 + 0.5 * Math.sin(t * 3.2 + a.phase), 2.6);
        tempCol.lerpColors(tipOff, i % 3 === 0 ? tipSun : tipRed, blink);
        tipInstRef.current!.setColorAt(i, tempCol);
      });
      if (tipInstRef.current.instanceColor) tipInstRef.current.instanceColor.needsUpdate = true;
    }

    // 4. Update the 3 control-room chart screens smoothly at ~8 Hz
    screenTimerRef.current += dt;
    if (screenTimerRef.current >= 0.12) {
      screenTimerRef.current = 0;
      screens[0].draw(t);
      screens[1].draw(t);
      screens[2].draw(t);
    }
  });

  return (
    <group position={position} name="island-narl-finished">
      {/* Fake soft contact shadow beneath floating island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.25, 0]} scale={[13.6, 13.6, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
      </mesh>

      {/* ============ ROUND LAYERED MINIATURE ISLAND ============ */}
      <mesh geometry={islandGeo.sideGeo} material={mats.islandSide} />
      <mesh geometry={islandGeo.sideGeo} material={inkMat} scale={[1.018, 1.018, 1.018]} />
      <mesh geometry={islandGeo.topGeo} material={mats.islandTop} />

      {/* Curved gravel path */}
      <mesh geometry={pathGeo} material={mats.path} />

      {/* ============ LARGE PARABOLIC DISH ON METAL TRUSS FRAME ============ */}
      <group position={[2.35, 0.05, -0.35]} name="narl-radar-dish">
        {/* Octagonal concrete pad */}
        <mesh position={[0, 0.12, 0]} scale={[2.6, 0.24, 2.6]} geometry={cylGeo} material={mats.rock} />
        {/* 4 angled steel pedestal legs + cross-braces */}
        {[
          [-0.65, -0.65],
          [0.65, -0.65],
          [-0.65, 0.65],
          [0.65, 0.65],
        ].map(([lx, lz], i) => (
          <mesh
            key={i}
            position={[lx * 0.68, 1.02, lz * 0.68]}
            rotation={[lz * 0.24, 0, -lx * 0.24]}
            scale={[0.13, 1.9, 0.13]}
            geometry={boxGeo}
            material={mats.metalDark}
          />
        ))}
        {/* Horizontal brace collar */}
        <mesh position={[0, 1.05, 0]} scale={[1.18, 0.1, 1.18]} geometry={boxGeo} material={mats.metalDark} />
        <mesh position={[0, 1.88, 0]} scale={[0.92, 0.22, 0.92]} geometry={cylGeo} material={mats.metal} />

        {/* Rotating dish gimbal assembly — tilted UPWARD to face the sky! */}
        <group ref={dishYawRef} position={[0, 2.02, 0]}>
          <group rotation={[0.14, 0, -0.05]}>
            <mesh geometry={dishGeo} material={mats.dishInner} />
            <mesh geometry={dishGeo} material={mats.dishOuter} />
            <mesh geometry={dishGeo} material={inkMat} scale={[1.025, 1.025, 1.025]} />
            {/* Receiver rim & tripod feed horn struts */}
            {[0, 1, 2].map((k) => {
              const a = (k / 3) * Math.PI * 2;
              return (
                <mesh
                  key={k}
                  position={[Math.cos(a) * 0.58, 1.12, Math.sin(a) * 0.58]}
                  rotation={[Math.sin(a) * 0.52, 0, -Math.cos(a) * 0.52]}
                  scale={[0.045, 1.48, 0.045]}
                  geometry={cylGeo}
                  material={mats.metalDark}
                />
              );
            })}
            <mesh position={[0, 1.72, 0]} scale={[0.26, 0.26, 0.26]} geometry={sphereGeo} material={mats.wallTrim} />
            <mesh position={[0, 1.86, 0]} scale={[0.16, 0.16, 0.16]} geometry={sphereGeo} material={mats.beaconOn} />
          </group>
        </group>
      </group>

      {/* ============ UPWARD SIGNAL RINGS (DISH FEED -> ORBITING SATELLITE ONLY) ============ */}
      <group ref={ringsRef} name="narl-upward-signals">
        {[0, 1, 2].map((rIdx) => (
          <mesh key={rIdx} geometry={ringGeo} rotation={[Math.PI / 2, 0, 0]}>
            <meshBasicMaterial color={rIdx === 1 ? PALETTE.sun : PALETTE.teal} transparent opacity={0.62} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* ============ SATELLITE WITH SOLAR PANELS ORBITING ABOVE STATION ============ */}
      <group ref={satelliteOrbitRef} position={[2.35, 6.95, -0.35]} name="narl-satellite">
        {/* Main octagonal gold bus */}
        <mesh scale={[0.56, 0.42, 0.52]} geometry={boxGeo} material={mats.satBody} />
        <lineSegments scale={[0.56, 0.42, 0.52]} geometry={boxEdges} material={edgeMat} />
        {/* Left & Right solar panel wings */}
        <mesh position={[-0.95, 0, 0]} scale={[1.18, 0.04, 0.44]} geometry={boxGeo} material={mats.satPanel} />
        <lineSegments position={[-0.95, 0, 0]} scale={[1.18, 0.04, 0.44]} geometry={boxEdges} material={edgeMat} />
        <mesh position={[0.95, 0, 0]} scale={[1.18, 0.04, 0.44]} geometry={boxGeo} material={mats.satPanel} />
        <lineSegments position={[0.95, 0, 0]} scale={[1.18, 0.04, 0.44]} geometry={boxEdges} material={edgeMat} />
        {/* Downward antenna & arrival blink beacon */}
        <mesh position={[0, -0.3, 0]} scale={[0.05, 0.28, 0.05]} geometry={cylGeo} material={mats.metal} />
        <mesh ref={satBlinkRef} position={[0, -0.46, 0]} scale={[0.16, 0.16, 0.16]} geometry={sphereGeo} material={mats.satBlink} />
      </group>

      {/* ============ CONTROL ROOM (OPEN FRONT CUTAWAY) ============ */}
      <group position={[-1.45, 0.06, -1.15]} name="narl-control-room">
        {/* Floor slab */}
        <mesh position={[0, 0.08, 0]} scale={[4.4, 0.16, 3.3]} geometry={boxGeo} material={mats.floor} />
        {/* Warm interior light spill */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.17, 0.4]} scale={[3.8, 2.8, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={glowTex} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>

        {/* Back wall + teal wainscot stripe */}
        <mesh position={[0, 1.26, -1.52]} scale={[4.4, 2.38, 0.26]} geometry={boxGeo} material={mats.wall} />
        <lineSegments position={[0, 1.26, -1.52]} scale={[4.4, 2.38, 0.26]} geometry={boxEdges} material={edgeMat} />
        <mesh position={[0, 0.48, -1.37]} scale={[4.15, 0.65, 0.04]} geometry={boxGeo} material={mats.wallTrim} />

        {/* Left & Right side walls (front wall intentionally open for cutaway!) */}
        <mesh position={[-2.07, 1.26, 0]} scale={[0.26, 2.38, 3.3]} geometry={boxGeo} material={mats.wall} />
        <lineSegments position={[-2.07, 1.26, 0]} scale={[0.26, 2.38, 3.3]} geometry={boxEdges} material={edgeMat} />
        <mesh position={[2.07, 1.26, 0]} scale={[0.26, 2.38, 3.3]} geometry={boxGeo} material={mats.wall} />
        <lineSegments position={[2.07, 1.26, 0]} scale={[0.26, 2.38, 3.3]} geometry={boxEdges} material={edgeMat} />

        {/* Overhang roof slab + rooftop AC/vent box */}
        <mesh position={[0, 2.52, 0.06]} scale={[4.75, 0.24, 3.65]} geometry={boxGeo} material={mats.roof} />
        <lineSegments position={[0, 2.52, 0.06]} scale={[4.75, 0.24, 3.65]} geometry={boxEdges} material={edgeMat} />
        <mesh position={[-1.15, 2.82, -0.55]} scale={[0.92, 0.38, 0.72]} geometry={boxGeo} material={mats.metal} />
        <lineSegments position={[-1.15, 2.82, -0.55]} scale={[0.92, 0.38, 0.72]} geometry={boxEdges} material={edgeMat} />

        {/* Desk with drawer pedestal */}
        <mesh position={[0, 0.82, -0.78]} scale={[3.45, 0.1, 0.96]} geometry={boxGeo} material={mats.desk} />
        <mesh position={[-1.52, 0.45, -0.78]} scale={[0.38, 0.68, 0.82]} geometry={boxGeo} material={mats.desk} />
        <mesh position={[1.52, 0.45, -0.78]} scale={[0.14, 0.68, 0.82]} geometry={boxGeo} material={mats.metalDark} />
        {/* Tiny coffee mug on desk */}
        <mesh position={[1.18, 0.95, -0.58]} scale={[0.14, 0.16, 0.14]} geometry={cylGeo} material={mats.wall} />

        {/* 3 Live animated telemetry monitor screens */}
        {[-1.08, 0, 1.08].map((sx, idx) => (
          <group key={idx} position={[sx, 1.38, -1.04]} rotation={[0, idx === 0 ? 0.14 : idx === 2 ? -0.14 : 0, 0]}>
            <mesh scale={[0.98, 0.66, 0.08]} geometry={boxGeo} material={mats.screenFrame} />
            <mesh position={[0, 0, 0.046]} scale={[0.88, 0.58, 1]}>
              <planeGeometry args={[1, 1]} />
              <primitive
                object={idx === 0 ? mats.screen0 : idx === 1 ? mats.screen1 : mats.screen2}
                attach="material"
              />
            </mesh>
            {/* Monitor stand */}
            <mesh position={[0, -0.44, -0.02]} scale={[0.08, 0.28, 0.08]} geometry={cylGeo} material={mats.metalDark} />
          </group>
        ))}

        {/* Chair */}
        <group position={[0.05, 0.16, 0.12]}>
          <mesh position={[0, 0.22, 0]} scale={[0.1, 0.44, 0.1]} geometry={cylGeo} material={mats.metalDark} />
          <mesh position={[0, 0.04, 0]} scale={[0.55, 0.05, 0.55]} geometry={cylGeo} material={mats.metalDark} />
          <mesh position={[0, 0.44, 0]} scale={[0.54, 0.09, 0.5]} geometry={boxGeo} material={mats.chair} />
          <mesh position={[0, 0.78, 0.22]} scale={[0.5, 0.58, 0.08]} geometry={boxGeo} material={mats.chair} />
        </group>

        {/* Seated stylized low-poly figure (original silhouette) */}
        <group position={[0.05, 0.64, 0.02]}>
          <mesh position={[0, 0.34, 0]} scale={[0.38, 0.48, 0.26]} geometry={boxGeo} material={mats.figureShirt} />
          <mesh position={[0, 0.76, -0.02]} scale={[0.32, 0.34, 0.32]} geometry={sphereGeo} material={mats.figureDark} />
          {/* Arms reaching gently toward desk */}
          <mesh position={[-0.22, 0.32, -0.22]} rotation={[1.15, 0, 0.2]} scale={[0.1, 0.42, 0.1]} geometry={cylGeo} material={mats.figureShirt} />
          <mesh position={[0.22, 0.32, -0.22]} rotation={[1.15, 0, -0.2]} scale={[0.1, 0.42, 0.1]} geometry={cylGeo} material={mats.figureShirt} />
        </group>
      </group>

      {/* ============ GRID OF THIN ANTENNAS WITH BLINKING TIPS (INSTANCED) ============ */}
      <group name="narl-antenna-grid">
        <instancedMesh ref={antPoleInstRef} args={[cylGeo, mats.metal, antennas.length]} />
        <instancedMesh ref={antCrossInstRef} args={[cylGeo, mats.metal, antennas.length * 2]} />
        <instancedMesh ref={tipInstRef} args={[sphereGeo, mats.beaconOn, antennas.length]} />
      </group>

      {/* ============ PERIMETER FENCE (INSTANCED) ============ */}
      <group name="narl-fence">
        <instancedMesh ref={fencePostInstRef} args={[cylGeo, mats.metalDark, fencePosts.length]} />
        <instancedMesh ref={fenceRailInstRef} args={[boxGeo, mats.metal, Math.max(0, (fencePosts.length - 1) * 2)]} />
      </group>

      {/* ============ SCULPTED ROCKS & BUSHES ============ */}
      {[
        [-4.4, 0.14, -1.8, 1.1],
        [-3.9, 0.12, -2.5, 0.85],
        [4.1, 0.14, -2.2, 1.25],
        [4.3, 0.12, 1.9, 0.92],
        [1.1, 0.12, 3.6, 0.8],
      ].map(([rx, ry, rz, rs], i) => (
        <group key={i} position={[rx, ry, rz]} scale={rs} rotation={[0, i * 1.1, 0]}>
          <mesh geometry={rockGeo} material={mats.rock} />
          <mesh geometry={rockGeo} material={inkMat} scale={[1.07, 1.07, 1.07]} />
        </group>
      ))}
      {[
        [-3.85, 0.2, 0.25, 1.05],
        [3.95, 0.22, -1.15, 1.18],
        [3.2, 0.18, 2.75, 0.95],
        [0.45, 0.2, 3.85, 1.0],
        [-1.95, 0.18, 4.15, 0.9],
      ].map(([bx, by, bz, bs], i) => (
        <group key={i} position={[bx, by, bz]} scale={bs}>
          <mesh geometry={i % 2 === 0 ? bushGeoA : bushGeoB} material={i % 2 === 0 ? mats.bush : mats.bushDark} />
          <mesh geometry={i % 2 === 0 ? bushGeoA : bushGeoB} material={inkMat} scale={[1.07, 1.07, 1.07]} />
        </group>
      ))}
    </group>
  );
});
