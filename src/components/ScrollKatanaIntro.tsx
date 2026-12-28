import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const KATANA_TILT_DEG = -12;
const KATANA_TILT_RAD = (KATANA_TILT_DEG * Math.PI) / 180;

const COLORS = {
  bg: '#0B0908',
  steel: '#D8DEE4',
  spark: '#FFF1B8',
  ember: '#FF7A1A',
  darkRed: '#7A180C',
  smoke: '#8A817A',
  sheath: '#731A14',
  sheathDark: '#380A08',
  sheathHighlight: '#B83C30',
  wrap: '#181412',
  wrapEdge: '#2E2723',
  gold: '#D4AD63',
  goldDark: '#6A4E1D',
};

interface ScrollKatanaIntroProps {
  prefersReducedMotion: boolean;
  children: React.ReactNode;
  onRegisterSkip?: (fn: () => void) => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  width: number;
  isEmber: boolean;
}

interface Ember {
  xNorm: number;
  yNorm: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  speed: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Computes exact screen coords of a point in the katana SVG (viewBox 1000x320),
 * rotated -12° around viewport center, at 92% width desktop (100% on phones).
 */
function katanaSvgToScreen(
  sx: number,
  sy: number,
  w: number,
  h: number,
): { x: number; y: number } {
  const katanaW = w * (w < 640 ? 1.0 : 0.92);
  const scale = katanaW / 1000;
  const lx = (sx - 500) * scale;
  const ly = (sy - 160) * scale;
  const cos = Math.cos(KATANA_TILT_RAD);
  const sin = Math.sin(KATANA_TILT_RAD);
  return {
    x: w / 2 + lx * cos - ly * sin,
    y: h / 2 + lx * sin + ly * cos,
  };
}

/**
 * WebGL Fragment Shader: 5-octave fBM with domain warping & 2 depth layers.
 * Uniforms: u_time, u_progress, u_mouth, u_resolution.
 * Density pours from mouth outward, peaks at p=0.62, thins from center outward, fades to 0 at p=1.
 * Color: cool grey #8A817A with warm #FF7A1A tint near the blade/mouth.
 */
const VERT_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

uniform float u_time;
uniform float u_progress;
uniform vec2 u_mouth;
uniform vec2 u_resolution;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

// 5-octave fBM noise
float fbm5(vec2 p) {
  float sum = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    sum += amp * vnoise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return sum;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  vec2 mouth = vec2((u_mouth.x - 0.5) * aspect, (1.0 - u_mouth.y) - 0.5);

  float prog = u_progress;

  // Low curling mist along the bottom during p 0.00-0.12
  float lowMistEnv = (1.0 - smoothstep(0.08, 0.28, prog)) * smoothstep(0.32, 0.0, uv.y);

  // Main volumetric smoke envelope: rises 0.24->0.62, peaks at p=0.62, fades to 0 at p=1.0
  float rise = smoothstep(0.20, 0.58, prog);
  float peakToEnd = 1.0 - smoothstep(0.64, 0.995, prog);
  float mainEnv = rise * peakToEnd;

  // Two depth layers with domain warping — keeps curling smoothly even when scroll stops!
  vec2 q1 = vec2(
    fbm5(p * 1.9 + vec2(u_time * 0.09, -u_time * 0.14)),
    fbm5(p * 1.9 + vec2(5.2, 1.3) + vec2(-u_time * 0.07, -u_time * 0.11))
  );
  float layer1 = fbm5(p * 2.15 + 2.4 * q1 + vec2(u_time * 0.05, -u_time * 0.12));

  vec2 q2 = vec2(
    fbm5(p * 3.1 - vec2(u_time * 0.14, u_time * 0.18)),
    fbm5(p * 3.1 + vec2(2.8, 7.1) + vec2(u_time * 0.11, -u_time * 0.16))
  );
  float layer2 = fbm5(p * 3.4 + 2.1 * q2 + vec2(-u_time * 0.08, -u_time * 0.19));

  float smokeField = clamp(layer1 * 0.65 + layer2 * 0.45, 0.0, 1.0);
  float wispy = smoothstep(0.20, 0.82, smokeField);

  // Pour radially outward from the sheath mouth during p 0.24-0.62
  float distMouth = length(p - mouth);
  float spreadRadius = mix(0.22, 1.85, smoothstep(0.24, 0.62, prog));
  float pourMask = 1.0 - smoothstep(spreadRadius * 0.35, spreadRadius, distMouth);

  // Clear from the CENTER outward during p 0.80-1.00
  float centerDist = length(p * vec2(0.82, 1.0));
  float clearRadius = mix(-0.18, 1.25, smoothstep(0.76, 0.995, prog));
  float centerClearMask = smoothstep(clearRadius - 0.36, clearRadius + 0.18, centerDist);

  // Combined density
  float density = wispy * (mainEnv * pourMask * centerClearMask * 1.18 + lowMistEnv * 0.55);
  density = clamp(density, 0.0, 0.95);

  // Warm orange #FF7A1A glow near the blade/mouth vs cool ash grey #8A817A
  vec3 coolSmoke = vec3(0.541, 0.506, 0.478); // #8A817A
  vec3 warmEmber = vec3(1.0, 0.478, 0.102);   // #FF7A1A
  float nearBlade = exp(-distMouth * 2.9) * smoothstep(0.10, 0.45, prog) * (1.0 - smoothstep(0.68, 0.94, prog));
  float tiltDist = abs((p.y - mouth.y) - (p.x - mouth.x) * -0.21);
  float bladeGlow = exp(-tiltDist * 8.5) * smoothstep(0.12, 0.42, prog) * (1.0 - smoothstep(0.68, 0.92, prog));
  float warmFactor = clamp(nearBlade * 0.82 + bladeGlow * 0.48, 0.0, 1.0);

  vec3 col = mix(coolSmoke * (0.72 + smokeField * 0.38), warmEmber * 1.15, warmFactor * smoothstep(0.25, 0.8, smokeField));
  gl_FragColor = vec4(col, density);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

/**
 * Original layered katana SVG driven strictly by scroll progress `p` (0..1).
 * 92% width desktop / 100% mobile, tilted -12°.
 */
function LayeredKatanaSvg({
  progress,
  isMobile,
}: {
  progress: number;
  isMobile: boolean;
}) {
  // p 0.00-0.08: sheathed (0)
  // p 0.08-0.15: thumb nudge, blade peeks out (~3cm / ~28 SVG units)
  // p 0.15-0.48: full draw out (blade moves right, sheath moves left)
  const nudge = smoothstep(0.08, 0.15, progress) * 32;
  const mainDraw = smoothstep(0.15, 0.48, progress) * 345;
  const bladeSlide = nudge + mainDraw;
  const sheathShift = -(smoothstep(0.15, 0.48, progress) * 48);

  // p 0.60-0.68: subtle swing tilt impulse
  const swing = Math.sin(smoothstep(0.60, 0.68, progress) * Math.PI) * -5.5;

  // Travelling reflection tied directly to scroll progress `p`
  const glintP = clamp01((progress - 0.09) / 0.44);
  const glintX = 560 - glintP * 470;
  const glintOpacity = progress >= 0.08 && progress <= 0.58 ? 0.92 : 0;

  // Faint orange spark bounce light on metal during draw & sparks
  const emberReflect = smoothstep(0.09, 0.25, progress) * (1 - smoothstep(0.56, 0.72, progress));

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
      style={{
        opacity: 1 - smoothstep(0.68, 0.78, progress),
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1000 320"
        fill="none"
        data-scroll-katana
        style={{
          width: isMobile ? '100vw' : '92vw',
          height: 'auto',
          overflow: 'visible',
          transform: `rotate(${(KATANA_TILT_DEG + swing).toFixed(2)}deg)`,
          transformOrigin: '50% 50%',
          filter: 'drop-shadow(0 26px 38px rgba(0,0,0,0.82))',
        }}
      >
        <defs>
          {/* Dark spine -> bright steel edge */}
          <linearGradient id="skBladeSteel" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1E242B" />
            <stop offset="32%" stopColor="#6E7884" />
            <stop offset="56%" stopColor={COLORS.steel} />
            <stop offset="86%" stopColor="#EDF2F6" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
          <linearGradient id="skGlintGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={COLORS.spark} stopOpacity="0" />
            <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.98" />
            <stop offset="60%" stopColor={COLORS.spark} stopOpacity="0.85" />
            <stop offset="100%" stopColor={COLORS.ember} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="skSayaRed" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={COLORS.sheathHighlight} />
            <stop offset="28%" stopColor={COLORS.sheath} />
            <stop offset="78%" stopColor={COLORS.sheathDark} />
            <stop offset="100%" stopColor="#180302" />
          </linearGradient>
          <linearGradient id="skGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F2D99D" />
            <stop offset="50%" stopColor={COLORS.gold} />
            <stop offset="100%" stopColor={COLORS.goldDark} />
          </linearGradient>
          <clipPath id="skBladeClip">
            <path d="M 568 128 Q 378 144 198 138 Q 112 134 62 108 L 72 152 Q 130 176 205 180 Q 375 186 568 176 Z" />
          </clipPath>
          {/* Hides the portion of the blade still seated inside the red sheath so the tip never pokes through */}
          <clipPath id="skOutsideSheathClip">
            <rect x={534 + sheathShift} y="0" width="900" height="320" />
          </clipPath>
        </defs>

        {/* Katana assembly (blade + guard + handle) slides right with progress */}
        <g transform={`translate(${bladeSlide.toFixed(2)} 0)`}>
          {/* Blade masked cleanly to stay hidden while inside the sheath */}
          <g clipPath="url(#skOutsideSheathClip)" transform={`translate(${(-bladeSlide).toFixed(2)} 0)`}>
            <g transform={`translate(${bladeSlide.toFixed(2)} 0)`}>
              {/* Curved blade with dark spine, bright edge & pointed tip */}
              <path
                d="M 568 128 Q 378 144 198 138 Q 112 134 62 108 L 72 152 Q 130 176 205 180 Q 375 186 568 176 Z"
                fill="url(#skBladeSteel)"
                stroke="#161B20"
                strokeWidth="2"
                strokeLinejoin="round"
              />

              {/* Faint warm orange reflection from sparks along lower edge */}
              {emberReflect > 0.01 && (
                <path
                  d="M 564 175 Q 375 185 205 179 Q 132 175 74 152"
                  stroke={COLORS.ember}
                  strokeOpacity={(emberReflect * 0.78).toFixed(2)}
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  fill="none"
                />
              )}

              {/* Forged ridge bevel (shinogi) */}
              <path
                d="M 566 146 Q 376 158 198 153 Q 118 148 74 128"
                stroke="#FFFFFF"
                strokeOpacity="0.68"
                strokeWidth="1.8"
                fill="none"
              />

              {/* Tip bevel line (yokote) */}
              <path d="M 118 130 Q 114 150 112 170" stroke="#2D353E" strokeOpacity="0.8" strokeWidth="1.5" fill="none" />

              {/* Wavy temper line (hamon) */}
              <path
                d="M 556 168 Q 528 156 502 169 Q 474 154 446 169 Q 418 155 390 171 Q 360 156 332 171 Q 302 155 274 170 Q 246 154 218 168 Q 190 153 162 166 Q 132 152 104 160 Q 86 149 72 146"
                stroke="#FFFFFF"
                strokeOpacity="0.88"
                strokeWidth="2.6"
                fill="none"
                strokeLinecap="round"
              />

              {/* Light reflection travelling directly with scroll progress p */}
              {glintOpacity > 0 && (
                <g clipPath="url(#skBladeClip)" opacity={glintOpacity}>
                  <rect
                    x={glintX - 48}
                    y="90"
                    width="96"
                    height="130"
                    fill="url(#skGlintGrad)"
                    transform="skewX(-26)"
                  />
                </g>
              )}
              {progress >= 0.09 && progress <= 0.16 && (
                <g transform="translate(544 154)" opacity={Math.sin(smoothstep(0.09, 0.16, progress) * Math.PI)}>
                  <line x1="-26" y1="0" x2="26" y2="0" stroke={COLORS.spark} strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="0" y1="-22" x2="0" y2="22" stroke={COLORS.spark} strokeWidth="2.2" strokeLinecap="round" />
                  <circle cx="0" cy="0" r="5" fill="#FFFFFF" />
                </g>
              )}
            </g>
          </g>

          {/* Brass blade collar (habaki) */}
          <path d="M 538 127 L 570 125 L 570 179 L 538 177 Z" fill="url(#skGold)" stroke="#36260E" strokeWidth="1.6" />
          <line x1="548" y1="127" x2="548" y2="177" stroke="#6A4E1D" strokeWidth="1.3" />
          <line x1="558" y1="126" x2="558" y2="178" stroke="#6A4E1D" strokeWidth="1.3" />

          {/* Round engraved guard (tsuba) */}
          <g>
            <ellipse cx="578" cy="152" rx="14" ry="56" fill="#201A17" stroke="url(#skGold)" strokeWidth="4" />
            <ellipse cx="575" cy="152" rx="9.5" ry="46" fill="#14100E" stroke="#9B7B42" strokeWidth="1.5" />
            <circle cx="574" cy="120" r="5" fill="#0B0908" stroke={COLORS.gold} strokeWidth="1.2" />
            <circle cx="574" cy="184" r="5" fill="#0B0908" stroke={COLORS.gold} strokeWidth="1.2" />
            <path d="M 571 134 Q 577 142 571 152 Q 577 162 571 170" stroke={COLORS.gold} strokeOpacity="0.6" strokeWidth="1.2" fill="none" />
          </g>

          {/* Diamond-wrapped handle (tsuka) & end cap (kashira) */}
          <g>
            <path d="M 590 126 Q 685 130 788 122 L 792 178 Q 685 184 590 178 Z" fill="#E7DDC7" stroke="#181310" strokeWidth="2.4" />
            <path d="M 588 125 L 606 126 L 606 179 L 588 179 Z" fill="url(#skGold)" stroke="#2E200B" strokeWidth="1.5" />
            {Array.from({ length: 8 }, (_, i) => {
              const wx = 610 + i * 21;
              return (
                <g key={i}>
                  <path d={`M ${wx} 126 L ${wx + 22} 180`} stroke={COLORS.wrap} strokeWidth="9.5" strokeLinecap="round" />
                  <path d={`M ${wx + 20} 126 L ${wx - 2} 180`} stroke={COLORS.wrapEdge} strokeWidth="7.5" strokeLinecap="round" />
                  <polygon
                    points={`${wx + 10},139 ${wx + 16},152 ${wx + 10},166 ${wx + 4},152`}
                    fill="#DFD4BC"
                    stroke="#181412"
                    strokeWidth="1"
                  />
                </g>
              );
            })}
            <path d="M 780 121 L 802 123 Q 814 152 802 178 L 780 179 Z" fill="#1E1815" stroke="url(#skGold)" strokeWidth="2.8" />
          </g>
        </g>

        {/* Lacquered dark red sheath (saya) with highlight & tied cord (sageo) */}
        <g transform={`translate(${sheathShift.toFixed(2)} 0)`}>
          <path
            d="M 538 118 Q 344 134 158 128 Q 76 125 32 104 Q 20 130 28 164 Q 82 184 166 187 Q 346 193 538 184 Z"
            fill="url(#skSayaRed)"
            stroke="#1C0403"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M 526 130 Q 344 146 160 140 Q 90 137 46 118"
            stroke="#EB897C"
            strokeOpacity="0.52"
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
          {/* Faint spark orange rim on sheath mouth */}
          {emberReflect > 0.01 && (
            <ellipse
              cx="539"
              cy="152"
              rx="14"
              ry="34"
              fill={COLORS.ember}
              fillOpacity={(emberReflect * 0.25).toFixed(2)}
            />
          )}
          <path
            d="M 88 122 Q 52 114 32 104 Q 18 130 28 164 Q 56 174 88 181 Z"
            fill="#1D0B09"
            stroke="url(#skGold)"
            strokeWidth="2.2"
          />
          <rect x="378" y="120" width="58" height="68" rx="3" fill="#1C100E" stroke="url(#skGold)" strokeWidth="2" />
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
          <rect x="526" y="114" width="22" height="74" rx="3" fill="#1A0E0C" stroke="url(#skGold)" strokeWidth="3" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Scroll-Controlled Cinematic Katana Intro:
 * - Pinned 100vh stage, 350vh scroll distance, GSAP ScrollTrigger scrub 1.2 (synced with Lenis).
 * - WebGL 5-octave domain-warped fBM smoke shader (half-res on phones, graceful fallback without WebGL).
 * - Additive canvas sparks driven by scroll velocity (max 300 desktop / 150 phone) + 40 slow embers.
 * - Diagonal slash, 6px shake, split halves revealing live Hero underneath.
 * - Reduced motion = skip intro completely, show Hero directly.
 */
export function ScrollKatanaIntro({
  prefersReducedMotion,
  children,
  onRegisterSkip,
}: ScrollKatanaIntroProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const smokeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparkCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const progressRef = useRef(0);
  const lastProgressRef = useRef(0);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const inViewRef = useRef(true);
  const hasWebGLRef = useRef(true);

  const sparksRef = useRef<Spark[]>([]);
  const embersRef = useRef<Ember[]>([]);
  const [p, setP] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );
  const [useFallbackSmoke, setUseFallbackSmoke] = useState(false);

  const skipIntro = useCallback(() => {
    const st = scrollTriggerRef.current;
    if (st) {
      window.scrollTo({ top: st.end, behavior: 'auto' });
      ScrollTrigger.update();
    }
  }, []);

  useEffect(() => {
    onRegisterSkip?.(skipIntro);
  }, [onRegisterSkip, skipIntro]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Setup GSAP ScrollTrigger pinned 100vh stage, 350vh scroll distance, scrub 1.2
  useEffect(() => {
    if (prefersReducedMotion) return;
    const wrapper = wrapperRef.current;
    const stage = stageRef.current;
    if (!wrapper || !stage) return;

    const st = ScrollTrigger.create({
      trigger: wrapper,
      start: 'top top',
      end: '+=350%',
      pin: stage,
      scrub: 1.2,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        setP(self.progress);
      },
    });
    scrollTriggerRef.current = st;

    return () => {
      st.kill();
      scrollTriggerRef.current = null;
    };
  }, [prefersReducedMotion]);

  // Pause rendering when stage is off screen
  useEffect(() => {
    if (prefersReducedMotion) return;
    const stage = stageRef.current;
    if (!stage) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]) inViewRef.current = entries[0].isIntersecting;
      },
      { threshold: 0.01 },
    );
    io.observe(stage);
    return () => io.disconnect();
  }, [prefersReducedMotion]);

  // Initialize slow floating embers (40 desktop / 20 phone)
  useEffect(() => {
    if (prefersReducedMotion) return;
    const count = isMobile ? 20 : 40;
    let seed = 31337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    embersRef.current = Array.from({ length: count }, () => ({
      xNorm: rand(),
      yNorm: 0.22 + rand() * 0.72,
      vx: (rand() - 0.5) * 0.025,
      vy: -0.022 - rand() * 0.04,
      size: 1.5 + rand() * 2.8,
      phase: rand() * Math.PI * 2,
      speed: 0.8 + rand() * 1.4,
    }));
  }, [prefersReducedMotion, isMobile]);

  // WebGL 5-octave domain-warped fBM smoke shader + additive sparks/embers render loop
  useEffect(() => {
    if (prefersReducedMotion) return;

    const smokeCanvas = smokeCanvasRef.current;
    const sparkCanvas = sparkCanvasRef.current;
    if (!sparkCanvas) return;
    const sparkCtx = sparkCanvas.getContext('2d');
    if (!sparkCtx) return;

    let gl: WebGLRenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let uTime: WebGLUniformLocation | null = null;
    let uProg: WebGLUniformLocation | null = null;
    let uMouth: WebGLUniformLocation | null = null;
    let uRes: WebGLUniformLocation | null = null;

    if (smokeCanvas) {
      gl = smokeCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
      if (gl) {
        const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
        if (vs && fs) {
          program = gl.createProgram();
          if (program) {
            gl.attachShader(program, vs);
            gl.attachShader(program, fs);
            gl.linkProgram(program);
            if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
              gl.useProgram(program);
              const buf = gl.createBuffer();
              gl.bindBuffer(gl.ARRAY_BUFFER, buf);
              gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
                gl.STATIC_DRAW,
              );
              const loc = gl.getAttribLocation(program, 'a_pos');
              gl.enableVertexAttribArray(loc);
              gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
              uTime = gl.getUniformLocation(program, 'u_time');
              uProg = gl.getUniformLocation(program, 'u_progress');
              uMouth = gl.getUniformLocation(program, 'u_mouth');
              uRes = gl.getUniformLocation(program, 'u_resolution');
              gl.enable(gl.BLEND);
              gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            } else {
              gl = null;
            }
          }
        } else {
          gl = null;
        }
      }
    }

    if (!gl) {
      hasWebGLRef.current = false;
      setUseFallbackSmoke(true);
    }

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const phone = w < 640;
      // Half resolution on phones; slightly tuned desktop scale for fast soft smoke
      const smokeScale = phone ? 0.5 : Math.min(window.devicePixelRatio || 1, 1.0) * 0.65;
      if (smokeCanvas && gl) {
        smokeCanvas.width = Math.max(1, Math.floor(w * smokeScale));
        smokeCanvas.height = Math.max(1, Math.floor(h * smokeScale));
        gl.viewport(0, 0, smokeCanvas.width, smokeCanvas.height);
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      sparkCanvas.width = Math.max(1, Math.floor(w * dpr));
      sparkCanvas.height = Math.max(1, Math.floor(h * dpr));
      sparkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastNow = performance.now();
    let elapsedTime = 0;
    let fpsFrames = 0;
    let fpsStart = performance.now();

    let seed = 88421;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      elapsedTime += dt;

      // Measure FPS silently for QA readout
      fpsFrames += 1;
      if (now - fpsStart >= 1000) {
        (window as unknown as Record<string, number>).__introFps = Math.round((fpsFrames * 1000) / (now - fpsStart));
        fpsFrames = 0;
        fpsStart = now;
      }

      // Pause rendering when off screen
      if (!inViewRef.current) return;

      const prog = progressRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const phone = w < 640;
      const maxSparks = phone ? 150 : 300;

      // Exact moving sheath mouth screen position
      const sheathShift = -(smoothstep(0.15, 0.48, prog) * 48);
      const mouthScreen = katanaSvgToScreen(542 + sheathShift, 152, w, h);

      // 1. Render WebGL 5-octave fBM smoke
      if (gl && program && smokeCanvas) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (prog < 0.998) {
          gl.useProgram(program);
          gl.uniform1f(uTime, elapsedTime);
          gl.uniform1f(uProg, prog);
          gl.uniform2f(uMouth, mouthScreen.x / Math.max(w, 1), mouthScreen.y / Math.max(h, 1));
          gl.uniform2f(uRes, smokeCanvas.width, smokeCanvas.height);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }

      // 2. Spawn sparks proportional to scroll speed during p 0.08–0.56 (or subtle baseline if held inside draw)
      const deltaP = Math.abs(prog - lastProgressRef.current);
      lastProgressRef.current = prog;

      if (prog >= 0.08 && prog <= 0.58) {
        const speedBurst = Math.floor(deltaP * 680);
        const subtleIdle = prog >= 0.11 && prog <= 0.48 && rand() < 0.55 ? 2 : 0;
        const spawnCount = Math.min(speedBurst + subtleIdle, 28);
        for (let i = 0; i < spawnCount && sparksRef.current.length < maxSparks; i += 1) {
          const angle = -Math.PI * 0.94 + rand() * Math.PI * 1.88;
          const speed = (140 + rand() * 520) * (phone ? 0.72 : 1);
          sparksRef.current.push({
            x: mouthScreen.x + (rand() - 0.5) * 12,
            y: mouthScreen.y + (rand() - 0.5) * 16,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 65,
            life: 0,
            maxLife: 0.3 + rand() * 0.9,
            width: 1.4 + rand() * 2.4,
            isEmber: false,
          });
        }
      }

      // 3. Draw additive sparks + 40 slow floating embers
      sparkCtx.clearRect(0, 0, w, h);
      sparkCtx.globalCompositeOperation = 'lighter';

      // Embers visible until p=0.90
      if (prog >= 0.08 && prog <= 0.92) {
        const emberFade = smoothstep(0.08, 0.22, prog) * (1 - smoothstep(0.76, 0.92, prog));
        for (let i = 0; i < embersRef.current.length; i += 1) {
          const e = embersRef.current[i];
          e.xNorm = (e.xNorm + e.vx * dt + 1) % 1;
          e.yNorm += e.vy * dt;
          if (e.yNorm < -0.05) {
            e.yNorm = 1.02;
            e.xNorm = (i * 0.6180339 + elapsedTime * 0.03) % 1;
          }
          const pulse = 0.55 + 0.45 * Math.sin(elapsedTime * e.speed * 2.2 + e.phase);
          sparkCtx.fillStyle = `rgba(255,122,26,${(emberFade * pulse * 0.85).toFixed(3)})`;
          sparkCtx.beginPath();
          sparkCtx.arc(e.xNorm * w, e.yNorm * h, e.size, 0, Math.PI * 2);
          sparkCtx.fill();
        }
      }

      // Sparks with velocity-based streak length, gravity, air drag, #FFF1B8 -> #FF7A1A -> dark red
      for (let i = sparksRef.current.length - 1; i >= 0; i -= 1) {
        const s = sparksRef.current[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparksRef.current.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 460 * dt; // gravity
        s.vx *= Math.pow(0.28, dt); // air drag
        s.vy *= Math.pow(0.45, dt);

        const lifeRatio = s.life / s.maxLife;
        const alpha = 1 - lifeRatio;
        const tx = s.x - s.vx * 0.048;
        const ty = s.y - s.vy * 0.048;

        const rCol = lifeRatio < 0.35 ? 255 : lifeRatio < 0.72 ? 255 : 122;
        const gCol = lifeRatio < 0.35 ? 241 : lifeRatio < 0.72 ? 122 : 24;
        const bCol = lifeRatio < 0.35 ? 184 : lifeRatio < 0.72 ? 26 : 12;

        const grad = sparkCtx.createLinearGradient(tx, ty, s.x, s.y);
        grad.addColorStop(0, `rgba(${rCol},${gCol},${bCol},0)`);
        grad.addColorStop(1, `rgba(${rCol},${gCol},${bCol},${alpha.toFixed(3)})`);
        sparkCtx.strokeStyle = grad;
        sparkCtx.lineWidth = s.width;
        sparkCtx.lineCap = 'round';
        sparkCtx.beginPath();
        sparkCtx.moveTo(tx, ty);
        sparkCtx.lineTo(s.x, s.y);
        sparkCtx.stroke();

        sparkCtx.fillStyle = `rgba(255,241,184,${(alpha * 0.9).toFixed(3)})`;
        sparkCtx.beginPath();
        sparkCtx.arc(s.x, s.y, s.width * 0.55, 0, Math.PI * 2);
        sparkCtx.fill();
      }
      sparkCtx.globalCompositeOperation = 'source-over';
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [prefersReducedMotion]);

  // Reduced motion: skip intro entirely, show Hero directly
  if (prefersReducedMotion) {
    return <>{children}</>;
  }

  // Purely progress-driven transforms so scrolling up reverses EVERYTHING identically
  const cueOpacity = 1 - smoothstep(0.06, 0.14, p);
  const slashDraw = smoothstep(0.60, 0.65, p);
  const slashOpacity = smoothstep(0.59, 0.61, p) * (1 - smoothstep(0.67, 0.72, p));
  const splitProgress = easeInOutCubic(smoothstep(0.68, 0.85, p));
  const splitTranslate = splitProgress * 105;
  const overlayInteractive = p < 0.96;

  // Short 6px screen shake on slash (p 0.61–0.68)
  let shakeX = 0;
  let shakeY = 0;
  if (p >= 0.61 && p <= 0.68) {
    const sp = (p - 0.61) / 0.07;
    const amp = 6 * Math.sin(sp * Math.PI);
    shakeX = Math.sin(p * 320) * amp;
    shakeY = Math.cos(p * 410) * amp;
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

  // No-WebGL fallback smoke opacity
  const fallbackSmokeOpacity =
    smoothstep(0.26, 0.62, p) * (1 - smoothstep(0.68, 0.98, p)) * 0.85;

  return (
    <div ref={wrapperRef} data-intro-scroll-wrapper className="relative w-full">
      <div
        ref={stageRef}
        data-intro-stage
        data-intro-progress={p.toFixed(3)}
        data-webgl={hasWebGLRef.current ? 'true' : 'false'}
        className="relative w-full h-[100vh] min-h-[700px] overflow-hidden"
        style={{ transform: `translate(${shakeX.toFixed(2)}px, ${shakeY.toFixed(2)}px)` }}
      >
        {/* LIVE HERO UNDERNEATH */}
        <div className="absolute inset-0 z-[1]">{children}</div>

        {/* TWO SPLIT DARK HALVES WITH LAYERED KATANA */}
        {p < 0.92 && (
          <div
            className="pointer-events-none absolute inset-0 z-[10] overflow-hidden"
            aria-hidden={p > 0.78}
          >
            <div className="absolute inset-0 will-change-transform" style={topHalfStyle}>
              <LayeredKatanaSvg progress={p} isMobile={isMobile} />
              {p >= 0.64 && (
                <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full">
                  <line x1="0" y1="780" x2="1000" y2="220" stroke={COLORS.steel} strokeOpacity="0.65" strokeWidth="2.4" />
                </svg>
              )}
            </div>
            <div className="absolute inset-0 will-change-transform" style={bottomHalfStyle}>
              <LayeredKatanaSvg progress={p} isMobile={isMobile} />
              {p >= 0.64 && (
                <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full">
                  <line x1="0" y1="780" x2="1000" y2="220" stroke={COLORS.ember} strokeOpacity="0.72" strokeWidth="2.4" />
                </svg>
              )}
            </div>
          </div>
        )}

        {/* THIN WHITE-ORANGE DIAGONAL SLASH (p 0.60–0.68), NO WHITE FLASH */}
        {slashOpacity > 0.01 && (
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full z-[15]"
            style={{ opacity: slashOpacity }}
            aria-hidden="true"
          >
            <line
              x1="0"
              y1="780"
              x2={slashDraw * 1000}
              y2={780 - slashDraw * 560}
              stroke={COLORS.ember}
              strokeOpacity="0.75"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <line
              x1="0"
              y1="780"
              x2={slashDraw * 1000}
              y2={780 - slashDraw * 560}
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        )}

        {/* WEBGL 5-OCTAVE DOMAIN-WARPED FBM SMOKE (full screen) */}
        {!useFallbackSmoke ? (
          <canvas
            ref={smokeCanvasRef}
            data-smoke-canvas
            className="pointer-events-none absolute inset-0 w-full h-full z-[20]"
            aria-hidden="true"
          />
        ) : (
          <div
            className="pointer-events-none absolute inset-0 z-[20]"
            style={{
              opacity: fallbackSmokeOpacity,
              background:
                'radial-gradient(ellipse at 50% 60%, rgba(138,129,122,0.85) 0%, rgba(255,122,26,0.22) 38%, rgba(11,9,8,0.9) 82%)',
            }}
            aria-hidden="true"
          />
        )}

        {/* ADDITIVE SPARKS & SLOW EMBERS CANVAS */}
        <canvas
          ref={sparkCanvasRef}
          data-spark-canvas
          className="pointer-events-none absolute inset-0 w-full h-full z-[22]"
          aria-hidden="true"
        />

        {/* "scroll to draw" cue (p 0.00–0.08) */}
        {cueOpacity > 0.02 && (
          <div
            className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 z-[28] flex flex-col items-center gap-2"
            style={{ opacity: cueOpacity }}
            aria-hidden="true"
          >
            <span className="poster-body text-[14px] font-semibold tracking-[0.22em] uppercase text-[#EFE6D2]/90">
              scroll to draw
            </span>
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-[#F7C843]">
              <path d="M12 4v15M6 13l6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}

        {/* Skip button from the start (hidden once intro finishes at p >= 0.96) */}
        {overlayInteractive && (
          <button
            type="button"
            data-intro-skip
            onClick={skipIntro}
            className="poster-btn-secondary fixed bottom-20 right-5 sm:right-8 z-[45] py-2 px-4 text-[14px]"
            style={{ backgroundColor: 'rgba(11, 9, 8, 0.86)' }}
          >
            Skip
          </button>
        )}
      </div>
    </div>
  );
}
