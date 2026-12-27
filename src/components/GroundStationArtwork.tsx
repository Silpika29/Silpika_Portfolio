/**
 * Original flat sticker-style SVG illustrations for "Ground Station":
 * radio dish badge, mini launch confirmation rocket, and panoramic Earth from orbit.
 */

export function GroundDishSvg({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
      <path d="M46 14c7 1 12 6 13 13" stroke="#FFB627" strokeWidth="3" strokeLinecap="round" className="hero-signal-wave" />
      <path d="M48 7c10 1.5 16 8 17 17" stroke="#2EC4B6" strokeWidth="2.8" strokeLinecap="round" className="hero-signal-wave" style={{ animationDelay: '0.45s' }} />
      <path d="M22 62l12-22 12 22H22Z" fill="#FFB627" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M16 62h38" stroke="#14163A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M15 26c6 16 20 22 34 13L30 19c-6-1.5-12 1-15 7Z" fill="#FFF4DC" stroke="#14163A" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M36 30l10-10" stroke="#14163A" strokeWidth="3" strokeLinecap="round" />
      <circle cx="47" cy="19" r="3.8" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.4" />
    </svg>
  );
}

export function SentRocketSvg({ className = 'w-16 h-24' }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 108" fill="none" className={className} aria-hidden="true">
      <g className="rocket-flame">
        <path
          d="M27 72h18l-4.8 25c-1.2 4.6-7.2 4.6-8.4 0L27 72Z"
          fill="#FFB627"
          stroke="#14163A"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M31.5 73h9l-2.5 14c-.6 2.1-3.4 2.1-4 0l-2.5-14Z" fill="#FF5D5D" />
      </g>
      <path d="M21 51L9 64c-1.4 1.4-.5 4 1.5 4.4L21 70V51Z" fill="#FF5D5D" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M51 51l12 13c1.4 1.4.5 4-1.5 4.4L51 70V51Z" fill="#FF5D5D" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M36 8c10.5 10 16 23.5 16 42v22H20V50c0-18.5 5.5-32 16-42Z" fill="#FFF4DC" stroke="#14163A" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M36 8c6.2 6 10.7 13.5 13.4 22H22.6C25.3 21.5 29.8 14 36 8Z" fill="#FF5D5D" stroke="#14163A" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="36" cy="46" r="8.5" fill="#2EC4B6" stroke="#14163A" strokeWidth="3" />
      <circle cx="33" cy="43" r="2.2" fill="#FFF4DC" />
    </svg>
  );
}

/**
 * Illustrated view of Earth curving gently below in deep space.
 * Uses only the 5 design tokens (night, cream, marigold, coral, teal).
 */
export function EarthFromOrbitSvg({ className = 'w-full h-auto block' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 310"
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden="true"
    >
      {/* Distant twinkling stars */}
      <circle cx="140" cy="68" r="4" fill="#FFF4DC" />
      <circle cx="290" cy="38" r="3" fill="#FFB627" />
      <circle cx="460" cy="84" r="3.5" fill="#2EC4B6" />
      <circle cx="960" cy="54" r="4" fill="#FFB627" />
      <circle cx="1140" cy="96" r="3" fill="#FFF4DC" />
      <circle cx="1290" cy="48" r="4.5" fill="#FF5D5D" />
      <path d="M620 42l2.6 7.4L630 52l-7.4 2.6L620 62l-2.6-7.4L610 52l7.4-2.6L620 42Z" fill="#FFB627" />
      <path d="M840 28l2 5.5L847.5 35.5l-5.5 2L840 43l-2-5.5L832.5 35.5l5.5-2L840 28Z" fill="#FFF4DC" />

      {/* Soft atmospheric glow halo hugging Earth's horizon */}
      <ellipse cx="720" cy="790" rx="1010" ry="675" fill="#2EC4B6" fillOpacity="0.22" />
      <ellipse cx="720" cy="790" rx="975" ry="648" fill="#FFF4DC" fillOpacity="0.2" />

      {/* Main Earth curvature */}
      <ellipse
        cx="720"
        cy="790"
        rx="950"
        ry="624"
        fill="#2EC4B6"
        stroke="#FFF4DC"
        strokeWidth="5"
      />

      {/* Hand-drawn stylized continents */}
      <path
        d="M280 250c40-36 128-44 176-18 32 18 22 48-26 62-66 20-182-14-150-44Z"
        fill="#FFB627"
        stroke="#14163A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M660 220c56-24 166-26 226 2 38 18 22 52-32 62-72 14-242-44-194-64Z"
        fill="#FFB627"
        stroke="#14163A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M1040 262c34-26 112-30 156-6 30 16 14 44-32 52-52 10-150-24-124-46Z"
        fill="#FFB627"
        stroke="#14163A"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Cute drifting cream cloud ribbons across Earth */}
      <path
        d="M180 294c48-22 108-18 156 0"
        stroke="#FFF4DC"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="M520 264c44-14 96-14 140 2"
        stroke="#FFF4DC"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M890 258c50-16 108-12 152 6"
        stroke="#FFF4DC"
        strokeWidth="11"
        strokeLinecap="round"
      />

      {/* Tiny dot satellite tracing above the horizon */}
      <g transform="translate(1030 108) rotate(-14)">
        <rect x="-24" y="-6" width="14" height="12" rx="2" fill="#2EC4B6" stroke="#14163A" strokeWidth="2.4" />
        <rect x="10" y="-6" width="14" height="12" rx="2" fill="#2EC4B6" stroke="#14163A" strokeWidth="2.4" />
        <rect x="-10" y="-8" width="20" height="16" rx="3" fill="#FFF4DC" stroke="#14163A" strokeWidth="2.4" />
        <circle cx="0" cy="0" r="3" fill="#FF5D5D" />
      </g>

      {/* Tiny orbit dashed arc */}
      <path
        d="M180 170 C480 62, 920 58, 1260 156"
        fill="none"
        stroke="#FFF4DC"
        strokeOpacity="0.28"
        strokeWidth="3"
        strokeDasharray="8 12"
        strokeLinecap="round"
      />
    </svg>
  );
}
