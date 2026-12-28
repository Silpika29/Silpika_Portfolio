import { useCallback, useEffect, useRef, useState } from 'react';

const INTRO_SESSION_KEY = 'mission-to-orbit:intro-seen';
const INTRO_DURATION = 2.8; // seconds
const REDUCED_FADE_DURATION = 0.3; // seconds
const KATANA_TILT_DEG = -12;
const KATANA_TILT_RAD = (KATANA_TILT_DEG * Math.PI) / 180;

const COLORS = {
  bg: '#0B0908',
  steel: '#D8DEE4',
  spark: '#FFF1B8',
  ember: '#FF7A1A',
  smoke: '#8A817A',
  sheath: '#731A14',
  sheathDark: '#380A08',
  sheathHighlight: '#B4382D',
  wrap: '#181412',
  wrapEdge: '#2D2623',
  gold: '#D4AD63',
  goldDark: '#6A4E1D',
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
  width: number;
  trailLen: number;
  isEmber: boolean;
}

interface SmokeCloud {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  grow: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  alpha: number;
  spriteIdx: number;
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
 * Generates an organic multi-octave swirling value-noise cloud sprite (offscreen canvas)
 * so smoke renders as rich volumetric clouds covering ~60% of the viewport at 60fps.
 */
function buildNoiseCloudSprite(seedOffset: number): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Hash-based smooth 2D value noise
  const hash = (ix: number, iy: number) => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seedOffset, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };

  const smooth = (t: number) => t * t * (3 - 2 * t);
  const vnoise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smooth(x - ix);
    const fy = smooth(y - iy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const d = hash(ix, iy + 1);
    const e = hash(ix + 1, iy + 1);
    return a + (b - a) * fx + (d - a) * fy + (a - b - d + e) * fx * fy;
  };

  const fbm = (x: number, y: number) => {
    let sum = 0;
    let amp = 0.52;
    let freq = 1;
    for (let o = 0; o < 4; o += 1) {
      sum += amp * vnoise(x * freq, y * freq);
      freq *= 2.08;
      amp *= 0.48;
    }
    return sum;
  };

  const half = size / 2;
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const dx = (px - half) / half;
      const dy = (py - half) / half;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist >= 1) continue;

      // Subtle swirl warp for organic billowing smoke tendrils
      const angle = Math.atan2(dy, dx);
      const swirl = (1 - dist) * 1.45;
      const sx = Math.cos(angle + swirl) * dist * 2.4 + 4.1;
      const sy = Math.sin(angle + swirl) * dist * 2.4 + 7.3;

      const n = fbm(sx, sy);
      const radial = Math.pow(1 - dist, 1.45);
      const density = clamp01((n - 0.18) * 1.55) * radial;

      // Warm charcoal-to-ash tone tinted near #8A817A
      const idx = (py * size + px) * 4;
      data[idx] = Math.round(118 + n * 52);
      data[idx + 1] = Math.round(108 + n * 46);
      data[idx + 2] = Math.round(102 + n * 40);
      data[idx + 3] = Math.round(density * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * Helper computing the exact blade edge curve point (in SVG 1000x320 space)
 * transformed into screen coordinates taking into account 90vw width and -12° tilt.
 */
function svgToScreen(
  sx: number,
  sy: number,
  viewportW: number,
  viewportH: number,
): { x: number; y: number } {
  const katanaW = viewportW * 0.9;
  const scale = katanaW / 1000;
  const lx = (sx - 500) * scale;
  const ly = (sy - 160) * scale;
  const cos = Math.cos(KATANA_TILT_RAD);
  const sin = Math.sin(KATANA_TILT_RAD);
  return {
    x: viewportW / 2 + lx * cos - ly * sin,
    y: viewportH / 2 + lx * sin + ly * cos,
  };
}

/**
 * Bold original katana SVG (~4x thicker, graceful curve, wavy temper line,
 * ornate round guard, textured rayskin + diamond-wrapped handle, deep red sheath).
 * ViewBox 1000x320 centered at 90vw width, tilted -12°.
 */
function KatanaArtwork({
  bladeSlideProgress,
  glintProgress,
  flameIntensity,
  opacity,
}: {
  bladeSlideProgress: number;
  glintProgress: number;
  flameIntensity: number;
  opacity: number;
}) {
  const easedSlide = easeOutCubic(bladeSlideProgress);
  const slideX = easedSlide * 370;
  const sheathShiftX = -easedSlide * 46;
  const glintActive = glintProgress > 0 && glintProgress < 1;
  const glintX = 562 - glintProgress * 465;

  // Exposed curved cutting edge path for orange-to-white SVG flame glow
  const exposedEdgePath = 'M 564 176 Q 375 186 205 180 Q 130 176 72 152';

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
      style={{ opacity }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1000 320"
        fill="none"
        style={{
          width: '90vw',
          height: 'auto',
          overflow: 'visible',
          transform: `rotate(${KATANA_TILT_DEG}deg)`,
          transformOrigin: '50% 50%',
        }}
      >
        <defs>
          <linearGradient id="katanaSteelV2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F4F7FA" />
            <stop offset="28%" stopColor={COLORS.steel} />
            <stop offset="56%" stopColor="#8F9BA6" />
            <stop offset="76%" stopColor="#CFD7DE" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
          <linearGradient id="flameEdgeGrad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="30%" stopColor={COLORS.spark} stopOpacity="0.95" />
            <stop offset="68%" stopColor={COLORS.ember} stopOpacity="0.82" />
            <stop offset="100%" stopColor="#D63B14" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="sayaCrimson" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={COLORS.sheathHighlight} />
            <stop offset="26%" stopColor={COLORS.sheath} />
            <stop offset="76%" stopColor={COLORS.sheathDark} />
            <stop offset="100%" stopColor="#1B0403" />
          </linearGradient>
          <linearGradient id="goldFit" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F1D696" />
            <stop offset="48%" stopColor={COLORS.gold} />
            <stop offset="100%" stopColor={COLORS.goldDark} />
          </linearGradient>
          <linearGradient id="glintBeamV2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={COLORS.spark} stopOpacity="0" />
            <stop offset="45%" stopColor={COLORS.spark} stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="100%" stopColor={COLORS.ember} stopOpacity="0" />
          </linearGradient>
          <filter id="edgeFlameBlur" x="-15%" y="-80%" width="130%" height="260%">
            <feGaussianBlur stdDeviation="5.5" />
          </filter>
          <clipPath id="bladeClipV2">
            {/* Curved katana blade silhouette (~4x thicker!) */}
            <path d="M 568 128 Q 378 144 198 138 Q 112 134 62 108 L 72 152 Q 130 176 205 180 Q 375 186 568 176 Z" />
          </clipPath>
        </defs>

        {/* MOVING KATANA ASSEMBLY: curved steel blade + detailed guard + diamond wrapped handle */}
        <g transform={`translate(${slideX.toFixed(2)} 0)`}>
          {/* Original orange-to-white flame halo along the curved cutting edge */}
          {flameIntensity > 0.02 && (
            <g opacity={flameIntensity}>
              <path
                d={exposedEdgePath}
                stroke={COLORS.ember}
                strokeWidth="22"
                strokeLinecap="round"
                fill="none"
                filter="url(#edgeFlameBlur)"
                opacity="0.72"
              />
              <path
                d={exposedEdgePath}
                stroke={COLORS.spark}
                strokeWidth="9"
                strokeLinecap="round"
                fill="none"
                filter="url(#edgeFlameBlur)"
                opacity="0.9"
              />
              <path
                d={exposedEdgePath}
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          )}

          {/* Bold curved steel blade (~4x thicker profile with upswept kissaki tip) */}
          <path
            d="M 568 128 Q 378 144 198 138 Q 112 134 62 108 L 72 152 Q 130 176 205 180 Q 375 186 568 176 Z"
            fill="url(#katanaSteelV2)"
            stroke="#1E2329"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Forged ridge bevel (shinogi) */}
          <path
            d="M 566 146 Q 376 158 198 153 Q 118 148 74 128"
            stroke="#FFFFFF"
            strokeOpacity="0.72"
            strokeWidth="2"
            fill="none"
          />

          {/* Tip bevel line (yokote) */}
          <path d="M 118 130 Q 114 150 112 170" stroke="#363E47" strokeOpacity="0.75" strokeWidth="1.6" fill="none" />

          {/* Prominent midare wave temper line (hamon) */}
          <path
            d="M 556 168 Q 528 156 502 169 Q 474 154 446 169 Q 418 155 390 171 Q 360 156 332 171 Q 302 155 274 170 Q 246 154 218 168 Q 190 153 162 166 Q 132 152 104 160 Q 86 149 72 146"
            stroke="#FFFFFF"
            strokeOpacity="0.88"
            strokeWidth="2.8"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 556 168 Q 528 156 502 169 Q 474 154 446 169 Q 418 155 390 171 Q 360 156 332 171 Q 302 155 274 170 Q 246 154 218 168 Q 190 153 162 166 Q 132 152 104 160 Q 86 149 72 146"
            stroke="#8592A0"
            strokeOpacity="0.45"
            strokeWidth="5.5"
            fill="none"
            strokeLinecap="round"
          />

          {/* Travelling glint across blade from guard to tip */}
          {glintActive && (
            <g clipPath="url(#bladeClipV2)">
              <rect
                x={glintX - 58}
                y="90"
                width="116"
                height="130"
                fill="url(#glintBeamV2)"
                transform="skewX(-28)"
              />
            </g>
          )}
          {glintActive && (
            <g transform={`translate(${glintX.toFixed(1)} 160)`} opacity={Math.sin(glintProgress * Math.PI)}>
              <line x1="-54" y1="0" x2="54" y2="0" stroke={COLORS.spark} strokeWidth="2.8" strokeLinecap="round" />
              <line x1="0" y1="-34" x2="0" y2="34" stroke={COLORS.spark} strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="0" cy="0" r="8" fill="#FFFFFF" />
            </g>
          )}

          {/* Engraved brass blade collar (habaki) */}
          <path
            d="M 538 127 L 570 125 L 570 179 L 538 177 Z"
            fill="url(#goldFit)"
            stroke="#36260E"
            strokeWidth="1.6"
          />
          <line x1="546" y1="127" x2="546" y2="177" stroke="#6A4E1D" strokeWidth="1.4" />
          <line x1="556" y1="126" x2="556" y2="178" stroke="#6A4E1D" strokeWidth="1.4" />

          {/* Detailed sculpted round guard (tsuba) in perspective */}
          <g>
            <ellipse cx="578" cy="152" rx="14" ry="56" fill="#201A17" stroke="url(#goldFit)" strokeWidth="4.2" />
            <ellipse cx="575" cy="152" rx="9" ry="46" fill="#14100E" stroke="#9B7B42" strokeWidth="1.6" />
            {/* Forged cutout ornamentation inside tsuba */}
            <circle cx="574" cy="120" r="5" fill="#0B0908" stroke={COLORS.gold} strokeWidth="1.2" />
            <circle cx="574" cy="184" r="5" fill="#0B0908" stroke={COLORS.gold} strokeWidth="1.2" />
            <ellipse cx="578" cy="152" rx="3" ry="18" fill={COLORS.goldDark} />
          </g>

          {/* Detailed wrapped handle (tsuka): curved core + cream rayskin + bold diamond ito wrap */}
          <g>
            {/* Inner cream rayskin core */}
            <path
              d="M 590 126 Q 685 130 788 122 L 792 178 Q 685 184 590 178 Z"
              fill="#E7DDC7"
              stroke="#181310"
              strokeWidth="2.4"
            />
            {/* Front collar (fuchi) */}
            <path d="M 588 125 L 606 126 L 606 179 L 588 179 Z" fill="url(#goldFit)" stroke="#2E200B" strokeWidth="1.6" />
            {/* Textured diamond braid wrap (ito) */}
            {Array.from({ length: 8 }, (_, i) => {
              const wx = 610 + i * 21;
              return (
                <g key={i}>
                  <path
                    d={`M ${wx} 126 L ${wx + 22} 180`}
                    stroke={COLORS.wrap}
                    strokeWidth="9.5"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${wx + 20} 126 L ${wx - 2} 180`}
                    stroke={COLORS.wrapEdge}
                    strokeWidth="7.5"
                    strokeLinecap="round"
                  />
                  {/* Exposed rayskin diamond pebble center */}
                  <polygon
                    points={`${wx + 10},139 ${wx + 16},152 ${wx + 10},166 ${wx + 4},152`}
                    fill="#DFD4BC"
                    stroke="#181412"
                    strokeWidth="1"
                  />
                  <circle cx={wx + 10} cy="152" r="1.4" fill="#9E937E" />
                </g>
              );
            })}
            {/* Ornate metallic dragon-free abstract crest (menuki) */}
            <ellipse cx="696" cy="152" rx="14" ry="7" fill="url(#goldFit)" stroke="#2E200B" strokeWidth="1.2" opacity="0.92" />
            {/* End pommel cap (kashira) */}
            <path
              d="M 780 121 L 802 123 Q 814 152 802 178 L 780 179 Z"
              fill="#1E1815"
              stroke="url(#goldFit)"
              strokeWidth="2.8"
            />
          </g>
        </g>

        {/* DARK RED LACQUERED SHEATH (saya) anchored on left, hiding drawn inner blade */}
        <g transform={`translate(${sheathShiftX.toFixed(2)} 0)`}>
          <path
            d="M 538 118 Q 344 134 158 128 Q 76 125 32 104 Q 20 130 28 164 Q 82 184 166 187 Q 346 193 538 184 Z"
            fill="url(#sayaCrimson)"
            stroke="#1C0403"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Deep lacquer gloss highlight */}
          <path
            d="M 526 130 Q 344 146 160 140 Q 90 137 46 118"
            stroke="#E57B6D"
            strokeOpacity="0.48"
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
          />
          {/* Brass sheath end cap (kojiri) */}
          <path
            d="M 88 122 Q 52 114 32 104 Q 18 130 28 164 Q 56 174 88 181 Z"
            fill="#1D0B09"
            stroke="url(#goldFit)"
            strokeWidth="2.2"
          />
          {/* Ornate wrapped cord (sageo) */}
          <g>
            <rect x="378" y="120" width="58" height="68" rx="3" fill="#1C100E" stroke="url(#goldFit)" strokeWidth="2" />
            {[386, 398, 410, 422].map((cx) => (
              <line key={cx} x1={cx} y1="120" x2={cx} y2="188" stroke={COLORS.sheathHighlight} strokeWidth="4.2" />
            ))}
            <path
              d="M 400 188 Q 388 228 416 246 Q 444 260 474 242"
              stroke="#2C1311"
              strokeWidth="7"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M 400 188 Q 388 228 416 246 Q 444 260 474 242"
              stroke={COLORS.sheathHighlight}
              strokeWidth="2.2"
              strokeOpacity="0.72"
              fill="none"
              strokeLinecap="round"
            />
          </g>
          {/* Thick brass mouth collar (koiguchi) */}
          <rect x="526" y="114" width="22" height="74" rx="3" fill="#1A0E0C" stroke="url(#goldFit)" strokeWidth="3" />
          {/* Hot burst glow right at mouth during draw */}
          {bladeSlideProgress > 0.01 && bladeSlideProgress < 0.99 && (
            <circle
              cx="552"
              cy="152"
              r={26 + Math.sin(bladeSlideProgress * Math.PI) * 34}
              fill={COLORS.spark}
              fillOpacity={0.42 * Math.sin(bladeSlideProgress * Math.PI)}
            />
          )}
        </g>
      </svg>
    </div>
  );
}

/**
 * 2.8s Powerful Katana Intro v2
 * - 90vw wide, -12° tilt, ~4x thicker curved blade w/ wave hamon, detailed guard & handle.
 * - 250+ additive sparks bursting across half the screen from the moving sheath mouth.
 * - Orange-to-white flame ribbon licking the curved edge.
 * - Large swirling noise-based smoke clouds covering ~60% of the screen.
 * - Short 6px screen shake on slash, diagonal split reveal, no white flash, 60fps mobile fallback.
 */
export function IntroCountdown({
  prefersReducedMotion,
  onComplete,
}: IntroCountdownProps) {
  const [shouldShow, setShouldShow] = useState(() => !hasSeenIntroThisSession());
  const [elapsed, setElapsed] = useState(0);
  const [reducedFading, setReducedFading] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const skippingRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const sparksRef = useRef<Spark[]>([]);
  const cloudsRef = useRef<SmokeCloud[]>([]);
  const spritesRef = useRef<HTMLCanvasElement[]>([]);
  const spawnedSparksRef = useRef(0);
  const lastCloudTimeRef = useRef(0);
  const lastEmberTimeRef = useRef(0);
  const lastFlameTimeRef = useRef(0);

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

  // Main 2.8s particle & noise-smoke engine
  useEffect(() => {
    if (!shouldShow || prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Build 3 distinct organic swirling noise-cloud sprites once
    if (spritesRef.current.length === 0) {
      spritesRef.current = [
        buildNoiseCloudSprite(17),
        buildNoiseCloudSprite(53),
        buildNoiseCloudSprite(97),
      ];
    }

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Deterministic seeded PRNG for consistent rich cinematography
    let seed = 918273;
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
      const isPhone = w < 640;
      // 260+ dramatic sparks on desktop; tuned ~120 on phones for silky 60fps
      const maxSparks = isPhone ? 120 : 275;
      const slideP = clamp01((t - 0.4) / 0.8);
      const easedSlide = easeOutCubic(slideP);

      // World coordinates of sheath mouth & exposed curved edge as blade draws out
      const mouthWorld = svgToScreen(548 - easedSlide * 46, 152, w, h);

      // 0.4–1.25s: Burst 250+ long-streak sparks radiating up to HALF the screen from the mouth!
      if (t >= 0.4 && t <= 1.25 && spawnedSparksRef.current < maxSparks) {
        const target = Math.floor(clamp01((t - 0.4) / 0.78) * maxSparks);
        while (spawnedSparksRef.current < target) {
          spawnedSparksRef.current += 1;
          // Wide energetic fan directed right/up/down across half the screen
          const angle = -Math.PI * 0.96 + rand() * Math.PI * 1.92;
          const power = 0.25 + Math.pow(rand(), 0.75) * 0.95;
          const maxReachSpeed = Math.max(w, h) * 0.72;
          const speed = maxReachSpeed * power;
          sparksRef.current.push({
            x: mouthWorld.x + (rand() - 0.5) * 14,
            y: mouthWorld.y + (rand() - 0.5) * 18,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 70,
            life: 0,
            maxLife: 0.42 + rand() * 0.55,
            width: 1.5 + rand() * 2.8,
            trailLen: 0.036 + rand() * 0.055,
            isEmber: false,
          });
        }
      }

      // 0.55–1.95s: Orange-to-white flame wisps licking upward from the curved exposed edge
      if (t >= 0.55 && t <= 1.95 && t - lastFlameTimeRef.current > (isPhone ? 0.032 : 0.018)) {
        lastFlameTimeRef.current = t;
        const count = isPhone ? 2 : 4;
        for (let k = 0; k < count; k += 1) {
          const sx = 540 - rand() * (340 * easedSlide + 40);
          const edgePt = svgToScreen(sx + easedSlide * 370, 174, w, h);
          sparksRef.current.push({
            x: edgePt.x + (rand() - 0.5) * 10,
            y: edgePt.y + (rand() - 0.5) * 6,
            vx: (rand() - 0.35) * 85,
            vy: -95 - rand() * 145,
            life: 0,
            maxLife: 0.22 + rand() * 0.24,
            width: 3 + rand() * 4.5,
            trailLen: 0.038,
            isEmber: true,
          });
        }
      }

      // 0.9–2.15s: Large swirling noise-based smoke clouds covering ~60% of the screen!
      if (t >= 0.9 && t <= 2.15 && t - lastCloudTimeRef.current > (isPhone ? 0.14 : 0.075)) {
        lastCloudTimeRef.current = t;
        const sx = 180 + rand() * 680;
        const pt = svgToScreen(sx, 152 + (rand() - 0.5) * 40, w, h);
        cloudsRef.current.push({
          x: pt.x + (rand() - 0.5) * w * 0.12,
          y: pt.y + (rand() - 0.5) * h * 0.08,
          vx: (rand() - 0.42) * 58,
          vy: -48 - rand() * 68,
          size: (isPhone ? 260 : 340) + rand() * (isPhone ? 220 : 360),
          grow: 140 + rand() * 140,
          rot: rand() * Math.PI * 2,
          vRot: (rand() - 0.5) * 0.42,
          life: 0,
          maxLife: 1.25 + rand() * 0.65,
          alpha: 0.34 + rand() * 0.22,
          spriteIdx: Math.floor(rand() * spritesRef.current.length),
        });
      }

      // 1.1–2.25s: Floating glowing orange embers
      if (t >= 1.1 && t <= 2.25 && t - lastEmberTimeRef.current > (isPhone ? 0.05 : 0.025)) {
        lastEmberTimeRef.current = t;
        const ex = svgToScreen(460 + rand() * 440, 152, w, h);
        sparksRef.current.push({
          x: ex.x + (rand() - 0.5) * 80,
          y: ex.y + (rand() - 0.5) * 32,
          vx: (rand() - 0.4) * 90,
          vy: -90 - rand() * 130,
          life: 0,
          maxLife: 0.7 + rand() * 0.6,
          width: 2 + rand() * 3,
          trailLen: 0.025,
          isEmber: true,
        });
      }

      // Render frame
      const dt = 1 / 60;
      ctx.clearRect(0, 0, w, h);

      // 1. Swirling volumetric noise smoke clouds (normal blend)
      ctx.globalCompositeOperation = 'source-over';
      for (let i = cloudsRef.current.length - 1; i >= 0; i -= 1) {
        const c = cloudsRef.current[i];
        c.life += dt;
        if (c.life >= c.maxLife) {
          cloudsRef.current.splice(i, 1);
          continue;
        }
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.size += c.grow * dt;
        c.rot += c.vRot * dt;
        const progress = c.life / c.maxLife;
        const fade = progress < 0.22 ? progress / 0.22 : Math.pow(1 - (progress - 0.22) / 0.78, 1.2);
        const sprite = spritesRef.current[c.spriteIdx];
        if (!sprite) continue;
        ctx.save();
        ctx.globalAlpha = clamp01(c.alpha * fade);
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.drawImage(sprite, -c.size / 2, -c.size / 2, c.size, c.size);
        ctx.restore();
      }

      // 2. Additive glowing sparks (long streaks!), flame wisps, and orange embers
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparksRef.current.length - 1; i >= 0; i -= 1) {
        const p = sparksRef.current[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          sparksRef.current.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.isEmber) {
          p.vy -= 26 * dt;
          p.vx *= 0.96;
        } else {
          p.vy += 520 * dt;
          p.vx *= 0.985;
        }
        const alpha = 1 - p.life / p.maxLife;
        if (p.isEmber) {
          const r = p.width * (0.45 + alpha * 0.75);
          ctx.fillStyle = alpha > 0.55
            ? `rgba(255,241,184,${(alpha * 0.85).toFixed(3)})`
            : `rgba(255,122,26,${(alpha * 0.92).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Long additive glowing streak!
          const tx = p.x - p.vx * p.trailLen;
          const ty = p.y - p.vy * p.trailLen;
          const grad = ctx.createLinearGradient(tx, ty, p.x, p.y);
          grad.addColorStop(0, 'rgba(255,122,26,0)');
          grad.addColorStop(0.55, `rgba(255,122,26,${(alpha * 0.9).toFixed(3)})`);
          grad.addColorStop(1, `rgba(255,241,184,${alpha.toFixed(3)})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = p.width * 1.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          // White-hot spark head
          ctx.fillStyle = `rgba(255,241,184,${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.width * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';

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

  const katanaOpacity = clamp01(elapsed / 0.4) * (1 - clamp01((elapsed - 2.0) / 0.24));
  const bladeSlideProgress = clamp01((elapsed - 0.4) / 0.8);
  const glintProgress = clamp01((elapsed - 1.2) / 0.5);
  const flameIntensity = clamp01((elapsed - 0.45) / 0.35) * (1 - clamp01((elapsed - 1.85) / 0.25));
  const slashDraw = clamp01((elapsed - 1.7) / 0.22);
  const slashFade = elapsed > 2.0 ? 1 - clamp01((elapsed - 2.0) / 0.26) : 1;
  const splitProgress = easeInOutCubic(clamp01((elapsed - 2.0) / 0.8));
  const splitTranslate = splitProgress * 100;

  // Short 6px screen shake on slash (1.70s–1.96s)
  let shakeX = 0;
  let shakeY = 0;
  if (elapsed >= 1.7 && elapsed <= 1.98) {
    const sp = (elapsed - 1.7) / 0.28;
    const amp = 6 * (1 - sp);
    shakeX = Math.sin(elapsed * 165) * amp;
    shakeY = Math.cos(elapsed * 210) * amp;
  }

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
        transform: `translate(${shakeX.toFixed(2)}px, ${shakeY.toFixed(2)}px)`,
      }}
    >
      {/* Upper split half */}
      <div className="absolute inset-0 will-change-transform" style={topHalfStyle}>
        <KatanaArtwork
          bladeSlideProgress={bladeSlideProgress}
          glintProgress={glintProgress}
          flameIntensity={flameIntensity}
          opacity={katanaOpacity}
        />
        {elapsed >= 1.9 && (
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
            <line x1="0" y1="780" x2="1000" y2="220" stroke={COLORS.steel} strokeOpacity="0.72" strokeWidth="2.8" />
          </svg>
        )}
      </div>

      {/* Lower split half */}
      <div className="absolute inset-0 will-change-transform" style={bottomHalfStyle}>
        <KatanaArtwork
          bladeSlideProgress={bladeSlideProgress}
          glintProgress={glintProgress}
          flameIntensity={flameIntensity}
          opacity={katanaOpacity}
        />
        {elapsed >= 1.9 && (
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
            <line x1="0" y1="780" x2="1000" y2="220" stroke={COLORS.ember} strokeOpacity="0.78" strokeWidth="2.8" />
          </svg>
        )}
      </div>

      {/* Single diagonal slash line (1.7–2.0s), NO white flash */}
      {elapsed >= 1.7 && slashFade > 0.01 && (
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full z-[122]"
          style={{ opacity: slashFade }}
          aria-hidden="true"
        >
          <line
            x1="0"
            y1="780"
            x2={easeInCubic(slashDraw) * 1000}
            y2={780 - easeInCubic(slashDraw) * 560}
            stroke={COLORS.ember}
            strokeOpacity="0.75"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <line
            x1="0"
            y1="780"
            x2={easeInCubic(slashDraw) * 1000}
            y2={780 - easeInCubic(slashDraw) * 560}
            stroke={COLORS.spark}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
        </svg>
      )}

      {/* Full-screen canvas: swirling noise smoke clouds + 250+ additive sparks + flame trail + embers */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-[124]"
        aria-hidden="true"
      />

      {/* Skip button bottom right from 0.0s */}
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
