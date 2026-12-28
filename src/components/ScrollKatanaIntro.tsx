import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { IntroAudioEngine } from './introAudio';

gsap.registerPlugin(ScrollTrigger);

const KATANA_TILT_DEG = -12;
const KATANA_TILT_RAD = (KATANA_TILT_DEG * Math.PI) / 180;

const COLORS = {
  bg: '#080706',
  steel: '#D8DEE4',
  spark: '#FFF1B8',
  ember: '#FF7A1A',
  darkRed: '#7A180C',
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
  audioRef: React.MutableRefObject<IntroAudioEngine | null>;
  soundChoice: 'pending' | 'sound' | 'silent';
  onChooseSound: (withSound: boolean) => void;
  children: (flyProgress: number, nameOpacity: number) => React.ReactNode;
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
}

interface Ember {
  side: -1 | 1 | 0; // left fire edge, right fire edge, or full field
  xOffset: number;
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

function katanaSvgToScreen(
  sx: number,
  sy: number,
  w: number,
  h: number,
): { x: number; y: number } {
  const katanaW = w * (w < 640 ? 0.96 : 0.9);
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
 * Unified WebGL Fragment Shader:
 *   - 5-octave domain-warped fBM volumetric SMOKE (thick in Scene 1, drifts through Scene 6, clears in Scenes 7–8)
 *   - Tall flickering noise-warped FLAMES rising along left & right edges (up to 25% width each side, dark centre in Scene 2!)
 * Soft edges, calm organic flicker — ZERO rapid strobing, ZERO white flash.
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

float fbm5(vec2 p) {
  float sum = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    sum += amp * vnoise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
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

  // --- SMOKE LAYER (2 domain-warped fBM depth layers) ---
  // Thick drifting smoke from Scene 1 (0.00), clears out smoothly during Scenes 7-8 (0.78->0.95)
  float smokeEnv = 1.0 - smoothstep(0.76, 0.94, prog);

  vec2 q1 = vec2(
    fbm5(p * 1.65 + vec2(u_time * 0.08, -u_time * 0.13)),
    fbm5(p * 1.65 + vec2(5.2, 1.3) + vec2(-u_time * 0.06, -u_time * 0.09))
  );
  float s1 = fbm5(p * 1.9 + 2.2 * q1 + vec2(u_time * 0.05, -u_time * 0.11));

  vec2 q2 = vec2(
    fbm5(p * 2.8 - vec2(u_time * 0.12, u_time * 0.16)),
    fbm5(p * 2.8 + vec2(2.4, 7.1) + vec2(u_time * 0.09, -u_time * 0.14))
  );
  float s2 = fbm5(p * 3.1 + 1.8 * q2 + vec2(-u_time * 0.07, -u_time * 0.17));

  float smokeField = clamp(s1 * 0.64 + s2 * 0.44, 0.0, 1.0);
  float scene1Thick = 1.0 - smoothstep(0.14, 0.28, prog);
  float wispy = smoothstep(0.18, 0.80, smokeField);

  // Keep center slightly thinner in Scene 1-2 so darkness reads deep; fuller smoke around sword in 3-6
  float centerDist = length(p * vec2(0.85, 1.0));
  float centerClear = smoothstep(mix(-0.25, 1.25, smoothstep(0.78, 0.94, prog)) - 0.35, mix(-0.25, 1.25, smoothstep(0.78, 0.94, prog)) + 0.22, centerDist);
  float smokeAlpha = wispy * smokeEnv * centerClear * mix(0.62, 0.78, scene1Thick);

  // --- FIRE LAYER (Left & Right edges, rising up to 25% of width each side; centre stays dark in Scene 2!) ---
  float fireRise = smoothstep(0.13, 0.29, prog);
  float fireFade = 1.0 - smoothstep(0.74, 0.92, prog);
  float fireEnv = fireRise * fireFade;

  // Distance inward from nearest vertical edge (0 at edge, 0.5 at centre)
  float edgeDist = min(uv.x, 1.0 - uv.x);
  // Upward-rising stretched flame noise
  vec2 fCoord = vec2(uv.x * 7.5, uv.y * 2.8 - u_time * 1.15);
  float fn1 = fbm5(fCoord);
  float fn2 = fbm5(fCoord * 2.0 + vec2(3.1, -u_time * 1.55));
  float fireNoise = fn1 * 0.65 + fn2 * 0.35;

  // Organic tall flickering tongues reaching up to ~25% screen width on each side
  float flameReach = (0.14 + 0.14 * fireNoise) * (0.45 + 0.75 * (1.0 - uv.y * 0.75)) * fireRise;
  float flameMask = 1.0 - smoothstep(flameReach * 0.32, flameReach, edgeDist);
  // Stronger near bottom rising cleanly upward along the sides
  float verticalMask = smoothstep(1.06, 0.08, uv.y - (fireNoise - 0.35) * 0.45);
  // Soft calm flicker (no harsh strobing)
  float flicker = 0.88 + 0.12 * sin(u_time * 4.2 + uv.y * 3.0 + fn1 * 4.0);
  float fireIntensity = clamp(flameMask * verticalMask * fireEnv * flicker * (0.65 + fireNoise * 0.95), 0.0, 1.0);

  // Subtle warm rim bounce near sword mouth during open (Scene 4–5)
  float distMouth = length(p - mouth);
  float mouthGlow = exp(-distMouth * 3.2) * smoothstep(0.42, 0.55, prog) * (1.0 - smoothstep(0.70, 0.86, prog));

  // Rich crimson -> fiery orange -> amber palette (pale core only in tiny hot inner wisps!)
  vec3 coolSmoke = vec3(0.46, 0.43, 0.40);
  vec3 deepRed = vec3(0.48, 0.06, 0.02);
  vec3 blazeOrange = vec3(1.0, 0.34, 0.04);  // fierce fire orange
  vec3 warmAmber = vec3(1.0, 0.62, 0.12);    // rich flame gold
  vec3 hotCore = vec3(1.0, 0.90, 0.58);

  vec3 fireCol = mix(deepRed, blazeOrange, smoothstep(0.18, 0.58, fireIntensity));
  fireCol = mix(fireCol, warmAmber, smoothstep(0.58, 0.88, fireIntensity));
  fireCol = mix(fireCol, hotCore, smoothstep(0.90, 1.00, fireIntensity));

  // Tint smoke warmly near the edge fires and near the drawn blade
  float edgeWarm = smoothstep(0.38, 0.0, edgeDist) * fireEnv;
  vec3 smokeCol = mix(coolSmoke * (0.72 + smokeField * 0.42), blazeOrange * 0.95, clamp(edgeWarm * 0.68 + mouthGlow * 0.72, 0.0, 1.0));

  // Compose smoke + additive fire
  float totalAlpha = clamp(max(smokeAlpha, fireIntensity * 0.92), 0.0, 0.96);
  vec3 outCol = mix(smokeCol, fireCol, smoothstep(0.08, 0.55, fireIntensity));
  outCol += blazeOrange * mouthGlow * 0.22;

  gl_FragColor = vec4(outCol, totalAlpha);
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
 * Original layered katana SVG driven by scroll progress p (0..1):
 * - Scene 1–2 (0–0.30): hidden
 * - Scene 3 (0.30–0.45): silhouette emerges from smoke, firelight reveals sheathed sword (90% width, -12°)
 * - Scene 4 (0.45–0.65): blade slides out gradually with scroll, light reflection runs along steel
 * - Scene 5 (0.65–0.70): full sword, glowing, lit warmly orange from both sides, holds still
 * - Scene 6 (0.70–0.78): slashed doorway opens
 */
function CinematicKatanaSvg({
  progress,
  isMobile,
}: {
  progress: number;
  isMobile: boolean;
}) {
  // Visibility: emerges softly in Scene 3 (0.30->0.45), fades as crack widens in Scene 7 (0.76->0.82)
  const opacity = smoothstep(0.29, 0.39, progress) * (1 - smoothstep(0.76, 0.84, progress));
  if (opacity <= 0.005) return null;

  // Scene 3: starts dark silhouette (0.18 brightness) -> warm firelight reveals full detail (1.0)
  const fireReveal = smoothstep(0.32, 0.45, progress);
  const brightness = 0.18 + fireReveal * 0.86;

  // Scene 4 (0.45->0.65): blade slides smoothly out right, sheath moves left; HOLDS STILL in Scene 5 (0.65->0.70)
  const drawP = smoothstep(0.45, 0.65, progress);
  const bladeSlide = drawP * 370;
  const sheathShift = -(drawP * 48);

  // Light reflection runs along steel in Scene 4
  const glintP = clamp01((progress - 0.46) / 0.19);
  const glintX = 562 - glintP * 475;
  const glintActive = progress >= 0.46 && progress <= 0.66;

  // Orange firelight glow on both sides during Scenes 3–5 (strongest in Scene 5: 0.65–0.70)
  const edgeRim = smoothstep(0.36, 0.65, progress) * (1 - smoothstep(0.74, 0.84, progress));

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
      style={{
        opacity,
        filter: `brightness(${brightness.toFixed(2)}) drop-shadow(0 26px 40px rgba(0,0,0,0.88))`,
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1000 320"
        fill="none"
        data-scroll-katana
        style={{
          width: isMobile ? '96vw' : '90vw',
          height: 'auto',
          overflow: 'visible',
          transform: `rotate(${KATANA_TILT_DEG}deg)`,
          transformOrigin: '50% 50%',
        }}
      >
        <defs>
          <linearGradient id="sfBladeSteel" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1E242B" />
            <stop offset="30%" stopColor="#727D89" />
            <stop offset="56%" stopColor={COLORS.steel} />
            <stop offset="86%" stopColor="#EFF4F8" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
          <linearGradient id="sfGlint" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={COLORS.spark} stopOpacity="0" />
            <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.98" />
            <stop offset="60%" stopColor={COLORS.spark} stopOpacity="0.88" />
            <stop offset="100%" stopColor={COLORS.ember} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="sfSayaRed" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={COLORS.sheathHighlight} />
            <stop offset="28%" stopColor={COLORS.sheath} />
            <stop offset="78%" stopColor={COLORS.sheathDark} />
            <stop offset="100%" stopColor="#180302" />
          </linearGradient>
          <linearGradient id="sfGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F2D99D" />
            <stop offset="50%" stopColor={COLORS.gold} />
            <stop offset="100%" stopColor={COLORS.goldDark} />
          </linearGradient>
          <clipPath id="sfBladeClip">
            <path d="M 568 128 Q 378 144 198 138 Q 112 134 62 108 L 72 152 Q 130 176 205 180 Q 375 186 568 176 Z" />
          </clipPath>
          {/* Hides the portion of the blade still seated inside the red sheath so the tip never pokes out */}
          <clipPath id="sfOutsideSheath">
            <rect x={534 + sheathShift} y="0" width="900" height="320" />
          </clipPath>
        </defs>

        {/* MOVING KATANA ASSEMBLY */}
        <g transform={`translate(${bladeSlide.toFixed(2)} 0)`}>
          {/* Blade masked cleanly outside the red sheath */}
          <g clipPath="url(#sfOutsideSheath)" transform={`translate(${(-bladeSlide).toFixed(2)} 0)`}>
            <g transform={`translate(${bladeSlide.toFixed(2)} 0)`}>
              {/* Glowing orange firelight rim hugging BOTH spine & edge in Scene 5 */}
              {edgeRim > 0.02 && (
                <g opacity={edgeRim}>
                  <path
                    d="M 568 128 Q 378 144 198 138 Q 112 134 62 108 L 72 152 Q 130 176 205 180 Q 375 186 568 176 Z"
                    stroke={COLORS.ember}
                    strokeWidth="11"
                    strokeOpacity="0.45"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </g>
              )}

              <path
                d="M 568 128 Q 378 144 198 138 Q 112 134 62 108 L 72 152 Q 130 176 205 180 Q 375 186 568 176 Z"
                fill="url(#sfBladeSteel)"
                stroke="#161B20"
                strokeWidth="2"
                strokeLinejoin="round"
              />

              {/* Orange spark & fire reflection along lower edge */}
              {edgeRim > 0.01 && (
                <path
                  d="M 564 175 Q 375 185 205 179 Q 132 175 74 152"
                  stroke={COLORS.ember}
                  strokeOpacity={(edgeRim * 0.85).toFixed(2)}
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
              )}

              {/* Forged ridge bevel */}
              <path
                d="M 566 146 Q 376 158 198 153 Q 118 148 74 128"
                stroke="#FFFFFF"
                strokeOpacity="0.68"
                strokeWidth="1.8"
                fill="none"
              />

              {/* Tip bevel (yokote) */}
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

              {/* Travelling light reflection along steel */}
              {glintActive && (
                <g clipPath="url(#sfBladeClip)">
                  <rect
                    x={glintX - 48}
                    y="90"
                    width="96"
                    height="130"
                    fill="url(#sfGlint)"
                    transform="skewX(-26)"
                  />
                </g>
              )}
            </g>
          </g>

          {/* Brass blade collar (habaki) */}
          <path d="M 538 127 L 570 125 L 570 179 L 538 177 Z" fill="url(#sfGold)" stroke="#36260E" strokeWidth="1.6" />
          <line x1="548" y1="127" x2="548" y2="177" stroke="#6A4E1D" strokeWidth="1.3" />
          <line x1="558" y1="126" x2="558" y2="178" stroke="#6A4E1D" strokeWidth="1.3" />

          {/* Detailed round guard (tsuba) */}
          <g>
            <ellipse cx="578" cy="152" rx="14" ry="56" fill="#201A17" stroke="url(#sfGold)" strokeWidth="4" />
            <ellipse cx="575" cy="152" rx="9.5" ry="46" fill="#14100E" stroke="#9B7B42" strokeWidth="1.5" />
            <circle cx="574" cy="120" r="5" fill="#080706" stroke={COLORS.gold} strokeWidth="1.2" />
            <circle cx="574" cy="184" r="5" fill="#080706" stroke={COLORS.gold} strokeWidth="1.2" />
            <path d="M 571 134 Q 577 142 571 152 Q 577 162 571 170" stroke={COLORS.gold} strokeOpacity="0.65" strokeWidth="1.2" fill="none" />
          </g>

          {/* Diamond-wrapped handle (tsuka) & end cap (kashira) */}
          <g>
            <path d="M 590 126 Q 685 130 788 122 L 792 178 Q 685 184 590 178 Z" fill="#E7DDC7" stroke="#181310" strokeWidth="2.4" />
            <path d="M 588 125 L 606 126 L 606 179 L 588 179 Z" fill="url(#sfGold)" stroke="#2E200B" strokeWidth="1.5" />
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
            <path d="M 780 121 L 802 123 Q 814 152 802 178 L 780 179 Z" fill="#1E1815" stroke="url(#sfGold)" strokeWidth="2.8" />
          </g>
        </g>

        {/* Lacquered dark red sheath (saya) with highlight & tied cord (sageo) */}
        <g transform={`translate(${sheathShift.toFixed(2)} 0)`}>
          <path
            d="M 538 118 Q 344 134 158 128 Q 76 125 32 104 Q 20 130 28 164 Q 82 184 166 187 Q 346 193 538 184 Z"
            fill="url(#sfSayaRed)"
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
          {edgeRim > 0.02 && (
            <ellipse
              cx="539"
              cy="152"
              rx="16"
              ry="38"
              fill={COLORS.ember}
              fillOpacity={(edgeRim * 0.28).toFixed(2)}
            />
          )}
          <path
            d="M 88 122 Q 52 114 32 104 Q 18 130 28 164 Q 56 174 88 181 Z"
            fill="#1D0B09"
            stroke="url(#sfGold)"
            strokeWidth="2.2"
          />
          <rect x="378" y="120" width="58" height="68" rx="3" fill="#1C100E" stroke="url(#sfGold)" strokeWidth="2" />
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
          <rect x="526" y="114" width="22" height="74" rx="3" fill="#1A0E0C" stroke="url(#sfGold)" strokeWidth="3" />
        </g>
      </svg>
    </div>
  );
}

/**
 * 8-SCENE CINEMATIC SCROLL INTRO (400vh pinned, GSAP ScrollTrigger scrub 1.2)
 *   1 (0.00-0.15): Darkness + thick smoke + tiny "scroll" hint
 *   2 (0.15-0.30): Tall edge flames (25% width each side) + embers, dark centre
 *   3 (0.30-0.45): Katana silhouette -> firelight reveals 90vw -12° sheathed sword
 *   4 (0.45-0.65): Blade slides out, sparks burst at mouth, glint travels steel
 *   5 (0.65-0.70): Full glowing sword holds still while fire & smoke move
 *   6 (0.70-0.78): One slash, glowing crack opens, 6px shake
 *   7 (0.78-0.95): Crack widens & camera flies through Hero parallax layers
 *   8 (0.95-1.00): Arrival on exact Hero, name fades in, fire & smoke gone
 */
export function ScrollKatanaIntro({
  prefersReducedMotion,
  audioRef,
  soundChoice,
  onChooseSound,
  children,
  onRegisterSkip,
}: ScrollKatanaIntroProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const shaderCanvasRef = useRef<HTMLCanvasElement | null>(null);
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
  const [useFallback, setUseFallback] = useState(false);

  const skipIntro = useCallback(() => {
    audioRef.current?.stopAndFade(0.35);
    const st = scrollTriggerRef.current;
    if (st) {
      window.scrollTo({ top: st.end, behavior: 'auto' });
      ScrollTrigger.update();
    }
  }, [audioRef]);

  useEffect(() => {
    onRegisterSkip?.(skipIntro);
  }, [onRegisterSkip, skipIntro]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // GSAP ScrollTrigger pinned full screen, 400vh scroll distance, scrub 1.2
  useEffect(() => {
    if (prefersReducedMotion) return;
    const wrapper = wrapperRef.current;
    const stage = stageRef.current;
    if (!wrapper || !stage) return;

    const st = ScrollTrigger.create({
      trigger: wrapper,
      start: 'top top',
      end: '+=400%',
      pin: stage,
      scrub: 1.2,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        setP(self.progress);
        audioRef.current?.update(self.progress);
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

  // Seed embers rising along left & right fire edges + subtle ambient field
  useEffect(() => {
    if (prefersReducedMotion) return;
    const count = isMobile ? 28 : 64;
    let seed = 44217;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    embersRef.current = Array.from({ length: count }, (_, i) => {
      const side: -1 | 1 | 0 = i % 5 === 0 ? 0 : i % 2 === 0 ? -1 : 1;
      return {
        side,
        xOffset: side === 0 ? rand() : rand() * 0.24,
        yNorm: rand(),
        vx: (rand() - 0.5) * 0.025,
        vy: -0.055 - rand() * 0.09,
        size: 1.4 + rand() * 2.8,
        phase: rand() * Math.PI * 2,
        speed: 1.0 + rand() * 1.8,
      };
    });
  }, [prefersReducedMotion, isMobile]);

  // WebGL Fire+Smoke shader & Additive Sparks/Embers loop
  useEffect(() => {
    if (prefersReducedMotion) return;
    const shaderCanvas = shaderCanvasRef.current;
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

    if (shaderCanvas) {
      try {
        gl = shaderCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
        if (gl && !gl.isContextLost()) {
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
        } else {
          gl = null;
        }
      } catch {
        gl = null;
        program = null;
      }
    }

    if (!gl) {
      hasWebGLRef.current = false;
      setUseFallback(true);
    }

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const phone = w < 640;
      const shaderScale = phone ? 0.45 : Math.min(window.devicePixelRatio || 1, 1.0) * 0.62;
      if (shaderCanvas && gl) {
        shaderCanvas.width = Math.max(1, Math.floor(w * shaderScale));
        shaderCanvas.height = Math.max(1, Math.floor(h * shaderScale));
        gl.viewport(0, 0, shaderCanvas.width, shaderCanvas.height);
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

    let seed = 77123;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      elapsedTime += dt;

      fpsFrames += 1;
      if (now - fpsStart >= 1000) {
        (window as unknown as Record<string, number>).__introFps = Math.round((fpsFrames * 1000) / (now - fpsStart));
        fpsFrames = 0;
        fpsStart = now;
      }

      // Pause rendering when stage is off screen
      if (!inViewRef.current) return;

      const prog = progressRef.current;
      // Keep audio velocity decay updated even when scrolling stops
      audioRef.current?.update(prog);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const phone = w < 640;
      const maxSparks = phone ? 120 : 280;

      const drawP = smoothstep(0.45, 0.65, prog);
      const sheathShift = -(drawP * 48);
      const mouthScreen = katanaSvgToScreen(542 + sheathShift, 152, w, h);

      // 1. Unified WebGL Fire & Smoke shader
      if (gl && program && shaderCanvas) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (prog < 0.96) {
          gl.useProgram(program);
          gl.uniform1f(uTime, elapsedTime);
          gl.uniform1f(uProg, prog);
          gl.uniform2f(uMouth, mouthScreen.x / Math.max(w, 1), mouthScreen.y / Math.max(h, 1));
          gl.uniform2f(uRes, shaderCanvas.width, shaderCanvas.height);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }

      // 2. Sparks bursting at sheath mouth during Scene 4 (0.45–0.65)
      const deltaP = Math.abs(prog - lastProgressRef.current);
      lastProgressRef.current = prog;

      if (prog >= 0.44 && prog <= 0.67) {
        const speedBurst = Math.floor(deltaP * 760);
        const subtleIdle = prog >= 0.46 && prog <= 0.65 && rand() < 0.62 ? 2 : 0;
        const spawnCount = Math.min(speedBurst + subtleIdle, 26);
        for (let i = 0; i < spawnCount && sparksRef.current.length < maxSparks; i += 1) {
          const angle = -Math.PI * 0.94 + rand() * Math.PI * 1.88;
          const speed = (180 + rand() * 540) * (phone ? 0.72 : 1);
          sparksRef.current.push({
            x: mouthScreen.x + (rand() - 0.5) * 12,
            y: mouthScreen.y + (rand() - 0.5) * 16,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 75,
            life: 0,
            maxLife: 0.3 + rand() * 0.75,
            width: 1.5 + rand() * 2.5,
          });
        }
      }

      // 3. Draw additive sparks & fire-edge embers
      sparkCtx.clearRect(0, 0, w, h);
      if (prog >= 0.96 && sparksRef.current.length === 0) return;

      sparkCtx.globalCompositeOperation = 'lighter';

      // Embers rise from fire walls (Scenes 2–7, gone cleanly by Scene 8)
      const emberEnv = smoothstep(0.14, 0.24, prog) * (1 - smoothstep(0.76, 0.94, prog));
      if (emberEnv > 0.01) {
        for (let i = 0; i < embersRef.current.length; i += 1) {
          const e = embersRef.current[i];
          e.yNorm += e.vy * dt;
          if (e.yNorm < -0.04) {
            e.yNorm = 1.03;
          }
          const sway = Math.sin(elapsedTime * e.speed + e.phase) * 0.018;
          const ex = e.side === -1 ? (e.xOffset + sway) * w : e.side === 1 ? (1 - e.xOffset + sway) * w : ((e.xOffset + sway + 1) % 1) * w;
          const ey = e.yNorm * h;
          const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * e.speed * 2.5 + e.phase);
          sparkCtx.fillStyle = `rgba(255,122,26,${(emberEnv * pulse * 0.9).toFixed(3)})`;
          sparkCtx.beginPath();
          sparkCtx.arc(ex, ey, e.size, 0, Math.PI * 2);
          sparkCtx.fill();
        }
      }

      // Additive sparks with velocity streaks, gravity, air drag (#FFF1B8 -> #FF7A1A -> dark red)
      for (let i = sparksRef.current.length - 1; i >= 0; i -= 1) {
        const s = sparksRef.current[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparksRef.current.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 470 * dt;
        s.vx *= Math.pow(0.28, dt);
        s.vy *= Math.pow(0.45, dt);

        const lr = s.life / s.maxLife;
        const alpha = 1 - lr;
        const tx = s.x - s.vx * 0.046;
        const ty = s.y - s.vy * 0.046;
        const rc = lr < 0.35 ? 255 : lr < 0.72 ? 255 : 122;
        const gc = lr < 0.35 ? 241 : lr < 0.72 ? 122 : 24;
        const bc = lr < 0.35 ? 184 : lr < 0.72 ? 26 : 12;

        const grad = sparkCtx.createLinearGradient(tx, ty, s.x, s.y);
        grad.addColorStop(0, `rgba(${rc},${gc},${bc},0)`);
        grad.addColorStop(1, `rgba(${rc},${gc},${bc},${alpha.toFixed(3)})`);
        sparkCtx.strokeStyle = grad;
        sparkCtx.lineWidth = s.width;
        sparkCtx.lineCap = 'round';
        sparkCtx.beginPath();
        sparkCtx.moveTo(tx, ty);
        sparkCtx.lineTo(s.x, s.y);
        sparkCtx.stroke();

        sparkCtx.fillStyle = `rgba(255,241,184,${(alpha * 0.92).toFixed(3)})`;
        sparkCtx.beginPath();
        sparkCtx.arc(s.x, s.y, s.width * 0.56, 0, Math.PI * 2);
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

  // Reduced motion: skip intro completely, show Hero directly
  if (prefersReducedMotion) {
    return <>{children(1, 1)}</>;
  }

  // Scene choreography driven purely by scroll progress p (0..1)
  const scrollHintOpacity = 1 - smoothstep(0.11, 0.17, p);
  const crackDraw = smoothstep(0.70, 0.75, p);
  // Single static crack fades out cleanly right as the split halves open in Scene 7 so the sky stays unobstructed!
  const crackOpacity = smoothstep(0.69, 0.71, p) * (1 - smoothstep(0.76, 0.81, p));

  // Scene 7 (0.78->0.95): Crack widens and reveals Hero world flying toward camera
  const widenP = easeInOutCubic(smoothstep(0.76, 0.92, p));
  const flyP = easeInOutCubic(smoothstep(0.78, 0.96, p));
  // Scene 8 (0.95->1.00): Name fades in cleanly as camera settles
  const nameOpacity = smoothstep(0.90, 0.98, p);

  // Small 6px screen shake on Scene 6 cut (0.70–0.77)
  let shakeX = 0;
  let shakeY = 0;
  if (p >= 0.70 && p <= 0.77) {
    const sp = (p - 0.70) / 0.07;
    const amp = 6 * Math.sin(sp * Math.PI);
    shakeX = Math.sin(p * 340) * amp;
    shakeY = Math.cos(p * 420) * amp;
  }

  // Two dark split halves widen apart along the diagonal slash line
  const splitTx = widenP * 42;
  const splitTy = widenP * 112;
  const topHalfStyle: React.CSSProperties = {
    clipPath: 'polygon(0% 0%, 100% 0%, 100% 24%, 74% 38%, 48% 50%, 24% 64%, 0% 78%)',
    transform: `translate(${(-splitTx).toFixed(2)}vw, ${(-splitTy).toFixed(2)}vh)`,
    backgroundColor: COLORS.bg,
  };
  const bottomHalfStyle: React.CSSProperties = {
    clipPath: 'polygon(0% 78%, 24% 64%, 48% 50%, 74% 38%, 100% 24%, 100% 100%, 0% 100%)',
    transform: `translate(${splitTx.toFixed(2)}vw, ${splitTy.toFixed(2)}vh)`,
    backgroundColor: COLORS.bg,
  };

  // Fallback CSS smoke & fire opacity when WebGL unavailable
  const fallbackSmokeOp = (1 - smoothstep(0.76, 0.94, p)) * 0.85;
  const fallbackFireOp = smoothstep(0.14, 0.28, p) * (1 - smoothstep(0.74, 0.92, p));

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
        {/* LIVE HERO UNDERNEATH (Scene 7 depth fly-through -> Scene 8 arrival) */}
        <div className="absolute inset-0 z-[1]">{children(flyP, nameOpacity)}</div>

        {/* DARK SPLIT DOORWAY + KATANA (Scenes 1–7, cleared by p=0.95) */}
        {p < 0.95 && (
          <div className="pointer-events-none absolute inset-0 z-[10] overflow-hidden" aria-hidden={p > 0.84}>
            <div className="absolute inset-0 will-change-transform" style={topHalfStyle}>
              <CinematicKatanaSvg progress={p} isMobile={isMobile} />
              {p >= 0.72 && (
                <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full">
                  <polyline
                    points="0,780 240,640 480,500 740,380 1000,240"
                    fill="none"
                    stroke={COLORS.spark}
                    strokeOpacity="0.8"
                    strokeWidth="3.5"
                  />
                </svg>
              )}
            </div>
            <div className="absolute inset-0 will-change-transform" style={bottomHalfStyle}>
              <CinematicKatanaSvg progress={p} isMobile={isMobile} />
              {p >= 0.72 && (
                <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full">
                  <polyline
                    points="0,780 240,640 480,500 740,380 1000,240"
                    fill="none"
                    stroke={COLORS.ember}
                    strokeOpacity="0.88"
                    strokeWidth="4"
                  />
                </svg>
              )}
            </div>
          </div>
        )}

        {/* GLOWING DIAGONAL CRACK (Scene 6: p 0.70–0.78), NO white flash */}
        {crackOpacity > 0.01 && (
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full z-[15]"
            style={{ opacity: crackOpacity }}
            aria-hidden="true"
          >
            <defs>
              <clipPath id="crackDrawClip">
                <rect x="0" y="0" width={crackDraw * 1000} height="1000" />
              </clipPath>
            </defs>
            <g clipPath="url(#crackDrawClip)">
              <polyline
                points="0,780 240,640 480,500 740,380 1000,240"
                fill="none"
                stroke={COLORS.ember}
                strokeOpacity="0.82"
                strokeWidth="18"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="0,780 240,640 480,500 740,380 1000,240"
                fill="none"
                stroke={COLORS.spark}
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        )}

        {/* UNIFIED WEBGL FIRE + SMOKE SHADER (with graceful fallback) */}
        {!useFallback ? (
          <canvas
            ref={shaderCanvasRef}
            data-shader-canvas
            className="pointer-events-none absolute inset-0 w-full h-full z-[20]"
            aria-hidden="true"
          />
        ) : (
          <div className="pointer-events-none absolute inset-0 z-[20]" aria-hidden="true">
            <div
              className="absolute inset-0"
              style={{
                opacity: fallbackSmokeOp,
                background:
                  'radial-gradient(ellipse at 50% 55%, rgba(117,109,102,0.55) 0%, rgba(8,7,6,0.92) 85%)',
              }}
            />
            <div
              className="absolute inset-y-0 left-0 w-[26%]"
              style={{
                opacity: fallbackFireOp,
                background: 'linear-gradient(90deg, rgba(255,106,18,0.85) 0%, rgba(122,24,12,0.4) 55%, transparent 100%)',
              }}
            />
            <div
              className="absolute inset-y-0 right-0 w-[26%]"
              style={{
                opacity: fallbackFireOp,
                background: 'linear-gradient(270deg, rgba(255,106,18,0.85) 0%, rgba(122,24,12,0.4) 55%, transparent 100%)',
              }}
            />
          </div>
        )}

        {/* ADDITIVE SPARKS & EMBERS CANVAS */}
        <canvas
          ref={sparkCanvasRef}
          data-spark-canvas
          className="pointer-events-none absolute inset-0 w-full h-full z-[22]"
          aria-hidden="true"
        />

        {/* Scene 1 minimal "scroll" hint (only after user chooses sound/silent) */}
        {soundChoice !== 'pending' && scrollHintOpacity > 0.02 && (
          <div
            className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 z-[28] flex flex-col items-center gap-1.5"
            style={{ opacity: scrollHintOpacity }}
            aria-hidden="true"
          >
            <span className="poster-body text-[14px] font-semibold tracking-[0.26em] uppercase text-[#EFE6D2]/85">
              scroll
            </span>
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-[#F7C843]">
              <path d="M12 4v14M7 13l5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}

        {/* Start screen sound choice (only before entering, never changes the underlying art) */}
        {soundChoice === 'pending' && p < 0.85 && (
          <div
            data-sound-choice
            className="absolute inset-x-0 bottom-28 sm:bottom-32 z-[40] flex flex-wrap items-center justify-center gap-3 px-5"
          >
            <button
              type="button"
              onClick={() => onChooseSound(true)}
              className="poster-btn-primary text-[14px] px-5 py-3"
            >
              Enter with sound
            </button>
            <button
              type="button"
              onClick={() => onChooseSound(false)}
              className="poster-btn-secondary text-[14px] px-5 py-3"
              style={{ backgroundColor: 'rgba(8, 7, 6, 0.86)' }}
            >
              Enter silently
            </button>
          </div>
        )}

        {/* Skip button ALWAYS visible until arrival (p >= 0.97) */}
        {p < 0.97 && (
          <button
            type="button"
            data-intro-skip
            onClick={skipIntro}
            className="poster-btn-secondary fixed bottom-20 right-5 sm:right-8 z-[45] py-2 px-4 text-[14px]"
            style={{ backgroundColor: 'rgba(8, 7, 6, 0.86)' }}
          >
            Skip
          </button>
        )}
      </div>
    </div>
  );
}
