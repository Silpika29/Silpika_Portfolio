import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ABOUT_GALLERY_PHOTOS } from './aboutPhotosData';

interface AboutPhotoLightboxProps {
  activePhotoId: number | null;
  onSelectPhoto: (id: number) => void;
  onClose: () => void;
}

export function AboutPhotoLightbox({
  activePhotoId,
  onSelectPhoto,
  onClose,
}: AboutPhotoLightboxProps) {
  const index = activePhotoId === null
    ? -1
    : ABOUT_GALLERY_PHOTOS.findIndex((p) => p.id === activePhotoId);
  const photo = index >= 0 ? ABOUT_GALLERY_PHOTOS[index] : null;

  useEffect(() => {
    if (!photo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = ABOUT_GALLERY_PHOTOS[(index + 1) % ABOUT_GALLERY_PHOTOS.length];
        onSelectPhoto(next.id);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = ABOUT_GALLERY_PHOTOS[(index - 1 + ABOUT_GALLERY_PHOTOS.length) % ABOUT_GALLERY_PHOTOS.length];
        onSelectPhoto(prev.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, onClose, onSelectPhoto, photo]);

  const goPrev = () => {
    if (index < 0) return;
    const prev = ABOUT_GALLERY_PHOTOS[(index - 1 + ABOUT_GALLERY_PHOTOS.length) % ABOUT_GALLERY_PHOTOS.length];
    onSelectPhoto(prev.id);
  };

  const goNext = () => {
    if (index < 0) return;
    const next = ABOUT_GALLERY_PHOTOS[(index + 1) % ABOUT_GALLERY_PHOTOS.length];
    onSelectPhoto(next.id);
  };

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={photo.caption}
          data-about-lightbox
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#15110F]/92 backdrop-blur-sm p-3 sm:p-6"
        >
          <div className="relative w-full max-w-[980px] bg-[#1D1714] border-2 border-[#F7C843]/70 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
            {/* Header bar */}
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[#EFE6D2]/18 bg-[#15110F]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="poster-eyebrow text-[11px] text-[#F7C843] shrink-0">
                  {photo.wall}
                </span>
                <span className="text-[#EFE6D2]/45 text-[12px]" aria-hidden="true">·</span>
                <span className="poster-body text-[12px] text-[#EFE6D2]/75 shrink-0" data-lightbox-counter>
                  {index + 1} / {ABOUT_GALLERY_PHOTOS.length}
                </span>
              </div>
              <button
                type="button"
                data-lightbox-close
                onClick={onClose}
                aria-label="Close photo viewer"
                className="border border-[#EFE6D2]/35 bg-transparent hover:bg-[#E0452F] hover:border-[#E0452F] text-[#EFE6D2] px-3 py-1 poster-body text-[13px] font-semibold cursor-pointer"
              >
                Close (Esc)
              </button>
            </div>

            {/* Uncropped photo stage */}
            <div className="flex-1 min-h-0 flex items-center justify-center bg-[#100D0B] p-2 sm:p-4 overflow-hidden">
              <img
                src={photo.src}
                alt={photo.alt}
                data-lightbox-img={photo.id}
                className="max-w-full max-h-[68vh] w-auto h-auto object-contain border border-[#EFE6D2]/20"
              />
            </div>

            {/* Caption + Prev/Next navigation */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 border-t border-[#EFE6D2]/18 bg-[#15110F]">
              <p
                data-lightbox-caption
                className="poster-body text-[15px] sm:text-[17px] font-semibold text-[#EFE6D2] m-0 leading-snug"
              >
                {photo.caption}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-lightbox-prev
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="border border-[#F7C843]/55 bg-[#1E1815] hover:bg-[#F7C843] hover:text-[#15110F] text-[#EFE6D2] px-4 min-h-[42px] poster-body text-[14px] font-semibold cursor-pointer"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  data-lightbox-next
                  onClick={goNext}
                  aria-label="Next photo"
                  className="border border-[#F7C843]/55 bg-[#1E1815] hover:bg-[#F7C843] hover:text-[#15110F] text-[#EFE6D2] px-4 min-h-[42px] poster-body text-[14px] font-semibold cursor-pointer"
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
