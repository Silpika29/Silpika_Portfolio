import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SITE_CONTENT } from '../content';
import type { DioramaChapterId } from './chapters';
import { ContactChatAudio } from './contactChatAudio';

interface ContactOverlayProps {
  visible: boolean;
  soundEnabled: boolean;
  reducedMotion: boolean;
  inOrbitEnding: boolean;
  chatOpen: boolean;
  onSitWithMe: () => void;
  onCloseChat: () => void;
  externalCopiedCount: number;
  radioOn: boolean;
  onChaiPropAction: (target: 'kettle' | 'radio' | 'jar' | 'dog' | 'bike') => void;
  onToggleOrbitEnding: () => void;
  onJumpToChapter: (id: DioramaChapterId) => void;
  onSignalDelivered?: () => void;
}

type PurposeId = 'Job role' | 'Internship' | 'Project idea' | 'Just hello';
type ChatStep = 0 | 1 | 2 | 3 | 4;
type SendStatus = 'idle' | 'queued' | 'sending' | 'delivered' | 'failed';

interface DraftState {
  purpose: PurposeId | '';
  name: string;
  email: string;
  message: string;
  step: ChatStep;
}

const DRAFT_KEY = 'portfolio:textSilpikaDraft';
const MAX_MSG = 1000;

const PURPOSES: Array<{ id: PurposeId; suggestion: string }> = [
  { id: 'Job role', suggestion: "Hi Silpika, we're hiring for an AI/ML role at " },
  { id: 'Internship', suggestion: "Hi Silpika, we have an internship opening around " },
  { id: 'Project idea', suggestion: "Hi Silpika, I'd love to build a project about " },
  { id: 'Just hello', suggestion: 'Hi Silpika, loved exploring your portfolio! ' },
];

function loadDraft(): DraftState {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<DraftState>;
      return {
        purpose: p.purpose || '',
        name: p.name || '',
        email: p.email || '',
        message: p.message || '',
        step: (p.step === 0 || p.step === 1 || p.step === 2 || p.step === 3 || p.step === 4) ? p.step : 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { purpose: '', name: '', email: '', message: '', step: 0 };
}

function saveDraft(d: DraftState): void {
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch {
    // ignore storage errors
  }
}

function clearDraft(): void {
  try {
    window.sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore storage errors
  }
}

function isValidEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

export function ContactOverlay({
  visible,
  soundEnabled,
  reducedMotion,
  inOrbitEnding,
  chatOpen,
  onSitWithMe,
  onCloseChat,
  externalCopiedCount,
  radioOn,
  onChaiPropAction,
  onToggleOrbitEnding,
  onJumpToChapter,
  onSignalDelivered,
}: ContactOverlayProps) {
  const [draft, setDraft] = useState<DraftState>(() => loadDraft());
  const [inputVal, setInputVal] = useState('');
  const [editingField, setEditingField] = useState<'purpose' | 'name' | 'email' | 'message' | null>(null);
  const [simpleForm, setSimpleForm] = useState(false);
  const [typing, setTyping] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  const [botField, setBotField] = useState('');
  const [sendStatus, setSendStatus] = useState<SendStatus>('idle');
  const [copiedToast, setCopiedToast] = useState(false);
  const prevExternalCopyRef = useRef(externalCopiedCount);

  useEffect(() => {
    if (externalCopiedCount !== prevExternalCopyRef.current) {
      prevExternalCopyRef.current = externalCopiedCount;
      setCopiedToast(true);
      const tid = window.setTimeout(() => setCopiedToast(false), 2200);
      return () => window.clearTimeout(tid);
    }
  }, [externalCopiedCount]);

  const sendingRef = useRef(false);
  const audioRef = useRef<ContactChatAudio | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  const emailAddr = SITE_CONTENT.contact.email;
  const ptr = visible ? 'pointer-events-auto' : 'pointer-events-none';

  // Init sound helper strictly controlled by site sound toggle
  useEffect(() => {
    const a = new ContactChatAudio();
    a.setEnabled(soundEnabled);
    audioRef.current = a;
    return () => {
      a.destroy();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Persist session-only draft whenever answers change
  useEffect(() => {
    if (sendStatus !== 'delivered') {
      saveDraft(draft);
    }
  }, [draft, sendStatus]);

  // Keep chat scrolled to newest bubble
  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [draft, typing, chatError, sendStatus, simpleForm]);

  // Focus input when chat opens or active step changes
  useEffect(() => {
    if (!visible || !chatOpen || simpleForm || sendStatus === 'delivered') return;
    inputRef.current?.focus({ preventScroll: true });
  }, [draft.step, editingField, visible, chatOpen, simpleForm, sendStatus]);

  // Escape closes chat overlay cleanly back to the Chai stall
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && chatOpen) {
        e.preventDefault();
        onCloseChat();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chatOpen, onCloseChat]);

  const showTypingBriefly = useCallback(
    (cb: () => void) => {
      if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current);
      if (reducedMotion) {
        cb();
        return;
      }
      setTyping(true);
      typingTimerRef.current = window.setTimeout(() => {
        setTyping(false);
        cb();
      }, 240); // max 300ms!
    },
    [reducedMotion],
  );

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(emailAddr);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = emailAddr;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedToast(true);
    window.setTimeout(() => setCopiedToast(false), 2200);
  };

  const activePrompt = editingField ?? (draft.step === 0 ? 'purpose' : draft.step === 1 ? 'name' : draft.step === 2 ? 'email' : draft.step === 3 ? 'message' : null);

  const handlePickPurpose = (p: PurposeId) => {
    setChatError(null);
    audioRef.current?.playSendTick();
    if (editingField === 'purpose') {
      setDraft((prev) => ({ ...prev, purpose: p }));
      setEditingField(null);
      return;
    }
    showTypingBriefly(() => {
      setDraft((prev) => ({
        ...prev,
        purpose: p,
        step: prev.step < 1 ? 1 : prev.step,
      }));
    });
  };

  const handleTapEditBubble = (field: 'purpose' | 'name' | 'email' | 'message') => {
    if (sendStatus === 'delivered' || sendStatus === 'sending') return;
    setChatError(null);
    setEditingField(field);
    if (field === 'name') setInputVal(draft.name);
    else if (field === 'email') setInputVal(draft.email);
    else if (field === 'message') setInputVal(draft.message);
    else setInputVal('');
  };

  const handleChatSubmit = () => {
    setChatError(null);
    if (!activePrompt || activePrompt === 'purpose') return;

    if (activePrompt === 'name') {
      const v = inputVal.trim();
      if (!v) {
        setChatError('Could you share your name first?');
        return;
      }
      audioRef.current?.playSendTick();
      if (editingField === 'name') {
        setDraft((prev) => ({ ...prev, name: v }));
        setEditingField(null);
        setInputVal('');
      } else {
        setInputVal('');
        showTypingBriefly(() => {
          setDraft((prev) => ({ ...prev, name: v, step: prev.step < 2 ? 2 : prev.step }));
        });
      }
      return;
    }

    if (activePrompt === 'email') {
      const v = inputVal.trim();
      if (!v || !isValidEmail(v)) {
        setChatError('That email looks incomplete, try name@site.com');
        return;
      }
      audioRef.current?.playSendTick();
      if (editingField === 'email') {
        setDraft((prev) => ({ ...prev, email: v }));
        setEditingField(null);
        setInputVal('');
      } else {
        setInputVal('');
        showTypingBriefly(() => {
          setDraft((prev) => ({ ...prev, email: v, step: prev.step < 3 ? 3 : prev.step }));
        });
      }
      return;
    }

    if (activePrompt === 'message') {
      const v = inputVal.trim();
      if (v.length < 5) {
        setChatError('Could you add a few more words (at least 5 characters)?');
        return;
      }
      audioRef.current?.playSendTick();
      if (editingField === 'message') {
        setDraft((prev) => ({ ...prev, message: v }));
        setEditingField(null);
        setInputVal('');
      } else {
        setInputVal('');
        showTypingBriefly(() => {
          setDraft((prev) => ({ ...prev, message: v, step: 4 }));
        });
      }
    }
  };

  const handleSend = async () => {
    if (sendingRef.current) return; // block double send!
    const errs: { name?: string; email?: string; message?: string } = {};
    if (!draft.name.trim()) errs.name = 'Could you share your name first?';
    if (!isValidEmail(draft.email)) errs.email = 'That email looks incomplete, try name@site.com';
    if (draft.message.trim().length < 5) errs.message = 'Please add at least 5 characters.';
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      if (!simpleForm) setChatError(Object.values(errs)[0] ?? null);
      return;
    }
    if (botField.trim()) return; // honeypot silent ignore

    sendingRef.current = true;
    audioRef.current?.playSendTick();
    setSendStatus('queued');
    window.setTimeout(() => {
      if (sendingRef.current) setSendStatus('sending');
    }, 60);

    try {
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          'form-name': SITE_CONTENT.groundStation.formName,
          'bot-field': botField,
          purpose: draft.purpose || 'Just hello',
          name: draft.name.trim(),
          email: draft.email.trim(),
          message: draft.message.trim(),
        }).toString(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSendStatus('delivered');
      clearDraft();
      audioRef.current?.playDeliveredTick();
      onSignalDelivered?.();
    } catch {
      setSendStatus('failed');
    } finally {
      sendingRef.current = false;
    }
  };

  const handleResetChat = () => {
    clearDraft();
    setDraft({ purpose: '', name: '', email: '', message: '', step: 0 });
    setInputVal('');
    setEditingField(null);
    setChatError(null);
    setFormErrors({});
    setSendStatus('idle');
  };

  const mailtoHref = `mailto:${emailAddr}?subject=${encodeURIComponent(
    `[${draft.purpose || 'Hello'}] From ${draft.name.trim() || 'visitor'}`,
  )}&body=${encodeURIComponent(draft.message.trim())}`;

  const progressNum = Math.min(4, Math.max(1, draft.step + 1));
  const selectedSuggestion = PURPOSES.find((p) => p.id === draft.purpose)?.suggestion ?? PURPOSES[3].suggestion;

  const socialLinks = SITE_CONTENT.links.filter(
    (l) =>
      l.id === 'linkedin' ||
      l.id === 'github' ||
      l.id === 'leetcode' ||
      (l.id === 'resume' && __HAS_RESUME_PDF__),
  );

  // Reversible orbit ending view
  if (inOrbitEnding) {
    return (
      <div className={`w-full max-w-[460px] flex flex-col gap-3 ${ptr}`} data-contact-orbit-panel>
        <p className="poster-eyebrow text-[12px] text-[#6FE0C4] m-0">In orbit · India at night</p>
        <h2
          id="heading-contact"
          className="poster-display text-[42px] sm:text-[68px] leading-[0.9] text-[#EFE6D2] m-0"
        >
          Thanks for riding with me
        </h2>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            data-orbit-ride-again
            onClick={() => {
              onToggleOrbitEnding();
              onJumpToChapter('home');
            }}
            className="poster-btn-primary min-h-[54px] px-5 text-[15px] font-extrabold"
          >
            Ride again
          </button>
          <button
            type="button"
            data-orbit-projects
            onClick={() => {
              onToggleOrbitEnding();
              onJumpToChapter('projects');
            }}
            className="poster-btn-secondary min-h-[54px] px-5 text-[14.5px]"
          >
            See my projects
          </button>
          <button
            type="button"
            data-orbit-back
            onClick={onToggleOrbitEnding}
            className="border border-[#EFE6D2]/40 bg-[#15110F]/90 hover:border-[#F7C843] text-[#EFE6D2] min-h-[54px] px-4 poster-body text-[14px] font-semibold cursor-pointer"
          >
            Back to station
          </button>
        </div>
      </div>
    );
  }

  // Shared phone frame UI (used right-column on desktop AND full-screen modal on 375px phone!)
  const renderPhoneFrame = (isMobileFullscreen: boolean) => (
    <div
      data-text-silpika-phone
      className={`${
        isMobileFullscreen
          ? 'fixed inset-0 z-[95] w-full h-full rounded-none border-0'
          : 'w-full max-w-[420px] h-[min(620px,calc(100vh-148px))] rounded-[26px] border-2 border-[#EFE6D2]/28 shadow-[0_24px_70px_rgba(0,0,0,0.65)]'
      } bg-[#181412] text-[#EFE6D2] flex flex-col overflow-hidden pointer-events-auto`}
    >
      {/* Phone Header (NO online dot, NO fake status!) */}
      <header className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#120F0D] border-b border-[#EFE6D2]/14 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {isMobileFullscreen && (
            <button
              type="button"
              data-chat-mobile-back
              onClick={onCloseChat}
              className="min-w-[48px] min-h-[48px] -ml-1.5 flex items-center justify-center text-[#F7C843] bg-transparent border-0 text-[18px] font-bold cursor-pointer"
              aria-label="Back to Chai stall"
            >
              ←
            </button>
          )}
          <img
            src="/photos/photo1.jpg"
            alt="Silpika"
            className="w-9 h-9 rounded-full object-cover object-top border border-[#EFE6D2]/30 shrink-0"
          />
          <div className="min-w-0">
            <p className="poster-body text-[14.5px] font-bold text-[#EFE6D2] m-0 leading-tight truncate">
              Silpika
            </p>
            <p className="poster-body text-[11px] text-[#EFE6D2]/65 m-0 leading-tight truncate">
              Replies by email
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!simpleForm && sendStatus !== 'delivered' && (
            <span
              data-chat-progress
              className="px-2 py-0.5 bg-[#26211D] border border-[#EFE6D2]/18 poster-body text-[11px] text-[#F7C843] tabular-nums"
            >
              {progressNum} of 4
            </span>
          )}
          <button
            type="button"
            data-toggle-simple-form
            onClick={() => {
              setChatError(null);
              setFormErrors({});
              setSimpleForm((s) => !s);
            }}
            className="min-h-[34px] px-2.5 bg-transparent border border-[#EFE6D2]/25 hover:border-[#F7C843] text-[#EFE6D2]/85 hover:text-[#F7C843] poster-body text-[11px] font-semibold cursor-pointer whitespace-nowrap"
          >
            {simpleForm ? 'Chat view' : isMobileFullscreen ? 'Form' : 'Use a simple form'}
          </button>
          {!isMobileFullscreen && (
            <button
              type="button"
              data-chat-desktop-close
              onClick={onCloseChat}
              aria-label="Close chat and return to Chai stall"
              className="min-w-[34px] min-h-[34px] flex items-center justify-center bg-transparent border border-[#EFE6D2]/22 hover:border-[#F7C843] text-[#EFE6D2]/80 hover:text-[#F7C843] text-[15px] font-bold cursor-pointer"
            >
              ×
            </button>
          )}
        </div>
      </header>

      {/* Hidden Netlify Honeypot (shared across both chat & simple form!) */}
      <input
        type="text"
        name="bot-field"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
        value={botField}
        onChange={(e) => setBotField(e.target.value)}
      />

      {/* SIMPLE FORM MODE (shares exact same draft state!) */}
      {simpleForm ? (
        <div
          data-simple-form-panel
          className="flex-1 overflow-y-auto px-4 py-3.5 flex flex-col gap-3"
        >
          {sendStatus === 'delivered' ? (
            <div data-chat-delivered className="border-2 border-[#3E8C84] bg-[#3E8C84]/16 p-4 flex flex-col gap-2 text-center my-auto">
              <p className="poster-body text-[15px] font-bold text-[#6FE0C4] m-0">✓✓ Delivered</p>
              <p className="poster-body text-[14.5px] text-[#EFE6D2] m-0">Got it. I&apos;ll reply by email.</p>
              <p className="poster-body text-[11.5px] text-[#EFE6D2]/65 m-0">Used only to reply to you.</p>
              <button type="button" onClick={handleResetChat} className="poster-btn-secondary min-h-[44px] mt-1">
                Write another note
              </button>
            </div>
          ) : (
            <>
              <label className="flex flex-col gap-1">
                <span className="poster-body text-[12.5px] font-semibold text-[#EFE6D2]/85">Purpose</span>
                <select
                  value={draft.purpose || 'Just hello'}
                  onChange={(e) => setDraft((p) => ({ ...p, purpose: e.target.value as PurposeId }))}
                  className="min-h-[44px] px-3 bg-[#120F0D] border border-[#EFE6D2]/28 text-[#EFE6D2] poster-body text-[14px]"
                >
                  {PURPOSES.map((p) => (
                    <option key={p.id} value={p.id}>{p.id}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="poster-body text-[12.5px] font-semibold text-[#EFE6D2]/85">Your name</span>
                <input
                  type="text"
                  data-sf-name
                  value={draft.name}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, name: e.target.value }));
                    if (formErrors.name) setFormErrors((f) => ({ ...f, name: undefined }));
                  }}
                  className="min-h-[44px] px-3 bg-[#120F0D] border border-[#EFE6D2]/28 text-[#EFE6D2] poster-body text-[14px]"
                />
                {formErrors.name && <span className="text-[12px] text-[#F59A8B]">{formErrors.name}</span>}
              </label>
              <label className="flex flex-col gap-1">
                <span className="poster-body text-[12.5px] font-semibold text-[#EFE6D2]/85">Email address</span>
                <input
                  type="email"
                  data-sf-email
                  value={draft.email}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, email: e.target.value }));
                    if (formErrors.email) setFormErrors((f) => ({ ...f, email: undefined }));
                  }}
                  className="min-h-[44px] px-3 bg-[#120F0D] border border-[#EFE6D2]/28 text-[#EFE6D2] poster-body text-[14px]"
                />
                {formErrors.email && <span className="text-[12px] text-[#F59A8B]">{formErrors.email}</span>}
              </label>
              <label className="flex flex-col gap-1">
                <div className="flex justify-between">
                  <span className="poster-body text-[12.5px] font-semibold text-[#EFE6D2]/85">Message</span>
                  <span className="text-[11px] text-[#EFE6D2]/60 tabular-nums">{draft.message.length} / {MAX_MSG}</span>
                </div>
                <textarea
                  rows={4}
                  maxLength={MAX_MSG}
                  data-sf-message
                  value={draft.message}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, message: e.target.value }));
                    if (formErrors.message) setFormErrors((f) => ({ ...f, message: undefined }));
                  }}
                  className="px-3 py-2 bg-[#120F0D] border border-[#EFE6D2]/28 text-[#EFE6D2] poster-body text-[14px] resize-none"
                />
                {formErrors.message && <span className="text-[12px] text-[#F59A8B]">{formErrors.message}</span>}
              </label>
              {sendStatus === 'failed' && (
                <div data-chat-failed className="border border-[#E0452F] bg-[#E0452F]/14 p-2.5 flex flex-col gap-1.5">
                  <p className="m-0 text-[13px] font-bold text-[#F59A8B]">Not sent — offline or server error.</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={handleSend} className="poster-btn-primary min-h-[40px] px-3 text-[12.5px]">Try again</button>
                    <a href={mailtoHref} className="poster-btn-secondary no-underline min-h-[40px] px-3 text-[12.5px] flex items-center">Send by email</a>
                  </div>
                </div>
              )}
              <button
                type="button"
                data-sf-submit
                disabled={sendStatus === 'sending' || sendStatus === 'queued'}
                onClick={handleSend}
                className="poster-btn-primary min-h-[48px] text-[14.5px] font-extrabold mt-auto"
              >
                {sendStatus === 'sending' ? 'Sending…' : 'Send message'}
              </button>
              <p className="m-0 text-center text-[11px] text-[#EFE6D2]/55">Used only to reply to you.</p>
            </>
          )}
        </div>
      ) : (
        /* CONVERSATIONAL CHAT VIEW */
        <>
          <div
            ref={chatScrollRef}
            aria-live="polite"
            data-chat-scroll
            className="flex-1 overflow-y-auto px-3.5 py-3 flex flex-col gap-2.5"
          >
            {/* Step 0 prompt */}
            <div className="self-start max-w-[86%] rounded-2xl rounded-tl-sm bg-[#26211D] px-3.5 py-2 poster-body text-[13.5px] text-[#EFE6D2]">
              Hi! What brings you here?
            </div>

            {draft.step === 0 || editingField === 'purpose' ? (
              <div className="flex flex-wrap gap-1.5 self-start">
                {PURPOSES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-chat-purpose={p.id}
                    onClick={() => handlePickPurpose(p.id)}
                    className={`min-h-[40px] sm:min-h-[38px] px-3 rounded-full border poster-body text-[12.5px] font-semibold cursor-pointer ${
                      draft.purpose === p.id
                        ? 'border-[#F7C843] bg-[#F7C843] text-[#15110F]'
                        : 'border-[#F7C843]/55 bg-[#1B1613] text-[#F7C843] hover:bg-[#F7C843] hover:text-[#15110F]'
                    }`}
                  >
                    {p.id}
                  </button>
                ))}
              </div>
            ) : null}

            {/* User answer: Purpose (tap to edit!) */}
            {draft.purpose && editingField !== 'purpose' && (
              <button
                type="button"
                data-chat-edit="purpose"
                onClick={() => handleTapEditBubble('purpose')}
                title="Tap to edit"
                className="self-end max-w-[82%] rounded-2xl rounded-tr-sm bg-[#3E8C84] hover:brightness-110 px-3.5 py-2 poster-body text-[13.5px] text-[#EFE6D2] border-0 text-left cursor-pointer"
              >
                {draft.purpose}
              </button>
            )}

            {/* Step 1 prompt */}
            {draft.step >= 1 && (
              <div className="self-start max-w-[86%] rounded-2xl rounded-tl-sm bg-[#26211D] px-3.5 py-2 poster-body text-[13.5px] text-[#EFE6D2]">
                Nice. Your name?
              </div>
            )}

            {/* User answer: Name */}
            {draft.name && editingField !== 'name' && (
              <button
                type="button"
                data-chat-edit="name"
                onClick={() => handleTapEditBubble('name')}
                title="Tap to edit"
                className="self-end max-w-[82%] rounded-2xl rounded-tr-sm bg-[#3E8C84] hover:brightness-110 px-3.5 py-2 poster-body text-[13.5px] text-[#EFE6D2] border-0 text-left cursor-pointer"
              >
                {draft.name}
              </button>
            )}

            {/* Step 2 prompt */}
            {draft.step >= 2 && (
              <div className="self-start max-w-[86%] rounded-2xl rounded-tl-sm bg-[#26211D] px-3.5 py-2 poster-body text-[13.5px] text-[#EFE6D2]">
                Thanks {draft.name}. Where can I reply?
              </div>
            )}

            {/* User answer: Email */}
            {draft.email && editingField !== 'email' && (
              <button
                type="button"
                data-chat-edit="email"
                onClick={() => handleTapEditBubble('email')}
                title="Tap to edit"
                className="self-end max-w-[86%] rounded-2xl rounded-tr-sm bg-[#3E8C84] hover:brightness-110 px-3.5 py-2 poster-body text-[13.5px] text-[#EFE6D2] border-0 text-left cursor-pointer break-all"
              >
                {draft.email}
              </button>
            )}

            {/* Step 3 prompt + editable suggestion chip */}
            {draft.step >= 3 && (
              <>
                <div className="self-start max-w-[86%] rounded-2xl rounded-tl-sm bg-[#26211D] px-3.5 py-2 poster-body text-[13.5px] text-[#EFE6D2]">
                  What would you like to tell me?
                </div>
                {(activePrompt === 'message') && !inputVal.trim() && (
                  <button
                    type="button"
                    data-chat-suggestion-chip
                    onClick={() => {
                      setInputVal(selectedSuggestion);
                      inputRef.current?.focus();
                    }}
                    className="self-start max-w-[92%] text-left rounded-xl border border-[#F7C843]/45 bg-[#F7C843]/10 hover:bg-[#F7C843]/20 px-3 py-1.5 poster-body text-[12px] text-[#F7C843] cursor-pointer"
                  >
                    Tap to use starter: &ldquo;{selectedSuggestion.trim()}…&rdquo;
                  </button>
                )}
              </>
            )}

            {/* User answer: Message */}
            {draft.message && editingField !== 'message' && (
              <button
                type="button"
                data-chat-edit="message"
                onClick={() => handleTapEditBubble('message')}
                title="Tap to edit"
                className="self-end max-w-[88%] rounded-2xl rounded-tr-sm bg-[#3E8C84] hover:brightness-110 px-3.5 py-2 poster-body text-[13.5px] text-[#EFE6D2] border-0 text-left cursor-pointer whitespace-pre-wrap"
              >
                <span>{draft.message}</span>
                {sendStatus !== 'idle' && (
                  <span className="block text-right text-[10.5px] mt-1 opacity-85" data-chat-tick>
                    {sendStatus === 'queued' && '◷ Sending'}
                    {sendStatus === 'sending' && '✓ Sending'}
                    {sendStatus === 'delivered' && '✓✓ Delivered'}
                    {sendStatus === 'failed' && 'Not sent'}
                  </span>
                )}
              </button>
            )}

            {/* Friendly error bubble (never clears typed text!) */}
            {chatError && (
              <div
                data-chat-error-bubble
                role="alert"
                className="self-start max-w-[88%] rounded-2xl rounded-tl-sm border border-[#E0452F]/70 bg-[#E0452F]/18 px-3.5 py-2 poster-body text-[12.5px] text-[#FFB1A5]"
              >
                {chatError}
              </div>
            )}

            {/* Max 300ms typing indicator dots */}
            {typing && (
              <div className="self-start rounded-2xl rounded-tl-sm bg-[#26211D] px-3.5 py-2.5 flex gap-1" aria-label="Typing">
                <span className="w-1.5 h-1.5 rounded-full bg-[#EFE6D2]/70 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#EFE6D2]/70 animate-bounce [animation-delay:80ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#EFE6D2]/70 animate-bounce [animation-delay:160ms]" />
              </div>
            )}

            {/* Step 4 Summary Bubble */}
            {draft.step === 4 && !editingField && sendStatus !== 'delivered' && (
              <div
                data-chat-summary
                className="self-start w-full rounded-2xl border border-[#F7C843]/45 bg-[#201B18] p-3 flex flex-col gap-2"
              >
                <p className="poster-eyebrow text-[10px] text-[#F7C843] m-0">Ready to send?</p>
                <p className="poster-body text-[12.5px] text-[#EFE6D2]/88 m-0 leading-snug">
                  <strong>{draft.purpose || 'Just hello'}</strong> · {draft.name} ({draft.email})
                </p>
                {sendStatus === 'failed' && (
                  <div data-chat-failed className="border border-[#E0452F] bg-[#E0452F]/15 p-2 flex flex-col gap-1.5">
                    <p className="m-0 text-[12.5px] font-bold text-[#F59A8B]">Not sent. Please retry or email directly.</p>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        data-chat-retry
                        onClick={handleSend}
                        className="poster-btn-primary min-h-[38px] px-3 text-[12px]"
                      >
                        Try again
                      </button>
                      <a
                        href={mailtoHref}
                        data-chat-mailto-fallback
                        className="poster-btn-secondary no-underline min-h-[38px] px-3 text-[12px] flex items-center"
                      >
                        Send by email
                      </a>
                    </div>
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    data-chat-summary-edit
                    onClick={() => handleTapEditBubble('message')}
                    className="poster-btn-secondary min-h-[44px] px-3.5 text-[13px] flex-1"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    data-chat-send-btn
                    disabled={sendStatus === 'sending' || sendStatus === 'queued'}
                    onClick={handleSend}
                    className="poster-btn-primary min-h-[44px] px-4 text-[13.5px] font-extrabold flex-1 disabled:opacity-60"
                  >
                    {sendStatus === 'sending' ? 'Sending…' : 'Send'}
                  </button>
                </div>
                <p className="m-0 text-[10.5px] text-[#EFE6D2]/55 text-center">Used only to reply to you.</p>
              </div>
            )}

            {/* Honest real-success confirmation */}
            {sendStatus === 'delivered' && (
              <div
                data-chat-delivered
                className="self-start max-w-[90%] rounded-2xl rounded-tl-sm border border-[#3E8C84] bg-[#3E8C84]/18 px-3.5 py-2.5 flex flex-col gap-1"
              >
                <p className="poster-body text-[13.5px] font-bold text-[#6FE0C4] m-0">
                  Got it. I&apos;ll reply by email.
                </p>
                <p className="poster-body text-[11px] text-[#EFE6D2]/70 m-0">
                  Used only to reply to you.
                </p>
                <button
                  type="button"
                  onClick={handleResetChat}
                  className="self-start mt-1 bg-transparent border border-[#EFE6D2]/30 text-[#EFE6D2] px-2.5 py-1 text-[11.5px] cursor-pointer"
                >
                  Send another
                </button>
              </div>
            )}
          </div>

          {/* Input Bar (stays cleanly pinned above keyboard on mobile!) */}
          {activePrompt && activePrompt !== 'purpose' && sendStatus !== 'delivered' && (
            <div className="px-3 py-2.5 bg-[#120F0D] border-t border-[#EFE6D2]/14 flex flex-col gap-1 shrink-0">
              {activePrompt === 'message' && (
                <div className="flex justify-between text-[10.5px] text-[#EFE6D2]/60 px-1">
                  <span>Enter sends · Shift+Enter new line</span>
                  <span data-chat-counter className="tabular-nums">{inputVal.length} / {MAX_MSG}</span>
                </div>
              )}
              <div className="flex items-end gap-2">
                <label className="sr-only" htmlFor={isMobileFullscreen ? 'chat-input-m' : 'chat-input-d'}>
                  {activePrompt === 'name' ? 'Your name' : activePrompt === 'email' ? 'Your email address' : 'Your message'}
                </label>
                {activePrompt === 'message' ? (
                  <textarea
                    id={isMobileFullscreen ? 'chat-input-m' : 'chat-input-d'}
                    ref={(el) => { inputRef.current = el; }}
                    data-chat-input
                    rows={2}
                    maxLength={MAX_MSG}
                    value={inputVal}
                    onChange={(e) => setInputVal(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleChatSubmit();
                      }
                    }}
                    placeholder="Type your message…"
                    className="flex-1 min-h-[48px] px-3 py-2 rounded-xl bg-[#1D1815] border border-[#EFE6D2]/25 text-[#EFE6D2] placeholder-[#EFE6D2]/40 poster-body text-[14px] resize-none focus:outline-none focus:border-[#F7C843]"
                  />
                ) : (
                  <input
                    id={isMobileFullscreen ? 'chat-input-m' : 'chat-input-d'}
                    ref={(el) => { inputRef.current = el; }}
                    data-chat-input
                    type={activePrompt === 'email' ? 'email' : 'text'}
                    value={inputVal}
                    onChange={(e) => setInputVal(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleChatSubmit();
                      }
                    }}
                    placeholder={activePrompt === 'name' ? 'Type your name…' : 'name@site.com'}
                    className="flex-1 min-h-[48px] px-3.5 rounded-full bg-[#1D1815] border border-[#EFE6D2]/25 text-[#EFE6D2] placeholder-[#EFE6D2]/40 poster-body text-[14px] focus:outline-none focus:border-[#F7C843]"
                  />
                )}
                <button
                  type="button"
                  data-chat-next-btn
                  onClick={handleChatSubmit}
                  className="min-w-[54px] min-h-[48px] rounded-full bg-[#F7C843] hover:bg-[#FFE06E] text-[#15110F] font-extrabold text-[14px] border-0 cursor-pointer shrink-0"
                >
                  {editingField ? 'Save' : 'Send'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <>
      <div
        data-contact-overlay
        className={`w-full flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-8 ${ptr}`}
      >
        {/* LEFT 40%: "Let's talk" 100px + 56px direct action buttons */}
        <div className="w-full md:w-[40%] md:max-w-[440px] flex flex-col gap-1.5 sm:gap-3">
          <div>
            <p className="poster-eyebrow text-[11px] sm:text-[13px] text-[#F7C843] m-0">
              09 · Contact · Chai stall
            </p>
            <h2
              id="heading-contact"
              className="poster-display text-[36px] sm:text-[clamp(64px,7.9vw,100px)] leading-[0.88] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.94)]"
            >
              Let&apos;s talk
            </h2>
            <p className="mt-1 poster-body text-[13.5px] sm:text-[18px] text-[#EFE6D2]/90 m-0">
              Internships, roles, projects or just hello.
            </p>
          </div>

          {/* Primary CTA: Sit with me (pours chai & opens Text Silpika chat within 1s!) */}
          <button
            type="button"
            data-sit-with-me
            data-mobile-open-chat
            onClick={onSitWithMe}
            className="poster-btn-primary min-h-[46px] sm:min-h-[56px] px-4 sm:px-5 text-[14.5px] sm:text-[16px] font-extrabold w-full"
          >
            {chatOpen ? 'Chatting over chai' : 'Sit with me'}
          </button>

          {/* 56px Direct Action Buttons (NO phone number; Resume ONLY if public/resume.pdf exists) */}
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
            <button
              type="button"
              data-contact-copy-email
              onClick={handleCopyEmail}
              className="min-h-[40px] sm:min-h-[56px] px-2.5 sm:px-3 border border-[#EFE6D2]/35 bg-[#15110F]/92 hover:border-[#F7C843] text-[#EFE6D2] poster-body text-[12.5px] sm:text-[13.5px] font-semibold cursor-pointer"
            >
              Copy email
            </button>
            <a
              href={`mailto:${emailAddr}`}
              data-contact-email-link
              className="min-h-[40px] sm:min-h-[56px] px-2.5 sm:px-3 border border-[#EFE6D2]/35 bg-[#15110F]/92 hover:border-[#F7C843] hover:text-[#F7C843] text-[#EFE6D2] no-underline flex items-center justify-center poster-body text-[12.5px] sm:text-[13.5px] font-semibold"
            >
              Open email
            </a>
            {socialLinks.map((l) => (
              <a
                key={l.id}
                href={l.url}
                target={l.id === 'resume' ? undefined : '_blank'}
                rel={l.id === 'resume' ? undefined : 'noreferrer'}
                download={l.id === 'resume' ? true : undefined}
                data-contact-link={l.id}
                className="min-h-[40px] sm:min-h-[56px] px-2.5 sm:px-3 border border-[#EFE6D2]/35 bg-[#15110F]/92 hover:border-[#85E2D7] hover:text-[#85E2D7] text-[#EFE6D2] no-underline flex items-center justify-center poster-body text-[12.5px] sm:text-[13.5px] font-semibold"
              >
                {l.label}
              </a>
            ))}
          </div>

          {/* Compact keyboard-accessible Chai stall prop triggers */}
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Chai stall interactions">
            {(
              [
                ['kettle', 'Kettle'],
                ['radio', radioOn ? 'Radio: On' : 'Radio'],
                ['jar', 'Biscuit'],
                ['dog', 'Dog'],
                ['bike', 'Horn'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-chai-btn={id}
                onClick={() => onChaiPropAction(id)}
                className={`min-h-[34px] px-2.5 border poster-body text-[12px] font-semibold cursor-pointer ${
                  id === 'radio' && radioOn
                    ? 'border-[#F7C843] bg-[#F7C843]/22 text-[#F7C843]'
                    : 'border-[#EFE6D2]/28 bg-[#15110F]/86 text-[#EFE6D2]/85 hover:border-[#F7C843] hover:text-[#F7C843]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-contact-orbit-btn
            onClick={onToggleOrbitEnding}
            className="self-start bg-transparent border-0 p-0 poster-body text-[12.5px] text-[#85E2D7] hover:text-[#F7C843] underline underline-offset-4 cursor-pointer"
          >
            Rise to orbit →
          </button>
        </div>

        {/* RIGHT: Desktop Phone Frame (opens on "Your seat" / "Sit with me" so the Chai stall shines on arrival!) */}
        {chatOpen && (
          <div className="hidden md:flex flex-1 justify-end items-center pr-1">
            {renderPhoneFrame(false)}
          </div>
        )}
      </div>

      {/* MOBILE FULL-SCREEN CHAT (375px, portaled above transformed HUD wrapper) */}
      {chatOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="md:hidden fixed inset-0 z-[96]">
            {renderPhoneFrame(true)}
          </div>,
          document.body,
        )}

      {/* Toast: "Copied" */}
      {copiedToast && (
        <div
          data-copied-toast
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[98] px-4 py-2 bg-[#3E8C84] border border-[#EFE6D2]/40 text-[#EFE6D2] poster-body text-[13.5px] font-bold shadow-xl pointer-events-none"
        >
          Copied
        </div>
      )}
    </>
  );
}
