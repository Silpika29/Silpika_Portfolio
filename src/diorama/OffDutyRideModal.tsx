import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface OffDutyRideModalProps {
  open: boolean;
  onClose: () => void;
}

interface RoadEntity {
  id: number;
  kind: 'star' | 'stone';
  lane: 0 | 1 | 2;
  /** 0 = left edge, 100 = right edge */
  xPct: number;
  hit?: boolean;
}

const LANE_Y_PCT = [28, 54, 80] as const;
const TARGET_STARS = 10;
const BASE_SPEED = 22;
const MAX_SPEED = 96;

export function OffDutyRideModal({ open, onClose }: OffDutyRideModalProps) {
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [speedKmh, setSpeedKmh] = useState(BASE_SPEED);
  const [topSpeed, setTopSpeed] = useState(BASE_SPEED);
  const [stars, setStars] = useState(0);
  const [won, setWon] = useState(false);
  const [slowFlash, setSlowFlash] = useState(false);
  const [statusMsg, setStatusMsg] = useState('Hold Accelerate (or Space) and collect 10 stars.');
  const [accelHeld, setAccelHeld] = useState(false);
  const [entities, setEntities] = useState<RoadEntity[]>([]);
  const [roadOffset, setRoadOffset] = useState(0);
  const [wheelDeg, setWheelDeg] = useState(0);

  const accelRef = useRef(false);
  const laneRef = useRef<0 | 1 | 2>(1);
  const speedRef = useRef(BASE_SPEED);
  const topSpeedRef = useRef(BASE_SPEED);
  const starsRef = useRef(0);
  const wonRef = useRef(false);
  const entityIdRef = useRef(1);
  const spawnTimerRef = useRef(0);
  const entitiesRef = useRef<RoadEntity[]>([]);
  const roadOffsetRef = useRef(0);
  const wheelDegRef = useRef(0);

  const resetGame = useCallback(() => {
    accelRef.current = false;
    laneRef.current = 1;
    speedRef.current = BASE_SPEED;
    topSpeedRef.current = BASE_SPEED;
    starsRef.current = 0;
    wonRef.current = false;
    spawnTimerRef.current = 0.25;
    entitiesRef.current = [
      { id: entityIdRef.current++, kind: 'star', lane: 1, xPct: 72 },
      { id: entityIdRef.current++, kind: 'stone', lane: 0, xPct: 92 },
    ];
    roadOffsetRef.current = 0;
    wheelDegRef.current = 0;

    setAccelHeld(false);
    setLane(1);
    setSpeedKmh(BASE_SPEED);
    setTopSpeed(BASE_SPEED);
    setStars(0);
    setWon(false);
    setSlowFlash(false);
    setEntities([...entitiesRef.current]);
    setStatusMsg('Hold Accelerate (or Space) and collect 10 stars.');
  }, []);

  useEffect(() => {
    if (open) resetGame();
  }, [open, resetGame]);

  const moveLane = useCallback((delta: -1 | 1) => {
    if (wonRef.current) return;
    const next = Math.max(0, Math.min(2, laneRef.current + delta)) as 0 | 1 | 2;
    laneRef.current = next;
    setLane(next);
  }, []);

  const setAccelerating = useCallback((held: boolean) => {
    accelRef.current = held;
    setAccelHeld(held);
  }, []);

  // Keyboard controls: Space (hold to accelerate), Up/Down or W/S (change lane), Esc (close)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (!wonRef.current) setAccelerating(true);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        moveLane(-1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        moveLane(1);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setAccelerating(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [open, moveLane, onClose, setAccelerating]);

  // Smooth rAF game loop
  useEffect(() => {
    if (!open) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      if (!wonRef.current) {
        // Accelerate when held; gently coast toward calm idle when released
        const target = accelRef.current ? MAX_SPEED : BASE_SPEED;
        const rate = accelRef.current ? 48 : 34;
        if (speedRef.current < target) {
          speedRef.current = Math.min(target, speedRef.current + rate * dt);
        } else {
          speedRef.current = Math.max(target, speedRef.current - rate * dt);
        }
        if (speedRef.current > topSpeedRef.current) {
          topSpeedRef.current = speedRef.current;
          setTopSpeed(Math.round(topSpeedRef.current));
        }

        const pxPerSec = speedRef.current * 0.72;
        roadOffsetRef.current = (roadOffsetRef.current + pxPerSec * dt * 2.2) % 100;
        wheelDegRef.current = (wheelDegRef.current + speedRef.current * dt * 11) % 360;

        // Spawn stars & occasional stones in clear lanes
        spawnTimerRef.current -= dt;
        if (spawnTimerRef.current <= 0) {
          const isStar = Math.random() < 0.66;
          const randLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
          entitiesRef.current.push({
            id: entityIdRef.current++,
            kind: isStar ? 'star' : 'stone',
            lane: randLane,
            xPct: 108,
          });
          spawnTimerRef.current = isStar ? 0.92 : 1.05;
        }

        // Advance entities & check collisions with the bike at xPct ≈ 16
        const nextEntities: RoadEntity[] = [];
        let starsChanged = false;
        let hitStone = false;

        for (const ent of entitiesRef.current) {
          const nx = ent.xPct - pxPerSec * dt;
          if (nx < -10) continue;

          if (!ent.hit && ent.lane === laneRef.current && nx >= 10 && nx <= 23) {
            if (ent.kind === 'star') {
              ent.hit = true;
              starsRef.current += 1;
              starsChanged = true;
              continue; // Collected star disappears cleanly
            }
            if (ent.kind === 'stone') {
              ent.hit = true;
              // Hit ONLY slows speed — never ends game or costs a life!
              speedRef.current = Math.max(14, speedRef.current * 0.45);
              hitStone = true;
            }
          }
          nextEntities.push({ ...ent, xPct: nx });
        }

        entitiesRef.current = nextEntities;
        setEntities(nextEntities);
        setSpeedKmh(Math.round(speedRef.current));
        setRoadOffset(roadOffsetRef.current);
        setWheelDeg(wheelDegRef.current);

        if (hitStone) {
          setSlowFlash(true);
          setStatusMsg('Stone hit — slowed down! Keep riding.');
          window.setTimeout(() => setSlowFlash(false), 280);
        }
        if (starsChanged) {
          setStars(starsRef.current);
          if (starsRef.current >= TARGET_STARS) {
            wonRef.current = true;
            accelRef.current = false;
            setAccelHeld(false);
            setWon(true);
            setStatusMsg('All 10 stars collected on the moonlit ghat road.');
          } else {
            setStatusMsg(`Star collected! ${TARGET_STARS - starsRef.current} left.`);
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [open]);

  const beamScale = 0.72 + (speedKmh / MAX_SPEED) * 0.78;
  const beamOpacity = 0.24 + (speedKmh / MAX_SPEED) * 0.36;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="offduty-modal-title"
          data-offduty-modal
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#15110F]/86 p-0 sm:p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-[1000px] border-0 sm:border-2 border-[#EFE6D2]/30 bg-[#181416] text-[#EFE6D2] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <header className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3 sm:py-3.5 border-b border-[#EFE6D2]/15 bg-[#15110F]">
              <div>
                <p className="poster-eyebrow text-[11px] sm:text-[12px] text-[#F7C843] m-0 mb-0.5">
                  08 · Off duty · Moonlit ghat road
                </p>
                <h2
                  id="offduty-modal-title"
                  className="poster-display text-[24px] sm:text-[34px] leading-none m-0 text-[#EFE6D2]"
                >
                  Night ride
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="block poster-eyebrow text-[10px] text-[#EFE6D2]/65">Stars</span>
                  <span
                    data-offduty-stars
                    className="block poster-display text-[22px] sm:text-[28px] leading-none text-[#F7C843] tabular-nums whitespace-nowrap"
                  >
                    {stars} / {TARGET_STARS}
                  </span>
                </div>
                <button
                  type="button"
                  data-offduty-close
                  onClick={onClose}
                  className="min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-4 border border-[#EFE6D2]/35 bg-[#1B1613] text-[#EFE6D2] hover:border-[#F7C843] poster-body text-[14px] font-semibold cursor-pointer"
                >
                  Close (Esc)
                </button>
              </div>
            </header>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 flex flex-col gap-3.5">
              {/* Large speed readout + feedback */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <span
                    data-offduty-speed
                    className={`poster-display text-[48px] sm:text-[64px] leading-[0.88] tabular-nums transition-colors ${
                      slowFlash ? 'text-[#E0452F]' : 'text-[#F7C843]'
                    }`}
                  >
                    {speedKmh}
                  </span>
                  <span className="poster-eyebrow text-[14px] text-[#EFE6D2]/75">km/h</span>
                </div>
                <p
                  data-offduty-status
                  className={`m-0 poster-body text-[14px] sm:text-[16px] ${
                    slowFlash ? 'text-[#F59A8B]' : won ? 'text-[#6FE0C4]' : 'text-[#EFE6D2]/85'
                  }`}
                >
                  {statusMsg}
                </p>
              </div>

              {/* Game Arena: Moonlit Hills + 3-lane Ghat Road */}
              <div
                data-offduty-arena
                className="relative w-full h-[250px] sm:h-[310px] border-2 border-[#EFE6D2]/22 overflow-hidden bg-gradient-to-b from-[#0E1019] via-[#1B2231] to-[#242834] select-none"
              >
                {/* Moon & distant temple lights on hills */}
                <div
                  aria-hidden="true"
                  className="absolute top-5 right-10 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#FFF4C8] shadow-[0_0_48px_16px_rgba(247,200,67,0.35)]"
                />
                <svg
                  viewBox="0 0 800 130"
                  preserveAspectRatio="none"
                  className="absolute inset-x-0 top-[24%] h-[36%] w-full pointer-events-none"
                  aria-hidden="true"
                >
                  <path d="M0,130 L0,90 Q110,18 230,78 Q350,8 490,74 Q640,22 800,82 L800,130 Z" fill="#1F2E36" />
                  <path d="M0,130 L0,104 Q160,55 310,98 Q470,40 640,94 L800,72 L800,130 Z" fill="#172329" />
                  {/* Tiny golden temple ridge lamps */}
                  {[180, 210, 232, 412, 434, 456, 610, 636].map((lx, i) => (
                    <circle key={i} cx={lx} cy={62 + (i % 3) * 14} r={3} fill="#FFD86B" opacity={0.85} />
                  ))}
                </svg>

                {/* 3-lane Ghat Road surface */}
                <div className="absolute inset-x-0 bottom-0 h-[56%] bg-[#211E24] border-t-4 border-[#9B9080]">
                  {/* Animated lane divider dashes */}
                  {[33.3, 66.6].map((topPct) => (
                    <div
                      key={topPct}
                      style={{
                        top: `${topPct}%`,
                        backgroundImage:
                          'repeating-linear-gradient(90deg, rgba(239,230,210,0.45) 0 28px, transparent 28px 64px)',
                        backgroundPositionX: `${-roadOffset * 2.5}px`,
                      }}
                      className="absolute inset-x-0 h-[3px]"
                    />
                  ))}

                  {/* Stars & Stones */}
                  {entities.map((ent) => (
                    <div
                      key={ent.id}
                      data-offduty-entity={ent.kind}
                      style={{
                        left: `${ent.xPct}%`,
                        top: `${LANE_Y_PCT[ent.lane]}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className="absolute pointer-events-none"
                    >
                      {ent.kind === 'star' ? (
                        <svg viewBox="0 0 36 36" className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_0_10px_rgba(247,200,67,0.85)]">
                          <polygon
                            points="18,2 22.8,12.2 34,13.6 25.6,21.2 27.8,32.4 18,26.8 8.2,32.4 10.4,21.2 2,13.6 13.2,12.2"
                            fill="#F7C843"
                            stroke="#15110F"
                            strokeWidth="2"
                          />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 36 28" className="w-8 h-7 sm:w-10 sm:h-8">
                          <polygon
                            points="4,24 10,8 22,5 32,14 34,24"
                            fill="#6D6764"
                            stroke="#15110F"
                            strokeWidth="2.5"
                          />
                          <polygon points="10,8 22,5 20,16" fill="#8C8580" />
                        </svg>
                      )}
                    </div>
                  ))}

                  {/* Original green sports bike with spinning wheels & headlight glow (ZERO logos) */}
                  <div
                    data-offduty-bike
                    style={{
                      left: '16%',
                      top: `${LANE_Y_PCT[lane]}%`,
                      transform: 'translate(-50%, -55%)',
                      transition: 'top 150ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="absolute pointer-events-none flex items-center"
                  >
                    {/* Sweeping headlight cone */}
                    <div
                      style={{
                        opacity: beamOpacity,
                        transform: `scaleX(${beamScale})`,
                        transformOrigin: 'left center',
                      }}
                      className="absolute left-[72px] top-[6px] w-[140px] h-[54px] bg-gradient-to-r from-[#FFF0B5]/80 via-[#F7C843]/30 to-transparent [clip-path:polygon(0_35%,100%_0,100%_100%,0_65%)]"
                    />
                    <svg viewBox="0 0 112 68" className="w-[82px] sm:w-[98px] h-auto">
                      {/* Rear wheel */}
                      <g transform={`translate(24 46) rotate(${wheelDeg})`}>
                        <circle cx="0" cy="0" r="14" fill="#181616" stroke="#8C8B88" strokeWidth="3" />
                        <line x1="-11" y1="0" x2="11" y2="0" stroke="#46C93A" strokeWidth="2.5" />
                        <line x1="0" y1="-11" x2="0" y2="11" stroke="#46C93A" strokeWidth="2.5" />
                      </g>
                      {/* Front wheel */}
                      <g transform={`translate(82 46) rotate(${wheelDeg})`}>
                        <circle cx="0" cy="0" r="14" fill="#181616" stroke="#8C8B88" strokeWidth="3" />
                        <line x1="-11" y1="0" x2="11" y2="0" stroke="#46C93A" strokeWidth="2.5" />
                        <line x1="0" y1="-11" x2="0" y2="11" stroke="#46C93A" strokeWidth="2.5" />
                      </g>
                      {/* Original fairing body (no logos) */}
                      <polygon
                        points="16,36 42,24 68,22 86,32 76,42 36,42"
                        fill={slowFlash ? '#E0452F' : '#46C93A'}
                        stroke="#15110F"
                        strokeWidth="2.5"
                      />
                      {/* Headlight lens */}
                      <circle cx="86" cy="31" r="4" fill="#FFF3C2" />
                      {/* Rider jacket + helmet */}
                      <path d="M40,24 Q50,6 64,14 L60,26 Z" fill="#1D2B2A" stroke="#15110F" strokeWidth="2" />
                      <circle cx="56" cy="10" r="8.5" fill="#EFE6D2" stroke="#15110F" strokeWidth="2.5" />
                      <path d="M58,7 L64,10 L62,13 L56,11 Z" fill="#15110F" />
                    </svg>
                  </div>
                </div>

                {/* Win card overlay */}
                {won && (
                  <div
                    data-offduty-win-card
                    className="absolute inset-0 bg-[#15110F]/82 flex flex-col items-center justify-center gap-3 p-4 text-center"
                  >
                    <span className="poster-eyebrow text-[12px] text-[#F7C843]">
                      Viewpoint reached
                    </span>
                    <h3 className="poster-display text-[32px] sm:text-[42px] leading-none m-0 text-[#EFE6D2]">
                      10 / 10 stars collected
                    </h3>
                    <p className="poster-body text-[16px] text-[#EFE6D2]/85 m-0">
                      Top speed: <strong className="text-[#F7C843]">{topSpeed} km/h</strong>
                    </p>
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        data-offduty-replay
                        onClick={resetGame}
                        className="poster-btn-primary min-h-[56px] px-6 text-[16px]"
                      >
                        Replay
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="poster-btn-secondary min-h-[56px] px-6 text-[16px]"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Large touch & mouse controls */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                  <button
                    type="button"
                    data-offduty-lane-up
                    aria-label="Move lane up"
                    onClick={() => moveLane(-1)}
                    className="min-w-[64px] min-h-[60px] border-2 border-[#EFE6D2]/35 bg-[#231E1B] hover:border-[#F7C843] active:bg-[#F7C843] active:text-[#15110F] text-[#EFE6D2] poster-body text-[18px] font-bold cursor-pointer whitespace-nowrap px-4"
                  >
                    ↑ Up
                  </button>
                  <button
                    type="button"
                    data-offduty-lane-down
                    aria-label="Move lane down"
                    onClick={() => moveLane(1)}
                    className="min-w-[64px] min-h-[60px] border-2 border-[#EFE6D2]/35 bg-[#231E1B] hover:border-[#F7C843] active:bg-[#F7C843] active:text-[#15110F] text-[#EFE6D2] poster-body text-[18px] font-bold cursor-pointer whitespace-nowrap px-4"
                  >
                    ↓ Down
                  </button>
                </div>

                <button
                  type="button"
                  data-offduty-accelerate
                  onPointerDown={() => setAccelerating(true)}
                  onPointerUp={() => setAccelerating(false)}
                  onPointerLeave={() => setAccelerating(false)}
                  onPointerCancel={() => setAccelerating(false)}
                  className={`min-h-[60px] px-7 sm:px-10 border-2 poster-display text-[20px] sm:text-[22px] tracking-wide cursor-pointer select-none whitespace-nowrap transition-colors ${
                    accelHeld
                      ? 'bg-[#46C93A] border-[#EFE6D2] text-[#15110F]'
                      : 'bg-[#F7C843] border-[#F7C843] text-[#15110F] hover:bg-[#FFE06E]'
                  }`}
                >
                  {accelHeld ? 'Accelerating!' : 'Hold to accelerate'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
