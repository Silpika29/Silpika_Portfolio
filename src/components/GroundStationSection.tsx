import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE_CONTENT } from '../content';
import {
  EarthFromOrbitSvg,
  GroundDishSvg,
  SentRocketSvg,
} from './GroundStationArtwork';
import { StarDoodleSvg } from './Stickers';

interface GroundStationSectionProps {
  prefersReducedMotion: boolean;
  onJumpToChapter: (chapterId: string) => void;
}

interface FieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

type SubmitStatus = 'idle' | 'submitting' | 'sent' | 'error';

function isTodo(value: string): boolean {
  return value.trim().toUpperCase().startsWith('TODO');
}

function encodeFormData(data: Record<string, string>): string {
  return new URLSearchParams(data).toString();
}

export function GroundStationSection({
  prefersReducedMotion,
  onJumpToChapter,
}: GroundStationSectionProps) {
  const { groundStation, contact, links } = SITE_CONTENT;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [botField, setBotField] = useState('');

  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [errorNote, setErrorNote] = useState('');

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (name.trim().length < 2) {
      next.name = 'Please share your name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (message.trim().length < 10) {
      next.message = 'Please write at least 10 characters so I know how to reply.';
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Hidden honeypot check — silently ignore automated spam submissions
    if (botField.trim().length > 0) {
      return;
    }

    const foundErrors = validate();
    setErrors(foundErrors);
    setErrorNote('');

    if (Object.keys(foundErrors).length > 0) {
      setStatus('idle');
      return;
    }

    setStatus('submitting');

    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encodeFormData({
          'form-name': groundStation.formName,
          'bot-field': botField,
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });

      // Local Vite dev server does not run Netlify Forms backend — never fake success!
      if (import.meta.env.DEV) {
        setStatus('error');
        setErrorNote(groundStation.localDevErrorMessage);
        return;
      }

      if (!response.ok) {
        setStatus('error');
        setErrorNote(groundStation.networkErrorMessage);
        return;
      }

      // Real success from Netlify Forms
      setStatus('sent');
      setName('');
      setEmail('');
      setMessage('');
      setErrors({});
    } catch {
      setStatus('error');
      setErrorNote(
        import.meta.env.DEV
          ? groundStation.localDevErrorMessage
          : groundStation.networkErrorMessage,
      );
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setErrorNote('');
    setErrors({});
  };

  return (
    <section
      id="chapter-ground-station"
      data-chapter-id="ground-station"
      data-chapter-index={6}
      aria-labelledby="heading-ground-station"
      className="band-ground-station relative w-full pt-20 sm:pt-28 overflow-x-clip"
    >
      <StarDoodleSvg
        fill="var(--color-marigold)"
        className="pointer-events-none absolute top-14 left-[9%] w-6 h-6 sticker-float"
      />
      <StarDoodleSvg
        fill="var(--color-teal)"
        className="pointer-events-none absolute top-24 right-[12%] w-5 h-5"
      />

      <div className="mx-auto w-full max-w-5xl pl-4 pr-12 sm:px-10 md:px-14">
        {/* Header */}
        <header className="text-center max-w-2xl mx-auto mb-10">
          <span className="sticker-pill inline-flex items-center gap-2 bg-[var(--color-marigold)] text-[var(--color-night)] px-3.5 py-1 font-note text-xs sm:text-sm font-bold mb-3">
            {groundStation.chapterBadge}
          </span>
          <h2
            id="heading-ground-station"
            className="font-display text-4xl sm:text-5xl text-[var(--color-cream)] m-0"
            style={{ textShadow: '4px 4px 0 var(--color-night)' }}
          >
            {groundStation.heading}
          </h2>
          <p className="mt-3 font-body text-base sm:text-lg font-bold text-[var(--color-cream)] m-0">
            {groundStation.subtitle}
          </p>
          <p className="mt-1 font-note text-sm text-[var(--color-marigold)] m-0">
            “{groundStation.note}”
          </p>
        </header>

        {/* Contact Form + Direct Links Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Netlify Contact Form Card */}
          <div className="lg:col-span-7 sticker-card-space bg-[var(--color-cream)] text-[var(--color-night)] p-5 sm:p-8 relative overflow-hidden">
            <AnimatePresence mode="wait">
              {status === 'sent' ? (
                <motion.div
                  key="sent-state"
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-6 flex flex-col items-center text-center gap-4"
                  aria-live="polite"
                >
                  {/* Rocket launch "message sent" animation (ONLY on real success) */}
                  <div className="relative h-28 flex items-end justify-center overflow-hidden w-full">
                    <motion.div
                      initial={prefersReducedMotion ? false : { y: 46, scale: 0.85 }}
                      animate={
                        prefersReducedMotion
                          ? { y: 0, scale: 1 }
                          : { y: -14, scale: 1 }
                      }
                      transition={{
                        type: 'spring',
                        stiffness: 190,
                        damping: 14,
                      }}
                    >
                      <SentRocketSvg className="w-16 h-24" />
                    </motion.div>
                  </div>

                  <span className="sticker-pill bg-[var(--color-teal)] text-[var(--color-night)] px-4 py-1 font-note text-xs sm:text-sm font-bold">
                    transmission confirmed
                  </span>
                  <h3 className="font-display text-3xl text-[var(--color-night)] m-0">
                    {groundStation.successTitle}
                  </h3>
                  <p className="font-body text-sm sm:text-base text-[var(--color-night)] max-w-md m-0">
                    {groundStation.successMessage}
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="mt-2 sticker-pill bg-[var(--color-marigold)] text-[var(--color-night)] px-5 py-2.5 font-note text-sm font-bold cursor-pointer hover:bg-[var(--color-coral)] hover:text-[var(--color-cream)]"
                  >
                    {groundStation.sendAnotherLabel}
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="contact-form"
                  name={groundStation.formName}
                  method="POST"
                  data-netlify="true"
                  data-netlify-honeypot="bot-field"
                  noValidate
                  onSubmit={handleSubmit}
                  initial={false}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  {/* Required Netlify hidden form identifier */}
                  <input type="hidden" name="form-name" value={groundStation.formName} />

                  {/* Hidden spam honeypot field */}
                  <p className="hidden" aria-hidden="true">
                    <label>
                      Leave this field empty:
                      <input
                        type="text"
                        name="bot-field"
                        tabIndex={-1}
                        autoComplete="off"
                        value={botField}
                        onChange={(e) => setBotField(e.target.value)}
                      />
                    </label>
                  </p>

                  {/* Name */}
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block font-note text-sm font-bold text-[var(--color-night)] mb-1.5"
                    >
                      {groundStation.nameLabel}
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder={groundStation.namePlaceholder}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      className="w-full rounded-xl border-[2.5px] border-[var(--color-night)] bg-[var(--color-cream-warm)] px-3.5 py-2.5 font-body text-sm sm:text-base text-[var(--color-night)] placeholder:text-[var(--color-night)]/45"
                    />
                    {errors.name && (
                      <p
                        id="contact-name-error"
                        role="alert"
                        className="mt-1 mb-0 font-note text-xs font-bold text-[var(--color-coral)]"
                      >
                        {errors.name}
                      </p>
                    )}
                  </div>

                  {/* Email */}
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block font-note text-sm font-bold text-[var(--color-night)] mb-1.5"
                    >
                      {groundStation.emailLabel}
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder={groundStation.emailPlaceholder}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      className="w-full rounded-xl border-[2.5px] border-[var(--color-night)] bg-[var(--color-cream-warm)] px-3.5 py-2.5 font-body text-sm sm:text-base text-[var(--color-night)] placeholder:text-[var(--color-night)]/45"
                    />
                    {errors.email && (
                      <p
                        id="contact-email-error"
                        role="alert"
                        className="mt-1 mb-0 font-note text-xs font-bold text-[var(--color-coral)]"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>

                  {/* Message */}
                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block font-note text-sm font-bold text-[var(--color-night)] mb-1.5"
                    >
                      {groundStation.messageLabel}
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (errors.message) {
                          setErrors((prev) => ({ ...prev, message: undefined }));
                        }
                      }}
                      placeholder={groundStation.messagePlaceholder}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'contact-message-error' : undefined}
                      className="w-full rounded-xl border-[2.5px] border-[var(--color-night)] bg-[var(--color-cream-warm)] px-3.5 py-2.5 font-body text-sm sm:text-base text-[var(--color-night)] placeholder:text-[var(--color-night)]/45 resize-y"
                    />
                    {errors.message && (
                      <p
                        id="contact-message-error"
                        role="alert"
                        className="mt-1 mb-0 font-note text-xs font-bold text-[var(--color-coral)]"
                      >
                        {errors.message}
                      </p>
                    )}
                  </div>

                  {/* Real error notice (shown instead of faking a launch animation) */}
                  {status === 'error' && errorNote && (
                    <div
                      role="alert"
                      className="rounded-xl border-2 border-[var(--color-coral)] bg-[var(--color-cream-warm)] p-3"
                    >
                      <p className="font-note text-xs font-bold text-[var(--color-coral)] m-0">
                        {groundStation.errorTitle}
                      </p>
                      <p className="font-body text-xs sm:text-sm text-[var(--color-night)] mt-1 mb-0">
                        {errorNote}
                      </p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={status === 'submitting'}
                    className="w-full sm:w-auto sticker-pill bg-[var(--color-marigold)] text-[var(--color-night)] px-6 py-3 font-note text-sm sm:text-base font-bold cursor-pointer hover:bg-[var(--color-coral)] hover:text-[var(--color-cream)] disabled:opacity-65 disabled:cursor-wait transition-colors"
                  >
                    {status === 'submitting'
                      ? groundStation.sendingLabel
                      : `${groundStation.submitLabel} ↗`}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Direct Frequencies / Links Card */}
          <aside className="lg:col-span-5 sticker-card-space bg-[var(--color-cream)] text-[var(--color-night)] p-5 sm:p-6 rotate-1">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="font-display text-2xl text-[var(--color-night)] m-0">
                {groundStation.linksHeading}
              </h3>
              <GroundDishSvg className="w-12 h-12 shrink-0" />
            </div>

            {!isTodo(contact.prompt) && (
              <p className="font-body text-sm text-[var(--color-night)]/90 mt-0 mb-4">
                {contact.prompt}
              </p>
            )}

            <ul className="list-none m-0 p-0 space-y-2.5">
              {/* Email row */}
              <li>
                {isTodo(contact.email) ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-dashed border-[var(--color-night)]/60 bg-[var(--color-cream-warm)] px-3.5 py-2.5">
                    <span className="font-note text-sm font-bold text-[var(--color-night)]">
                      Email
                    </span>
                    <span className="font-note text-xs font-bold text-[var(--color-night)]/70">
                      TODO
                    </span>
                  </div>
                ) : (
                  <a
                    href={`mailto:${contact.email}`}
                    className="flex items-center justify-between gap-2 rounded-xl border-[2.5px] border-[var(--color-night)] bg-[var(--color-marigold)] px-3.5 py-2.5 font-note text-sm font-bold text-[var(--color-night)] no-underline hover:bg-[var(--color-teal)] shadow-[3px_3px_0_var(--color-night)] transition-colors break-all"
                  >
                    <span>Email</span>
                    <span>{contact.email}</span>
                  </a>
                )}
              </li>

              {/* Social / resume links from content.ts */}
              {links.map((link) => {
                const pending = isTodo(link.url);
                return (
                  <li key={link.id}>
                    {pending ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-dashed border-[var(--color-night)]/60 bg-[var(--color-cream-warm)] px-3.5 py-2.5">
                        <span className="font-note text-sm font-bold text-[var(--color-night)]">
                          {link.label}
                        </span>
                        <span className="font-note text-xs font-bold text-[var(--color-night)]/70">
                          TODO
                        </span>
                      </div>
                    ) : (
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 rounded-xl border-[2.5px] border-[var(--color-night)] bg-[var(--color-cream-warm)] px-3.5 py-2.5 font-note text-sm font-bold text-[var(--color-night)] no-underline hover:bg-[var(--color-teal)] shadow-[3px_3px_0_var(--color-night)] transition-colors"
                      >
                        <span>{link.label}</span>
                        <span className="truncate">
                          {isTodo(link.handle) ? '↗' : `${link.handle} ↗`}
                        </span>
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>

            {!isTodo(contact.responseNote) && (
              <p className="mt-4 mb-0 font-note text-xs text-[var(--color-coral)]">
                {contact.responseNote}
              </p>
            )}
          </aside>
        </div>
      </div>

      {/* Finale: Illustrated view of Earth from orbit + Back to launchpad button */}
      <div className="relative mt-16 sm:mt-20 w-full">
        <div className="relative z-20 flex flex-col items-center text-center px-4 mb-2 sm:-mb-6">
          <p className="font-note text-xs sm:text-sm font-bold text-[var(--color-marigold)] mb-3 m-0">
            {groundStation.earthCaption}
          </p>
          <button
            type="button"
            onClick={() => onJumpToChapter('launchpad')}
            className="sticker-pill bg-[var(--color-cream)] text-[var(--color-night)] px-5 py-2.5 sm:px-6 sm:py-3 font-note text-sm sm:text-base font-bold cursor-pointer hover:bg-[var(--color-marigold)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
          >
            {groundStation.backToLaunchpadLabel}
          </button>
        </div>

        <EarthFromOrbitSvg className="w-full h-[180px] sm:h-[230px] md:h-[280px] block" />
      </div>
    </section>
  );
}
