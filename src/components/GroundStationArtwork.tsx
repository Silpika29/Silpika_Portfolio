/**
 * Engraved linework SVGs for "Ground station": radio dish, confirmation satellite,
 * and the most detailed illustration on the site — Earth & peninsular India seen from orbit.
 * Strictly flat spot inks: #0E0F1A, #EFE6D2, #E8862E, #3E8C84.
 */

export function GroundDishSvg({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M40 12 c6 1 10 5 11 11" stroke="#E8862E" strokeWidth="1.2" strokeLinecap="round" className="poster-lamp" />
      <path d="M42 6 c9 1.2 14 7 15 15" stroke="#3E8C84" strokeWidth="1" strokeLinecap="round" className="poster-lamp" style={{ animationDelay: '0.6s' }} />
      <path d="M18 54 L30 34 L42 54 H18 Z" stroke="#EFE6D2" strokeOpacity="0.8" strokeWidth="1.2" />
      <line x1="12" y1="54" x2="48" y2="54" stroke="#EFE6D2" strokeOpacity="0.5" strokeWidth="1" />
      <path d="M14 24 c5 14 18 19 30 11 L28 17 c-5-1-10 1-14 7 Z" fill="#172B30" stroke="#EFE6D2" strokeWidth="1.2" />
      <line x1="33" y1="27" x2="42" y2="18" stroke="#EFE6D2" strokeWidth="1.1" />
      <circle cx="43" cy="17" r="2.5" fill="#E8862E" />
    </svg>
  );
}

export function SentSatelliteSvg({ className = 'w-20 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 92 52" fill="none" className={className} aria-hidden="true">
      <line x1="4" y1="26" x2="22" y2="26" stroke="#E8862E" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="3 4" />
      <rect x="22" y="18" width="16" height="16" fill="#163538" stroke="#3E8C84" strokeWidth="1.2" />
      <rect x="54" y="18" width="16" height="16" fill="#163538" stroke="#3E8C84" strokeWidth="1.2" />
      <rect x="38" y="16" width="16" height="20" fill="#E8862E" stroke="#EFE6D2" strokeWidth="1.1" />
      <circle cx="76" cy="26" r="2" fill="#EFE6D2" />
    </svg>
  );
}

/**
 * Most detailed illustration on the site: panoramic view from orbit looking down at
 * Earth's curved horizon & peninsular India lit at night, with telemetry link to Tirupati.
 */
export function EarthFromOrbitSvg({ className = 'w-full h-auto block' }: { className?: string }) {
  const stars = [
    [68, 42, 1.3], [142, 92, 0.9], [204, 34, 1.1], [278, 76, 1.4], [352, 28, 0.85],
    [438, 66, 1.2], [512, 32, 0.9], [596, 86, 1.1], [674, 48, 1.5], [758, 22, 1.0],
    [836, 74, 1.2], [924, 36, 1.4], [1008, 82, 0.9], [1096, 28, 1.2], [1182, 68, 1.3],
    [1264, 38, 1.0], [1346, 86, 1.4], [1398, 44, 0.9], [112, 146, 0.8], [326, 132, 1.1],
    [1128, 128, 1.0], [1292, 152, 0.85],
  ];

  // Stylized warm city lights across southern India & coastline (illustrative glow)
  const lights = [
    [640, 266, 1.6], [656, 256, 1.4], [678, 246, 1.8], [694, 232, 1.5], [712, 224, 1.7],
    [734, 232, 1.5], [752, 242, 1.9], [774, 234, 1.6], [798, 224, 1.4], [824, 238, 1.7],
    [716, 276, 1.8], [732, 264, 1.5], [748, 284, 1.6], [704, 292, 1.4], [686, 280, 1.3],
    [662, 272, 1.5], [630, 290, 1.2], [768, 268, 1.7], [786, 258, 1.4], [812, 264, 1.3],
    [608, 254, 1.1], [848, 250, 1.2], [582, 272, 1.1], [872, 274, 1.1], [728, 304, 1.5],
  ];

  return (
    <svg
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="earthOrbitHatch"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(26)"
        >
          <line x1="0" y1="0" x2="0" y2="8" stroke="#0E0F1A" strokeOpacity="0.34" strokeWidth="0.9" />
        </pattern>
        <pattern
          id="earthCoastHatch"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-34)"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#E8862E" strokeOpacity="0.14" strokeWidth="0.8" />
        </pattern>
        <radialGradient id="earthAtmoRim" cx="50%" cy="100%" r="76%">
          <stop offset="62%" stopColor="#3E8C84" stopOpacity="0.42" />
          <stop offset="76%" stopColor="#EFE6D2" stopOpacity="0.18" />
          <stop offset="88%" stopColor="#E8862E" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#0E0F1A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tirupatiBeacon" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E8862E" stopOpacity="0.72" />
          <stop offset="50%" stopColor="#E8862E" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#E8862E" stopOpacity="0" />
        </radialGradient>
        <clipPath id="globeClip">
          <ellipse cx="720" cy="835" rx="960" ry="640" />
        </clipPath>
      </defs>

      {/* Deep starfield with delicate cross sparkles */}
      {stars.map(([cx, cy, r], i) => (
        <g key={i} className={i % 4 === 0 ? 'poster-star' : undefined} style={i % 4 === 0 ? { animationDelay: `${(i % 5) * 0.6}s` } : undefined}>
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill={i % 5 === 0 ? '#E8862E' : i % 3 === 0 ? '#3E8C84' : '#EFE6D2'}
            fillOpacity="0.85"
          />
          {i % 6 === 0 && (
            <g stroke="#EFE6D2" strokeOpacity="0.55" strokeWidth="0.65">
              <line x1={cx - 5} y1={cy} x2={cx + 5} y2={cy} />
              <line x1={cx} y1={cy - 5} x2={cx} y2={cy + 5} />
            </g>
          )}
        </g>
      ))}

      {/* Subtle sweeping orbital ellipse & satellite */}
      <path
        d="M 80 184 Q 720 18 1360 176"
        fill="none"
        stroke="#EFE6D2"
        strokeOpacity="0.2"
        strokeWidth="1"
        strokeDasharray="4 9"
      />

      {/* Luminous teal/parchment atmospheric halo */}
      <ellipse cx="720" cy="835" rx="1030" ry="685" fill="url(#earthAtmoRim)" />

      {/* Main Earth globe clipped internals */}
      <g clipPath="url(#globeClip)">
        {/* Ocean fill */}
        <ellipse cx="720" cy="835" rx="960" ry="640" fill="#10252A" />
        <ellipse cx="720" cy="835" rx="960" ry="640" fill="url(#earthOrbitHatch)" />

        {/* Subtle latitude / longitude globe graticule arcs */}
        <g stroke="#3E8C84" strokeOpacity="0.2" strokeWidth="0.8" fill="none">
          <ellipse cx="720" cy="835" rx="960" ry="590" />
          <ellipse cx="720" cy="835" rx="960" ry="525" />
          <path d="M480 200 Q540 360 440 480" />
          <path d="M720 195 V480" />
          <path d="M960 200 Q900 360 1000 480" />
        </g>

        {/* Hand-engraved stylized silhouette of peninsular India & neighbors */}
        <path
          d="M 556 226 C 608 214, 678 210, 742 212 C 804 214, 858 228, 902 246 C 858 262, 818 278, 792 310 C 768 338, 752 368, 728 386 C 708 368, 690 336, 668 308 C 642 276, 598 250, 556 226 Z"
          fill="#1B2A2B"
          stroke="#EFE6D2"
          strokeOpacity="0.48"
          strokeWidth="1.2"
        />
        <path
          d="M 556 226 C 608 214, 678 210, 742 212 C 804 214, 858 228, 902 246 C 858 262, 818 278, 792 310 C 768 338, 752 368, 728 386 C 708 368, 690 336, 668 308 C 642 276, 598 250, 556 226 Z"
          fill="url(#earthCoastHatch)"
        />
        {/* Delicate flanking coastline echoes */}
        <path
          d="M 300 264 Q 380 246 462 274 Q 498 288 532 280"
          fill="none"
          stroke="#3E8C84"
          strokeOpacity="0.38"
          strokeWidth="1"
        />
        <path
          d="M 940 264 Q 1030 244 1138 278"
          fill="none"
          stroke="#3E8C84"
          strokeOpacity="0.38"
          strokeWidth="1"
        />

        {/* Silky orbital cloud ribbons */}
        <path d="M 390 250 Q 470 232 560 252" stroke="#EFE6D2" strokeOpacity="0.18" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path d="M 830 242 Q 920 226 1018 254" stroke="#EFE6D2" strokeOpacity="0.16" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M 604 316 Q 680 302 746 324" stroke="#EFE6D2" strokeOpacity="0.12" strokeWidth="5" strokeLinecap="round" fill="none" />

        {/* City lights glowing along southern India */}
        {lights.map(([cx, cy, r], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r * 2.6} fill="#E8862E" fillOpacity="0.16" />
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill={i % 3 === 0 ? '#EFE6D2' : '#E8862E'}
              fillOpacity={i % 2 === 0 ? 0.92 : 0.7}
              className={i % 4 === 0 ? 'poster-lamp' : undefined}
              style={i % 4 === 0 ? { animationDelay: `${(i % 5) * 0.4}s` } : undefined}
            />
          </g>
        ))}

        {/* Highlighted Tirupati beacon ring */}
        <circle cx="742" cy="272" r="24" fill="url(#tirupatiBeacon)" className="poster-lamp" />
        <circle cx="742" cy="272" r="6" stroke="#EFE6D2" strokeOpacity="0.7" strokeWidth="0.9" fill="none" />
        <circle cx="742" cy="272" r="2.2" fill="#EFE6D2" />
      </g>

      {/* Crisp bright horizon rim */}
      <ellipse cx="720" cy="835" rx="960" ry="640" fill="none" stroke="#EFE6D2" strokeOpacity="0.62" strokeWidth="1.4" />

      {/* Dashed telemetry beam from orbital satellite down to Tirupati */}
      <line x1="890" y1="104" x2="742" y2="272" stroke="#E8862E" strokeOpacity="0.58" strokeWidth="1" strokeDasharray="3 5" />

      {/* Orbital satellite silhouette */}
      <g transform="translate(894 100) rotate(-18)">
        <rect x="-32" y="-7" width="18" height="14" fill="#163538" stroke="#3E8C84" strokeWidth="1.2" />
        <rect x="14" y="-7" width="18" height="14" fill="#163538" stroke="#3E8C84" strokeWidth="1.2" />
        <line x1="-26" y1="-7" x2="-26" y2="7" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="-20" y1="-7" x2="-20" y2="7" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="20" y1="-7" x2="20" y2="7" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="26" y1="-7" x2="26" y2="7" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.7" />
        <line x1="-14" y1="0" x2="-9" y2="0" stroke="#EFE6D2" strokeWidth="1" />
        <line x1="9" y1="0" x2="14" y2="0" stroke="#EFE6D2" strokeWidth="1" />
        <rect x="-9" y="-9" width="18" height="18" fill="#E8862E" stroke="#EFE6D2" strokeWidth="1.1" />
        <circle cx="0" cy="-14" r="1.8" fill="#EFE6D2" />
        <line x1="0" y1="-12.2" x2="0" y2="-9" stroke="#EFE6D2" strokeWidth="0.8" />
      </g>

      {/* Quiet engraved label beside Tirupati beacon */}
      <text x="772" y="276" fill="#EFE6D2" fillOpacity="0.85" fontSize="16" fontFamily="Caveat, cursive">
        tirupati
      </text>
      <text x="938" y="92" fill="#E8862E" fillOpacity="0.8" fontSize="13" fontFamily="Karla, sans-serif" letterSpacing="3">
        400 KM
      </text>
    </svg>
  );
}
