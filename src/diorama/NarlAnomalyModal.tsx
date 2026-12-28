import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface SensorPoint {
  id: number;
  time: string;
  label: string;
  yVal: number;
  xPct: number;
  anomaly: boolean;
  rule?: string;
}

const NARL_SAMPLE_POINTS: SensorPoint[] = [
  { id: 0, time: '00:00', label: 'Temp 27°C', yVal: 162, xPct: 5, anomaly: false },
  { id: 1, time: '01:30', label: 'RH 68%', yVal: 150, xPct: 11.5, anomaly: false },
  { id: 2, time: '03:00', label: 'RH 118%', yVal: 46, xPct: 18, anomaly: true, rule: 'Humidity above 100%' },
  { id: 3, time: '04:30', label: 'Wind 6 m/s', yVal: 154, xPct: 24.5, anomaly: false },
  { id: 4, time: '06:00', label: 'Temp 29°C', yVal: 146, xPct: 31, anomaly: false },
  { id: 5, time: '07:30', label: 'Temp 58°C', yVal: 38, xPct: 37.5, anomaly: true, rule: 'Temperature above 50°C' },
  { id: 6, time: '09:00', label: 'RH 62%', yVal: 156, xPct: 44, anomaly: false },
  { id: 7, time: '10:30', label: 'Wind 9 m/s', yVal: 148, xPct: 50.5, anomaly: false },
  { id: 8, time: '12:00', label: 'Wind -4 m/s', yVal: 196, xPct: 57, anomaly: true, rule: 'Negative wind speed' },
  { id: 9, time: '13:30', label: 'Temp 31°C', yVal: 142, xPct: 63.5, anomaly: false },
  { id: 10, time: '15:00', label: 'RH 59%', yVal: 152, xPct: 70, anomaly: false },
  { id: 11, time: '16:30', label: 'RH 112%', yVal: 54, xPct: 76.5, anomaly: true, rule: 'Humidity above 100%' },
  { id: 12, time: '18:00', label: 'Wind 7 m/s', yVal: 148, xPct: 83, anomaly: false },
  { id: 13, time: '19:30', label: 'Temp 26°C', yVal: 158, xPct: 89.5, anomaly: false },
  { id: 14, time: '21:00', label: 'Temp -18°C', yVal: 198, xPct: 95.5, anomaly: true, rule: 'Temperature below -10°C' },
];

const POLYLINE_PTS = NARL_SAMPLE_POINTS.map((pt) => `${pt.xPct * 6.2 + 12},${pt.yVal}`).join(' ');

interface NarlAnomalyModalProps {
  open: boolean;
  onClose: () => void;
}

export function NarlAnomalyModal({ open, onClose }: NarlAnomalyModalProps) {
  const [foundIds, setFoundIds] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('Tap or press Enter on the 5 odd sensor readings.');
  const [tone, setTone] = useState<'neutral' | 'ok' | 'bad'>('neutral');
  const [shakeId, setShakeId] = useState<number | null>(null);

  const won = foundIds.length === 5;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handlePick = (pt: SensorPoint) => {
    if (won) return;
    if (foundIds.includes(pt.id)) {
      setTone('ok');
      setFeedback(pt.rule ?? 'Already flagged.');
      return;
    }
    if (pt.anomaly) {
      const next = [...foundIds, pt.id];
      setFoundIds(next);
      setTone('ok');
      setFeedback(
        next.length === 5
          ? `${pt.rule} — all 5 anomalies spotted.`
          : `${pt.rule} (${pt.time})`,
      );
    } else {
      setShakeId(pt.id);
      window.setTimeout(() => setShakeId(null), 260);
      setTone('bad');
      setFeedback('Within range');
    }
  };

  const handleReplay = () => {
    setFoundIds([]);
    setTone('neutral');
    setFeedback('Tap or press Enter on the 5 odd sensor readings.');
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="narl-activity-title"
          data-narl-modal
          className="fixed inset-0 z-[110] flex items-center justify-center sm:p-6"
        >
          {/* Backdrop */}
          <motion.button
            type="button"
            aria-label="Close Spot the anomaly"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#0E0B0A]/80 border-0 cursor-pointer"
          />

          {/* Panel: 800x500 desktop, full screen 375px mobile */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full h-full sm:w-[800px] sm:h-[500px] bg-[#15110F] sm:border-2 border-[#E8862E] text-[#EFE6D2] flex flex-col justify-between p-5 sm:p-6 overflow-y-auto shadow-[0_24px_80px_rgba(0,0,0,0.72)]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#EFE6D2]/18 pb-3">
              <div>
                <span className="inline-block poster-body text-[12px] font-bold uppercase tracking-[0.14em] text-[#3E8C84] mb-0.5">
                  Sample data, rule-based
                </span>
                <h3
                  id="narl-activity-title"
                  className="poster-display text-[30px] sm:text-[34px] leading-none text-[#EFE6D2] m-0"
                >
                  Spot the anomaly
                </h3>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div
                  data-narl-modal-score
                  className="border border-[#F7C843] bg-[#1E1815] px-3 py-1 poster-display text-[22px] sm:text-[24px] leading-none text-[#F7C843]"
                >
                  {foundIds.length}/5
                </div>
                <button
                  type="button"
                  data-narl-modal-close
                  onClick={onClose}
                  aria-label="Close (Esc)"
                  className="border border-[#EFE6D2]/35 hover:border-[#F7C843] bg-[#1E1815] text-[#EFE6D2] hover:text-[#F7C843] px-3 py-1.5 poster-body text-[14px] font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Body: Line Chart OR End Card */}
            {won ? (
              <div
                data-narl-end-card
                className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-6"
              >
                <span className="border border-[#E0452F] bg-[#E0452F]/18 px-3 py-1 poster-body text-[14px] font-bold uppercase tracking-[0.14em] text-[#F7C843]">
                  5/5 Flagged
                </span>
                <h4 className="poster-display text-[34px] sm:text-[42px] leading-none text-[#EFE6D2] m-0">
                  All odd readings caught
                </h4>
                <p className="poster-body text-[16px] leading-[1.5] text-[#EFE6D2]/90 max-w-lg m-0">
                  At NARL, ISRO I built 18 FastAPI endpoints and a React 19 dashboard with
                  rule-based anomaly detection (144-row sample surface CSV), plus 25 pytest
                  tests and SHA-256 file integrity checks.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    data-narl-replay
                    onClick={handleReplay}
                    className="poster-btn-primary min-h-[48px] px-6 text-[15px]"
                  >
                    Replay
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="poster-btn-secondary min-h-[48px] px-6 text-[15px]"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col justify-center py-3">
                <svg
                  viewBox="0 0 640 225"
                  className="w-full h-[240px] sm:h-[290px] overflow-visible"
                  role="group"
                  aria-label="Sample atmospheric sensor readings line chart with 5 rule-based anomalies"
                >
                  {/* Safe band */}
                  <rect x="12" y="114" width="612" height="58" fill="#3E8C84" fillOpacity="0.18" />
                  <line x1="12" y1="114" x2="624" y2="114" stroke="#3E8C84" strokeOpacity="0.6" strokeDasharray="5 4" />
                  <line x1="12" y1="172" x2="624" y2="172" stroke="#3E8C84" strokeOpacity="0.6" strokeDasharray="5 4" />
                  <text x="616" y="106" textAnchor="end" fill="#3E8C84" fontSize="12" fontFamily="Karla, sans-serif">
                    Normal range
                  </text>

                  {/* Line */}
                  <motion.polyline
                    points={POLYLINE_PTS}
                    fill="none"
                    stroke="#EFE6D2"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  />

                  {/* Points */}
                  {NARL_SAMPLE_POINTS.map((pt) => {
                    const cx = pt.xPct * 6.2 + 12;
                    const isFound = foundIds.includes(pt.id);
                    const isShaking = shakeId === pt.id;
                    return (
                      <g
                        key={pt.id}
                        role="button"
                        tabIndex={0}
                        data-narl-modal-point={pt.id}
                        data-anomaly={pt.anomaly ? 'true' : 'false'}
                        aria-label={`${pt.time} ${pt.label}${isFound ? ' — flagged anomaly' : ''}`}
                        onClick={() => handlePick(pt)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handlePick(pt);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                        style={{
                          transform: isShaking ? 'translateX(5px)' : undefined,
                          transition: 'transform 90ms ease',
                        }}
                      >
                        {/* Large touch/click hit area */}
                        <circle cx={cx} cy={pt.yVal} r="20" fill="transparent" />
                        {isFound && (
                          <circle
                            cx={cx}
                            cy={pt.yVal}
                            r="15"
                            fill="#E0452F"
                            fillOpacity="0.24"
                            stroke="#E0452F"
                            strokeWidth="3.2"
                          />
                        )}
                        <circle
                          cx={cx}
                          cy={pt.yVal}
                          r={isFound ? 6.5 : 5.8}
                          fill={isFound ? '#E0452F' : '#F7C843'}
                          stroke="#15110F"
                          strokeWidth="2.2"
                        />
                        {isFound && (
                          <text
                            x={cx}
                            y={pt.yVal > 120 ? pt.yVal + 24 : pt.yVal - 20}
                            textAnchor="middle"
                            fill="#F7C843"
                            fontSize="11"
                            fontFamily="Karla, sans-serif"
                            fontWeight="700"
                          >
                            {pt.time}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}

            {/* Footer feedback + Replay */}
            {!won && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[#EFE6D2]/18">
                <p
                  data-narl-modal-feedback
                  aria-live="polite"
                  className={`poster-body text-[15px] font-semibold m-0 px-3 py-2 border bg-[#1E1815] flex-1 ${
                    tone === 'ok'
                      ? 'border-[#E0452F] text-[#F7C843]'
                      : tone === 'bad'
                        ? 'border-[#EFE6D2]/40 text-[#EFE6D2]'
                        : 'border-[#EFE6D2]/22 text-[#EFE6D2]/90'
                  }`}
                >
                  {feedback}
                </p>
                <button
                  type="button"
                  data-narl-replay
                  onClick={handleReplay}
                  className="poster-btn-secondary min-h-[44px] px-4 text-[14px] shrink-0"
                >
                  Replay
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
