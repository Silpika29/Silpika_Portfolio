import { useCallback, useEffect, useRef, useState } from 'react';

const INTRO_SESSION_KEY = 'mission-to-orbit:intro-seen';
const INTRO_DURATION = 2.8; // seconds
const REDUCED_FADE_DURATION = 0.3; // seconds

const COLORS = {
  bg: '#0B0908',
  steel: '#D8DEE4',
  spark: '#FFF1B8',
  ember: '#FF7A1A',
  smoke: '#8A817A',
  sheath: '#6E1914',
  sheathDark: '#3E0D0A',
  sheathHighlight: '#9A2E25',
  wrap: '#1A1614',
  gold: '#C8A35E',
};

interface IntroCountdownProps {
  prefersReducedMotion: boolean;
  onComplete: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  isEmber: boolean;
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  grow: number;
  life: number;
  maxLife: number;
  alpha: number;
}

function hasSeenIntroThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeen(): void {
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    // Ignore storage restriction
  }
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInCubic(t: number): number {
  return t * t * t;
}

/**
 * Original minimal horizontal katana + dark red sheath SVG.
 * Drawn in a wide 1000x200 coordinate box, centered horizontally at 70% viewport width (90% on phones).
 */
function KatanaArtwork({
  bladeSlideProgress,
  glintProgress,
  opacity,
  katanaWidthPct,
}: {
  bladeSlideProgress: number;
  glintProgress: number;
  opacity: number;
  katanaWidthPct: string;
}) {
  // Coordinates in 1000x200 space:
  // Sheath (saya) rests on left: x 60..540 (length 480)
  // Sheath mouth (koiguchi) at x = 540
  // Blade slides out to the RIGHT from inside the sheath (when slide=0, blade+guard sit flush against sheath mouth; when slide=1, blade is fully exposed extending right!)
  const maxSlide = 395;
  const slideX = easeOutCubic(bladeSlideProgress) * maxSlide;
  const glintActive = glintProgress > 0 && glintProgress < 1;
  // Glint sweeps along blade from guard (x=548) to tip (x=96)
  const glintX = 540 - glintProgress * 455;

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
      style={{ opacity }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1000 200"
        fill="none"
        style={{ width: katanaWidthPct, maxWidth: '1080px', height: 'auto', overflow: 'visible' }}
      >
        <defs>
          <linearGradient id="katanaSteel" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F1F5F8" />
            <stop offset="38%" stopColor={COLORS.steel} />
            <stop offset="72%" stopColor="#9AA4AE" />
            <stop offset="100%" stopColor="#5D656D" />
          </linearGradient>
          <linearGradient id="katanaHamon" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="50%" stopColor={COLORS.steel} stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.8" />
          </linearGradient>
          <linearGradient id="sayaRed" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={COLORS.sheathHighlight} />
            <stop offset="36%" stopColor={COLORS.sheath} />
            <stop offset="82%" stopColor={COLORS.sheathDark} />
            <stop offset="100%" stopColor="#260605" />
          </linearGradient>
          <linearGradient id="glintSweep" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={COLORS.spark} stopOpacity="0" />
            <stop offset="45%" stopColor={COLORS.spark} stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="100%" stopColor={COLORS.ember} stopOpacity="0" />
          </linearGradient>
          <clipPath id="bladeClip">
            <path d="M 540 88 L 118 93 Q 92 95 76 105 L 122 108 L 540 104 Z" />
          </clipPath>
        </defs>

        {/* Moving katana assembly: blade (left of guard) + round guard (tsuba) + wrapped handle (tsuka) */}
        <g transform={`translate(${slideX.toFixed(2)} 0)`}>
          {/* Curved steel blade extending left from guard inside sheath */}
          <path
            d="M 540 88 L 118 93 Q 92 95 76 105 L 122 108 L 540 104 Z"
            fill="url(#katanaSteel)"
            stroke="#2B3036"
            strokeWidth="0.9"
          />
          {/* Subtle ridge line (shinogi) */}
          <path d="M 538 94 L 116 98" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="0.9" />
          {/* Subtle wavy temper edge (hamon) */}
          <path
            d="M 532 102 Q 490 98 448 102 T 364 102 T 280 103 T 196 104 T 118 105"
            stroke="url(#katanaHamon)"
            strokeWidth="1.2"
            fill="none"
          />

          {/* Bright glint traveling from guard to tip */}
          {glintActive && (
            <g clipPath="url(#bladeClip)">
              <rect
                x={glintX - 42}
                y={74}
                width="84"
                height="48"
                fill="url(#glintSweep)"
                transform={`skewX(-28)`}
              />
            </g>
          )}
          {glintActive && (
            <g transform={`translate(${glintX.toFixed(1)} 98)`} opacity={Math.sin(glintProgress * Math.PI)}>
              <line x1="-24" y1="0" x2="24" y2="0" stroke={COLORS.spark} strokeWidth="1.6" strokeLinecap="round" />
              <line x1="0" y1="-16" x2="0" y2="16" stroke={COLORS.spark} strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="0" cy="0" r="4" fill={COLORS.spark} />
            </g>
          )}

          {/* Blade collar (habaki) */}
          <rect x="526" y="87" width="16" height="19" rx="1" fill={COLORS.gold} stroke="#4B3A18" strokeWidth="0.8" />

          {/* Round guard (tsuba) shown in side-perspective ellipse */}
          <ellipse cx="545" cy="96.5" rx="6" ry="26" fill="#231D19" stroke={COLORS.gold} strokeWidth="1.8" />
          <ellipse cx="543.5" cy="96.5" rx="2.8" ry="21" fill="#110E0C" stroke="#8C7346" strokeWidth="0.7" />

          {/* Wrapped handle (tsuka) */}
          <g>
            <path d="M 551 86 L 718 89 Q 726 96.5 718 106 L 551 107 Z" fill="#EFE6D2" fillOpacity="0.88" stroke="#181310" strokeWidth="1.2" />
            {/* Dark diamond cord wrapping (ito) */}
            {Array.from({ length: 10 }, (_, i) => {
              const wx = 556 + i * 16;
              return (
                <g key={i}>
                  <polygon points={`${wx},86 ${wx + 8},96.5 ${wx},107 ${wx - 5},96.5`} fill={COLORS.wrap} />
                  <path d={`M ${wx + 4} 86 L ${wx + 12} 107`} stroke={COLORS.wrap} strokeWidth="3.2" />
                  <path d={`M ${wx + 12} 86 L ${wx + 4} 107`} stroke="#2B2421" strokeWidth="2.4" />
                </g>
              );
            })}
            {/* End cap (kashira) */}
            <rect x="712" y="88" width="10" height="19" rx="2" fill="#201A17" stroke={COLORS.gold} strokeWidth="1.1" />
          </g>
        </g>

        {/* Dark red lacquered sheath (saya) anchored on the left — masks the inner portion of the blade */}
        <g transform={`translate(${(-easeOutCubic(bladeSlideProgress) * 55).toFixed(2)} 0)`}>
          <path
            d="M 526 83 L 116 88 Q 74 90 58 99 Q 54 103 58 108 Q 78 114 118 113 L 526 110 Z"
            fill="url(#sayaRed)"
            stroke="#1F0605"
            strokeWidth="1.4"
          />
          {/* Subtle lacquer sheen stripe */}
          <path
            d="M 518 89 L 116 93 Q 84 95 68 100"
            stroke="#D97468"
            strokeOpacity="0.45"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Sheath end cap (kojiri) */}
          <path d="M 88 89 L 60 96 Q 53 102 62 110 L 88 113 Z" fill="#1F0C0A" stroke={COLORS.gold} strokeOpacity="0.55" strokeWidth="0.9" />
          {/* Wrapped cord tie (sageo) */}
          <rect x="406" y="83" width="38" height="28" rx="1" fill="#1A1110" stroke={COLORS.gold} strokeOpacity="0.7" strokeWidth="0.9" />
          <line x1="414" y1="83" x2="414" y2="111" stroke={COLORS.sheathHighlight} strokeWidth="2.4" />
          <line x1="425" y1="83" x2="425" y2="111" stroke={COLORS.sheathHighlight} strokeWidth="2.4" />
          <line x1="436" y1="83" x2="436" y2="111" stroke={COLORS.sheathHighlight} strokeWidth="2.4" />
          {/* Draped tassel cord */}
          <path d="M 418 111 Q 412 128 424 138 Q 436 146 452 139" stroke="#2D1513" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M 418 111 Q 412 128 424 138 Q 436 146 452 139" stroke={COLORS.sheathHighlight} strokeWidth="1.2" strokeOpacity="0.7" fill="none" strokeLinecap="round" />
          {/* Sheath mouth collar (koiguchi) */}
          <rect x="521" y="81.5" width="12" height="30" rx="1.5" fill="#1A0E0C" stroke={COLORS.gold} strokeWidth="1.4" />
          {/* Warm spark glow right at sheath mouth during draw */}
          {bladeSlideProgress > 0.02 && bladeSlideProgress < 0.98 && (
            <circle
              cx="534"
              cy="96.5"
              r={10 + Math.sin(bladeSlideProgress * Math.PI) * 14}
              fill={COLORS.spark}
              fillOpacity={0.32 * Math.sin(bladeSlideProgress * Math.PI)}
            />
          )}
        </g>
      </svg>
    </div>
  );
}

/**
 * 2.8s Katana Unsheathing Intro (Canvas particles + SVG blade + diagonal split reveal)
 */
export function IntroCountdown({
  prefersReducedMotion,
  onComplete,
}: IntroCountdownProps) {
  const [shouldShow, setShouldShow] = useState(() => !hasSeenIntroThisSession());
  const [elapsed, setElapsed] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );
  const [reducedFading, setReducedFading] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const skippingRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const sparksRef = useRef<Spark[]>([]);
  const smokeRef = useRef<SmokePuff[]>([]);
  const spawnedSparksRef = useRef(0);
  const lastSmokeTimeRef = useRef(0);
  const lastEmberTimeRef = useRef(0);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    markIntroSeen();
    document.body.style.overflow = '';
    setShouldShow(false);
    onComplete();
  }, [onComplete]);

  const handleSkip = useCallback(() => {
    if (completedRef.current || skippingRef.current) return;
    skippingRef.current = true;
    markIntroSeen();
    document.body.style.overflow = '';
    setReducedFading(true);
    window.setTimeout(() => finishIntro(), 180);
  }, [finishIntro]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Scroll lock + Escape to skip
  useEffect(() => {
    if (!shouldShow) {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleSkip();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [shouldShow, onComplete, handleSkip]);

  // Reduced motion = calm 0.3s fade
  useEffect(() => {
    if (!shouldShow || !prefersReducedMotion) return;
    const t1 = window.setTimeout(() => setReducedFading(true), 20);
    const t2 = window.setTimeout(() => finishIntro(), REDUCED_FADE_DURATION * 1000 + 30);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [shouldShow, prefersReducedMotion, finishIntro]);

  // Main 2.8s timeline + Canvas particle loop (sparks with trails/gravity, smoke puffs, embers)
  useEffect(() => {
    if (!shouldShow || prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Deterministic seeded PRNG for reliable rich bursts
    let seed = 42917;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const tick = (now: number) => {
      if (completedRef.current) return;
      if (startTimeRef.current === null) startTimeRef.current = now;
      const t = (now - startTimeRef.current) / 1000;
      setElapsed(Math.min(t, INTRO_DURATION));

      const w = window.innerWidth;
      const h = window.innerHeight;
      const katanaW = Math.min(w * (w < 640 ? 0.9 : 0.7), 1080);
      const katanaLeft = (w - katanaW) / 2;
      const cy = h / 2;
      const scale = katanaW / 1000;

      // Sheath mouth world coordinates (shifts left gently during draw 0.4-1.2s)
      const slideP = clamp01((t - 0.4) / 0.8);
      const mouthX = katanaLeft + (526 - easeOutCubic(slideP) * 55) * scale;
      const mouthY = cy - 3 * scale;

      // 0.4–1.2s: Emit ~72 sparks with short trails and gravity where blade exits sheath
      if (t >= 0.4 && t <= 1.2 && spawnedSparksRef.current < 72) {
        const targetCount = Math.floor(slideP * 72);
        while (spawnedSparksRef.current < targetCount) {
          spawnedSparksRef.current += 1;
          const angle = -Math.PI * 0.88 + rand() * Math.PI * 1.4;
          const speed = 130 + rand() * 320;
          sparksRef.current.push({
            x: mouthX + (rand() - 0.5) * 6,
            y: mouthY + (rand() - 0.5) * 8,
            vx: Math.cos(angle) * speed * (rand() > 0.3 ? 1 : -0.6),
            vy: Math.sin(angle) * speed - 60,
            life: 0,
            maxLife: 0.36 + rand() * 0.44,
            size: 1.4 + rand() * 2.2,
            isEmber: false,
          });
        }
      }

      // 1.2–2.2s: Soft smoke puffs expanding and rising from the exposed blade
      if (t >= 1.15 && t <= 2.35 && t - lastSmokeTimeRef.current > 0.042) {
        lastSmokeTimeRef.current = t;
        const bx = katanaLeft + (470 + rand() * 380) * scale;
        smokeRef.current.push({
          x: bx,
          y: cy + (rand() - 0.5) * 14,
          vx: (rand() - 0.35) * 32,
          vy: -28 - rand() * 44,
          r: 20 + rand() * 26,
          grow: 28 + rand() * 30,
          life: 0,
          maxLife: 0.95 + rand() * 0.6,
          alpha: 0.34 + rand() * 0.16,
        });
      }

      // 1.2–2.3s: Small glowing orange embers rising gently
      if (t >= 1.2 && t <= 2.4 && t - lastEmberTimeRef.current > 0.032) {
        lastEmberTimeRef.current = t;
        const ex = katanaLeft + (475 + rand() * 425) * scale;
        sparksRef.current.push({
          x: ex,
          y: cy + (rand() - 0.5) * 10,
          vx: (rand() - 0.4) * 56,
          vy: -60 - rand() * 82,
          life: 0,
          maxLife: 0.72 + rand() * 0.55,
          size: 1.9 + rand() * 2.6,
          isEmber: true,
        });
      }

      // Render particles
      const dt = 1 / 60;
      ctx.clearRect(0, 0, w, h);

      // Smoke puffs (drifting away during split)
      for (let i = smokeRef.current.length - 1; i >= 0; i -= 1) {
        const s = smokeRef.current[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          smokeRef.current.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.r += s.grow * dt;
        const fade = Math.sin((s.life / s.maxLife) * Math.PI);
        const grad = ctx.createRadialGradient(s.x, s.y, s.r * 0.1, s.x, s.y, s.r);
        grad.addColorStop(0, `rgba(138,129,122,${(s.alpha * fade).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(138,129,122,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sparks (short trails + gravity) & rising orange embers
      for (let i = sparksRef.current.length - 1; i >= 0; i -= 1) {
        const p = sparksRef.current[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          sparksRef.current.splice(i, 1);
          continue;
        }
        const prevX = p.x;
        const prevY = p.y;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.isEmber) {
          p.vy -= 12 * dt; // gently buoyant embers
          p.vx *= 0.99;
        } else {
          p.vy += 490 * dt; // real gravity on metal sparks
          p.vx *= 0.98;
        }
        const alpha = 1 - p.life / p.maxLife;
        if (p.isEmber) {
          ctx.fillStyle = `rgba(255,122,26,${(alpha * 0.92).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Short glowing trail
          ctx.strokeStyle = alpha > 0.55
            ? `rgba(255,241,184,${alpha.toFixed(3)})`
            : `rgba(255,122,26,${alpha.toFixed(3)})`;
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prevX - p.vx * 0.018, prevY - p.vy * 0.018);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          // Hot core tip
          ctx.fillStyle = `rgba(255,241,184,${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (t >= INTRO_DURATION) {
        finishIntro();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [shouldShow, prefersReducedMotion, finishIntro]);

  if (!shouldShow) return null;

  // Timeline values
  const katanaOpacity = clamp01(elapsed / 0.4) * (1 - clamp01((elapsed - 2.0) / 0.25));
  const bladeSlideProgress = clamp01((elapsed - 0.4) / 0.8);
  const glintProgress = clamp01((elapsed - 1.2) / 0.5);
  const slashDraw = clamp01((elapsed - 1.7) / 0.22);
  const slashFade = elapsed > 2.0 ? 1 - clamp01((elapsed - 2.0) / 0.28) : 1;
  const splitProgress = easeInOutCubic(clamp01((elapsed - 2.0) / 0.8));
  const splitTranslate = splitProgress * 100; // % apart
  const katanaWidthPct = isMobile ? '90vw' : '70vw';

  // Diagonal split line: from (0%, 78%) to (100%, 22%)
  const topHalfStyle: React.CSSProperties = {
    clipPath: 'polygon(0% 0%, 100% 0%, 100% 22%, 0% 78%)',
    transform: `translate(${(-splitTranslate * 0.28).toFixed(2)}vw, ${(-splitTranslate * 0.92).toFixed(2)}vh)`,
    backgroundColor: COLORS.bg,
  };
  const bottomHalfStyle: React.CSSProperties = {
    clipPath: 'polygon(0% 78%, 100% 22%, 100% 100%, 0% 100%)',
    transform: `translate(${(splitTranslate * 0.28).toFixed(2)}vw, ${(splitTranslate * 0.92).toFixed(2)}vh)`,
    backgroundColor: COLORS.bg,
  };

  if (prefersReducedMotion) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Intro"
        onClick={handleSkip}
        className="fixed inset-0 z-[120] transition-opacity duration-300"
        style={{
          backgroundColor: COLORS.bg,
          opacity: reducedFading ? 0 : 1,
          pointerEvents: reducedFading ? 'none' : 'auto',
        }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleSkip();
          }}
          className="poster-btn-secondary fixed bottom-6 right-6 z-[130] py-2 px-4 text-[14px]"
        >
          Skip
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Opening animation"
      data-intro-overlay
      data-intro-t={elapsed.toFixed(2)}
      onClick={handleSkip}
      className="fixed inset-0 z-[120] overflow-hidden cursor-pointer select-none transition-opacity duration-200"
      style={{
        opacity: skippingRef.current || reducedFading ? 0 : 1,
      }}
    >
      {/* Upper split half */}
      <div className="absolute inset-0 will-change-transform" style={topHalfStyle}>
        <KatanaArtwork
          bladeSlideProgress={bladeSlideProgress}
          glintProgress={glintProgress}
          opacity={katanaOpacity}
          katanaWidthPct={katanaWidthPct}
        />
        {elapsed >= 1.9 && (
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
            <line x1="0" y1="780" x2="1000" y2="220" stroke={COLORS.steel} strokeOpacity="0.65" strokeWidth="2.4" />
          </svg>
        )}
      </div>

      {/* Lower split half */}
      <div className="absolute inset-0 will-change-transform" style={bottomHalfStyle}>
        <KatanaArtwork
          bladeSlideProgress={bladeSlideProgress}
          glintProgress={glintProgress}
          opacity={katanaOpacity}
          katanaWidthPct={katanaWidthPct}
        />
        {elapsed >= 1.9 && (
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
            <line x1="0" y1="780" x2="1000" y2="220" stroke={COLORS.ember} strokeOpacity="0.7" strokeWidth="2.4" />
          </svg>
        )}
      </div>

      {/* Single diagonal slash line crossing the whole screen (1.7–2.0s), NO white flash */}
      {elapsed >= 1.7 && slashFade > 0.01 && (
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full z-[122]"
          style={{ opacity: slashFade }}
          aria-hidden="true"
        >
          {/* Subtle ember glow along the slash */}
          <line
            x1="0"
            y1="780"
            x2={easeInCubic(slashDraw) * 1000}
            y2={780 - easeInCubic(slashDraw) * 560}
            stroke={COLORS.ember}
            strokeOpacity="0.65"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Razor steel/spark slash core */}
          <line
            x1="0"
            y1="780"
            x2={easeInCubic(slashDraw) * 1000}
            y2={780 - easeInCubic(slashDraw) * 560}
            stroke={COLORS.spark}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      )}

      {/* Full-screen particle canvas: sparks with trails & gravity, smoke puffs, embers */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-[124]"
        aria-hidden="true"
      />

      {/* Skip button — bottom right from 0.0s */}
      <button
        type="button"
        data-intro-skip
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="poster-btn-secondary fixed bottom-6 right-6 z-[130] py-2 px-4 text-[14px]"
        style={{ backgroundColor: 'rgba(11, 9, 8, 0.85)' }}
      >
        Skip
      </button>
    </div>
  );
}
