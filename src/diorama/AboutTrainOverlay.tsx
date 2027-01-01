import { useState } from 'react';
import { ABOUT_TRAIN_CARDS, type AboutCardId } from './aboutTrainData';
import { ABOUT_GALLERY_PHOTOS } from './aboutPhotosData';
import type { DioramaChapterId } from './chapters';

interface AboutTrainOverlayProps {
  visible: boolean;
  fedCards: AboutCardId[];
  onFeedCard: (id: AboutCardId) => void;
  onReadAll: () => void;
  onReset: () => void;
  onOpenPhoto: (id: number) => void;
  onJumpToChapter: (id: DioramaChapterId) => void;
}

export function AboutTrainOverlay({
  visible,
  fedCards,
  onFeedCard,
  onReadAll,
  onReset,
  onOpenPhoto,
  onJumpToChapter,
}: AboutTrainOverlayProps) {
  const [dragOver, setDragOver] = useState(false);
  const count = fedCards.length;
  const complete = count >= 5;
  const btnPtr = visible ? 'pointer-events-auto' : 'pointer-events-none';

  return (
    <div className={`flex flex-col gap-1.5 sm:gap-2 ${visible ? 'pointer-events-auto' : 'pointer-events-none'}`} data-about-train-panel>
      <div>
        <p className="poster-eyebrow text-[10px] sm:text-[13px] text-[#F7C843] m-0 drop-shadow-[0_2px_6px_rgba(21,17,15,0.92)]">
          05 · Train a model called Silpika
        </p>
        <h2
          id="heading-about"
          className="poster-display text-[26px] sm:text-[clamp(44px,6.2vw,72px)] leading-[0.9] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.94)]"
        >
          About me
        </h2>
        <p className="mt-0.5 sm:mt-1 poster-body text-[11px] sm:text-[14px] text-[#EFE6D2]/88 m-0 leading-snug">
          Feed 5 cards — tap, drag, or press 1–5.
        </p>
      </div>

      {/* Story meter (0/5 to 5/5) */}
      <div className="bg-[#1B1613]/92 border border-[#EFE6D2]/22 px-2.5 py-2 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="poster-eyebrow text-[10px] sm:text-[11px] text-[#F7C843]">
            Story meter · <span data-about-meter>{count}/5</span>
          </span>
          <span className="poster-body text-[10px] text-[#EFE6D2]/60">
            Not a real accuracy score
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {ABOUT_TRAIN_CARDS.map((card, i) => {
            const filled = i < count;
            return (
              <div
                key={card.id}
                style={{
                  backgroundColor: filled ? card.color : 'rgba(239,230,210,0.12)',
                }}
                className="h-2 transition-colors duration-300"
              />
            );
          })}
        </div>
      </div>

      {/* Drop zone + 5 draggable/tappable data cards tray */}
      <div
        data-about-dropzone
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const id = e.dataTransfer.getData('text/plain') as AboutCardId;
          if (id && ABOUT_TRAIN_CARDS.some((c) => c.id === id)) {
            onFeedCard(id);
          }
        }}
        className={`flex flex-wrap gap-1.5 border p-1.5 transition-colors ${
          dragOver
            ? 'border-[#F7C843] bg-[#F7C843]/15'
            : 'border-[#EFE6D2]/18 bg-[#15110F]/72'
        }`}
        aria-label="Data cards tray"
      >
        {ABOUT_TRAIN_CARDS.map((card) => {
          const fed = fedCards.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              draggable={!fed}
              data-about-card={card.id}
              data-fed={fed ? 'true' : 'false'}
              disabled={fed}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', card.id);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onClick={() => onFeedCard(card.id)}
              style={{
                borderColor: fed ? `${card.color}66` : card.color,
              }}
              className={`${btnPtr} border px-2.5 py-1.5 poster-body text-[11.5px] sm:text-[12.5px] font-semibold flex items-center gap-1.5 transition-all ${
                fed
                  ? 'bg-[#1B1613]/60 text-[#EFE6D2]/50 line-through cursor-default'
                  : 'bg-[#1E1815]/95 text-[#EFE6D2] hover:bg-[#F7C843] hover:text-[#15110F] cursor-grab active:cursor-grabbing'
              }`}
            >
              <span
                style={{ backgroundColor: card.color }}
                className="inline-block w-2 h-2 rounded-full shrink-0"
                aria-hidden="true"
              />
              <span>
                {card.keyNum}. {card.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live profile card filling with the 5 approved lines */}
      {count > 0 && (
        <div
          data-about-profile-card
          role="status"
          className="bg-[#1B1613]/94 border border-[#F7C843]/45 px-2.5 sm:px-3 py-1.5 sm:py-2 flex flex-col gap-1 max-h-[82px] sm:max-h-[265px] overflow-y-auto"
        >
          {fedCards.map((id) => {
            const card = ABOUT_TRAIN_CARDS.find((c) => c.id === id);
            if (!card) return null;
            return (
              <p
                key={card.id}
                data-about-line={card.id}
                className="poster-body text-[11.5px] sm:text-[12.5px] leading-snug text-[#EFE6D2]/92 m-0 flex items-start gap-2"
              >
                <span
                  style={{ color: card.color }}
                  className="font-bold shrink-0"
                  aria-hidden="true"
                >
                  ▸
                </span>
                <span>{card.line}</span>
              </p>
            );
          })}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-0.5">
        {complete ? (
          <>
            <button
              type="button"
              data-about-see-projects
              onClick={() => onJumpToChapter('projects')}
              className={`${btnPtr} poster-btn-primary min-h-[38px] sm:min-h-[44px] px-3.5 text-[12px] sm:text-[13px]`}
            >
              See my projects
            </button>
            <button
              type="button"
              data-about-contact-btn
              onClick={() => onJumpToChapter('contact')}
              className={`${btnPtr} poster-btn-secondary min-h-[38px] sm:min-h-[44px] px-3.5 text-[12px] sm:text-[13px]`}
              style={{ backgroundColor: 'rgba(21,17,15,0.92)' }}
            >
              Contact
            </button>
            <button
              type="button"
              data-about-reset-btn
              onClick={onReset}
              className={`${btnPtr} border border-[#EFE6D2]/35 bg-[#15110F]/88 hover:border-[#F7C843] text-[#EFE6D2] px-2.5 min-h-[38px] sm:min-h-[44px] poster-body text-[11.5px] sm:text-[12.5px] font-semibold cursor-pointer`}
            >
              Train again
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              data-about-read-all
              onClick={onReadAll}
              className={`${btnPtr} poster-btn-primary min-h-[38px] sm:min-h-[44px] px-3.5 text-[12px] sm:text-[13px]`}
            >
              Read it all
            </button>
            {count > 0 && (
              <button
                type="button"
                data-about-reset-btn
                onClick={onReset}
                className={`${btnPtr} border border-[#EFE6D2]/35 bg-[#15110F]/88 hover:border-[#F7C843] text-[#EFE6D2] px-2.5 min-h-[38px] sm:min-h-[44px] poster-body text-[11.5px] sm:text-[12.5px] font-semibold cursor-pointer`}
              >
                Train again
              </button>
            )}
          </>
        )}
      </div>

      {/* Swipeable photo strip (375px) & keyboard-accessible gallery row (desktop) */}
      <div className="pt-0.5" aria-label="Gallery photos">
        <div
          data-about-photo-strip
          className="flex gap-1.5 overflow-x-auto snap-x snap-mandatory pb-1 scrollbar-thin"
        >
          {ABOUT_GALLERY_PHOTOS.map((photo) => (
            <button
              key={photo.id}
              type="button"
              data-about-strip-btn={photo.id}
              onClick={() => onOpenPhoto(photo.id)}
              aria-label={`Open photo: ${photo.caption}`}
              className={`${btnPtr} shrink-0 snap-start border border-[#EFE6D2]/30 hover:border-[#F7C843] bg-[#1B1613] p-0.5 cursor-pointer flex flex-col items-center focus:outline-none focus:ring-2 focus:ring-[#F7C843]`}
            >
              <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                className="w-11 h-11 sm:w-8 sm:h-8 object-cover block"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
