import type { JourneyItem } from '../content';

/**
 * Refined hand-engraved line sketches for stops along the Journey path.
 * Strictly flat spot inks: #0E0F1A, #EFE6D2, #E8862E, #3E8C84.
 */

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
          <path d="M40 12 c6 1 10 5 11 11" stroke="#E8862E" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M42 6 c9 1.2 14 7 15 15" stroke="#3E8C84" strokeWidth="1" strokeLinecap="round" />
          <path d="M18 54 L30 34 L42 54 H18 Z" stroke="#EFE6D2" strokeOpacity="0.8" strokeWidth="1.2" />
          <line x1="12" y1="54" x2="48" y2="54" stroke="#EFE6D2" strokeOpacity="0.5" strokeWidth="1" />
          <path d="M14 24 c5 14 18 19 30 11 L28 17 c-5-1-10 1-14 7 Z" fill="#172B30" stroke="#EFE6D2" strokeWidth="1.2" />
          <line x1="33" y1="27" x2="42" y2="18" stroke="#EFE6D2" strokeWidth="1.1" />
          <circle cx="43" cy="17" r="2.5" fill="#E8862E" />
        </svg>
      );

    case 'satellite':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <g transform="translate(32 32) rotate(-18)">
            <rect x="-24" y="-6" width="14" height="12" fill="#163538" stroke="#3E8C84" strokeWidth="1.1" />
            <rect x="10" y="-6" width="14" height="12" fill="#163538" stroke="#3E8C84" strokeWidth="1.1" />
            <rect x="-6" y="-8" width="12" height="16" fill="#E8862E" fillOpacity="0.85" stroke="#EFE6D2" strokeWidth="1" />
            <line x1="-17" y1="-6" x2="-17" y2="6" stroke="#3E8C84" strokeOpacity="0.6" strokeWidth="0.7" />
            <line x1="17" y1="-6" x2="17" y2="6" stroke="#3E8C84" strokeOpacity="0.6" strokeWidth="0.7" />
          </g>
        </svg>
      );

    case 'cap':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M8 26 L32 14 L56 26 L32 38 Z" fill="#172B30" stroke="#EFE6D2" strokeWidth="1.2" />
          <path d="M18 32 v12 c0 4 28 4 28 0 V32" stroke="#EFE6D2" strokeOpacity="0.75" strokeWidth="1.1" />
          <line x1="50" y1="29" x2="50" y2="46" stroke="#E8862E" strokeWidth="1.2" />
          <circle cx="50" cy="48" r="2.2" fill="#E8862E" />
        </svg>
      );

    case 'notebook':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="10" width="36" height="44" fill="#141724" stroke="#EFE6D2" strokeWidth="1.2" />
          <line x1="21" y1="10" x2="21" y2="54" stroke="#E8862E" strokeOpacity="0.65" strokeWidth="1" />
          <line x1="27" y1="22" x2="43" y2="22" stroke="#EFE6D2" strokeOpacity="0.55" strokeWidth="1" />
          <line x1="27" y1="30" x2="43" y2="30" stroke="#EFE6D2" strokeOpacity="0.55" strokeWidth="1" />
          <line x1="27" y1="38" x2="38" y2="38" stroke="#3E8C84" strokeWidth="1" />
        </svg>
      );

    case 'telescope':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 34 L20 56 M32 34 L44 56 M32 34 v20" stroke="#EFE6D2" strokeOpacity="0.7" strokeWidth="1.2" />
          <path d="M12 26 L44 13 L50 27 L18 40 Z" fill="#172B30" stroke="#EFE6D2" strokeWidth="1.2" />
          <circle cx="54" cy="12" r="2.4" fill="#E8862E" />
        </svg>
      );
  }
}

export function OrbitSatelliteSvg({ className = 'w-11 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 32" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="10" width="16" height="12" fill="#163538" stroke="#3E8C84" strokeWidth="1.1" />
      <rect x="36" y="10" width="16" height="12" fill="#163538" stroke="#3E8C84" strokeWidth="1.1" />
      <line x1="9" y1="10" x2="9" y2="22" stroke="#3E8C84" strokeOpacity="0.6" strokeWidth="0.7" />
      <line x1="14" y1="10" x2="14" y2="22" stroke="#3E8C84" strokeOpacity="0.6" strokeWidth="0.7" />
      <line x1="41" y1="10" x2="41" y2="22" stroke="#3E8C84" strokeOpacity="0.6" strokeWidth="0.7" />
      <line x1="46" y1="10" x2="46" y2="22" stroke="#3E8C84" strokeOpacity="0.6" strokeWidth="0.7" />
      <line x1="20" y1="16" x2="23" y2="16" stroke="#EFE6D2" strokeWidth="1" />
      <line x1="33" y1="16" x2="36" y2="16" stroke="#EFE6D2" strokeWidth="1" />
      <rect x="23" y="9" width="10" height="14" fill="#E8862E" stroke="#EFE6D2" strokeWidth="1" />
      <circle cx="28" cy="4" r="1.4" fill="#EFE6D2" />
      <line x1="28" y1="5.4" x2="28" y2="9" stroke="#EFE6D2" strokeWidth="0.8" />
    </svg>
  );
}
