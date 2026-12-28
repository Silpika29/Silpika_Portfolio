import type { SignalSticker } from '../content';

/**
 * Original layered SVG props with woodcut hatching for Section 1 (About).
 * Palette:
 *   #15110F near-black | #EFE6D2 cream | #E8862E saffron
 *   #F7C843 yellow | #E0452F red | #3E8C84 teal
 */

/** Wide wall window looking out onto the seven hills of Tirumala at night. */
export function NightWindowSvg({ className = 'w-64 h-44' }: { className?: string }) {
  return (
    <svg viewBox="0 0 280 184" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="winSky" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#14100E" />
          <stop offset="55%" stopColor="#261914" />
          <stop offset="100%" stopColor="#3B2317" />
        </linearGradient>
        <radialGradient id="winGlow" cx="72%" cy="32%" r="48%">
          <stop offset="0%" stopColor="#F7C843" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#E8862E" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#15110F" stopOpacity="0" />
        </radialGradient>
        <pattern id="winHillHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#0C0907" strokeOpacity="0.48" strokeWidth="0.9" />
        </pattern>
        <pattern id="winWoodHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#EFE6D2" strokeOpacity="0.08" strokeWidth="0.8" />
        </pattern>
        <clipPath id="winGlassClip">
          <rect x="14" y="14" width="252" height="148" />
        </clipPath>
      </defs>

      <rect x="4" y="4" width="272" height="168" fill="#1E1713" stroke="#EFE6D2" strokeOpacity="0.52" strokeWidth="2" />
      <rect x="4" y="4" width="272" height="168" fill="url(#winWoodHatch)" />
      <rect x="12" y="12" width="256" height="152" fill="url(#winSky)" stroke="#EFE6D2" strokeOpacity="0.24" strokeWidth="1" />

      <g clipPath="url(#winGlassClip)">
        <rect x="14" y="14" width="252" height="148" fill="url(#winGlow)" />
        <circle cx="48" cy="40" r="1.4" fill="#EFE6D2" className="poster-star" />
        <circle cx="88" cy="56" r="1.1" fill="#F7C843" className="poster-star" style={{ animationDelay: '0.8s' }} />
        <circle cx="122" cy="34" r="1.3" fill="#EFE6D2" />
        <circle cx="164" cy="52" r="1.0" fill="#E8862E" className="poster-star" style={{ animationDelay: '1.6s' }} />
        <circle cx="240" cy="46" r="1.2" fill="#EFE6D2" className="poster-star" style={{ animationDelay: '2.1s' }} />

        <circle cx="204" cy="54" r="19" fill="#F7C843" fillOpacity="0.92" />
        <circle cx="212" cy="49" r="16" fill="#211612" />

        {/* Seven rounded hills visible outside */}
        <path d="M10 124 C42 98, 72 94, 108 106 C138 116, 166 84, 208 90 C236 94, 254 106, 270 112 L270 166 L10 166 Z" fill="#3A251B" />
        <path d="M10 124 C42 98, 72 94, 108 106 C138 116, 166 84, 208 90 C236 94, 254 106, 270 112" fill="none" stroke="#F7C843" strokeOpacity="0.48" strokeWidth="1.2" />

        <path d="M10 138 C46 116, 86 118, 128 130 C168 140, 202 108, 240 116 C256 119, 264 126, 270 130 L270 166 L10 166 Z" fill="#261914" />
        <path d="M10 138 C46 116, 86 118, 128 130 C168 140, 202 108, 240 116 C256 119, 264 126, 270 130 L270 166 L10 166 Z" fill="url(#winHillHatch)" />
        <path d="M10 138 C46 116, 86 118, 128 130 C168 140, 202 108, 240 116 C256 119, 264 126, 270 130" fill="none" stroke="#E8862E" strokeOpacity="0.48" strokeWidth="1.1" />

        {/* Distant temple spire glow */}
        <rect x="132" y="114" width="12" height="16" fill="#140E0C" />
        <polygon points="130,114 138,104 146,114" fill="#140E0C" />
        <circle cx="138" cy="122" r="2.2" fill="#F7C843" className="poster-lamp" />

        <path d="M10 150 C58 136, 108 140, 152 146 C198 152, 232 134, 270 140 L270 166 L10 166 Z" fill="#17100D" />
        {[28, 44, 62, 198, 216, 236, 254].map((tx, i) => (
          <circle key={tx} cx={tx} cy={i < 3 ? 142 : 140} r={i % 2 === 0 ? 7 : 5.5} fill="#140D0B" />
        ))}
        <path d="M10 150 C58 136, 108 140, 152 146 C198 152, 232 134, 270 140" fill="none" stroke="#3E8C84" strokeOpacity="0.52" strokeWidth="1" />
      </g>

      <line x1="140" y1="14" x2="140" y2="162" stroke="#1E1713" strokeWidth="6" />
      <line x1="140" y1="14" x2="140" y2="162" stroke="#EFE6D2" strokeOpacity="0.34" strokeWidth="1" />
      <line x1="14" y1="90" x2="266" y2="90" stroke="#1E1713" strokeWidth="5" />
      <line x1="14" y1="90" x2="266" y2="90" stroke="#EFE6D2" strokeOpacity="0.3" strokeWidth="1" />
      <rect x="0" y="168" width="280" height="12" fill="#2A201B" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1.5" />
    </svg>
  );
}

/** Architect desk lamp that brightens visibly when the visitor runs their code line. */
export function DeskLampSvg({
  className = 'w-32 h-44',
  bright = false,
}: {
  className?: string;
  bright?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 180 220"
      fill="none"
      className={className}
      data-desk-lamp
      data-lamp-bright={bright ? 'true' : 'false'}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lampConeSoft" x1="35%" y1="0%" x2="70%" y2="100%">
          <stop offset="0%" stopColor="#F7C843" stopOpacity={bright ? 0.62 : 0.24} />
          <stop offset="52%" stopColor="#E8862E" stopOpacity={bright ? 0.28 : 0.1} />
          <stop offset="100%" stopColor="#E8862E" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="lampBulbHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7DC" stopOpacity={bright ? 0.95 : 0.45} />
          <stop offset="45%" stopColor="#F7C843" stopOpacity={bright ? 0.55 : 0.15} />
          <stop offset="100%" stopColor="#E8862E" stopOpacity="0" />
        </radialGradient>
        <pattern id="lampShadeHatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#EFE6D2" strokeOpacity="0.14" strokeWidth="0.8" />
        </pattern>
      </defs>

      {/* Dynamic light cone */}
      <path
        d={bright ? 'M92 72 L180 218 H22 L70 72 Z' : 'M90 72 L152 212 H44 L72 72 Z'}
        fill="url(#lampConeSoft)"
        style={{ transition: 'd 420ms ease, opacity 420ms ease' }}
      />

      {/* Glowing halo right at bulb */}
      <circle
        cx="84"
        cy="70"
        r={bright ? 48 : 22}
        fill="url(#lampBulbHalo)"
        style={{ transition: 'r 420ms ease' }}
      />

      {/* Hinged metal arm */}
      <path d="M36 202 L22 114 L76 62" stroke="#EFE6D2" strokeOpacity="0.78" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22" cy="114" r="5.5" fill="#15110F" stroke={bright ? '#F7C843' : '#E8862E'} strokeWidth="1.6" />

      {/* Hatched shade */}
      <path d="M58 54 L94 36 L110 64 L72 78 Z" fill="#261D19" stroke="#EFE6D2" strokeOpacity="0.8" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M58 54 L94 36 L110 64 L72 78 Z" fill="url(#lampShadeHatch)" />

      {/* Bulb */}
      <circle cx="84" cy="70" r={bright ? 7.5 : 5.5} fill={bright ? '#FFF7DC' : '#F7C843'} />

      {/* Heavy weighted base */}
      <rect x="14" y="200" width="48" height="9" fill="#261D19" stroke="#EFE6D2" strokeOpacity="0.62" strokeWidth="1.5" />
    </svg>
  );
}

/** Classic hatched South Indian stainless steel tumbler with rising steam. */
export function SteelTumblerSvg({ className = 'w-12 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 76" fill="none" className={className} aria-hidden="true">
      <defs>
        <pattern id="tumblerHatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(25)">
          <line x1="0" y1="0" x2="0" y2="4" stroke="#EFE6D2" strokeOpacity="0.16" strokeWidth="0.75" />
        </pattern>
      </defs>
      <g className="desk-steam" stroke="#EFE6D2" strokeOpacity="0.52" strokeWidth="1.2" strokeLinecap="round">
        <path d="M22 26 c-3-5 3-9 0-14" />
        <path d="M33 24 c-3-5 3-9 0-14" />
      </g>
      <path d="M14 32 H42 L38 66 H18 Z" fill="#26201D" stroke="#EFE6D2" strokeOpacity="0.82" strokeWidth="1.5" />
      <path d="M14 32 H42 L38 66 H18 Z" fill="url(#tumblerHatch)" />
      <ellipse cx="28" cy="32" rx="14" ry="3.2" fill="#3A2F2A" stroke="#EFE6D2" strokeOpacity="0.72" strokeWidth="1.2" />
      <line x1="20" y1="36" x2="22" y2="62" stroke="#EFE6D2" strokeOpacity="0.32" strokeWidth="1" />
      <line x1="16" y1="54" x2="40" y2="54" stroke="#E8862E" strokeOpacity="0.6" strokeWidth="1.1" />
    </svg>
  );
}

export function PenCupSvg({ className = 'w-12 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 78" fill="none" className={className} aria-hidden="true">
      <line x1="22" y1="40" x2="17" y2="14" stroke="#F7C843" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="30" y1="40" x2="32" y2="12" stroke="#E0452F" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="38" y1="40" x2="43" y2="18" stroke="#3E8C84" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M14 38 H42 L38 68 H18 Z" fill="#221B17" stroke="#EFE6D2" strokeOpacity="0.62" strokeWidth="1.4" />
      <line x1="16" y1="48" x2="40" y2="48" stroke="#F7C843" strokeOpacity="0.4" strokeWidth="1" />
    </svg>
  );
}

export function MiniPlantSvg({ className = 'w-12 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 76" fill="none" className={className} aria-hidden="true">
      <path d="M30 42 C16 36 12 24 20 12 C30 15 32 28 30 42 Z" fill="#1F4441" stroke="#3E8C84" strokeWidth="1.2" />
      <path d="M30 42 C44 36 48 24 40 12 C30 15 28 28 30 42 Z" fill="#1A3937" stroke="#3E8C84" strokeWidth="1.2" />
      <path d="M30 42 C24 30 24 20 30 10 C36 20 36 30 30 42 Z" fill="#244E4A" stroke="#3E8C84" strokeWidth="1" />
      <path d="M18 44 H42 L38 68 H22 Z" fill="#2A1B16" stroke="#EFE6D2" strokeOpacity="0.58" strokeWidth="1.4" />
      <line x1="16" y1="44" x2="44" y2="44" stroke="#E8862E" strokeOpacity="0.58" strokeWidth="1.3" />
    </svg>
  );
}

/** Small hand-drawn brass/red thumbtack pin at top center of each paper note. */
export function PaperPinSvg({ color = '#E0452F' }: { color?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" aria-hidden="true">
      <circle cx="12" cy="11" r="7" fill={color} stroke="#15110F" strokeWidth="1.8" />
      <circle cx="10" cy="9" r="2" fill="#EFE6D2" fillOpacity="0.7" />
      <line x1="12" y1="18" x2="12" y2="23" stroke="#15110F" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function NoteIconSvg({
  icon,
  className = 'w-4 h-4',
}: {
  icon: SignalSticker['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'spark':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8 Z" stroke="#F7C843" strokeWidth="1.4" />
        </svg>
      );
    case 'chip':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" stroke="#3E8C84" strokeWidth="1.4" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" stroke="#EFE6D2" strokeOpacity="0.65" strokeWidth="1" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3 L16 14 L12 18 L8 14 Z" stroke="#E8862E" strokeWidth="1.4" />
          <line x1="12" y1="18" x2="12" y2="22" stroke="#EFE6D2" strokeWidth="1.2" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="3" fill="#F7C843" />
          <path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="#EFE6D2" strokeOpacity="0.7" strokeWidth="1.1" />
        </svg>
      );
    case 'orbit':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-22 12 12)" stroke="#3E8C84" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="2.6" fill="#EFE6D2" />
        </svg>
      );
    case 'wave':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M2 14 c3-7 5 7 8 0 s5-7 8 0 s4-3 4-3" stroke="#E8862E" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
  }
}
