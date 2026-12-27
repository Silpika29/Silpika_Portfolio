/**
 * Original flat sticker-style SVG illustrations for "Payload" (cargo bay cutaway)
 * and "Off Duty" (3 playful hobby card props).
 */

export function CargoBayRocketSvg({
  isOver = false,
  className = 'w-full h-16',
}: {
  isOver?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 360 58" fill="none" className={className} aria-hidden="true">
      {/* Left & right mini wings framing the rocket nose/bay top */}
      <path
        d="M12 52L40 24h280l28 28H12Z"
        fill={isOver ? '#FFB627' : '#FFF4DC'}
        stroke="#14163A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Nose hatch stripe */}
      <path d="M56 36h248" stroke="#14163A" strokeWidth="3.5" strokeDasharray="10 8" strokeLinecap="round" />
      {/* Center porthole badge */}
      <circle cx="180" cy="24" r="16" fill="#2EC4B6" stroke="#14163A" strokeWidth="4" />
      <circle cx="174" cy="19" r="4" fill="#FFF4DC" />
      {/* Coral side rivets */}
      <circle cx="88" cy="40" r="4.5" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.4" />
      <circle cx="272" cy="40" r="4.5" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.4" />
    </svg>
  );
}

export function HobbyStampBadgeSvg({
  count = 0,
  className = 'w-16 h-16',
}: {
  count?: number;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
      <rect
        x="8"
        y="12"
        width="56"
        height="48"
        rx="12"
        fill="#FFB627"
        stroke="#14163A"
        strokeWidth="3.5"
      />
      <rect
        x="15"
        y="19"
        width="42"
        height="34"
        rx="7"
        fill="#FFF4DC"
        stroke="#14163A"
        strokeWidth="2.5"
        strokeDasharray="4 4"
      />
      <path
        d="M36 25l3.2 7.2 7.8.8-5.8 5.2 1.7 7.8L36 42l-6.9 4 1.7-7.8-5.8-5.2 7.8-.8L36 25Z"
        fill={count > 0 ? '#FF5D5D' : '#2EC4B6'}
        stroke="#14163A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HobbySpinnerSvg({
  className = 'w-16 h-16',
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
      <circle cx="36" cy="36" r="28" fill="#14163A" stroke="#14163A" strokeWidth="3" />
      <circle cx="36" cy="36" r="21" stroke="#FFF4DC" strokeOpacity="0.35" strokeWidth="2.5" strokeDasharray="7 6" />
      <circle cx="36" cy="36" r="14" stroke="#2EC4B6" strokeWidth="2.5" strokeDasharray="6 6" />
      <circle cx="36" cy="36" r="10" fill="#FF5D5D" stroke="#FFF4DC" strokeWidth="2.5" />
      <circle cx="36" cy="36" r="3.4" fill="#FFF4DC" />
    </svg>
  );
}

export function HobbyGlowSvg({
  lit = false,
  className = 'w-16 h-16',
}: {
  lit?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
      {lit && (
        <circle cx="36" cy="36" r="31" fill="#FFB627" fillOpacity="0.3" />
      )}
      <path
        d="M36 10l4.8 14.2L55 29l-14.2 4.8L36 48l-4.8-14.2L17 29l14.2-4.8L36 10Z"
        fill={lit ? '#FFB627' : '#FFF4DC'}
        stroke="#14163A"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <circle cx="56" cy="18" r="4.5" fill={lit ? '#2EC4B6' : '#FFF4DC'} stroke="#14163A" strokeWidth="2.2" />
      <circle cx="18" cy="52" r="4" fill={lit ? '#FF5D5D' : '#FFF4DC'} stroke="#14163A" strokeWidth="2.2" />
      <path d="M52 54l1.5 3.5L57 59l-3.5 1.5L52 64l-1.5-3.5L47 59l3.5-1.5L52 54Z" fill={lit ? '#FFB627' : '#2EC4B6'} />
    </svg>
  );
}
