import { useState } from 'react';
import { BIKE_MODEL_CREDIT, OFF_DUTY_BADGES } from './offDutyData';

interface OffDutyOverlayProps {
  visible: boolean;
  reducedMotion: boolean;
  onStartRide: () => void;
  onOpenGarage: () => void;
}

export function OffDutyOverlay({
  visible,
  reducedMotion,
  onStartRide,
  onOpenGarage,
}: OffDutyOverlayProps) {
  const [showLines, setShowLines] = useState(reducedMotion);
  const ptr = visible ? 'pointer-events-auto' : 'pointer-events-none';

  return (
    <div className={`flex flex-col gap-2 sm:gap-2.5 ${ptr}`} data-offduty-overlay aria-live="polite">
      <div>
        <p className="poster-eyebrow text-[11px] sm:text-[13px] text-[#F7C843] m-0">
          08 · Off duty · Roadside garage
        </p>
        <h2
          id="heading-off-duty"
          className="poster-display text-[42px] sm:text-[clamp(62px,8vw,100px)] leading-[0.88] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.94)]"
        >
          Off duty
        </h2>
        <p className="mt-1 sm:mt-2 poster-body text-[15px] sm:text-[20px] font-semibold text-[#EFE6D2]/90 m-0">
          Bikes are my favourite.
        </p>
      </div>

      {/* Primary action row */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-0.5">
        <button
          type="button"
          data-offduty-open-btn
          onClick={onStartRide}
          className={`${ptr} poster-btn-primary min-h-[46px] sm:min-h-[60px] px-4 sm:px-5 text-[14px] sm:text-[15px] font-extrabold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
        >
          Start ride
        </button>
        <button
          type="button"
          data-offduty-garage-btn
          onClick={onOpenGarage}
          className={`${ptr} poster-btn-secondary min-h-[46px] sm:min-h-[60px] px-3.5 sm:px-4 text-[13px] sm:text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
          style={{ backgroundColor: 'rgba(21,17,15,0.92)' }}
        >
          Garage
        </button>
        <button
          type="button"
          data-offduty-just-show-btn
          onClick={() => setShowLines((s) => !s)}
          className={`${ptr} border border-[#EFE6D2]/40 bg-[#15110F]/90 hover:border-[#F7C843] text-[#EFE6D2] min-h-[46px] sm:min-h-[60px] px-3.5 sm:px-4 poster-body text-[13px] sm:text-[13.5px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
        >
          Just show me
        </button>
      </div>

      {/* JUST SHOW ME (all 5 verified lines visible at once — auto-shown on reduced motion!) */}
      {showLines && (
        <div
          data-offduty-lines-panel
          className="border border-[#F7C843]/55 bg-[#171311]/96 px-3.5 py-2.5 flex flex-col gap-1.5 shadow-xl"
        >
          {OFF_DUTY_BADGES.map((b) => (
            <div key={b.id} className="border-l-2 border-[#E8862E] pl-2.5">
              <p className="poster-eyebrow text-[10px] text-[#F7C843] m-0 leading-tight">{b.label}</p>
              <p className="poster-body text-[12px] sm:text-[12.5px] text-[#EFE6D2]/92 m-0 leading-snug">
                {b.line}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Exact CC BY 4.0 credit line visible on the Off duty panel */}
      <p
        data-offduty-credit
        className="m-0 poster-body text-[10.5px] sm:text-[11px] text-[#EFE6D2]/58 leading-tight max-w-[380px]"
      >
        3D bike credit: {BIKE_MODEL_CREDIT}
      </p>
    </div>
  );
}
