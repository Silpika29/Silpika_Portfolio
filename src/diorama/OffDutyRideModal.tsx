import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { DioramaChapterId } from './chapters';
import type { OffDutyAudio } from './offDutyAudio';
import { OFF_DUTY_BADGES } from './offDutyData';

interface OffDutyRideModalProps {
  open: boolean;
  bikeColorHex: string;
  audioRef: React.MutableRefObject<OffDutyAudio | null>;
  reducedMotion?: boolean;
  onClose: () => void;
  onJumpToChapter: (id: DioramaChapterId) => void;
}

interface RoadProp {
  s: number; // 0..Z1_LENGTH_M
  x: number; // -0.78..0.78 lateral road position
  kind: 'star' | 'pothole';
  hit: boolean;
}

interface BestRecord {
  stars: number;
  timeSec: number;
}

const BEST_KEY = 'portfolio:offDutyBestZ1';
const Z1_LENGTH_M = 280; // crisp ~12-15s Z1 Tirupati ride (Phase A preview)
const MAX_SPEED_KMH = 112;
const IDLE_COAST_KMH = 0;
const TOTAL_STARS = 6;
const TIRUPATI_BADGE = OFF_DUTY_BADGES[0];

function loadBestZ1(): BestRecord | null {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BestRecord>;
    if (typeof parsed.stars === 'number' && typeof parsed.timeSec === 'number') {
      return { stars: parsed.stars, timeSec: parsed.timeSec };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveBestZ1(next: BestRecord): BestRecord {
  const prev = loadBestZ1();
  const better =
    !prev ||
    next.stars > prev.stars ||
    (next.stars === prev.stars && next.timeSec < prev.timeSec);
  const keep = better ? next : prev;
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(keep));
  } catch {
    // ignore storage errors
  }
  return keep;
}

function buildZ1Props(): RoadProp[] {
  return [
    { s: 38, x: 0.0, kind: 'star', hit: false },
    { s: 68, x: -0.32, kind: 'pothole', hit: false },
    { s: 94, x: 0.24, kind: 'star', hit: false },
    { s: 132, x: -0.2, kind: 'star', hit: false },
    { s: 162, x: 0.34, kind: 'pothole', hit: false },
    { s: 188, x: 0.04, kind: 'star', hit: false },
    { s: 214, x: -0.26, kind: 'pothole', hit: false },
    { s: 236, x: -0.14, kind: 'star', hit: false },
    { s: 262, x: 0.08, kind: 'star', hit: false },
  ];
}

/** Smooth illustrative road curve + gentle ghat slope at world distance s. */
function roadCurveAt(s: number): number {
  return Math.sin(s * 0.019) * 0.72 + Math.sin(s * 0.041 + 0.8) * 0.34;
}
function roadSlopeAt(s: number): number {
  return Math.sin(s * 0.016) * 0.32;
}

function computeGear(speedKmh: number): number {
  if (speedKmh < 3) return 0; // N
  if (speedKmh < 24) return 1;
  if (speedKmh < 46) return 2;
  if (speedKmh < 68) return 3;
  if (speedKmh < 90) return 4;
  return 5;
}

export function OffDutyRideModal({
  open,
  bikeColorHex,
  audioRef,
  reducedMotion = false,
  onClose,
  onJumpToChapter,
}: OffDutyRideModalProps) {
  const [stars, setStars] = useState(0);
  const [badgeEarned, setBadgeEarned] = useState(false);
  const [badgeToast, setBadgeToast] = useState(false);
  const [slowFlash, setSlowFlash] = useState(false);
  const [finished, setFinished] = useState(false);
  const [finishTimeSec, setFinishTimeSec] = useState(0);
  const [best, setBest] = useState<BestRecord | null>(() => loadBestZ1());
  const [hornFlash, setHornFlash] = useState(false);
  const [throttleHeldUi, setThrottleHeldUi] = useState(false);
  const [brakeHeldUi, setBrakeHeldUi] = useState(false);

  // Direct DOM refs updated inside rAF — zero React re-renders per frame!
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cockpitRef = useRef<HTMLDivElement | null>(null);
  const speedTextRef = useRef<SVGTextElement | null>(null);
  const gearTextRef = useRef<SVGTextElement | null>(null);
  const needleRef = useRef<SVGGElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressPctRef = useRef<HTMLSpanElement | null>(null);
  const distTextRef = useRef<HTMLSpanElement | null>(null);

  // Simulation refs
  const simRef = useRef({
    s: 0,
    x: 0,
    speedKmh: 0,
    lean: 0,
    elapsed: 0,
    started: false,
    finished: false,
    badgeShown: false,
    stars: 0,
    props: buildZ1Props(),
    keys: {
      throttle: false,
      brake: false,
      left: false,
      right: false,
    },
    touchThrottle: false,
    touchBrake: false,
    dragSteer: 0,
    dragging: false,
    dragStartX: 0,
  });
  const badgeTimerRef = useRef<number | null>(null);
  const slowTimerRef = useRef<number | null>(null);

  const resetRide = useCallback(() => {
    if (badgeTimerRef.current !== null) {
      window.clearTimeout(badgeTimerRef.current);
      badgeTimerRef.current = null;
    }
    if (slowTimerRef.current !== null) {
      window.clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
    simRef.current = {
      s: 0,
      x: 0,
      speedKmh: 0,
      lean: 0,
      elapsed: 0,
      started: false,
      finished: false,
      badgeShown: false,
      stars: 0,
      props: buildZ1Props(),
      keys: { throttle: false, brake: false, left: false, right: false },
      touchThrottle: false,
      touchBrake: false,
      dragSteer: 0,
      dragging: false,
      dragStartX: 0,
    };
    setStars(0);
    setBadgeEarned(false);
    setBadgeToast(false);
    setSlowFlash(false);
    setFinished(false);
    setFinishTimeSec(0);
    setThrottleHeldUi(false);
    setBrakeHeldUi(false);
    if (progressBarRef.current) progressBarRef.current.style.width = '0%';
    if (progressPctRef.current) progressPctRef.current.textContent = '0%';
    if (distTextRef.current) distTextRef.current.textContent = `0 / ${Z1_LENGTH_M} m`;
    if (speedTextRef.current) speedTextRef.current.textContent = '0';
    if (gearTextRef.current) gearTextRef.current.textContent = 'N';
    if (needleRef.current) needleRef.current.setAttribute('transform', 'rotate(-120 56 52)');
  }, []);

  const triggerHorn = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playHorn();
    setHornFlash(true);
    window.setTimeout(() => setHornFlash(false), 220);
  }, [audioRef]);

  const handleClose = useCallback(() => {
    audioRef.current?.stopEngine();
    onClose();
  }, [audioRef, onClose]);

  useEffect(() => {
    if (open) {
      resetRide();
      setBest(loadBestZ1());
    } else {
      audioRef.current?.stopEngine();
    }
  }, [open, resetRide, audioRef]);

  // Stop engine sound whenever tab is hidden
  useEffect(() => {
    if (!open) return;
    const onVis = () => {
      if (document.hidden) {
        audioRef.current?.stopEngine();
        simRef.current.keys.throttle = false;
        simRef.current.touchThrottle = false;
        setThrottleHeldUi(false);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [open, audioRef]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (badgeTimerRef.current !== null) window.clearTimeout(badgeTimerRef.current);
      if (slowTimerRef.current !== null) window.clearTimeout(slowTimerRef.current);
      audioRef.current?.stopEngine();
    };
  }, [audioRef]);

  // Keyboard controls
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
        return;
      }
      if (reducedMotion) return;
      const k = simRef.current.keys;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (!k.throttle) {
          audioRef.current?.unlock();
          audioRef.current?.startEngine();
        }
        k.throttle = true;
        setThrottleHeldUi(true);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        k.brake = true;
        setBrakeHeldUi(true);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        k.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        k.right = true;
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        triggerHorn();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = simRef.current.keys;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        k.throttle = false;
        setThrottleHeldUi(false);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        k.brake = false;
        setBrakeHeldUi(false);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        k.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        k.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [open, reducedMotion, audioRef, handleClose, triggerHorn]);

  // First-person curved-road canvas loop (60fps, zero React state per frame!)
  useEffect(() => {
    if (!open || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(320, Math.round(rect.width * dpr));
      canvas.height = Math.max(200, Math.round(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const sim = simRef.current;

      const throttle = !sim.finished && (sim.keys.throttle || sim.touchThrottle);
      const brake = !sim.finished && (sim.keys.brake || sim.touchBrake);

      if (throttle && !sim.started) {
        sim.started = true;
      }

      if (!sim.finished) {
        if (throttle) {
          sim.speedKmh = Math.min(MAX_SPEED_KMH, sim.speedKmh + 58 * dt);
        } else if (brake) {
          sim.speedKmh = Math.max(0, sim.speedKmh - 115 * dt);
        } else {
          // Gentle coast down
          sim.speedKmh = Math.max(IDLE_COAST_KMH, sim.speedKmh - 26 * dt);
        }

        const speedMs = sim.speedKmh * 0.27;
        if (sim.started) {
          sim.elapsed += dt;
        }
        sim.s = Math.min(Z1_LENGTH_M, sim.s + speedMs * dt);

        // Steer input + gentle steering assist keeping the bike safely on the road
        let steerInput = 0;
        if (sim.keys.left) steerInput -= 1;
        if (sim.keys.right) steerInput += 1;
        if (sim.dragging) steerInput += sim.dragSteer;
        steerInput = Math.max(-1, Math.min(1, steerInput));

        const speedFactor = 0.25 + (sim.speedKmh / MAX_SPEED_KMH) * 0.75;
        sim.x += steerInput * 1.48 * speedFactor * dt;

        // Mild centrifugal drift + steering assist back toward asphalt centre
        const curveHere = roadCurveAt(sim.s);
        sim.x -= curveHere * (sim.speedKmh / MAX_SPEED_KMH) * 0.14 * dt;
        if (Math.abs(steerInput) < 0.05) {
          sim.x *= 1 - 1.15 * dt; // soft centering assist
        }
        // Keep strictly on road (no crashes / off-road death!)
        if (sim.x > 0.76) sim.x = 0.76;
        if (sim.x < -0.76) sim.x = -0.76;

        const targetLean = steerInput * 8.5 + curveHere * (sim.speedKmh / MAX_SPEED_KMH) * 2.2;
        sim.lean += (targetLean - sim.lean) * Math.min(1, dt * 8);

        // Check Z1 Tirupati badge milestone (at 20m into ride)
        if (!sim.badgeShown && sim.s >= 22) {
          sim.badgeShown = true;
          setBadgeEarned(true);
          setBadgeToast(true);
          audioRef.current?.playBadgeChime();
          badgeTimerRef.current = window.setTimeout(() => setBadgeToast(false), 3000);
        }

        // Check star pickups & slowing potholes
        for (const prop of sim.props) {
          if (prop.hit) continue;
          const ds = prop.s - sim.s;
          if (ds < 3.6 && ds > -1.4 && Math.abs(prop.x - sim.x) < 0.34) {
            prop.hit = true;
            if (prop.kind === 'star') {
              sim.stars += 1;
              setStars(sim.stars);
              audioRef.current?.playBadgeChime();
            } else {
              // Pothole ONLY slows the bike — zero crashes!
              sim.speedKmh = Math.max(18, sim.speedKmh * 0.46);
              setSlowFlash(true);
              if (slowTimerRef.current !== null) window.clearTimeout(slowTimerRef.current);
              slowTimerRef.current = window.setTimeout(() => setSlowFlash(false), 280);
            }
          }
        }

        // Engine & wind pitch
        const gear = computeGear(sim.speedKmh);
        audioRef.current?.updateEngine(sim.speedKmh / MAX_SPEED_KMH, gear);

        // Check end of Z1 Tirupati (Phase A finish!)
        if (sim.s >= Z1_LENGTH_M) {
          sim.finished = true;
          sim.speedKmh = 0;
          audioRef.current?.stopEngine();
          const finalTime = Number(Math.max(1, sim.elapsed).toFixed(1));
          setFinishTimeSec(finalTime);
          setFinished(true);
          const updatedBest = saveBestZ1({ stars: sim.stars, timeSec: finalTime });
          setBest(updatedBest);
        }
      } else {
        sim.lean *= 1 - 6 * dt;
      }

      // ---- Update DOM gauges directly (no React re-render!) ----
      const speedRound = Math.round(sim.speedKmh);
      const gear = computeGear(sim.speedKmh);
      if (speedTextRef.current) speedTextRef.current.textContent = String(speedRound);
      if (gearTextRef.current) gearTextRef.current.textContent = gear === 0 ? 'N' : String(gear);
      if (needleRef.current) {
        const deg = -120 + (sim.speedKmh / MAX_SPEED_KMH) * 240;
        needleRef.current.setAttribute('transform', `rotate(${deg.toFixed(1)} 56 52)`);
      }
      const pct = Math.min(100, Math.round((sim.s / Z1_LENGTH_M) * 100));
      if (progressBarRef.current) progressBarRef.current.style.width = `${pct}%`;
      if (progressPctRef.current) progressPctRef.current.textContent = `${pct}%`;
      if (distTextRef.current) distTextRef.current.textContent = `${Math.round(sim.s)} / ${Z1_LENGTH_M} m`;
      if (cockpitRef.current) {
        const zoom = 1 + (sim.speedKmh / MAX_SPEED_KMH) * 0.045;
        cockpitRef.current.style.transform = `translateX(-50%) rotate(${sim.lean.toFixed(2)}deg) scale(${zoom.toFixed(3)})`;
      }

      // ---- Render Z1 Tirupati Night Ghat Scene ----
      const W = canvas.width;
      const H = canvas.height;
      const speedNorm = sim.speedKmh / MAX_SPEED_KMH;
      const fovScale = 1.0 - speedNorm * 0.14; // mild dynamic FOV feel
      const horizonY = H * (0.43 + roadSlopeAt(sim.s) * 0.04);
      const cameraShiftX = roadCurveAt(sim.s) * W * 0.1;

      // Sky gradient (warm night indigo -> subtle saffron glow near horizon)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#0B0F1A');
      skyGrad.addColorStop(0.68, '#162033');
      skyGrad.addColorStop(1, '#2D2523');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, horizonY + 4);

      // Stars
      ctx.fillStyle = 'rgba(255, 244, 200, 0.78)';
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 197 + 41 - cameraShiftX * 0.18) % W + W) % W;
        const sy = (i * 73 + 19) % Math.max(20, horizonY * 0.72);
        const r = i % 5 === 0 ? 1.8 : 1.1;
        ctx.fillRect(sx, sy, r, r);
      }

      // Moon
      const moonX = W * 0.78 - cameraShiftX * 0.14;
      const moonY = horizonY * 0.34;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, W * 0.01, moonX, moonY, W * 0.14);
      moonGlow.addColorStop(0, 'rgba(255,244,200,0.45)');
      moonGlow.addColorStop(1, 'rgba(255,244,200,0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, W * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF4C8';
      ctx.beginPath();
      ctx.arc(moonX, moonY, Math.max(14, W * 0.032), 0, Math.PI * 2);
      ctx.fill();

      // Seven Hills silhouette (Tirupati!) with warm temple ridge lights
      const hillShift = -cameraShiftX * 0.32 - sim.x * W * 0.05;
      ctx.fillStyle = '#1B2D31';
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 8);
      const peaks = [
        [0.04, 0.62], [0.16, 0.38], [0.29, 0.56], [0.43, 0.28],
        [0.57, 0.42], [0.71, 0.22], [0.85, 0.48], [0.98, 0.35],
      ];
      for (const [px, py] of peaks) {
        ctx.lineTo(px * W + hillShift, horizonY - H * 0.2 * (1 - py));
      }
      ctx.lineTo(W + 40, horizonY + 8);
      ctx.closePath();
      ctx.fill();

      // 7-tier Gopuram firmly SEATED on the central far hill crest (behind closer ridge!)
      const gx = W * 0.43 + hillShift * 0.92;
      const gCrestY = horizonY - H * 0.2 * (1 - 0.28);
      const gw = Math.max(24, Math.min(W, H) * 0.058);
      const thBase = Math.max(5, Math.min(W, H) * 0.02);
      const gy = gCrestY + thBase * 1.4; // tucked firmly behind the closer ridge!
      const tierCount = 7;
      for (let t = 0; t < tierCount; t++) {
        const tw = gw * (1 - t * 0.095);
        const th = thBase;
        const ty = gy - t * (th * 0.9);
        ctx.fillStyle = t % 2 === 0 ? '#5F3A26' : '#8E532E';
        ctx.fillRect(gx - tw / 2, ty - th, tw, th);
        // Tiny warm temple lamps on each tier
        ctx.fillStyle = '#F7C843';
        ctx.fillRect(gx - tw * 0.34, ty - th * 0.58, 2.5, 2.5);
        ctx.fillRect(gx + tw * 0.34 - 2.5, ty - th * 0.58, 2.5, 2.5);
      }
      // Lit doorway
      ctx.fillStyle = '#FFE496';
      ctx.fillRect(gx - gw * 0.14, gy - thBase * 2.1, gw * 0.28, thBase * 2.1);
      // Gold top finials
      const topY = gy - tierCount * (thBase * 0.9);
      ctx.fillStyle = '#F7C843';
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.arc(gx + k * gw * 0.13, topY - 2, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Closer darker ridge overlapping the gopuram base so it NEVER floats!
      ctx.fillStyle = '#142024';
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 8);
      for (let i = 0; i <= 10; i++) {
        const px = (i / 10) * W;
        const py = horizonY - Math.sin(i * 1.1 + 0.5) * H * 0.055 - H * 0.03;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(W, horizonY + 8);
      ctx.closePath();
      ctx.fill();

      // Ground below horizon
      ctx.fillStyle = '#18211E';
      ctx.fillRect(0, horizonY, W, H - horizonY);

      // Perspective pseudo-3D curved road segments (bottom -> horizon)
      const segCount = 62;
      const roadHalfBottom = W * 0.44;
      const drawDist = 92;

      for (let i = segCount; i >= 1; i--) {
        const z0 = (i / segCount) * drawDist;
        const z1 = ((i - 1) / segCount) * drawDist;
        const p0 = Math.min(1, 1 / (1 + (z0 / 12) * fovScale));
        const p1 = Math.min(1, 1 / (1 + (z1 / 12) * fovScale));

        const y0 = horizonY + (H - horizonY) * p0;
        const y1 = horizonY + (H - horizonY) * p1;
        const s0 = sim.s + z0;
        const s1 = sim.s + z1;

        const cx0 = W * 0.5 + (roadCurveAt(s0) - roadCurveAt(sim.s)) * W * 0.24 * (1 - p0) - sim.x * roadHalfBottom * p0;
        const cx1 = W * 0.5 + (roadCurveAt(s1) - roadCurveAt(sim.s)) * W * 0.24 * (1 - p1) - sim.x * roadHalfBottom * p1;
        const hw0 = roadHalfBottom * p0;
        const hw1 = roadHalfBottom * p1;

        const band = Math.floor(s0 * 0.35) % 2 === 0;

        // Grass verge stripe
        ctx.fillStyle = band ? '#1C2B27' : '#162320';
        ctx.fillRect(0, y0, W, y1 - y0 + 1);

        // Asphalt surface
        ctx.fillStyle = band ? '#252229' : '#201D23';
        ctx.beginPath();
        ctx.moveTo(cx0 - hw0, y0);
        ctx.lineTo(cx0 + hw0, y0);
        ctx.lineTo(cx1 + hw1, y1 + 1);
        ctx.lineTo(cx1 - hw1, y1 + 1);
        ctx.closePath();
        ctx.fill();

        // Warm kerb edges (saffron/cream subtle dashes)
        ctx.strokeStyle = band ? '#E8862E' : '#EFE6D2';
        ctx.lineWidth = Math.max(1.5, 4.5 * p1);
        ctx.beginPath();
        ctx.moveTo(cx0 - hw0, y0);
        ctx.lineTo(cx1 - hw1, y1 + 1);
        ctx.moveTo(cx0 + hw0, y0);
        ctx.lineTo(cx1 + hw1, y1 + 1);
        ctx.stroke();

        // Rushing centre lane dash
        if (Math.floor(s0 * 0.32) % 2 === 0) {
          ctx.strokeStyle = 'rgba(239, 230, 210, 0.72)';
          ctx.lineWidth = Math.max(1.2, 4 * p1);
          ctx.beginPath();
          ctx.moveTo(cx0, y0);
          ctx.lineTo(cx1, y1 + 1);
          ctx.stroke();
        }

        // Roadside lamps / trees every 22m
        if (Math.floor(s0 / 22) !== Math.floor(s1 / 22)) {
          const lampSide = Math.floor(s0 / 22) % 2 === 0 ? -1 : 1;
          const lx = cx0 + lampSide * hw0 * 1.18;
          const lh = Math.max(10, H * 0.22 * p0);
          ctx.strokeStyle = '#33363A';
          ctx.lineWidth = Math.max(1.5, 4 * p0);
          ctx.beginPath();
          ctx.moveTo(lx, y0);
          ctx.lineTo(lx, y0 - lh);
          ctx.stroke();

          ctx.fillStyle = '#FFE08A';
          ctx.beginPath();
          ctx.arc(lx, y0 - lh, Math.max(2, 6 * p0), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Warm headlight illumination cone projected onto the asphalt
      const beamGrad = ctx.createRadialGradient(W * 0.5, H * 0.88, W * 0.02, W * 0.5, H * 0.66, W * 0.34);
      beamGrad.addColorStop(0, 'rgba(255, 240, 180, 0.28)');
      beamGrad.addColorStop(0.55, 'rgba(247, 200, 67, 0.12)');
      beamGrad.addColorStop(1, 'rgba(247, 200, 67, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(W * 0.34, H);
      ctx.lineTo(W * 0.18, horizonY + (H - horizonY) * 0.16);
      ctx.lineTo(W * 0.82, horizonY + (H - horizonY) * 0.16);
      ctx.lineTo(W * 0.66, H);
      ctx.closePath();
      ctx.fill();

      // Collectible Stars & Potholes (far -> near)
      const visibleProps = sim.props
        .filter((pr) => !pr.hit && pr.s > sim.s + 1.5 && pr.s < sim.s + drawDist)
        .sort((a, b) => b.s - a.s);

      for (const pr of visibleProps) {
        const z = pr.s - sim.s;
        const p = Math.min(1, 1 / (1 + (z / 12) * fovScale));
        const py = horizonY + (H - horizonY) * p;
        const cx = W * 0.5 + (roadCurveAt(pr.s) - roadCurveAt(sim.s)) * W * 0.24 * (1 - p) - sim.x * roadHalfBottom * p;
        const hw = roadHalfBottom * p;
        const px = cx + pr.x * hw;

        if (pr.kind === 'star') {
          const r = Math.max(6, 28 * p);
          const bob = Math.sin(ts * 0.006 + pr.s) * 6 * p;
          ctx.save();
          ctx.translate(px, py - r * 1.1 + bob);
          ctx.fillStyle = '#F7C843';
          ctx.strokeStyle = '#15110F';
          ctx.lineWidth = Math.max(1.5, 2.5 * p);
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const rad = i % 2 === 0 ? r : r * 0.45;
            const ang = (i * Math.PI) / 5 - Math.PI / 2;
            const sx = Math.cos(ang) * rad;
            const sy = Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          // Dark slowing pothole oval with subtle rim
          const rx = Math.max(8, 38 * p);
          const ry = Math.max(3, 12 * p);
          ctx.fillStyle = '#100E12';
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#6D655F';
          ctx.lineWidth = Math.max(1, 2.2 * p);
          ctx.stroke();
        }
      }

      // Subtle finish banner at Z1_LENGTH_M
      const finishZ = Z1_LENGTH_M - sim.s;
      if (finishZ > 2 && finishZ < drawDist) {
        const p = Math.min(1, 1 / (1 + (finishZ / 12) * fovScale));
        const py = horizonY + (H - horizonY) * p;
        const cx = W * 0.5 + (roadCurveAt(Z1_LENGTH_M) - roadCurveAt(sim.s)) * W * 0.24 * (1 - p) - sim.x * roadHalfBottom * p;
        const hw = roadHalfBottom * p;
        const archH = Math.max(18, H * 0.34 * p);
        ctx.strokeStyle = '#F7C843';
        ctx.lineWidth = Math.max(2, 6 * p);
        ctx.beginPath();
        ctx.moveTo(cx - hw, py);
        ctx.lineTo(cx - hw, py - archH);
        ctx.lineTo(cx + hw, py - archH);
        ctx.lineTo(cx + hw, py);
        ctx.stroke();
        ctx.fillStyle = '#15110F';
        ctx.fillRect(cx - hw * 0.72, py - archH - Math.max(10, 22 * p), hw * 1.44, Math.max(10, 22 * p));
        ctx.fillStyle = '#F7C843';
        ctx.font = `bold ${Math.max(8, Math.round(14 * p))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Z1 COMPLETE', cx, py - archH - Math.max(5, 11 * p));
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [open, reducedMotion, audioRef]);

  // Touch drag steering inside canvas arena
  const onPointerDownRoad = (e: React.PointerEvent<HTMLCanvasElement>) => {
    simRef.current.dragging = true;
    simRef.current.dragStartX = e.clientX;
    simRef.current.dragSteer = 0;
  };
  const onPointerMoveRoad = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!simRef.current.dragging) return;
    const dx = e.clientX - simRef.current.dragStartX;
    simRef.current.dragSteer = Math.max(-1, Math.min(1, dx / 70));
  };
  const onPointerUpRoad = () => {
    simRef.current.dragging = false;
    simRef.current.dragSteer = 0;
  };

  const setTouchThrottle = (held: boolean) => {
    if (held) {
      audioRef.current?.unlock();
      audioRef.current?.startEngine();
    }
    simRef.current.touchThrottle = held;
    setThrottleHeldUi(held);
  };
  const setTouchBrake = (held: boolean) => {
    simRef.current.touchBrake = held;
    setBrakeHeldUi(held);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="offduty-ride-title"
          data-offduty-modal
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[95] bg-[#0B0F1A] text-[#EFE6D2] flex flex-col overflow-hidden"
        >
          {/* Top HUD bar */}
          <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-[#15110F]/92 border-b border-[#EFE6D2]/15">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="poster-eyebrow text-[11px] sm:text-[12px] text-[#F7C843] whitespace-nowrap">
                  Z1 · Tirupati
                </span>
                <span className="poster-body text-[11px] text-[#EFE6D2]/60 truncate">
                  Illustrative route, not a real map.
                </span>
              </div>
              <h2
                id="offduty-ride-title"
                className="poster-display text-[20px] sm:text-[26px] leading-none m-0 text-[#EFE6D2]"
              >
                Night ride
              </h2>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="flex items-center gap-1.5 border border-[#F7C843]/45 bg-[#1B1613] px-2.5 py-1">
                <span className="text-[#F7C843] text-[15px]" aria-hidden="true">★</span>
                <span
                  data-offduty-stars
                  className="poster-display text-[18px] sm:text-[20px] leading-none text-[#F7C843] tabular-nums"
                >
                  {stars} / {TOTAL_STARS}
                </span>
              </div>
              <button
                type="button"
                data-offduty-horn-btn
                onClick={triggerHorn}
                className={`min-h-[42px] px-3 border poster-body text-[13px] font-bold cursor-pointer transition-colors ${
                  hornFlash
                    ? 'border-[#F7C843] bg-[#F7C843] text-[#15110F]'
                    : 'border-[#EFE6D2]/30 bg-[#1B1613] text-[#EFE6D2] hover:border-[#F7C843]'
                }`}
              >
                Horn (H)
              </button>
              <button
                type="button"
                data-offduty-close
                onClick={handleClose}
                className="min-h-[42px] px-3.5 border border-[#EFE6D2]/40 bg-[#1B1613] hover:border-[#F7C843] text-[#EFE6D2] poster-body text-[13px] font-semibold cursor-pointer"
              >
                Close (Esc)
              </button>
            </div>
          </header>

          {/* Route Progress Bar */}
          <div className="relative z-20 px-3 sm:px-5 py-1.5 bg-[#120F0D] border-b border-[#EFE6D2]/12 flex items-center gap-3">
            <span className="poster-eyebrow text-[10px] text-[#F7C843] whitespace-nowrap">
              Zone 1 of 5
            </span>
            <div className="flex-1 h-2 bg-[#2B2521] overflow-hidden">
              <div
                ref={progressBarRef}
                data-offduty-progress
                className="h-full bg-gradient-to-r from-[#E8862E] to-[#F7C843]"
                style={{ width: '0%' }}
              />
            </div>
            <span ref={distTextRef} className="poster-body text-[11px] text-[#EFE6D2]/75 tabular-nums whitespace-nowrap">
              0 / {Z1_LENGTH_M} m
            </span>
            <span ref={progressPctRef} className="poster-body text-[11px] font-bold text-[#F7C843] tabular-nums w-8 text-right">
              0%
            </span>
          </div>

          {/* Reduced-motion accessible alternative (shows all 5 lines without riding) */}
          {reducedMotion ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4 max-w-[680px] mx-auto">
              <p className="poster-body text-[15px] text-[#EFE6D2]/85 text-center m-0">
                Reduced motion is on, so here are the five route lines directly without animation:
              </p>
              <div className="w-full flex flex-col gap-2.5">
                {OFF_DUTY_BADGES.map((b) => (
                  <div key={b.id} className="border-l-4 border-[#F7C843] bg-[#181412] px-4 py-3">
                    <p className="poster-eyebrow text-[11px] text-[#F7C843] m-0">{b.label}</p>
                    <p className="poster-body text-[15px] text-[#EFE6D2] m-0 mt-0.5">{b.line}</p>
                  </div>
                ))}
              </div>
              <button type="button" onClick={handleClose} className="poster-btn-primary min-h-[52px] px-6">
                Back to garage
              </button>
            </div>
          ) : (
            /* Main First-Person Viewport */
            <div className="relative flex-1 min-h-0 overflow-hidden select-none">
              <canvas
                ref={canvasRef}
                data-offduty-canvas
                onPointerDown={onPointerDownRoad}
                onPointerMove={onPointerMoveRoad}
                onPointerUp={onPointerUpRoad}
                onPointerCancel={onPointerUpRoad}
                onPointerLeave={onPointerUpRoad}
                className="w-full h-full block touch-none cursor-ew-resize"
              />

              {/* Red subtle border vignette on pothole slowdown */}
              {slowFlash && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 border-[6px] border-[#E0452F]/75 bg-[#E0452F]/12"
                />
              )}

              {/* Tirupati Badge Toast (shows for 3s) */}
              <AnimatePresence>
                {badgeToast && (
                  <motion.div
                    data-offduty-badge-toast
                    initial={{ opacity: 0, y: -16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -16 }}
                    className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-30 w-[min(92vw,480px)] border-2 border-[#F7C843] bg-[#15110F]/94 px-4 py-3 shadow-2xl text-center"
                  >
                    <p className="poster-eyebrow text-[11px] text-[#F7C843] m-0">
                      Badge unlocked · {TIRUPATI_BADGE.label}
                    </p>
                    <p className="poster-body text-[14px] sm:text-[15px] text-[#EFE6D2] m-0 mt-1">
                      {TIRUPATI_BADGE.line}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* First-person Handlebar Cockpit (lifts above mobile pedal buttons so grips stay visible!) */}
              <div
                ref={cockpitRef}
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[72px] sm:bottom-0 left-1/2 z-10 w-[min(98vw,740px)] origin-bottom"
                style={{ transform: 'translateX(-50%)' }}
              >
                <svg viewBox="0 0 740 210" className="w-full h-auto block drop-shadow-[0_-6px_18px_rgba(0,0,0,0.65)]">
                  {/* Left & Right Mirrors */}
                  <path d="M185,112 L138,52 L112,50" stroke="#181718" strokeWidth="9" fill="none" strokeLinecap="round" />
                  <ellipse cx="94" cy="48" rx="42" ry="22" fill="#23262A" stroke="#15110F" strokeWidth="4" />
                  <ellipse cx="94" cy="48" rx="34" ry="15" fill="#1C2836" />
                  <path d="M555,112 L602,52 L628,50" stroke="#181718" strokeWidth="9" fill="none" strokeLinecap="round" />
                  <ellipse cx="646" cy="48" rx="42" ry="22" fill="#23262A" stroke="#15110F" strokeWidth="4" />
                  <ellipse cx="646" cy="48" rx="34" ry="15" fill="#1C2836" />

                  {/* Painted nose cowl / fairing (matches chosen bike colour!) */}
                  <path
                    d="M210,210 L248,118 Q370,74 492,118 L530,210 Z"
                    fill={bikeColorHex}
                    stroke="#15110F"
                    strokeWidth="5"
                  />
                  {/* Tinted windscreen */}
                  <path d="M276,108 Q370,28 464,108 Z" fill="rgba(160,210,225,0.22)" stroke="#EFE6D2" strokeWidth="2.5" />

                  {/* Handlebars & Grips */}
                  <path d="M72,158 L252,130" stroke="#2B2E32" strokeWidth="20" strokeLinecap="round" />
                  <path d="M668,158 L488,130" stroke="#2B2E32" strokeWidth="20" strokeLinecap="round" />

                  {/* Left & Right Riding Gloves */}
                  <path d="M48,186 Q56,128 112,124 Q146,128 156,162 L138,198 Z" fill="#24272A" stroke="#15110F" strokeWidth="4" />
                  <path d="M72,146 L132,142" stroke={bikeColorHex} strokeWidth="5" strokeLinecap="round" />
                  <path d="M692,186 Q684,128 628,124 Q594,128 584,162 L602,198 Z" fill="#24272A" stroke="#15110F" strokeWidth="4" />
                  <path d="M668,146 L608,142" stroke={bikeColorHex} strokeWidth="5" strokeLinecap="round" />

                  {/* Center Instrument Cluster Housing */}
                  <rect x="275" y="102" width="190" height="106" rx="18" fill="#141316" stroke="#42403C" strokeWidth="4" />

                  {/* Analog Speedometer Dial */}
                  <g transform="translate(292, 108)">
                    <circle cx="56" cy="52" r="44" fill="#1B191E" stroke="#EFE6D2" strokeWidth="2.5" />
                    {/* Speed tick arc */}
                    {Array.from({ length: 9 }).map((_, idx) => {
                      const a = ((-120 + idx * 30) * Math.PI) / 180;
                      const x1 = 56 + Math.sin(a) * 33;
                      const y1 = 52 - Math.cos(a) * 33;
                      const x2 = 56 + Math.sin(a) * 41;
                      const y2 = 52 - Math.cos(a) * 41;
                      return (
                        <line
                          key={idx}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={idx >= 7 ? '#E0452F' : '#EFE6D2'}
                          strokeWidth="2.5"
                        />
                      );
                    })}
                    {/* Rotating needle updated via ref */}
                    <g ref={needleRef} transform="rotate(-120 56 52)">
                      <line x1="56" y1="52" x2="56" y2="17" stroke="#F7C843" strokeWidth="3.5" strokeLinecap="round" />
                      <circle cx="56" cy="52" r="6" fill="#E8862E" stroke="#15110F" strokeWidth="2" />
                    </g>
                  </g>

                  {/* Recessed Digital Speed & Gear readout (SVG text = pixel-perfect at every viewport!) */}
                  <rect x="398" y="114" width="54" height="40" rx="6" fill="#0F1418" stroke="#F7C843" strokeWidth="1.8" />
                  <text
                    ref={speedTextRef}
                    data-offduty-speed
                    x="425"
                    y="137"
                    fill={slowFlash ? '#E0452F' : '#F7C843'}
                    fontSize="21"
                    fontWeight="bold"
                    fontFamily="Georgia, serif"
                    textAnchor="middle"
                  >
                    0
                  </text>
                  <text x="425" y="149" fill="#EFE6D2" opacity="0.78" fontSize="8" fontWeight="bold" textAnchor="middle">
                    KM/H
                  </text>
                  <rect x="398" y="160" width="54" height="38" rx="6" fill="#0F1418" stroke="#3E8C84" strokeWidth="1.8" />
                  <text x="425" y="172" fill="#3E8C84" fontSize="8" fontWeight="bold" textAnchor="middle">GEAR</text>
                  <text
                    ref={gearTextRef}
                    data-offduty-gear
                    x="425"
                    y="191"
                    fill="#EFE6D2"
                    fontSize="20"
                    fontWeight="bold"
                    fontFamily="Georgia, serif"
                    textAnchor="middle"
                  >
                    N
                  </text>
                </svg>
              </div>

              {/* Compact keyboard hint (desktop) */}
              <div className="hidden sm:flex pointer-events-none absolute top-3 left-3 z-20 items-center gap-2 px-2.5 py-1 bg-[#15110F]/80 border border-[#EFE6D2]/18 poster-body text-[11px] text-[#EFE6D2]/80">
                <span>W / ↑ / Space: Throttle</span>
                <span>·</span>
                <span>S / ↓: Brake</span>
                <span>·</span>
                <span>A / D / ← →: Steer</span>
              </div>

              {/* Large Touch & Mouse Pedal Controls (always reachable on phone & desktop!) */}
              {!finished && (
                <div className="absolute inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-4 z-20 flex items-end justify-between gap-3 pointer-events-none">
                  <button
                    type="button"
                    data-offduty-brake
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setTouchBrake(true);
                    }}
                    onPointerUp={() => setTouchBrake(false)}
                    onPointerLeave={() => setTouchBrake(false)}
                    onPointerCancel={() => setTouchBrake(false)}
                    className={`pointer-events-auto min-w-[104px] sm:min-w-[128px] min-h-[64px] sm:min-h-[68px] border-2 poster-display text-[17px] sm:text-[20px] tracking-wide cursor-pointer touch-none ${
                      brakeHeldUi
                        ? 'bg-[#E0452F] border-[#EFE6D2] text-[#EFE6D2]'
                        : 'bg-[#1B1613]/90 border-[#E0452F] text-[#F59A8B]'
                    }`}
                  >
                    Brake
                  </button>

                  <button
                    type="button"
                    data-offduty-throttle
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setTouchThrottle(true);
                    }}
                    onPointerUp={() => setTouchThrottle(false)}
                    onPointerLeave={() => setTouchThrottle(false)}
                    onPointerCancel={() => setTouchThrottle(false)}
                    className={`pointer-events-auto min-w-[118px] sm:min-w-[156px] min-h-[64px] sm:min-h-[68px] border-2 poster-display text-[17px] sm:text-[20px] tracking-wide cursor-pointer touch-none ${
                      throttleHeldUi
                        ? 'bg-[#46C93A] border-[#EFE6D2] text-[#15110F]'
                        : 'bg-[#F7C843] border-[#F7C843] text-[#15110F]'
                    }`}
                  >
                    {throttleHeldUi ? 'Go!' : 'Throttle'}
                  </button>
                </div>
              )}

              {/* Z1 Finish Card (Phase A) */}
              {finished && (
                <div
                  data-offduty-win-card
                  className="absolute inset-0 z-30 bg-[#15110F]/86 backdrop-blur-sm flex items-center justify-center p-4"
                >
                  <div className="w-full max-w-[500px] border-2 border-[#F7C843] bg-[#181412] p-5 sm:p-6 flex flex-col gap-3.5 text-center shadow-2xl">
                    <p className="poster-eyebrow text-[12px] text-[#F7C843] m-0">
                      Zone 1 complete · Tirupati
                    </p>
                    <h3 className="poster-display text-[32px] sm:text-[40px] leading-none m-0 text-[#EFE6D2]">
                      Ghat road cleared
                    </h3>
                    <div className="grid grid-cols-3 gap-2 border-y border-[#EFE6D2]/15 py-3">
                      <div>
                        <span className="block poster-eyebrow text-[10px] text-[#EFE6D2]/65">Badge</span>
                        <span className="block poster-body text-[15px] font-bold text-[#F7C843]">
                          {badgeEarned ? 'Tirupati ★' : 'Missed'}
                        </span>
                      </div>
                      <div>
                        <span className="block poster-eyebrow text-[10px] text-[#EFE6D2]/65">Stars</span>
                        <span className="block poster-display text-[22px] text-[#F7C843] tabular-nums">
                          {stars} / {TOTAL_STARS}
                        </span>
                      </div>
                      <div>
                        <span className="block poster-eyebrow text-[10px] text-[#EFE6D2]/65">Time</span>
                        <span className="block poster-display text-[22px] text-[#EFE6D2] tabular-nums">
                          {finishTimeSec}s
                        </span>
                      </div>
                    </div>
                    {best && (
                      <p className="poster-body text-[12.5px] text-[#EFE6D2]/70 m-0">
                        Best saved: <strong className="text-[#F7C843]">{best.stars}/{TOTAL_STARS} stars</strong> in {best.timeSec}s
                      </p>
                    )}
                    <p className="poster-body text-[12px] text-[#EFE6D2]/60 m-0">
                      Phase A preview ends at Zone 1 (Tirupati). Zones 2–5 arrive in Phase B.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        data-offduty-replay
                        onClick={resetRide}
                        className="poster-btn-primary min-h-[52px] px-5 text-[15px]"
                      >
                        Ride again
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleClose();
                          onJumpToChapter('projects');
                        }}
                        className="poster-btn-secondary min-h-[52px] px-4 text-[14px]"
                      >
                        See my projects
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleClose();
                          onJumpToChapter('contact');
                        }}
                        className="border border-[#EFE6D2]/35 bg-[#221D1A] hover:border-[#F7C843] text-[#EFE6D2] min-h-[52px] px-4 poster-body text-[14px] font-semibold cursor-pointer"
                      >
                        Contact
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
