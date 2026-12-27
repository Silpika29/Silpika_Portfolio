import type { SignalSticker } from '../content';

/**
 * Original flat sticker-style SVG illustrations for the "First Signal" night study desk.
 */

export function NightWindowSvg({ className = 'w-32 h-36' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 160" fill="none" className={className} aria-hidden="true">
      {/* Soft marigold wall glow frame */}
      <rect x="8" y="8" width="124" height="140" rx="20" fill="#14163A" stroke="#FFF4DC" strokeWidth="4" />
      {/* Window glass sky */}
      <rect x="16" y="16" width="108" height="124" rx="14" fill="#14163A" />
      {/* Subtle night teal glow band */}
      <rect x="16" y="92" width="108" height="48" rx="10" fill="#2EC4B6" fillOpacity="0.16" />
      {/* Cute crescent moon */}
      <path
        d="M84 36a20 20 0 1 0 18 28 15 15 0 1 1-18-28Z"
        fill="#FFB627"
        stroke="#FFF4DC"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Twinkling stars */}
      <path
        d="M42 40l1.8 5.2L49 47l-5.2 1.8L42 54l-1.8-5.2L35 47l5.2-1.8L42 40Z"
        fill="#FFF4DC"
        className="hero-star-twinkle"
      />
      <circle cx="58" cy="72" r="2.8" fill="#2EC4B6" className="hero-star-twinkle" style={{ animationDelay: '1.1s' }} />
      <circle cx="34" cy="86" r="2.2" fill="#FFB627" className="hero-star-twinkle" style={{ animationDelay: '0.6s' }} />
      <circle cx="98" cy="88" r="2.5" fill="#FFF4DC" className="hero-star-twinkle" style={{ animationDelay: '1.9s' }} />
      {/* Window panes */}
      <path d="M70 16v124M16 78h108" stroke="#FFF4DC" strokeWidth="3.5" />
      {/* Windowsill */}
      <rect x="2" y="140" width="136" height="14" rx="6" fill="#FFB627" stroke="#14163A" strokeWidth="3.5" />
    </svg>
  );
}

export function DeskLampSvg({ className = 'w-32 h-40' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 180" fill="none" className={className} aria-hidden="true">
      {/* Warm light cone falling across the desk */}
      <path
        d="M78 60L128 178H46L60 60Z"
        fill="#FFB627"
        fillOpacity="0.16"
      />
      {/* Arm & joints */}
      <path
        d="M36 164L26 98l44-40"
        stroke="#14163A"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M36 164L26 98l44-40"
        stroke="#FFF4DC"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="26" cy="98" r="7" fill="#FF5D5D" stroke="#14163A" strokeWidth="3" />
      {/* Lamp shade */}
      <path
        d="M52 46l34-18 14 28-36 14L52 46Z"
        fill="#FFB627"
        stroke="#14163A"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Glowing bulb peeking out */}
      <circle cx="80" cy="64" r="7.5" fill="#FFF4DC" stroke="#14163A" strokeWidth="2.8" />
      {/* Lamp base */}
      <rect
        x="16"
        y="156"
        width="44"
        height="14"
        rx="7"
        fill="#FF5D5D"
        stroke="#14163A"
        strokeWidth="3.5"
      />
    </svg>
  );
}

export function SteamingMugSvg({ className = 'w-16 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 86" fill="none" className={className} aria-hidden="true">
      {/* Rising cozy steam */}
      <g className="desk-steam">
        <path
          d="M24 28c-4-6 4-10 0-16"
          stroke="#FFF4DC"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M36 25c-4-6 4-10 0-16"
          stroke="#FFB627"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>
      {/* Handle */}
      <path
        d="M50 42h6a8 8 0 0 1 0 16h-6"
        stroke="#14163A"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M50 42h6a8 8 0 0 1 0 16h-6"
        stroke="#FFF4DC"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Mug body */}
      <path
        d="M14 34h36v28a10 10 0 0 1-10 10H24a10 10 0 0 1-10-10V34Z"
        fill="#FFF4DC"
        stroke="#14163A"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Coral stripe */}
      <rect x="16" y="47" width="32" height="9" fill="#FF5D5D" />
      <path d="M14 47h36M14 56h36" stroke="#14163A" strokeWidth="2.6" />
      {/* Tiny sparkle on mug */}
      <circle cx="24" cy="40" r="2.2" fill="#2EC4B6" />
    </svg>
  );
}

export function PenCupSvg({ className = 'w-14 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 88" fill="none" className={className} aria-hidden="true">
      {/* Pencil */}
      <path
        d="M22 44V14l4.5-8L31 14v30"
        fill="#FFB627"
        stroke="#14163A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Coral highlighter */}
      <rect
        x="34"
        y="18"
        width="10"
        height="30"
        rx="2"
        transform="rotate(9 34 18)"
        fill="#FF5D5D"
        stroke="#14163A"
        strokeWidth="3"
      />
      {/* Cream ruler */}
      <rect
        x="11"
        y="22"
        width="9"
        height="28"
        rx="2"
        transform="rotate(-10 11 22)"
        fill="#FFF4DC"
        stroke="#14163A"
        strokeWidth="3"
      />
      {/* Teal cup */}
      <path
        d="M12 42h40l-4 36H16l-4-36Z"
        fill="#2EC4B6"
        stroke="#14163A"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path d="M15 54h34" stroke="#14163A" strokeWidth="2.6" />
    </svg>
  );
}

export function MiniPlantSvg({ className = 'w-16 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 86" fill="none" className={className} aria-hidden="true">
      {/* Leaves */}
      <path
        d="M36 46C18 44 10 28 16 14c14 2 22 14 20 32Z"
        fill="#2EC4B6"
        stroke="#14163A"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <path
        d="M36 46c18-2 26-18 20-32-14 2-22 14-20 32Z"
        fill="#2EC4B6"
        stroke="#14163A"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <path
        d="M36 46c-8-14-4-28 0-38 4 10 8 24 0 38Z"
        fill="#FFB627"
        stroke="#14163A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Terracotta-coral pot */}
      <path
        d="M18 48h36l-5 28H23l-5-28Z"
        fill="#FF5D5D"
        stroke="#14163A"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <rect
        x="14"
        y="44"
        width="44"
        height="10"
        rx="4"
        fill="#FFF4DC"
        stroke="#14163A"
        strokeWidth="3.4"
      />
    </svg>
  );
}

export function StickerIconSvg({
  icon,
  className = 'w-5 h-5',
}: {
  icon: SignalSticker['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'spark':
      return (
        <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <path
            d="M14 2l3 9 9 3-9 3-3 9-3-9-9-3 9-3 3-9Z"
            fill="#FFF4DC"
            stroke="#14163A"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'chip':
      return (
        <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <rect x="7" y="7" width="14" height="14" rx="3" fill="#FFF4DC" stroke="#14163A" strokeWidth="2.4" />
          <path d="M11 3v4M17 3v4M11 21v4M17 21v4M3 11h4M3 17h4M21 11h4M21 17h4" stroke="#14163A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="14" cy="14" r="2.6" fill="#2EC4B6" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <path d="M14 3c4 4 6 9 6 14v3H8v-3c0-5 2-10 6-14Z" fill="#FFF4DC" stroke="#14163A" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="14" cy="14" r="2.5" fill="#FF5D5D" />
          <path d="M11 20l3 5 3-5" fill="#FFB627" stroke="#14163A" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <path
            d="M14 3l3.2 6.8L25 11l-5.5 5.2 1.3 7.6L14 20.1 7.2 23.8l1.3-7.6L3 11l7.8-1.2L14 3Z"
            fill="#FFB627"
            stroke="#14163A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'orbit':
      return (
        <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <ellipse cx="14" cy="14" rx="11" ry="4.5" transform="rotate(-20 14 14)" stroke="#14163A" strokeWidth="2.2" />
          <circle cx="14" cy="14" r="5" fill="#FF5D5D" stroke="#14163A" strokeWidth="2.2" />
        </svg>
      );
    case 'wave':
      return (
        <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <path
            d="M3 16c3-7 6 7 9 0s6-7 9 0 4-3 4-3"
            stroke="#14163A"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="7" r="2.8" fill="#FFB627" stroke="#14163A" strokeWidth="2" />
        </svg>
      );
  }
}
