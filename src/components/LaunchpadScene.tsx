/**
 * Polished warm hand-printed Indian poster SVG layers for the Hero ("Seven hills").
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
 * Exact-diameter engraved sun disc with EXACTLY 24 rays.
 * Pass w-[520px] h-[520px] (desktop) or w-[320px] h-[320px] (mobile) —
 * the solid sun circle fills the entire SVG box, with rays extending around it via overflow-visible.
 */
export function BrightSunDiscSvg({ className = 'w-[520px] h-[520px]' }: { className?: string }) {
  const rays = Array.from({ length: 24 }, (_, i) => {
    const angle = (i * 360) / 24;
    const isMajor = i % 2 === 0;
    return { angle, r1: 268, r2: isMajor ? 344 : 316, w: isMajor ? 2.4 : 1.5 };
  });

  return (
    <svg
      viewBox="0 0 520 520"
      fill="none"
      className={`${className} overflow-visible`}
      data-hero-sun-disc
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="heroSunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F7C843" stopOpacity="0.46" />
          <stop offset="56%" stopColor="#E8862E" stopOpacity="0.24" />
          <stop offset="82%" stopColor="#E0452F" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#15110F" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="heroSunFace" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#F7C843" />
          <stop offset="54%" stopColor="#E8862E" />
          <stop offset="100%" stopColor="#E0452F" />
        </linearGradient>
        <pattern id="sunHalftone" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r="1.2" fill="#15110F" fillOpacity="0.14" />
        </pattern>
        <clipPath id="sunClip">
          <circle cx="260" cy="260" r="258" />
        </clipPath>
      </defs>

      <circle cx="260" cy="260" r="350" fill="url(#heroSunGlow)" />

      {/* Exactly 24 radiating rays */}
      <g className="hero-sun-rays" data-sun-rays="24">
        {rays.map((ray) => {
          const rad = (ray.angle * Math.PI) / 180;
          return (
            <line
              key={ray.angle}
              x1={(260 + Math.cos(rad) * ray.r1).toFixed(1)}
              y1={(260 + Math.sin(rad) * ray.r1).toFixed(1)}
              x2={(260 + Math.cos(rad) * ray.r2).toFixed(1)}
              y2={(260 + Math.sin(rad) * ray.r2).toFixed(1)}
              stroke={ray.angle % 30 === 0 ? '#F7C843' : '#E0452F'}
              strokeOpacity={ray.w > 2 ? 0.72 : 0.48}
              strokeWidth={ray.w}
              strokeLinecap="round"
            />
          );
        })}
      </g>

      {/* Solid engraved sun disc (diameter = 100% of element width/height) */}
      <g clipPath="url(#sunClip)">
        <circle cx="260" cy="260" r="258" fill="url(#heroSunFace)" />
        <rect x="0" y="330" width="520" height="24" fill="#E0452F" fillOpacity="0.38" />
        <rect x="0" y="370" width="520" height="28" fill="#15110F" fillOpacity="0.2" />
        <rect x="0" y="416" width="520" height="36" fill="#15110F" fillOpacity="0.3" />
        <rect x="0" y="260" width="520" height="260" fill="url(#sunHalftone)" />
      </g>

      <circle cx="260" cy="260" r="258" stroke="#EFE6D2" strokeOpacity="0.82" strokeWidth="2.4" />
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

/** Dense rounded canopy tree cluster lining a granite hill ridge */
function CanopyTrees({
  trees,
  fill = '#1B120E',
}: {
  trees: Array<[number, number, number]>;
  fill?: string;
}) {
  return (
    <g fill={fill}>
      {trees.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle cx={0} cy={-r * 0.7} r={r} />
          <circle cx={-r * 0.65} cy={-r * 0.35} r={r * 0.72} />
          <circle cx={r * 0.65} cy={-r * 0.3} r={r * 0.68} />
        </g>
      ))}
    </g>
  );
}

/**
 * Layer 1 (Far): Rounded rocky Tirumala granite domes with woodcut hatching & dense ridge canopy.
 */
export function FarTirumalaHillsSvg() {
  return (
    <svg viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" className="w-full h-full block" aria-hidden="true">
      <defs>
        <pattern id="roundedHatchFar" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#EFE6D2" strokeOpacity="0.1" strokeWidth="0.9" />
        </pattern>
        <pattern id="roundedCrossFar" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#15110F" strokeOpacity="0.32" strokeWidth="0.9" />
        </pattern>
      </defs>

      <path
        d="M0 250 C70 218, 128 196, 198 202 C252 206, 304 148, 396 144 C478 140, 526 172, 588 164 C658 156, 720 118, 816 122 C906 126, 956 154, 1022 146 C1102 136, 1172 98, 1266 108 C1344 116, 1396 144, 1440 162 L1440 360 L0 360 Z"
        fill="#39241B"
      />
      <path
        d="M0 250 C70 218, 128 196, 198 202 C252 206, 304 148, 396 144 C478 140, 526 172, 588 164 C658 156, 720 118, 816 122 C906 126, 956 154, 1022 146 C1102 136, 1172 98, 1266 108 C1344 116, 1396 144, 1440 162 L1440 360 L0 360 Z"
        fill="url(#roundedHatchFar)"
      />
      <path
        d="M0 250 C70 218, 128 196, 198 202 C252 206, 304 148, 396 144 C478 140, 526 172, 588 164 C658 156, 720 118, 816 122 C906 126, 956 154, 1022 146 C1102 136, 1172 98, 1266 108 C1344 116, 1396 144, 1440 162 L1440 360 L0 360 Z"
        fill="url(#roundedCrossFar)"
      />
      {/* Warm sunlight rim line */}
      <path
        d="M0 250 C70 218, 128 196, 198 202 C252 206, 304 148, 396 144 C478 140, 526 172, 588 164 C658 156, 720 118, 816 122 C906 126, 956 154, 1022 146 C1102 136, 1172 98, 1266 108 C1344 116, 1396 144, 1440 162"
        fill="none"
        stroke="#F7C843"
        strokeOpacity="0.46"
        strokeWidth="1.4"
      />
      <CanopyTrees
        fill="#2A1A13"
        trees={[
          [118, 206, 6], [134, 200, 7], [154, 198, 6.5], [176, 200, 7], [202, 202, 6.5],
          [320, 158, 7.5], [342, 150, 8.5], [364, 146, 8], [388, 144, 8.5], [412, 145, 7.5], [434, 148, 7], [462, 156, 7], [492, 162, 6.5],
          [538, 166, 7], [568, 165, 7.5], [602, 160, 7],
          [750, 128, 7.5], [774, 124, 8.5], [798, 122, 8], [822, 123, 7.5], [848, 126, 7], [876, 132, 7], [906, 138, 6.8],
          [954, 146, 7.5], [984, 148, 7], [1016, 146, 7],
          [1190, 112, 8], [1214, 108, 9], [1238, 106, 8.5], [1262, 108, 8], [1286, 112, 7.5], [1310, 116, 7], [1338, 126, 7],
        ]}
      />
    </svg>
  );
}

/**
 * Layer 2 (Mid): Sculpted rounded rocky shoulders with deep hatched shadows & thick forest line.
 */
export function MidTirumalaHillsSvg() {
  return (
    <svg viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" className="w-full h-full block" aria-hidden="true">
      <defs>
        <pattern id="roundedHatchMid" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#0C0907" strokeOpacity="0.48" strokeWidth="1.05" />
        </pattern>
      </defs>

      <path
        d="M0 168 C88 128, 168 118, 256 142 C332 162, 398 112, 488 114 C568 116, 628 148, 708 144 C786 140, 846 100, 938 106 C1026 112, 1094 148, 1184 134 C1268 122, 1348 102, 1440 124 L1440 300 L0 300 Z"
        fill="#271A15"
      />
      <path
        d="M0 168 C88 128, 168 118, 256 142 C332 162, 398 112, 488 114 C568 116, 628 148, 708 144 C786 140, 846 100, 938 106 C1026 112, 1094 148, 1184 134 C1268 122, 1348 102, 1440 124 L1440 300 L0 300 Z"
        fill="url(#roundedHatchMid)"
      />
      <path
        d="M0 168 C88 128, 168 118, 256 142 C332 162, 398 112, 488 114 C568 116, 628 148, 708 144 C786 140, 846 100, 938 106 C1026 112, 1094 148, 1184 134 C1268 122, 1348 102, 1440 124"
        fill="none"
        stroke="#E8862E"
        strokeOpacity="0.5"
        strokeWidth="1.3"
      />
      {/* Dense rounded hillside woods */}
      <CanopyTrees
        fill="#1C120E"
        trees={[
          [42, 152, 8], [66, 142, 9], [92, 134, 8.5], [120, 128, 9], [148, 124, 8.5], [176, 124, 9], [204, 128, 8],
          [388, 130, 8], [414, 122, 9], [442, 116, 9.5], [472, 114, 9], [500, 114, 8.5], [528, 118, 8], [556, 126, 7.5],
          [852, 118, 8.5], [880, 110, 9.5], [908, 106, 9.5], [936, 106, 9], [964, 108, 8.5], [992, 114, 8],
          [1250, 124, 8.5], [1280, 118, 9.5], [1310, 114, 9], [1340, 110, 9.5], [1370, 112, 9], [1400, 116, 8.5],
        ]}
      />
    </svg>
  );
}

/**
 * Layer 3 (Front ridge): Broad solid rounded plateau where the full temple gopuram stands.
 */
export function NearTirumalaHillsSvg() {
  return (
    <svg viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice" className="w-full h-full block" aria-hidden="true">
      <defs>
        <pattern id="roundedHatchNear" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#0C0907" strokeOpacity="0.58" strokeWidth="1" />
        </pattern>
      </defs>

      {/* Rounded granite ridge with a steady central plateau carrying the gopuram */}
      <path
        d="M0 104 C98 72, 206 72, 314 96 C418 118, 520 82, 622 76 C700 72, 796 72, 874 78 C988 86, 1088 112, 1196 86 C1288 64, 1368 68, 1440 90 L1440 240 L0 240 Z"
        fill="#1D1310"
      />
      <path
        d="M0 104 C98 72, 206 72, 314 96 C418 118, 520 82, 622 76 C700 72, 796 72, 874 78 C988 86, 1088 112, 1196 86 C1288 64, 1368 68, 1440 90 L1440 240 L0 240 Z"
        fill="url(#roundedHatchNear)"
      />
      <path
        d="M0 104 C98 72, 206 72, 314 96 C418 118, 520 82, 622 76 C700 72, 796 72, 874 78 C988 86, 1088 112, 1196 86 C1288 64, 1368 68, 1440 90"
        fill="none"
        stroke="#3E8C84"
        strokeOpacity="0.48"
        strokeWidth="1.25"
      />
      {/* Dense trees flanking both sides of the temple ridge */}
      <CanopyTrees
        fill="#140D0B"
        trees={[
          [28, 96, 10], [58, 86, 11], [90, 78, 11], [122, 74, 10.5], [154, 72, 11], [186, 74, 10], [218, 78, 9.5], [250, 84, 9],
          [490, 92, 9.5], [520, 84, 10.5], [552, 80, 10], [582, 78, 9],
          [904, 80, 9.5], [936, 84, 10.5], [968, 90, 10], [1002, 94, 9],
          [1160, 90, 9.5], [1192, 84, 10.5], [1224, 78, 11], [1258, 72, 11.5], [1292, 68, 11], [1326, 68, 11.5], [1360, 70, 10.5], [1392, 76, 10],
        ]}
      />
    </svg>
  );
}

/**
 * Full Dravidian 7-tier temple gopuram seated cleanly down to its prakaram wall base.
 */
export function TempleGopuramSvg({ className = 'w-60 h-60' }: { className?: string }) {
  const tiers = [
    { y: 118, w: 108, h: 13, count: 7 },
    { y: 104, w: 96, h: 12, count: 7 },
    { y: 91, w: 84, h: 11, count: 7 },
    { y: 79, w: 72, h: 10.5, count: 5 },
    { y: 67, w: 60, h: 10, count: 5 },
    { y: 56, w: 48, h: 9.5, count: 5 },
    { y: 46, w: 38, h: 8.5, count: 3 },
  ];

  return (
    <svg viewBox="0 0 200 186" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="gopuramGrandGlow" cx="50%" cy="76%" r="58%">
          <stop offset="0%" stopColor="#F7C843" stopOpacity="0.65" />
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

      <circle cx="100" cy="124" r="96" fill="url(#gopuramGrandGlow)" className="poster-lamp" />

      {/* Full compound prakaram wall & courtyard lamps */}
      <rect x="8" y="158" width="184" height="24" fill="#120D0B" stroke="#E8862E" strokeOpacity="0.52" strokeWidth="1.1" />
      <line x1="8" y1="182" x2="192" y2="182" stroke="#F7C843" strokeOpacity="0.5" strokeWidth="1.4" />
      {[24, 42, 158, 176].map((lx, i) => (
        <circle key={i} cx={lx} cy="156" r="2.4" fill="#F7C843" className="poster-lamp" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}

      {/* Carved granite base */}
      <rect x="38" y="133" width="124" height="49" fill="#140E0C" />
      <line x1="36" y1="133" x2="164" y2="133" stroke="#F7C843" strokeOpacity="0.65" strokeWidth="1.2" />
      <line x1="36" y1="140" x2="164" y2="140" stroke="#E8862E" strokeOpacity="0.38" strokeWidth="0.9" />
      {[48, 60, 72, 128, 140, 152].map((px) => (
        <line key={px} x1={px} y1="140" x2={px} y2="180" stroke="#E8862E" strokeOpacity="0.34" strokeWidth="1.1" />
      ))}

      {/* Warm sanctum gateway */}
      <rect x="84" y="141" width="32" height="41" fill="url(#dwaraWarm)" />
      <rect x="89" y="146" width="22" height="36" fill="#EFE6D2" fillOpacity="0.68" />
      <rect x="80" y="137" width="40" height="4.5" fill="#120D0B" stroke="#F7C843" strokeOpacity="0.82" strokeWidth="0.9" />

      {/* 7 sculpted Dravidian tiers */}
      {tiers.map((t, idx) => {
        const x = 100 - t.w / 2;
        const step = t.w / (t.count + 1);
        return (
          <g key={idx}>
            <rect x={x} y={t.y} width={t.w} height={t.h} fill="#140E0C" />
            <line x1={x - 2} y1={t.y + t.h} x2={x + t.w + 2} y2={t.y + t.h} stroke="#E8862E" strokeOpacity={0.38 + (tiers.length - idx) * 0.04} strokeWidth="1.1" />
            <line x1={x - 1.5} y1={t.y} x2={x + t.w + 1.5} y2={t.y} stroke="#EFE6D2" strokeOpacity="0.4" strokeWidth="0.85" />
            {Array.from({ length: t.count }, (_, sIdx) => {
              const sx = x + step * (sIdx + 1);
              const isCenter = sIdx === Math.floor(t.count / 2);
              return (
                <g key={sIdx}>
                  <rect x={sx - (isCenter ? 4.5 : 2.8)} y={t.y + 1.5} width={isCenter ? 9 : 5.6} height={t.h - 3} fill="#261813" />
                  {isCenter && (
                    <rect x={sx - 1.6} y={t.y + 3} width="3.2" height="4.5" fill="#F7C843" fillOpacity="0.95" />
                  )}
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Barrel-vaulted shala roof & 5 kalashas */}
      <path d="M80 46 Q80 26 100 26 Q120 26 120 46 Z" fill="#140E0C" stroke="#F7C843" strokeOpacity="0.62" strokeWidth="1.1" />
      <path d="M93 46 Q100 30 107 46" stroke="#E0452F" strokeOpacity="0.88" strokeWidth="1.2" fill="none" />
      {[86, 93, 100, 107, 114].map((kx, i) => (
        <g key={kx}>
          <line x1={kx} y1={i === 2 ? 17 : 21} x2={kx} y2={i === 2 ? 26 : 29} stroke="#F7C843" strokeWidth="1.5" />
          <circle cx={kx} cy={i === 2 ? 16 : 20} r={i === 2 ? 2.4 : 1.7} fill="#F7C843" />
        </g>
      ))}
    </svg>
  );
}

export function MistBandSvg({ opacity = 0.14, gradId = 'mistGrad' }: { opacity?: number; gradId?: string }) {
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

/** Tiny coconut palm tucked between Tirupati houses */
function TownPalm({ x, h, bend = 8 }: { x: number; h: number; bend?: number }) {
  const topX = x + bend;
  const topY = 140 - h;
  return (
    <g>
      <path d={`M${x} 140 Q${x + bend * 0.35} ${140 - h * 0.55} ${topX} ${topY}`} stroke="#0C0807" strokeWidth="4.2" fill="none" strokeLinecap="round" />
      <g stroke="#0C0807" strokeWidth="2.8" fill="none" strokeLinecap="round">
        <path d={`M${topX} ${topY} Q${topX - 18} ${topY - 8} ${topX - 28} ${topY + 4}`} />
        <path d={`M${topX} ${topY} Q${topX - 14} ${topY + 2} ${topX - 24} ${topY + 18}`} />
        <path d={`M${topX} ${topY} Q${topX + 16} ${topY - 10} ${topX + 28} ${topY + 2}`} />
        <path d={`M${topX} ${topY} Q${topX + 18} ${topY + 2} ${topX + 24} ${topY + 16}`} />
        <path d={`M${topX} ${topY} Q${topX - 2} ${topY - 16} ${topX + 10} ${topY - 18}`} />
      </g>
    </g>
  );
}

/**
 * Varied South Indian town skyline: stepped terraces, sloped Mangalore tile roofs,
 * elevated water tanks, courtyard arches, antennas, and coconut palms between houses.
 */
export function TownRooftopsSvg() {
  return (
    <svg viewBox="0 0 1440 144" preserveAspectRatio="xMidYMax slice" className="w-full h-full block" aria-hidden="true">
      {/* Ground strip */}
      <rect x="0" y="132" width="1440" height="14" fill="#0E0B0A" />

      {/* Palm trees rising organically between houses */}
      <TownPalm x={108} h={76} bend={-10} />
      <TownPalm x={392} h={86} bend={10} />
      <TownPalm x={662} h={70} bend={-8} />
      <TownPalm x={912} h={84} bend={9} />
      <TownPalm x={1188} h={78} bend={-11} />
      <TownPalm x={1382} h={72} bend={-7} />

      {/* House 1 — low tiled cottage */}
      <g>
        <polygon points="0,98 44,76 92,98" fill="#2A1713" stroke="#E8862E" strokeOpacity="0.6" strokeWidth="1.2" />
        <rect x="6" y="98" width="80" height="40" fill="#16100D" />
        <rect x="20" y="108" width="10" height="13" fill="#F7C843" />
        <rect x="52" y="108" width="10" height="13" fill="#E8862E" />
      </g>

      {/* House 2 — two-story stepped terrace + water tank on stilts */}
      <g>
        <rect x="128" y="64" width="64" height="74" fill="#140F0D" />
        <rect x="136" y="48" width="38" height="16" fill="#1B1410" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1" />
        <line x1="178" y1="64" x2="178" y2="54" stroke="#EFE6D2" strokeOpacity="0.55" strokeWidth="1" />
        <line x1="186" y1="64" x2="186" y2="54" stroke="#EFE6D2" strokeOpacity="0.55" strokeWidth="1" />
        <rect x="175" y="44" width="14" height="10" fill="#251A16" stroke="#3E8C84" strokeWidth="1" />
        <line x1="128" y1="64" x2="192" y2="64" stroke="#EFE6D2" strokeOpacity="0.5" strokeWidth="1.2" />
        <rect x="142" y="76" width="8" height="11" fill="#F7C843" />
        <rect x="164" y="76" width="8" height="11" fill="#E0452F" />
        <rect x="142" y="102" width="10" height="14" fill="#E8862E" />
      </g>

      {/* House 3 — wide flat veranda home */}
      <g>
        <rect x="198" y="88" width="96" height="50" fill="#18120E" />
        <rect x="198" y="82" width="96" height="6" fill="#261A15" stroke="#EFE6D2" strokeOpacity="0.4" strokeWidth="0.9" />
        <rect x="216" y="102" width="12" height="12" fill="#F7C843" />
        <rect x="244" y="102" width="12" height="12" fill="#E8862E" />
        <rect x="272" y="104" width="9" height="16" fill="#E0452F" />
      </g>

      {/* House 4 — tall corner flat with parapet */}
      <g>
        <rect x="302" y="54" width="76" height="84" fill="#140E0C" />
        <rect x="300" y="48" width="80" height="6" fill="#251814" stroke="#E8862E" strokeOpacity="0.5" strokeWidth="1" />
        <rect x="316" y="66" width="9" height="12" fill="#E8862E" />
        <rect x="342" y="66" width="9" height="12" fill="#F7C843" />
        <rect x="316" y="92" width="9" height="12" fill="#F7C843" />
        <rect x="352" y="92" width="10" height="14" fill="#E0452F" />
      </g>

      {/* House 5 — pitched red-tile eaves */}
      <g>
        <polygon points="410,94 456,68 504,94" fill="#2B1612" stroke="#E0452F" strokeOpacity="0.65" strokeWidth="1.2" />
        <rect x="416" y="94" width="82" height="44" fill="#17110E" />
        <rect x="432" y="106" width="11" height="13" fill="#F7C843" />
        <rect x="464" y="106" width="11" height="13" fill="#E8862E" />
      </g>

      {/* House 6 — stepped terrace with rooftop tank & antenna */}
      <g>
        <rect x="514" y="68" width="88" height="70" fill="#140F0D" />
        <rect x="546" y="48" width="44" height="20" fill="#1C1410" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1" />
        <rect x="518" y="54" width="16" height="12" fill="#221916" stroke="#3E8C84" strokeWidth="1" />
        <line x1="582" y1="48" x2="582" y2="30" stroke="#EFE6D2" strokeOpacity="0.55" strokeWidth="1" />
        <line x1="576" y1="34" x2="588" y2="34" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="0.9" />
        <rect x="528" y="84" width="9" height="12" fill="#F7C843" />
        <rect x="556" y="84" width="9" height="12" fill="#E0452F" />
        <rect x="580" y="84" width="9" height="12" fill="#E8862E" />
        <rect x="542" y="108" width="12" height="14" fill="#E8862E" />
      </g>

      {/* Small courtyard shop awning */}
      <g>
        <rect x="610" y="96" width="44" height="42" fill="#19120E" />
        <line x1="606" y1="96" x2="658" y2="96" stroke="#F7C843" strokeOpacity="0.55" strokeWidth="2" />
        <rect x="622" y="106" width="18" height="16" fill="#E8862E" fillOpacity="0.82" />
      </g>

      {/* House 7 — dual-level flat building */}
      <g>
        <rect x="688" y="72" width="94" height="66" fill="#150F0D" />
        <rect x="698" y="58" width="52" height="14" fill="#1D1511" stroke="#EFE6D2" strokeOpacity="0.4" strokeWidth="1" />
        <rect x="706" y="86" width="10" height="12" fill="#F7C843" />
        <rect x="734" y="86" width="10" height="12" fill="#E8862E" />
        <rect x="760" y="86" width="10" height="12" fill="#E0452F" />
        <rect x="720" y="110" width="12" height="14" fill="#F7C843" />
      </g>

      {/* House 8 — gabled cottage */}
      <g>
        <polygon points="790,94 838,68 886,94" fill="#2A1713" stroke="#E8862E" strokeOpacity="0.55" strokeWidth="1.2" />
        <rect x="796" y="94" width="84" height="44" fill="#16100D" />
        <rect x="814" y="108" width="10" height="12" fill="#E8862E" />
        <rect x="848" y="108" width="10" height="12" fill="#F7C843" />
      </g>

      {/* House 9 — tall town apartment with terrace rail & water tank */}
      <g>
        <rect x="938" y="52" width="84" height="86" fill="#140E0C" />
        <rect x="936" y="45" width="88" height="7" fill="#241813" stroke="#EFE6D2" strokeOpacity="0.48" strokeWidth="1" />
        <rect x="996" y="33" width="15" height="12" fill="#221916" stroke="#3E8C84" strokeWidth="1" />
        <rect x="954" y="64" width="9" height="12" fill="#F7C843" />
        <rect x="980" y="64" width="9" height="12" fill="#E0452F" />
        <rect x="954" y="90" width="9" height="12" fill="#E8862E" />
        <rect x="994" y="90" width="9" height="12" fill="#F7C843" />
      </g>

      {/* House 10 — low terraced cluster */}
      <g>
        <rect x="1032" y="88" width="92" height="50" fill="#18120E" />
        <line x1="1032" y1="88" x2="1124" y2="88" stroke="#EFE6D2" strokeOpacity="0.48" strokeWidth="1.2" />
        <rect x="1048" y="102" width="10" height="12" fill="#F7C843" />
        <rect x="1078" y="102" width="10" height="12" fill="#E8862E" />
        <rect x="1102" y="102" width="10" height="12" fill="#E0452F" />
      </g>

      {/* House 11 — sloping tiled roof */}
      <g>
        <polygon points="1132,96 1168,72 1206,96" fill="#2C1712" stroke="#E0452F" strokeOpacity="0.6" strokeWidth="1.2" />
        <rect x="1138" y="96" width="62" height="42" fill="#150F0D" />
        <rect x="1156" y="108" width="10" height="12" fill="#F7C843" />
      </g>

      {/* House 12 — stepped corner terrace with water tank */}
      <g>
        <rect x="1220" y="66" width="92" height="72" fill="#140F0D" />
        <rect x="1232" y="50" width="46" height="16" fill="#1C1410" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1" />
        <rect x="1290" y="52" width="14" height="12" fill="#221916" stroke="#3E8C84" strokeWidth="1" />
        <rect x="1238" y="82" width="10" height="12" fill="#E8862E" />
        <rect x="1268" y="82" width="10" height="12" fill="#F7C843" />
        <rect x="1292" y="104" width="9" height="12" fill="#E0452F" />
      </g>

      {/* House 13 — far right roof */}
      <g>
        <rect x="1320" y="86" width="56" height="52" fill="#17110E" />
        <line x1="1320" y1="86" x2="1376" y2="86" stroke="#EFE6D2" strokeOpacity="0.42" strokeWidth="1.2" />
        <rect x="1338" y="100" width="10" height="12" fill="#F7C843" />
      </g>

      {/* House 14 — far right cottage */}
      <g>
        <polygon points="1392,98 1418,80 1444,98" fill="#2A1713" stroke="#E8862E" strokeOpacity="0.55" strokeWidth="1.1" />
        <rect x="1394" y="98" width="46" height="40" fill="#16100D" />
        <rect x="1410" y="108" width="10" height="12" fill="#E8862E" />
      </g>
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
