import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface BaDataRow {
  id: number;
  bookingId: string;
  route: string;
  leadTimeLabel: string;
  ratingLabel: string;
  /** Numeric plotting coordinates for the SVG chart */
  xPct: number;
  yVal: number;
  bad: boolean;
  reason?: string;
}

const BA_SAMPLE_ROWS: BaDataRow[] = [
  {
    id: 0,
    bookingId: '#101',
    route: 'LHR–MAA',
    leadTimeLabel: '18 d',
    ratingLabel: '4.5 / 5',
    xPct: 12,
    yVal: 146,
    bad: false,
  },
  {
    id: 1,
    bookingId: '#102',
    route: 'LHR–HYD',
    leadTimeLabel: '−9 d',
    ratingLabel: '4.0 / 5',
    xPct: 24,
    yVal: 204,
    bad: true,
    reason: 'Removed negative lead time (−9 days is impossible before departure).',
  },
  {
    id: 2,
    bookingId: '#103',
    route: 'LHR–BLR',
    leadTimeLabel: '24 d',
    ratingLabel: '4.2 / 5',
    xPct: 36,
    yVal: 128,
    bad: false,
  },
  {
    id: 3,
    bookingId: '#104',
    route: 'LHR–MAA',
    leadTimeLabel: '21 d',
    ratingLabel: '9.8 / 5',
    xPct: 48,
    yVal: 32,
    bad: true,
    reason: 'Removed out-of-range rating (9.8 exceeds the 1–5 scale).',
  },
  {
    id: 4,
    bookingId: '#105',
    route: 'LHR–DEL',
    leadTimeLabel: '12 d',
    ratingLabel: '3.9 / 5',
    xPct: 60,
    yVal: 108,
    bad: false,
  },
  {
    id: 5,
    bookingId: '#106',
    route: '—',
    leadTimeLabel: 'NULL',
    ratingLabel: '—',
    xPct: 72,
    yVal: 196,
    bad: true,
    reason: 'Removed incomplete row (missing route, lead time, and rating).',
  },
  {
    id: 6,
    bookingId: '#107',
    route: 'LHR–BOM',
    leadTimeLabel: '30 d',
    ratingLabel: '4.7 / 5',
    xPct: 84,
    yVal: 86,
    bad: false,
  },
  {
    id: 7,
    bookingId: '#108',
    route: 'LHR–BLR',
    leadTimeLabel: '24 d',
    ratingLabel: '4.2 / 5',
    xPct: 92,
    yVal: 144,
    bad: true,
    reason: 'Removed exact duplicate of #103 (LHR–BLR, 24 d, 4.2 / 5).',
  },
];

interface BaDataCleanModalProps {
  open: boolean;
  onClose: () => void;
}

export function BaDataCleanModal({ open, onClose }: BaDataCleanModalProps) {
  const [removedIds, setRemovedIds] = useState<number[]>([]);
  const [shakeId, setShakeId] = useState<number | null>(null);
  const [tone, setTone] = useState<'neutral' | 'ok' | 'bad'>('neutral');
  const [feedback, setFeedback] = useState(
    'Spot and remove the 4 bad rows to sharpen the trend chart.',
  );

  const removedCount = removedIds.length;
  const won = removedCount === 4;
  // Remaining visible rows determine chart sharpness & blur
  const remainingRows = BA_SAMPLE_ROWS.filter((r) => !removedIds.includes(r.id));
  const chartBlurPx = Math.max(0, (4 - removedCount) * 0.85);
  const clarityPct = Math.round(20 + removedCount * 20);
  const polylinePts = remainingRows.map((r) => `${r.xPct * 3.8 + 16},${r.yVal}`).join(' ');

  const handlePickRow = (row: BaDataRow) => {
    if (removedIds.includes(row.id)) return;
    if (row.bad) {
      const next = [...removedIds, row.id];
      setRemovedIds(next);
      setTone('ok');
      setFeedback(
        next.length === 4
          ? `${row.reason} All 4 bad rows removed — chart is crisp and ready for EDA.`
          : row.reason ?? 'Bad row removed.',
      );
    } else {
      setShakeId(row.id);
      window.setTimeout(() => setShakeId(null), 260);
      setTone('bad');
      setFeedback(`${row.bookingId} is valid — keep it in the dataset.`);
    }
  };

  const handleReplay = () => {
    setRemovedIds([]);
    setShakeId(null);
    setTone('neutral');
    setFeedback('Spot and remove the 4 bad rows to sharpen the trend chart.');
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= 8) {
        const target = BA_SAMPLE_ROWS[num - 1];
        if (target && !removedIds.includes(target.id)) {
          handlePickRow(target);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ba-modal-title"
          data-ba-modal
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#15110F]/82 p-0 sm:p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-[1000px] border-0 sm:border-2 border-[#EFE6D2]/30 bg-[#1B1613] text-[#EFE6D2] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <header className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#EFE6D2]/15 bg-[#15110F]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="poster-eyebrow text-[11px] sm:text-[12px] text-[#F7C843]">
                    British Airways · Forage · Dec 2024
                  </span>
                  <span
                    data-ba-illustrative-label
                    className="inline-block px-2 py-0.5 border border-[#E8862E]/70 bg-[#E8862E]/15 text-[#F7C843] poster-body text-[11px] font-bold uppercase tracking-wider"
                  >
                    Illustrative data
                  </span>
                </div>
                <h2
                  id="ba-modal-title"
                  className="poster-display text-[26px] sm:text-[36px] leading-none m-0 text-[#EFE6D2]"
                >
                  Clean the data
                </h2>
              </div>

              <button
                type="button"
                data-ba-close
                onClick={onClose}
                className="shrink-0 min-h-[44px] sm:min-h-[48px] px-4 border border-[#EFE6D2]/35 bg-[#1B1613] text-[#EFE6D2] hover:border-[#F7C843] poster-body text-[14px] font-semibold cursor-pointer"
              >
                Close (Esc)
              </button>
            </header>

            {/* Body: 8 table rows beside live sharpening chart */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 flex flex-col gap-3.5">
              {/* Status bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] sm:text-[15px] poster-body">
                <p
                  data-ba-feedback
                  className={`m-0 font-medium ${
                    tone === 'ok'
                      ? 'text-[#6FE0C4]'
                      : tone === 'bad'
                        ? 'text-[#F7C843]'
                        : 'text-[#EFE6D2]/90'
                  }`}
                >
                  {feedback}
                </p>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    data-ba-score
                    className="font-bold text-[#F7C843] tabular-nums"
                  >
                    Bad rows removed: {removedCount} / 4
                  </span>
                  <span className="text-[#3E8C84] font-semibold tabular-nums">
                    Clarity: {clarityPct}%
                  </span>
                </div>
              </div>

              {/* Grid: Table (left on desktop) + Chart (right on desktop) */}
              <div className="grid grid-cols-1 lg:grid-cols-[1.18fr_0.82fr] gap-4 items-stretch">
                {/* 8 interactive rows (5-col table on desktop, crisp stacked cards on 375px phone) */}
                <div className="border border-[#EFE6D2]/20 bg-[#15110F] flex flex-col overflow-hidden">
                  <div className="hidden sm:grid sm:grid-cols-[84px_1fr_76px_78px_78px] gap-2 px-3 py-2 bg-[#231D19] border-b border-[#EFE6D2]/15 text-[12px] uppercase tracking-wider text-[#EFE6D2]/65 poster-body font-bold">
                    <span>Row</span>
                    <span>Route</span>
                    <span>Lead</span>
                    <span>Rating</span>
                    <span className="text-right">Action</span>
                  </div>
                  <div className="divide-y divide-[#EFE6D2]/10">
                    {BA_SAMPLE_ROWS.map((row, idx) => {
                      const isRemoved = removedIds.includes(row.id);
                      const isShaking = shakeId === row.id;
                      return (
                        <button
                          key={row.id}
                          type="button"
                          disabled={isRemoved}
                          data-ba-row={row.bookingId}
                          data-ba-bad={row.bad ? 'true' : 'false'}
                          onClick={() => handlePickRow(row)}
                          className={`w-full flex flex-col sm:grid sm:grid-cols-[84px_1fr_76px_78px_78px] gap-1 sm:gap-2 sm:items-center px-3 py-2.5 sm:py-0 sm:min-h-[48px] text-left poster-body text-[14px] sm:text-[15px] transition-all cursor-pointer ${
                            isRemoved
                              ? 'bg-[#3E8C84]/12 text-[#EFE6D2]/35 line-through cursor-default'
                              : isShaking
                                ? 'bg-[#E8862E]/25 text-[#EFE6D2] -translate-x-1'
                                : 'bg-transparent text-[#EFE6D2] hover:bg-[#EFE6D2]/8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F7C843]'
                          }`}
                        >
                          {/* Mobile top row: ID + Route + Action */}
                          <div className="flex items-center justify-between gap-2 sm:contents">
                            <span className="font-mono text-[13px] text-[#F7C843]/90 whitespace-nowrap">
                              {idx + 1}. {row.bookingId}
                            </span>
                            <span className="font-semibold text-[#EFE6D2] sm:font-medium whitespace-nowrap">
                              {row.route}
                            </span>
                            <span className="hidden sm:inline tabular-nums whitespace-nowrap">
                              {row.leadTimeLabel}
                            </span>
                            <span className="hidden sm:inline tabular-nums whitespace-nowrap">
                              {row.ratingLabel}
                            </span>
                            <span className="text-right text-[12px] font-bold uppercase tracking-wide whitespace-nowrap">
                              {isRemoved ? (
                                <span className="text-[#6FE0C4]">Dropped</span>
                              ) : (
                                <span className="text-[#E8862E]">Remove</span>
                              )}
                            </span>
                          </div>
                          {/* Mobile second row: Lead + Rating */}
                          <div className="flex items-center gap-4 text-[13px] text-[#EFE6D2]/80 sm:hidden">
                            <span className="tabular-nums">Lead: <strong className="text-[#EFE6D2]">{row.leadTimeLabel}</strong></span>
                            <span className="tabular-nums">Rating: <strong className="text-[#EFE6D2]">{row.ratingLabel}</strong></span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live SVG trend chart that sharpens as bad rows are removed */}
                <div className="border border-[#EFE6D2]/20 bg-[#15110F] p-3.5 sm:p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="poster-eyebrow text-[11px] sm:text-[12px] text-[#EFE6D2]/75">
                      Booking trend signal
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider border ${
                        won
                          ? 'border-[#3E8C84] bg-[#3E8C84]/25 text-[#6FE0C4]'
                          : 'border-[#E0452F]/70 bg-[#E0452F]/18 text-[#F59A8B]'
                      }`}
                    >
                      {won ? 'Sharp · EDA ready' : 'Noisy'}
                    </span>
                  </div>

                  <div className="relative w-full aspect-[4/2.6] bg-[#100D0B] border border-[#EFE6D2]/10 overflow-hidden">
                    <svg
                      viewBox="0 0 400 240"
                      className="w-full h-full transition-all duration-300"
                      style={{ filter: `blur(${chartBlurPx.toFixed(2)}px)` }}
                      aria-label="Booking trend chart sharpening as bad rows are removed"
                    >
                      {/* Horizontal guide lines */}
                      {[45, 95, 145, 195].map((gy) => (
                        <line
                          key={gy}
                          x1={16}
                          y1={gy}
                          x2={384}
                          y2={gy}
                          stroke="rgba(239,230,210,0.11)"
                          strokeWidth={1}
                        />
                      ))}
                      {/* Axis baseline */}
                      <line x1={16} y1={212} x2={384} y2={212} stroke="rgba(239,230,210,0.35)" strokeWidth={1.5} />

                      {/* Main polyline across remaining rows */}
                      <polyline
                        fill="none"
                        stroke={won ? '#3E8C84' : '#E8862E'}
                        strokeWidth={won ? 4.5 : 3}
                        strokeDasharray={won ? 'none' : '8 5'}
                        points={polylinePts}
                      />

                      {/* Plotted points */}
                      {remainingRows.map((row) => (
                        <g key={row.id}>
                          {row.bad && (
                            <circle
                              cx={row.xPct * 3.8 + 16}
                              cy={row.yVal}
                              r={12}
                              fill="rgba(224,69,47,0.22)"
                              stroke="#E0452F"
                              strokeWidth={2}
                            />
                          )}
                          <circle
                            cx={row.xPct * 3.8 + 16}
                            cy={row.yVal}
                            r={won ? 6.5 : 5.5}
                            fill={row.bad ? '#E0452F' : '#F7C843'}
                          />
                          <text
                            x={row.xPct * 3.8 + 16}
                            y={row.yVal - 11}
                            textAnchor="middle"
                            fontSize={10}
                            fill="#EFE6D2"
                            opacity={0.85}
                          >
                            {row.bookingId}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>

                  <p className="m-0 poster-body text-[13px] leading-snug text-[#EFE6D2]/75">
                    {won
                      ? 'Only the 4 valid rows remain. Outliers, missing values, and duplicates are gone — mirroring the Python/Pandas cleaning step.'
                      : 'Tip: Use keys 1–8 or tap a row. Red rings indicate distortion pulled by uncleaned rows.'}
                  </p>
                </div>
              </div>

              {/* End card / Actions */}
              {won ? (
                <div
                  data-ba-win-card
                  className="flex flex-wrap items-center justify-between gap-3 border-2 border-[#3E8C84] bg-[#3E8C84]/15 px-4 py-3"
                >
                  <p className="m-0 poster-body text-[16px] font-semibold text-[#EFE6D2]">
                    Clean dataset ready for exploratory analysis (4/4 bad rows removed).
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      data-ba-replay
                      onClick={handleReplay}
                      className="poster-btn-primary min-h-[52px] px-5 text-[14px]"
                    >
                      Replay
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="poster-btn-secondary min-h-[52px] px-5 text-[14px]"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleReplay}
                    className="poster-btn-secondary min-h-[44px] px-4 text-[13px]"
                  >
                    Reset rows
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
