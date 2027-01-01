import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AnimatePresence, motion } from 'framer-motion';
import {
  instantiateSportBike,
  loadBikeGltf,
  subscribeBikeProgress,
  type LoadedBikeRig,
} from './bikeModelLoader';
import { buildProceduralHelmet, type ProceduralHelmetRig } from './buildProceduralHelmet';
import {
  BIKE_COLORS,
  BIKE_MODEL_CREDIT,
  HELMET_COLORS,
  type OffDutyStyle,
  getBikeHex,
  getHelmetHex,
} from './offDutyData';

interface OffDutyGarageModalProps {
  open: boolean;
  style: OffDutyStyle;
  engineOn: boolean;
  onClose: () => void;
  onToggleEngine: () => void;
  onHorn: () => void;
  onChangeBikeColor: (id: string) => void;
  onChangeHelmetColor: (id: string) => void;
  onStartRide: () => void;
}

export function OffDutyGarageModal({
  open,
  style,
  engineOn,
  onClose,
  onToggleEngine,
  onHorn,
  onChangeBikeColor,
  onChangeHelmetColor,
  onStartRide,
}: OffDutyGarageModalProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const bikeRigRef = useRef<LoadedBikeRig | null>(null);
  const helmetRigRef = useRef<ProceduralHelmetRig | null>(null);
  const engineOnRef = useRef(engineOn);
  const dragRef = useRef({ active: false, lastX: 0, yaw: -0.78, targetYaw: -0.78, vel: 0 });

  useEffect(() => {
    engineOnRef.current = engineOn;
  }, [engineOn]);

  // Live paint update without rebuilding WebGL scene
  useEffect(() => {
    const hex = getBikeHex(style.bikeColorId);
    bikeRigRef.current?.paintMaterials.forEach((m) => m.color.set(hex));
  }, [style.bikeColorId]);

  useEffect(() => {
    helmetRigRef.current?.setColor(getHelmetHex(style.helmetColorId));
  }, [style.helmetColorId]);

  // Escape closes showroom
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    setLoadError(null);
    setReady(false);
    const unsub = subscribeBikeProgress(setProgress);

    const width = Math.max(300, host.clientWidth);
    const height = Math.max(260, host.clientHeight);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141114');
    scene.fog = new THREE.Fog('#141114', 8, 20);

    // Environment reflections for clearcoat paint, chrome & glass visor!
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(0, 1.48, 3.65);
    camera.lookAt(0, 0.66, 0);

    // Warm studio / garage lighting
    scene.add(new THREE.HemisphereLight('#fff2d6', '#2a2220', 0.9));
    const key = new THREE.DirectionalLight('#ffecd0', 2.4);
    key.position.set(3.5, 5.2, 4.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#66d8cc', 1.2);
    rim.position.set(-4.0, 2.5, -3.5);
    scene.add(rim);
    const warmBack = new THREE.PointLight('#E8862E', 6, 9);
    warmBack.position.set(-2.0, 2.4, -2.0);
    scene.add(warmBack);

    // Showroom floor turntable disc + soft radial contact shadow
    const floorGeo = new THREE.CircleGeometry(2.6, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#221f22',
      roughness: 0.42,
      metalness: 0.25,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const ringGeo = new THREE.RingGeometry(2.15, 2.24, 56);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#F7C843', transparent: true, opacity: 0.48, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.004;
    scene.add(ring);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d')!;
    const sg = sctx.createRadialGradient(128, 128, 18, 128, 128, 118);
    sg.addColorStop(0, 'rgba(0,0,0,0.78)');
    sg.addColorStop(0.6, 'rgba(0,0,0,0.34)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(1.5, 2.8);
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.006;

    const turntable = new THREE.Group();
    turntable.rotation.y = dragRef.current.yaw;
    turntable.add(contactShadow);
    scene.add(turntable);

    // Subtle headlight cone visible when engine is on
    const beamGeo = new THREE.ConeGeometry(0.65, 2.6, 20, 1, true);
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 32;
    bCanvas.height = 128;
    const bctx = bCanvas.getContext('2d')!;
    const bg = bctx.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, 'rgba(255,246,200,0.68)');
    bg.addColorStop(1, 'rgba(255,246,200,0)');
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, 32, 128);
    const beamTex = new THREE.CanvasTexture(bCanvas);
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: '#ffe9a6',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.rotation.x = -Math.PI / 2;
    beamMesh.position.set(0, 0.88, 2.15);
    turntable.add(beamMesh);

    const bikeWrap = new THREE.Group();
    turntable.add(bikeWrap);

    // Load bike.glb + seat glossy procedural helmet
    loadBikeGltf()
      .then((gltf) => {
        if (disposed) return;
        const rig = instantiateSportBike(gltf, getBikeHex(style.bikeColorId));
        // Compute ground contact so tyres rest cleanly on y = 0
        const box = new THREE.Box3().setFromObject(rig.root);
        const center = box.getCenter(new THREE.Vector3());
        rig.root.position.set(-center.x, -box.min.y, -center.z);
        bikeWrap.add(rig.root);
        bikeRigRef.current = rig;

        // Place glossy full-face helmet + glass visor cleanly on the rider seat!
        const helmet = buildProceduralHelmet(getHelmetHex(style.helmetColorId));
        helmet.group.position.set(0, 0.83, -0.22);
        helmet.group.rotation.y = 0.35;
        helmet.group.rotation.z = -0.05;
        bikeWrap.add(helmet.group);
        helmetRigRef.current = helmet;

        setReady(true);
      })
      .catch((err: unknown) => {
        if (!disposed) setLoadError(err instanceof Error ? err.message : 'Failed to load bike.glb');
      });

    // Resize observer
    const onResize = () => {
      const w = Math.max(300, host.clientWidth);
      const h = Math.max(260, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Smooth turntable loop
    let rafId = 0;
    let lastTs = performance.now();
    const renderLoop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const d = dragRef.current;
      if (!d.active) {
        d.yaw += (d.targetYaw - d.yaw) * Math.min(1, dt * 8);
      }
      turntable.rotation.y = d.yaw;

      if (engineOnRef.current) {
        bikeWrap.position.y = Math.sin(ts * 0.065) * 0.004;
        bikeWrap.rotation.z = Math.sin(ts * 0.048) * 0.003;
        beamMat.opacity = 0.38 + Math.sin(ts * 0.02) * 0.04;
      } else {
        bikeWrap.position.y = 0;
        bikeWrap.rotation.z = 0;
        beamMat.opacity = 0;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);

    return () => {
      disposed = true;
      unsub();
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      bikeRigRef.current?.dispose();
      bikeRigRef.current = null;
      helmetRigRef.current?.dispose();
      helmetRigRef.current = null;
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      beamGeo.dispose();
      beamTex.dispose();
      beamMat.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = true;
    dragRef.current.lastX = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    dragRef.current.yaw += dx * 0.011;
    dragRef.current.targetYaw = dragRef.current.yaw;
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="garage-showroom-title"
          data-garage-modal
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[94] bg-[#100D0E]/92 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full h-full sm:h-[min(92vh,760px)] sm:max-w-[1060px] border-0 sm:border-2 border-[#EFE6D2]/28 bg-[#151214] text-[#EFE6D2] flex flex-col overflow-hidden shadow-2xl">
            {/* Header */}
            <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-[#EFE6D2]/15 bg-[#120F11]">
              <div>
                <p className="poster-eyebrow text-[11px] text-[#F7C843] m-0">
                  08 · Off duty · Showroom Garage
                </p>
                <h2
                  id="garage-showroom-title"
                  className="poster-display text-[22px] sm:text-[30px] leading-none m-0 text-[#EFE6D2]"
                >
                  Drag to rotate
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-garage-start-ride
                  onClick={() => {
                    onClose();
                    onStartRide();
                  }}
                  className="poster-btn-primary min-h-[44px] px-4 text-[13.5px] font-extrabold"
                >
                  Start ride
                </button>
                <button
                  type="button"
                  data-garage-close
                  onClick={onClose}
                  className="min-h-[44px] px-3.5 border border-[#EFE6D2]/35 bg-[#1C1718] hover:border-[#F7C843] text-[#EFE6D2] poster-body text-[13px] font-semibold cursor-pointer"
                >
                  Close (Esc)
                </button>
              </div>
            </header>

            {/* 3D Showroom Viewport */}
            <div
              ref={hostRef}
              data-garage-viewport
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="relative flex-1 min-h-[260px] cursor-grab active:cursor-grabbing touch-none select-none overflow-hidden"
            >
              {!ready && !loadError && (
                <div
                  data-garage-loader
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#141114]/92 px-6"
                >
                  <p className="poster-eyebrow text-[12px] text-[#F7C843] m-0">
                    Loading Sport Motorcycle · {progress}%
                  </p>
                  <div className="w-full max-w-[280px] h-2 bg-[#2B2524] overflow-hidden">
                    <div
                      data-garage-progress-bar
                      className="h-full bg-[#F7C843] transition-[width] duration-150"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
              {loadError && (
                <div className="absolute inset-0 z-10 flex items-center justify-center p-6 text-center text-[#F59A8B] poster-body text-[14px]">
                  {loadError}
                </div>
              )}
              <div className="pointer-events-none absolute bottom-3 left-3 px-2.5 py-1 bg-[#15110F]/80 border border-[#EFE6D2]/18 poster-body text-[11px] text-[#EFE6D2]/80">
                Drag left or right to rotate · Full-face helmet on seat
              </div>
            </div>

            {/* Bottom Controls + Paint / Helmet Swatches + CC BY 4.0 Credit */}
            <footer className="border-t border-[#EFE6D2]/15 bg-[#120F11] px-4 sm:px-6 py-3 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="poster-eyebrow text-[10px] text-[#EFE6D2]/70">Paint</span>
                    {BIKE_COLORS.map((c) => {
                      const active = style.bikeColorId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          data-garage-bike-color={c.id}
                          aria-pressed={active}
                          aria-label={`Bike paint ${c.label}`}
                          onClick={() => onChangeBikeColor(c.id)}
                          style={{ backgroundColor: c.hex }}
                          className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                            active ? 'border-[#EFE6D2] scale-110 ring-2 ring-[#F7C843]' : 'border-[#15110F]'
                          }`}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="poster-eyebrow text-[10px] text-[#EFE6D2]/70">Helmet</span>
                    {HELMET_COLORS.map((c) => {
                      const active = style.helmetColorId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          data-garage-helmet-color={c.id}
                          aria-pressed={active}
                          aria-label={`Helmet colour ${c.label}`}
                          onClick={() => onChangeHelmetColor(c.id)}
                          style={{ backgroundColor: c.hex }}
                          className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                            active ? 'border-[#F7C843] scale-110 ring-2 ring-[#F7C843]' : 'border-[#EFE6D2]/30'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-garage-engine-btn
                    onClick={onToggleEngine}
                    style={{
                      borderColor: engineOn ? '#46C93A' : '#EFE6D2',
                      backgroundColor: engineOn ? '#46C93A' : 'rgba(21,17,15,0.9)',
                      color: engineOn ? '#15110F' : '#EFE6D2',
                    }}
                    className="border-2 px-3.5 py-1.5 min-h-[42px] poster-body text-[13px] font-extrabold cursor-pointer"
                  >
                    {engineOn ? 'Engine on · Revving' : 'Start engine'}
                  </button>
                  <button
                    type="button"
                    data-garage-horn-btn
                    onClick={onHorn}
                    className="border border-[#F7C843] bg-[#F7C843]/15 hover:bg-[#F7C843] hover:text-[#15110F] text-[#F7C843] px-3.5 py-1.5 min-h-[42px] poster-body text-[13px] font-bold cursor-pointer"
                  >
                    Horn
                  </button>
                </div>
              </div>

              <p data-bike-credit className="m-0 poster-body text-[11px] text-[#EFE6D2]/60 leading-tight">
                3D model credit: {BIKE_MODEL_CREDIT}
              </p>
            </footer>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
