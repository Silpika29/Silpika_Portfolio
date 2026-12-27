import type { JourneyItem } from '../content';

/**
 * Original hand-drawn doodle sketches for stops along the Orbit path.
 * Strictly uses the 5 design tokens: night, cream, marigold, coral, teal.
 */

export function OrbitStopSketchSvg({
  sketch,
  className = 'w-14 h-14',
}: {
  sketch: JourneyItem['sketch'];
  className?: string;
}) {
  switch (sketch) {
    case 'dish':
      return (
        <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
          {/* Signal waves */}
          <path d="M46 14c7 1 12 6 13 13" stroke="#FFB627" strokeWidth="3" strokeLinecap="round" />
          <path d="M48 7c10 1.5 16 8 17 17" stroke="#2EC4B6" strokeWidth="2.8" strokeLinecap="round" />
          {/* Dish stand */}
          <path d="M22 62l12-22 12 22H22Z" fill="#FF5D5D" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M16 62h36" stroke="#14163A" strokeWidth="3.2" strokeLinecap="round" />
          {/* Bowl */}
          <path
            d="M15 26c6 16 20 22 34 13L30 19c-6-1.5-12 1-15 7Z"
            fill="#FFF4DC"
            stroke="#14163A"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M36 30l10-10" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="47" cy="19" r="3.8" fill="#2EC4B6" stroke="#14163A" strokeWidth="2.4" />
        </svg>
      );

    case 'satellite':
      return (
        <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
          <rect x="8" y="28" width="17" height="16" rx="3" transform="rotate(-14 8 28)" fill="#2EC4B6" stroke="#14163A" strokeWidth="3" />
          <rect x="46" y="18" width="17" height="16" rx="3" transform="rotate(-14 46 18)" fill="#2EC4B6" stroke="#14163A" strokeWidth="3" />
          <rect x="26" y="22" width="20" height="22" rx="4" transform="rotate(-14 26 22)" fill="#FFF4DC" stroke="#14163A" strokeWidth="3" />
          <circle cx="37" cy="31" r="4" fill="#FFB627" stroke="#14163A" strokeWidth="2.4" />
          <path d="M40 46l3 10" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="44" cy="58" r="3.5" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.4" />
        </svg>
      );

    case 'cap':
      return (
        <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
          {/* Mortarboard */}
          <path d="M8 29l28-14 28 14-28 14L8 29Z" fill="#FFB627" stroke="#14163A" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M20 35v14c0 5 32 5 32 0V35" fill="#FFF4DC" stroke="#14163A" strokeWidth="3.2" strokeLinejoin="round" />
          {/* Tassel */}
          <path d="M58 31v18" stroke="#FF5D5D" strokeWidth="3" strokeLinecap="round" />
          <circle cx="58" cy="51" r="4" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.4" />
          {/* Little star */}
          <path d="M16 14l1.5 4L22 19.5l-4.5 1.5L16 25l-1.5-4L10 19.5l4.5-1.5L16 14Z" fill="#2EC4B6" />
        </svg>
      );

    case 'notebook':
      return (
        <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
          <rect x="16" y="10" width="40" height="52" rx="6" fill="#FFF4DC" stroke="#14163A" strokeWidth="3.2" />
          <path d="M24 10v52" stroke="#FF5D5D" strokeWidth="3" />
          <path d="M31 24h18M31 34h18M31 44h12" stroke="#14163A" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="16" cy="22" r="3" fill="#FFB627" stroke="#14163A" strokeWidth="2" />
          <circle cx="16" cy="36" r="3" fill="#FFB627" stroke="#14163A" strokeWidth="2" />
          <circle cx="16" cy="50" r="3" fill="#FFB627" stroke="#14163A" strokeWidth="2" />
        </svg>
      );

    case 'telescope':
      return (
        <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
          <path d="M36 38L24 62M36 38l12 24M36 38v22" stroke="#14163A" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M14 28l34-14 8 18-34 14-8-18Z" fill="#FFF4DC" stroke="#14163A" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M46 15l8 18 6-2.5-8-18-6 2.5Z" fill="#2EC4B6" stroke="#14163A" strokeWidth="2.8" strokeLinejoin="round" />
          <circle cx="62" cy="12" r="3.5" fill="#FFB627" stroke="#14163A" strokeWidth="2" />
        </svg>
      );
  }
}

export function OrbitRocketSvg({ className = 'w-10 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 68" fill="none" className={className} aria-hidden="true">
      <g className="rocket-flame">
        <path
          d="M18 46h12l-3.2 14c-.8 2.6-4.8 2.6-5.6 0L18 46Z"
          fill="#FFB627"
          stroke="#14163A"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </g>
      <path d="M14 34l-7 7.5c-.8.8-.3 2.2.8 2.4l6.2 1V34Z" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M34 34l7 7.5c.8.8.3 2.2-.8 2.4l-6.2 1V34Z" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M24 5c6.8 6.4 11 16 11 27.5V46H13V32.5C13 21 17.2 11.4 24 5Z" fill="#FFF4DC" stroke="#14163A" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M24 5c4 3.8 7 8.7 8.9 14.5H15.1C17 13.7 20 8.8 24 5Z" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="24" cy="29.5" r="5.5" fill="#2EC4B6" stroke="#14163A" strokeWidth="2.6" />
      <circle cx="22.1" cy="27.6" r="1.4" fill="#FFF4DC" />
    </svg>
  );
}

export function MiniPlanetSvg({
  fill = '#FF5D5D',
  ring = '#FFB627',
  className = 'w-16 h-12',
}: {
  fill?: string;
  ring?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 88 60" fill="none" className={className} aria-hidden="true">
      <ellipse cx="44" cy="31" rx="37" ry="12" transform="rotate(-14 44 31)" stroke={ring} strokeWidth="4.5" />
      <circle cx="44" cy="30" r="17" fill={fill} stroke="#14163A" strokeWidth="3.2" />
      <path d="M18 39c11 6 33 4 51-8" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
