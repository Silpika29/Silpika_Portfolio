import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { DioramaChapterId } from './chapters';
import { GreyBlockIsland } from './GreyBlockIsland';
import { HomeIsland } from './islands/HomeIsland';
import { MineMindsIsland } from './islands/MineMindsIsland';
import { NarlIsland } from './islands/NarlIsland';
import { RythuVaniIsland } from './islands/RythuVaniIsland';
import {
  CAMERA_LOOK_CURVE,
  CAMERA_POS_CURVE,
  ISLAND_STATIONS,
  buildBridgeSteppingStones,
  sampleScrollTimeline,
} from './worldLayout';

export interface ScrollStateRef {
  /** Normalized scroll progress along the diorama track (0..1) */
  rawProgress: number;
  /** Active chapter index (0..8) */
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
  splineU: number;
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

function InstancedBridges() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matrices = useMemo(() => buildBridgeSteppingStones(), []);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#3A322C',
      }),
    [],
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [matrices, geo, mat]);

  return <instancedMesh ref={meshRef} args={[geo, mat, matrices.length]} frustumCulled={false} />;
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
  activeIndex: number;
  onActiveChapterChange: (index: number, id: DioramaChapterId) => void;
  isMobile: boolean;
}

function SceneRig({
  scrollStateRef,
  activeIndex,
  onActiveChapterChange,
  isMobile,
}: SceneRigProps) {
  const { camera, gl, size } = useThree();
  const smoothedURef = useRef(0);
  const currentPosRef = useRef(new THREE.Vector3(...ISLAND_STATIONS[0].camPos));
  const currentLookRef = useRef(new THREE.Vector3(...ISLAND_STATIONS[0].lookAt));
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const parallaxOffset = useMemo(() => new THREE.Vector3(), []);
  const mouseRef = useRef({ x: 0, y: 0 });
  const prevChapterRef = useRef<DioramaChapterId>('home');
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

  const mountedStations = useMemo(() => {
    // Only mount active chapter + immediate neighbours (max 3 islands mounted)
    return ISLAND_STATIONS.filter((st) => Math.abs(st.index - activeIndex) <= 1);
  }, [activeIndex]);

  const mountedIds = useMemo(
    () => mountedStations.map((s) => s.id),
    [mountedStations],
  );

  // Sync camera immediately to start station on first mount
  useEffect(() => {
    camera.position.copy(currentPosRef.current);
    camera.lookAt(currentLookRef.current);
  }, [camera]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const sample = sampleScrollTimeline(scrollStateRef.current.rawProgress);

    // Damped spline parameter — smooth forward and identical reverse on scroll up
    smoothedURef.current = THREE.MathUtils.damp(smoothedURef.current, sample.u, 8.5, dt);
    const u = Math.max(0, Math.min(1, smoothedURef.current));

    CAMERA_POS_CURVE.getPointAt(u, targetPos);
    CAMERA_LOOK_CURVE.getPointAt(u, targetLook);

    // Portrait phone framing: center horizontally, pull back, and lift island into top 55%
    const aspect = size.width / Math.max(1, size.height);
    const station = ISLAND_STATIONS[sample.activeIndex];
    if (aspect < 0.9) {
      if (station && (station.id === 'home' || station.id === 'narl')) {
        targetLook.x = station.center[0];
        targetLook.y = station.center[1] + 0.1;
        targetPos.x = station.center[0];
      } else if (station && station.id === 'projects') {
        targetLook.x = station.center[0] - 12.0;
        targetLook.y = station.center[1] + 2.1;
        targetPos.x = station.center[0] - 12.0;
        targetPos.z = station.center[2] + 15.8;
      } else if (station && station.id === 'rythuvani') {
        targetLook.x = station.center[0];
        targetLook.y = station.center[1] + 0.85;
        targetPos.x = station.center[0];
        targetPos.z = station.center[2] + 15.8;
      }
      const pull = Math.min(2.0, 0.96 / Math.max(0.42, aspect));
      const offset = targetPos.clone().sub(targetLook).multiplyScalar(pull * 0.92);
      targetPos.copy(targetLook).add(offset);
      targetPos.y += 1.4;
      // Lowering look target shifts the island higher into the top 55% above bottom text
      targetLook.y -= 2.25;
    } else {
      // Eliminate CatmullRom overshoot while resting on Mine Minds or RythuVani (right 65%)
      if (station && station.id === 'projects' && sample.chapterLocalProgress >= 0 && sample.chapterLocalProgress <= 1) {
        const mineX = station.center[0] - 12.0; // world x = 66
        targetPos.set(mineX - 3.6, station.center[1] + 4.4, station.center[2] + 16.5);
        targetLook.set(mineX - 3.2, station.center[1] + 2.35, station.center[2]);
      } else if (station && station.id === 'rythuvani' && sample.chapterLocalProgress >= 0 && sample.chapterLocalProgress <= 1) {
        targetPos.set(station.center[0] - 3.4, station.center[1] + 4.9, station.center[2] + 16.0);
        targetLook.set(station.center[0] - 2.9, station.center[1] + 1.35, station.center[2]);
      }

      // Max 3-degree gentle mouse parallax (~tan(3 deg) = 0.0524 * distance)
      const dist = targetPos.distanceTo(targetLook);
      const maxShift = Math.tan((3 * Math.PI) / 180) * dist * 0.85;
      parallaxOffset.set(mouseRef.current.x * maxShift, -mouseRef.current.y * maxShift * 0.65, 0);
      targetPos.add(parallaxOffset);
    }

    currentPosRef.current.lerp(targetPos, 1 - Math.exp(-11.0 * dt));
    currentLookRef.current.lerp(targetLook, 1 - Math.exp(-11.0 * dt));

    camera.position.copy(currentPosRef.current);
    camera.lookAt(currentLookRef.current);

    // Notify React ONLY when discrete chapter id changes (zero per-frame React state updates!)
    scrollStateRef.current.activeIndex = sample.activeIndex;
    scrollStateRef.current.activeId = sample.activeId;
    if (sample.activeId !== prevChapterRef.current) {
      prevChapterRef.current = sample.activeId;
      onActiveChapterChange(sample.activeIndex, sample.activeId);
    }

    // Read-only telemetry for Phase A verification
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
      activeChapter: sample.activeId,
      activeIndex: sample.activeIndex,
      mountedChapters: mountedIds,
      scrollProgress: Number(scrollStateRef.current.rawProgress.toFixed(4)),
      splineU: Number(u.toFixed(4)),
      cameraPos: [
        Number(camera.position.x.toFixed(2)),
        Number(camera.position.y.toFixed(2)),
        Number(camera.position.z.toFixed(2)),
      ],
      cameraLook: [
        Number(currentLookRef.current.x.toFixed(2)),
        Number(currentLookRef.current.y.toFixed(2)),
        Number(currentLookRef.current.z.toFixed(2)),
      ],
    };
  });

  return (
    <>
      <color attach="background" args={['#15110F']} />
      <fog attach="fog" args={['#15110F', 34, 92]} />

      {/* Warm night miniature lighting */}
      <hemisphereLight args={['#EFE6D2', '#443228', 1.45]} />
      <directionalLight position={[18, 28, 22]} intensity={1.75} color="#FFE09A" />
      <directionalLight position={[-14, 14, -18]} intensity={0.95} color="#5BB0A6" />

      <InstancedStarfield isMobile={isMobile} />
      <InstancedBridges />
      <SplinePathGuide />

      {/* Only mount active chapter + immediate neighbours */}
      {mountedStations.map((st) => {
        if (st.id === 'home') {
          return (
            <HomeIsland
              key={st.id}
              position={st.center}
              isActive={st.index === activeIndex}
              isMobile={isMobile}
            />
          );
        }
        if (st.id === 'narl') {
          return (
            <NarlIsland
              key={st.id}
              position={st.center}
              isMobile={isMobile}
            />
          );
        }
        if (st.id === 'projects') {
          return (
            <group key={st.id}>
              <MineMindsIsland
                position={[st.center[0] - 12.0, st.center[1], st.center[2]]}
                isMobile={isMobile}
              />
              <GreyBlockIsland
                id={st.id}
                position={st.center}
                isActive={st.index === activeIndex}
              />
            </group>
          );
        }
        if (st.id === 'rythuvani') {
          return (
            <RythuVaniIsland
              key={st.id}
              position={st.center}
              isMobile={isMobile}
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
  activeIndex: number;
  onActiveChapterChange: (index: number, id: DioramaChapterId) => void;
  isHidden: boolean;
  isMobile: boolean;
  onContextLost: () => void;
}

export function DioramaCanvas({
  scrollStateRef,
  activeIndex,
  onActiveChapterChange,
  isHidden,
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
          activeIndex={activeIndex}
          onActiveChapterChange={onActiveChapterChange}
          isMobile={isMobile}
        />
      </Canvas>
    </div>
  );
}
