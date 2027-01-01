import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BookSpreadId } from '../journeyBookData';
import {
  makeBellTexture,
  makeBookCoverTexture,
  makePageEdgesTexture,
  makePaperTexture,
  makePullTabTexture,
  makeS1BackLayerTexture,
  makeS1FrontLayerTexture,
  makeS1MiddleLayerTexture,
  makeWoodTexture,
} from '../journeyBookArt';
import {
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = Math.max(0, Math.min(1, x));
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Bake flat RGB vertex color onto non-indexed UV-free geometry for 1-draw static merging. */
function colorize(g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const non = g.index ? g.toNonIndexed() : g.clone();
  if (non.getAttribute('uv')) non.deleteAttribute('uv');
  const count = non.getAttribute('position').count;
  const col = new THREE.Color(hex);
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  non.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.dispose();
  return non;
}

/**
 * Single merged vertex-colored mesh containing ALL static props:
 * island top, wooden table slab & legs, desk lamp stand & shade, ink pot & quill,
 * 2 coloured pencils, hardbound book spine & base boards, 4 gold corners,
 * curling ribbon bookmark, and parked green sports bike beside the table.
 */
function buildStaticBookPropsGeo(topGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const addBox = (
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    hex: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(colorize(g, hex));
  };
  const addCyl = (
    x: number,
    y: number,
    z: number,
    rt: number,
    rb: number,
    h: number,
    hex: string,
    rx = 0,
    ry = 0,
    rz = 0,
    segs = 12,
  ) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(colorize(g, hex));
  };

  // 1. Island top
  parts.push(colorize(topGeo.clone(), '#3A312A'));

  // 2. Wooden table slab underside + rim + 4 legs (top wood grain plane sits at y = 0.36)
  addBox(0, 0.22, 0.1, 8.9, 0.24, 5.7, '#432818');
  [[-3.85, -2.25], [3.85, -2.25], [-3.85, 2.45], [3.85, 2.45]].forEach(([lx, lz]) => {
    addBox(lx, 0.08, lz, 0.34, 0.2, 0.34, '#362013');
  });

  // 3. Hardbound deep-red book base boards & spine ribs (at center z = 0.1)
  addBox(0, 0.4, 0.1, 6.24, 0.08, 4.18, '#6B1916'); // lower cover board
  addBox(0, 0.46, 0.1, 0.28, 0.14, 4.2, '#50100E'); // spine cradle
  // 4 Gold corners on base board
  [[-3.02, -1.89], [3.02, -1.89], [-3.02, 2.09], [3.02, 2.09]].forEach(([cx, cz]) => {
    addBox(cx, 0.42, cz, 0.34, 0.1, 0.34, '#E8BE42');
  });
  // Gold-edged red ribbon bookmark curling out bottom edge
  addBox(0.32, 0.42, 2.46, 0.22, 0.03, 0.85, '#B82C26', 0.08, 0.14, 0);
  addBox(0.38, 0.39, 2.86, 0.24, 0.03, 0.14, '#E8BE42', 0.16, 0.14, 0);

  // 4. Warm desk lamp (left-back of table)
  addCyl(-3.65, 0.42, -1.65, 0.46, 0.54, 0.14, '#D9A73E', 0, 0, 0, 14);
  addCyl(-3.65, 1.32, -1.65, 0.07, 0.08, 1.75, '#C89232', 0, 0, -0.18, 10);
  addCyl(-3.12, 2.1, -1.45, 0.06, 0.06, 1.15, '#C89232', 0.24, 0, 0.96, 10);
  addCyl(-2.58, 1.98, -1.25, 0.26, 0.62, 0.54, '#C95434', 0.22, 0, 0.38, 14);

  // 5. Ink pot + white quill feather (right-back of table)
  addCyl(3.58, 0.52, -1.45, 0.26, 0.3, 0.32, '#222831', 0, 0, 0, 12);
  addCyl(3.58, 0.72, -1.45, 0.14, 0.14, 0.12, '#E8BE42', 0, 0, 0, 10);
  addCyl(3.74, 1.18, -1.5, 0.03, 0.025, 1.0, '#3C2A1E', 0.08, 0, -0.32, 8);
  addBox(3.92, 1.48, -1.56, 0.26, 0.52, 0.04, '#F5EFE0', 0.08, 0.35, -0.32);

  // 6. Two coloured pencils on front-left of table
  addCyl(-3.55, 0.42, 1.42, 0.07, 0.07, 1.55, '#E8862E', 0, 0.42, Math.PI / 2, 8);
  addCyl(-3.38, 0.42, 1.72, 0.07, 0.07, 1.38, '#3E8C84', 0, -0.25, Math.PI / 2, 8);

  // 7. Note: the main travelling green sports bike + rider already parks cleanly right beside the table!

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Slightly uneven handmade-paper edges on subdivided curling page. */
function buildSubdividedPageGeo(w: number, h: number, anchorLeftEdge: boolean): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, 16, 6);
  g.rotateX(-Math.PI / 2);
  if (anchorLeftEdge) g.translate(w / 2, 0, 0);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const edgeFactor = anchorLeftEdge ? x / w : Math.abs(x) / (w / 2);
    if (edgeFactor > 0.85) {
      pos.setX(i, x + Math.sin(z * 5.2) * 0.018);
    }
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

interface JourneyBookIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  isActive: boolean;
  spread: BookSpreadId;
  reducedMotion: boolean;
  s1BellCount: number;
  onToggleOpen: () => void;
  onSetSpread: (target: BookSpreadId) => void;
  onPullTabS1: () => void;
}

export const JourneyBookIsland = memo(function JourneyBookIsland({
  position,
  isMobile,
  isActive,
  spread,
  reducedMotion,
  s1BellCount,
  onToggleOpen,
  onSetSpread,
  onPullTabS1,
}: JourneyBookIslandProps) {
  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const woodTex = useMemo(() => makeWoodTexture(), []);
  const coverTex = useMemo(() => makeBookCoverTexture(), []);
  const edgesTex = useMemo(() => makePageEdgesTexture(), []);
  const paperLeftTex = useMemo(() => makePaperTexture('left', true), []);
  const paperRightTex = useMemo(() => makePaperTexture('right', true), []);
  const s1BackTex = useMemo(() => makeS1BackLayerTexture(), []);
  const s1MidTex = useMemo(() => makeS1MiddleLayerTexture(), []);
  const s1FrontTex = useMemo(() => makeS1FrontLayerTexture(), []);
  const pullTabTex = useMemo(() => makePullTabTexture('RING BELL ▸'), []);
  const bellTex = useMemo(() => makeBellTexture(), []);

  const baseGeo = useMemo(() => buildRoundIslandGeometry(6.35, 2.0, 41.2, isMobile ? 24 : 34), [isMobile]);
  const staticPropsGeo = useMemo(() => buildStaticBookPropsGeo(baseGeo.topGeo), [baseGeo.topGeo]);
  const turningPageGeo = useMemo(() => buildSubdividedPageGeo(2.86, 3.84, true), []);
  const turningBasePositions = useMemo(
    () => Float32Array.from(turningPageGeo.getAttribute('position').array as Float32Array),
    [turningPageGeo],
  );
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const ringGeo = useMemo(() => new THREE.RingGeometry(0.24, 0.35, 24), []);
  const sphereGeo = useMemo(() => new THREE.IcosahedronGeometry(0.24, 1), []);

  const mats = useMemo(
    () => ({
      side: new THREE.MeshToonMaterial({ map: strataTex, color: '#CFC0AA', gradientMap: ramp }),
      staticProps: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }),
      wood: new THREE.MeshToonMaterial({ map: woodTex, gradientMap: ramp }),
      coverFront: new THREE.MeshBasicMaterial({ map: coverTex }),
      coverRed: new THREE.MeshToonMaterial({ color: '#6B1916', gradientMap: ramp }),
      pageEdges: new THREE.MeshBasicMaterial({ map: edgesTex }),
      paperLeft: new THREE.MeshBasicMaterial({ map: paperLeftTex }),
      paperRight: new THREE.MeshBasicMaterial({ map: paperRightTex }),
      turningPaper: new THREE.MeshBasicMaterial({ color: '#F3EAD5', side: THREE.DoubleSide }),
      pageShadow: new THREE.MeshBasicMaterial({ color: '#2B1B10', transparent: true, opacity: 0.0, depthWrite: false }),
      lampGlow: new THREE.MeshBasicMaterial({ map: glowTex, color: '#FFC973', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
      lampBulb: new THREE.MeshBasicMaterial({ color: '#FFE5A8' }),
      s1Back: new THREE.MeshBasicMaterial({ map: s1BackTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
      s1Mid: new THREE.MeshBasicMaterial({ map: s1MidTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
      s1Front: new THREE.MeshBasicMaterial({ map: s1FrontTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
      pullTab: new THREE.MeshBasicMaterial({ map: pullTabTex, side: THREE.DoubleSide }),
      bell: new THREE.MeshBasicMaterial({ map: bellTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
      chime: new THREE.MeshBasicMaterial({ color: '#F7C843', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
      flag: new THREE.MeshBasicMaterial({ color: '#E8862E', side: THREE.DoubleSide }),
    }),
    [bellTex, coverTex, edgesTex, glowTex, paperLeftTex, paperRightTex, pullTabTex, ramp, s1BackTex, s1FrontTex, s1MidTex, strataTex, woodTex],
  );

  // Animation refs (zero React re-renders per frame!)
  const openAmtRef = useRef(spread === 'cover' ? 0 : 1);
  const popBackAmtRef = useRef(spread === 'cover' ? 0 : 1);
  const popMidAmtRef = useRef(spread === 'cover' ? 0 : 1);
  const popFrontAmtRef = useRef(spread === 'cover' ? 0 : 1);
  const bellRingTimerRef = useRef(0);
  const lastBellCountRef = useRef(s1BellCount);
  const dragStartXRef = useRef<number | null>(null);
  const dragPreviewRef = useRef(0);
  const lampColRef = useRef(new THREE.Color('#FFC973'));
  const targetLampCol = useMemo(() => new THREE.Color(), []);

  const coverPivotRef = useRef<THREE.Group>(null);
  const turningPageMeshRef = useRef<THREE.Mesh>(null);
  const pageShadowRef = useRef<THREE.Mesh>(null);
  const s1BackRef = useRef<THREE.Group>(null);
  const s1MidRef = useRef<THREE.Group>(null);
  const s1FrontRef = useRef<THREE.Group>(null);
  const pullTabRef = useRef<THREE.Group>(null);
  const bellRef = useRef<THREE.Mesh>(null);
  const chimeRef = useRef<THREE.Mesh>(null);
  const flagRef = useRef<THREE.Mesh>(null);
  const lampGlowMeshRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    if (s1BellCount > lastBellCountRef.current) {
      lastBellCountRef.current = s1BellCount;
      bellRingTimerRef.current = 1.6;
    }
  }, [s1BellCount]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      staticPropsGeo.dispose();
      turningPageGeo.dispose();
      boxGeo.dispose();
      planeGeo.dispose();
      ringGeo.dispose();
      sphereGeo.dispose();
      woodTex.dispose();
      coverTex.dispose();
      edgesTex.dispose();
      paperLeftTex.dispose();
      paperRightTex.dispose();
      s1BackTex.dispose();
      s1MidTex.dispose();
      s1FrontTex.dispose();
      pullTabTex.dispose();
      bellTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, bellTex, boxGeo, coverTex, edgesTex, mats, paperLeftTex, paperRightTex, planeGeo, pullTabTex, ringGeo, s1BackTex, s1FrontTex, s1MidTex, sphereGeo, staticPropsGeo, turningPageGeo, woodTex]);

  useFrame((state, delta) => {
    if (!isActive) return;

    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const isOpenTarget = spread !== 'cover';

    if (reducedMotion) {
      openAmtRef.current = isOpenTarget ? 1 : 0;
      popBackAmtRef.current = isOpenTarget ? 1 : 0;
      popMidAmtRef.current = isOpenTarget ? 1 : 0;
      popFrontAmtRef.current = isOpenTarget ? 1 : 0;
    } else if (isOpenTarget) {
      // OPEN: cover & curling page open (0.9s), then pop-ups rise back → mid → front with small overshoot (0.8s)!
      const openRate = dt / 0.85;
      openAmtRef.current = Math.min(1, openAmtRef.current + openRate);
      if (openAmtRef.current > 0.58) {
        popBackAmtRef.current = Math.min(1, popBackAmtRef.current + dt / 0.52);
      }
      if (openAmtRef.current > 0.68) {
        popMidAmtRef.current = Math.min(1, popMidAmtRef.current + dt / 0.55);
      }
      if (openAmtRef.current > 0.78) {
        popFrontAmtRef.current = Math.min(1, popFrontAmtRef.current + dt / 0.58);
      }
    } else {
      // REVERSE: old pop-ups fold flat front → mid → back (0.4s), then page curls back & cover closes!
      popFrontAmtRef.current = Math.max(0, popFrontAmtRef.current - dt / 0.28);
      if (popFrontAmtRef.current < 0.65) {
        popMidAmtRef.current = Math.max(0, popMidAmtRef.current - dt / 0.28);
      }
      if (popMidAmtRef.current < 0.65) {
        popBackAmtRef.current = Math.max(0, popBackAmtRef.current - dt / 0.3);
      }
      if (popBackAmtRef.current < 0.25) {
        openAmtRef.current = Math.max(0, openAmtRef.current - dt / 0.82);
      }
    }

    const u = Math.max(0, Math.min(1, openAmtRef.current + dragPreviewRef.current));
    const easedCover = easeInOutCubic(u);

    // 1. Hinge front cover open from closed (0) → open left (π)
    if (coverPivotRef.current) {
      coverPivotRef.current.rotation.z = easedCover * Math.PI;
    }

    // 2. Subdivided curling page arch & shadow across spread during turn!
    const turningMesh = turningPageMeshRef.current;
    if (turningMesh) {
      const showCurl = u > 0.03 && u < 0.97;
      turningMesh.visible = showCurl;
      if (showCurl) {
        const pos = turningPageGeo.getAttribute('position') as THREE.BufferAttribute;
        const turnArc = Math.sin(u * Math.PI);
        const angle = easedCover * Math.PI;
        for (let i = 0; i < pos.count; i++) {
          const bx = turningBasePositions[i * 3];
          const bz = turningBasePositions[i * 3 + 2];
          const frac = Math.max(0, Math.min(1, bx / 2.86));
          // Rotate around spine (x = 0) + soft parabolic paper bulge
          const bulge = Math.sin(frac * Math.PI) * turnArc * 0.58;
          const rx = Math.cos(angle) * bx;
          const ry = Math.sin(angle) * bx + bulge;
          pos.setXYZ(i, rx, ry, bz);
        }
        pos.needsUpdate = true;
        turningPageGeo.computeVertexNormals();
      }
    }

    if (pageShadowRef.current) {
      const shadowOpacity = Math.sin(u * Math.PI) * 0.38;
      mats.pageShadow.opacity = shadowOpacity;
      pageShadowRef.current.position.x = THREE.MathUtils.lerp(1.4, -1.2, easedCover);
      pageShadowRef.current.visible = shadowOpacity > 0.01;
    }

    // 3. Three-depth pop-up hinges (back → middle → front) with playful overshoot!
    const setPop = (ref: React.RefObject<THREE.Group | null>, amt: number) => {
      if (!ref.current) return;
      const e = reducedMotion ? amt : easeOutBack(amt);
      ref.current.rotation.x = (-Math.PI / 2) * (1 - e);
      ref.current.visible = amt > 0.02;
    };
    setPop(s1BackRef, popBackAmtRef.current);
    setPop(s1MidRef, popMidAmtRef.current);
    setPop(s1FrontRef, popFrontAmtRef.current);

    // 4. Desk lamp color shift: warm amber candle (Cover) → bright golden morning (S1)
    targetLampCol.set(isOpenTarget ? '#FFE7A8' : '#FFC470');
    lampColRef.current.lerp(targetLampCol, Math.min(1, dt * 4));
    mats.lampGlow.color.copy(lampColRef.current);
    mats.lampBulb.color.copy(lampColRef.current);
    if (lampGlowMeshRef.current) {
      mats.lampGlow.opacity = (isOpenTarget ? 0.24 : 0.18) + Math.sin(t * 2.2) * 0.03;
    }

    // 5. Pull tab S1: ring the bell + wave the flag + chime ring!
    if (bellRingTimerRef.current > 0) {
      bellRingTimerRef.current = Math.max(0, bellRingTimerRef.current - dt);
    }
    const bellEnergy = bellRingTimerRef.current > 0 ? Math.min(1, bellRingTimerRef.current / 0.7) : 0;

    if (pullTabRef.current) {
      const targetTabX = 3.12 + (bellEnergy > 0.05 ? 0.52 : 0);
      pullTabRef.current.position.x = THREE.MathUtils.damp(pullTabRef.current.position.x, targetTabX, 10, dt);
      pullTabRef.current.visible = popMidAmtRef.current > 0.55;
    }

    if (bellRef.current) {
      bellRef.current.rotation.z =
        bellEnergy > 0.02 ? Math.sin(t * 24) * 0.48 * bellEnergy : Math.sin(t * 1.4) * 0.04;
    }

    if (chimeRef.current) {
      chimeRef.current.visible = bellEnergy > 0.02;
      if (bellEnergy > 0.02) {
        const pulse = (1 - (bellRingTimerRef.current % 0.65) / 0.65);
        chimeRef.current.scale.setScalar(0.95 + pulse * 2.6);
        mats.chime.opacity = Math.min(1, (1 - pulse * 0.7) * bellEnergy);
      }
    }

    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(t * (bellEnergy > 0.05 ? 11.0 : 2.8)) * (bellEnergy > 0.05 ? 0.34 : 0.14);
    }
  });

  const handleCursor = (on: boolean) => {
    document.body.style.cursor = on && isActive ? 'pointer' : '';
  };

  // Drag corner to preview & turn page
  const handleCornerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    dragStartXRef.current = e.clientX;
    (e.target as HTMLElement | null)?.setPointerCapture?.(e.pointerId);
  };
  const handleCornerMove = (e: ThreeEvent<PointerEvent>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragPreviewRef.current = spread === 'cover' ? THREE.MathUtils.clamp(-dx / 240, 0, 0.35) : THREE.MathUtils.clamp(-dx / 240, -0.35, 0);
  };
  const handleCornerUp = (e: ThreeEvent<PointerEvent>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    dragPreviewRef.current = 0;
    if (Math.abs(dx) > 36) {
      if (dx < 0 && spread === 'cover') onSetSpread('s1');
      if (dx > 0 && spread === 's1') onSetSpread('cover');
    } else {
      onToggleOpen();
    }
  };

  // Mount only current and next spread (Phase A: cover + s1; Phase B extends cleanly!)
  const mountS1 = spread === 'cover' || spread === 's1';

  return (
    <group position={position} name="island-journey-popup-book">
      {/* Ground contact shadow & round rock island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, 0]} scale={[15.5, 13.5, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.side} />

      {/* Single merged draw call: island top, table underside/legs, lamp stand, ink pot, quill, pencils, red book base, gold corners, ribbon & parked green bike! */}
      <mesh geometry={staticPropsGeo} material={mats.staticProps} />

      {/* Painted walnut tabletop grain */}
      <mesh position={[0, 0.345, 0.1]} rotation={[-Math.PI / 2, 0, 0]} scale={[8.9, 5.7, 1]} geometry={planeGeo} material={mats.wood} />

      {/* Desk lamp bulb & warm light pool */}
      <mesh position={[-2.52, 1.76, -1.22]} geometry={sphereGeo} material={mats.lampBulb} />
      <mesh
        ref={lampGlowMeshRef}
        position={[-1.4, 0.62, -0.35]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[6.8, 5.4, 1]}
        geometry={planeGeo}
        material={mats.lampGlow}
      />

      {/* ====== GIANT HARDBOUND BOOK ====== */}
      <group position={[0, 0.44, 0.1]} name="living-popup-book">
        {/* Stacked page blocks (visible paper thickness & horizontal edge lines!) */}
        <mesh position={[-1.45, 0.08, 0]} scale={[2.86, 0.16, 3.84]} geometry={boxGeo} material={mats.pageEdges} />
        <mesh position={[1.45, 0.08, 0]} scale={[2.86, 0.16, 3.84]} geometry={boxGeo} material={mats.pageEdges} />

        {/* Open cream illustrated pages (S1 morning running track painted on surface!) */}
        <mesh position={[-1.45, 0.165, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.84, 3.82, 1]} geometry={planeGeo} material={mats.paperLeft} />
        <mesh
          position={[1.45, 0.165, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[2.84, 3.82, 1]}
          geometry={planeGeo}
          material={mats.paperRight}
          onPointerOver={(e) => { e.stopPropagation(); handleCursor(true); }}
          onPointerOut={() => handleCursor(false)}
          onPointerDown={handleCornerDown}
          onPointerMove={handleCornerMove}
          onPointerUp={handleCornerUp}
        />

        {/* Moving soft page-turn shadow */}
        <mesh ref={pageShadowRef} visible={false} position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.4, 3.84, 1]} geometry={planeGeo} material={mats.pageShadow} />

        {/* Subdivided curling turning page! */}
        <mesh ref={turningPageMeshRef} visible={false} position={[0, 0.19, 0]} geometry={turningPageGeo} material={mats.turningPaper} />

        {/* HINGED DEEP RED FRONT COVER (closes over right half; its inner endpaper shows the crisp left page when open!) */}
        <group
          ref={coverPivotRef}
          position={[0, 0.18, 0]}
          name="book-front-cover"
          onPointerOver={(e) => { e.stopPropagation(); handleCursor(true); }}
          onPointerOut={() => handleCursor(false)}
          onPointerDown={handleCornerDown}
          onPointerMove={handleCornerMove}
          onPointerUp={handleCornerUp}
        >
          {/* Red board body */}
          <mesh position={[1.49, 0.04, 0]} scale={[3.0, 0.08, 4.02]} geometry={boxGeo} material={mats.coverRed} />
          {/* Crisp gold-embossed "My journey" cover graphic facing UP when closed */}
          <mesh position={[1.49, 0.086, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.98, 4.0, 1]} geometry={planeGeo} material={mats.coverFront} />
          {/* Inside endpaper: crisp cream left page graphic facing UP when cover hinges open to π! */}
          <mesh position={[1.45, -0.005, 0]} rotation={[Math.PI / 2, 0, Math.PI]} scale={[2.84, 3.82, 1]} geometry={planeGeo} material={mats.paperLeft} />
        </group>

        {/* ====== SPREAD 1: MORNING (3-depth hinged pop-up cutouts + Pull Tab) ====== */}
        {mountS1 && (
          <group position={[0, 0.188, 0]} name="spread-s1-popup">
            {/* BACK DEPTH: Sky arch, sun, rays, clouds, hills, leafy trees */}
            <group ref={s1BackRef} position={[0, 0, -1.28]} visible={false}>
              <mesh position={[0, 1.32, 0]} scale={[5.2, 2.64, 1]} geometry={planeGeo} material={mats.s1Back} />
            </group>

            {/* MIDDLE DEPTH: SV Vidyalaya school, stone bell arch, swinging brass bell, flagpole */}
            <group ref={s1MidRef} position={[0, 0, -0.22]} visible={false}>
              <mesh position={[0, 1.06, 0]} scale={[4.95, 2.12, 1]} geometry={planeGeo} material={mats.s1Mid} />
              {/* Swinging brass bell inside the stone arch */}
              <mesh ref={bellRef} position={[1.88, 1.06, 0.06]} scale={[0.42, 0.42, 1]} geometry={planeGeo} material={mats.bell} />
              {/* Golden chime ripple ring (visible in front of stone arch!) */}
              <mesh ref={chimeRef} visible={false} position={[1.88, 1.04, 0.16]} geometry={ringGeo} material={mats.chime} />
              {/* School flagpole pennant (waves vigorously when tab is pulled!) */}
              <mesh position={[-1.92, 1.48, 0.05]} scale={[0.045, 1.38, 0.045]} geometry={boxGeo} material={mats.coverRed} />
              <mesh ref={flagRef} position={[-1.66, 1.98, 0.06]} scale={[0.52, 0.28, 1]} geometry={planeGeo} material={mats.flag} />
            </group>

            {/* FRONT DEPTH: Swing set, joyful illustrated children, gold trophy (2015–16), flowers */}
            <group ref={s1FrontRef} position={[0, 0, 0.88]} visible={false}>
              <mesh position={[0, 0.84, 0]} scale={[4.85, 1.68, 1]} geometry={planeGeo} material={mats.s1Front} />
            </group>

            {/* CLEARLY LABELLED INTERACTIVE PULL TAB ("RING BELL ▸") */}
            <group
              ref={pullTabRef}
              position={[3.12, 0.06, 0.52]}
              visible={false}
              name="s1-pull-tab"
              onPointerOver={(e) => { e.stopPropagation(); handleCursor(true); }}
              onPointerOut={() => handleCursor(false)}
              onClick={(e) => { e.stopPropagation(); onPullTabS1(); }}
            >
              <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1.38, 0.46, 1]} geometry={planeGeo} material={mats.pullTab} />
            </group>
          </group>
        )}
      </group>
    </group>
  );
});
