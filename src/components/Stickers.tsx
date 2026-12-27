import type { ChapterId } from '../content';

interface IconProps {
  className?: string;
}

/**
 * Tiny climbing mission rocket SVG — original flat sticker artwork.
 */
export function RocketSvg({ className = 'w-8 h-11' }: IconProps) {
  return (
    <svg
      viewBox="0 0 48 68"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Flame */}
      <g className="rocket-flame">
        <path
          d="M18 46h12l-3.2 14.5c-.8 2.7-4.8 2.7-5.6 0L18 46Z"
          fill="#FFB627"
          stroke="#14163A"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M21.2 46.5h5.6l-1.7 8.4c-.4 1.3-1.8 1.3-2.2 0l-1.7-8.4Z"
          fill="#FF5D5D"
        />
      </g>
      {/* Left & right fins */}
      <path
        d="M14 34 6.5 41.5c-.8.8-.3 2.3.9 2.5l6.6 1V34Z"
        fill="#FF5D5D"
        stroke="#14163A"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M34 34l7.5 7.5c.8.8.3 2.3-.9 2.5l-6.6 1V34Z"
        fill="#FF5D5D"
        stroke="#14163A"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Main body */}
      <path
        d="M24 5c6.8 6.4 11 16 11 27.5V46H13V32.5C13 21 17.2 11.4 24 5Z"
        fill="#FFF4DC"
        stroke="#14163A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Nose cone */}
      <path
        d="M24 5c4 3.8 7 8.7 8.9 14.5H15.1C17 13.7 20 8.8 24 5Z"
        fill="#FF5D5D"
        stroke="#14163A"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Porthole */}
      <circle
        cx="24"
        cy="29.5"
        r="5.6"
        fill="#2EC4B6"
        stroke="#14163A"
        strokeWidth="2.8"
      />
      {/* Porthole highlight */}
      <circle cx="22.1" cy="27.6" r="1.5" fill="#FFF4DC" />
      {/* Base stripe */}
      <path d="M13.5 40.5h21" stroke="#14163A" strokeWidth="2.8" />
    </svg>
  );
}

/**
 * Unique original sticker icon for each of the 7 chapters.
 */
export function ChapterBadgeSvg({
  id,
  className = 'w-12 h-12',
}: {
  id: ChapterId;
  className?: string;
}) {
  switch (id) {
    case 'launchpad':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="46" width="52" height="10" rx="5" fill="#FFB627" stroke="#14163A" strokeWidth="3" />
          <path d="M16 46V24l6-6" stroke="#14163A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 32h9M16 40h9" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
          <path d="M36 10c5.5 5 8.5 12 8.5 21v11h-17V31c0-9 3-16 8.5-21Z" fill="#FFF4DC" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M36 10c3 2.7 5.2 6.3 6.6 10.5H29.4C30.8 16.3 33 12.7 36 10Z" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="36" cy="29" r="4.2" fill="#2EC4B6" stroke="#14163A" strokeWidth="2.6" />
          <circle cx="48" cy="42" r="4" fill="#FFF4DC" stroke="#14163A" strokeWidth="2.6" />
          <circle cx="24" cy="43" r="3.5" fill="#FFF4DC" stroke="#14163A" strokeWidth="2.6" />
        </svg>
      );

    case 'first-signal':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 52V28" stroke="#14163A" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M21 52h22" stroke="#14163A" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M24 38h16" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="24" r="6" fill="#FF5D5D" stroke="#14163A" strokeWidth="3" />
          <path d="M21 15c-4.5 4.8-4.5 13.2 0 18" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
          <path d="M43 15c4.5 4.8 4.5 13.2 0 18" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
          <path d="M14 9c-7.5 8.2-7.5 21.8 0 30" stroke="#2EC4B6" strokeWidth="3" strokeLinecap="round" />
          <path d="M50 9c7.5 8.2 7.5 21.8 0 30" stroke="#2EC4B6" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'satellites':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="24" width="16" height="16" rx="3" transform="rotate(-14 6 24)" fill="#2EC4B6" stroke="#14163A" strokeWidth="3" />
          <rect x="42" y="15" width="16" height="16" rx="3" transform="rotate(-14 42 15)" fill="#2EC4B6" stroke="#14163A" strokeWidth="3" />
          <rect x="23" y="18" width="18" height="22" rx="4" transform="rotate(-14 23 18)" fill="#FFF4DC" stroke="#14163A" strokeWidth="3" />
          <circle cx="33" cy="27" r="4" fill="#FFB627" stroke="#14163A" strokeWidth="2.6" />
          <path d="M36 42l3 10" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="53" r="3" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.4" />
        </svg>
      );

    case 'orbit':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <ellipse cx="32" cy="33" rx="26" ry="10" transform="rotate(-18 32 33)" stroke="#FFB627" strokeWidth="4" />
          <circle cx="32" cy="32" r="14" fill="#FF5D5D" stroke="#14163A" strokeWidth="3" />
          <path d="M23 27c3.5-2 7-1 10 1s7 2 10-1" stroke="#FFB627" strokeWidth="3" strokeLinecap="round" />
          <path d="M12 40c8.5 5 26 2.5 40-7" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="52" cy="18" r="4.2" fill="#2EC4B6" stroke="#14163A" strokeWidth="2.6" />
        </svg>
      );

    case 'payload':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M12 24h40v28a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V24Z" fill="#FFB627" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M8 18a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v6H8v-6Z" fill="#FFF4DC" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M27 14v42M37 14v42" stroke="#14163A" strokeWidth="3" />
          <path d="M47 6l1.5 4.5L53 12l-4.5 1.5L47 18l-1.5-4.5L41 12l4.5-1.5L47 6Z" fill="#2EC4B6" stroke="#14163A" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );

    case 'off-duty':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M14 26h28v17a10 10 0 0 1-10 10h-8a10 10 0 0 1-10-10V26Z" fill="#FFF4DC" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M42 30h5a6 6 0 0 1 0 12h-5" stroke="#14163A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 35h28" stroke="#FF5D5D" strokeWidth="5" />
          <path d="M22 19c-2-3 2-5 0-8M31 18c-2-3 2-5 0-8" stroke="#FFB627" strokeWidth="3" strokeLinecap="round" />
          <circle cx="48" cy="14" r="3.5" fill="#2EC4B6" stroke="#14163A" strokeWidth="2.4" />
        </svg>
      );

    case 'ground-station':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M19 54l13-22 13 22H19Z" fill="#FFB627" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M16 20c5 15 19 20 32 13L29 14c-4.5-1.5-10.5 1-13 6Z" fill="#FFF4DC" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M38 23l10-10" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="49" cy="12" r="4" fill="#2EC4B6" stroke="#14163A" strokeWidth="2.6" />
          <path d="M12 54h40" stroke="#14163A" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
  }
}

/**
 * Hand-drawn doodle arrow connecting chapters down the scroll story.
 */
export function DoodleArrowSvg({
  variant = 'left',
  strokeColor = '#14163A',
  className = 'w-14 h-20',
}: {
  variant?: 'left' | 'right';
  strokeColor?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 92"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {variant === 'left' ? (
        <>
          <path
            d="M42 6C24 18 14 34 24 46c8 9 20 4 19-4-1-8-14-6-18 6-3 10 2 24 8 36"
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 0"
          />
          <path
            d="M21 75l12 10 4-14"
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <path
            d="M22 6c18 12 28 28 18 40-8 9-20 4-19-4 1-8 14-6 18 6 3 10-2 24-8 36"
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M43 75 31 85l-4-14"
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

/**
 * Simple hand-drawn cloud sticker for ground/atmosphere chapters.
 */
export function CloudDoodleSvg({ className = 'w-24 h-12' }: IconProps) {
  return (
    <svg viewBox="0 0 120 60" fill="none" className={className} aria-hidden="true">
      <path
        d="M24 48h70c9.5 0 16-6.5 16-14.5 0-7.5-5.7-13.6-13.2-14.3C94.3 10.6 86.2 5 76.5 5c-9.8 0-18 6.4-20.3 15.2a16.4 16.4 0 0 0-7.7-1.9c-8.2 0-15 6-16.2 13.9C24.9 32.8 19 38.6 19 45.2 19 47.1 21.1 48 24 48Z"
        fill="#FFF4DC"
        stroke="#14163A"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Four-point star doodle for transition/space chapters.
 */
export function StarDoodleSvg({
  fill = '#FFB627',
  className = 'w-6 h-6',
}: {
  fill?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 3l2.9 9.1L28 15l-9.1 2.9L16 27l-2.9-9.1L4 15l9.1-2.9L16 3Z"
        fill={fill}
        stroke="#14163A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
