/**
 * Warm hand-printed Indian poster SVG layers for the Hero ("Seven hills").
 * Palette:
 *   warm near-black #15110F | parchment #EFE6D2 | saffron #E8862E
 *   sun yellow #F7C843 | red #E0452F | muted teal #3E8C84
 */

const FINE_STARS: Array<{ x: number; y: number; r: number; o: number; tw?: string; cross?: boolean }> = [
  { x: 52, y: 54, r: 1.3, o: 0.85, cross: true },
  { x: 112, y: 120, r: 1.0, o: 0.65 },
  { x: 168, y: 42, r: 1.4, o: 0.88, tw: '1.1s' },
  { x: 224, y: 98, r: 0.9, o: 0.58 },
  { x: 282, y: 152, r: 1.2, o: 0.72 },
  { x: 342, y: 38, r: 1.0, o: 0.62 },
  { x: 404, y: 84, r: 1.3, o: 0.8, tw: '2.4s' },
  { x: 472, y: 128, r: 0.9, o: 0.52 },
  { x: 538, y: 44, r: 1.2, o: 0.75 },
  { x: 896, y: 42, r: 1.3, o: 0.82, cross: true },
  { x: 958, y: 98, r: 1.0, o: 0.65 },
  { x: 1024, y: 52, r: 1.2, o: 0.78, tw: '1.7s' },
  { x: 1094, y: 124, r: 1.0, o: 0.6 },
  { x: 1164, y: 48, r: 1.4, o: 0.88, cross: true, tw: '0.6s' },
  { x: 1236, y: 108, r: 0.9, o: 0.55 },
  { x: 1304, y: 62, r: 1.2, o: 0.78 },
  { x: 1384, y: 88, r: 1.4, o: 0.84, tw: '2.9s' },
  { x: 88, y: 204, r: 1.0, o: 0.58 },
  { x: 196, y: 236, r: 1.1, o: 0.62 },
  { x: 312, y: 198, r: 0.9, o: 0.5 },
  { x: 1118, y: 208, r: 1.1, o: 0.66 },
  { x: 1242, y: 224, r: 1.0, o: 0.58 },
  { x: 1356, y: 186, r: 1.2, o: 0.72 },
];

export function PosterStarSkySvg() {
  return (
    <svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMin slice" className="w-full h-full block" aria-hidden="true">
      <path d="M -40 220 Q 720 18 1480 146" fill="none" stroke="#EFE6D2" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="3 8" />
      {FINE_STARS.map((s, idx) => (
        <g key={idx} className={s.tw ? 'poster-star' : undefined} style={s.tw ? { animationDelay: s.tw } : undefined}>
          <circle
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={idx % 6 === 0 ? '#F7C843' : idx % 4 === 0 ? '#E8862E' : '#EFE6D2'}
            fillOpacity={s.o}
          />
          {s.cross && (
            <g stroke="#F7C843" strokeOpacity={s.o * 0.75} strokeWidth="0.75">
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
 * Large bright saffron-to-yellow printed sun disc behind the Hero name.
 */
export function BrightSunDiscSvg({ className = 'w-[340px] h-[340px]' }: { className?: string }) {
  const rays = Array.from({ length: 40 }, (_, i) => {
    const angle = (i * 360) / 40;
    const isMajor = i % 2 === 0;
    return { angle, r1: 118, r2: isMajor ? 186 : 154, w: isMajor ? 1.5 : 0.85 };
  });

  return (
    <svg viewBox="0 0 380 380" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="heroSunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F7C843" stopOpacity="0.52" />
          <stop offset="46%" stopColor="#E8862E" stopOpacity="0.28" />
          <stop offset="72%" stopColor="#E0452F" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#15110F" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="heroSunFace" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#F7C843" />
          <stop offset="54%" stopColor="#E8862E" />
          <stop offset="100%" stopColor="#E0452F" />
        </linearGradient>
        <pattern id="sunHalftone" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="0.95" fill="#15110F" fillOpacity="0.16" />
        </pattern>
        <clipPath id="sunClip">
          <circle cx="190" cy="190" r="112" />
        </clipPath>
      </defs>

      {/* Warm fiery corona */}
      <circle cx="190" cy="190" r="188" fill="url(#heroSunGlow)" />

      {/* Slow turning woodblock rays */}
      <g className="hero-sun-rays">
        {rays.map((ray) => {
          const rad = (ray.angle * Math.PI) / 180;
          const x1 = 190 + Math.cos(rad) * ray.r1;
          const y1 = 190 + Math.sin(rad) * ray.r1;
          const x2 = 190 + Math.cos(rad) * ray.r2;
          const y2 = 190 + Math.sin(rad) * ray.r2;
          return (
            <line
              key={ray.angle}
              x1={x1.toFixed(1)}
              y1={y1.toFixed(1)}
              x2={x2.toFixed(1)}
              y2={y2.toFixed(1)}
              stroke={ray.angle % 36 === 0 ? '#F7C843' : '#E0452F'}
              strokeOpacity={ray.w > 1 ? 0.65 : 0.4}
              strokeWidth={ray.w}
              strokeLinecap="round"
            />
          );
        })}
      </g>

      {/* Bright banded printed sun disc */}
      <g clipPath="url(#sunClip)">
        <circle cx="190" cy="190" r="112" fill="url(#heroSunFace)" />
        {/* Vintage Indian poster horizontal print bands */}
        <rect x="78" y="218" width="224" height="10" fill="#E0452F" fillOpacity="0.45" />
        <rect x="78" y="236" width="224" height="12" fill="#15110F" fillOpacity="0.22" />
        <rect x="78" y="256" width="224" height="16" fill="#15110F" fillOpacity="0.34" />
        {/* Subtle halftone grain across lower half */}
        <rect x="78" y="182" width="224" height="120" fill="url(#sunHalftone)" />
      </g>

      {/* Crisp cream printed ring */}
      <circle cx="190" cy="190" r="112" stroke="#EFE6D2" strokeOpacity="0.88" strokeWidth="1.8" />
      <circle cx="190" cy="190" r="122" stroke="#F7C843" strokeOpacity="0.42" strokeWidth="0.9" strokeDasharray="3 8" />
    </svg>
  );
}

export function RealisticSatelliteSvg({ className = 'w-14 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 116 64" fill="none" className={className} aria-hidden="true">
      <line x1="-18" y1="32" x2="22" y2="32" stroke="#F7C843" strokeOpacity="0.32" strokeWidth="1" strokeDasharray="3 5" />
      <g transform="translate(8 23)">
        <rect x="0" y="0" width="32" height="18" fill="#163538" stroke="#3E8C84" strokeWidth="1.2" />
        <line x1="10" y1="0" x2="10" y2="18" stroke="#3E8C84" strokeWidth="0.8" />
        <line x1="21" y1="0" x2="21" y2="18" stroke="#3E8C84" strokeWidth="0.8" />
        <line x1="0" y1="9" x2="32" y2="9" stroke="#3E8C84" strokeWidth="0.8" />
      </g>
      <line x1="40" y1="32" x2="48" y2="32" stroke="#EFE6D2" strokeWidth="1.2" />
      <line x1="68" y1="32" x2="76" y2="32" stroke="#EFE6D2" strokeWidth="1.2" />
      <g transform="translate(76 23)">
        <rect x="0" y="0" width="32" height="18" fill="#163538" stroke="#3E8C84" strokeWidth="1.2" />
        <line x1="10" y1="0" x2="10" y2="18" stroke="#3E8C84" strokeWidth="0.8" />
        <line x1="21" y1="0" x2="21" y2="18" stroke="#3E8C84" strokeWidth="0.8" />
        <line x1="0" y1="9" x2="32" y2="9" stroke="#3E8C84" strokeWidth="0.8" />
      </g>
      <polygon points="48,22 68,22 70,32 68,42 48,42 46,32" fill="#F7C843" stroke="#E0452F" strokeWidth="1.2" />
      <path d="M51 42 L58 51 L65 42" stroke="#EFE6D2" strokeWidth="1" fill="none" />
      <ellipse cx="58" cy="51" rx="7.5" ry="2.6" fill="#EFE6D2" stroke="#15110F" strokeWidth="0.7" />
    </svg>
  );
}

/** Tiny rocky-ridge tree cluster silhouette helper */
function RidgeTrees({ coords, color = '#120D0B' }: { coords: Array<[number, number, number]>; color?: string }) {
  return (
    <g fill={color}>
      {coords.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <polygon points="0,-16 -6,-4 -3,-4 -8,4 8,4 3,-4 6,-4" />
          <rect x="-1.2" y="3" width="2.4" height="5" />
        </g>
      ))}
    </g>
  );
}

/**
 * Far solid rocky ridges of Tirumala (Hills 1 & 2) — crisp angular granite crests + trees.
 */
export function FarTirumalaHillsSvg() {
  return (
    <svg viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" className="w-full h-full block" aria-hidden="true">
      <defs>
        <pattern id="rockHatchFar" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(36)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#EFE6D2" strokeOpacity="0.08" strokeWidth="0.9" />
        </pattern>
      </defs>
      {/* Hill 1 — solid jagged eastern peak */}
      <polygon
        points="0,248 92,190 168,208 264,132 342,158 438,104 514,134 612,118 710,82 818,128 922,94 1038,126 1152,72 1258,112 1352,92 1440,148 1440,360 0,360"
        fill="#35211A"
      />
      <polygon
        points="0,248 92,190 168,208 264,132 342,158 438,104 514,134 612,118 710,82 818,128 922,94 1038,126 1152,72 1258,112 1352,92 1440,148 1440,360 0,360"
        fill="url(#rockHatchFar)"
      />
      {/* Lit rock facets catching the bright saffron sun */}
      <polygon points="438,104 514,134 452,188 378,162" fill="#E8862E" fillOpacity="0.18" />
      <polygon points="710,82 818,128 742,194 646,162" fill="#F7C843" fillOpacity="0.14" />
      <polygon points="1152,72 1258,112 1172,178 1094,148" fill="#E0452F" fillOpacity="0.16" />
      <polyline
        points="0,248 92,190 168,208 264,132 342,158 438,104 514,134 612,118 710,82 818,128 922,94 1038,126 1152,72 1258,112 1352,92 1440,148"
        fill="none"
        stroke="#F7C843"
        strokeOpacity="0.4"
        strokeWidth="1.3"
      />
      <RidgeTrees
        color="#241612"
        coords={[
          [264, 132, 0.9], [282, 138, 0.75], [438, 104, 0.95], [456, 112, 0.8],
          [922, 94, 0.9], [1152, 72, 1.0], [1174, 80, 0.8], [1352, 92, 0.85],
        ]}
      />
    </svg>
  );
}

/**
 * Mid solid rocky ridges of Tirumala (Hills 3, 4, 5) with deep cliff shadows & ridge trees.
 */
export function MidTirumalaHillsSvg() {
  return (
    <svg viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" className="w-full h-full block" aria-hidden="true">
      <defs>
        <pattern id="rockHatchMid" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#0E0B09" strokeOpacity="0.46" strokeWidth="1" />
        </pattern>
      </defs>
      <polygon
        points="0,152 124,116 218,144 338,94 466,136 592,102 720,126 862,84 996,128 1128,88 1266,132 1372,102 1440,124 1440,300 0,300"
        fill="#241915"
      />
      <polygon
        points="0,152 124,116 218,144 338,94 466,136 592,102 720,126 862,84 996,128 1128,88 1266,132 1372,102 1440,124 1440,300 0,300"
        fill="url(#rockHatchMid)"
      />
      {/* Shadow cliff planes */}
      <polygon points="338,94 466,136 420,210 296,170" fill="#15100D" fillOpacity="0.72" />
      <polygon points="862,84 996,128 948,204 824,164" fill="#15100D" fillOpacity="0.72" />
      {/* Warm rim highlights */}
      <polyline
        points="0,152 124,116 218,144 338,94 466,136 592,102 720,126 862,84 996,128 1128,88 1266,132 1372,102 1440,124"
        fill="none"
        stroke="#E8862E"
        strokeOpacity="0.48"
        strokeWidth="1.2"
      />
      <RidgeTrees
        color="#18110E"
        coords={[
          [116, 118, 1.0], [136, 122, 0.85], [326, 98, 1.05], [352, 102, 0.85],
          [460, 134, 0.9], [854, 88, 1.0], [878, 92, 0.85], [1118, 92, 1.05],
          [1142, 98, 0.9], [1362, 104, 1.0], [1386, 110, 0.85],
        ]}
      />
    </svg>
  );
}

/**
 * Near solid foothills (Hills 6 & 7) anchoring the temple ridge & town valley.
 */
export function NearTirumalaHillsSvg() {
  return (
    <svg viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" className="w-full h-full block" aria-hidden="true">
      <polygon
        points="0,98 158,64 294,104 446,72 608,112 768,78 938,110 1094,66 1258,100 1388,74 1440,92 1440,220 0,220"
        fill="#1A120F"
      />
      <polyline
        points="0,98 158,64 294,104 446,72 608,112 768,78 938,110 1094,66 1258,100 1388,74 1440,92"
        fill="none"
        stroke="#3E8C84"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <RidgeTrees
        color="#120C0A"
        coords={[
          [64, 84, 1.1], [156, 66, 1.2], [182, 70, 0.95], [442, 74, 1.15],
          [468, 78, 0.9], [1088, 68, 1.2], [1114, 72, 0.95], [1378, 76, 1.1],
        ]}
      />
    </svg>
  );
}

/**
 * GRAND 3x larger Dravidian 7-tier temple gopuram silhouette radiating warm saffron,
 * sun-yellow, and red sanctum lamp light across the valley.
 */
export function TempleGopuramSvg({ className = 'w-64 h-64' }: { className?: string }) {
  const tiers = [
    { y: 120, w: 108, h: 13, count: 7 },
    { y: 106, w: 96, h: 12, count: 7 },
    { y: 93, w: 84, h: 11, count: 7 },
    { y: 81, w: 72, h: 10.5, count: 5 },
    { y: 69, w: 60, h: 10, count: 5 },
    { y: 58, w: 48, h: 9.5, count: 5 },
    { y: 48, w: 38, h: 8.5, count: 3 },
  ];

  return (
    <svg viewBox="0 0 200 190" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="gopuramGrandGlow" cx="50%" cy="76%" r="58%">
          <stop offset="0%" stopColor="#F7C843" stopOpacity="0.62" />
          <stop offset="35%" stopColor="#E8862E" stopOpacity="0.34" />
          <stop offset="68%" stopColor="#E0452F" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#15110F" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dwaraWarm" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#F7C843" />
          <stop offset="55%" stopColor="#E8862E" />
          <stop offset="100%" stopColor="#E0452F" />
        </linearGradient>
      </defs>

      {/* Rich warm aura illuminating surrounding hills & mist */}
      <circle cx="100" cy="126" r="96" fill="url(#gopuramGrandGlow)" className="poster-lamp" />

      {/* Outer prakaram wall */}
      <rect x="8" y="160" width="184" height="22" fill="#120D0B" stroke="#E8862E" strokeOpacity="0.45" strokeWidth="1" />
      {[24, 40, 160, 176].map((lx, i) => (
        <circle key={i} cx={lx} cy="158" r="2.2" fill="#F7C843" className="poster-lamp" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}

      {/* Granite plinth base */}
      <rect x="38" y="135" width="124" height="44" fill="#140E0C" />
      <line x1="36" y1="135" x2="164" y2="135" stroke="#F7C843" strokeOpacity="0.62" strokeWidth="1.2" />
      <line x1="36" y1="142" x2="164" y2="142" stroke="#E8862E" strokeOpacity="0.35" strokeWidth="0.9" />
      {[48, 60, 72, 128, 140, 152].map((px) => (
        <line key={px} x1={px} y1="142" x2={px} y2="176" stroke="#E8862E" strokeOpacity="0.32" strokeWidth="1.1" />
      ))}

      {/* Luminous sanctum gateway */}
      <rect x="84" y="142" width="32" height="36" fill="url(#dwaraWarm)" />
      <rect x="89" y="147" width="22" height="31" fill="#EFE6D2" fillOpacity="0.65" />
      <rect x="80" y="138" width="40" height="4.5" fill="#120D0B" stroke="#F7C843" strokeOpacity="0.8" strokeWidth="0.9" />

      {/* 7 sculpted Dravidian tiers */}
      {tiers.map((t, idx) => {
        const x = 100 - t.w / 2;
        const step = t.w / (t.count + 1);
        return (
          <g key={idx}>
            <rect x={x} y={t.y} width={t.w} height={t.h} fill="#140E0C" />
            <line
              x1={x - 2}
              y1={t.y + t.h}
              x2={x + t.w + 2}
              y2={t.y + t.h}
              stroke="#E8862E"
              strokeOpacity={0.38 + (tiers.length - idx) * 0.04}
              strokeWidth="1.1"
            />
            <line
              x1={x - 1.5}
              y1={t.y}
              x2={x + t.w + 1.5}
              y2={t.y}
              stroke="#EFE6D2"
              strokeOpacity="0.38"
              strokeWidth="0.85"
            />
            {Array.from({ length: t.count }, (_, sIdx) => {
              const sx = x + step * (sIdx + 1);
              const isCenter = sIdx === Math.floor(t.count / 2);
              return (
                <g key={sIdx}>
                  <rect
                    x={sx - (isCenter ? 4.5 : 2.8)}
                    y={t.y + 1.5}
                    width={isCenter ? 9 : 5.6}
                    height={t.h - 3}
                    fill="#261813"
                  />
                  {isCenter && (
                    <rect
                      x={sx - 1.6}
                      y={t.y + 3}
                      width="3.2"
                      height="4.5"
                      fill="#F7C843"
                      fillOpacity="0.92"
                    />
                  )}
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Barrel-vaulted shala roof */}
      <path d="M80 48 Q80 28 100 28 Q120 28 120 48 Z" fill="#140E0C" stroke="#F7C843" strokeOpacity="0.6" strokeWidth="1.1" />
      <path d="M93 48 Q100 32 107 48" stroke="#E0452F" strokeOpacity="0.85" strokeWidth="1.2" fill="none" />

      {/* 5 gleaming saffron/yellow kalasha finials */}
      {[86, 93, 100, 107, 114].map((kx, i) => (
        <g key={kx}>
          <line x1={kx} y1={i === 2 ? 19 : 23} x2={kx} y2={i === 2 ? 28 : 31} stroke="#F7C843" strokeWidth="1.5" />
          <circle cx={kx} cy={i === 2 ? 18 : 22} r={i === 2 ? 2.4 : 1.7} fill="#F7C843" />
        </g>
      ))}
    </svg>
  );
}

export function MistBandSvg({ opacity = 0.16, gradId = 'mistGrad' }: { opacity?: number; gradId?: string }) {
  return (
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="w-full h-full block" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E8862E" stopOpacity="0" />
          <stop offset="50%" stopColor="#EFE6D2" stopOpacity={opacity} />
          <stop offset="100%" stopColor="#15110F" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M-60 66 Q220 28 480 62 T1020 58 T1500 66 L1500 120 L-60 120 Z" fill={`url(#${gradId})`} />
    </svg>
  );
}

/**
 * Clearly visible Tirupati town rooftops with warm lit windows & parapet outlines.
 */
export function TownRooftopsSvg() {
  const buildings = [
    { x: 0, w: 72, h: 66, roof: 'flat', wins: [[14, 16], [38, 16], [14, 38], [46, 38]] },
    { x: 68, w: 62, h: 80, roof: 'tank', wins: [[12, 18], [34, 18], [14, 42], [42, 42]] },
    { x: 126, w: 78, h: 58, roof: 'sloped', wins: [[18, 22], [46, 22]] },
    { x: 200, w: 60, h: 74, roof: 'parapet', wins: [[14, 16], [36, 16], [26, 40]] },
    { x: 256, w: 74, h: 56, roof: 'flat', wins: [[16, 18], [46, 18]] },
    { x: 326, w: 84, h: 82, roof: 'parapet', wins: [[14, 18], [36, 18], [58, 18], [22, 44], [50, 44]] },
    { x: 406, w: 62, h: 62, roof: 'sloped', wins: [[16, 24], [38, 24]] },
    { x: 464, w: 78, h: 72, roof: 'tank', wins: [[14, 16], [38, 16], [54, 38]] },
    { x: 538, w: 66, h: 54, roof: 'flat', wins: [[18, 18], [42, 18]] },
    { x: 600, w: 86, h: 68, roof: 'flat', wins: [[14, 18], [38, 18], [60, 18], [28, 40]] },
    { x: 682, w: 64, h: 58, roof: 'sloped', wins: [[16, 22], [40, 22]] },
    { x: 742, w: 76, h: 78, roof: 'parapet', wins: [[16, 16], [42, 16], [20, 40], [48, 40]] },
    { x: 814, w: 68, h: 60, roof: 'flat', wins: [[18, 18], [42, 18]] },
    { x: 878, w: 82, h: 84, roof: 'tank', wins: [[14, 18], [38, 18], [60, 18], [34, 44]] },
    { x: 956, w: 70, h: 64, roof: 'flat', wins: [[18, 18], [44, 18]] },
    { x: 1022, w: 78, h: 72, roof: 'sloped', wins: [[16, 24], [46, 24], [30, 44]] },
    { x: 1096, w: 64, h: 56, roof: 'flat', wins: [[14, 18], [40, 18]] },
    { x: 1156, w: 82, h: 82, roof: 'parapet', wins: [[14, 18], [38, 18], [60, 18], [24, 44], [50, 44]] },
    { x: 1234, w: 68, h: 64, roof: 'flat', wins: [[18, 18], [44, 18]] },
    { x: 1298, w: 76, h: 74, roof: 'tank', wins: [[16, 16], [42, 16], [26, 40]] },
    { x: 1370, w: 72, h: 60, roof: 'sloped', wins: [[16, 22], [44, 22]] },
  ];

  const baseY = 148;

  return (
    <svg viewBox="0 0 1440 152" preserveAspectRatio="xMidYMax slice" className="w-full h-full block" aria-hidden="true">
      {buildings.map((b, idx) => {
        const topY = baseY - b.h;
        return (
          <g key={idx}>
            {b.roof === 'sloped' && (
              <polygon
                points={`${b.x - 4},${topY + 5} ${b.x + b.w / 2},${topY - 14} ${b.x + b.w + 4},${topY + 5}`}
                fill="#1D1411"
                stroke="#E8862E"
                strokeOpacity="0.52"
                strokeWidth="1.2"
              />
            )}
            {b.roof === 'tank' && (
              <rect x={b.x + b.w - 22} y={topY - 12} width="14" height="12" rx="1" fill="#1D1411" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1" />
            )}
            {b.roof === 'parapet' && (
              <rect x={b.x} y={topY - 6} width={b.w} height="6" fill="#1D1411" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1" />
            )}
            <rect x={b.x} y={topY} width={b.w} height={b.h + 10} fill="#140F0D" />
            <line x1={b.x} y1={topY} x2={b.x + b.w} y2={topY} stroke="#EFE6D2" strokeOpacity="0.48" strokeWidth="1.2" />
            <line x1={b.x} y1={topY} x2={b.x} y2={baseY} stroke="#EFE6D2" strokeOpacity="0.16" strokeWidth="0.9" />
            {b.wins.map(([wx, wy], wi) => {
              const color = (idx + wi) % 4 === 0 ? '#E0452F' : (idx + wi) % 2 === 0 ? '#F7C843' : '#E8862E';
              return (
                <rect
                  key={wi}
                  x={b.x + wx}
                  y={topY + wy}
                  width="9"
                  height="11"
                  rx="0.8"
                  fill={color}
                  fillOpacity="0.9"
                  className={(idx + wi) % 5 === 0 ? 'poster-lamp' : undefined}
                  style={(idx + wi) % 5 === 0 ? { animationDelay: `${(idx % 6) * 0.45}s` } : undefined}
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
 * Foreground framing foliage (subtle corners so the town rooftops & grand gopuram stay fully visible).
 */
export function ForegroundTreesSvg() {
  return (
    <svg viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice" className="w-full h-full block" aria-hidden="true">
      <g className="poster-palm-sway">
        <path d="M90 240 Q82 162 118 88" fill="none" stroke="#0C0807" strokeWidth="10" strokeLinecap="round" />
        <g stroke="#0C0807" strokeLinecap="round" fill="none">
          <path d="M118 88 Q74 58 34 78" strokeWidth="5.5" />
          <path d="M118 88 Q68 92 28 124" strokeWidth="5" />
          <path d="M118 88 Q96 42 66 28" strokeWidth="4.5" />
          <path d="M118 88 Q154 44 190 56" strokeWidth="5" />
          <path d="M118 88 Q168 78 198 112" strokeWidth="5" />
        </g>
        <path d="M118 88 Q96 42 66 28" stroke="#F7C843" strokeOpacity="0.32" strokeWidth="1" fill="none" />
      </g>

      <g className="poster-palm-sway" style={{ animationDelay: '1.8s' }}>
        <path d="M1350 240 Q1358 158 1316 78" fill="none" stroke="#0C0807" strokeWidth="10" strokeLinecap="round" />
        <g stroke="#0C0807" strokeLinecap="round" fill="none">
          <path d="M1316 78 Q1264 50 1228 72" strokeWidth="5.5" />
          <path d="M1316 78 Q1272 86 1236 118" strokeWidth="5" />
          <path d="M1316 78 Q1296 32 1260 22" strokeWidth="4.5" />
          <path d="M1316 78 Q1360 36 1404 52" strokeWidth="5.5" />
          <path d="M1316 78 Q1372 72 1412 108" strokeWidth="5" />
        </g>
        <path d="M1316 78 Q1296 32 1260 22" stroke="#F7C843" strokeOpacity="0.32" strokeWidth="1" fill="none" />
      </g>

      <rect x="0" y="226" width="1440" height="16" fill="#0E0B0A" />
    </svg>
  );
}

export function TornPaperSlip({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative inline-flex items-center justify-center px-5 py-2 ${className}`}>
      <svg viewBox="0 0 280 48" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
        <path
          d="M6 4 L28 6 L54 3 L88 5 L124 3 L162 6 L198 4 L236 6 L274 3 L276 14 L272 24 L277 35 L273 45 L242 43 L204 46 L168 42 L130 45 L92 43 L52 46 L20 43 L4 45 L2 33 L7 23 L3 12 Z"
          fill="#EFE6D2"
          stroke="#15110F"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
      </svg>
      <span className="relative z-10 poster-note text-[20px] leading-none text-[#15110F] font-semibold">
        {children}
      </span>
    </div>
  );
}
