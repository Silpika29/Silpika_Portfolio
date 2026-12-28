import type { JourneyItem } from '../content';

export function OrbitStopSketchSvg({
  sketch,
  className = 'w-12 h-12',
}: {
  sketch: JourneyItem['sketch'];
  className?: string;
}) {
  switch (sketch) {
    case 'dish':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M40 12 c6 1 10 5 11 11" stroke="#F7C843" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M42 6 c9 1.2 14 7 15 15" stroke="#E0452F" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M18 54 L30 34 L42 54 H18 Z" stroke="#EFE6D2" strokeWidth="1.4" />
          <line x1="12" y1="54" x2="48" y2="54" stroke="#EFE6D2" strokeOpacity="0.6" strokeWidth="1.2" />
          <path d="M14 24 c5 14 18 19 30 11 L28 17 c-5-1-10 1-14 7 Z" fill="#2A1C16" stroke="#EFE6D2" strokeWidth="1.4" />
          <line x1="33" y1="27" x2="42" y2="18" stroke="#EFE6D2" strokeWidth="1.2" />
          <circle cx="43" cy="17" r="2.8" fill="#F7C843" />
        </svg>
      );

    case 'satellite':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <g transform="translate(32 32) rotate(-18)">
            <rect x="-24" y="-6" width="14" height="12" fill="#163538" stroke="#3E8C84" strokeWidth="1.3" />
            <rect x="10" y="-6" width="14" height="12" fill="#163538" stroke="#3E8C84" strokeWidth="1.3" />
            <rect x="-6" y="-8" width="12" height="16" fill="#F7C843" stroke="#E0452F" strokeWidth="1.2" />
          </g>
        </svg>
      );

    case 'cap':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M8 26 L32 14 L56 26 L32 38 Z" fill="#2A1C16" stroke="#F7C843" strokeWidth="1.4" />
          <path d="M18 32 v12 c0 4 28 4 28 0 V32" stroke="#EFE6D2" strokeWidth="1.3" />
          <line x1="50" y1="29" x2="50" y2="46" stroke="#E0452F" strokeWidth="1.5" />
          <circle cx="50" cy="48" r="2.5" fill="#F7C843" />
        </svg>
      );

    case 'notebook':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="10" width="36" height="44" fill="#1E1815" stroke="#EFE6D2" strokeWidth="1.4" />
          <line x1="21" y1="10" x2="21" y2="54" stroke="#E0452F" strokeWidth="1.4" />
          <line x1="27" y1="22" x2="43" y2="22" stroke="#F7C843" strokeWidth="1.2" />
          <line x1="27" y1="30" x2="43" y2="30" stroke="#EFE6D2" strokeOpacity="0.7" strokeWidth="1.1" />
          <line x1="27" y1="38" x2="38" y2="38" stroke="#3E8C84" strokeWidth="1.2" />
        </svg>
      );

    case 'telescope':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 34 L20 56 M32 34 L44 56 M32 34 v20" stroke="#EFE6D2" strokeWidth="1.3" />
          <path d="M12 26 L44 13 L50 27 L18 40 Z" fill="#2A1C16" stroke="#F7C843" strokeWidth="1.3" />
          <circle cx="54" cy="12" r="2.8" fill="#E0452F" />
        </svg>
      );
  }
}
