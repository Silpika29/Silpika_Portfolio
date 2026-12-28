/**
 * Original warm hand-printed poster SVG backdrops for the Internships section.
 * NO company logos, NO emoji, NO copied art.
 * Palette: #15110F, #EFE6D2, #E8862E, #F7C843, #E0452F, #3E8C84.
 */

export function NarlBackdropSvg({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 660 340" preserveAspectRatio="xMidYMax slice" fill="none" className={className} aria-hidden="true">
      <defs>
        <pattern id="narlHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-34)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#EFE6D2" strokeOpacity="0.06" strokeWidth="0.9" />
        </pattern>
        <radialGradient id="narlGlow" cx="76%" cy="28%" r="48%">
          <stop offset="0%" stopColor="#F7C843" stopOpacity="0.16" />
          <stop offset="55%" stopColor="#E8862E" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#15110F" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="660" height="340" fill="#18120F" />
      <rect width="660" height="340" fill="url(#narlGlow)" />

      {/* Fine grid lines evoking scientific plot paper */}
      {[70, 120, 170, 220].map((y) => (
        <line key={y} x1="0" y1={y} x2="660" y2={y} stroke="#EFE6D2" strokeOpacity="0.06" strokeWidth="0.8" />
      ))}

      {/* Faint sky stars */}
      <circle cx="84" cy="36" r="1.2" fill="#EFE6D2" fillOpacity="0.45" />
      <circle cx="192" cy="54" r="1.0" fill="#F7C843" fillOpacity="0.5" />
      <circle cx="430" cy="40" r="1.2" fill="#EFE6D2" fillOpacity="0.4" />
      <circle cx="590" cy="64" r="1.4" fill="#E8862E" fillOpacity="0.5" />

      {/* Distant rounded hills */}
      <path d="M0 248 C96 206, 178 202, 268 228 C348 250, 428 192, 536 204 C600 212, 636 226, 660 236 L660 340 L0 340 Z" fill="#221814" />
      <path d="M0 248 C96 206, 178 202, 268 228 C348 250, 428 192, 536 204 C600 212, 636 226, 660 236 L660 340 L0 340 Z" fill="url(#narlHatch)" />
      <path d="M0 248 C96 206, 178 202, 268 228 C348 250, 428 192, 536 204 C600 212, 636 226, 660 236" stroke="#E8862E" strokeOpacity="0.28" strokeWidth="1.2" fill="none" />

      {/* Antenna field masts on the left ridge */}
      {[56, 92, 128, 164, 200].map((x, idx) => (
        <g key={x} stroke="#EFE6D2" strokeOpacity="0.22" strokeWidth="1.1">
          <line x1={x} y1={288} x2={x} y2={242 - (idx % 2) * 14} />
          <line x1={x - 10} y1={250 - (idx % 2) * 14} x2={x + 10} y2={250 - (idx % 2) * 14} />
          <line x1={x - 6} y1={258 - (idx % 2) * 14} x2={x + 6} y2={258 - (idx % 2) * 14} />
        </g>
      ))}

      {/* Large atmospheric radar dish on the right ridge */}
      <g transform="translate(546, 212)" stroke="#EFE6D2" strokeOpacity="0.34" strokeWidth="1.4" fill="none">
        {/* Pedestal tower */}
        <path d="M-22 92 L-10 38 H10 L22 92" fill="#18120F" />
        <line x1="-16" y1="68" x2="16" y2="68" strokeOpacity="0.22" />
        <line x1="-12" y1="50" x2="12" y2="50" strokeOpacity="0.22" />
        {/* Tilted parabolic dish */}
        <g transform="rotate(-28)">
          <path d="M-44 0 Q0 34 44 0" fill="#231914" stroke="#F7C843" strokeOpacity="0.45" strokeWidth="1.8" />
          <path d="M-44 0 Q0 -8 44 0" stroke="#EFE6D2" strokeOpacity="0.35" strokeWidth="1.1" />
          <line x1="0" y1="16" x2="0" y2="-32" stroke="#EFE6D2" strokeOpacity="0.4" />
          <line x1="-28" y1="6" x2="0" y2="-32" strokeOpacity="0.22" />
          <line x1="28" y1="6" x2="0" y2="-32" strokeOpacity="0.22" />
          <circle cx="0" cy="-32" r="3" fill="#F7C843" fillOpacity="0.7" />
        </g>
        {/* Subtle concentric radar sweep arcs */}
        <path d="M22 -56 A52 52 0 0 1 56 -22" stroke="#3E8C84" strokeOpacity="0.35" strokeWidth="1.1" strokeDasharray="3 5" />
        <path d="M32 -76 A74 74 0 0 1 78 -30" stroke="#F7C843" strokeOpacity="0.26" strokeWidth="1" strokeDasharray="3 6" />
      </g>

      {/* Foreground dark earth strip */}
      <path d="M0 296 C180 282, 380 302, 660 284 L660 340 L0 340 Z" fill="#130E0C" />
    </svg>
  );
}

export function BaBackdropSvg({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 500 340" preserveAspectRatio="xMidYMax slice" fill="none" className={className} aria-hidden="true">
      <defs>
        <pattern id="baHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#EFE6D2" strokeOpacity="0.055" strokeWidth="0.9" />
        </pattern>
        <linearGradient id="baSky" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#16110E" />
          <stop offset="68%" stopColor="#241914" />
          <stop offset="100%" stopColor="#191310" />
        </linearGradient>
      </defs>

      <rect width="500" height="340" fill="url(#baSky)" />
      <rect width="500" height="340" fill="url(#baHatch)" />

      {/* Warm horizon band */}
      <rect x="0" y="218" width="500" height="38" fill="#E8862E" fillOpacity="0.08" />

      {/* Stylized original poster clouds (layered arcs) */}
      <g fill="#2B1F1A" stroke="#EFE6D2" strokeOpacity="0.16" strokeWidth="1">
        <path d="M24 88 H128 Q128 68 106 68 Q98 52 76 56 Q56 54 48 70 Q28 70 24 88 Z" />
        <path d="M332 108 H468 Q468 88 444 88 Q434 68 410 72 Q390 66 376 86 Q344 84 332 108 Z" />
      </g>

      {/* Original minimalist paper/poster airplane silhouette climbing right (no brand logo!) */}
      <g transform="translate(362, 56) rotate(-14)" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1.2" fill="#231915">
        <path d="M-44 4 L34 -2 Q48 -2 54 4 Q46 9 30 10 L-42 12 L-50 18 L-58 18 L-50 6 L-56 -8 L-48 -8 Z" />
        {/* Main swept wing */}
        <path d="M-6 6 L-28 -24 L-12 -24 L18 5 Z" fill="#E8862E" fillOpacity="0.32" />
        <path d="M-2 9 L-18 28 L-6 28 L12 9 Z" fill="#1F1612" />
        {/* Contrail dashed line */}
        <line x1="-60" y1="6" x2="-155" y2="10" stroke="#F7C843" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="4 6" />
      </g>

      {/* Perspective runway leading into warm horizon */}
      <g>
        <polygon points="0,256 500,256 500,340 0,340" fill="#140F0D" />
        <polygon points="210,256 290,256 440,340 60,340" fill="#1C1512" stroke="#EFE6D2" strokeOpacity="0.22" strokeWidth="1" />
        {/* Runway center dashes */}
        <line x1="250" y1="262" x2="250" y2="274" stroke="#F7C843" strokeOpacity="0.55" strokeWidth="2" />
        <line x1="250" y1="286" x2="250" y2="302" stroke="#F7C843" strokeOpacity="0.55" strokeWidth="2.6" />
        <line x1="250" y1="316" x2="250" y2="338" stroke="#F7C843" strokeOpacity="0.55" strokeWidth="3.2" />
        {/* Warm runway edge lights */}
        {[
          [194, 266], [160, 286], [116, 314],
          [306, 266], [340, 286], [384, 314],
        ].map(([lx, ly], i) => (
          <circle key={i} cx={lx} cy={ly} r={2.2 + (i % 3) * 0.6} fill="#F7C843" fillOpacity="0.6" />
        ))}
      </g>
    </svg>
  );
}
