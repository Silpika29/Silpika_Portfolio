import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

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
}

export function MineMindsGameModal({ open, onClose }: MineMindsGameModalProps) {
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

  const startedMovingRef = useRef(false);
  const invulnRef = useRef(0);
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

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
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

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      keysRef.current.clear();
    };
  }, [open, onClose, stepMove]);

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

  const rescuedCount = miners.filter((m) => m.status === 'rescued').length;
  const carriedCount = miners.filter((m) => m.status === 'carried').length;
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
            data-mine-game-panel
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full h-full sm:w-[1000px] sm:h-[600px] bg-[#15110F] sm:border-2 border-[#E8862E] text-[#EFE6D2] flex flex-col justify-between p-4 sm:p-5 overflow-y-auto shadow-[0_24px_80px_rgba(0,0,0,0.78)]"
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
                {/* Geological rock strata background */}
                <rect x="0" y="0" width={VIEW_W} height="118" fill="#3A2B22" />
                <rect x="0" y="118" width={VIEW_W} height="110" fill="#2E221B" />
                <rect x="0" y="228" width={VIEW_W} height="132" fill="#231914" />

                {/* Vertical lift shaft on right */}
                <rect x={SHAFT_X - 42} y="20" width="84" height="312" fill="#120E0C" stroke="#6E706C" strokeWidth="3" />
                <text x={SHAFT_X} y="38" textAnchor="middle" fill="#F7C843" fontSize="11" fontWeight="700" fontFamily="Karla, sans-serif">
                  EXIT LIFT
                </text>
                <rect x={SHAFT_X - 34} y={roverY - 50} width="68" height="58" fill="none" stroke="#E8862E" strokeWidth="3" strokeDasharray="6 4" />

                {/* 3 Tunnel Levels with timber beams & rail tracks */}
                {LEVEL_Y.map((ly, idx) => (
                  <g key={idx}>
                    <rect x="34" y={ly - 68} width={SHAFT_X - 76} height="74" fill="#140F0C" />
                    {/* Timber posts */}
                    {[85, 220, 355, 490, 625].map((px) => (
                      <g key={px}>
                        <rect x={px} y={ly - 66} width="10" height="70" fill="#8A562F" />
                        <circle cx={px + 65} cy={ly - 54} r="4.5" fill="#FFE082" opacity="0.9" />
                      </g>
                    ))}
                    <rect x="34" y={ly - 70} width={SHAFT_X - 76} height="8" fill="#6F4324" />
                    {/* Rail track */}
                    <line x1="34" y1={ly + 4} x2={SHAFT_X + 36} y2={ly + 4} stroke="#A8A396" strokeWidth="4" />
                  </g>
                ))}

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

                {/* Rover (red flash ONLY on the rover when hitting gas!) */}
                <g
                  data-mine-rover
                  data-flashing={roverFlash ? 'true' : 'false'}
                  transform={`translate(${roverX}, ${roverY - 26}) scale(${roverDir}, 1)`}
                >
                  {/* Headlight beam */}
                  <polygon points="24,4 96,-14 96,20" fill="#FFE691" opacity="0.22" />
                  {/* Chassis */}
                  <rect
                    x="-28"
                    y="-4"
                    width="54"
                    height="20"
                    rx="4"
                    fill={roverFlash ? '#E0452F' : '#F7C843'}
                    stroke="#15110F"
                    strokeWidth="2.5"
                  />
                  {/* Sensor box */}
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
                  {/* Whip antenna */}
                  <line x1="-18" y1="-4" x2="-22" y2="-28" stroke="#EFE6D2" strokeWidth="2.2" />
                  {/* Carried miner helmet indicator */}
                  {carriedCount > 0 && (
                    <circle cx="-10" cy="-24" r="6" fill="#EFE6D2" stroke="#E0452F" strokeWidth="2" />
                  )}
                  {/* Wheels */}
                  <circle cx="-16" cy="20" r="8" fill="#15110F" stroke="#A8A396" strokeWidth="2" />
                  <circle cx="14" cy="20" r="8" fill="#15110F" stroke="#A8A396" strokeWidth="2" />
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
                  <h4 className="poster-display text-[36px] sm:text-[48px] leading-none m-0">
                    {phase === 'win' ? 'All miners safe' : 'Rover lost in gas'}
                  </h4>
                  <p className="poster-body text-[15px] sm:text-[16px] text-[#EFE6D2]/88 m-0 max-w-lg">
                    Mine Minds streams 6 ESP32/Arduino rover sensor channels via WebSocket to a 45-endpoint FastAPI backend with dual-layer safety rules and an explainable Random Forest classifier (98% accuracy on 6,000 synthetic samples).
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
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
