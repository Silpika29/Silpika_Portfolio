import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { DioramaChapterId } from './chapters';
import { ArchipelagoRoadAndRider } from './ArchipelagoRoadAndRider';
import { GreyBlockIsland } from './GreyBlockIsland';
import { AboutDeskIsland } from './islands/AboutDeskIsland';
import type { AboutCardId } from './aboutTrainData';
import { ExperienceIsland } from './islands/ExperienceIsland';
import type { NarlInteractTarget } from './islands/NarlCc0Pad';
import type { BaInteractTarget } from './islands/BaCc0Pad';
import { ChaiStallIsland, type ChaiInteractTarget } from './islands/ChaiStallIsland';
import { HOME_SKY_PRESETS, HomeIsland, type HomeInteractTarget } from './islands/HomeIsland';
import { JourneyBookIsland } from './islands/JourneyBookIsland';
import type { BookSpreadId } from './journeyBookData';
import type { JourneyBookAudio } from './journeyBookAudio';
import { OffDutyGarageIsland } from './islands/OffDutyGarageIsland';
import { PROJECT_CITY_CENTER, ProjectCityIsland } from './islands/ProjectCityIsland';
import { SkillReactorIsland } from './islands/SkillReactorIsland';
import { EXPERIENCE_AREA_IDS, GATE_STOP_IDS, PROJECT_AREA_IDS } from './chapters';
import {
  EXPERIENCE_AREA_MOBILE_FRAMING,
  EXPERIENCE_GATE_WORLD,
  GATE_SCALE,
  ISLAND_STATIONS,
  PROJECT_AREA_MOBILE_FRAMING,
  PROJECTS_GATE_WORLD,
  SHARED_AREA_FOV_DESKTOP,
  SHARED_AREA_FOV_MOBILE_BASE,
  evaluateTimelineAtProgress,
} from './worldLayout';

export interface ScrollStateRef {
  /** Normalized scroll progress along the diorama track (0..1) */
  rawProgress: number;
  /** Single shared damped scroll progress (0..1, τ < 150ms) driving BOTH camera & bike */
  smoothedProgress: number;
  /** Derived strictly increasing bike road position (0..1) */
  smoothedRoadU: number;
  /** Active chapter index */
  activeIndex: number;
  /** Active chapter id */
  activeId: DioramaChapterId;
}

export interface ScreenRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

interface DioramaDebugInfo {
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  phase: 'park' | 'travel';
  parkStart: number;
  parkEnd: number;
  activeChapter: DioramaChapterId;
  activeIndex: number;
  mountedChapters: DioramaChapterId[];
  scrollProgress: number;
  roadU: number;
  splineU: number;
  panelAlpha: number;
  arrival: number;
  lampFactor: number;
  riseFactor: number;
  buttonsFactor: number;
  islandScreenPos: [number, number];
  archHeightPct: number;
  archLeftPx: number;
  archRightPx: number;
  boardTextHeightPx: number;
  bikeHeightPct: number;
  bikeRect: ScreenRect | null;
  cameraPos: [number, number, number];
  cameraLook: [number, number, number];
}

declare global {
  interface Window {
    __DIORAMA_DEBUG__?: DioramaDebugInfo;
  }
}

function InstancedStarfield({ isMobile }: { isMobile: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = isMobile ? 160 : 320;

  const geo = useMemo(() => new THREE.OctahedronGeometry(0.18, 0), []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#EFE6D2',
        transparent: true,
        opacity: 0.72,
      }),
    [],
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    // Deterministic seeded stars along the entire archipelago backdrop
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const r3 = s3 - Math.floor(s3);

      dummy.position.set(r1 * 260 - 30, r2 * 48 - 4, -55 + r3 * 36);
      const scale = 0.4 + r3 * 1.45;
      dummy.scale.setScalar(scale);
      dummy.rotation.set(r1 * Math.PI, r2 * Math.PI, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [count, geo, mat]);

  return <instancedMesh ref={meshRef} args={[geo, mat, count]} frustumCulled={false} />;
}

interface SceneRigProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  bikeTagRef: React.RefObject<HTMLDivElement | null>;
  panelWrapRef: React.RefObject<HTMLDivElement | null>;
  travelPillRef: React.RefObject<HTMLDivElement | null>;
  activeIndex: number;
  selectedSkills: string[];
  reactorPulse?: number;
  reactorReducedMotion?: boolean;
  onNarlInteract?: (target: NarlInteractTarget) => void;
  narlDishPulse?: number;
  narlAvatarWave?: number;
  narlHoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  narlHoveredTarget?: NarlInteractTarget | null;
  onNarlHoverChange?: (target: NarlInteractTarget | null) => void;
  onBaInteract?: (target: BaInteractTarget) => void;
  baTakeoffCount?: number;
  baRadarPulseCount?: number;
  baHoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  baHoveredTarget?: BaInteractTarget | null;
  onBaHoverChange?: (target: BaInteractTarget | null) => void;
  homeHousesLit?: boolean;
  homeGopuramGlow?: boolean;
  homeSkyPreset?: number;
  homeHoveredTarget?: HomeInteractTarget | null;
  homeHoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onHomeInteract?: (target: HomeInteractTarget) => void;
  onHomeHoverChange?: (target: HomeInteractTarget | null) => void;
  aboutFedCards?: AboutCardId[];
  aboutPulseCount?: number;
  aboutHoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onAboutFeedNext?: () => void;
  onAboutOpenPhoto?: (id: number) => void;
  journeySpread?: BookSpreadId;
  journeyReducedMotion?: boolean;
  journeyS1BellCount?: number;
  journeyS2WindowLit?: boolean;
  journeyS3CapCount?: number;
  journeyBookAudioRef?: React.MutableRefObject<JourneyBookAudio | null>;
  onJourneySetSpread?: (target: BookSpreadId) => void;
  onJourneyPullTab?: (id: 's1' | 's2' | 's3') => void;
  offDutyBikeColorHex?: string;
  offDutyHelmetColorHex?: string;
  offDutyEngineOn?: boolean;
  onOffDutyTapBike?: () => void;
  signalBurstCount?: number;
  onContactTapMailbox?: () => void;
  chaiSeated?: boolean;
  chaiPourCount?: number;
  chaiKettleCount?: number;
  chaiRadioOn?: boolean;
  chaiJarCount?: number;
  chaiDogCount?: number;
  chaiHornCount?: number;
  chaiDeliveredCount?: number;
  chaiReducedMotion?: boolean;
  chaiHoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onChaiInteract?: (target: ChaiInteractTarget) => void;
  postcardLaunched: boolean;
  inOrbitEnding: boolean;
  onActiveChapterChange: (index: number, id: DioramaChapterId) => void;
  onJourneyStopChange: (stopIdx: number) => void;
  isMobile: boolean;
  isModalOpen: boolean;
}

/**
 * Precompiles shaders for the entire mounted scene once behind the intro
 * so scrolling across any island or area triggers zero compilation hitch.
 */
function ShaderPrecompiler() {
  const { gl, scene, camera } = useThree();
  const compiledRef = useRef(false);
  useEffect(() => {
    if (compiledRef.current) return;
    compiledRef.current = true;
    const prevVisibility = new Map<THREE.Object3D, boolean>();
    scene.traverse((obj) => {
      if (!obj.visible) {
        prevVisibility.set(obj, false);
        obj.visible = true;
      }
    });
    try {
      gl.compile(scene, camera);
    } catch {
      // Safe no-op on stripped/software WebGL implementations
    }
    prevVisibility.forEach((wasVisible, obj) => {
      obj.visible = wasVisible;
    });
  }, [camera, gl, scene]);
  return null;
}

function SceneRig({
  scrollStateRef,
  bikeTagRef,
  panelWrapRef,
  travelPillRef,
  activeIndex,
  selectedSkills,
  reactorPulse = 0,
  reactorReducedMotion = false,
  onNarlInteract,
  narlDishPulse,
  narlAvatarWave,
  narlHoverLabelRef,
  narlHoveredTarget,
  onNarlHoverChange,
  onBaInteract,
  baTakeoffCount,
  baRadarPulseCount,
  baHoverLabelRef,
  baHoveredTarget,
  onBaHoverChange,
  homeHousesLit = true,
  homeGopuramGlow = false,
  homeSkyPreset = 0,
  homeHoveredTarget = null,
  homeHoverLabelRef,
  onHomeInteract,
  onHomeHoverChange,
  aboutFedCards = [],
  aboutPulseCount = 0,
  aboutHoverLabelRef,
  onAboutFeedNext,
  onAboutOpenPhoto,
  journeySpread = 'cover',
  journeyReducedMotion = false,
  journeyS1BellCount = 0,
  journeyS2WindowLit = false,
  journeyS3CapCount = 0,
  journeyBookAudioRef,
  onJourneySetSpread,
  onJourneyPullTab,
  offDutyBikeColorHex = '#46C93A',
  offDutyHelmetColorHex = '#EFE6D2',
  offDutyEngineOn = false,
  onOffDutyTapBike,
  chaiSeated = false,
  chaiPourCount = 0,
  chaiKettleCount = 0,
  chaiRadioOn = false,
  chaiJarCount = 0,
  chaiDogCount = 0,
  chaiHornCount = 0,
  chaiDeliveredCount = 0,
  chaiReducedMotion = false,
  chaiHoverLabelRef,
  onChaiInteract,
  inOrbitEnding,
  onActiveChapterChange,
  onJourneyStopChange,
  isMobile,
  isModalOpen,
}: SceneRigProps) {
  const { camera, gl, size } = useThree();
  const bgColorRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const skyTargetCol = useMemo(() => new THREE.Color('#15110F'), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const projTmp = useMemo(() => new THREE.Vector3(), []);
  const bikeMetricsRef = useRef<{ heightPct: number; rect: ScreenRect | null }>({
    heightPct: 0,
    rect: null,
  });
  const prevChapterRef = useRef<DioramaChapterId>('home');
  const prevJourneyStopRef = useRef(0);
  const journeyProgressRef = useRef(0);
  const gateRevealRef = useRef({ expGate: 1, projGate: 1 });
  const orbitBlendRef = useRef(0);
  const fpsAccum = useRef({ frames: 0, time: 0, fps: 60 });

  const activeSubId = useMemo(() => {
    const st = ISLAND_STATIONS[activeIndex];
    if (!st) return 'projects-overview';
    if (PROJECT_AREA_IDS.includes(st.id)) return st.id;
    return 'projects-overview';
  }, [activeIndex]);

  // ALL non-hub chapter islands remain mounted at all times (fixed positions, zero pop-in!)
  const allChapterStations = useMemo(() => {
    return ISLAND_STATIONS.filter(
      (st) =>
        st.id !== 'projects' &&
        !GATE_STOP_IDS.includes(st.id) &&
        !PROJECT_AREA_IDS.includes(st.id) &&
        !EXPERIENCE_AREA_IDS.includes(st.id),
    );
  }, []);

  const mountedIds = useMemo<DioramaChapterId[]>(
    () => [...allChapterStations.map((s) => s.id), 'experience', 'projects'],
    [allChapterStations],
  );

  // Sync camera immediately to start station on first mount
  useEffect(() => {
    const isPortrait = size.width / Math.max(1, size.height) < 0.9;
    evaluateTimelineAtProgress(scrollStateRef.current.smoothedProgress, isPortrait, targetPos, targetLook);
    camera.up.set(0, 1, 0);
    camera.position.copy(targetPos);
    camera.lookAt(targetLook);
  }, [camera, scrollStateRef, size.height, size.width, targetLook, targetPos]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // ONE SINGLE DAMPING (τ = 55.5ms, ~90% settled in 128ms < 150ms, frame-rate independent).
    // Pure function of smoothedProgress — same progress, same view, up or down, ZERO parallax!
    if (!isModalOpen) {
      scrollStateRef.current.smoothedProgress = THREE.MathUtils.damp(
        scrollStateRef.current.smoothedProgress,
        scrollStateRef.current.rawProgress,
        18.0,
        dt,
      );
    }
    const p = Math.max(0, Math.min(1, scrollStateRef.current.smoothedProgress));
    const isPortrait = size.width / Math.max(1, size.height) < 0.9;
    const timeline = evaluateTimelineAtProgress(p, isPortrait, targetPos, targetLook);
    const u = timeline.roadU;
    scrollStateRef.current.smoothedRoadU = u;

    // Smoothly pull camera up & back to orbit when ending is active on Contact
    const wantOrbit = inOrbitEnding && timeline.activeId === 'contact' ? 1 : 0;
    orbitBlendRef.current = THREE.MathUtils.damp(orbitBlendRef.current, wantOrbit, 2.8, dt);
    if (orbitBlendRef.current > 0.002) {
      const k = orbitBlendRef.current;
      targetPos.x += k * 0.8;
      targetPos.y += k * 6.4;
      targetPos.z += k * 14.5;
      targetLook.y += k * 1.4;
      targetLook.z -= k * 8.5;
    }

    // Identical camera every frame inside PARK — NO mouse parallax, NO roll!
    camera.up.set(0, 1, 0);
    camera.position.copy(targetPos);
    camera.lookAt(targetLook);

    // On portrait phones across ALL 5 Project City areas, smoothly blend FOV & vertical
    // frustum shift so every area sits cleanly in the top 55% at eye-level ~6° pitch
    // without backing behind any neighbouring area. Resets smoothly outside Project City.
    if (camera instanceof THREE.PerspectiveCamera) {
      let targetFov = isPortrait ? SHARED_AREA_FOV_MOBILE_BASE : SHARED_AREA_FOV_DESKTOP;
      let viewOffsetFrac = 0;
      if (isPortrait) {
        let maxBlend = 0;
        let weightedFov = SHARED_AREA_FOV_MOBILE_BASE;
        let weightedShift = 0;
        const portraitTargets: Array<{ id: DioramaChapterId; fov: number; viewOffsetFrac: number }> = [
          ...EXPERIENCE_AREA_IDS.map((areaId) => ({
            id: areaId,
            ...EXPERIENCE_AREA_MOBILE_FRAMING[areaId as keyof typeof EXPERIENCE_AREA_MOBILE_FRAMING],
          })),
          ...PROJECT_AREA_IDS.map((areaId) => ({
            id: areaId,
            ...PROJECT_AREA_MOBILE_FRAMING[areaId as keyof typeof PROJECT_AREA_MOBILE_FRAMING],
          })),
          { id: 'experience-gate', fov: 66, viewOffsetFrac: 0 },
          { id: 'projects-gate', fov: 66, viewOffsetFrac: 0 },
          { id: 'experience', fov: 72, viewOffsetFrac: 0.14 },
          { id: 'about', fov: 74, viewOffsetFrac: 0.22 },
          { id: 'journey', fov: 66, viewOffsetFrac: 0.22 },
          { id: 'skills', fov: 68, viewOffsetFrac: 0.25 },
          { id: 'off-duty', fov: 76, viewOffsetFrac: 0.22 },
          { id: 'contact', fov: 76, viewOffsetFrac: 0.28 },
        ];
        for (const pt of portraitTargets) {
          const st = ISLAND_STATIONS.find((s) => s.id === pt.id);
          if (!st) continue;
          const d = Math.abs(u - st.roadU);
          const span = 0.042;
          if (d < span) {
            const k = 1 - d / span;
            const blend = k * k * (3 - 2 * k);
            if (blend > maxBlend) {
              maxBlend = blend;
              weightedFov = SHARED_AREA_FOV_MOBILE_BASE + (pt.fov - SHARED_AREA_FOV_MOBILE_BASE) * blend;
              weightedShift = pt.viewOffsetFrac * blend;
            }
          }
        }
        targetFov = weightedFov;
        viewOffsetFrac = weightedShift;
      }
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
      if (isPortrait && viewOffsetFrac > 0.002) {
        const w = size.width;
        const h = size.height;
        camera.setViewOffset(w, h, 0, Math.round(h * viewOffsetFrac), w, h);
      } else if (camera.view && camera.view.enabled) {
        camera.clearViewOffset();
      }
    }

    // Phase 4: Panels ONLY visible during PARK, crisp 250ms fade, buttons clickable IMMEDIATELY!
    // During brief TRAVEL, show a compact route pill so the screen never looks empty.
    const isParked = timeline.phase === 'park';
    const panelEl = panelWrapRef.current;
    if (panelEl) {
      panelEl.style.opacity = isParked ? '1' : '0';
      panelEl.style.transform = isParked ? 'translate3d(0, 0, 0)' : 'translate3d(0, 10px, 0)';
      panelEl.style.setProperty('--arrival-buttons', isParked ? '1' : '0');
      panelEl.dataset.clickable = isParked ? 'true' : 'false';
      panelEl.dataset.phase = timeline.phase;
    }
    const pillEl = travelPillRef.current;
    if (pillEl) {
      pillEl.style.opacity = isParked ? '0' : '1';
      pillEl.style.transform = isParked
        ? 'translate(-50%, 8px)'
        : 'translate(-50%, 0)';
      pillEl.dataset.visible = isParked ? 'false' : 'true';
    }

    // Gate arrival sequence (Left lamp -> Right lamp -> Board glow over approach, reverses on scroll up!)
    const expGateSt = ISLAND_STATIONS.find((s) => s.id === 'experience-gate');
    if (expGateSt) {
      const start = expGateSt.parkStart - 0.022;
      const end = expGateSt.parkStart + 0.004;
      gateRevealRef.current.expGate = THREE.MathUtils.clamp((p - start) / Math.max(1e-5, end - start), 0, 1);
    }
    const projGateSt = ISLAND_STATIONS.find((s) => s.id === 'projects-gate');
    if (projGateSt) {
      const start = projGateSt.parkStart - 0.022;
      const end = projGateSt.parkStart + 0.004;
      gateRevealRef.current.projGate = THREE.MathUtils.clamp((p - start) / Math.max(1e-5, end - start), 0, 1);
    }

    // Track local scroll progress inside Journey's PARK window so camera stays
    // locked on the hill while the tiny bike rides stops 0 -> 2 and lights each lamp!
    const jStation = ISLAND_STATIONS.find((s) => s.id === 'journey');
    if (jStation) {
      const localT = Math.max(
        0,
        Math.min(1, (p - jStation.parkStart) / Math.max(1e-6, jStation.parkEnd - jStation.parkStart)),
      );
      journeyProgressRef.current = localT;
      if (timeline.activeId === 'journey') {
        const stopIdx = Math.min(2, Math.floor(localT * 3));
        if (stopIdx !== prevJourneyStopRef.current) {
          prevJourneyStopRef.current = stopIdx;
          onJourneyStopChange(stopIdx);
        }
      }
    }

    // Notify React ONLY when discrete chapter id changes (zero per-frame React state updates!)
    scrollStateRef.current.activeIndex = timeline.activeIndex;
    scrollStateRef.current.activeId = timeline.activeId;
    if (timeline.activeId !== prevChapterRef.current) {
      prevChapterRef.current = timeline.activeId;
      onActiveChapterChange(timeline.activeIndex, timeline.activeId);
    }

    // Project active island's world center onto viewport pixels for drift verification
    const activeStation = ISLAND_STATIONS[timeline.activeIndex];
    projTmp.set(activeStation.center[0], activeStation.center[1], activeStation.center[2]);
    projTmp.project(camera);
    const islX = Number(((projTmp.x * 0.5 + 0.5) * size.width).toFixed(2));
    const islY = Number(((-projTmp.y * 0.5 + 0.5) * size.height).toFixed(2));

    // Read-only exact gate arch & board text height telemetry when at either entrance gate
    let archHeightPct = 0;
    let archLeftPx = 0;
    let archRightPx = 0;
    let boardTextHeightPx = 0;
    if (timeline.activeId === 'experience-gate' || timeline.activeId === 'projects-gate') {
      const gw = timeline.activeId === 'experience-gate' ? EXPERIENCE_GATE_WORLD : PROJECTS_GATE_WORLD;
      const projectPx = (x: number, y: number, z: number): [number, number] => {
        projTmp.set(x, y, z).project(camera);
        return [(projTmp.x * 0.5 + 0.5) * size.width, (-projTmp.y * 0.5 + 0.5) * size.height];
      };
      const [, syBot] = projectPx(gw[0], gw[1], gw[2]);
      const [, syTop] = projectPx(gw[0], gw[1] + 6.86 * GATE_SCALE, gw[2]);
      const [sxL] = projectPx(gw[0] - 4.74 * GATE_SCALE, gw[1] + 3.0 * GATE_SCALE, gw[2]);
      const [sxR] = projectPx(gw[0] + 4.74 * GATE_SCALE, gw[1] + 3.0 * GATE_SCALE, gw[2]);
      const [, syBdBot] = projectPx(gw[0], gw[1] + 3.52 * GATE_SCALE, gw[2] + 0.82 * GATE_SCALE);
      const [, syBdTop] = projectPx(gw[0], gw[1] + 4.84 * GATE_SCALE, gw[2] + 0.82 * GATE_SCALE);
      const boardHpx = Math.abs(syBdBot - syBdTop);
      archHeightPct = Number((((syBot - syTop) / Math.max(1, size.height)) * 100).toFixed(2));
      archLeftPx = Number(sxL.toFixed(1));
      archRightPx = Number(sxR.toFixed(1));
      boardTextHeightPx = Number((boardHpx * 0.7).toFixed(1));
    }

    // Read-only telemetry for verification
    fpsAccum.current.frames += 1;
    fpsAccum.current.time += rawDelta;
    if (fpsAccum.current.time >= 0.4) {
      fpsAccum.current.fps = Math.round(fpsAccum.current.frames / fpsAccum.current.time);
      fpsAccum.current.frames = 0;
      fpsAccum.current.time = 0;
    }

    skyTargetCol.set(
      scrollStateRef.current.activeId === 'home'
        ? HOME_SKY_PRESETS[homeSkyPreset % HOME_SKY_PRESETS.length].bg
        : '#15110F',
    );
    if (bgColorRef.current) bgColorRef.current.lerp(skyTargetCol, Math.min(1, rawDelta * 4.5));
    if (fogRef.current) fogRef.current.color.lerp(skyTargetCol, Math.min(1, rawDelta * 4.5));

    window.__DIORAMA_DEBUG__ = {
      fps: fpsAccum.current.fps,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      phase: timeline.phase,
      parkStart: Number(timeline.parkStart.toFixed(5)),
      parkEnd: Number(timeline.parkEnd.toFixed(5)),
      activeChapter: timeline.activeId,
      activeIndex: timeline.activeIndex,
      mountedChapters: mountedIds,
      scrollProgress: Number(p.toFixed(5)),
      roadU: Number(u.toFixed(5)),
      splineU: Number(u.toFixed(5)),
      panelAlpha: Number(timeline.panelAlpha.toFixed(3)),
      arrival: Number(timeline.arrival.arrival.toFixed(3)),
      lampFactor: Number(timeline.arrival.lampFactor.toFixed(3)),
      riseFactor: Number(timeline.arrival.riseFactor.toFixed(3)),
      buttonsFactor: Number(timeline.arrival.buttonsFactor.toFixed(3)),
      islandScreenPos: [islX, islY],
      archHeightPct,
      archLeftPx,
      archRightPx,
      boardTextHeightPx,
      bikeHeightPct: bikeMetricsRef.current.heightPct,
      bikeRect: bikeMetricsRef.current.rect,
      cameraPos: [
        Number(camera.position.x.toFixed(2)),
        Number(camera.position.y.toFixed(2)),
        Number(camera.position.z.toFixed(2)),
      ],
      cameraLook: [
        Number(targetLook.x.toFixed(2)),
        Number(targetLook.y.toFixed(2)),
        Number(targetLook.z.toFixed(2)),
      ],
    };
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={['#15110F']} />
      <fog ref={fogRef} attach="fog" args={['#15110F', 58, 135]} />

      {/* Constant warm night miniature lighting — zero arrival dimming */}
      <hemisphereLight args={['#EFE6D2', '#443228', 1.45]} />
      <directionalLight position={[18, 28, 22]} intensity={1.75} color="#FFE09A" />
      <directionalLight position={[-14, 14, -18]} intensity={0.95} color="#5BB0A6" />

      <ShaderPrecompiler />
      <InstancedStarfield isMobile={isMobile} />
      <ArchipelagoRoadAndRider
        scrollStateRef={scrollStateRef}
        bikeTagRef={bikeTagRef}
        bikeMetricsRef={bikeMetricsRef}
        bikeColorHex={offDutyBikeColorHex}
        helmetColorHex={offDutyHelmetColorHex}
        isMobile={isMobile}
        isModalOpen={isModalOpen}
      />

      {/* Project City — ALWAYS mounted at fixed world position; ALL 5 areas stay visible */}
      <ProjectCityIsland
        position={PROJECT_CITY_CENTER}
        activeSubId={activeSubId}
        isMobile={isMobile}
        gateRevealRef={gateRevealRef}
      />

      {/* ALL chapter islands stay mounted at fixed world positions — zero rise, scale, dim, or pop-in! */}
      {allChapterStations.map((st) => {
        if (st.id === 'home') {
          return (
            <HomeIsland
              key={st.id}
              position={st.center}
              isActive={st.index === activeIndex}
              isMobile={isMobile}
              housesLit={homeHousesLit}
              gopuramGlowOn={homeGopuramGlow}
              skyPresetIndex={homeSkyPreset}
              hoveredTarget={homeHoveredTarget}
              hoverLabelRef={homeHoverLabelRef}
              onInteract={onHomeInteract}
              onHoverChange={onHomeHoverChange}
            />
          );
        }
        if (st.id === 'experience') {
          return (
            <ExperienceIsland
              key={st.id}
              position={st.center}
              isMobile={isMobile}
              gateRevealRef={gateRevealRef}
              onNarlInteract={onNarlInteract}
              narlDishPulse={narlDishPulse}
              narlAvatarWave={narlAvatarWave}
              narlHoverLabelRef={narlHoverLabelRef}
              narlHoveredTarget={narlHoveredTarget}
              onNarlHoverChange={onNarlHoverChange}
              onBaInteract={onBaInteract}
              baTakeoffCount={baTakeoffCount}
              baRadarPulseCount={baRadarPulseCount}
              baHoverLabelRef={baHoverLabelRef}
              baHoveredTarget={baHoveredTarget}
              onBaHoverChange={onBaHoverChange}
            />
          );
        }
        if (st.id === 'about') {
          return (
            <AboutDeskIsland
              key={st.id}
              position={st.center}
              isMobile={isMobile}
              isActive={st.index === activeIndex}
              fedCards={aboutFedCards}
              pulseCount={aboutPulseCount}
              hoverLabelRef={aboutHoverLabelRef}
              onFeedNext={onAboutFeedNext}
              onOpenPhoto={onAboutOpenPhoto}
            />
          );
        }
        if (st.id === 'journey') {
          return (
            <JourneyBookIsland
              key={st.id}
              position={st.center}
              isMobile={isMobile}
              isActive={st.index === activeIndex}
              spread={journeySpread}
              reducedMotion={journeyReducedMotion}
              s1BellCount={journeyS1BellCount}
              s2WindowLit={journeyS2WindowLit}
              s3CapCount={journeyS3CapCount}
              bookAudioRef={journeyBookAudioRef}
              onSetSpread={onJourneySetSpread ?? (() => {})}
              onPullTab={onJourneyPullTab ?? (() => {})}
            />
          );
        }
        if (st.id === 'skills') {
          return (
            <SkillReactorIsland
              key={st.id}
              position={st.center}
              isMobile={isMobile}
              isActive={st.index === activeIndex}
              selectedSkills={selectedSkills}
              reactionPulse={reactorPulse}
              reducedMotion={reactorReducedMotion}
            />
          );
        }
        if (st.id === 'off-duty') {
          return (
            <OffDutyGarageIsland
              key={st.id}
              position={st.center}
              isMobile={isMobile}
              isActive={st.index === activeIndex}
              bikeColorHex={offDutyBikeColorHex}
              helmetColorHex={offDutyHelmetColorHex}
              engineOn={offDutyEngineOn}
              onTapBike={onOffDutyTapBike ?? (() => {})}
            />
          );
        }
        if (st.id === 'contact') {
          return (
            <ChaiStallIsland
              key={st.id}
              position={st.center}
              isMobile={isMobile}
              isActive={st.index === activeIndex}
              reducedMotion={chaiReducedMotion}
              bikeColorHex={offDutyBikeColorHex}
              seated={chaiSeated}
              pourTriggerCount={chaiPourCount}
              kettlePulseCount={chaiKettleCount}
              radioOn={chaiRadioOn}
              jarPulseCount={chaiJarCount}
              dogWagCount={chaiDogCount}
              bikeHornCount={chaiHornCount}
              deliveredPulseCount={chaiDeliveredCount}
              inOrbitEnding={inOrbitEnding}
              hoverLabelRef={chaiHoverLabelRef}
              onInteract={onChaiInteract ?? (() => {})}
            />
          );
        }
        return (
          <GreyBlockIsland
            key={st.id}
            id={st.id}
            position={st.center}
            isActive={st.index === activeIndex}
          />
        );
      })}
    </>
  );
}

interface DioramaCanvasProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  bikeTagRef: React.RefObject<HTMLDivElement | null>;
  panelWrapRef: React.RefObject<HTMLDivElement | null>;
  travelPillRef: React.RefObject<HTMLDivElement | null>;
  activeIndex: number;
  selectedSkills: string[];
  reactorPulse?: number;
  reactorReducedMotion?: boolean;
  onNarlInteract?: (target: NarlInteractTarget) => void;
  narlDishPulse?: number;
  narlAvatarWave?: number;
  narlHoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  narlHoveredTarget?: NarlInteractTarget | null;
  onNarlHoverChange?: (target: NarlInteractTarget | null) => void;
  onBaInteract?: (target: BaInteractTarget) => void;
  baTakeoffCount?: number;
  baRadarPulseCount?: number;
  baHoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  baHoveredTarget?: BaInteractTarget | null;
  onBaHoverChange?: (target: BaInteractTarget | null) => void;
  homeHousesLit?: boolean;
  homeGopuramGlow?: boolean;
  homeSkyPreset?: number;
  homeHoveredTarget?: HomeInteractTarget | null;
  homeHoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onHomeInteract?: (target: HomeInteractTarget) => void;
  onHomeHoverChange?: (target: HomeInteractTarget | null) => void;
  aboutFedCards?: AboutCardId[];
  aboutPulseCount?: number;
  aboutHoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onAboutFeedNext?: () => void;
  onAboutOpenPhoto?: (id: number) => void;
  journeySpread?: BookSpreadId;
  journeyReducedMotion?: boolean;
  journeyS1BellCount?: number;
  journeyS2WindowLit?: boolean;
  journeyS3CapCount?: number;
  journeyBookAudioRef?: React.MutableRefObject<JourneyBookAudio | null>;
  onJourneySetSpread?: (target: BookSpreadId) => void;
  onJourneyPullTab?: (id: 's1' | 's2' | 's3') => void;
  offDutyBikeColorHex?: string;
  offDutyHelmetColorHex?: string;
  offDutyEngineOn?: boolean;
  onOffDutyTapBike?: () => void;
  chaiSeated?: boolean;
  chaiPourCount?: number;
  chaiKettleCount?: number;
  chaiRadioOn?: boolean;
  chaiJarCount?: number;
  chaiDogCount?: number;
  chaiHornCount?: number;
  chaiDeliveredCount?: number;
  chaiReducedMotion?: boolean;
  chaiHoverLabelRef?: React.RefObject<HTMLDivElement | null>;
  onChaiInteract?: (target: ChaiInteractTarget) => void;
  canvasInteractive?: boolean;
  postcardLaunched: boolean;
  inOrbitEnding: boolean;
  onActiveChapterChange: (index: number, id: DioramaChapterId) => void;
  onJourneyStopChange: (stopIdx: number) => void;
  isHidden: boolean;
  isModalOpen: boolean;
  isMobile: boolean;
  onContextLost: () => void;
}

export function DioramaCanvas({
  scrollStateRef,
  bikeTagRef,
  panelWrapRef,
  travelPillRef,
  activeIndex,
  selectedSkills,
  reactorPulse = 0,
  reactorReducedMotion = false,
  onNarlInteract,
  narlDishPulse,
  narlAvatarWave,
  narlHoverLabelRef,
  narlHoveredTarget,
  onNarlHoverChange,
  onBaInteract,
  baTakeoffCount,
  baRadarPulseCount,
  baHoverLabelRef,
  baHoveredTarget,
  onBaHoverChange,
  homeHousesLit,
  homeGopuramGlow,
  homeSkyPreset,
  homeHoveredTarget,
  homeHoverLabelRef,
  onHomeInteract,
  onHomeHoverChange,
  aboutFedCards,
  aboutPulseCount,
  aboutHoverLabelRef,
  onAboutFeedNext,
  onAboutOpenPhoto,
  journeySpread,
  journeyReducedMotion,
  journeyS1BellCount,
  journeyS2WindowLit,
  journeyS3CapCount,
  journeyBookAudioRef,
  onJourneySetSpread,
  onJourneyPullTab,
  offDutyBikeColorHex,
  offDutyHelmetColorHex,
  offDutyEngineOn,
  onOffDutyTapBike,
  chaiSeated,
  chaiPourCount,
  chaiKettleCount,
  chaiRadioOn,
  chaiJarCount,
  chaiDogCount,
  chaiHornCount,
  chaiDeliveredCount,
  chaiReducedMotion,
  chaiHoverLabelRef,
  onChaiInteract,
  canvasInteractive = false,
  postcardLaunched,
  inOrbitEnding,
  onActiveChapterChange,
  onJourneyStopChange,
  isHidden,
  isModalOpen,
  isMobile,
  onContextLost,
}: DioramaCanvasProps) {
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  return (
    <div
      data-diorama-canvas
      className={`fixed inset-0 z-0 ${canvasInteractive ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden="true"
    >
      <Canvas
        dpr={isMobile ? [1, 1.25] : [1, 1.5]}
        frameloop={isHidden ? 'never' : 'always'}
        camera={{ fov: isMobile ? 52 : 44, near: 0.25, far: 136, position: [0, 5.2, 16.5] }}
        gl={{
          antialias: !isMobile,
          powerPreference: 'high-performance',
          alpha: false,
          stencil: false,
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          const handleLost = (e: Event) => {
            e.preventDefault();
            // Ignore intentional disposal during unmount (e.g. toggling Quick View)
            if (isMountedRef.current && dom.isConnected) {
              onContextLost();
            }
          };
          dom.addEventListener('webglcontextlost', handleLost, { once: true });
        }}
      >
        <SceneRig
          scrollStateRef={scrollStateRef}
          bikeTagRef={bikeTagRef}
          panelWrapRef={panelWrapRef}
          travelPillRef={travelPillRef}
          activeIndex={activeIndex}
          selectedSkills={selectedSkills}
          reactorPulse={reactorPulse}
          reactorReducedMotion={reactorReducedMotion}
          onNarlInteract={onNarlInteract}
          narlDishPulse={narlDishPulse}
          narlAvatarWave={narlAvatarWave}
          narlHoverLabelRef={narlHoverLabelRef}
          narlHoveredTarget={narlHoveredTarget}
          onNarlHoverChange={onNarlHoverChange}
          onBaInteract={onBaInteract}
          baTakeoffCount={baTakeoffCount}
          baRadarPulseCount={baRadarPulseCount}
          baHoverLabelRef={baHoverLabelRef}
          baHoveredTarget={baHoveredTarget}
          onBaHoverChange={onBaHoverChange}
          homeHousesLit={homeHousesLit}
          homeGopuramGlow={homeGopuramGlow}
          homeSkyPreset={homeSkyPreset}
          homeHoveredTarget={homeHoveredTarget}
          homeHoverLabelRef={homeHoverLabelRef}
          onHomeInteract={onHomeInteract}
          onHomeHoverChange={onHomeHoverChange}
          aboutFedCards={aboutFedCards}
          aboutPulseCount={aboutPulseCount}
          aboutHoverLabelRef={aboutHoverLabelRef}
          onAboutFeedNext={onAboutFeedNext}
          onAboutOpenPhoto={onAboutOpenPhoto}
          journeySpread={journeySpread}
          journeyReducedMotion={journeyReducedMotion}
          journeyS1BellCount={journeyS1BellCount}
          journeyS2WindowLit={journeyS2WindowLit}
          journeyS3CapCount={journeyS3CapCount}
          journeyBookAudioRef={journeyBookAudioRef}
          onJourneySetSpread={onJourneySetSpread}
          onJourneyPullTab={onJourneyPullTab}
          offDutyBikeColorHex={offDutyBikeColorHex}
          offDutyHelmetColorHex={offDutyHelmetColorHex}
          offDutyEngineOn={offDutyEngineOn}
          onOffDutyTapBike={onOffDutyTapBike}
          chaiSeated={chaiSeated}
          chaiPourCount={chaiPourCount}
          chaiKettleCount={chaiKettleCount}
          chaiRadioOn={chaiRadioOn}
          chaiJarCount={chaiJarCount}
          chaiDogCount={chaiDogCount}
          chaiHornCount={chaiHornCount}
          chaiDeliveredCount={chaiDeliveredCount}
          chaiReducedMotion={chaiReducedMotion}
          chaiHoverLabelRef={chaiHoverLabelRef}
          onChaiInteract={onChaiInteract}
          postcardLaunched={postcardLaunched}
          inOrbitEnding={inOrbitEnding}
          onActiveChapterChange={onActiveChapterChange}
          onJourneyStopChange={onJourneyStopChange}
          isMobile={isMobile}
          isModalOpen={isModalOpen}
        />
      </Canvas>
    </div>
  );
}
