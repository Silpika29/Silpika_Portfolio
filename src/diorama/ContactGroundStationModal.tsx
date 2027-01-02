import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE_CONTENT } from '../content';

interface ContactGroundStationModalProps {
  open: boolean;
  reducedMotion?: boolean;
  onClose: () => void;
  onTransmitStart: () => void;
  onPostcardSent: () => void;
  onRiseToOrbit: () => void;
}

type PurposeId = 'Job' | 'Internship' | 'Project idea' | 'Just hello';

const PURPOSES: Array<{ id: PurposeId; starter: string; blurb: string }> = [
  { id: 'Job', blurb: 'Full-time role or graduate opportunity', starter: "Hi Silpika, I'm reaching out about a role at " },
  { id: 'Internship', blurb: 'AI/ML or software internship', starter: "Hi Silpika, we'd love to discuss an internship opportunity for " },
  { id: 'Project idea', blurb: 'Collaborate or build something together', starter: "Hi Silpika, I have a project idea around " },
  { id: 'Just hello', blurb: 'Say hi, feedback, or chat about bikes & ML', starter: "Hi Silpika, I just explored your portfolio and wanted to say hello! " },
];

const STARTER_SET = new Set(PURPOSES.map((p) => p.starter));
const MAX_MESSAGE = 1000;

export function ContactGroundStationModal({
  open,
  reducedMotion = false,
  onClose,
  onTransmitStart,
  onPostcardSent,
  onRiseToOrbit,
}: ContactGroundStationModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [purpose, setPurpose] = useState<PurposeId>('Just hello');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [botField, setBotField] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'delivered' | 'failed'>('idle');
  const [statusDetail, setStatusDetail] = useState('');
  const [planeFlying, setPlaneFlying] = useState(false);

  const sendingRef = useRef(false);
  const openerFocusRef = useRef<HTMLElement | null>(null);

  // Restore focus to opener when closing
  useEffect(() => {
    if (open) {
      openerFocusRef.current = document.activeElement as HTMLElement | null;
    } else if (openerFocusRef.current) {
      openerFocusRef.current.focus?.();
      openerFocusRef.current = null;
    }
  }, [open]);

  // Escape closes cleanly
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

  const handlePickPurpose = (p: (typeof PURPOSES)[number]) => {
    setPurpose(p.id);
    // Add editable starter line ONLY if message is empty or still an untouched starter — NEVER overwrite typed text!
    setMessage((cur) => {
      if (!cur.trim() || STARTER_SET.has(cur)) return p.starter;
      return cur;
    });
  };

  const validateDetails = () => {
    const next: { name?: string; email?: string; message?: string } = {};
    if (!name.trim()) next.name = 'Please enter your name.';
    if (!email.trim()) {
      next.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!message.trim() || message.trim().length < 5) {
      next.message = 'Please write a short message (at least 5 characters).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNextToPreview = () => {
    if (validateDetails()) setStep(3);
  };

  const handleTransmit = async () => {
    // Strictly block double submits!
    if (sendingRef.current) return;
    if (!validateDetails()) {
      setStep(2);
      return;
    }
    // Honeypot silent ignore
    if (botField.trim()) return;

    sendingRef.current = true;
    setStatus('sending');
    setStatusDetail('');
    onTransmitStart(); // triggers dish turn + rising beam rings on the island right away!
    if (!reducedMotion) {
      setPlaneFlying(true);
      window.setTimeout(() => setPlaneFlying(false), 650);
    }

    try {
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          'form-name': SITE_CONTENT.groundStation.formName,
          'bot-field': botField,
          purpose,
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
        }).toString(),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      setStatus('delivered');
      setStatusDetail('Your signal reached Netlify Forms. Thank you for reaching out!');
      onPostcardSent();
    } catch {
      setStatus('failed');
      setStatusDetail(
        'Offline or form endpoint unavailable. On local dev, Netlify Forms is inactive until deployed. Your message is still safe below.',
      );
    } finally {
      sendingRef.current = false;
    }
  };

  const mailtoFallbackHref = `mailto:${SITE_CONTENT.contact.email}?subject=${encodeURIComponent(
    `[${purpose}] Signal from ${name.trim() || 'visitor'}`,
  )}&body=${encodeURIComponent(message.trim())}`;

  const resetAll = () => {
    setStep(1);
    setPurpose('Just hello');
    setName('');
    setEmail('');
    setMessage('');
    setErrors({});
    setStatus('idle');
    setStatusDetail('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
          data-contact-modal
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#15110F]/86 p-0 sm:p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-[720px] border-0 sm:border-2 border-[#EFE6D2]/30 bg-[#1B1613] text-[#EFE6D2] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <header className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#EFE6D2]/15 bg-[#15110F]">
              <div>
                <p className="poster-eyebrow text-[11px] text-[#F7C843] m-0 mb-0.5">
                  08 · Contact · Step {status === 'delivered' ? 'Done' : `${step} of 3`}
                </p>
                <h2
                  id="contact-modal-title"
                  className="poster-display text-[24px] sm:text-[32px] leading-none m-0 text-[#EFE6D2]"
                >
                  Send a signal
                </h2>
              </div>
              <button
                type="button"
                data-contact-close
                onClick={onClose}
                className="min-h-[44px] px-4 border border-[#EFE6D2]/35 bg-[#1B1613] text-[#EFE6D2] hover:border-[#F7C843] poster-body text-[14px] font-semibold cursor-pointer"
              >
                Close (Esc)
              </button>
            </header>

            {/* Paper plane fold animation (non-blocking, 0.6s after Transmit!) */}
            <AnimatePresence>
              {planeFlying && (
                <motion.div
                  aria-hidden="true"
                  data-paper-plane
                  initial={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 }}
                  animate={{ opacity: 0, scale: 0.35, x: 260, y: -190, rotate: -24 }}
                  transition={{ duration: 0.6, ease: 'easeIn' }}
                  className="pointer-events-none absolute left-1/2 top-1/2 z-40 -translate-x-1/2 -translate-y-1/2"
                >
                  <svg viewBox="0 0 80 56" className="w-20 h-14 drop-shadow-xl">
                    <polygon points="0,28 80,0 44,56 32,34" fill="#EFE6D2" stroke="#15110F" strokeWidth="2.5" />
                    <polygon points="32,34 80,0 44,56" fill="#F7C843" stroke="#15110F" strokeWidth="2" />
                  </svg>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 flex flex-col gap-4">
              {/* DELIVERED STATE (real HTTP 2xx only!) */}
              {status === 'delivered' ? (
                <div
                  data-contact-delivered
                  className="border-2 border-[#3E8C84] bg-[#3E8C84]/16 p-5 flex flex-col gap-3 text-center"
                >
                  <p className="poster-eyebrow text-[12px] text-[#6FE0C4] m-0">Signal confirmed</p>
                  <h3 className="poster-display text-[34px] m-0 text-[#EFE6D2]">Delivered</h3>
                  <p className="poster-body text-[15px] text-[#EFE6D2]/90 m-0">{statusDetail}</p>
                  <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onRiseToOrbit();
                      }}
                      className="poster-btn-primary min-h-[54px] px-5 text-[15px]"
                    >
                      Rise to orbit
                    </button>
                    <button
                      type="button"
                      onClick={resetAll}
                      className="poster-btn-secondary min-h-[54px] px-5 text-[15px]"
                    >
                      Send another
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* STEP 1: PURPOSE */}
                  {step === 1 && (
                    <div className="flex flex-col gap-3.5" data-contact-step="1">
                      <p className="poster-body text-[15px] text-[#EFE6D2]/85 m-0">
                        What brings you here? Pick one to add an editable starter line (never overwrites text you&apos;ve typed).
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {PURPOSES.map((p) => {
                          const active = purpose === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              data-contact-purpose={p.id}
                              aria-pressed={active}
                              onClick={() => handlePickPurpose(p)}
                              className={`text-left min-h-[68px] p-3.5 border-2 cursor-pointer transition-colors ${
                                active
                                  ? 'border-[#F7C843] bg-[#F7C843]/15 text-[#EFE6D2]'
                                  : 'border-[#EFE6D2]/22 bg-[#15110F] text-[#EFE6D2] hover:border-[#F7C843]/60'
                              }`}
                            >
                              <span className="block poster-display text-[22px] leading-none text-[#F7C843]">
                                {p.id}
                              </span>
                              <span className="block poster-body text-[13px] text-[#EFE6D2]/80 mt-1">
                                {p.blurb}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          data-contact-next-1
                          onClick={() => {
                            setMessage((cur) => {
                              if (cur.trim()) return cur;
                              return PURPOSES.find((p) => p.id === purpose)?.starter ?? '';
                            });
                            setStep(2);
                          }}
                          className="poster-btn-primary min-h-[54px] px-6 text-[15px] font-extrabold"
                        >
                          Continue →
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: DETAILS */}
                  {step === 2 && (
                    <div className="flex flex-col gap-3.5" data-contact-step="2">
                      {/* Hidden Netlify honeypot */}
                      <div className="hidden" aria-hidden="true">
                        <label>
                          Leave empty:
                          <input
                            type="text"
                            name="bot-field"
                            tabIndex={-1}
                            autoComplete="off"
                            value={botField}
                            onChange={(e) => setBotField(e.target.value)}
                          />
                        </label>
                      </div>

                      <label className="flex flex-col gap-1">
                        <span className="poster-body text-[14px] font-semibold text-[#EFE6D2]">
                          Your name
                        </span>
                        <input
                          type="text"
                          name="name"
                          data-contact-name
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                          }}
                          placeholder="Your name"
                          className="w-full min-h-[48px] px-3.5 bg-[#15110F] border border-[#EFE6D2]/30 text-[#EFE6D2] placeholder-[#EFE6D2]/35 poster-body text-[16px] focus:outline-none focus:border-[#F7C843]"
                        />
                        {errors.name && (
                          <span data-contact-err-name className="poster-body text-[13px] text-[#F59A8B]">
                            {errors.name}
                          </span>
                        )}
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="poster-body text-[14px] font-semibold text-[#EFE6D2]">
                          Email address
                        </span>
                        <input
                          type="email"
                          name="email"
                          data-contact-email
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                          }}
                          placeholder="you@example.com"
                          className="w-full min-h-[48px] px-3.5 bg-[#15110F] border border-[#EFE6D2]/30 text-[#EFE6D2] placeholder-[#EFE6D2]/35 poster-body text-[16px] focus:outline-none focus:border-[#F7C843]"
                        />
                        {errors.email && (
                          <span data-contact-err-email className="poster-body text-[13px] text-[#F59A8B]">
                            {errors.email}
                          </span>
                        )}
                      </label>

                      <label className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                          <span className="poster-body text-[14px] font-semibold text-[#EFE6D2]">
                            Message
                          </span>
                          <span
                            data-contact-counter
                            className="poster-body text-[12px] text-[#EFE6D2]/65 tabular-nums"
                          >
                            {message.length} / {MAX_MESSAGE}
                          </span>
                        </div>
                        <textarea
                          name="message"
                          data-contact-message
                          maxLength={MAX_MESSAGE}
                          rows={5}
                          value={message}
                          onChange={(e) => {
                            setMessage(e.target.value);
                            if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                          }}
                          placeholder="Write your message..."
                          className="w-full px-3.5 py-2.5 bg-[#15110F] border border-[#EFE6D2]/30 text-[#EFE6D2] placeholder-[#EFE6D2]/35 poster-body text-[16px] focus:outline-none focus:border-[#F7C843] resize-y"
                        />
                        {errors.message && (
                          <span data-contact-err-message className="poster-body text-[13px] text-[#F59A8B]">
                            {errors.message}
                          </span>
                        )}
                      </label>

                      <div className="flex items-center justify-between gap-2 pt-2">
                        <button
                          type="button"
                          data-contact-back-2
                          onClick={() => setStep(1)}
                          className="poster-btn-secondary min-h-[52px] px-5 text-[14.5px]"
                        >
                          ← Back
                        </button>
                        <button
                          type="button"
                          data-contact-next-2
                          onClick={handleNextToPreview}
                          className="poster-btn-primary min-h-[52px] px-6 text-[15px] font-extrabold"
                        >
                          Preview →
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: PREVIEW & TRANSMIT (+ FAILED STATE) */}
                  {step === 3 && (
                    <div className="flex flex-col gap-3.5" data-contact-step="3">
                      <div className="border-2 border-[#EFE6D2]/28 bg-[#15110F] p-4 flex flex-col gap-2">
                        <p className="poster-eyebrow text-[11px] text-[#F7C843] m-0">
                          Postcard preview · {purpose}
                        </p>
                        <p className="poster-body text-[15px] text-[#EFE6D2] m-0">
                          <strong>From:</strong> {name.trim()} ({email.trim()})
                        </p>
                        <p className="poster-body text-[14.5px] text-[#EFE6D2]/90 m-0 whitespace-pre-wrap border-t border-[#EFE6D2]/12 pt-2">
                          {message.trim()}
                        </p>
                      </div>

                      {status === 'failed' && (
                        <div
                          data-contact-failed
                          className="border-2 border-[#E0452F] bg-[#E0452F]/14 p-4 flex flex-col gap-2.5"
                        >
                          <p className="poster-display text-[22px] leading-none text-[#F59A8B] m-0">
                            Not sent
                          </p>
                          <p className="poster-body text-[13.5px] text-[#EFE6D2]/90 m-0">
                            {statusDetail}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              data-contact-retry
                              onClick={handleTransmit}
                              className="poster-btn-primary min-h-[46px] px-4 text-[14px]"
                            >
                              Try again
                            </button>
                            <a
                              href={mailtoFallbackHref}
                              data-contact-mailto-fallback
                              className="poster-btn-secondary no-underline min-h-[46px] px-4 text-[14px] flex items-center"
                            >
                              Send by email
                            </a>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          data-contact-back-3
                          onClick={() => {
                            setStatus('idle');
                            setStep(2);
                          }}
                          className="poster-btn-secondary min-h-[54px] px-5 text-[14.5px]"
                        >
                          ← Back
                        </button>
                        <button
                          type="button"
                          data-contact-transmit
                          disabled={status === 'sending'}
                          onClick={handleTransmit}
                          className="poster-btn-primary min-h-[54px] px-6 text-[15px] font-extrabold disabled:opacity-60"
                        >
                          {status === 'sending' ? 'Transmitting…' : 'Transmit'}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
