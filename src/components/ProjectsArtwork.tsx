/**
 * Rich original engraved SVG illustrations for the Projects gallery cards & transmission towers.
 * Strictly flat spot inks: #15110F, #EFE6D2, #E8862E, #3E8C84.
 */

export function TransmissionTowerSvg({ className = 'w-14 h-44' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 180" fill="none" className={className} aria-hidden="true">
      {/* Tapered lattice tower */}
      <path d="M12 178 L28 18 H36 L52 178" stroke="#EFE6D2" strokeOpacity="0.6" strokeWidth="1.2" />
      <path d="M16 144 H48 M20 112 H44 M23 82 H41 M26 52 H38" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1" />
      <path d="M16 144 L44 112 M48 144 L20 112 M20 112 L41 82 M44 112 L23 82 M23 82 L38 52 M41 82 L26 52" stroke="#3E8C84" strokeOpacity="0.55" strokeWidth="0.9" />
      {/* Cross arm holding the hanging cable */}
      <line x1="6" y1="30" x2="58" y2="30" stroke="#EFE6D2" strokeOpacity="0.7" strokeWidth="1.2" />
      <circle cx="32" cy="12" r="2.6" fill="#E8862E" className="poster-lamp" />
      <line x1="32" y1="14.6" x2="32" y2="18" stroke="#EFE6D2" strokeWidth="1.1" />
    </svg>
  );
}

/**
 * Illustrated plate scene A: telemetry orbit & ground antenna dish (AI/ML & Space vibe).
 */
export function ProjectSceneOrbitSvg({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 190" fill="none" className={className} aria-hidden="true">
      <rect width="320" height="190" fill="#111722" />
      {/* Fine star grid */}
      {[
        [36, 30], [82, 48], [134, 24], [198, 40], [254, 26], [286, 62], [58, 86], [234, 92],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.5 : 1} fill="#EFE6D2" fillOpacity="0.7" />
      ))}
      {/* Large subtle ringed disc */}
      <circle cx="164" cy="84" r="46" fill="#1B363A" stroke="#3E8C84" strokeWidth="1" />
      <ellipse cx="164" cy="84" rx="92" ry="22" transform="rotate(-14 164 84)" stroke="#EFE6D2" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="4 6" />
      {/* Signal scan grid */}
      <g stroke="#E8862E" strokeOpacity="0.55" strokeWidth="0.9">
        <path d="M88 112 L164 84 L224 128" strokeDasharray="2 4" />
        <circle cx="164" cy="84" r="14" />
        <circle cx="164" cy="84" r="4" fill="#E8862E" />
      </g>
      {/* Distant hills */}
      <path d="M0 156 Q68 124 140 144 T270 132 T320 148 V190 H0 Z" fill="#0B1119" stroke="#EFE6D2" strokeOpacity="0.22" strokeWidth="0.9" />
      {/* Ground station parabolic dish */}
      <path d="M76 168 L88 142 L100 168 Z" fill="#15110F" stroke="#EFE6D2" strokeWidth="1.1" />
      <path d="M68 130 C76 146 92 150 106 140 L84 120 C78 118 72 122 68 130 Z" fill="#172B30" stroke="#EFE6D2" strokeWidth="1.1" />
      <line x1="88" y1="133" x2="100" y2="120" stroke="#E8862E" strokeWidth="1.1" />
      <circle cx="101" cy="119" r="2.2" fill="#E8862E" />
      {/* Small satellite overhead */}
      <g transform="translate(232 58) rotate(-18)">
        <rect x="-24" y="-5" width="14" height="10" fill="#163538" stroke="#3E8C84" strokeWidth="1" />
        <rect x="10" y="-5" width="14" height="10" fill="#163538" stroke="#3E8C84" strokeWidth="1" />
        <rect x="-6" y="-6" width="12" height="12" fill="#E8862E" stroke="#EFE6D2" strokeWidth="1" />
      </g>
      {/* Warm ground line */}
      <line x1="0" y1="168" x2="320" y2="168" stroke="#E8862E" strokeOpacity="0.4" strokeWidth="1" />
    </svg>
  );
}

/**
 * Illustrated plate scene B: neural/signal wave analyzer chart on warm printed plate.
 */
export function ProjectSceneModelSvg({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 190" fill="none" className={className} aria-hidden="true">
      <rect width="320" height="190" fill="#141821" />
      {/* Fine blueprint grid */}
      {Array.from({ length: 11 }, (_, i) => (
        <line key={`v${i}`} x1={i * 32} y1="0" x2={i * 32} y2="190" stroke="#EFE6D2" strokeOpacity="0.06" strokeWidth="0.8" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 32} x2="320" y2={i * 32} stroke="#EFE6D2" strokeOpacity="0.06" strokeWidth="0.8" />
      ))}
      {/* Hand-drawn coordinate frame */}
      <path d="M28 24 V156 H292" stroke="#EFE6D2" strokeOpacity="0.48" strokeWidth="1.1" />
      {/* Signal curves */}
      <path d="M28 128 C72 124, 96 64, 140 82 C184 100, 214 38, 286 48" stroke="#E8862E" strokeWidth="1.8" />
      <path d="M28 140 C86 112, 128 128, 174 96 C220 64, 248 92, 286 68" stroke="#3E8C84" strokeWidth="1.3" strokeDasharray="4 4" />
      {/* Sample nodes */}
      {[
        [76, 108], [140, 82], [206, 62], [268, 49],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="7" fill="#15110F" stroke="#EFE6D2" strokeWidth="1" />
          <circle cx={x} cy={y} r="2.6" fill={i % 2 === 0 ? '#E8862E' : '#3E8C84'} />
        </g>
      ))}
      {/* Small node graph inset */}
      <g transform="translate(212 108)" stroke="#EFE6D2" strokeOpacity="0.55" strokeWidth="0.9">
        <line x1="0" y1="8" x2="28" y2="0" />
        <line x1="0" y1="8" x2="28" y2="18" />
        <line x1="0" y1="28" x2="28" y2="18" />
        <line x1="28" y1="0" x2="54" y2="14" />
        <line x1="28" y1="18" x2="54" y2="14" />
        <circle cx="0" cy="8" r="3" fill="#EFE6D2" />
        <circle cx="0" cy="28" r="3" fill="#EFE6D2" />
        <circle cx="28" cy="0" r="3" fill="#3E8C84" />
        <circle cx="28" cy="18" r="3" fill="#3E8C84" />
        <circle cx="54" cy="14" r="3.5" fill="#E8862E" />
      </g>
    </svg>
  );
}
