import { useCallback, useEffect, useRef, useState } from 'react';

type GamePhase = 'idle' | 'playing' | 'won' | 'ended' | 'skipped';
type RiskLevel = 'Safe' | 'Caution' | 'Critical';

interface Point {
  x: number;
  y: number;
}

interface Hazard {
  id: number;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
}

interface Beacon {
  id: number;
  label: string;
  x: number;
  y: number;
  rescued: boolean;
}

const WORLD_W = 560;
const WORLD_H = 300;
const ROVER_START: Point = { x: 74, y: 156 };
const ROVER_SPEED = 148; // px/sec
const SHIFT_SECONDS = 20;
const MAX_SAFETY = 3;

function createInitialBeacons(): Beacon[] {
  return [
    { id: 1, label: 'B1', x: 242, y: 98, rescued: false },
    { id: 2, label: 'B2', x: 472, y: 222, rescued: false },
    { id: 3, label: 'B3', x: 496, y: 108, rescued: false },
  ];
}

function createInitialHazards(): Hazard[] {
  return [
    { id: 1, x: 162, y: 196, r: 23, vx: 0, vy: 32, minX: 162, maxX: 162 },
    { id: 2, x: 312, y: 204, r: 24, vx: 28, vy: 0, minX: 274, maxX: 348 },
    { id: 3, x: 392, y: 106, r: 22, vx: 0, vy: 26, minX: 392, maxX: 392 },
  ];
}

const RISK_RANK: Record<RiskLevel, number> = {
  Safe: 0,
  Caution: 1,
  Critical: 2,
};

const RISK_COLOR: Record<RiskLevel, string> = {
  Safe: '#3E8C84',
  Caution: '#F7C843',
  Critical: '#E0452F',
};

/**
 * Interactive 20-second Mine Minds mini-game.
 * Action: real-time steering of the ESP32 rescue rover through a mine shaft.
 * - No timer until first visitor action; plays gently by itself while idle.
 * - Keyboard controls only capture arrows/WASD while the game board is focused.
 * - Large touch direction buttons always visible on phones/narrow screens.
 * - Risk readout is explicitly labelled as a simulation.
 */
export function MineMindsGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<GamePhase>('idle');
  const roverRef = useRef<Point>({ ...ROVER_START });
  const facingRef = useRef<number>(1);
  const keysRef = useRef<Set<string>>(new Set());
  const hazardsRef = useRef<Hazard[]>(createInitialHazards());
  const beaconsRef = useRef<Beacon[]>(createInitialBeacons());
  const timeLeftRef = useRef<number>(SHIFT_SECONDS);
  const safetyRef = useRef<number>(MAX_SAFETY);
  const invulnRef = useRef<number>(0);
  const peakRiskRef = useRef<RiskLevel>('Safe');
  const demoTimeRef = useRef<number>(0);
  const relayPulseRef = useRef<number>(0);

  const [phase, setPhase] = useState<GamePhase>('idle');
  const [rover, setRover] = useState<Point>({ ...ROVER_START });
  const [facing, setFacing] = useState<number>(1);
  const [hazards, setHazards] = useState<Hazard[]>(createInitialHazards);
  const [beacons, setBeacons] = useState<Beacon[]>(createInitialBeacons);
  const [timeLeft, setTimeLeft] = useState<number>(SHIFT_SECONDS);
  const [safety, setSafety] = useState<number>(MAX_SAFETY);
  const [risk, setRisk] = useState<RiskLevel>('Safe');
  const [peakRisk, setPeakRisk] = useState<RiskLevel>('Safe');
  const [relayFlash, setRelayFlash] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [hitFlash, setHitFlash] = useState<boolean>(false);

  const rescuedCount = beacons.filter((b) => b.rescued).length;

  const setPhaseSync = useCallback((next: GamePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const resetGame = useCallback(
    (startImmediately = false) => {
      roverRef.current = { ...ROVER_START };
      facingRef.current = 1;
      hazardsRef.current = createInitialHazards();
      beaconsRef.current = createInitialBeacons();
      timeLeftRef.current = SHIFT_SECONDS;
      safetyRef.current = MAX_SAFETY;
      invulnRef.current = 0;
      peakRiskRef.current = 'Safe';
      relayPulseRef.current = 0;
      keysRef.current.clear();

      setRover({ ...ROVER_START });
      setFacing(1);
      setHazards(createInitialHazards());
      setBeacons(createInitialBeacons());
      setTimeLeft(SHIFT_SECONDS);
      setSafety(MAX_SAFETY);
      setRisk('Safe');
      setPeakRisk('Safe');
      setRelayFlash(false);
      setHitFlash(false);
      setPhaseSync(startImmediately ? 'playing' : 'idle');
    },
    [setPhaseSync],
  );

  const startIfIdle = useCallback(() => {
    if (phaseRef.current === 'idle') {
      roverRef.current = { ...ROVER_START };
      setPhaseSync('playing');
    }
  }, [setPhaseSync]);

  // Press/release helper for on-screen direction buttons & pointer holds
  const setVirtualKey = useCallback(
    (dir: 'up' | 'down' | 'left' | 'right', active: boolean) => {
      if (active) {
        if (phaseRef.current === 'won' || phaseRef.current === 'ended' || phaseRef.current === 'skipped') {
          return;
        }
        startIfIdle();
        keysRef.current.add(dir);
      } else {
        keysRef.current.delete(dir);
      }
    },
    [startIfIdle],
  );

  // Instant single step helper (used on tap/keyboard activation so taps always move decisively)
  const nudgeRover = useCallback(
    (dir: 'up' | 'down' | 'left' | 'right', step = 22) => {
      if (phaseRef.current === 'won' || phaseRef.current === 'ended' || phaseRef.current === 'skipped') {
        return;
      }
      startIfIdle();
      let dx = 0;
      let dy = 0;
      if (dir === 'up') dy = -step;
      else if (dir === 'down') dy = step;
      else if (dir === 'left') dx = -step;
      else if (dir === 'right') dx = step;
      roverRef.current = {
        x: Math.max(36, Math.min(WORLD_W - 36, roverRef.current.x + dx)),
        y: Math.max(66, Math.min(WORLD_H - 42, roverRef.current.y + dy)),
      };
      if (dx !== 0) {
        facingRef.current = dx > 0 ? 1 : -1;
        setFacing(facingRef.current);
      }
      setRover({ ...roverRef.current });
    },
    [startIfIdle],
  );

  // Scoped keyboard listener: ONLY captures keys when focus is inside the game container
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const key = event.key.toLowerCase();
    let dir: 'up' | 'down' | 'left' | 'right' | null = null;
    if (key === 'arrowup' || key === 'w') dir = 'up';
    else if (key === 'arrowdown' || key === 's') dir = 'down';
    else if (key === 'arrowleft' || key === 'a') dir = 'left';
    else if (key === 'arrowright' || key === 'd') dir = 'right';

    if (!dir) return;
    event.preventDefault();
    if (phaseRef.current === 'won' || phaseRef.current === 'ended' || phaseRef.current === 'skipped') {
      return;
    }
    startIfIdle();
    keysRef.current.add(dir);
  };

  const handleKeyUp = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const key = event.key.toLowerCase();
    if (key === 'arrowup' || key === 'w') keysRef.current.delete('up');
    else if (key === 'arrowdown' || key === 's') keysRef.current.delete('down');
    else if (key === 'arrowleft' || key === 'a') keysRef.current.delete('left');
    else if (key === 'arrowright' || key === 'd') keysRef.current.delete('right');
  };

  // Click/tap directly on the SVG shaft nudges the rover toward the tapped spot
  const handleBoardClick = (event: React.MouseEvent<SVGSVGElement>) => {
    containerRef.current?.focus({ preventScroll: true });
    if (phaseRef.current !== 'idle' && phaseRef.current !== 'playing') return;
    startIfIdle();

    const rect = event.currentTarget.getBoundingClientRect();
    const tx = ((event.clientX - rect.left) / rect.width) * WORLD_W;
    const ty = ((event.clientY - rect.top) / rect.height) * WORLD_H;

    const dx = tx - roverRef.current.x;
    const dy = ty - roverRef.current.y;
    const dist = Math.hypot(dx, dy) || 1;
    const step = Math.min(dist, 42);
    roverRef.current = {
      x: Math.max(36, Math.min(WORLD_W - 36, roverRef.current.x + (dx / dist) * step)),
      y: Math.max(66, Math.min(WORLD_H - 42, roverRef.current.y + (dy / dist) * step)),
    };
    if (Math.abs(dx) > 4) facingRef.current = dx > 0 ? 1 : -1;
    setRover({ ...roverRef.current });
    setFacing(facingRef.current);
  };

  // Main simulation loop (smooth 60fps, respects prefers-reduced-motion gently)
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const currentPhase = phaseRef.current;

      // Move drifting gas hazards softly (paused on end/skip/reduced motion)
      if (!reduced && (currentPhase === 'idle' || currentPhase === 'playing')) {
        hazardsRef.current = hazardsRef.current.map((h) => {
          let nx = h.x + h.vx * dt;
          let ny = h.y + h.vy * dt;
          let nvx = h.vx;
          let nvy = h.vy;

          if (nvx !== 0 && (nx < h.minX || nx > h.maxX)) {
            nvx = -nvx;
            nx = Math.max(h.minX, Math.min(h.maxX, nx));
          }
          if (nvy !== 0 && (ny < 88 || ny > 176)) {
            nvy = -nvy;
            ny = Math.max(88, Math.min(176, ny));
          }
          return { ...h, x: nx, y: ny, vx: nvx, vy: nvy };
        });
      }

      if (currentPhase === 'idle' && !reduced) {
        // Gentle autonomous patrol in safe entry pocket — NO timer runs yet
        demoTimeRef.current += dt;
        const t = demoTimeRef.current;
        const prevX = roverRef.current.x;
        const nextX = 88 + Math.sin(t * 0.95) * 34;
        const nextY = 160 + Math.sin(t * 1.9) * 14;
        roverRef.current = { x: nextX, y: nextY };
        facingRef.current = nextX >= prevX ? 1 : -1;
        setRover({ ...roverRef.current });
        setFacing(facingRef.current);
        setHazards([...hazardsRef.current]);
      }

      if (currentPhase === 'playing') {
        // Countdown timer runs ONLY during active play
        timeLeftRef.current = Math.max(0, timeLeftRef.current - dt);
        if (invulnRef.current > 0) invulnRef.current = Math.max(0, invulnRef.current - dt);
        if (relayPulseRef.current > 0) {
          relayPulseRef.current = Math.max(0, relayPulseRef.current - dt);
          if (relayPulseRef.current === 0) setRelayFlash(false);
        }

        // Apply active movement input
        let mx = 0;
        let my = 0;
        if (keysRef.current.has('left')) mx -= 1;
        if (keysRef.current.has('right')) mx += 1;
        if (keysRef.current.has('up')) my -= 1;
        if (keysRef.current.has('down')) my += 1;

        if (mx !== 0 || my !== 0) {
          const mag = Math.hypot(mx, my) || 1;
          roverRef.current = {
            x: Math.max(36, Math.min(WORLD_W - 36, roverRef.current.x + (mx / mag) * ROVER_SPEED * dt)),
            y: Math.max(66, Math.min(WORLD_H - 42, roverRef.current.y + (my / mag) * ROVER_SPEED * dt)),
          };
          if (mx !== 0) {
            facingRef.current = mx > 0 ? 1 : -1;
            setFacing(facingRef.current);
          }
        }

        // Check beacon rescues
        let changedBeacons = false;
        beaconsRef.current = beaconsRef.current.map((b) => {
          if (b.rescued) return b;
          const dist = Math.hypot(roverRef.current.x - b.x, roverRef.current.y - b.y);
          if (dist < 30) {
            changedBeacons = true;
            relayPulseRef.current = 0.8;
            setRelayFlash(true);
            return { ...b, rescued: true };
          }
          return b;
        });

        // Compute simulated risk level based on closest gas pocket
        let minClearance = Infinity;
        for (const h of hazardsRef.current) {
          const d = Math.hypot(roverRef.current.x - h.x, roverRef.current.y - h.y) - h.r;
          if (d < minClearance) minClearance = d;
        }

        let currentRisk: RiskLevel = 'Safe';
        if (minClearance <= 8) currentRisk = 'Critical';
        else if (minClearance <= 36) currentRisk = 'Caution';

        if (RISK_RANK[currentRisk] > RISK_RANK[peakRiskRef.current]) {
          peakRiskRef.current = currentRisk;
          setPeakRisk(currentRisk);
        }

        // Take safety hit when entering critical gas pocket (with brief grace cooldown)
        if (currentRisk === 'Critical' && invulnRef.current <= 0) {
          safetyRef.current = Math.max(0, safetyRef.current - 1);
          invulnRef.current = 1.2;
          setSafety(safetyRef.current);
          setHitFlash(true);
          window.setTimeout(() => setHitFlash(false), 320);
        }

        setRover({ ...roverRef.current });
        setHazards([...hazardsRef.current]);
        setTimeLeft(timeLeftRef.current);
        setRisk(currentRisk);
        if (changedBeacons) setBeacons([...beaconsRef.current]);

        // Win / End conditions
        const allRescued = beaconsRef.current.every((b) => b.rescued);
        if (allRescued) {
          setPhaseSync('won');
        } else if (timeLeftRef.current <= 0 || safetyRef.current <= 0) {
          setPhaseSync('ended');
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [setPhaseSync]);

  // Simulated 6-channel ESP32 sensor bar values reacting to current risk
  const sensorBars =
    risk === 'Critical'
      ? [92, 86, 78, 94, 80, 88]
      : risk === 'Caution'
        ? [62, 54, 68, 49, 58, 64]
        : [24, 30, 22, 28, 19, 26];

  const isGameOver = phase === 'won' || phase === 'ended' || phase === 'skipped';

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onFocus={() => setIsFocused(true)}
      onBlur={() => {
        setIsFocused(false);
        keysRef.current.clear();
      }}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      role="region"
      aria-label="Mine Minds interactive rover rescue game. Focus here to steer with arrow keys or WASD, or use the direction buttons below."
      className={`relative w-full bg-[#15110F] border ${
        isFocused ? 'border-[#E8862E]' : 'border-[#EFE6D2]/25'
      } p-3 sm:p-4 text-[#EFE6D2] focus:outline-none`}
    >
      {/* Single short instruction line + Skip */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <p className="poster-body text-base text-[#EFE6D2] m-0">
          Steer the rover to all 3 beacons and dodge the gas clouds.
        </p>
        <div className="flex items-center gap-2">
          {!isGameOver ? (
            <button
              type="button"
              data-cursor="skip"
              onClick={() => setPhaseSync('skipped')}
              className="border border-[#EFE6D2]/45 bg-transparent hover:border-[#E8862E] text-[#EFE6D2] px-3 py-1 poster-body text-sm cursor-pointer transition-colors"
            >
              Skip
            </button>
          ) : (
            <button
              type="button"
              data-cursor="replay"
              onClick={() => resetGame(true)}
              className="border border-[#E8862E] bg-[#E8862E] text-[#15110F] px-3.5 py-1 poster-body text-sm font-semibold cursor-pointer"
            >
              Play again
            </button>
          )}
        </div>
      </div>

      {/* Live status & progress strip (14px min labels) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 poster-body text-[17px]">
        <div className="border border-[#EFE6D2]/22 bg-[#1E1815] px-3 py-1.5 flex items-center justify-between gap-2">
          <span className="text-[#EFE6D2]/78 text-[14px]">Beacons</span>
          <strong className="text-[#F7C843]" data-testid="mm-beacons">
            {rescuedCount}/3
          </strong>
        </div>
        <div className="border border-[#EFE6D2]/22 bg-[#1E1815] px-3 py-1.5 flex items-center justify-between gap-2">
          <span className="text-[#EFE6D2]/78 text-[14px]">Safety</span>
          <strong className={safety <= 1 ? 'text-[#E0452F]' : 'text-[#3E8C84]'} data-testid="mm-safety">
            {safety}/{MAX_SAFETY}
          </strong>
        </div>
        <div className="border border-[#EFE6D2]/22 bg-[#1E1815] px-3 py-1.5 flex items-center justify-between gap-2">
          <span className="text-[#EFE6D2]/78 text-[14px]">Timer</span>
          <strong className="text-[#EFE6D2]" data-testid="mm-timer">
            {phase === 'idle' ? 'Ready' : `${Math.ceil(timeLeft)}s`}
          </strong>
        </div>
        <div className="border border-[#EFE6D2]/22 bg-[#1E1815] px-3 py-1.5 flex items-center justify-between gap-2">
          <span className="text-[#EFE6D2]/78 text-[14px]">Risk (sim)</span>
          <strong
            className="text-[14px] uppercase tracking-wider"
            style={{ color: RISK_COLOR[risk] }}
            data-testid="mm-risk"
          >
            {risk}
          </strong>
        </div>
      </div>

      {/* Custom SVG underground mine shaft cross-section OR full-flow summary card (never clips on 375px) */}
      {isGameOver ? (
        <div
          role="status"
          aria-live="polite"
          className="w-full min-h-[220px] border border-[#E8862E]/60 bg-[#100D0B] flex flex-col items-center justify-center text-center px-5 py-7 gap-3"
        >
          <p className="poster-eyebrow text-[#E8862E] m-0">
            {phase === 'won' ? 'All beacons reached' : phase === 'skipped' ? 'Game skipped' : 'Shift ended'}
          </p>
          <h4 className="poster-display text-3xl text-[#EFE6D2] m-0">
            {phase === 'won'
              ? 'Rescue route clear'
              : phase === 'skipped'
                ? 'Mine Minds snapshot'
                : `${rescuedCount} of 3 beacons reached`}
          </h4>
          <p className="poster-body text-base text-[#EFE6D2]/90 max-w-md m-0">
            {phase === 'skipped'
              ? 'Real project: 6 ESP32 sensor channels via WebSocket (2 s updates) + Random Forest risk model (98% accuracy on 6,000 synthetic samples).'
              : `Peak simulated risk: ${peakRisk} · Safety left: ${safety}/${MAX_SAFETY} · Time left: ${Math.ceil(timeLeft)}s`}
          </p>
          <button
            type="button"
            data-cursor="replay"
            onClick={() => resetGame(true)}
            className="mt-2 border border-[#E8862E] bg-[#E8862E] text-[#15110F] px-5 py-2.5 poster-body text-base font-semibold cursor-pointer"
          >
            Play again
          </button>
        </div>
      ) : (
        <div className="relative w-full aspect-[560/300] border border-[#EFE6D2]/25 overflow-hidden bg-[#0A0D14]">
          <svg
            viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
            onClick={handleBoardClick}
            className="w-full h-full block cursor-crosshair select-none"
            data-testid="mm-svg"
          >
          <defs>
            <pattern id="mineRockHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
              <line x1="0" y1="0" x2="0" y2="8" stroke="#EFE6D2" strokeOpacity="0.08" strokeWidth="1" />
            </pattern>
            <pattern id="gasHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="#E8862E" strokeOpacity="0.48" strokeWidth="1.2" />
            </pattern>
            <linearGradient id="roverBeam" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#EFE6D2" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#EFE6D2" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Upper rock ceiling & surface shaft opening */}
          <path
            d="M0 0 H560 V54 Q460 40 370 52 T190 48 Q120 44 106 58 H40 V0 Z"
            fill="#172024"
          />
          <path
            d="M0 0 H560 V54 Q460 40 370 52 T190 48 Q120 44 106 58 H40 V0 Z"
            fill="url(#mineRockHatch)"
          />
          <line x1="0" y1="54" x2="560" y2="54" stroke="#EFE6D2" strokeOpacity="0.28" strokeWidth="1" />

          {/* Surface relay tower receiving WebSocket ping */}
          <g transform="translate(56 8)">
            <path d="M10 46 L18 14 L26 46" stroke="#EFE6D2" strokeOpacity="0.7" strokeWidth="1.2" fill="none" />
            <circle cx="18" cy="11" r={relayFlash ? 6 : 3} fill="#E8862E" fillOpacity={relayFlash ? 0.95 : 0.65} />
            {relayFlash && (
              <circle cx="18" cy="11" r="14" stroke="#E8862E" strokeOpacity="0.8" strokeWidth="1.2" fill="none" />
            )}
          </g>

          {/* Mine tunnel floor with subtle track sleepers */}
          <path
            d="M0 264 Q140 256 280 266 T560 260 V300 H0 Z"
            fill="#141820"
          />
          <line x1="0" y1="264" x2="560" y2="264" stroke="#EFE6D2" strokeOpacity="0.32" strokeWidth="1.2" />

          {/* Timber support beams along tunnel */}
          {[126, 268, 412].map((bx) => (
            <g key={bx} stroke="#EFE6D2" strokeOpacity="0.16" strokeWidth="4">
              <line x1={bx} y1="54" x2={bx} y2="264" />
              <line x1={bx - 16} y1="60" x2={bx + 16} y2="60" strokeWidth="3" />
            </g>
          ))}

          {/* Drifting gas hazard pockets */}
          {hazards.map((h) => (
            <g key={h.id}>
              <circle cx={h.x} cy={h.y} r={h.r} fill="url(#gasHatch)" />
              <circle
                cx={h.x}
                cy={h.y}
                r={h.r}
                fill="#E8862E"
                fillOpacity="0.14"
                stroke="#E8862E"
                strokeOpacity="0.72"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <text
                x={h.x}
                y={h.y + 4}
                textAnchor="middle"
                fill="#EFE6D2"
                fontSize="11"
                fontFamily="Karla, sans-serif"
                letterSpacing="1.2"
              >
                GAS
              </text>
            </g>
          ))}

          {/* Rescue beacons (miners' helmet lamps) */}
          {beacons.map((b) => (
            <g key={b.id}>
              {!b.rescued && (
                <>
                  <circle cx={b.x} cy={b.y} r="22" fill="#3E8C84" fillOpacity="0.18" />
                  <circle
                    cx={b.x}
                    cy={b.y}
                    r="13"
                    fill="#142326"
                    stroke="#3E8C84"
                    strokeWidth="1.6"
                  />
                  <circle cx={b.x} cy={b.y} r="4.5" fill="#EFE6D2" />
                </>
              )}
              {b.rescued && (
                <g>
                  <circle cx={b.x} cy={b.y} r="13" fill="#3E8C84" fillOpacity="0.28" stroke="#EFE6D2" strokeWidth="1.4" />
                  <path
                    d={`M${b.x - 5} ${b.y} l3.5 3.5 l7 -7`}
                    stroke="#EFE6D2"
                    strokeWidth="2"
                    fill="none"
                    strokeLinecap="round"
                  />
                </g>
              )}
              <text
                x={b.x}
                y={b.y + 27}
                textAnchor="middle"
                fill={b.rescued ? '#3E8C84' : '#EFE6D2'}
                fontSize="11"
                fontFamily="Karla, sans-serif"
                letterSpacing="1.5"
              >
                {b.rescued ? 'SAFE' : b.label}
              </text>
            </g>
          ))}

          {/* ESP32 Rescue Rover */}
          <g transform={`translate(${rover.x} ${rover.y})`}>
            {/* Headlamp cone */}
            <path
              d={facing >= 0 ? 'M14 -4 L92 -28 V24 Z' : 'M-14 -4 L-92 -28 V24 Z'}
              fill="url(#roverBeam)"
            />
            {/* Rover body */}
            <rect
              x="-16"
              y="-10"
              width="32"
              height="16"
              fill={hitFlash ? '#E8862E' : '#EFE6D2'}
              stroke="#15110F"
              strokeWidth="1.5"
            />
            {/* ESP32 mast & sensor dot */}
            <line x1="0" y1="-10" x2="0" y2="-20" stroke="#EFE6D2" strokeWidth="1.8" />
            <circle cx="0" cy="-22" r="3.4" fill={RISK_COLOR[risk]} stroke="#15110F" strokeWidth="1" />
            {/* Headlamp lens */}
            <circle cx={facing >= 0 ? 15 : -15} cy="-3" r="2.6" fill="#E8862E" />
            {/* Tracked wheels */}
            <rect x="-18" y="5" width="36" height="8" rx="4" fill="#172B30" stroke="#EFE6D2" strokeWidth="1.2" />
            <circle cx="-11" cy="9" r="2.2" fill="#EFE6D2" />
            <circle cx="0" cy="9" r="2.2" fill="#EFE6D2" />
            <circle cx="11" cy="9" r="2.2" fill="#EFE6D2" />
          </g>
        </svg>
      </div>
      )}

      {/* Simulated 6-channel ESP32 sensor strip + large phone-friendly direction controls */}
      <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="poster-body text-sm text-[#EFE6D2]/85 m-0 mb-1.5">
            Simulated 6-channel telemetry <span className="text-[#3E8C84]">(simulation)</span>
          </p>
          <div
            className="grid grid-cols-6 gap-2 h-11 border border-[#EFE6D2]/22 bg-[#1E1815] px-2.5 py-2 items-end"
            data-testid="mm-telemetry"
            aria-hidden="true"
          >
            {sensorBars.map((val, i) => (
              <div key={i} className="flex flex-col items-center justify-end h-full">
                <span
                  className="block w-full transition-all duration-200"
                  style={{
                    height: `${Math.max(6, Math.round((val / 100) * 26))}px`,
                    backgroundColor:
                      val > 75 ? '#E8862E' : val > 48 ? '#E8862E' : '#3E8C84',
                  }}
                />
              </div>
            ))}
          </div>
          <p className="poster-body text-sm text-[#EFE6D2]/70 m-0 mt-1.5">
            {isFocused
              ? 'Arrows / WASD active — click outside to scroll page.'
              : 'Click board to use arrow keys — page scrolling stays free.'}
          </p>
        </div>

        {/* Large bordered direction pad (comfortable at 375px & touch devices) */}
        <div
          className="grid grid-cols-3 gap-2 self-center shrink-0"
          role="group"
          aria-label="Rover direction buttons"
        >
          <span />
          <button
            type="button"
            aria-label="Move rover up"
            onPointerDown={() => {
              nudgeRover('up', 14);
              setVirtualKey('up', true);
            }}
            onPointerUp={() => setVirtualKey('up', false)}
            onPointerLeave={() => setVirtualKey('up', false)}
            onPointerCancel={() => setVirtualKey('up', false)}
            onClick={(e) => {
              if (e.detail === 0) nudgeRover('up', 26);
            }}
            className="w-14 h-14 border-2 border-[#EFE6D2]/60 bg-[#1E1815] text-[#EFE6D2] active:bg-[#E8862E] active:text-[#15110F] poster-body text-xl font-bold flex items-center justify-center cursor-pointer"
          >
            ↑
          </button>
          <span />
          <button
            type="button"
            aria-label="Move rover left"
            onPointerDown={() => {
              nudgeRover('left', 14);
              setVirtualKey('left', true);
            }}
            onPointerUp={() => setVirtualKey('left', false)}
            onPointerLeave={() => setVirtualKey('left', false)}
            onPointerCancel={() => setVirtualKey('left', false)}
            onClick={(e) => {
              if (e.detail === 0) nudgeRover('left', 26);
            }}
            className="w-14 h-14 border-2 border-[#EFE6D2]/60 bg-[#1E1815] text-[#EFE6D2] active:bg-[#E8862E] active:text-[#15110F] poster-body text-xl font-bold flex items-center justify-center cursor-pointer"
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Move rover down"
            onPointerDown={() => {
              nudgeRover('down', 14);
              setVirtualKey('down', true);
            }}
            onPointerUp={() => setVirtualKey('down', false)}
            onPointerLeave={() => setVirtualKey('down', false)}
            onPointerCancel={() => setVirtualKey('down', false)}
            onClick={(e) => {
              if (e.detail === 0) nudgeRover('down', 26);
            }}
            className="w-14 h-14 border-2 border-[#EFE6D2]/60 bg-[#1E1815] text-[#EFE6D2] active:bg-[#E8862E] active:text-[#15110F] poster-body text-xl font-bold flex items-center justify-center cursor-pointer"
          >
            ↓
          </button>
          <button
            type="button"
            aria-label="Move rover right"
            onPointerDown={() => {
              nudgeRover('right', 14);
              setVirtualKey('right', true);
            }}
            onPointerUp={() => setVirtualKey('right', false)}
            onPointerLeave={() => setVirtualKey('right', false)}
            onPointerCancel={() => setVirtualKey('right', false)}
            onClick={(e) => {
              if (e.detail === 0) nudgeRover('right', 26);
            }}
            className="w-14 h-14 border-2 border-[#EFE6D2]/60 bg-[#1E1815] text-[#EFE6D2] active:bg-[#E8862E] active:text-[#15110F] poster-body text-xl font-bold flex items-center justify-center cursor-pointer"
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
