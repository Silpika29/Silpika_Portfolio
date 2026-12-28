/**
 * Rich full-plate engraved SVG illustrations for "Skills" (workbench) and "Off duty" cards.
 * Every card gets its own illustrated scene (no plain text cards or empty boxes).
 * Strictly flat spot inks: #0E0F1A, #EFE6D2, #E8862E, #3E8C84.
 */

export function WorkbenchRuleSvg({
  isOver = false,
  className = 'w-full h-10',
}: {
  isOver?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 360 36" fill="none" className={className} aria-hidden="true">
      <line x1="0" y1="34" x2="360" y2="34" stroke={isOver ? '#E8862E' : '#EFE6D2'} strokeOpacity={isOver ? 0.9 : 0.35} strokeWidth="1" />
      {Array.from({ length: 19 }, (_, i) => {
        const x = 10 + i * 19;
        const tall = i % 3 === 0;
        return (
          <line
            key={x}
            x1={x}
            y1={tall ? 20 : 26}
            x2={x}
            y2="34"
            stroke={isOver ? '#E8862E' : '#3E8C84'}
            strokeOpacity={tall ? 0.75 : 0.4}
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
}

/** Scene 1: Stargazing balcony & brass telescope */
export function HobbySceneStargazeSvg({ count = 0, className = 'w-full h-full' }: { count?: number; className?: string }) {
  const extraStars = Math.min(count, 6);
  return (
    <svg viewBox="0 0 320 200" fill="none" className={className} aria-hidden="true">
      <rect width="320" height="200" fill="#101520" />
      {/* Subtle circular lens vignette */}
      <circle cx="212" cy="70" r="56" stroke="#EFE6D2" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="3 7" />
      <path d="M222 46 a20 20 0 1 0 18 28 a15 15 0 1 1-18-28 Z" fill="#EFE6D2" fillOpacity="0.9" />
      {[
        [48, 36], [96, 62], [148, 34], [272, 54], [286, 108], [62, 108],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={i % 2 === 0 ? 1.5 : 1} fill="#EFE6D2" />
      ))}
      {/* Extra stars stamped on interaction */}
      {Array.from({ length: extraStars }, (_, i) => (
        <path
          key={`st-${i}`}
          d={`M${74 + i * 32} ${42 + (i % 2) * 34} l2 5 5 2 -5 2 -2 5 -2-5 -5-2 5-2 Z`}
          fill="#E8862E"
        />
      ))}
      {/* Distant ridges */}
      <path d="M0 164 Q80 128 164 148 T320 138 V200 H0 Z" fill="#0B1119" stroke="#3E8C84" strokeOpacity="0.35" strokeWidth="1" />
      {/* Telescope silhouette on tripod */}
      <path d="M126 176 L146 122 L166 176 M146 122 V176" stroke="#EFE6D2" strokeOpacity="0.85" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M114 114 L182 88 L188 102 L120 128 Z" fill="#172B30" stroke="#EFE6D2" strokeWidth="1.2" />
      <circle cx="192" cy="88" r="3" fill="#E8862E" />
      {/* Balcony rail */}
      <line x1="0" y1="178" x2="320" y2="178" stroke="#E8862E" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}

/** Scene 2: Analog music / turntable / vinyl record */
export function HobbySceneVinylSvg({ deg = 0, className = 'w-full h-full' }: { deg?: number; className?: string }) {
  return (
    <svg viewBox="0 0 320 200" fill="none" className={className} aria-hidden="true">
      <rect width="320" height="200" fill="#14161F" />
      {/* Plinth deck */}
      <rect x="34" y="28" width="252" height="148" fill="#0E0F1A" stroke="#EFE6D2" strokeOpacity="0.45" strokeWidth="1.2" />
      {/* Rotating vinyl disc */}
      <g transform={`translate(148 102) rotate(${deg})`} style={{ transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}>
        <circle cx="0" cy="0" r="58" fill="#152126" stroke="#EFE6D2" strokeOpacity="0.6" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="46" stroke="#EFE6D2" strokeOpacity="0.2" strokeWidth="0.9" />
        <circle cx="0" cy="0" r="34" stroke="#3E8C84" strokeOpacity="0.45" strokeWidth="0.9" strokeDasharray="6 6" />
        <circle cx="0" cy="0" r="20" fill="#E8862E" stroke="#EFE6D2" strokeWidth="1" />
        <circle cx="0" cy="0" r="4" fill="#0E0F1A" />
        <line x1="0" y1="-16" x2="0" y2="-8" stroke="#0E0F1A" strokeWidth="1.6" />
      </g>
      {/* Tonearm */}
      <circle cx="246" cy="54" r="10" fill="#172B30" stroke="#EFE6D2" strokeWidth="1.1" />
      <path d="M246 54 L222 118 L206 132" stroke="#EFE6D2" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="196" y="128" width="12" height="6" transform="rotate(-38 196 128)" fill="#E8862E" />
      {/* Volume ticks */}
      <line x1="234" y1="154" x2="268" y2="154" stroke="#3E8C84" strokeWidth="1.1" />
      <circle cx="256" cy="154" r="3.5" fill="#EFE6D2" />
    </svg>
  );
}

/** Scene 3: Winding hill road / lanterns lit on toggle */
export function HobbySceneTrailSvg({ lit = false, className = 'w-full h-full' }: { lit?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 320 200" fill="none" className={className} aria-hidden="true">
      <rect width="320" height="200" fill={lit ? '#191D26' : '#0E121B'} />
      {/* Moon/sun crest */}
      <circle cx="96" cy="56" r={lit ? 26 : 18} fill={lit ? '#E8862E' : '#EFE6D2'} fillOpacity={lit ? 0.3 : 0.14} />
      <circle cx="96" cy="56" r="14" stroke="#EFE6D2" strokeOpacity="0.65" strokeWidth="1.1" fill={lit ? '#E8862E' : 'none'} />
      {/* Far & near hill folds */}
      <path d="M0 130 Q72 86 154 114 T320 96 V200 H0 Z" fill="#142329" stroke="#3E8C84" strokeOpacity="0.45" strokeWidth="1" />
      <path d="M0 156 Q96 126 196 152 T320 134 V200 H0 Z" fill="#0B1018" stroke="#EFE6D2" strokeOpacity="0.35" strokeWidth="1" />
      {/* Winding hill trail */}
      <path
        d="M84 200 C138 172, 198 166, 152 146 C106 126, 178 122, 232 104"
        fill="none"
        stroke="#EFE6D2"
        strokeOpacity="0.55"
        strokeWidth="1.4"
        strokeDasharray="4 6"
      />
      {/* Trail lanterns */}
      {[
        [118, 182], [164, 162], [148, 144], [186, 126], [224, 108],
      ].map(([cx, cy], i) => (
        <g key={i}>
          {lit && <circle cx={cx} cy={cy} r="9" fill="#E8862E" fillOpacity="0.28" />}
          <circle cx={cx} cy={cy} r={lit ? 2.6 : 1.6} fill={lit ? '#E8862E' : '#EFE6D2'} fillOpacity={lit ? 1 : 0.45} />
        </g>
      ))}
    </svg>
  );
}
