import { useState } from 'react';
import {
  BIKE_COLORS,
  HELMET_COLORS,
  OFF_DUTY_BADGES,
  type OffDutyStyle,
} from './offDutyData';

interface OffDutyOverlayProps {
  visible: boolean;
  style: OffDutyStyle;
  engineOn: boolean;
  reducedMotion: boolean;
  onStartRide: () => void;
  onToggleEngine: () => void;
  onHorn: () => void;
  onChangeBikeColor: (id: string) => void;
  onChangeHelmetColor: (id: string) => void;
}

export function OffDutyOverlay({
  visible,
  style,
  engineOn,
  reducedMotion,
  onStartRide,
  onToggleEngine,
  onHorn,
  onChangeBikeColor,
  onChangeHelmetColor,
}: OffDutyOverlayProps) {
  const [garageOpen, setGarageOpen] = useState(false);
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
          aria-expanded={garageOpen}
          onClick={() => {
            setShowLines(false);
            setGarageOpen((o) => !o);
          }}
          className={`${ptr} poster-btn-secondary min-h-[46px] sm:min-h-[60px] px-3.5 sm:px-4 text-[13px] sm:text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
          style={{ backgroundColor: garageOpen ? '#3E8C84' : 'rgba(21,17,15,0.92)' }}
        >
          Garage
        </button>
        <button
          type="button"
          data-offduty-just-show-btn
          onClick={() => {
            setGarageOpen(false);
            setShowLines((s) => !s);
          }}
          className={`${ptr} border border-[#EFE6D2]/40 bg-[#15110F]/90 hover:border-[#F7C843] text-[#EFE6D2] min-h-[46px] sm:min-h-[60px] px-3.5 sm:px-4 poster-body text-[13px] sm:text-[13.5px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
        >
          Just show me
        </button>
      </div>

      {/* GARAGE CUSTOMIZER DRAWER */}
      {garageOpen && (
        <div
          data-offduty-garage-panel
          className="border-2 border-[#3E8C84] bg-[#171311]/96 px-3.5 py-3 flex flex-col gap-2.5 shadow-xl"
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-garage-engine-btn
              onClick={onToggleEngine}
              style={{
                borderColor: engineOn ? '#46C93A' : '#EFE6D2',
                backgroundColor: engineOn ? '#46C93A' : 'rgba(21,17,15,0.9)',
                color: engineOn ? '#15110F' : '#EFE6D2',
              }}
              className="border-2 px-3.5 py-1.5 min-h-[44px] poster-body text-[13px] font-extrabold cursor-pointer"
            >
              {engineOn ? 'Engine on · Revving' : 'Start engine'}
            </button>
            <button
              type="button"
              data-garage-horn-btn
              onClick={onHorn}
              className="border border-[#F7C843] bg-[#F7C843]/15 hover:bg-[#F7C843] hover:text-[#15110F] text-[#F7C843] px-3.5 py-1.5 min-h-[44px] poster-body text-[13px] font-bold cursor-pointer"
            >
              Horn
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <span className="poster-eyebrow text-[10px] text-[#EFE6D2]/75">Bike colour (saved)</span>
            <div className="flex flex-wrap gap-2">
              {BIKE_COLORS.map((c) => {
                const active = style.bikeColorId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    data-garage-bike-color={c.id}
                    aria-pressed={active}
                    onClick={() => onChangeBikeColor(c.id)}
                    style={{
                      backgroundColor: c.hex,
                      borderColor: active ? '#EFE6D2' : 'rgba(21,17,15,0.6)',
                    }}
                    className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                      active ? 'scale-110 ring-2 ring-[#F7C843]' : ''
                    }`}
                    title={c.label}
                    aria-label={`Bike colour ${c.label}`}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="poster-eyebrow text-[10px] text-[#EFE6D2]/75">Helmet colour (saved)</span>
            <div className="flex flex-wrap gap-2">
              {HELMET_COLORS.map((c) => {
                const active = style.helmetColorId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    data-garage-helmet-color={c.id}
                    aria-pressed={active}
                    onClick={() => onChangeHelmetColor(c.id)}
                    style={{
                      backgroundColor: c.hex,
                      borderColor: active ? '#F7C843' : 'rgba(239,230,210,0.35)',
                    }}
                    className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                      active ? 'scale-110 ring-2 ring-[#F7C843]' : ''
                    }`}
                    title={c.label}
                    aria-label={`Helmet colour ${c.label}`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* JUST SHOW ME (all 5 verified lines visible at once without scrolling — auto-shown on reduced motion!) */}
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
    </div>
  );
}
