import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOOK_ORDER, BOOK_SPREADS, type BookSpreadId } from '../journeyBookData';
import type { JourneyBookAudio } from '../journeyBookAudio';
import {
  makeBellTexture,
  makeBookCoverTexture,
  makeGradCapTexture,
  makePageEdgesTexture,
  makePaperTexture,
  makePullTabTexture,
  makeS1BackLayerTexture,
  makeS1FrontLayerTexture,
  makeS1MiddleLayerTexture,
  makeS2BackLayerTexture,
  makeS2FrontLayerTexture,
  makeS2MiddleLayerTexture,
  makeS2WindowGlowTexture,
  makeS3BackLayerTexture,
  makeS3FrontLayerTexture,
  makeS3MiddleLayerTexture,
  makeWoodTexture,
} from '../journeyBookArt';
import {
  buildRoundIslandGeometry,
  getContactShadowTexture,
  getPaintedRockStrataTexture,
  getSoftGlowTexture,
  getToonRamp,
} from '../dioramaArt';

declare global {
  interface Window {
    __BOOK_DEBUG__?: {
      shownSpread: BookSpreadId;
      targetSpread: BookSpreadId;
      stage: 'idle' | 'fold' | 'curl' | 'rise';
      queuedSpread: BookSpreadId | null;
      lastClickToStartMs: number;
      lastTotalTurnMs: number;
      longestFrameMs: number;
      turnsCompleted: number;
      audioUnlocked: boolean;
    };
  }
}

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

function buildStaticBookPropsGeo(topGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const addBox = (x: number, y: number, z: number, sx: number, sy: number, sz: number, hex: string, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(colorize(g, hex));
  };
  const addCyl = (x: number, y: number, z: number, rt: number, rb: number, h: number, hex: string, rx = 0, ry = 0, rz = 0, segs = 12) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(colorize(g, hex));
  };

  parts.push(colorize(topGeo.clone(), '#3A312A'));
  addBox(0, 0.22, 0.1, 8.9, 0.24, 5.7, '#432818');
  [[-3.85, -2.25], [3.85, -2.25], [-3.85, 2.45], [3.85, 2.45]].forEach(([lx, lz]) => {
    addBox(lx, 0.08, lz, 0.34, 0.2, 0.34, '#362013');
  });

  // Hardbound book lower cover & spine ribs + 4 gold corners + curling ribbon
  addBox(0, 0.4, 0.1, 6.24, 0.08, 4.18, '#6B1916');
  addBox(0, 0.46, 0.1, 0.28, 0.14, 4.2, '#50100E');
  [[-3.02, -1.89], [3.02, -1.89], [-3.02, 2.09], [3.02, 2.09]].forEach(([cx, cz]) => {
    addBox(cx, 0.42, cz, 0.34, 0.1, 0.34, '#E8BE42');
  });
  addBox(0.32, 0.42, 2.46, 0.22, 0.03, 0.85, '#B82C26', 0.08, 0.14, 0);
  addBox(0.38, 0.39, 2.86, 0.24, 0.03, 0.14, '#E8BE42', 0.16, 0.14, 0);

  // Desk lamp (left-back)
  addCyl(-3.65, 0.42, -1.65, 0.46, 0.54, 0.14, '#D9A73E', 0, 0, 0, 14);
  addCyl(-3.65, 1.32, -1.65, 0.07, 0.08, 1.75, '#C89232', 0, 0, -0.18, 10);
  addCyl(-3.12, 2.1, -1.45, 0.06, 0.06, 1.15, '#C89232', 0.24, 0, 0.96, 10);
  addCyl(-2.58, 1.98, -1.25, 0.26, 0.62, 0.54, '#C95434', 0.22, 0, 0.38, 14);

  // Ink pot & white quill (right-back)
  addCyl(3.58, 0.52, -1.45, 0.26, 0.3, 0.32, '#222831', 0, 0, 0, 12);
  addCyl(3.58, 0.72, -1.45, 0.14, 0.14, 0.12, '#E8BE42', 0, 0, 0, 10);
  addCyl(3.74, 1.18, -1.5, 0.03, 0.025, 1.0, '#3C2A1E', 0.08, 0, -0.32, 8);
  addBox(3.92, 1.48, -1.56, 0.26, 0.52, 0.04, '#F5EFE0', 0.08, 0.35, -0.32);

  // Coloured pencils (front-left)
  addCyl(-3.55, 0.42, 1.42, 0.07, 0.07, 1.55, '#E8862E', 0, 0.42, Math.PI / 2, 8);
  addCyl(-3.38, 0.42, 1.72, 0.07, 0.07, 1.38, '#3E8C84', 0, -0.25, Math.PI / 2, 8);

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

function buildSubdividedPageGeo(w: number, h: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, 16, 6);
  g.rotateX(-Math.PI / 2);
  g.translate(w / 2, 0, 0);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    if (x / w > 0.85) pos.setX(i, x + Math.sin(z * 5.2) * 0.018);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

function buildFountainPenGeo(): THREE.BufferGeometry {
  const barrel = new THREE.CylinderGeometry(0.08, 0.06, 1.1, 10);
  barrel.rotateZ(-0.55);
  barrel.translate(0.32, 0.56, 0);
  const nib = new THREE.ConeGeometry(0.065, 0.28, 6);
  nib.rotateZ(Math.PI - 0.55);
  nib.translate(0.02, 0.1, 0);
  return mergeGeometries([colorize(barrel, '#6B1916'), colorize(nib, '#F7C843')], false)!;
}

interface JourneyBookIslandProps {
  position: [number, number, number];
  isMobile: boolean;
  isActive: boolean;
  spread: BookSpreadId;
  reducedMotion: boolean;
  s1BellCount: number;
  s2WindowLit: boolean;
  s3CapCount: number;
  bookAudioRef?: React.MutableRefObject<JourneyBookAudio | null>;
  onSetSpread: (target: BookSpreadId) => void;
  onPullTab: (id: 's1' | 's2' | 's3') => void;
}

export const JourneyBookIsland = memo(function JourneyBookIsland({
  position,
  isMobile,
  isActive,
  spread,
  reducedMotion,
  s1BellCount,
  s2WindowLit,
  s3CapCount,
  bookAudioRef,
  onSetSpread,
  onPullTab,
}: JourneyBookIslandProps) {
  const { gl } = useThree();

  const ramp = useMemo(() => getToonRamp(), []);
  const strataTex = useMemo(() => getPaintedRockStrataTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const woodTex = useMemo(() => makeWoodTexture(), []);
  const coverTex = useMemo(() => makeBookCoverTexture(), []);
  const edgesTex = useMemo(() => makePageEdgesTexture(), []);

  const paperTex = useMemo(
    () => ({
      s1L: makePaperTexture('left', 's1'),
      s1R: makePaperTexture('right', 's1'),
      s2L: makePaperTexture('left', 's2'),
      s2R: makePaperTexture('right', 's2'),
      s3L: makePaperTexture('left', 's3'),
      s3R: makePaperTexture('right', 's3'),
      endL: makePaperTexture('left', 'end'),
      endR: makePaperTexture('right', 'end'),
    }),
    [],
  );

  const texS1 = useMemo(
    () => ({
      b: makeS1BackLayerTexture(),
      m: makeS1MiddleLayerTexture(),
      f: makeS1FrontLayerTexture(),
      bell: makeBellTexture(),
      tab: makePullTabTexture('RING BELL ▸'),
    }),
    [],
  );
  const texS2 = useMemo(
    () => ({
      b: makeS2BackLayerTexture(),
      m: makeS2MiddleLayerTexture(),
      win: makeS2WindowGlowTexture(),
      f: makeS2FrontLayerTexture(),
      tab: makePullTabTexture('LIGHT ON ▸'),
    }),
    [],
  );
  const texS3 = useMemo(
    () => ({
      b: makeS3BackLayerTexture(),
      m: makeS3MiddleLayerTexture(),
      f: makeS3FrontLayerTexture(),
      cap: makeGradCapTexture(),
      tab: makePullTabTexture('TOSS CAP ▸'),
    }),
    [],
  );

  const baseGeo = useMemo(() => buildRoundIslandGeometry(6.35, 2.0, 41.2, isMobile ? 24 : 34), [isMobile]);
  const staticPropsGeo = useMemo(() => buildStaticBookPropsGeo(baseGeo.topGeo), [baseGeo.topGeo]);
  const turningPageGeo = useMemo(() => buildSubdividedPageGeo(2.86, 3.84), []);
  const turningBasePositions = useMemo(
    () => Float32Array.from(turningPageGeo.getAttribute('position').array as Float32Array),
    [turningPageGeo],
  );
  const penGeo = useMemo(() => buildFountainPenGeo(), []);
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
      endpaper: new THREE.MeshBasicMaterial({ color: '#5A1613' }),
      pageEdges: new THREE.MeshBasicMaterial({ map: edgesTex }),
      paperLeft: new THREE.MeshBasicMaterial({ map: paperTex.s1L }),
      paperRight: new THREE.MeshBasicMaterial({ map: paperTex.s1R }),
      turningPaper: new THREE.MeshBasicMaterial({ color: '#F3EAD5', side: THREE.DoubleSide }),
      pageShadow: new THREE.MeshBasicMaterial({ color: '#2B1B10', transparent: true, opacity: 0, depthWrite: false }),
      lampGlow: new THREE.MeshBasicMaterial({ map: glowTex, color: '#FFC973', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
      lampBulb: new THREE.MeshBasicMaterial({ color: '#FFE5A8' }),
      layerBack: new THREE.MeshBasicMaterial({ map: texS1.b, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
      layerMid: new THREE.MeshBasicMaterial({ map: texS1.m, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
      layerFront: new THREE.MeshBasicMaterial({ map: texS1.f, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
      pullTab: new THREE.MeshBasicMaterial({ map: texS1.tab, side: THREE.DoubleSide }),
      bell: new THREE.MeshBasicMaterial({ map: texS1.bell, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
      chime: new THREE.MeshBasicMaterial({ color: '#F7C843', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
      flag: new THREE.MeshBasicMaterial({ color: '#E8862E', side: THREE.DoubleSide }),
      s2WinGlow: new THREE.MeshBasicMaterial({ map: texS2.win, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }),
      gradCap: new THREE.MeshBasicMaterial({ map: texS3.cap, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }),
      pen: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }),
      penMask: new THREE.MeshBasicMaterial({ color: '#F3EAD5' }),
    }),
    [coverTex, edgesTex, glowTex, paperTex.s1L, paperTex.s1R, ramp, strataTex, texS1, texS2.win, texS3.cap, woodTex],
  );

  // Pre-upload ALL book textures to GPU once at mount (zero frame stutter on first page turn!)
  useEffect(() => {
    const allTex = [
      woodTex,
      coverTex,
      edgesTex,
      ...Object.values(paperTex),
      ...Object.values(texS1),
      ...Object.values(texS2),
      ...Object.values(texS3),
    ];
    allTex.forEach((tex) => {
      try {
        gl.initTexture(tex);
      } catch {
        // Safe on stripped/headless contexts
      }
    });
  }, [coverTex, edgesTex, gl, paperTex, texS1, texS2, texS3, woodTex]);

  // Pure-ref animation state (ZERO React re-renders during page turns!)
  const shownSpreadRef = useRef<BookSpreadId>(spread);
  const targetSpreadRef = useRef<BookSpreadId>(spread);
  const queuedSpreadRef = useRef<BookSpreadId | null>(null);
  const stageRef = useRef<'idle' | 'fold' | 'curl' | 'rise'>('idle');
  const curlTRef = useRef(0);
  const curlDirRef = useRef<1 | -1>(1);
  const swappedInCurlRef = useRef(false);
  const riseStartedInCurlRef = useRef(false);
  const coverAmtRef = useRef(spread === 'cover' ? 0 : 1);
  const popBackRef = useRef(spread === 'cover' || spread === 'end' ? 0 : 1);
  const popMidRef = useRef(spread === 'cover' || spread === 'end' ? 0 : 1);
  const popFrontRef = useRef(spread === 'cover' || spread === 'end' ? 0 : 1);
  const penWriteRef = useRef(0);
  const penSoundPlayedRef = useRef(false);

  // Telemetry for instant-response & frame-time proof
  const clickStartTsRef = useRef(0);
  const turnStartTsRef = useRef(0);
  const lastClickToStartMsRef = useRef(0);
  const lastTotalTurnMsRef = useRef(0);
  const longestFrameMsRef = useRef(0);
  const turnsCompletedRef = useRef(0);

  const bellTimerRef = useRef(0);
  const lastBellRef = useRef(s1BellCount);
  const capTimerRef = useRef(0);
  const lastCapRef = useRef(s3CapCount);
  const dragStartXRef = useRef<number | null>(null);
  const dragPreviewRef = useRef(0);
  const lampColRef = useRef(new THREE.Color('#FFC973'));
  const targetLampCol = useMemo(() => new THREE.Color(), []);

  const coverPivotRef = useRef<THREE.Group>(null);
  const leftBaseMeshRef = useRef<THREE.Mesh>(null);
  const turningPageMeshRef = useRef<THREE.Mesh>(null);
  const pageShadowRef = useRef<THREE.Mesh>(null);
  const backRef = useRef<THREE.Group>(null);
  const midRef = useRef<THREE.Group>(null);
  const frontRef = useRef<THREE.Group>(null);
  const s1FlagGroupRef = useRef<THREE.Group>(null);
  const pullTabRef = useRef<THREE.Group>(null);
  const bellRef = useRef<THREE.Mesh>(null);
  const chimeRef = useRef<THREE.Mesh>(null);
  const flagRef = useRef<THREE.Mesh>(null);
  const s2WinRef = useRef<THREE.Mesh>(null);
  const gradCapRef = useRef<THREE.Mesh>(null);
  const penRef = useRef<THREE.Mesh>(null);
  const penMaskRef = useRef<THREE.Mesh>(null);
  const lampGlowMeshRef = useRef<THREE.Mesh>(null);

  // Imperatively swap material textures (zero React re-renders!)
  const applySpreadTextures = useCallback(
    (id: BookSpreadId) => {
      if (leftBaseMeshRef.current) {
        leftBaseMeshRef.current.material = id === 'cover' ? mats.endpaper : mats.paperLeft;
      }
      if (s1FlagGroupRef.current) {
        s1FlagGroupRef.current.visible = id === 's1';
      }
      if (id === 's1') {
        mats.paperLeft.map = paperTex.s1L;
        mats.paperRight.map = paperTex.s1R;
        mats.layerBack.map = texS1.b;
        mats.layerMid.map = texS1.m;
        mats.layerFront.map = texS1.f;
        mats.pullTab.map = texS1.tab;
      } else if (id === 's2') {
        mats.paperLeft.map = paperTex.s2L;
        mats.paperRight.map = paperTex.s2R;
        mats.layerBack.map = texS2.b;
        mats.layerMid.map = texS2.m;
        mats.layerFront.map = texS2.f;
        mats.pullTab.map = texS2.tab;
      } else if (id === 's3') {
        mats.paperLeft.map = paperTex.s3L;
        mats.paperRight.map = paperTex.s3R;
        mats.layerBack.map = texS3.b;
        mats.layerMid.map = texS3.m;
        mats.layerFront.map = texS3.f;
        mats.pullTab.map = texS3.tab;
      } else if (id === 'end') {
        mats.paperLeft.map = paperTex.endL;
        mats.paperRight.map = paperTex.endR;
      }
      mats.paperLeft.needsUpdate = true;
      mats.paperRight.needsUpdate = true;
      mats.layerBack.needsUpdate = true;
      mats.layerMid.needsUpdate = true;
      mats.layerFront.needsUpdate = true;
      mats.pullTab.needsUpdate = true;
    },
    [mats, paperTex, texS1, texS2, texS3],
  );

  // Start a turn immediately (or enqueue ONE latest target if mid-turn!)
  const requestTurn = useCallback(
    (next: BookSpreadId) => {
      clickStartTsRef.current = performance.now();
      if (reducedMotion) {
        shownSpreadRef.current = next;
        targetSpreadRef.current = next;
        queuedSpreadRef.current = null;
        applySpreadTextures(next);
        coverAmtRef.current = next === 'cover' ? 0 : 1;
        const hasPop = next === 's1' || next === 's2' || next === 's3';
        popBackRef.current = popMidRef.current = popFrontRef.current = hasPop ? 1 : 0;
        penWriteRef.current = next === 'end' ? 1 : 0;
        stageRef.current = 'idle';
        lastClickToStartMsRef.current = Math.round(performance.now() - clickStartTsRef.current);
        return;
      }

      if (stageRef.current !== 'idle') {
        // Queue ONE latest target — never ignored, never stacked!
        queuedSpreadRef.current = next;
        return;
      }

      if (next === shownSpreadRef.current) return;
      targetSpreadRef.current = next;
      const from = shownSpreadRef.current;
      const fromIdx = BOOK_ORDER.indexOf(from);
      const toIdx = BOOK_ORDER.indexOf(next);
      curlDirRef.current = toIdx >= fromIdx ? 1 : -1;
      swappedInCurlRef.current = false;
      riseStartedInCurlRef.current = false;
      turnStartTsRef.current = performance.now();

      if (from === 'cover' || next === 'cover') {
        bookAudioRef?.current?.playCover();
      } else {
        bookAudioRef?.current?.playSwish();
      }

      const hasPopNow = from === 's1' || from === 's2' || from === 's3';
      stageRef.current = hasPopNow ? 'fold' : 'curl';
      curlTRef.current = 0;
    },
    [applySpreadTextures, bookAudioRef, reducedMotion],
  );

  useEffect(() => {
    applySpreadTextures(shownSpreadRef.current);
  }, [applySpreadTextures]);

  useEffect(() => {
    if (spread !== targetSpreadRef.current) {
      requestTurn(spread);
    }
  }, [requestTurn, spread]);

  useEffect(() => {
    if (s1BellCount > lastBellRef.current) {
      lastBellRef.current = s1BellCount;
      bellTimerRef.current = 1.65;
    }
  }, [s1BellCount]);

  useEffect(() => {
    if (s3CapCount > lastCapRef.current) {
      lastCapRef.current = s3CapCount;
      capTimerRef.current = 1.6;
    }
  }, [s3CapCount]);

  useEffect(() => {
    return () => {
      baseGeo.sideGeo.dispose();
      baseGeo.topGeo.dispose();
      staticPropsGeo.dispose();
      turningPageGeo.dispose();
      penGeo.dispose();
      boxGeo.dispose();
      planeGeo.dispose();
      ringGeo.dispose();
      sphereGeo.dispose();
      woodTex.dispose();
      coverTex.dispose();
      edgesTex.dispose();
      Object.values(paperTex).forEach((t) => t.dispose());
      Object.values(texS1).forEach((t) => t.dispose());
      Object.values(texS2).forEach((t) => t.dispose());
      Object.values(texS3).forEach((t) => t.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [baseGeo, boxGeo, coverTex, edgesTex, mats, paperTex, penGeo, planeGeo, ringGeo, sphereGeo, staticPropsGeo, texS1, texS2, texS3, turningPageGeo, woodTex]);

  useFrame((state, rawDelta) => {
    if (!isActive) return;

    const frameMs = rawDelta * 1000;
    if (stageRef.current !== 'idle' && frameMs > longestFrameMsRef.current && frameMs < 500) {
      longestFrameMsRef.current = Math.round(frameMs);
    }
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (clickStartTsRef.current > 0 && stageRef.current !== 'idle') {
      lastClickToStartMsRef.current = Math.round(performance.now() - clickStartTsRef.current);
      clickStartTsRef.current = 0;
    }

    const cur = shownSpreadRef.current;
    const tgt = targetSpreadRef.current;
    const hasPopShown = cur === 's1' || cur === 's2' || cur === 's3';

    // === FAST, OVERLAPPING PAGE-TURN TIMELINE (< 1.2s total, zero React churn!) ===
    if (stageRef.current === 'fold') {
      popFrontRef.current = Math.max(0, popFrontRef.current - dt / 0.14);
      if (popFrontRef.current < 0.7) popMidRef.current = Math.max(0, popMidRef.current - dt / 0.14);
      if (popMidRef.current < 0.7) popBackRef.current = Math.max(0, popBackRef.current - dt / 0.14);
      if (popBackRef.current <= 0.01) {
        popFrontRef.current = popMidRef.current = popBackRef.current = 0;
        curlTRef.current = 0;
        stageRef.current = 'curl';
      }
    } else if (stageRef.current === 'curl') {
      curlTRef.current = Math.min(1, curlTRef.current + dt / 0.54);
      if (tgt === 'cover') coverAmtRef.current = Math.max(0, 1 - curlTRef.current);
      else if (cur === 'cover') coverAmtRef.current = Math.min(1, curlTRef.current);
      else coverAmtRef.current = 1;

      // Swap textures cleanly at midpoint of page curl (imperative — zero React re-render!)
      if (!swappedInCurlRef.current && curlTRef.current >= 0.48) {
        swappedInCurlRef.current = true;
        shownSpreadRef.current = tgt;
        applySpreadTextures(tgt);
        penWriteRef.current = 0;
        penSoundPlayedRef.current = false;
      }

      // Start rising new pop-ups WHILE the page is still landing (at 62% curl)!
      const tgtHasPop = tgt === 's1' || tgt === 's2' || tgt === 's3';
      if (tgtHasPop && curlTRef.current >= 0.62) {
        if (!riseStartedInCurlRef.current) {
          riseStartedInCurlRef.current = true;
          bookAudioRef?.current?.playPopup();
        }
        popBackRef.current = Math.min(1, popBackRef.current + dt / 0.32);
        if (popBackRef.current > 0.18) popMidRef.current = Math.min(1, popMidRef.current + dt / 0.34);
        if (popMidRef.current > 0.18) popFrontRef.current = Math.min(1, popFrontRef.current + dt / 0.36);
      }

      if (curlTRef.current >= 1) {
        curlTRef.current = 0;
        coverAmtRef.current = tgt === 'cover' ? 0 : 1;
        if (tgtHasPop && popFrontRef.current < 1) {
          stageRef.current = 'rise';
        } else {
          stageRef.current = 'idle';
          turnsCompletedRef.current += 1;
          lastTotalTurnMsRef.current = Math.round(performance.now() - turnStartTsRef.current);
        }
      }
    } else if (stageRef.current === 'rise') {
      popBackRef.current = Math.min(1, popBackRef.current + dt / 0.3);
      if (popBackRef.current > 0.18) popMidRef.current = Math.min(1, popMidRef.current + dt / 0.32);
      if (popMidRef.current > 0.18) popFrontRef.current = Math.min(1, popFrontRef.current + dt / 0.34);
      if (popFrontRef.current >= 1) {
        stageRef.current = 'idle';
        turnsCompletedRef.current += 1;
        lastTotalTurnMsRef.current = Math.round(performance.now() - turnStartTsRef.current);
      }
    }

    // Drain ONE-slot click queue immediately once current turn finishes!
    if (stageRef.current === 'idle' && queuedSpreadRef.current !== null) {
      const queued = queuedSpreadRef.current;
      queuedSpreadRef.current = null;
      if (queued !== shownSpreadRef.current) {
        requestTurn(queued);
      }
    }

    const activeCur = shownSpreadRef.current;
    const activeHasPop = activeCur === 's1' || activeCur === 's2' || activeCur === 's3';

    // 1. Cover hinge
    const coverU = Math.max(0, Math.min(1, coverAmtRef.current + (activeCur === 'cover' ? dragPreviewRef.current : 0)));
    if (coverPivotRef.current) coverPivotRef.current.rotation.z = easeInOutCubic(coverU) * Math.PI;

    // 2. Subdivided curling page arch & shadow
    const isCurling = stageRef.current === 'curl' || Math.abs(dragPreviewRef.current) > 0.02;
    if (turningPageMeshRef.current) {
      turningPageMeshRef.current.visible = isCurling;
      if (isCurling) {
        const rawT = stageRef.current === 'curl' ? curlTRef.current : Math.abs(dragPreviewRef.current);
        const dirU = curlDirRef.current === 1 ? rawT : 1 - rawT;
        const eased = easeInOutCubic(dirU);
        const arc = Math.sin(dirU * Math.PI);
        const angle = eased * Math.PI;
        const pos = turningPageGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const bx = turningBasePositions[i * 3];
          const bz = turningBasePositions[i * 3 + 2];
          const frac = Math.max(0, Math.min(1, bx / 2.86));
          const bulge = Math.sin(frac * Math.PI) * arc * 0.62;
          pos.setXYZ(i, Math.cos(angle) * bx, Math.sin(angle) * bx + bulge, bz);
        }
        pos.needsUpdate = true;
        turningPageGeo.computeVertexNormals();
      }
    }
    if (pageShadowRef.current) {
      const shT = stageRef.current === 'curl' ? curlTRef.current : Math.abs(dragPreviewRef.current);
      const shOpacity = isCurling ? Math.sin(shT * Math.PI) * 0.42 : 0;
      mats.pageShadow.opacity = shOpacity;
      pageShadowRef.current.visible = shOpacity > 0.01;
      if (pageShadowRef.current.visible) {
        const dirU = curlDirRef.current === 1 ? shT : 1 - shT;
        pageShadowRef.current.position.x = THREE.MathUtils.lerp(1.4, -1.2, easeInOutCubic(dirU));
      }
    }

    // 3. Three-depth pop-up hinges with playful overshoot
    const setPop = (ref: React.RefObject<THREE.Group | null>, amt: number) => {
      if (!ref.current) return;
      const e = reducedMotion ? amt : easeOutBack(amt);
      ref.current.rotation.x = (-Math.PI / 2) * (1 - e);
      ref.current.visible = activeHasPop && amt > 0.02;
    };
    setPop(backRef, popBackRef.current);
    setPop(midRef, popMidRef.current);
    setPop(frontRef, popFrontRef.current);

    // 4. Lamp color shift
    const spreadMeta = BOOK_SPREADS.find((s) => s.id === activeCur);
    targetLampCol.set(activeCur === 'cover' ? '#FFC470' : activeCur === 'end' ? '#FFE29A' : spreadMeta?.lampColor ?? '#FFE7A8');
    lampColRef.current.lerp(targetLampCol, Math.min(1, dt * 5));
    mats.lampGlow.color.copy(lampColRef.current);
    mats.lampBulb.color.copy(lampColRef.current);
    if (lampGlowMeshRef.current) {
      mats.lampGlow.opacity = (activeCur === 's2' && s2WindowLit ? 0.34 : 0.22) + Math.sin(t * 2.2) * 0.03;
    }

    // 5. Pull Tab animations per spread
    if (bellTimerRef.current > 0) bellTimerRef.current = Math.max(0, bellTimerRef.current - dt);
    if (capTimerRef.current > 0) capTimerRef.current = Math.max(0, capTimerRef.current - dt);
    const bellEnergy = bellTimerRef.current > 0 ? Math.min(1, bellTimerRef.current / 0.7) : 0;
    const capProg = capTimerRef.current > 0 ? 1 - capTimerRef.current / 1.6 : 0;

    if (pullTabRef.current) {
      const tabOut = (activeCur === 's1' && bellEnergy > 0.05) || (activeCur === 's2' && s2WindowLit) || (activeCur === 's3' && capTimerRef.current > 0.05);
      pullTabRef.current.position.x = THREE.MathUtils.damp(pullTabRef.current.position.x, tabOut ? 3.68 : 3.12, 10, dt);
      pullTabRef.current.visible = activeHasPop && popMidRef.current > 0.55;
    }
    if (bellRef.current) {
      bellRef.current.visible = activeCur === 's1';
      bellRef.current.rotation.z = bellEnergy > 0.02 ? Math.sin(t * 24) * 0.48 * bellEnergy : Math.sin(t * 1.4) * 0.04;
    }
    if (chimeRef.current) {
      chimeRef.current.visible = activeCur === 's1' && bellEnergy > 0.02;
      if (chimeRef.current.visible) {
        const pulse = 1 - (bellTimerRef.current % 0.65) / 0.65;
        chimeRef.current.scale.setScalar(0.95 + pulse * 2.6);
        mats.chime.opacity = Math.min(1, (1 - pulse * 0.7) * bellEnergy);
      }
    }
    if (flagRef.current) {
      flagRef.current.visible = activeCur === 's1';
      flagRef.current.rotation.y = Math.sin(t * (bellEnergy > 0.05 ? 11.0 : 2.8)) * (bellEnergy > 0.05 ? 0.34 : 0.14);
    }
    if (s2WinRef.current) {
      s2WinRef.current.visible = activeCur === 's2';
      mats.s2WinGlow.opacity = THREE.MathUtils.damp(mats.s2WinGlow.opacity, s2WindowLit ? 0.88 : 0.0, 9, dt);
    }
    if (gradCapRef.current) {
      gradCapRef.current.visible = activeCur === 's3';
      const arcY = capTimerRef.current > 0 ? Math.sin(capProg * Math.PI) * 1.95 : 0;
      gradCapRef.current.position.y = 1.42 + arcY;
      gradCapRef.current.rotation.z = capTimerRef.current > 0 ? capProg * Math.PI * 2 : Math.sin(t * 1.5) * 0.06;
    }

    // 6. End spread fountain pen writing "What's next?"
    const isEnd = activeCur === 'end' && stageRef.current !== 'curl';
    if (isEnd) {
      if (!penSoundPlayedRef.current) {
        penSoundPlayedRef.current = true;
        bookAudioRef?.current?.playPenScratch();
      }
      penWriteRef.current = Math.min(1, penWriteRef.current + dt / 1.5);
    }
    if (penMaskRef.current) {
      penMaskRef.current.visible = isEnd && penWriteRef.current < 0.99;
      if (penMaskRef.current.visible) {
        const rem = 1 - penWriteRef.current;
        penMaskRef.current.scale.x = Math.max(0.01, rem * 2.1);
        penMaskRef.current.position.x = 1.45 + penWriteRef.current * 1.05;
      }
    }
    if (penRef.current) {
      penRef.current.visible = isEnd;
      if (isEnd) {
        const px = 0.48 + penWriteRef.current * 1.9;
        const wiggle = penWriteRef.current < 0.98 ? Math.sin(t * 28) * 0.06 : 0;
        penRef.current.position.set(px, 0.22 + (penWriteRef.current >= 0.98 ? 0.05 : 0), -0.35 + wiggle);
      }
    }

    // Export lightweight telemetry for automated testing
    window.__BOOK_DEBUG__ = {
      shownSpread: activeCur,
      targetSpread: targetSpreadRef.current,
      stage: stageRef.current,
      queuedSpread: queuedSpreadRef.current,
      lastClickToStartMs: lastClickToStartMsRef.current,
      lastTotalTurnMs: lastTotalTurnMsRef.current,
      longestFrameMs: longestFrameMsRef.current,
      turnsCompleted: turnsCompletedRef.current,
      audioUnlocked: bookAudioRef?.current?.isUnlocked() ?? false,
    };

    // Keep hasPopShown referenced cleanly
    void hasPopShown;
  });

  const handleCursor = (on: boolean) => {
    document.body.style.cursor = on && isActive ? 'pointer' : '';
  };

  // Unified page click/drag handler: ANY tap/click on RIGHT half -> next; LEFT half -> previous!
  const handleBookPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    bookAudioRef?.current?.unlock();
    dragStartXRef.current = e.clientX;
  };
  const handleBookPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragPreviewRef.current = THREE.MathUtils.clamp(-dx / 240, -0.35, 0.35);
  };
  const handleBookPointerUp = (e: ThreeEvent<PointerEvent>, forcedSide?: 'left' | 'right') => {
    e.stopPropagation();
    const startX = dragStartXRef.current;
    dragStartXRef.current = null;
    dragPreviewRef.current = 0;
    const dx = startX === null ? 0 : e.clientX - startX;

    // Plain click / tap anywhere on book or pop-up: right half -> next, left half -> prev!
    const effective = queuedSpreadRef.current ?? targetSpreadRef.current;
    const baseIdx = BOOK_ORDER.indexOf(effective);
    if (Math.abs(dx) > 40) {
      if (dx < 0 && baseIdx < BOOK_ORDER.length - 1) onSetSpread(BOOK_ORDER[baseIdx + 1]);
      if (dx > 0 && baseIdx > 0) onSetSpread(BOOK_ORDER[baseIdx - 1]);
      return;
    }
    const localX = e.point.x - position[0];
    const side = forcedSide ?? (localX < 0 ? 'left' : 'right');
    if (side === 'right') {
      if (baseIdx < BOOK_ORDER.length - 1) onSetSpread(BOOK_ORDER[baseIdx + 1]);
    } else if (baseIdx > 0) {
      onSetSpread(BOOK_ORDER[baseIdx - 1]);
    }
  };

  return (
    <group position={position} name="island-journey-popup-book">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, 0]} scale={[15.5, 13.5, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo.sideGeo} material={mats.side} />
      <mesh geometry={staticPropsGeo} material={mats.staticProps} />
      <mesh position={[0, 0.345, 0.1]} rotation={[-Math.PI / 2, 0, 0]} scale={[8.9, 5.7, 1]} geometry={planeGeo} material={mats.wood} />
      <mesh position={[-2.52, 1.76, -1.22]} geometry={sphereGeo} material={mats.lampBulb} />
      <mesh ref={lampGlowMeshRef} position={[-1.4, 0.62, -0.35]} rotation={[-Math.PI / 2, 0, 0]} scale={[6.8, 5.4, 1]} geometry={planeGeo} material={mats.lampGlow} />

      <group position={[0, 0.44, 0.1]} name="living-popup-book">
        {/* Stacked page thickness */}
        <mesh position={[-1.45, 0.08, 0]} scale={[2.86, 0.16, 3.84]} geometry={boxGeo} material={mats.pageEdges} />
        <mesh position={[1.45, 0.08, 0]} scale={[2.86, 0.16, 3.84]} geometry={boxGeo} material={mats.pageEdges} />

        {/* LEFT PAGE (clicking ANYWHERE on left half goes to previous page!) */}
        <mesh
          ref={leftBaseMeshRef}
          name="book-left-page"
          position={[-1.45, 0.165, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[2.84, 3.82, 1]}
          geometry={planeGeo}
          material={mats.endpaper}
          onPointerOver={(e) => { e.stopPropagation(); handleCursor(true); }}
          onPointerOut={() => handleCursor(false)}
          onPointerDown={handleBookPointerDown}
          onPointerMove={handleBookPointerMove}
          onPointerUp={(e) => handleBookPointerUp(e, 'left')}
        />

        {/* RIGHT PAGE (clicking ANYWHERE on right half goes to next page!) */}
        <mesh
          name="book-right-page"
          position={[1.45, 0.165, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[2.84, 3.82, 1]}
          geometry={planeGeo}
          material={mats.paperRight}
          onPointerOver={(e) => { e.stopPropagation(); handleCursor(true); }}
          onPointerOut={() => handleCursor(false)}
          onPointerDown={handleBookPointerDown}
          onPointerMove={handleBookPointerMove}
          onPointerUp={(e) => handleBookPointerUp(e, 'right')}
        />

        <mesh ref={pageShadowRef} visible={false} position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.4, 3.84, 1]} geometry={planeGeo} material={mats.pageShadow} />
        <mesh ref={turningPageMeshRef} visible={false} position={[0, 0.19, 0]} geometry={turningPageGeo} material={mats.turningPaper} />

        {/* Hinged red hardbound front cover (inner endpaper renders left page when open; clicks route left/right!) */}
        <group
          ref={coverPivotRef}
          position={[0, 0.18, 0]}
          name="book-front-cover"
          onPointerOver={(e) => { e.stopPropagation(); handleCursor(true); }}
          onPointerOut={() => handleCursor(false)}
          onPointerDown={handleBookPointerDown}
          onPointerMove={handleBookPointerMove}
          onPointerUp={(e) => handleBookPointerUp(e)}
        >
          <mesh position={[1.49, 0.04, 0]} scale={[3.0, 0.08, 4.02]} geometry={boxGeo} material={mats.coverRed} />
          <mesh position={[1.49, 0.086, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.98, 4.0, 1]} geometry={planeGeo} material={mats.coverFront} />
          <mesh position={[1.45, -0.005, 0]} rotation={[Math.PI / 2, 0, Math.PI]} scale={[2.84, 3.82, 1]} geometry={planeGeo} material={mats.paperLeft} />
        </group>

        {/* ====== SHARED 3-DEPTH POP-UP RIG (clicks pass cleanly to Left/Right page turn!) ====== */}
        <group position={[0, 0.188, 0]} name="spread-popup-rig">
          <group
            ref={backRef}
            position={[0, 0, -1.28]}
            visible={false}
            onPointerDown={handleBookPointerDown}
            onPointerUp={(e) => handleBookPointerUp(e)}
          >
            <mesh position={[0, 1.32, 0]} scale={[5.2, 2.64, 1]} geometry={planeGeo} material={mats.layerBack} />
          </group>

          <group
            ref={midRef}
            position={[0, 0, -0.22]}
            visible={false}
            onPointerDown={handleBookPointerDown}
            onPointerUp={(e) => handleBookPointerUp(e)}
          >
            <mesh position={[0, 1.06, 0]} scale={[4.95, 2.12, 1]} geometry={planeGeo} material={mats.layerMid} />
            <mesh ref={bellRef} visible={false} position={[1.88, 1.06, 0.06]} scale={[0.42, 0.42, 1]} geometry={planeGeo} material={mats.bell} />
            <mesh ref={chimeRef} visible={false} position={[1.88, 1.04, 0.16]} geometry={ringGeo} material={mats.chime} />
            <group ref={s1FlagGroupRef} visible={false}>
              <mesh position={[-1.92, 1.48, 0.05]} scale={[0.045, 1.38, 0.045]} geometry={boxGeo} material={mats.coverRed} />
              <mesh ref={flagRef} position={[-1.66, 1.98, 0.06]} scale={[0.52, 0.28, 1]} geometry={planeGeo} material={mats.flag} />
            </group>
            <mesh ref={s2WinRef} visible={false} position={[0, 1.06, 0.04]} scale={[4.95, 2.12, 1]} geometry={planeGeo} material={mats.s2WinGlow} />
          </group>

          <group
            ref={frontRef}
            position={[0, 0, 0.88]}
            visible={false}
            onPointerDown={handleBookPointerDown}
            onPointerUp={(e) => handleBookPointerUp(e)}
          >
            <mesh position={[0, 0.84, 0]} scale={[4.85, 1.68, 1]} geometry={planeGeo} material={mats.layerFront} />
            <mesh ref={gradCapRef} visible={false} position={[0, 1.42, 0.08]} scale={[0.92, 0.58, 1]} geometry={planeGeo} material={mats.gradCap} />
          </group>

          {/* PULL TAB: strictly stops propagation so tapping/clicking NEVER turns the page! */}
          <group
            ref={pullTabRef}
            position={[3.12, 0.06, 0.52]}
            visible={false}
            name="spread-pull-tab"
            onPointerOver={(e) => { e.stopPropagation(); handleCursor(true); }}
            onPointerOut={() => handleCursor(false)}
            onPointerDown={(e) => {
              e.stopPropagation();
              bookAudioRef?.current?.unlock();
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              const curId = shownSpreadRef.current;
              if (curId === 's1' || curId === 's2' || curId === 's3') onPullTab(curId);
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1.38, 0.46, 1]} geometry={planeGeo} material={mats.pullTab} />
          </group>
        </group>

        {/* END SPREAD: Animated fountain pen */}
        <mesh ref={penMaskRef} visible={false} position={[1.45, 0.172, -0.35]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.1, 1.35, 1]} geometry={planeGeo} material={mats.penMask} />
        <mesh ref={penRef} visible={false} position={[0.6, 0.24, -0.35]} geometry={penGeo} material={mats.pen} />
      </group>
    </group>
  );
});
