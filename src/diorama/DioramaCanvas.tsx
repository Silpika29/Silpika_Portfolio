import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { DioramaChapterId } from './chapters';
import { ArchipelagoRoadAndRider } from './ArchipelagoRoadAndRider';
import { GreyBlockIsland } from './GreyBlockIsland';
import { AboutDeskIsland } from './islands/AboutDeskIsland';
import { BritishAirwaysIsland } from './islands/BritishAirwaysIsland';
import { GroundStationIsland } from './islands/GroundStationIsland';
import { HomeIsland } from './islands/HomeIsland';
import { JourneyHillIsland } from './islands/JourneyHillIsland';
import { NarlIsland } from './islands/NarlIsland';
import { OffDutyNightRideIsland } from './islands/OffDutyNightRideIsland';
import { PROJECT_CITY_CENTER, ProjectCityIsland } from './islands/ProjectCityIsland';
import { SkillsWorkshopIsland } from './islands/SkillsWorkshopIsland';
import type { ToolboxId } from './skillsData';
import { PROJECT_AREA_IDS } from './chapters';
import {
  CAMERA_LOOK_CURVE,
  ISLAND_STATIONS,
  PROJECT_AREA_MOBILE_FRAMING,
  SHARED_AREA_FOV_DESKTOP,
  SHARED_AREA_FOV_MOBILE_BASE,
  computeIslandArrival,
  evaluateCameraAtRoadU,
  rideCurve,
  sampleRideStateFromRoadU,
} from './worldLayout';

export interface ScrollStateRef {
  /** Normalized scroll progress along the diorama track (0..1) */
  rawProgress: number;
  /** Single shared damped road position (0..1) used by BOTH bike AND camera */
  smoothedRoadU: number;
  /** Active chapter index (0..9) */
  activeIndex: number;
  /** Active chapter id */
  activeId: DioramaChapterId;
}

interface DioramaDebugInfo {
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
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

function SplinePathGuide() {
  const line = useMemo(() => {
    const pts = CAMERA_LOOK_CURVE.getPoints(160).map(
      (p) => new THREE.Vector3(p.x, p.y - 1.5, p.z + 2.0),
    );
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: '#E8862E',
      transparent: true,
      opacity: 0.22,
    });
    return new THREE.Line(geo, mat);
  }, []);

  useEffect(() => {
    return () => {
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    };
  }, [line]);

  return <primitive object={line} />;
}

interface SceneRigProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  bikeTagRef: React.RefObject<HTMLDivElement | null>;
  panelWrapRef: React.RefObject<HTMLDivElement | null>;
  activeIndex: number;
  activeJourneyStop: number;
  activeToolboxId: ToolboxId | null;
  onSelectToolbox: (id: ToolboxId) => void;
  postcardLaunched: boolean;
  inOrbitEnding: boolean;
  onActiveChapterChange: (index: number, id: DioramaChapterId) => void;
  onJourneyStopChange: (stopIdx: number) => void;
  isMobile: boolean;
  isModalOpen: boolean;
}

/**
 * Shared zero-re-render arrival animation wrapper used by EVERY island.
 * While riding: island sits slightly lower as a dim silhouette.
 * Within reach: model rises gently into place (riseFactor) tied strictly to rideCurve.
 */
function ArrivalIslandGroup({
  stationIndex,
  scrollStateRef,
  keepGroundFlush = false,
  children,
}: {
  stationIndex: number;
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  keepGroundFlush?: boolean;
  children: React.ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    if (keepGroundFlush) {
      g.position.y = 0;
      g.scale.setScalar(1);
      return;
    }
    const state = computeIslandArrival(scrollStateRef.current.smoothedRoadU, stationIndex);
    // Gentle vertical rise into resting position (-0.55 -> 0) and subtle scale settle
    g.position.y = -(1 - state.riseFactor) * 0.55;
    const s = 0.96 + state.riseFactor * 0.04;
    g.scale.setScalar(s);
  });
  return <group ref={groupRef}>{children}</group>;
}

function SceneRig({
  scrollStateRef,
  bikeTagRef,
  panelWrapRef,
  activeIndex,
  activeJourneyStop,
  activeToolboxId,
  onSelectToolbox,
  postcardLaunched,
  inOrbitEnding,
  onActiveChapterChange,
  onJourneyStopChange,
  isMobile,
  isModalOpen,
}: SceneRigProps) {
  const { camera, gl, size } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const parallaxOffset = useMemo(() => new THREE.Vector3(), []);
  const mouseRef = useRef({ x: 0, y: 0 });
  const prevChapterRef = useRef<DioramaChapterId>('home');
  const prevJourneyStopRef = useRef(0);
  const journeyProgressRef = useRef(0);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const orbitBlendRef = useRef(0);
  const fpsAccum = useRef({ frames: 0, time: 0, fps: 60 });

  // Gentle mouse parallax (max 3 degrees) on desktop
  useEffect(() => {
    if (isMobile) return;
    const onMove = (e: PointerEvent) => {
      mouseRef.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      mouseRef.current.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [isMobile]);

  const isCityActive = useMemo(() => {
    const cityIdx = activeIndex;
    const minCity = ISLAND_STATIONS.findIndex((s) => s.id === 'projects');
    const maxCity = ISLAND_STATIONS.findIndex((s) => s.id === 'saree-try-on');
    return cityIdx >= minCity - 1 && cityIdx <= maxCity + 1;
  }, [activeIndex]);

  const activeSubId = useMemo(() => {
    const st = ISLAND_STATIONS[activeIndex];
    if (!st) return 'projects-overview';
    if (PROJECT_AREA_IDS.includes(st.id)) return st.id;
    return 'projects-overview';
  }, [activeIndex]);

  const mountedStations = useMemo(() => {
    // Only mount active chapter + immediate neighbours (skip Project City sub-stations since one giant island renders them!)
    return ISLAND_STATIONS.filter((st) => {
      if (st.id === 'projects' || PROJECT_AREA_IDS.includes(st.id)) return false;
      return Math.abs(st.index - activeIndex) <= 1;
    });
  }, [activeIndex]);

  const mountedIds = useMemo(
    () => mountedStations.map((s) => s.id),
    [mountedStations],
  );

  // Sync camera immediately to start station on first mount
  useEffect(() => {
    const isPortrait = size.width / Math.max(1, size.height) < 0.9;
    evaluateCameraAtRoadU(scrollStateRef.current.smoothedRoadU, isPortrait, targetPos, targetLook);
    camera.up.set(0, 1, 0);
    camera.position.copy(targetPos);
    camera.lookAt(targetLook);
  }, [camera, scrollStateRef, size.height, size.width, targetLook, targetPos]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // ONE SINGLE SHARED DAMPING (τ = 62.5ms, ~86% settled in 125ms < 150ms, frame-rate independent).
    // Both the bike AND the camera read scrollStateRef.current.smoothedRoadU directly — zero drift!
    const targetRoadU = rideCurve(scrollStateRef.current.rawProgress);
    if (!isModalOpen) {
      scrollStateRef.current.smoothedRoadU = THREE.MathUtils.damp(
        scrollStateRef.current.smoothedRoadU,
        targetRoadU,
        16.0,
        dt,
      );
    }
    const u = Math.max(0, Math.min(1, scrollStateRef.current.smoothedRoadU));
    const rideState = sampleRideStateFromRoadU(u);

    const isPortrait = size.width / Math.max(1, size.height) < 0.9;
    evaluateCameraAtRoadU(u, isPortrait, targetPos, targetLook);

    if (!isPortrait) {
      // Gentle mouse parallax (max 3 degrees) on desktop
      const dist = targetPos.distanceTo(targetLook);
      const maxShift = Math.tan((3 * Math.PI) / 180) * dist * 0.85;
      parallaxOffset.set(mouseRef.current.x * maxShift, -mouseRef.current.y * maxShift * 0.65, 0);
      targetPos.add(parallaxOffset);
    }

    // Smoothly pull camera up & back to orbit when ending is active on Contact
    const wantOrbit = inOrbitEnding && rideState.activeId === 'contact' ? 1 : 0;
    orbitBlendRef.current = THREE.MathUtils.damp(orbitBlendRef.current, wantOrbit, 2.8, dt);
    if (orbitBlendRef.current > 0.002) {
      const k = orbitBlendRef.current;
      targetPos.x += k * 0.8;
      targetPos.y += k * 6.4;
      targetPos.z += k * 14.5;
      targetLook.y += k * 1.4;
      targetLook.z -= k * 8.5;
    }

    // Direct locked follow — NO second camera position lerp/damp, NO roll!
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
          ...PROJECT_AREA_IDS.map((areaId) => ({
            id: areaId,
            ...PROJECT_AREA_MOBILE_FRAMING[areaId as keyof typeof PROJECT_AREA_MOBILE_FRAMING],
          })),
          { id: 'ba', fov: 76, viewOffsetFrac: 0.22 },
          { id: 'about', fov: 74, viewOffsetFrac: 0.22 },
          { id: 'journey', fov: 76, viewOffsetFrac: 0.22 },
          { id: 'skills', fov: 76, viewOffsetFrac: 0.22 },
          { id: 'off-duty', fov: 76, viewOffsetFrac: 0.22 },
          { id: 'contact', fov: 76, viewOffsetFrac: 0.22 },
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

    // Unified staggered arrival reveal (zero React re-renders per frame!):
    //   1. Lamps & ambient warm up first (lampFactor)
    //   2. Model rises smoothly into resting height (riseFactor in ArrivalIslandGroup)
    //   3. Panel text fades & slides in (panelFactor)
    //   4. Action buttons appear last (buttonsFactor)
    const ar = rideState.arrival;
    if (hemiLightRef.current) hemiLightRef.current.intensity = 0.55 + ar.lampFactor * 0.9;
    if (keyLightRef.current) keyLightRef.current.intensity = 0.42 + ar.lampFactor * 1.33;
    if (rimLightRef.current) rimLightRef.current.intensity = 0.45 + ar.lampFactor * 0.5;

    const panelEl = panelWrapRef.current;
    if (panelEl) {
      panelEl.style.opacity = ar.panelFactor.toFixed(3);
      panelEl.style.transform = `translate3d(0, ${((1 - ar.panelFactor) * 18).toFixed(1)}px, 0)`;
      panelEl.style.setProperty('--arrival-buttons', ar.buttonsFactor.toFixed(3));
      panelEl.dataset.clickable = ar.buttonsFactor > 0.2 ? 'true' : 'false';
      panelEl.dataset.arrival = ar.arrival.toFixed(2);
    }

    // Track local scroll progress inside Journey's calm reading zone so camera stays
    // locked on the hill while the tiny bike rides stop 0 -> 4 and lights each lamp!
    const jStation = ISLAND_STATIONS.find((s) => s.id === 'journey');
    if (jStation) {
      const bandHalf = 0.022;
      const uStart = jStation.roadU - bandHalf;
      const uEnd = jStation.roadU + bandHalf;
      const localT = Math.max(0, Math.min(1, (u - uStart) / (uEnd - uStart)));
      journeyProgressRef.current = localT;
      if (rideState.activeId === 'journey') {
        const stopIdx = Math.min(2, Math.floor(localT * 3));
        if (stopIdx !== prevJourneyStopRef.current) {
          prevJourneyStopRef.current = stopIdx;
          onJourneyStopChange(stopIdx);
        }
      }
    }

    // Notify React ONLY when discrete chapter id changes (zero per-frame React state updates!)
    scrollStateRef.current.activeIndex = rideState.activeIndex;
    scrollStateRef.current.activeId = rideState.activeId;
    if (rideState.activeId !== prevChapterRef.current) {
      prevChapterRef.current = rideState.activeId;
      onActiveChapterChange(rideState.activeIndex, rideState.activeId);
    }

    // Read-only telemetry for verification
    fpsAccum.current.frames += 1;
    fpsAccum.current.time += rawDelta;
    if (fpsAccum.current.time >= 0.4) {
      fpsAccum.current.fps = Math.round(fpsAccum.current.frames / fpsAccum.current.time);
      fpsAccum.current.frames = 0;
      fpsAccum.current.time = 0;
    }

    window.__DIORAMA_DEBUG__ = {
      fps: fpsAccum.current.fps,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      activeChapter: rideState.activeId,
      activeIndex: rideState.activeIndex,
      mountedChapters: mountedIds,
      scrollProgress: Number(scrollStateRef.current.rawProgress.toFixed(4)),
      roadU: Number(u.toFixed(5)),
      splineU: Number(u.toFixed(5)),
      panelAlpha: Number(rideState.panelAlpha.toFixed(3)),
      arrival: Number(ar.arrival.toFixed(3)),
      lampFactor: Number(ar.lampFactor.toFixed(3)),
      riseFactor: Number(ar.riseFactor.toFixed(3)),
      buttonsFactor: Number(ar.buttonsFactor.toFixed(3)),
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
      <color attach="background" args={['#15110F']} />
      <fog attach="fog" args={['#15110F', 58, 135]} />

      {/* Warm night miniature lighting — dims to silhouette while riding, lights up on arrival */}
      <hemisphereLight ref={hemiLightRef} args={['#EFE6D2', '#443228', 1.45]} />
      <directionalLight ref={keyLightRef} position={[18, 28, 22]} intensity={1.75} color="#FFE09A" />
      <directionalLight ref={rimLightRef} position={[-14, 14, -18]} intensity={0.95} color="#5BB0A6" />

      <InstancedStarfield isMobile={isMobile} />
      <ArchipelagoRoadAndRider
        scrollStateRef={scrollStateRef}
        bikeTagRef={bikeTagRef}
        isMobile={isMobile}
        isModalOpen={isModalOpen}
      />
      {!isCityActive && <SplinePathGuide />}

      {/* Project City — ONE giant island holding all 5 project areas, sharing the arrival signal */}
      {isCityActive && (
        <ArrivalIslandGroup
          stationIndex={activeIndex}
          scrollStateRef={scrollStateRef}
          keepGroundFlush={activeSubId !== null}
        >
          <ProjectCityIsland
            position={PROJECT_CITY_CENTER}
            activeSubId={activeSubId}
            isMobile={isMobile}
          />
        </ArrivalIslandGroup>
      )}

      {/* Only mount active chapter + immediate neighbours, wrapped in unified ArrivalIslandGroup */}
      {mountedStations.map((st) => {
        const inner =
          st.id === 'home' ? (
            <HomeIsland position={st.center} isActive={st.index === activeIndex} isMobile={isMobile} />
          ) : st.id === 'narl' ? (
            <NarlIsland position={st.center} isMobile={isMobile} />
          ) : st.id === 'ba' ? (
            <BritishAirwaysIsland position={st.center} isMobile={isMobile} />
          ) : st.id === 'about' ? (
            <AboutDeskIsland position={st.center} isMobile={isMobile} />
          ) : st.id === 'journey' ? (
            <JourneyHillIsland
              position={st.center}
              isMobile={isMobile}
              activeStop={activeJourneyStop}
              journeyProgressRef={journeyProgressRef}
            />
          ) : st.id === 'skills' ? (
            <SkillsWorkshopIsland
              position={st.center}
              isMobile={isMobile}
              activeToolboxId={activeToolboxId}
              onSelectToolbox={onSelectToolbox}
            />
          ) : st.id === 'off-duty' ? (
            <OffDutyNightRideIsland position={st.center} isMobile={isMobile} />
          ) : st.id === 'contact' ? (
            <GroundStationIsland
              position={st.center}
              isMobile={isMobile}
              postcardLaunched={postcardLaunched}
              inOrbitEnding={inOrbitEnding}
            />
          ) : (
            <GreyBlockIsland id={st.id} position={st.center} isActive={st.index === activeIndex} />
          );
        return (
          <ArrivalIslandGroup key={st.id} stationIndex={st.index} scrollStateRef={scrollStateRef}>
            {inner}
          </ArrivalIslandGroup>
        );
      })}
    </>
  );
}

interface DioramaCanvasProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  bikeTagRef: React.RefObject<HTMLDivElement | null>;
  panelWrapRef: React.RefObject<HTMLDivElement | null>;
  activeIndex: number;
  activeJourneyStop: number;
  activeToolboxId: ToolboxId | null;
  onSelectToolbox: (id: ToolboxId) => void;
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
  activeIndex,
  activeJourneyStop,
  activeToolboxId,
  onSelectToolbox,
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
      className="fixed inset-0 z-0 pointer-events-none"
      aria-hidden="true"
    >
      <Canvas
        dpr={isMobile ? [1, 1.25] : [1, 1.5]}
        frameloop={isHidden ? 'never' : 'always'}
        camera={{ fov: isMobile ? 52 : 44, near: 0.25, far: 180, position: [0, 5.2, 16.5] }}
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
          activeIndex={activeIndex}
          activeJourneyStop={activeJourneyStop}
          activeToolboxId={activeToolboxId}
          onSelectToolbox={onSelectToolbox}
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
