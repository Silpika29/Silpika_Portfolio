import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatStarRow, starsForMineMinds } from './cityScore';

type GamePhase = 'start' | 'playing' | 'win' | 'lose';

interface MinerState {
  id: number;
  level: 0 | 1 | 2; // 0 = top, 1 = middle, 2 = bottom
  x: number;
  status: 'waiting' | 'carried' | 'rescued';
}

interface GasCloud {
  id: number;
  level: 0 | 1 | 2;
  x: number;
  dir: 1 | -1;
  speed: number;
}

const VIEW_W = 860;
const VIEW_H = 360;
const LEVEL_Y = [92, 198, 304]; // SVG floor Y for Top, Middle, Bottom
const SHAFT_X = 768;
const ROVER_MIN_X = 72;
const ROVER_MAX_X = SHAFT_X;

function initialMiners(): MinerState[] {
  return [
    { id: 0, level: 0, x: 240, status: 'waiting' },
    { id: 1, level: 1, x: 160, status: 'waiting' },
    { id: 2, level: 2, x: 290, status: 'waiting' },
  ];
}

function initialGas(): GasCloud[] {
  return [
    { id: 0, level: 0, x: 520, dir: -1, speed: 46 },
    { id: 1, level: 1, x: 460, dir: 1, speed: 52 },
    { id: 2, level: 2, x: 580, dir: -1, speed: 48 },
  ];
}

interface MineMindsGameModalProps {
  open: boolean;
  onClose: () => void;
  bestStars: number;
  onRecordStars: (stars: number) => void;
  onNextProject: () => void;
}

export function MineMindsGameModal({
  open,
  onClose,
  bestStars,
  onRecordStars,
  onNextProject,
}: MineMindsGameModalProps) {
  const [phase, setPhase] = useState<GamePhase>('start');
  const [roverX, setRoverX] = useState(SHAFT_X);
  const [roverLevel, setRoverLevel] = useState<0 | 1 | 2>(1);
  const [roverDir, setRoverDir] = useState<1 | -1>(-1);
  const [lives, setLives] = useState(3);
  const [miners, setMiners] = useState<MinerState[]>(initialMiners);
  const [gas, setGas] = useState<GasCloud[]>(initialGas);
  const [roverFlash, setRoverFlash] = useState(false);
  const [risk, setRisk] = useState<'Safe' | 'Caution' | 'Critical'>('Safe');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [dustTick, setDustTick] = useState(0);

  const startedMovingRef = useRef(false);
  const invulnRef = useRef(0);
  const dustTimerRef = useRef(0);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const keysRef = useRef<Set<string>>(new Set());
  const stateRef = useRef({
    roverX: SHAFT_X,
    roverLevel: 1 as 0 | 1 | 2,
    lives: 3,
    miners: initialMiners(),
    gas: initialGas(),
    phase: 'start' as GamePhase,
    elapsed: 0,
  });

  const resetGame = useCallback((toPhase: GamePhase) => {
    const m = initialMiners();
    const g = initialGas();
    startedMovingRef.current = false;
    invulnRef.current = 0;
    keysRef.current.clear();
    stateRef.current = {
      roverX: SHAFT_X,
      roverLevel: 1,
      lives: 3,
      miners: m,
      gas: g,
      phase: toPhase,
      elapsed: 0,
    };
    setRoverX(SHAFT_X);
    setRoverLevel(1);
    setRoverDir(-1);
    setLives(3);
    setMiners(m);
    setGas(g);
    setRoverFlash(false);
    setRisk('Safe');
    setElapsedSec(0);
    setPhase(toPhase);
  }, []);

  // Move helpers usable by both keyboard and 64px touch buttons
  const stepMove = useCallback((dx: number, dLevel: number) => {
    const st = stateRef.current;
    if (st.phase !== 'playing') return;
    startedMovingRef.current = true;

    if (dx !== 0) {
      st.roverX = Math.max(ROVER_MIN_X, Math.min(ROVER_MAX_X, st.roverX + dx));
      setRoverX(st.roverX);
      setRoverDir(dx > 0 ? 1 : -1);
    }
    if (dLevel !== 0 && st.roverX >= SHAFT_X - 48) {
      const nextLv = Math.max(0, Math.min(2, st.roverLevel + dLevel)) as 0 | 1 | 2;
      st.roverLevel = nextLv;
      setRoverLevel(nextLv);
    }

    // Check pickup & delivery immediately so fast tapping never jumps past a miner!
    let changed = false;
    st.miners = st.miners.map((m) => {
      if (m.status === 'waiting' && m.level === st.roverLevel && Math.abs(m.x - st.roverX) < 54) {
        changed = true;
        return { ...m, status: 'carried' as const };
      }
      if (m.status === 'carried' && st.roverLevel === 0 && st.roverX >= SHAFT_X - 48) {
        changed = true;
        return { ...m, status: 'rescued' as const };
      }
      return m;
    });
    if (changed) {
      setMiners(st.miners);
      if (st.miners.every((m) => m.status === 'rescued')) {
        st.phase = 'win';
        setPhase('win');
      }
    }
  }, []);

  // Esc closes & Arrows/WASD control ONLY while modal is open (restores page keys on close!)
  useEffect(() => {
    if (!open) {
      keysRef.current.clear();
      return;
    }

    // Move focus off the triggering Play button into the modal immediately
    const focusTimer = window.setTimeout(() => {
      panelRef.current?.focus({ preventScroll: true });
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (stateRef.current.phase !== 'playing') return;
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd'].includes(k)) {
        e.preventDefault();
        startedMovingRef.current = true;
        keysRef.current.add(k);
        if (k === 'arrowup' || k === 'w') stepMove(0, -1);
        if (k === 'arrowdown' || k === 's') stepMove(0, 1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      keysRef.current.clear();
    };
  }, [open, stepMove]);

  // Lightweight 60fps simulation loop (no timer runs before first move!)
  useEffect(() => {
    if (!open || phase !== 'playing') return;

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const st = stateRef.current;
      if (st.phase !== 'playing') return;

      if (startedMovingRef.current) {
        st.elapsed += dt;
        setElapsedSec(Math.floor(st.elapsed));
      }

      if (invulnRef.current > 0) {
        invulnRef.current = Math.max(0, invulnRef.current - dt);
      }

      // Smooth keyboard driving
      const speed = 225;
      let moveX = 0;
      if (keysRef.current.has('arrowleft') || keysRef.current.has('a')) moveX -= speed * dt;
      if (keysRef.current.has('arrowright') || keysRef.current.has('d')) moveX += speed * dt;
      if (moveX !== 0) {
        st.roverX = Math.max(ROVER_MIN_X, Math.min(ROVER_MAX_X, st.roverX + moveX));
        setRoverX(st.roverX);
        setRoverDir(moveX > 0 ? 1 : -1);
      }

      // Subtle animated dust motes throttled (~12Hz)
      dustTimerRef.current += dt;
      if (dustTimerRef.current >= 0.08) {
        dustTimerRef.current = 0;
        setDustTick(now * 0.001);
      }

      // Move drifting green gas clouds (stay out of the right-side lift shaft)
      st.gas = st.gas.map((g) => {
        let nx = g.x + g.dir * g.speed * dt;
        let nd = g.dir;
        if (nx < 120) { nx = 120; nd = 1; }
        if (nx > SHAFT_X - 115) { nx = SHAFT_X - 115; nd = -1; }
        return { ...g, x: nx, dir: nd };
      });
      setGas(st.gas);

      // Compute risk meter based on closest gas cloud on same level
      let nearest = Infinity;
      for (const g of st.gas) {
        if (g.level === st.roverLevel) {
          nearest = Math.min(nearest, Math.abs(g.x - st.roverX));
        }
      }
      if (nearest < 42) setRisk('Critical');
      else if (nearest < 155) setRisk('Caution');
      else setRisk('Safe');

      // Check gas collision (fair hitbox + red flash on rover ONLY!)
      if (nearest < 30 && invulnRef.current <= 0) {
        invulnRef.current = 1.6;
        st.lives = Math.max(0, st.lives - 1);
        setLives(st.lives);
        setRoverFlash(true);
        window.setTimeout(() => setRoverFlash(false), 380);
        if (st.lives <= 0) {
          st.phase = 'lose';
          setPhase('lose');
          return;
        }
      }

      // Pick up miners & deliver to top-right lift exit
      let minersChanged = false;
      st.miners = st.miners.map((m) => {
        if (m.status === 'waiting' && m.level === st.roverLevel && Math.abs(m.x - st.roverX) < 54) {
          minersChanged = true;
          return { ...m, status: 'carried' as const };
        }
        if (m.status === 'carried' && st.roverLevel === 0 && st.roverX >= SHAFT_X - 48) {
          minersChanged = true;
          return { ...m, status: 'rescued' as const };
        }
        return m;
      });
      if (minersChanged) {
        setMiners(st.miners);
        if (st.miners.every((m) => m.status === 'rescued')) {
          st.phase = 'win';
          setPhase('win');
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [open, phase]);

  // Save best star score whenever a run ends in win or lose
  const recordedRunRef = useRef(false);
  useEffect(() => {
    if (phase === 'playing' || phase === 'start') {
      recordedRunRef.current = false;
      return;
    }
    if (!recordedRunRef.current) {
      recordedRunRef.current = true;
      onRecordStars(starsForMineMinds(phase === 'win', lives));
    }
  }, [lives, onRecordStars, phase]);

  const rescuedCount = miners.filter((m) => m.status === 'rescued').length;
  const carriedCount = miners.filter((m) => m.status === 'carried').length;
  const earnedStars = phase === 'win' ? starsForMineMinds(true, lives) : 0;
  const roverY = LEVEL_Y[roverLevel];

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mine-game-title"
          data-mine-game-modal
          className="fixed inset-0 z-[115] flex items-center justify-center sm:p-5"
        >
          <motion.button
            type="button"
            aria-label="Close Mine Minds game"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0E0B0A]/82 border-0 cursor-pointer"
          />

          {/* Panel: 1000x600 desktop, full screen 375px mobile */}
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            data-mine-game-panel
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full h-full sm:w-[1000px] sm:h-[600px] bg-[#15110F] sm:border-2 border-[#E8862E] text-[#EFE6D2] flex flex-col justify-between p-4 sm:p-5 overflow-y-auto shadow-[0_24px_80px_rgba(0,0,0,0.78)] outline-none"
          >
            {/* Header HUD */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6D2]/18 pb-2.5">
              <div className="flex items-center gap-3">
                <div>
                  <span className="inline-block poster-body text-[12px] font-bold uppercase tracking-[0.14em] text-[#3E8C84]">
                    Simulation
                  </span>
                  <h3 id="mine-game-title" className="poster-display text-[26px] sm:text-[32px] leading-none m-0">
                    Mine Minds
                  </h3>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <div
                  data-mine-miners
                  className="border border-[#F7C843]/70 bg-[#1E1815] px-2.5 py-1 poster-body text-[14px] font-bold text-[#F7C843]"
                >
                  Miners {rescuedCount}/3{carriedCount > 0 ? ` (+${carriedCount})` : ''}
                </div>
                <div
                  data-mine-lives
                  className="border border-[#EFE6D2]/30 bg-[#1E1815] px-2.5 py-1 poster-body text-[14px] font-bold text-[#EFE6D2]"
                >
                  Lives {lives}
                </div>
                <div
                  data-mine-risk
                  className={`border px-2.5 py-1 poster-body text-[14px] font-bold uppercase ${
                    risk === 'Critical'
                      ? 'border-[#E0452F] bg-[#E0452F]/22 text-[#E0452F]'
                      : risk === 'Caution'
                        ? 'border-[#F7C843] bg-[#F7C843]/16 text-[#F7C843]'
                        : 'border-[#3E8C84] bg-[#3E8C84]/16 text-[#3E8C84]'
                  }`}
                >
                  {risk}
                </div>
                {phase === 'playing' && startedMovingRef.current && (
                  <span className="poster-body text-[13px] text-[#EFE6D2]/72 tabular-nums">
                    {elapsedSec}s
                  </span>
                )}
                <button
                  type="button"
                  data-mine-game-close
                  onClick={onClose}
                  aria-label="Close (Esc)"
                  className="border border-[#EFE6D2]/35 hover:border-[#F7C843] bg-[#1E1815] text-[#EFE6D2] hover:text-[#F7C843] px-3 py-1 poster-body text-[14px] font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Main Playfield */}
            <div className="relative flex-1 min-h-0 flex items-center justify-center my-2 bg-[#1D1612] border border-[#EFE6D2]/22 overflow-hidden">
              {/* Game End Test helper attribute exposed strictly for UI state verification */}
              <div className="w-full h-full flex items-center justify-center">
              <svg
                viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                className="w-full h-auto max-h-[380px] select-none"
                role="img"
                aria-label="Side view cutaway of three mine tunnel levels with lift shaft, rover, miners, and gas clouds"
              >
                <defs>
                  {/* Hand-painted rock strata & cross-hatch texture matching the 3D diorama */}
                  <pattern id="mineRockTex" width="64" height="64" patternUnits="userSpaceOnUse">
                    <rect width="64" height="64" fill="transparent" />
                    <path d="M0 16 H64 M0 42 H64" stroke="#15110F" strokeWidth="1.4" strokeOpacity="0.32" />
                    <path d="M12 0 L26 14 M38 22 L54 38 M6 46 L22 62 M44 48 L58 60" stroke="#15110F" strokeWidth="1.1" strokeOpacity="0.22" />
                    <circle cx="18" cy="28" r="2.2" fill="#8C6E54" fillOpacity="0.2" />
                    <circle cx="48" cy="12" r="1.8" fill="#15110F" fillOpacity="0.28" />
                    <circle cx="34" cy="52" r="2.5" fill="#8C6E54" fillOpacity="0.16" />
                  </pattern>
                  {/* Warm radial glow for hanging tunnel lamps */}
                  <radialGradient id="mineLampHalo" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFE691" stopOpacity="0.72" />
                    <stop offset="45%" stopColor="#E8862E" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#E8862E" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Geological rock strata background + hand-painted rock texture */}
                <rect x="0" y="0" width={VIEW_W} height="118" fill="#463327" />
                <rect x="0" y="118" width={VIEW_W} height="110" fill="#37281F" />
                <rect x="0" y="228" width={VIEW_W} height="132" fill="#281C16" />
                <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="url(#mineRockTex)" />
                {/* Strata seam ink lines */}
                <path d="M0 118 Q180 112 360 121 T720 115 T860 119" stroke="#15110F" strokeWidth="2.5" fill="none" opacity="0.65" />
                <path d="M0 228 Q210 234 420 224 T860 230" stroke="#15110F" strokeWidth="2.5" fill="none" opacity="0.65" />

                {/* Vertical lift shaft on right */}
                <rect x={SHAFT_X - 42} y="20" width="84" height="312" fill="#120E0C" stroke="#6E706C" strokeWidth="3" />
                <line x1={SHAFT_X} y1="20" x2={SHAFT_X} y2={roverY - 50} stroke="#C8BFA8" strokeWidth="2" strokeDasharray="3 3" />
                <text x={SHAFT_X} y="38" textAnchor="middle" fill="#F7C843" fontSize="11" fontWeight="700" fontFamily="Karla, sans-serif">
                  EXIT LIFT
                </text>
                <rect x={SHAFT_X - 34} y={roverY - 50} width="68" height="58" fill="none" stroke="#E8862E" strokeWidth="3" strokeDasharray="6 4" />

                {/* 3 Tunnel Levels with timber beams, warm lamp glow halos & detailed rail tracks */}
                {LEVEL_Y.map((ly, idx) => (
                  <g key={idx}>
                    <rect x="34" y={ly - 68} width={SHAFT_X - 76} height="74" fill="#130E0B" />
                    {/* Timber posts & glowing hanging lamps */}
                    {[85, 220, 355, 490, 625].map((px, li) => (
                      <g key={px}>
                        <rect x={px} y={ly - 66} width="10" height="70" fill="#8A562F" stroke="#15110F" strokeWidth="1.2" />
                        <circle
                          cx={px + 65}
                          cy={ly - 48}
                          r={26 + Math.sin(dustTick * 4 + idx + li) * 2.5}
                          fill="url(#mineLampHalo)"
                        />
                        <line x1={px + 65} y1={ly - 64} x2={px + 65} y2={ly - 54} stroke="#6E706C" strokeWidth="1.4" />
                        <circle cx={px + 65} cy={ly - 51} r="4.8" fill="#FFF1B8" stroke="#E8862E" strokeWidth="1" />
                      </g>
                    ))}
                    <rect x="34" y={ly - 70} width={SHAFT_X - 76} height="8" fill="#6F4324" stroke="#15110F" strokeWidth="1.2" />
                    {/* Wooden sleepers + twin steel rail track */}
                    {Array.from({ length: 24 }, (_, si) => (
                      <rect key={si} x={40 + si * 30} y={ly + 1} width="10" height="6" fill="#6F4324" opacity="0.9" />
                    ))}
                    <line x1="34" y1={ly + 2} x2={SHAFT_X + 36} y2={ly + 2} stroke="#8D887E" strokeWidth="2" />
                    <line x1="34" y1={ly + 5.5} x2={SHAFT_X + 36} y2={ly + 5.5} stroke="#D5D0C5" strokeWidth="2.8" />
                  </g>
                ))}

                {/* Drifting ambient mine dust motes */}
                {Array.from({ length: 18 }, (_, di) => {
                  const baseX = 70 + ((di * 41) % 640);
                  const lv = di % 3;
                  const dy = LEVEL_Y[lv] - 18 - ((di * 13) % 36) + Math.sin(dustTick * 1.4 + di) * 3;
                  const dx = baseX + Math.cos(dustTick * 0.6 + di * 0.9) * 8;
                  return (
                    <circle key={di} cx={dx} cy={dy} r={1.2 + (di % 3) * 0.5} fill="#EFE6D2" opacity={0.22 + (di % 2) * 0.14} />
                  );
                })}

                {/* Drifting green gas clouds */}
                {gas.map((g) => {
                  const gy = LEVEL_Y[g.level] - 32;
                  return (
                    <g key={g.id} transform={`translate(${g.x}, ${gy})`}>
                      <ellipse cx="0" cy="0" rx="34" ry="20" fill="#4AD66D" opacity="0.48" />
                      <ellipse cx="-16" cy="5" rx="19" ry="13" fill="#4AD66D" opacity="0.42" />
                      <ellipse cx="18" cy="-4" rx="20" ry="14" fill="#6BFF8F" opacity="0.34" />
                    </g>
                  );
                })}

                {/* Waving Miners */}
                {miners
                  .filter((m) => m.status === 'waiting')
                  .map((m) => {
                    const my = LEVEL_Y[m.level];
                    return (
                      <g key={m.id} transform={`translate(${m.x}, ${my - 46})`}>
                        <rect x="-9" y="16" width="18" height="28" rx="3" fill="#E0452F" />
                        <circle cx="0" cy="8" r="9" fill="#EFE6D2" />
                        <circle cx={roverX > m.x ? 6 : -6} cy="7" r="4" fill="#FFF1B8" />
                        <line x1="9" y1="20" x2="19" y2="6" stroke="#E0452F" strokeWidth="4.5" strokeLinecap="round" />
                      </g>
                    );
                  })}

                {/* Rover — sloped nose, headlight beam & bulb ALL clearly flipped to face driving direction! */}
                <g
                  data-mine-rover
                  data-flashing={roverFlash ? 'true' : 'false'}
                  data-facing={roverDir === 1 ? 'right' : 'left'}
                  transform={`translate(${roverX}, ${roverY - 26}) scale(${roverDir}, 1)`}
                >
                  {/* Warm headlight cone shining FORWARD (+X in local coords) */}
                  <polygon points="28,1 108,-18 108,18" fill="url(#mineLampHalo)" opacity="0.88" />
                  <polygon points="26,2 96,-12 96,15" fill="#FFE691" opacity="0.2" />
                  {/* Chassis with sloped forward nose */}
                  <path
                    d="M-28,16 L-28,-4 L14,-4 L28,6 L28,16 Z"
                    fill={roverFlash ? '#E0452F' : '#F7C843'}
                    stroke="#15110F"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  {/* Forward headlight lens */}
                  <rect x="23" y="3" width="6" height="7" rx="1.5" fill="#FFF8D1" stroke="#E8862E" strokeWidth="1" />
                  {/* Rear exhaust/bumper */}
                  <rect x="-31" y="4" width="4" height="10" fill="#6E706C" stroke="#15110F" strokeWidth="1.2" />
                  {/* Sensor box mounted forward-center */}
                  <rect
                    x="-10"
                    y="-18"
                    width="24"
                    height="14"
                    rx="2"
                    fill={roverFlash ? '#E0452F' : '#3E8C84'}
                    stroke="#15110F"
                    strokeWidth="2"
                  />
                  <circle cx="8" cy="-11" r="2.2" fill="#FFF1B8" />
                  {/* Whip antenna at rear */}
                  <line x1="-20" y1="-4" x2="-26" y2="-28" stroke="#EFE6D2" strokeWidth="2.2" />
                  <circle cx="-26" cy="-29" r="2.5" fill="#E8862E" />
                  {/* Carried miner helmet indicator */}
                  {carriedCount > 0 && (
                    <circle cx="-12" cy="-25" r="6" fill="#EFE6D2" stroke="#E0452F" strokeWidth="2" />
                  )}
                  {/* Wheels */}
                  <circle cx="-16" cy="19" r="8" fill="#15110F" stroke="#A8A396" strokeWidth="2" />
                  <circle cx="-16" cy="19" r="2.8" fill="#E8862E" />
                  <circle cx="14" cy="19" r="8" fill="#15110F" stroke="#A8A396" strokeWidth="2" />
                  <circle cx="14" cy="19" r="2.8" fill="#E8862E" />
                </g>
              </svg>
              </div>

              {/* Start Overlay */}
              {phase === 'start' && (
                <div
                  data-mine-start-card
                  className="absolute inset-0 bg-[#15110F]/86 flex flex-col items-center justify-center text-center gap-4 p-6"
                >
                  <span className="poster-eyebrow text-[#3E8C84]">Simulation</span>
                  <h4 className="poster-display text-[34px] sm:text-[46px] leading-none m-0">
                    Rescue 3 miners. Avoid the gas.
                  </h4>
                  <p className="poster-body text-[15px] sm:text-[17px] text-[#EFE6D2]/85 m-0 max-w-md">
                    Drive with Arrows/WASD or the touch buttons. Ride the right-side lift shaft to switch levels and bring everyone back to EXIT LIFT.
                  </p>
                  <button
                    type="button"
                    data-mine-start-btn
                    onClick={() => resetGame('playing')}
                    className="poster-btn-primary min-h-[60px] px-8 text-[17px]"
                  >
                    Start
                  </button>
                </div>
              )}

              {/* Win / Lose Card */}
              {(phase === 'win' || phase === 'lose') && (
                <div
                  data-mine-end-card={phase}
                  className="absolute inset-0 bg-[#15110F]/90 flex flex-col items-center justify-center text-center gap-4 p-6"
                >
                  <span
                    className={`border px-3 py-1 poster-body text-[14px] font-bold uppercase tracking-[0.14em] ${
                      phase === 'win'
                        ? 'border-[#3E8C84] text-[#F7C843]'
                        : 'border-[#E0452F] text-[#E0452F]'
                    }`}
                  >
                    {phase === 'win' ? '3/3 Rescued' : '0 Lives Left'}
                  </span>
                  <p
                    data-mine-stars
                    aria-label={`${earnedStars} of 3 stars`}
                    className="poster-body text-[24px] tracking-[0.14em] text-[#F7C843] m-0"
                  >
                    {formatStarRow(earnedStars)}
                    <span className="ml-2 text-[14px] tracking-normal text-[#EFE6D2]/75">
                      Best {Math.max(bestStars, earnedStars)}/3
                    </span>
                  </p>
                  <h4 className="poster-display text-[36px] sm:text-[48px] leading-none m-0">
                    {phase === 'win' ? 'All miners safe' : 'Rover lost in gas'}
                  </h4>
                  <p className="poster-body text-[15px] sm:text-[16px] text-[#EFE6D2]/88 m-0 max-w-lg">
                    Mine Minds streams 6 ESP32/Arduino rover sensor channels via WebSocket to a 45-endpoint FastAPI backend with dual-layer safety rules and an explainable Random Forest classifier (98% accuracy on 6,000 synthetic samples).
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-1">
                    <button
                      type="button"
                      data-mine-play-again
                      onClick={() => resetGame('playing')}
                      className="poster-btn-primary min-h-[56px] px-7 text-[16px]"
                    >
                      Play again
                    </button>
                    <button
                      type="button"
                      data-next-project="mine-minds"
                      onClick={onNextProject}
                      className="poster-btn-secondary min-h-[56px] px-6 text-[16px]"
                    >
                      Next project
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="poster-btn-secondary min-h-[56px] px-6 text-[15px]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 64px Touch Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="hidden sm:block poster-body text-[14px] text-[#EFE6D2]/75 m-0">
                Arrows / WASD to move · Use lift shaft on the right to change level · Esc to close
              </p>

              <div className="flex items-center justify-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  data-mine-btn="left"
                  aria-label="Move rover left"
                  onClick={() => stepMove(-44, 0)}
                  className="w-16 h-16 border-2 border-[#EFE6D2]/40 bg-[#1E1815] active:bg-[#F7C843] active:text-[#15110F] text-[#EFE6D2] poster-display text-[24px] cursor-pointer"
                >
                  ←
                </button>
                <button
                  type="button"
                  data-mine-btn="up"
                  aria-label="Take lift up"
                  onClick={() => stepMove(0, -1)}
                  className="w-16 h-16 border-2 border-[#E8862E] bg-[#1E1815] active:bg-[#E8862E] active:text-[#15110F] text-[#F7C843] poster-display text-[24px] cursor-pointer"
                >
                  ↑
                </button>
                <button
                  type="button"
                  data-mine-btn="down"
                  aria-label="Take lift down"
                  onClick={() => stepMove(0, 1)}
                  className="w-16 h-16 border-2 border-[#E8862E] bg-[#1E1815] active:bg-[#E8862E] active:text-[#15110F] text-[#F7C843] poster-display text-[24px] cursor-pointer"
                >
                  ↓
                </button>
                <button
                  type="button"
                  data-mine-btn="right"
                  aria-label="Move rover right"
                  onClick={() => stepMove(44, 0)}
                  className="w-16 h-16 border-2 border-[#EFE6D2]/40 bg-[#1E1815] active:bg-[#F7C843] active:text-[#15110F] text-[#EFE6D2] poster-display text-[24px] cursor-pointer"
                >
                  →
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
