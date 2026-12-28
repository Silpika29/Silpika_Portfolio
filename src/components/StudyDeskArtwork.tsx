import type { SignalSticker } from '../content';

/**
 * Engraved, thin-stroke SVG props for the "First signal" study desk.
 * Strictly flat spot colors: #15110F, #EFE6D2, #E8862E, #3E8C84.
 */

export function NightWindowSvg({ className = 'w-28 h-36' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 168" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="128" height="148" fill="#15110F" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1.2" />
      <rect x="12" y="12" width="116" height="136" fill="#15110F" stroke="#EFE6D2" strokeOpacity="0.18" strokeWidth="0.8" />
      {/* Subtle distant seven-hill crest outside */}
      <path d="M12 114 Q42 88 70 104 T128 96 L128 148 L12 148 Z" fill="#172B30" />
      <path d="M12 128 Q48 110 88 124 T128 118 L128 148 L12 148 Z" fill="#101C22" />
      {/* Quiet crescent moon */}
      <path d="M88 38a14 14 0 1 0 12 20 10.5 10.5 0 1 1-12-20Z" fill="#EFE6D2" fillOpacity="0.9" />
      {/* Fine pinpoints */}
      <circle cx="38" cy="40" r="1.2" fill="#EFE6D2" className="poster-star" />
      <circle cx="56" cy="64" r="1" fill="#3E8C84" className="poster-star" style={{ animationDelay: '1.2s' }} />
      <circle cx="102" cy="76" r="1" fill="#E8862E" className="poster-star" style={{ animationDelay: '0.7s' }} />
      {/* Mullions */}
      <line x1="70" y1="12" x2="70" y2="148" stroke="#EFE6D2" strokeOpacity="0.32" strokeWidth="1" />
      <line x1="12" y1="80" x2="128" y2="80" stroke="#EFE6D2" strokeOpacity="0.32" strokeWidth="1" />
      {/* Sill */}
      <rect x="0" y="152" width="140" height="8" fill="#1E1815" stroke="#EFE6D2" strokeOpacity="0.3" strokeWidth="1" />
    </svg>
  );
}

export function DeskLampSvg({ className = 'w-28 h-36' }: { className?: string }) {
  return (
    <svg viewBox="0 0 130 176" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="deskLampCone" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#E8862E" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#E8862E" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M74 62 L122 170 H38 L58 62 Z" fill="url(#deskLampCone)" />
      <path d="M32 162 L24 94 L64 56" stroke="#EFE6D2" strokeOpacity="0.6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="94" r="4" fill="#15110F" stroke="#E8862E" strokeWidth="1.2" />
      <path d="M50 48 L80 34 L90 56 L60 66 Z" fill="#1E1815" stroke="#EFE6D2" strokeOpacity="0.65" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="72" cy="61" r="4" fill="#E8862E" className="poster-lamp" />
      <rect x="14" y="160" width="38" height="6" fill="#1E1815" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}

export function SteelTumblerSvg({ className = 'w-12 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 76" fill="none" className={className} aria-hidden="true">
      {/* Subtle rising steam */}
      <g className="desk-steam" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round">
        <path d="M22 26 c-3-5 3-9 0-14" />
        <path d="M33 24 c-3-5 3-9 0-14" />
      </g>
      {/* Classic South Indian steel tumbler */}
      <path d="M14 32 H42 L38 66 H18 Z" fill="#17242A" stroke="#EFE6D2" strokeOpacity="0.65" strokeWidth="1.2" />
      <ellipse cx="28" cy="32" rx="14" ry="3.2" fill="#25393F" stroke="#EFE6D2" strokeOpacity="0.6" strokeWidth="1" />
      <line x1="20" y1="36" x2="22" y2="62" stroke="#EFE6D2" strokeOpacity="0.22" strokeWidth="1" />
      <line x1="16" y1="54" x2="40" y2="54" stroke="#3E8C84" strokeOpacity="0.4" strokeWidth="0.9" />
    </svg>
  );
}

export function PenCupSvg({ className = 'w-12 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 78" fill="none" className={className} aria-hidden="true">
      <line x1="22" y1="40" x2="18" y2="14" stroke="#E8862E" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="30" y1="40" x2="32" y2="12" stroke="#EFE6D2" strokeOpacity="0.65" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="38" y1="40" x2="42" y2="18" stroke="#3E8C84" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M14 38 H42 L38 68 H18 Z" fill="#1E1815" stroke="#EFE6D2" strokeOpacity="0.55" strokeWidth="1.2" />
      <line x1="16" y1="48" x2="40" y2="48" stroke="#E8862E" strokeOpacity="0.35" strokeWidth="0.9" />
    </svg>
  );
}

export function MiniPlantSvg({ className = 'w-12 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 76" fill="none" className={className} aria-hidden="true">
      <path d="M30 42 C18 38 14 26 20 14 C30 16 32 28 30 42 Z" fill="#1E3C3B" stroke="#3E8C84" strokeWidth="1" />
      <path d="M30 42 C42 38 46 26 40 14 C30 16 28 28 30 42 Z" fill="#1A3435" stroke="#3E8C84" strokeWidth="1" />
      <path d="M18 44 H42 L38 68 H22 Z" fill="#1E1815" stroke="#EFE6D2" strokeOpacity="0.5" strokeWidth="1.2" />
      <line x1="16" y1="44" x2="44" y2="44" stroke="#E8862E" strokeOpacity="0.45" strokeWidth="1.1" />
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
          <path d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8 Z" stroke="#E8862E" strokeWidth="1.3" />
        </svg>
      );
    case 'chip':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" stroke="#3E8C84" strokeWidth="1.3" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" stroke="#EFE6D2" strokeOpacity="0.65" strokeWidth="1" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3 L16 14 L12 18 L8 14 Z" stroke="#E8862E" strokeWidth="1.3" />
          <line x1="12" y1="18" x2="12" y2="22" stroke="#EFE6D2" strokeWidth="1.2" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="3" fill="#E8862E" />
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
          <path d="M2 14 c3-7 5 7 8 0 s5-7 8 0 s4-3 4-3" stroke="#E8862E" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
  }
}
