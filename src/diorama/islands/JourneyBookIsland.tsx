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

function isClosedId(id: BookSpreadId): boolean {
  return id === 'cover' || id === 'closed-end';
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

/** Static desk & island props ONLY (NO book parts baked here so closed book is 100% single & centred!). */
function buildStaticDeskGeo(topGeo: THREE.BufferGeometry): THREE.BufferGeometry {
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

/** Merged vertex-colored red cover board + 2 outer gold corners + optional spine/ribbon! */
function buildBookHalfBoardGeo(side: 'left' | 'right'): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const sign = side === 'right' ? 1 : -1;
  const board = new THREE.BoxGeometry(3.04, 0.08, 4.14);
  board.translate(sign * 1.52, -0.04, 0);
  parts.push(colorize(board, '#6B1916'));

  [-1.94, 1.94].forEach((cz) => {
    const c = new THREE.BoxGeometry(0.32, 0.1, 0.32);
    c.translate(sign * 2.94, -0.02, cz);
    parts.push(colorize(c, '#E8BE42'));
  });

  if (side === 'right') {
    const spine = new THREE.BoxGeometry(0.24, 0.28, 4.18);
    spine.translate(-0.08, 0.08, 0);
    parts.push(colorize(spine, '#50100E'));
    const rib = new THREE.BoxGeometry(0.22, 0.03, 0.82);
    rib.rotateX(0.08);
    rib.rotateY(0.14);
    rib.translate(1.45, -0.02, 2.34);
    parts.push(colorize(rib, '#B82C26'));
    const tip = new THREE.BoxGeometry(0.24, 0.03, 0.14);
    tip.rotateX(0.14);
    tip.rotateY(0.14);
    tip.translate(1.52, -0.05, 2.74);
    parts.push(colorize(tip, '#E8BE42'));
  }

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Merged top cover board + 4 gold corners (all 4 corners shine on closed book!). */
function buildFrontCoverGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const board = new THREE.BoxGeometry(3.02, 0.08, 4.08);
  board.translate(1.51, 0.04, 0);
  parts.push(colorize(board, '#6B1916'));
  [
    [0.14, -1.9], [0.14, 1.9],
    [2.88, -1.9], [2.88, 1.9],
  ].forEach(([cx, cz]) => {
    const g = new THREE.BoxGeometry(0.28, 0.095, 0.28);
    g.translate(cx, 0.045, cz);
    parts.push(colorize(g, '#E8BE42'));
  });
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
  const staticDeskGeo = useMemo(() => buildStaticDeskGeo(baseGeo.topGeo), [baseGeo.topGeo]);
  const rightBoardGeo = useMemo(() => buildBookHalfBoardGeo('right'), []);
  const leftBoardGeo = useMemo(() => buildBookHalfBoardGeo('left'), []);
  const frontCoverGeo = useMemo(() => buildFrontCoverGeo(), []);
  const turningPageGeo = useMemo(() => buildSubdividedPageGeo(2.86, 3.84), []);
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
      vertexToon: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }),
      wood: new THREE.MeshToonMaterial({ map: woodTex, gradientMap: ramp }),
      coverFront: new THREE.MeshBasicMaterial({ map: coverTex }),
      coverRed: new THREE.MeshToonMaterial({ color: '#6B1916', gradientMap: ramp }),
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
    }),
    [coverTex, edgesTex, glowTex, paperTex.s1L, paperTex.s1R, ramp, strataTex, texS1, texS2.win, texS3.cap, woodTex],
  );

  // Pre-upload ALL textures to GPU once on mount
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
        // safe
      }
    });
  }, [coverTex, edgesTex, gl, paperTex, texS1, texS2, texS3, woodTex]);

  const shownSpreadRef = useRef<BookSpreadId>(spread);
  const targetSpreadRef = useRef<BookSpreadId>(spread);
  const queuedSpreadRef = useRef<BookSpreadId | null>(null);
  const stageRef = useRef<'idle' | 'fold' | 'curl' | 'rise'>('idle');
  const curlTRef = useRef(0);
  const curlDirRef = useRef<1 | -1>(1);
  const swappedInCurlRef = useRef(false);
  const riseStartedInCurlRef = useRef(false);
  const coverAmtRef = useRef(isClosedId(spread) ? 0 : 1);
  const popBackRef = useRef(isClosedId(spread) ? 0 : 1);
  const popMidRef = useRef(isClosedId(spread) ? 0 : 1);
  const popFrontRef = useRef(isClosedId(spread) ? 0 : 1);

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

  const bookRootRef = useRef<THREE.Group>(null);
  const leftSideGroupRef = useRef<THREE.Group>(null);
  const coverPivotRef = useRef<THREE.Group>(null);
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
  const lampGlowMeshRef = useRef<THREE.Mesh>(null);

  const applySpreadTextures = useCallback(
    (id: BookSpreadId) => {
      if (s1FlagGroupRef.current) s1FlagGroupRef.current.visible = id === 's1';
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

  const requestTurn = useCallback(
    (next: BookSpreadId) => {
      clickStartTsRef.current = performance.now();
      if (reducedMotion) {
        shownSpreadRef.current = next;
        targetSpreadRef.current = next;
        queuedSpreadRef.current = null;
        applySpreadTextures(next);
        const closed = isClosedId(next);
        coverAmtRef.current = closed ? 0 : 1;
        popBackRef.current = popMidRef.current = popFrontRef.current = closed ? 0 : 1;
        stageRef.current = 'idle';
        lastClickToStartMsRef.current = Math.round(performance.now() - clickStartTsRef.current);
        return;
      }
      if (stageRef.current !== 'idle') {
        queuedSpreadRef.current = next;
        return;
      }
      if (next === shownSpreadRef.current) return;
      targetSpreadRef.current = next;
      const from = shownSpreadRef.current;
      curlDirRef.current = BOOK_ORDER.indexOf(next) >= BOOK_ORDER.indexOf(from) ? 1 : -1;
      swappedInCurlRef.current = false;
      riseStartedInCurlRef.current = false;
      turnStartTsRef.current = performance.now();

      if (isClosedId(from) || isClosedId(next)) {
        bookAudioRef?.current?.playCover();
      } else {
        bookAudioRef?.current?.playSwish();
      }

      const hasPopNow = !isClosedId(from);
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
      staticDeskGeo.dispose();
      rightBoardGeo.dispose();
      leftBoardGeo.dispose();
      frontCoverGeo.dispose();
      turningPageGeo.dispose();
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
  }, [baseGeo, boxGeo, coverTex, edgesTex, frontCoverGeo, leftBoardGeo, mats, paperTex, planeGeo, rightBoardGeo, ringGeo, sphereGeo, staticDeskGeo, texS1, texS2, texS3, turningPageGeo, woodTex]);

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
      curlTRef.current = Math.min(1, curlTRef.current + dt / 0.56);
      if (isClosedId(tgt)) coverAmtRef.current = Math.max(0, 1 - curlTRef.current);
      else if (isClosedId(cur)) coverAmtRef.current = Math.min(1, curlTRef.current);
      else coverAmtRef.current = 1;

      if (!swappedInCurlRef.current && curlTRef.current >= 0.48) {
        swappedInCurlRef.current = true;
        shownSpreadRef.current = tgt;
        applySpreadTextures(tgt);
      }

      const tgtHasPop = !isClosedId(tgt);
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
        coverAmtRef.current = isClosedId(tgt) ? 0 : 1;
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

    if (stageRef.current === 'idle' && queuedSpreadRef.current !== null) {
      const queued = queuedSpreadRef.current;
      queuedSpreadRef.current = null;
      if (queued !== shownSpreadRef.current) requestTurn(queued);
    }

    const activeCur = shownSpreadRef.current;
    const activeHasPop = !isClosedId(activeCur);

    // 1. SINGLE centred closed book -> smoothly opens into TWO pages (spine joins cleanly!)
    const rawCoverU = Math.max(0, Math.min(1, coverAmtRef.current + (isClosedId(activeCur) ? dragPreviewRef.current : 0)));
    const openEase = easeInOutCubic(rawCoverU);

    if (bookRootRef.current) {
      bookRootRef.current.position.x = THREE.MathUtils.lerp(-1.5, 0.0, openEase);
    }
    if (coverPivotRef.current) {
      coverPivotRef.current.rotation.z = openEase * Math.PI;
    }
    if (leftSideGroupRef.current) {
      leftSideGroupRef.current.visible = openEase > 0.025;
      if (leftSideGroupRef.current.visible) {
        leftSideGroupRef.current.scale.x = Math.max(0.02, openEase);
      }
    }

    // 2. Subdivided curling page arch & shadow (only between open spreads!)
    const showCurl =
      (stageRef.current === 'curl' && !isClosedId(cur) && !isClosedId(tgt)) ||
      (activeHasPop && Math.abs(dragPreviewRef.current) > 0.02);
    if (turningPageMeshRef.current) {
      turningPageMeshRef.current.visible = showCurl;
      if (showCurl) {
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
      const shOpacity = showCurl ? Math.sin(shT * Math.PI) * 0.42 : 0;
      mats.pageShadow.opacity = shOpacity;
      pageShadowRef.current.visible = shOpacity > 0.01;
      if (pageShadowRef.current.visible) {
        const dirU = curlDirRef.current === 1 ? shT : 1 - shT;
        pageShadowRef.current.position.x = THREE.MathUtils.lerp(1.4, -1.2, easeInOutCubic(dirU));
      }
    }

    // 3. Three-depth pop-up hinges with overshoot
    const setPop = (ref: React.RefObject<THREE.Group | null>, amt: number) => {
      if (!ref.current) return;
      const e = reducedMotion ? amt : easeOutBack(amt);
      ref.current.rotation.x = (-Math.PI / 2) * (1 - e);
      ref.current.visible = activeHasPop && amt > 0.02;
    };
    setPop(backRef, popBackRef.current);
    setPop(midRef, popMidRef.current);
    setPop(frontRef, popFrontRef.current);

    // 4. Desk lamp color shift
    const spreadMeta = BOOK_SPREADS.find((s) => s.id === activeCur);
    targetLampCol.set(isClosedId(activeCur) ? '#FFC470' : spreadMeta?.lampColor ?? '#FFE7A8');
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
  });

  const handleCursor = (on: boolean) => {
    document.body.style.cursor = on && isActive ? 'pointer' : '';
  };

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

    const effective = queuedSpreadRef.current ?? targetSpreadRef.current;
    const baseIdx = BOOK_ORDER.indexOf(effective);

    if (Math.abs(dx) > 40) {
      if (dx < 0 && baseIdx < BOOK_ORDER.length - 1) onSetSpread(BOOK_ORDER[baseIdx + 1]);
      if (dx > 0 && baseIdx > 0) onSetSpread(BOOK_ORDER[baseIdx - 1]);
      return;
    }

    // Closed start or closed end: ANY click on the single book opens to S1!
    if (isClosedId(effective)) {
      onSetSpread('s1');
      return;
    }

    // Open book: right half -> next (closes at S3!); left half -> previous!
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
      <mesh geometry={staticDeskGeo} material={mats.vertexToon} />
      <mesh position={[0, 0.345, 0.1]} rotation={[-Math.PI / 2, 0, 0]} scale={[8.9, 5.7, 1]} geometry={planeGeo} material={mats.wood} />
      <mesh position={[-2.52, 1.76, -1.22]} geometry={sphereGeo} material={mats.lampBulb} />
      <mesh ref={lampGlowMeshRef} position={[-1.4, 0.62, -0.35]} rotation={[-Math.PI / 2, 0, 0]} scale={[6.8, 5.4, 1]} geometry={planeGeo} material={mats.lampGlow} />

      {/* ====== SINGLE CLOSED BOOK (x=-1.5 centred) → SMOOTHLY OPENS INTO TWO PAGES (x=0 centred!) ====== */}
      <group ref={bookRootRef} position={[-1.5, 0.44, 0.1]} name="living-popup-book">
        {/* RIGHT HALF (always visible — spine sits at local x = 0) */}
        <mesh geometry={rightBoardGeo} material={mats.vertexToon} />
        <mesh position={[1.45, 0.08, 0]} scale={[2.86, 0.16, 3.84]} geometry={boxGeo} material={mats.pageEdges} />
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

        {/* LEFT HALF (STRICTLY HIDDEN while closed — smoothly unfolds from spine x = 0!) */}
        <group ref={leftSideGroupRef} visible={false} name="book-left-half">
          <mesh geometry={leftBoardGeo} material={mats.vertexToon} />
          <mesh position={[-1.45, 0.08, 0]} scale={[2.86, 0.16, 3.84]} geometry={boxGeo} material={mats.pageEdges} />
          <mesh
            name="book-left-page"
            position={[-1.45, 0.165, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[2.84, 3.82, 1]}
            geometry={planeGeo}
            material={mats.paperLeft}
            onPointerOver={(e) => { e.stopPropagation(); handleCursor(true); }}
            onPointerOut={() => handleCursor(false)}
            onPointerDown={handleBookPointerDown}
            onPointerMove={handleBookPointerMove}
            onPointerUp={(e) => handleBookPointerUp(e, 'left')}
          />
        </group>

        <mesh ref={pageShadowRef} visible={false} position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.4, 3.84, 1]} geometry={planeGeo} material={mats.pageShadow} />
        <mesh ref={turningPageMeshRef} visible={false} position={[0, 0.19, 0]} geometry={turningPageGeo} material={mats.turningPaper} />

        {/* HINGED DEEP RED FRONT COVER WITH ALL 4 GOLD CORNERS */}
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
          <mesh geometry={frontCoverGeo} material={mats.vertexToon} />
          <mesh position={[1.51, 0.088, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.92, 3.96, 1]} geometry={planeGeo} material={mats.coverFront} />
          <mesh position={[1.45, -0.005, 0]} rotation={[Math.PI / 2, 0, Math.PI]} scale={[2.84, 3.82, 1]} geometry={planeGeo} material={mats.paperLeft} />
        </group>

        {/* SHARED 3-DEPTH POP-UP RIG */}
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
      </group>
    </group>
  );
});
