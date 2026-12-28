/**
 * Hand-printed Indian night poster SVG layers for the "Launchpad" Hero.
 * Palette strictly derived from:
 *   night #0E0F1A | parchment #EFE6D2 | saffron #E8862E | muted teal #3E8C84
 *
 * Layered back-to-front:
 *   1. PosterStarSkySvg + EngravedMoonSvg + RealisticSatelliteSvg
 *   2. Seven Hills of Tirumala (FarHillsLayer, MidHillsLayer, NearHillsLayer) with engraving hatching
 *   3. TempleGopuramSvg with warm saffron lamp light
 *   4. TownRooftopsSvg with small lit windows
 *   5. ForegroundTreesSvg framing left & right, with MistLayer drifting between layers
 */

// Deterministic fine starfield (varied magnitude, subtle constellation hints)
const FINE_STARS: Array<{ x: number; y: number; r: number; o: number; tw?: string; cross?: boolean }> = [
  { x: 48, y: 64, r: 1.1, o: 0.72 },
  { x: 92, y: 128, r: 0.85, o: 0.55 },
  { x: 138, y: 52, r: 1.35, o: 0.85, tw: '0.8s', cross: true },
  { x: 184, y: 98, r: 0.7, o: 0.48 },
  { x: 226, y: 162, r: 1.0, o: 0.65 },
  { x: 274, y: 44, r: 0.8, o: 0.52 },
  { x: 318, y: 112, r: 1.25, o: 0.8, tw: '2.1s' },
  { x: 368, y: 68, r: 0.75, o: 0.42 },
  { x: 412, y: 148, r: 1.1, o: 0.68 },
  { x: 454, y: 36, r: 0.9, o: 0.58 },
  { x: 506, y: 92, r: 0.7, o: 0.44 },
  { x: 552, y: 134, r: 1.15, o: 0.75, tw: '3.2s' },
  { x: 604, y: 58, r: 0.85, o: 0.56 },
  { x: 648, y: 116, r: 0.75, o: 0.4 },
  { x: 696, y: 42, r: 1.3, o: 0.82, cross: true, tw: '1.4s' },
  { x: 742, y: 84, r: 0.8, o: 0.48 },
  { x: 792, y: 152, r: 0.95, o: 0.62 },
  { x: 836, y: 34, r: 0.75, o: 0.5 },
  { x: 882, y: 96, r: 1.1, o: 0.72, tw: '2.6s' },
  { x: 928, y: 142, r: 0.85, o: 0.54 },
  { x: 974, y: 56, r: 1.2, o: 0.78 },
  { x: 1022, y: 122, r: 0.7, o: 0.45 },
  { x: 1076, y: 46, r: 1.4, o: 0.86, cross: true, tw: '0.4s' },
  { x: 1134, y: 94, r: 0.8, o: 0.52 },
  { x: 1268, y: 66, r: 1.0, o: 0.68, tw: '1.9s' },
  { x: 1326, y: 138, r: 0.85, o: 0.55 },
  { x: 1388, y: 74, r: 1.25, o: 0.8 },
  // Second band slightly lower
  { x: 76, y: 214, r: 0.75, o: 0.42 },
  { x: 162, y: 248, r: 0.9, o: 0.5 },
  { x: 246, y: 222, r: 0.7, o: 0.36 },
  { x: 348, y: 266, r: 1.05, o: 0.6, tw: '2.9s' },
  { x: 438, y: 210, r: 0.7, o: 0.4 },
  { x: 526, y: 254, r: 0.85, o: 0.48 },
  { x: 634, y: 224, r: 0.75, o: 0.42 },
  { x: 726, y: 268, r: 1.0, o: 0.58 },
  { x: 822, y: 216, r: 0.8, o: 0.46 },
  { x: 916, y: 258, r: 1.15, o: 0.66, tw: '1.1s' },
  { x: 1004, y: 228, r: 0.75, o: 0.42 },
  { x: 1094, y: 262, r: 0.9, o: 0.54 },
  { x: 1296, y: 232, r: 1.05, o: 0.64, tw: '3.6s' },
  { x: 1378, y: 204, r: 0.75, o: 0.48 },
  { x: 1412, y: 274, r: 0.85, o: 0.46 },
  // Upper zenith micro dust
  { x: 112, y: 24, r: 0.6, o: 0.4 },
  { x: 208, y: 78, r: 0.55, o: 0.35 },
  { x: 392, y: 22, r: 0.65, o: 0.45 },
  { x: 582, y: 28, r: 0.6, o: 0.38 },
  { x: 768, y: 18, r: 0.65, o: 0.42 },
  { x: 952, y: 26, r: 0.55, o: 0.36 },
  { x: 1168, y: 32, r: 0.65, o: 0.44 },
  { x: 1352, y: 28, r: 0.6, o: 0.4 },
];

export function PosterStarSkySvg() {
  return (
    <svg
      viewBox="0 0 1440 480"
      preserveAspectRatio="xMidYMin slice"
      className="w-full h-full block"
      aria-hidden="true"
    >
      {/* Subtle orbital arc across the upper sky */}
      <path
        d="M -40 245 Q 680 18 1480 154"
        fill="none"
        stroke="#EFE6D2"
        strokeOpacity="0.12"
        strokeWidth="0.9"
        strokeDasharray="3 8"
      />
      {/* Whisper-faint constellation lines */}
      <g stroke="#3E8C84" strokeOpacity="0.22" strokeWidth="0.7">
        <path d="M138 52 L184 98 L226 162" fill="none" />
        <path d="M696 42 L742 84 L792 152 L882 96" fill="none" />
        <path d="M1076 46 L1134 94 L1022 122" fill="none" />
      </g>

      {FINE_STARS.map((s, idx) => (
        <g
          key={idx}
          className={s.tw ? 'poster-star' : undefined}
          style={s.tw ? { animationDelay: s.tw } : undefined}
        >
          <circle
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={idx % 9 === 0 ? '#E8862E' : idx % 5 === 0 ? '#3E8C84' : '#EFE6D2'}
            fillOpacity={s.o}
          />
          {s.cross && (
            <g stroke="#EFE6D2" strokeOpacity={s.o * 0.65} strokeWidth="0.65" strokeLinecap="round">
              <line x1={s.x - 6} y1={s.y} x2={s.x + 6} y2={s.y} />
              <line x1={s.x} y1={s.y - 6} x2={s.x} y2={s.y + 6} />
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}

/**
 * Large copperplate-engraved moon disc centered behind the Hero title,
 * featuring radiating print rays, halftone dot shading, clipped woodcut cross-hatching,
 * maria seas, and concentric astrolabe rings.
 */
export function EngravedMoonSvg({ className = 'w-72 h-72' }: { className?: string }) {
  const rays = Array.from({ length: 36 }, (_, i) => {
    const angle = (i * 360) / 36;
    const isMajor = i % 3 === 0;
    return { angle, r1: 112, r2: isMajor ? 168 : 144, opacity: isMajor ? 0.36 : 0.18, width: isMajor ? 1.1 : 0.7 };
  });

  return (
    <svg viewBox="0 0 360 360" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="moonCorona" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#EFE6D2" stopOpacity="0.28" />
          <stop offset="44%" stopColor="#E8862E" stopOpacity="0.14" />
          <stop offset="68%" stopColor="#3E8C84" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#0E0F1A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="moonDiscGrad" cx="38%" cy="32%" r="74%">
          <stop offset="0%" stopColor="#2F6663" />
          <stop offset="48%" stopColor="#1E4244" />
          <stop offset="86%" stopColor="#13262C" />
          <stop offset="100%" stopColor="#0E1B22" />
        </radialGradient>
        <clipPath id="moonClip">
          <circle cx="180" cy="180" r="102" />
        </clipPath>
        <pattern
          id="moonHalftone"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.05" fill="#EFE6D2" fillOpacity="0.2" />
          <circle cx="5.5" cy="5.5" r="0.85" fill="#E8862E" fillOpacity="0.22" />
        </pattern>
        <pattern
          id="moonHaloHalftone"
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="4.5" cy="4.5" r="0.95" fill="#EFE6D2" fillOpacity="0.16" />
        </pattern>
        <pattern
          id="moonHatchFine"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(34)"
        >
          <line x1="0" y1="0" x2="0" y2="5" stroke="#0E0F1A" strokeOpacity="0.22" strokeWidth="0.85" />
        </pattern>
        <pattern
          id="moonCrossHatch"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-48)"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#0E0F1A" strokeOpacity="0.24" strokeWidth="0.75" />
        </pattern>
      </defs>

      {/* Atmospheric corona */}
      <circle cx="180" cy="180" r="178" fill="url(#moonCorona)" />

      {/* Outer subtle halftone print halo ring */}
      <circle cx="180" cy="180" r="140" fill="url(#moonHaloHalftone)" />
      <circle cx="180" cy="180" r="118" fill="#0E0F1A" fillOpacity="0.6" />

      {/* Slow-turning radiating engraved rays */}
      <g className="hero-moon-rays">
        {rays.map((ray) => {
          const rad = (ray.angle * Math.PI) / 180;
          const x1 = 180 + Math.cos(rad) * ray.r1;
          const y1 = 180 + Math.sin(rad) * ray.r1;
          const x2 = 180 + Math.cos(rad) * ray.r2;
          const y2 = 180 + Math.sin(rad) * ray.r2;
          return (
            <line
              key={ray.angle}
              x1={x1.toFixed(1)}
              y1={y1.toFixed(1)}
              x2={x2.toFixed(1)}
              y2={y2.toFixed(1)}
              stroke={ray.angle % 30 === 0 ? '#E8862E' : '#EFE6D2'}
              strokeOpacity={ray.opacity}
              strokeWidth={ray.width}
              strokeLinecap="round"
            />
          );
        })}
      </g>

      {/* Concentric astrolabe rings */}
      <circle cx="180" cy="180" r="118" stroke="#EFE6D2" strokeOpacity="0.22" strokeWidth="0.8" strokeDasharray="2 7" />
      <circle cx="180" cy="180" r="134" stroke="#3E8C84" strokeOpacity="0.22" strokeWidth="0.7" />
      <circle cx="180" cy="180" r="108" stroke="#E8862E" strokeOpacity="0.32" strokeWidth="0.9" />

      {/* Main printed lunar disc */}
      <g clipPath="url(#moonClip)">
        <circle cx="180" cy="180" r="102" fill="url(#moonDiscGrad)" />
        {/* Delicate halftone texture across disc */}
        <circle cx="180" cy="180" r="102" fill="url(#moonHalftone)" />

        {/* Engraved lunar maria patches */}
        <path
          d="M118 128c22-18 52-10 60 12 8 20-16 36-38 30-24-6-36-26-22-42Z"
          fill="#0E0F1A"
          fillOpacity="0.08"
        />
        <path
          d="M118 128c22-18 52-10 60 12 8 20-16 36-38 30-24-6-36-26-22-42Z"
          fill="url(#moonHatchFine)"
        />
        <path
          d="M178 152c24-16 56-6 66 24 10 26-8 56-36 60-24 4-48-12-50-36-2-18 2-34 20-48Z"
          fill="#0E0F1A"
          fillOpacity="0.1"
        />
        <path
          d="M178 152c24-16 56-6 66 24 10 26-8 56-36 60-24 4-48-12-50-36-2-18 2-34 20-48Z"
          fill="url(#moonCrossHatch)"
        />
        <circle cx="206" cy="112" r="13" fill="url(#moonHatchFine)" />
        <circle cx="148" cy="186" r="8" stroke="#0E0F1A" strokeOpacity="0.22" strokeWidth="0.9" fill="none" />
        <circle cx="212" cy="218" r="12" stroke="#0E0F1A" strokeOpacity="0.2" strokeWidth="0.9" fill="url(#moonHatchFine)" />

        {/* Subtle hatched crescent terminator along bottom-right edge */}
        <path
          d="M242 96a102 102 0 0 1-124 156 102 102 0 1 0 124-156Z"
          fill="#0E0F1A"
          fillOpacity="0.2"
        />
        <path
          d="M242 96a102 102 0 0 1-124 156 102 102 0 1 0 124-156Z"
          fill="url(#moonCrossHatch)"
        />
        {/* Subtle moonlit parchment crescent rim along upper-left */}
        <path
          d="M114 252 A102 102 0 0 1 246 108 A92 92 0 0 0 114 252 Z"
          fill="#EFE6D2"
          fillOpacity="0.22"
        />
        {/* Crisp outer rim stroke */}
        <circle cx="180" cy="180" r="102" stroke="#EFE6D2" strokeOpacity="0.72" strokeWidth="1.2" />
      </g>

      {/* Crisp printed edge */}
      <circle cx="180" cy="180" r="102" stroke="#EFE6D2" strokeOpacity="0.75" strokeWidth="1.2" />
    </svg>
  );
}

/**
 * Hidden engraved ink details revealed only under the visitor's oil lamp
 * (or auto-gliding spotlight when idle).
 */
export function HiddenLampDetailsSvg() {
  return (
    <svg
      viewBox="0 0 1440 860"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      aria-hidden="true"
    >
      {/* Hidden astrolabe chart & compass rose in upper left sky */}
      <g transform="translate(210 210)" stroke="#E8862E" strokeOpacity="0.68" fill="none">
        <circle cx="0" cy="0" r="78" strokeWidth="0.9" strokeDasharray="3 6" />
        <circle cx="0" cy="0" r="54" strokeWidth="0.7" />
        <line x1="-92" y1="0" x2="92" y2="0" strokeWidth="0.7" />
        <line x1="0" y1="-92" x2="0" y2="92" strokeWidth="0.7" />
        <path d="M0 -42 L8 -8 L42 0 L8 8 L0 42 L-8 8 L-42 0 L-8 -8 Z" strokeWidth="0.9" fill="#E8862E" fillOpacity="0.08" />
        <text x="0" y="-98" textAnchor="middle" fill="#EFE6D2" fontSize="13" fontFamily="Karla, sans-serif" letterSpacing="4">
          N
        </text>
        <text x="0" y="114" textAnchor="middle" fill="#EFE6D2" fontSize="12" fontFamily="Caveat, cursive">
          star chart · tirupati
        </text>
      </g>

      {/* Hidden orbital geometry sweeping across right sky toward satellite */}
      <g stroke="#3E8C84" strokeOpacity="0.78" fill="none">
        <ellipse cx="720" cy="310" rx="540" ry="165" transform="rotate(-11 720 310)" strokeWidth="1" strokeDasharray="4 8" />
        <ellipse cx="720" cy="310" rx="460" ry="130" transform="rotate(-11 720 310)" strokeWidth="0.7" strokeOpacity="0.55" />
      </g>

      {/* Central engraved annotations visible even inside narrow 375px viewports */}
      <text x="720" y="128" textAnchor="middle" fill="#E8862E" fillOpacity="0.85" fontSize="19" fontFamily="Caveat, cursive">
        orbit overhead · ISRO link
      </text>
      <text x="720" y="556" textAnchor="middle" fill="#EFE6D2" fillOpacity="0.9" fontSize="22" fontFamily="Caveat, cursive">
        saptagiri · seven hills
      </text>
      <g transform="translate(720 430)" stroke="#3E8C84" strokeOpacity="0.55" fill="none">
        <circle cx="0" cy="0" r="118" strokeWidth="0.85" strokeDasharray="3 8" />
        <line x1="-132" y1="0" x2="132" y2="0" strokeWidth="0.65" />
      </g>

      {/* Handwritten Caveat margin notes hidden in the night ink (wide screens) */}
      <text x="1120" y="210" fill="#EFE6D2" fillOpacity="0.88" fontSize="22" fontFamily="Caveat, cursive">
        ISRO link overhead
      </text>
      <text x="1120" y="232" fill="#E8862E" fillOpacity="0.82" fontSize="15" fontFamily="Karla, sans-serif" letterSpacing="3">
        LOW EARTH ORBIT
      </text>

      <text x="980" y="545" fill="#EFE6D2" fillOpacity="0.88" fontSize="22" fontFamily="Caveat, cursive">
        saptagiri · the seven hills
      </text>

      <text x="275" y="610" fill="#E8862E" fillOpacity="0.88" fontSize="21" fontFamily="Caveat, cursive">
        lamps along the climb
      </text>

      {/* Hidden fireflies / warm lantern constellations across the valley */}
      {[
        [180, 660], [230, 690], [310, 645], [440, 620], [520, 675], [640, 640],
        [720, 610], [820, 650], [920, 618], [1040, 670], [1180, 642], [1260, 688],
        [490, 560], [600, 520], [840, 510], [940, 540], [370, 540],
      ].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={i % 3 === 0 ? 7 : 5} fill="#E8862E" fillOpacity="0.2" />
          <circle cx={cx} cy={cy} r={i % 3 === 0 ? 2.2 : 1.5} fill="#EFE6D2" fillOpacity="0.92" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Hand-torn cream parchment slip backing for tiny Caveat hints (VISUAL RULES).
 */
export function TornPaperSlip({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative inline-flex items-center justify-center px-5 py-2 ${className}`}>
      <svg
        viewBox="0 0 280 48"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <path
          d="M6 4 L28 6 L54 3 L88 5 L124 3 L162 6 L198 4 L236 6 L274 3 L276 14 L272 24 L277 35 L273 45 L242 43 L204 46 L168 42 L130 45 L92 43 L52 46 L20 43 L4 45 L2 33 L7 23 L3 12 Z"
          fill="#EFE6D2"
          stroke="#0E0F1A"
          strokeOpacity="0.32"
          strokeWidth="0.9"
        />
      </svg>
      <span className="relative z-10 poster-note text-[18px] sm:text-[19px] leading-none text-[#0E0F1A]">
        {children}
      </span>
    </div>
  );
}

/**
 * Small, realistic IRS/Cartosat-inspired satellite gliding across the sky (ISRO nod).
 */
export function RealisticSatelliteSvg({ className = 'w-14 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 116 64" fill="none" className={className} aria-hidden="true">
      {/* Subtle fading orbit wake */}
      <line x1="-18" y1="32" x2="22" y2="32" stroke="#EFE6D2" strokeOpacity="0.22" strokeWidth="0.9" strokeDasharray="2 4" />
      {/* Left solar array wing */}
      <g transform="translate(8 23)">
        <rect x="0" y="0" width="32" height="18" rx="1" fill="#163538" stroke="#3E8C84" strokeWidth="1.1" />
        <line x1="8" y1="0" x2="8" y2="18" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="16" y1="0" x2="16" y2="18" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="24" y1="0" x2="24" y2="18" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="0" y1="6" x2="32" y2="6" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="0" y1="12" x2="32" y2="12" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
      </g>
      {/* Array yoke arms */}
      <line x1="40" y1="32" x2="48" y2="32" stroke="#EFE6D2" strokeWidth="1.1" />
      <line x1="68" y1="32" x2="76" y2="32" stroke="#EFE6D2" strokeWidth="1.1" />
      {/* Right solar array wing */}
      <g transform="translate(76 23)">
        <rect x="0" y="0" width="32" height="18" rx="1" fill="#163538" stroke="#3E8C84" strokeWidth="1.1" />
        <line x1="8" y1="0" x2="8" y2="18" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="16" y1="0" x2="16" y2="18" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="24" y1="0" x2="24" y2="18" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="0" y1="6" x2="32" y2="6" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="0" y1="12" x2="32" y2="12" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
      </g>
      {/* Faceted spacecraft bus (gold/saffron thermal MLI foil) */}
      <polygon points="48,22 68,22 70,32 68,42 48,42 46,32" fill="#E8862E" fillOpacity="0.92" stroke="#EFE6D2" strokeWidth="0.95" />
      <line x1="58" y1="22" x2="58" y2="42" stroke="#0E0F1A" strokeOpacity="0.45" strokeWidth="0.8" />
      <line x1="48" y1="28" x2="68" y2="28" stroke="#EFE6D2" strokeOpacity="0.35" strokeWidth="0.7" />
      {/* High-gain parabolic dish on nadir */}
      <path d="M51 42 L58 51 L65 42" stroke="#EFE6D2" strokeWidth="0.85" fill="none" />
      <ellipse cx="58" cy="51" rx="7.5" ry="2.6" fill="#EFE6D2" fillOpacity="0.86" stroke="#0E0F1A" strokeWidth="0.6" />
      {/* Subtle sun-glint speck */}
      <circle cx="52" cy="24" r="1.4" fill="#EFE6D2" />
    </svg>
  );
}

/**
 * Far ridges of the Seven Hills of Tirumala (Hills 1, 2, 3) with fine woodcut hatching.
 */
export function FarTirumalaHillsSvg() {
  return (
    <svg
      viewBox="0 0 1440 340"
      preserveAspectRatio="xMidYMax slice"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="hatchHillFarA"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(28)"
        >
          <line x1="0" y1="0" x2="0" y2="7" stroke="#0E0F1A" strokeOpacity="0.34" strokeWidth="0.9" />
        </pattern>
        <pattern
          id="hatchHillFarB"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-32)"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#EFE6D2" strokeOpacity="0.09" strokeWidth="0.7" />
        </pattern>
      </defs>

      {/* Hill 1 — farthest eastern crest */}
      <path
        d="M0 220 C120 155, 220 132, 340 162 C445 188, 520 112, 650 128 C780 145, 860 88, 998 118 C1110 142, 1210 72, 1345 104 C1390 115, 1420 128, 1440 136 L1440 340 L0 340 Z"
        fill="#1E393D"
      />
      <path
        d="M0 220 C120 155, 220 132, 340 162 C445 188, 520 112, 650 128 C780 145, 860 88, 998 118 C1110 142, 1210 72, 1345 104 C1390 115, 1420 128, 1440 136 L1440 340 L0 340 Z"
        fill="url(#hatchHillFarB)"
      />
      {/* Woodblock topographic contour echoes */}
      <path
        d="M520 146 C610 132, 685 152, 765 138 M880 118 C955 106, 1020 132, 1098 124 M1185 112 C1265 92, 1345 112, 1410 130"
        fill="none"
        stroke="#EFE6D2"
        strokeOpacity="0.08"
        strokeWidth="0.9"
      />
      <path
        d="M0 220 C120 155, 220 132, 340 162 C445 188, 520 112, 650 128 C780 145, 860 88, 998 118 C1110 142, 1210 72, 1345 104 C1390 115, 1420 128, 1440 136"
        fill="none"
        stroke="#EFE6D2"
        strokeOpacity="0.28"
        strokeWidth="1.05"
      />

      {/* Hill 2 — sweeping Seshachalam saddle */}
      <path
        d="M0 190 C90 145, 195 168, 305 198 C420 228, 540 140, 682 158 C808 174, 920 136, 1060 168 C1190 198, 1310 134, 1440 162 L1440 340 L0 340 Z"
        fill="#192F35"
      />
      <path
        d="M0 190 C90 145, 195 168, 305 198 C420 228, 540 140, 682 158 C808 174, 920 136, 1060 168 C1190 198, 1310 134, 1440 162 L1440 340 L0 340 Z"
        fill="url(#hatchHillFarA)"
      />
      <path
        d="M0 190 C90 145, 195 168, 305 198 C420 228, 540 140, 682 158 C808 174, 920 136, 1060 168 C1190 198, 1310 134, 1440 162"
        fill="none"
        stroke="#EFE6D2"
        strokeOpacity="0.2"
        strokeWidth="0.95"
      />
    </svg>
  );
}

/**
 * Mid ridges of Tirumala (Hills 3, 4, 5) with denser cross-hatching & subtle sacred lamp trail.
 */
export function MidTirumalaHillsSvg() {
  return (
    <svg
      viewBox="0 0 1440 280"
      preserveAspectRatio="xMidYMax slice"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="hatchHillMidA"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(38)"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#0E0F1A" strokeOpacity="0.45" strokeWidth="1" />
        </pattern>
        <pattern
          id="hatchHillMidB"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-24)"
        >
          <line x1="0" y1="0" x2="0" y2="5" stroke="#0E0F1A" strokeOpacity="0.4" strokeWidth="0.95" />
        </pattern>
      </defs>

      {/* Hill 3 */}
      <path
        d="M0 120 C140 82, 260 138, 410 122 C560 106, 650 64, 795 96 C935 128, 1085 78, 1235 112 C1330 134, 1390 108, 1440 98 L1440 280 L0 280 Z"
        fill="#15262D"
      />
      <path
        d="M0 120 C140 82, 260 138, 410 122 C560 106, 650 64, 795 96 C935 128, 1085 78, 1235 112 C1330 134, 1390 108, 1440 98 L1440 280 L0 280 Z"
        fill="url(#hatchHillMidA)"
      />
      <path
        d="M0 120 C140 82, 260 138, 410 122 C560 106, 650 64, 795 96 C935 128, 1085 78, 1235 112 C1330 134, 1390 108, 1440 98"
        fill="none"
        stroke="#3E8C84"
        strokeOpacity="0.34"
        strokeWidth="1.1"
      />

      {/* Hill 4 — broad terraced flank supporting the Tirumala gopuram */}
      <path
        d="M0 172 C155 124, 305 162, 468 148 C625 134, 725 118, 868 134 C1018 150, 1170 112, 1310 144 C1368 157, 1412 150, 1440 144 L1440 280 L0 280 Z"
        fill="#121E26"
      />
      <path
        d="M0 172 C155 124, 305 162, 468 148 C625 134, 725 118, 868 134 C1018 150, 1170 112, 1310 144 C1368 157, 1412 150, 1440 144 L1440 280 L0 280 Z"
        fill="url(#hatchHillMidB)"
      />
      {/* Whisper moonlight rim line */}
      <path
        d="M0 172 C155 124, 305 162, 468 148 C625 134, 725 118, 868 134 C1018 150, 1170 112, 1310 144 C1368 157, 1412 150, 1440 144"
        fill="none"
        stroke="#EFE6D2"
        strokeOpacity="0.24"
        strokeWidth="0.95"
      />

      {/* Hill 5 — faint footpath lanterns ascending toward the temple */}
      <path
        d="M495 215 Q 585 185, 650 165 T 736 138"
        fill="none"
        stroke="#E8862E"
        strokeOpacity="0.22"
        strokeWidth="0.8"
        strokeDasharray="2 7"
      />
      {[
        [520, 206],
        [562, 192],
        [604, 179],
        [646, 166],
        [686, 153],
        [720, 142],
      ].map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={1.3}
          fill="#E8862E"
          fillOpacity="0.8"
          className="poster-lamp"
          style={{ animationDelay: `${i * 0.4}s` }}
        />
      ))}
    </svg>
  );
}

/**
 * Near foothills of Tirumala (Hills 6 & 7) anchoring the temple ridge & sloping into Tirupati.
 */
export function NearTirumalaHillsSvg() {
  return (
    <svg
      viewBox="0 0 1440 210"
      preserveAspectRatio="xMidYMax slice"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="hatchHillNear"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(44)"
        >
          <line x1="0" y1="0" x2="0" y2="5" stroke="#0E0F1A" strokeOpacity="0.58" strokeWidth="1" />
        </pattern>
      </defs>

      {/* Hill 6 */}
      <path
        d="M0 78 C175 110, 320 56, 488 86 C650 116, 780 68, 932 94 C1105 124, 1265 56, 1440 84 L1440 210 L0 210 Z"
        fill="#101822"
      />
      <path
        d="M0 78 C175 110, 320 56, 488 86 C650 116, 780 68, 932 94 C1105 124, 1265 56, 1440 84 L1440 210 L0 210 Z"
        fill="url(#hatchHillNear)"
      />
      {/* Hill 7 — deep grounded ridge behind town rooftops */}
      <path
        d="M0 118 C210 88, 395 140, 610 114 C845 86, 1085 132, 1440 102 L1440 210 L0 210 Z"
        fill="#0D121B"
      />
      <path
        d="M0 118 C210 88, 395 140, 610 114 C845 86, 1085 132, 1440 102"
        fill="none"
        stroke="#3E8C84"
        strokeOpacity="0.22"
        strokeWidth="0.9"
      />
    </svg>
  );
}

/**
 * Intricate, architecturally grounded Dravidian temple gopuram silhouette
 * with 7 receding sculpted tiers, barrel-vaulted shala roof, 5 golden kalashas,
 * and warm glowing saffron lamp light emerging from the sanctum gateway.
 */
export function TempleGopuramSvg({ className = 'w-32 h-40' }: { className?: string }) {
  // 7 receding tiers (bottom -> top)
  const tiers = [
    { y: 122, w: 92, h: 12, count: 7 },
    { y: 109, w: 82, h: 11, count: 7 },
    { y: 97, w: 72, h: 10, count: 5 },
    { y: 86, w: 62, h: 9.5, count: 5 },
    { y: 75, w: 52, h: 9, count: 5 },
    { y: 65, w: 42, h: 8.5, count: 3 },
    { y: 56, w: 34, h: 7.5, count: 3 },
  ];

  return (
    <svg viewBox="0 0 180 180" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="gopuramGlow" cx="50%" cy="80%" r="58%">
          <stop offset="0%" stopColor="#E8862E" stopOpacity="0.58" />
          <stop offset="42%" stopColor="#E8862E" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#E8862E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dwaraLight" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#E8862E" />
          <stop offset="70%" stopColor="#EFE6D2" />
          <stop offset="100%" stopColor="#E8862E" />
        </linearGradient>
      </defs>

      {/* Warm saffron aura spilling behind & around the temple */}
      <circle cx="90" cy="126" r="82" fill="url(#gopuramGlow)" className="poster-lamp" />

      {/* Outer compound prakaram walls */}
      <rect x="14" y="156" width="152" height="16" fill="#0B0E17" />
      <line x1="14" y1="156" x2="166" y2="156" stroke="#E8862E" strokeOpacity="0.34" strokeWidth="1" />
      {/* Tiny wall deepam lamps */}
      {[28, 42, 138, 152].map((lx, i) => (
        <circle
          key={i}
          cx={lx}
          cy="154.5"
          r="1.4"
          fill="#E8862E"
          className="poster-lamp"
          style={{ animationDelay: `${i * 0.55}s` }}
        />
      ))}

      {/* Granite base plinth (adhishthana) */}
      <rect x="38" y="136" width="104" height="32" fill="#0B0E17" />
      <line x1="36" y1="136" x2="144" y2="136" stroke="#EFE6D2" strokeOpacity="0.32" strokeWidth="1" />
      <line x1="36" y1="141" x2="144" y2="141" stroke="#E8862E" strokeOpacity="0.22" strokeWidth="0.7" />
      {/* Subtle carved pilasters on base */}
      {[46, 56, 66, 114, 124, 134].map((px) => (
        <line key={px} x1={px} y1="141" x2={px} y2="166" stroke="#3E8C84" strokeOpacity="0.2" strokeWidth="0.9" />
      ))}

      {/* Glowing central gateway opening (dwara) */}
      <rect x="78" y="142" width="24" height="26" rx="1" fill="url(#dwaraLight)" />
      <rect x="82" y="146" width="16" height="22" fill="#EFE6D2" fillOpacity="0.55" />
      {/* Carved doorway lintel */}
      <rect x="74" y="139" width="32" height="3.2" fill="#0B0E17" stroke="#E8862E" strokeOpacity="0.55" strokeWidth="0.6" />

      {/* 7 receding stepped Dravidian tiers (talas) */}
      {tiers.map((t, idx) => {
        const x = 90 - t.w / 2;
        const step = t.w / (t.count + 1);
        return (
          <g key={idx}>
            {/* Tier main body */}
            <rect x={x} y={t.y} width={t.w} height={t.h} fill="#0D121B" />
            {/* Fine cornice overhang catching warm saffron light from below */}
            <line
              x1={x - 2}
              y1={t.y + t.h}
              x2={x + t.w + 2}
              y2={t.y + t.h}
              stroke="#E8862E"
              strokeOpacity={0.22 + (tiers.length - idx) * 0.03}
              strokeWidth="0.9"
            />
            <line
              x1={x - 1.5}
              y1={t.y}
              x2={x + t.w + 1.5}
              y2={t.y}
              stroke="#EFE6D2"
              strokeOpacity="0.28"
              strokeWidth="0.7"
            />
            {/* Miniature kuta / shala shrine crenellations */}
            {Array.from({ length: t.count }, (_, sIdx) => {
              const sx = x + step * (sIdx + 1);
              const isCenter = sIdx === Math.floor(t.count / 2);
              return (
                <g key={sIdx}>
                  <rect
                    x={sx - (isCenter ? 4 : 2.5)}
                    y={t.y + 1.5}
                    width={isCenter ? 8 : 5}
                    height={t.h - 3}
                    fill="#142029"
                  />
                  {isCenter && (
                    <rect
                      x={sx - 1.4}
                      y={t.y + 3.2}
                      width="2.8"
                      height="4"
                      fill="#E8862E"
                      fillOpacity="0.72"
                    />
                  )}
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Barrel-vaulted shala crown roof */}
      <path
        d="M72 56 Q72 38 90 38 Q108 38 108 56 Z"
        fill="#0D121B"
        stroke="#EFE6D2"
        strokeOpacity="0.34"
        strokeWidth="0.9"
      />
      {/* Central kudu horseshoe arch accent */}
      <path d="M84 56 Q90 42 96 56" stroke="#E8862E" strokeOpacity="0.55" strokeWidth="0.9" fill="none" />

      {/* 5 golden saffron kalasha finials */}
      {[78, 84, 90, 96, 102].map((kx, i) => (
        <g key={kx}>
          <line x1={kx} y1={i === 2 ? 32 : 35} x2={kx} y2={i === 2 ? 38 : 40} stroke="#E8862E" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx={kx} cy={i === 2 ? 31 : 34.5} r={i === 2 ? 1.8 : 1.25} fill="#E8862E" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Silky translucent mist band drifting softly between hill layers & town.
 * Uses a unique gradient id per instance so each veil keeps its own opacity.
 */
export function MistBandSvg({
  opacity = 0.2,
  gradId = 'mistGrad',
}: {
  opacity?: number;
  gradId?: string;
}) {
  return (
    <svg
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3E8C84" stopOpacity="0" />
          <stop offset="48%" stopColor="#EFE6D2" stopOpacity={opacity} />
          <stop offset="100%" stopColor="#0E0F1A" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M-60 66 Q220 28 480 62 T1020 58 T1500 66 L1500 120 L-60 120 Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}

/**
 * Tirupati town rooftops silhouette with fine architectural details & warm lit windows.
 */
export function TownRooftopsSvg() {
  const buildings = [
    { x: 0, w: 68, h: 48, roof: 'flat', wins: [[14, 14], [34, 14], [14, 28], [46, 28]] },
    { x: 64, w: 58, h: 62, roof: 'tank', wins: [[12, 16], [30, 16], [42, 34]] },
    { x: 118, w: 72, h: 44, roof: 'sloped', wins: [[16, 18], [42, 18]] },
    { x: 186, w: 54, h: 56, roof: 'flat', wins: [[14, 14], [32, 14], [24, 32]] },
    { x: 236, w: 66, h: 42, roof: 'flat', wins: [[18, 16], [40, 16]] },
    { x: 298, w: 78, h: 64, roof: 'parapet', wins: [[14, 16], [34, 16], [54, 16], [22, 36], [46, 36]] },
    { x: 372, w: 56, h: 48, roof: 'sloped', wins: [[16, 20], [34, 20]] },
    { x: 426, w: 74, h: 54, roof: 'tank', wins: [[14, 14], [36, 14], [52, 30]] },
    { x: 496, w: 62, h: 40, roof: 'flat', wins: [[18, 16], [40, 16]] },
    { x: 554, w: 80, h: 58, roof: 'flat', wins: [[14, 16], [32, 16], [52, 16], [26, 34]] },
    { x: 630, w: 58, h: 46, roof: 'sloped', wins: [[14, 20], [36, 20]] },
    { x: 684, w: 70, h: 60, roof: 'parapet', wins: [[16, 14], [38, 14], [20, 32], [44, 32]] },
    { x: 752, w: 60, h: 44, roof: 'flat', wins: [[18, 16], [36, 16]] },
    { x: 810, w: 76, h: 64, roof: 'tank', wins: [[14, 16], [36, 16], [54, 16], [32, 36]] },
    { x: 882, w: 64, h: 48, roof: 'flat', wins: [[16, 16], [38, 16]] },
    { x: 942, w: 72, h: 56, roof: 'sloped', wins: [[16, 20], [42, 20], [28, 36]] },
    { x: 1010, w: 58, h: 42, roof: 'flat', wins: [[14, 16], [36, 16]] },
    { x: 1064, w: 78, h: 66, roof: 'parapet', wins: [[14, 16], [36, 16], [56, 16], [24, 36], [46, 36]] },
    { x: 1138, w: 62, h: 48, roof: 'flat', wins: [[18, 16], [40, 16]] },
    { x: 1196, w: 72, h: 58, roof: 'tank', wins: [[16, 14], [38, 14], [24, 32]] },
    { x: 1264, w: 66, h: 44, roof: 'sloped', wins: [[14, 18], [40, 18]] },
    { x: 1326, w: 58, h: 54, roof: 'flat', wins: [[14, 16], [36, 16]] },
    { x: 1380, w: 64, h: 46, roof: 'flat', wins: [[16, 16], [38, 16]] },
  ];

  const baseY = 128;

  return (
    <svg
      viewBox="0 0 1440 132"
      preserveAspectRatio="xMidYMax slice"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="hatchTown"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(90)"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#3E8C84" strokeOpacity="0.06" strokeWidth="0.8" />
        </pattern>
      </defs>

      {buildings.map((b, idx) => {
        const topY = baseY - b.h;
        return (
          <g key={idx}>
            {b.roof === 'sloped' && (
              <polygon
                points={`${b.x - 3},${topY + 4} ${b.x + b.w / 2},${topY - 12} ${b.x + b.w + 3},${topY + 4}`}
                fill="#0B0E17"
                stroke="#EFE6D2"
                strokeOpacity="0.16"
                strokeWidth="0.8"
              />
            )}
            {b.roof === 'tank' && (
              <rect x={b.x + b.w - 20} y={topY - 10} width="12" height="10" rx="1" fill="#0B0E17" stroke="#3E8C84" strokeOpacity="0.22" strokeWidth="0.7" />
            )}
            {b.roof === 'parapet' && (
              <rect x={b.x} y={topY - 5} width={b.w} height="5" fill="#0B0E17" stroke="#EFE6D2" strokeOpacity="0.18" strokeWidth="0.7" />
            )}
            <rect x={b.x} y={topY} width={b.w} height={b.h + 8} fill="#090C14" />
            <rect x={b.x} y={topY} width={b.w} height={b.h + 8} fill="url(#hatchTown)" />
            <line
              x1={b.x}
              y1={topY}
              x2={b.x + b.w}
              y2={topY}
              stroke="#EFE6D2"
              strokeOpacity="0.15"
              strokeWidth="0.8"
            />
            {b.wins.map(([wx, wy], wi) => {
              const litWarm = (idx + wi) % 3 !== 0;
              const bright = (idx * 2 + wi) % 5 === 0;
              return (
                <rect
                  key={wi}
                  x={b.x + wx}
                  y={topY + wy}
                  width={bright ? 6.5 : 5}
                  height={bright ? 8 : 6.5}
                  rx="0.6"
                  fill={litWarm ? '#E8862E' : '#EFE6D2'}
                  fillOpacity={bright ? 0.92 : litWarm ? 0.65 : 0.42}
                  className={bright ? 'poster-lamp' : undefined}
                  style={bright ? { animationDelay: `${(idx % 6) * 0.5}s` } : undefined}
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Foreground framing foliage: swaying South Indian coconut palms & layered banyan/neem canopies
 * silhouette-cut in deep ink night with delicate moonlight rim strokes.
 */
export function ForegroundTreesSvg() {
  return (
    <svg
      viewBox="0 0 1440 260"
      preserveAspectRatio="xMidYMax slice"
      className="w-full h-full block"
      aria-hidden="true"
    >
      {/* Left banyan / neem canopy clusters */}
      <g fill="#06080E">
        <path d="M-20 260 L-20 130 C35 104, 110 112, 148 154 C192 140, 245 162, 260 202 C292 194, 336 218, 344 260 Z" />
        <path
          d="M-20 130 C35 104, 110 112, 148 154 C192 140, 245 162, 260 202"
          fill="none"
          stroke="#3E8C84"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
      </g>

      {/* Left graceful coconut palm */}
      <g className="poster-palm-sway">
        <path
          d="M156 260 Q144 180 182 96"
          fill="none"
          stroke="#06080E"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M156 260 Q144 180 182 96"
          fill="none"
          stroke="#3E8C84"
          strokeOpacity="0.16"
          strokeWidth="1"
        />
        {/* Feathered arching fronds with delicate leaf notches */}
        <g stroke="#06080E" strokeLinecap="round" fill="none">
          <path d="M182 96 Q132 62 92 86" strokeWidth="5.5" />
          <path d="M182 96 Q128 96 86 130" strokeWidth="5" />
          <path d="M182 96 Q152 44 118 32" strokeWidth="4.5" />
          <path d="M182 96 Q216 46 254 58" strokeWidth="5" />
          <path d="M182 96 Q234 80 264 116" strokeWidth="5.5" />
          <path d="M182 96 Q212 118 228 158" strokeWidth="4.5" />
          {/* Fine leaflet feather drips */}
          <path d="M150 74l-6 12M132 72l-4 14M114 78l-2 12M164 60l-10 8M146 46l-10 6M208 60l4 14M228 58l2 14M222 86l-4 14M244 96l-4 14M148 98l-10 10M124 106l-8 12" strokeWidth="2.1" />
        </g>
        {/* Subtle parchment moonlight highlights on top fronds */}
        <path d="M182 96 Q152 44 118 32" stroke="#EFE6D2" strokeOpacity="0.2" strokeWidth="0.9" fill="none" />
        <path d="M182 96 Q216 46 254 58" stroke="#EFE6D2" strokeOpacity="0.18" strokeWidth="0.9" fill="none" />
      </g>

      {/* Right graceful coconut palm */}
      <g className="poster-palm-sway" style={{ animationDelay: '1.8s' }}>
        <path
          d="M1284 260 Q1296 172 1248 82"
          fill="none"
          stroke="#06080E"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <g stroke="#06080E" strokeLinecap="round" fill="none">
          <path d="M1248 82 Q1190 54 1154 78" strokeWidth="5.5" />
          <path d="M1248 82 Q1196 90 1162 126" strokeWidth="5" />
          <path d="M1248 82 Q1222 30 1184 24" strokeWidth="4.5" />
          <path d="M1248 82 Q1296 36 1344 50" strokeWidth="5.5" />
          <path d="M1248 82 Q1310 74 1350 112" strokeWidth="5.5" />
          <path d="M1248 82 Q1282 112 1296 154" strokeWidth="4.5" />
          {/* Fine leaflet feather drips */}
          <path d="M1214 66l-4 13M1194 64l-4 14M1174 70l-2 12M1226 48l-8 8M1208 32l-10 6M1274 52l4 14M1298 48l4 14M1320 50l4 13M1290 82l-2 14M1318 88l-2 14M1208 98l-6 12" strokeWidth="2.1" />
        </g>
        <path d="M1248 82 Q1222 30 1184 24" stroke="#EFE6D2" strokeOpacity="0.22" strokeWidth="0.9" fill="none" />
        <path d="M1248 82 Q1296 36 1344 50" stroke="#EFE6D2" strokeOpacity="0.18" strokeWidth="0.9" fill="none" />
      </g>

      {/* Right tamarind / banyan canopy */}
      <g fill="#06080E">
        <path d="M1460 260 L1460 118 C1398 92, 1326 112, 1294 156 C1248 142, 1196 168, 1180 206 C1142 200, 1104 222, 1094 260 Z" />
        <path
          d="M1460 118 C1398 92, 1326 112, 1294 156 C1248 142, 1196 168, 1180 206"
          fill="none"
          stroke="#3E8C84"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
      </g>

      {/* Bottom dark vignette grounding strip blending smoothly into page */}
      <rect x="0" y="242" width="1440" height="20" fill="#06080E" />
    </svg>
  );
}
