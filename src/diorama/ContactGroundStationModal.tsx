import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE_CONTENT } from '../content';

interface ContactGroundStationModalProps {
  open: boolean;
  onClose: () => void;
  onPostcardSent: () => void;
  onRiseToOrbit: () => void;
}

export function ContactGroundStationModal({
  open,
  onClose,
  onPostcardSent,
  onRiseToOrbit,
}: ContactGroundStationModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [botField, setBotField] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [statusMsg, setStatusMsg] = useState('');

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

  const validate = () => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    // Silent honeypot discard for bots
    if (botField.trim()) {
      return;
    }

    setStatus('sending');
    setStatusMsg('');

    const isLocalHost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname === '');

    if (isLocalHost) {
      setStatus('error');
      setStatusMsg(SITE_CONTENT.groundStation.localDevErrorMessage);
      return;
    }

    try {
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          'form-name': SITE_CONTENT.groundStation.formName,
          'bot-field': botField,
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
        }).toString(),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      setStatus('success');
      setStatusMsg(SITE_CONTENT.groundStation.successMessage);
      setName('');
      setEmail('');
      setMessage('');
      onPostcardSent();
    } catch {
      setStatus('error');
      setStatusMsg(SITE_CONTENT.groundStation.networkErrorMessage);
    }
  };

  const directLinks = SITE_CONTENT.links.filter((l) => l.id !== 'resume' || __HAS_RESUME_PDF__);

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
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#15110F]/86 p-0 sm:p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-[920px] border-0 sm:border-2 border-[#EFE6D2]/30 bg-[#1B1613] text-[#EFE6D2] flex flex-col overflow-hidden shadow-2xl"
          >
            <header className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#EFE6D2]/15 bg-[#15110F]">
              <div>
                <p className="poster-eyebrow text-[11px] sm:text-[12px] text-[#F7C843] m-0 mb-0.5">
                  09 · Contact · Ground station
                </p>
                <h2
                  id="contact-modal-title"
                  className="poster-display text-[26px] sm:text-[36px] leading-none m-0 text-[#EFE6D2]"
                >
                  Send a postcard
                </h2>
              </div>
              <button
                type="button"
                data-contact-close
                onClick={onClose}
                className="min-h-[44px] sm:min-h-[48px] px-4 border border-[#EFE6D2]/35 bg-[#1B1613] text-[#EFE6D2] hover:border-[#F7C843] poster-body text-[14px] font-semibold cursor-pointer"
              >
                Close (Esc)
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 grid grid-cols-1 md:grid-cols-[1.2fr_0.8fr] gap-6">
              {/* Netlify Forms Postcard Form */}
              {status === 'success' ? (
                <div
                  data-contact-success
                  className="border-2 border-[#3E8C84] bg-[#3E8C84]/15 p-5 flex flex-col justify-center gap-3"
                >
                  <span className="poster-eyebrow text-[12px] text-[#6FE0C4]">Transmission received</span>
                  <h3 className="poster-display text-[32px] m-0 text-[#EFE6D2]">
                    {SITE_CONTENT.groundStation.successTitle}
                  </h3>
                  <p className="poster-body text-[17px] text-[#EFE6D2]/90 m-0">
                    {statusMsg} The satellite is carrying your postcard toward orbit.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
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
                      onClick={() => setStatus('idle')}
                      className="poster-btn-secondary min-h-[54px] px-5 text-[15px]"
                    >
                      Write another note
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  name={SITE_CONTENT.groundStation.formName}
                  method="POST"
                  data-netlify="true"
                  netlify-honeypot="bot-field"
                  noValidate
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-3.5"
                >
                  <input type="hidden" name="form-name" value={SITE_CONTENT.groundStation.formName} />
                  {/* Honeypot field */}
                  <div className="hidden" aria-hidden="true">
                    <label>
                      Don&apos;t fill this out:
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
                      {SITE_CONTENT.groundStation.nameLabel}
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
                      placeholder={SITE_CONTENT.groundStation.namePlaceholder}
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
                      {SITE_CONTENT.groundStation.emailLabel}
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
                      placeholder={SITE_CONTENT.groundStation.emailPlaceholder}
                      className="w-full min-h-[48px] px-3.5 bg-[#15110F] border border-[#EFE6D2]/30 text-[#EFE6D2] placeholder-[#EFE6D2]/35 poster-body text-[16px] focus:outline-none focus:border-[#F7C843]"
                    />
                    {errors.email && (
                      <span data-contact-err-email className="poster-body text-[13px] text-[#F59A8B]">
                        {errors.email}
                      </span>
                    )}
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="poster-body text-[14px] font-semibold text-[#EFE6D2]">
                      {SITE_CONTENT.groundStation.messageLabel}
                    </span>
                    <textarea
                      name="message"
                      rows={4}
                      data-contact-message
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                      }}
                      placeholder={SITE_CONTENT.groundStation.messagePlaceholder}
                      className="w-full px-3.5 py-3 bg-[#15110F] border border-[#EFE6D2]/30 text-[#EFE6D2] placeholder-[#EFE6D2]/35 poster-body text-[16px] focus:outline-none focus:border-[#F7C843] resize-y"
                    />
                    {errors.message && (
                      <span data-contact-err-message className="poster-body text-[13px] text-[#F59A8B]">
                        {errors.message}
                      </span>
                    )}
                  </label>

                  {status === 'error' && statusMsg && (
                    <p
                      data-contact-error-banner
                      role="alert"
                      className="m-0 border border-[#E0452F]/70 bg-[#E0452F]/15 px-3.5 py-2.5 poster-body text-[14px] text-[#FFD1C7]"
                    >
                      {statusMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    data-contact-submit
                    disabled={status === 'sending'}
                    className="poster-btn-primary min-h-[60px] px-6 text-[16px] mt-1 disabled:opacity-60"
                  >
                    {status === 'sending' ? SITE_CONTENT.groundStation.sendingLabel : SITE_CONTENT.groundStation.submitLabel}
                  </button>
                </form>
              )}

              {/* Direct links column */}
              <div className="flex flex-col gap-3 border-t md:border-t-0 md:border-l border-[#EFE6D2]/15 pt-5 md:pt-0 md:pl-6">
                <p className="poster-eyebrow text-[12px] text-[#F7C843] m-0">
                  {SITE_CONTENT.groundStation.linksHeading}
                </p>
                <a
                  href={`mailto:${SITE_CONTENT.contact.email}`}
                  className="border border-[#EFE6D2]/25 bg-[#15110F] hover:border-[#F7C843] px-4 py-3 no-underline flex flex-col gap-0.5 transition-colors"
                >
                  <span className="poster-eyebrow text-[11px] text-[#3E8C84]">Email</span>
                  <span className="poster-body text-[15px] text-[#EFE6D2] break-all">
                    {SITE_CONTENT.contact.email}
                  </span>
                </a>
                {directLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target={link.id === 'resume' ? undefined : '_blank'}
                    rel={link.id === 'resume' ? undefined : 'noreferrer'}
                    download={link.id === 'resume' ? true : undefined}
                    className="border border-[#EFE6D2]/25 bg-[#15110F] hover:border-[#F7C843] px-4 py-3 no-underline flex items-center justify-between gap-2 transition-colors"
                  >
                    <div>
                      <span className="block poster-eyebrow text-[11px] text-[#3E8C84]">
                        {link.label}
                      </span>
                      <span className="block poster-body text-[15px] text-[#EFE6D2]">
                        {link.handle}
                      </span>
                    </div>
                    <span className="text-[#F7C843] poster-body text-[14px] font-bold">↗</span>
                  </a>
                ))}
                <p className="m-0 pt-1 poster-body text-[13px] text-[#EFE6D2]/65">
                  {SITE_CONTENT.contact.responseNote}
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
