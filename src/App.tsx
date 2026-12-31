import { useCallback, useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import gsap from 'gsap';
import {
  ChevronLeft,
  ChevronRight,
  Mail,
  RotateCcw,
  Share2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { BottomDock } from './components/BottomDock';
import { CountdownWidget } from './components/CountdownWidget';
import { QuoteCharacterShowcase } from './components/QuoteCharacterShowcase';
import { ReceiverView } from './components/ReceiverView';
import { WishCreatorModal } from './components/WishCreatorModal';
import {
  JOURNEY_STEPS,
  LIFE_QUOTES,
  ORB_WISHES,
  SURPRISE_MESSAGES,
  type JourneyStage,
} from './data/content';
import { NewYearSceneEngine } from './three/sceneEngine';
import {
  copyToClipboard,
  fetchStoredWish,
  getBaseSiteUrl,
  readWishParamsFromUrl,
  triggerNativeShare,
} from './utils/share';

const NAME_STORAGE_KEY = 'welcome_2k27_visitor_name';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NewYearSceneEngine | null>(null);
  const stageCardRef = useRef<HTMLDivElement | null>(null);

  // Visitor & Journey state
  const [stage, setStage] = useState<JourneyStage>('entry');
  const [visitorName, setVisitorName] = useState<string>(() => {
    try {
      return sessionStorage.getItem(NAME_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [nameInput, setNameInput] = useState<string>(visitorName);
  const [nameError, setNameError] = useState<string>('');
  const [quoteIdx, setQuoteIdx] = useState<number>(0);

  // Interactive states
  const [surpriseMsg, setSurpriseMsg] = useState<string>('');
  const [surpriseIdx, setSurpriseIdx] = useState<number>(0);
  const [orbMsg, setOrbMsg] = useState<string>('');
  const [orbIdx, setOrbIdx] = useState<number>(0);

  // UI Chrome states
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [wishModalOpen, setWishModalOpen] = useState<boolean>(false);
  const [musicPlaying, setMusicPlaying] = useState<boolean>(false);
  const [musicMuted, setMusicMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.45);
  const [toast, setToast] = useState<string>('');
  const [webglFallback, setWebglFallback] = useState<boolean>(false);

  // Receiver state (when opening ?from=&message= or ?wish=<id>)
  const [receiverSender, setReceiverSender] = useState<string>('');
  const [receiverMessage, setReceiverMessage] = useState<string>('');
  const [receiverLoading, setReceiverLoading] = useState<boolean>(false);
  const [receiverError, setReceiverError] = useState<string>('');
  const [envelopeOpened, setEnvelopeOpened] = useState<boolean>(false);

  const showToast = useCallback((text: string) => {
    setToast(text);
    window.setTimeout(() => {
      setToast((curr) => (curr === text ? '' : curr));
    }, 3200);
  }, []);

  const revealOrbWish = useCallback(() => {
    setOrbIdx((prev) => {
      const msg = ORB_WISHES[prev % ORB_WISHES.length];
      setOrbMsg(msg);
      return prev + 1;
    });
    soundEngine.playChime();
  }, []);

  const handleEnvelopeToggle = useCallback(() => {
    setEnvelopeOpened((prev) => {
      const next = !prev;
      engineRef.current?.setEnvelopeOpen(next);
      if (next) soundEngine.playChime();
      return next;
    });
  }, []);

  // Stable refs for Three.js callbacks
  const orbCallbackRef = useRef(revealOrbWish);
  const envCallbackRef = useRef<() => void>(() => {});
  orbCallbackRef.current = revealOrbWish;
  envCallbackRef.current = () => {
    if (stage === 'receiver') {
      handleEnvelopeToggle();
    } else if (stage === 'wish_creator') {
      setWishModalOpen(true);
    }
  };

  // Detect shared wish params immediately on first load (no name prompt for receiver!)
  useEffect(() => {
    const parsed = readWishParamsFromUrl();
    if (!parsed) return;

    if (parsed.kind === 'inline') {
      setReceiverSender(parsed.from);
      setReceiverMessage(parsed.message);
      setEnvelopeOpened(true);
      setStage('receiver');
      return;
    }

    setStage('receiver');
    setReceiverLoading(true);
    fetchStoredWish(parsed.id)
      .then((wish) => {
        setReceiverSender(wish.from);
        setReceiverMessage(wish.message);
        setEnvelopeOpened(true);
        engineRef.current?.setEnvelopeOpen(true);
      })
      .catch((err) => {
        setReceiverError(
          err instanceof Error ? err.message : 'Unable to load this New Year wish.'
        );
      })
      .finally(() => {
        setReceiverLoading(false);
      });
  }, []);

  // Mount Three.js scene ONCE in isolated ref container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    let engine: NewYearSceneEngine | null = null;
    try {
      engine = new NewYearSceneEngine(container, {
        onWishOrbClick: () => orbCallbackRef.current(),
        onEnvelopeClick: () => envCallbackRef.current(),
        onWebGLContextLost: () => setWebglFallback(true),
        onWebGLReady: () => setWebglFallback(false),
      });
      engineRef.current = engine;
    } catch {
      setWebglFallback(true);
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
      soundEngine.dispose();
    };
  }, []);

  // Sync stage and quote index to Three.js engine
  useEffect(() => {
    engineRef.current?.setStage(stage, quoteIdx);
    if (stage === 'receiver') {
      engineRef.current?.setEnvelopeOpen(envelopeOpened);
    } else if (stage === 'wish_creator') {
      engineRef.current?.setEnvelopeOpen(false);
    }
  }, [stage, quoteIdx, envelopeOpened]);

  // Subtle GSAP entrance transition when switching stages or quotes
  useEffect(() => {
    const el = stageCardRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const tween = gsap.fromTo(
      el,
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', clearProps: 'transform' }
    );
    return () => {
      tween.kill();
    };
  }, [stage, quoteIdx, envelopeOpened]);

  // Preload adjacent quote character artwork for instant transitions
  useEffect(() => {
    if (stage !== 'quotes') return;
    [quoteIdx + 1, quoteIdx - 1].forEach((idx) => {
      const q = LIFE_QUOTES[idx];
      if (!q) return;
      [q.character.imageSrc, q.companionCharacter?.imageSrc].forEach((src) => {
        if (!src) return;
        const img = new Image();
        img.src = src;
      });
    });
  }, [stage, quoteIdx]);

  // Keyboard shortcuts: H toggles dock, ArrowLeft/Right steps through quotes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'h' || e.key === 'H') {
        if (stage !== 'entry' && stage !== 'receiver') {
          setDockCollapsed((prev) => !prev);
        }
      } else if (stage === 'quotes') {
        if (e.key === 'ArrowRight') {
          setQuoteIdx((prev) => Math.min(LIFE_QUOTES.length - 1, prev + 1));
        } else if (e.key === 'ArrowLeft') {
          setQuoteIdx((prev) => Math.max(0, prev - 1));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage]);

  const handleEnterExperience = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) {
      setNameError('Please enter your name to begin your 2K27 journey.');
      return;
    }
    if (cleaned.length > 48) {
      setNameError('Please keep your name under 48 characters.');
      return;
    }
    setNameError('');
    setVisitorName(cleaned);
    try {
      sessionStorage.setItem(NAME_STORAGE_KEY, cleaned);
    } catch {
      // Ignore storage failures
    }
    soundEngine.playChime();
    setStage('welcome');
  };

  const handleNavigate = (nextStage: JourneyStage) => {
    if (nextStage === 'quotes') {
      setQuoteIdx(0);
    }
    setStage(nextStage);
  };

  const handleNextQuote = () => {
    if (quoteIdx < LIFE_QUOTES.length - 1) {
      setQuoteIdx((i) => i + 1);
      engineRef.current?.setQuoteIndex(quoteIdx + 1);
    } else {
      setStage('interactive');
    }
  };

  const handlePrevQuote = () => {
    if (quoteIdx > 0) {
      setQuoteIdx((i) => i - 1);
      engineRef.current?.setQuoteIndex(quoteIdx - 1);
    } else {
      setStage('welcome');
    }
  };

  const handleSurprise = () => {
    const msg = SURPRISE_MESSAGES[surpriseIdx % SURPRISE_MESSAGES.length];
    setSurpriseIdx((i) => i + 1);
    setSurpriseMsg(msg);
    soundEngine.playChime();
    engineRef.current?.triggerGoldenBurstAtCenter();
  };

  const handleToggleMusic = () => {
    const nowPlaying = soundEngine.toggleMusic();
    setMusicPlaying(nowPlaying);
    if (nowPlaying && musicMuted) {
      setMusicMuted(false);
      soundEngine.setMuted(false);
    }
  };

  const handleToggleMute = () => {
    setMusicMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    soundEngine.setVolume(val);
    if (val > 0 && musicMuted) {
      setMusicMuted(false);
      soundEngine.setMuted(false);
    }
  };

  const handleExploreFromReceiver = () => {
    // Strip wish query params cleanly without reloading page
    const cleanUrl = getBaseSiteUrl();
    window.history.replaceState({}, '', cleanUrl);
    setReceiverSender('');
    setReceiverMessage('');
    setReceiverError('');
    setEnvelopeOpened(false);
    if (visitorName) {
      setStage('welcome');
    } else {
      engineRef.current?.resetEntryPortal();
      setStage('entry');
    }
  };

  const handleStartAgain = () => {
    setQuoteIdx(0);
    setSurpriseMsg('');
    setOrbMsg('');
    setEnvelopeOpened(false);
    engineRef.current?.resetEntryPortal();
    setStage(visitorName ? 'welcome' : 'entry');
  };

  const handleShareSite = async () => {
    const url = getBaseSiteUrl();
    const res = await triggerNativeShare(url);
    if (res === 'shared') {
      showToast('Share sheet opened.');
    } else if (res === 'unsupported') {
      const ok = await copyToClipboard(url);
      showToast(ok ? 'Website link copied to clipboard.' : 'Copy the address bar link to share.');
    }
  };

  const activeStepIndex = JOURNEY_STEPS.findIndex((s) => s.id === stage);
  const currentQuote = LIFE_QUOTES[quoteIdx];
  const displayName = visitorName || 'Friend';

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#05070e]">
      {/* Isolated Full-Bleed Real-Time Three.js WebGL Viewport */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full z-0"
        aria-label="Interactive 3D New Year 2027 World"
      />

      {/* Graceful fallback backdrop if WebGL context is unavailable */}
      {webglFallback && (
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(45,30,72,0.45) 0%, rgba(10,16,32,0.92) 48%, #05070e 100%)',
          }}
        />
      )}

      {/* Subtle cinematic vignette scrim (non-blocking) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 40%, rgba(3,4,10,0.62) 100%)',
        }}
      />

      {/* Minimal Top Bar Contract (only during main journey) */}
      {stage !== 'entry' && stage !== 'receiver' && (
        <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-4 px-4 sm:px-8 py-3 sm:py-4 pointer-events-none">
          <button
            type="button"
            onClick={() => handleNavigate('welcome')}
            className="pointer-events-auto font-display text-xs sm:text-sm md:text-base font-bold tracking-[0.16em] gold-gradient-text whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d4af55]"
          >
            Welcome to 2K27
          </button>

          <div className="flex items-center gap-2 sm:gap-3 text-[11px] sm:text-xs text-[#d7cfc0] whitespace-nowrap shrink-0 max-w-[48vw]">
            <span className="truncate">{displayName}</span>
            <span aria-hidden="true" className="text-[#c9a042]/50">
              ·
            </span>
            <span className="tabular-nums text-[#decb92] shrink-0">
              {activeStepIndex >= 0 ? activeStepIndex + 1 : 1} / {JOURNEY_STEPS.length}
            </span>
          </div>
        </header>
      )}

      {/* ==================== STAGE 1: CINEMATIC ENTRY ==================== */}
      {stage === 'entry' && (
        <main className="fixed inset-0 z-20 flex flex-col items-center justify-end sm:justify-center p-5 sm:p-8 pb-10 pointer-events-none">
          <div
            ref={stageCardRef}
            className="pointer-events-auto surface-panel rounded-2xl w-full max-w-md px-6 py-7 sm:px-8 sm:py-8 text-center"
          >
            <p className="text-xs tracking-[0.2em] text-[#e9d59b]">
              Welcome to 2K27
            </p>
            <h1 className="font-display text-2xl sm:text-[26px] font-semibold leading-snug text-[#f8f4ea] mt-3 [text-wrap:balance]">
              Every New Beginning Starts With A Moment...
            </h1>
            <p className="text-sm text-[#cfc8b8] mt-3">
              Before we begin, what&apos;s your name?
            </p>

            <form onSubmit={handleEnterExperience} className="mt-6 flex flex-col gap-3">
              <label htmlFor="visitor-name-input" className="sr-only">
                Your name
              </label>
              <input
                id="visitor-name-input"
                type="text"
                autoComplete="given-name"
                maxLength={48}
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (nameError) setNameError('');
                }}
                placeholder="Enter your name"
                className="w-full px-4 py-3 rounded-xl bg-[#0c1122] border border-[#d4af37]/35 text-[#f8f4ea] placeholder:text-[#84899a] text-center text-sm focus:outline-none focus:border-[#f5cf6d]"
              />

              {nameError && (
                <p role="alert" className="text-xs text-[#ff9aa2]">
                  {nameError}
                </p>
              )}

              <button
                type="submit"
                className="btn-gold w-full py-3 px-6 rounded-xl font-display text-sm font-bold tracking-[0.2em] cursor-pointer"
              >
                ENTER
              </button>
            </form>
          </div>
        </main>
      )}

      {/* ==================== STAGE 2: GRAND 2027 WELCOME ==================== */}
      {stage === 'welcome' && (
        <main className="fixed inset-0 z-10 flex flex-col items-center justify-between px-4 sm:px-6 pt-16 sm:pt-20 pb-36 sm:pb-32 pointer-events-none">
          <div ref={stageCardRef} className="text-center max-w-3xl pointer-events-none">
            <p className="text-[11px] sm:text-xs tracking-[0.26em] text-[#decb92]">
              WELCOME TO 2K27
            </p>
            <h1 className="font-display font-bold gold-gradient-text mt-2 leading-tight [text-wrap:balance] text-[clamp(1.65rem,5vw,3.15rem)]">
              Happy New Year, {displayName}!
            </h1>
            <p className="font-display text-xs sm:text-sm md:text-base tracking-[0.14em] text-[#f3ede0] mt-2 sm:mt-3">
              A NEW YEAR. A NEW BEGINNING.
            </p>
            <p className="text-xs sm:text-sm text-[#cfc8b8] mt-1">
              365 New Opportunities. 365 New Dreams.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={() => handleNavigate('quotes')}
              className="btn-gold inline-flex items-center gap-2 py-2.5 px-5 sm:px-6 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <span>Begin the Journey</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.triggerCelebrationSalvo(5)}
              className="btn-ghost inline-flex items-center gap-2 py-2.5 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <Sparkles className="w-4 h-4 text-[#d9b85b]" />
              <span>Launch Fireworks</span>
            </button>
          </div>
        </main>
      )}

      {/* ==================== STAGE 3: INSPIRATIONAL LIFE QUOTES ==================== */}
      {stage === 'quotes' && (
        <main className="fixed inset-0 z-10 flex flex-col items-center justify-between px-4 sm:px-6 pt-14 sm:pt-16 pb-32 sm:pb-32 pointer-events-none">
          {/* Upper-center quote card keeps open central pathway and flanking 2D characters clear */}
          <div
            ref={stageCardRef}
            className="pointer-events-auto surface-panel rounded-2xl max-w-[min(92vw,680px)] w-full px-5 py-4 sm:px-8 sm:py-6 text-center mt-1 sm:mt-2"
          >
            <p className="text-[11px] tracking-[0.18em] text-[#decb92]">
              {currentQuote.chapter} · {currentQuote.environmentName}
            </p>

            <blockquote className="font-display font-semibold text-[#f3ede0] leading-snug mt-2.5 sm:mt-3 [text-wrap:balance] text-[clamp(1.05rem,2.6vw,1.72rem)]">
              &ldquo;{currentQuote.text}&rdquo;
            </blockquote>

            {/* Quote progress dots + compact navigation */}
            <div className="flex items-center justify-between gap-3 mt-3.5 sm:mt-4 pt-3 sm:pt-3.5 border-t border-[#c9a042]/20">
              <button
                type="button"
                onClick={handlePrevQuote}
                className="btn-ghost inline-flex items-center gap-1 py-2 px-3 sm:px-4 rounded-lg text-[11px] sm:text-xs font-medium cursor-pointer whitespace-nowrap min-h-[36px]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              <div className="flex items-center gap-1.5" aria-label="Quote progress">
                {LIFE_QUOTES.map((q, i) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setQuoteIdx(i);
                      engineRef.current?.setQuoteIndex(i);
                    }}
                    aria-label={`View quote ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      i === quoteIdx
                        ? 'w-5 sm:w-6 bg-[#d4af55]'
                        : 'w-1.5 sm:w-2 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleNextQuote}
                className="btn-gold inline-flex items-center gap-1 py-2 px-3 sm:px-4 rounded-lg text-[11px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap min-h-[36px]"
              >
                <span>{quoteIdx === LIFE_QUOTES.length - 1 ? 'Explore 3D' : 'Next'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Mobile portrait: compact centered frameless 2D character(s) directly below quote card */}
          <QuoteCharacterShowcase
            character={currentQuote.character}
            companionCharacter={currentQuote.companionCharacter}
            quoteId={currentQuote.id}
            variant="inline"
          />

          {/* Desktop/tablet: unboxed greeting labels paired with 3D pathway cutouts */}
          <QuoteCharacterShowcase
            character={currentQuote.character}
            companionCharacter={currentQuote.companionCharacter}
            quoteId={currentQuote.id}
            variant="flank"
          />

          <div className="h-2 sm:h-4 pointer-events-none" aria-hidden="true" />
        </main>
      )}

      {/* ==================== STAGE 4: INTERACTIVE 3D SANCTUARY ==================== */}
      {stage === 'interactive' && (
        <main className="fixed inset-0 z-10 flex flex-col items-center justify-between px-4 sm:px-6 pt-16 sm:pt-20 pb-36 sm:pb-32 pointer-events-none">
          <div
            ref={stageCardRef}
            className="pointer-events-auto surface-panel-soft rounded-2xl px-5 py-3.5 sm:px-8 sm:py-4 text-center max-w-[min(92vw,520px)]"
          >
            <CountdownWidget />
            <p className="text-[11px] text-[#c7c0b0] mt-2">
              Tap sky for fireworks · Tap the crystal orb for a wish
            </p>
          </div>

          <div className="pointer-events-auto flex flex-col items-center gap-2.5 max-w-xl w-full">
            {(surpriseMsg || orbMsg) && (
              <div className="surface-panel rounded-xl px-4 py-3 text-center w-full">
                <p className="text-[11px] tracking-[0.18em] text-[#decb92] mb-1">
                  {surpriseMsg ? 'Magical Surprise' : 'Wishing Orb Message'}
                </p>
                <p className="text-xs sm:text-sm text-[#f3ede0] leading-relaxed">
                  {surpriseMsg || orbMsg}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleSurprise}
                className="btn-gold inline-flex items-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap min-h-[38px]"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Magical Surprise</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSurpriseMsg('');
                  revealOrbWish();
                  engineRef.current?.triggerCelebrationSalvo(2);
                }}
                className="btn-ghost inline-flex items-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap min-h-[38px]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#d9b85b]" />
                <span>Wishing Orb</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('personal')}
                className="btn-ghost inline-flex items-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap min-h-[38px]"
              >
                <span>Personal Letter</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ==================== STAGE 5: PERSONALIZED NEW YEAR MESSAGE ==================== */}
      {stage === 'personal' && (
        <main className="fixed inset-0 z-10 flex flex-col items-center justify-center px-4 sm:px-6 pt-14 pb-36 sm:pb-32 pointer-events-none">
          <div
            ref={stageCardRef}
            className="pointer-events-auto surface-panel rounded-2xl max-w-[min(92vw,660px)] w-full px-6 py-7 sm:px-10 sm:py-9 max-h-[70dvh] overflow-y-auto wish-scroll"
          >
            <p className="text-xs tracking-[0.22em] text-[#decb92] text-center">
              A Note For Your Year Ahead
            </p>
            <div className="w-16 h-px bg-[#c9a042]/45 mx-auto my-4" />

            <h2 className="font-display font-semibold gold-gradient-text text-[clamp(1.35rem,3vw,1.95rem)]">
              Dear {displayName},
            </h2>

            <div className="mt-4 space-y-3.5 text-sm sm:text-base text-[#ebe5d5] leading-relaxed">
              <p>
                May this year bring you happiness, courage, success, peace and countless beautiful
                memories.
              </p>
              <p>
                May every challenge make you stronger and every dream bring you closer to your
                destiny.
              </p>
              <p className="font-display text-base sm:text-lg text-[#e0be6c] pt-1">
                Your next chapter starts now.
              </p>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => handleNavigate('wish_creator')}
                className="btn-gold inline-flex items-center gap-2 py-2.5 px-5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                <span>Send a Wish to Someone</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ==================== STAGE 6: SPREAD HAPPINESS, SHARE LOVE ==================== */}
      {stage === 'wish_creator' && (
        <main className="fixed inset-0 z-10 flex flex-col items-center justify-between px-4 sm:px-6 pt-16 sm:pt-20 pb-36 sm:pb-32 pointer-events-none">
          <div ref={stageCardRef} className="text-center max-w-xl pointer-events-none">
            <h2 className="font-display font-bold gold-gradient-text leading-tight text-[clamp(1.6rem,4vw,2.6rem)]">
              Spread Happiness, Share Love!
            </h2>
            <p className="text-xs sm:text-base text-[#d8d1c2] mt-2">
              Someone special deserves a beautiful start to 2027. Send them your wishes!
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={() => setWishModalOpen(true)}
              className="btn-gold inline-flex items-center gap-2 py-2.5 sm:py-3 px-5 sm:px-6 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap min-h-[42px]"
            >
              <Mail className="w-4 h-4" />
              <span>Send a New Year Wish</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('finale')}
              className="btn-ghost inline-flex items-center gap-2 py-2.5 sm:py-3 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap min-h-[42px]"
            >
              <span>Grand Finale</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </main>
      )}

      {/* ==================== STAGE 7: GRAND FINAL ENDING ==================== */}
      {stage === 'finale' && (
        <main className="fixed inset-0 z-10 flex flex-col items-center justify-between px-4 sm:px-6 pt-16 sm:pt-20 pb-36 sm:pb-32 pointer-events-none">
          <div ref={stageCardRef} className="text-center max-w-2xl pointer-events-none">
            <p className="text-[11px] sm:text-sm tracking-[0.26em] text-[#decb92]">
              THE BEST IS YET TO COME.
            </p>
            <h2 className="font-display font-bold gold-gradient-text mt-2 leading-tight [text-wrap:balance] text-[clamp(1.65rem,4.6vw,3rem)]">
              Make 2027 Your Best Chapter.
            </h2>
            <p className="text-sm sm:text-base text-[#ebe5d5] mt-2 sm:mt-3">Thank You For Being Here!</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={() => setWishModalOpen(true)}
              className="btn-gold inline-flex items-center gap-2 py-2.5 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <Mail className="w-4 h-4" />
              <span>Create Your Own Wish</span>
            </button>

            <button
              type="button"
              onClick={handleShareSite}
              className="btn-ghost inline-flex items-center gap-2 py-2.5 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <Share2 className="w-4 h-4 text-[#d9b85b]" />
              <span>Share With Friends</span>
            </button>

            <button
              type="button"
              onClick={handleStartAgain}
              className="btn-ghost inline-flex items-center gap-2 py-2.5 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Start Again</span>
            </button>
          </div>
        </main>
      )}

      {/* ==================== RECEIVER EXPERIENCE ==================== */}
      {stage === 'receiver' && (
        <ReceiverView
          senderName={receiverSender}
          message={receiverMessage}
          envelopeOpened={envelopeOpened}
          onToggleEnvelope={handleEnvelopeToggle}
          onExploreWebsite={handleExploreFromReceiver}
          onCreateOwnWish={() => setWishModalOpen(true)}
          loading={receiverLoading}
          error={receiverError}
        />
      )}

      {/* Collapsible Bottom Control Dock (hidden on Entry & Receiver so scenes stay pristine) */}
      {stage !== 'entry' && stage !== 'receiver' && (
        <BottomDock
          stage={stage}
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
          onNavigate={handleNavigate}
          onLaunchFireworks={() => engineRef.current?.triggerCelebrationSalvo(5)}
          musicPlaying={musicPlaying}
          musicMuted={musicMuted}
          volume={volume}
          onToggleMusic={handleToggleMusic}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
        />
      )}

      {/* Wish Creator Modal */}
      <WishCreatorModal
        isOpen={wishModalOpen}
        defaultSenderName={visitorName}
        onClose={() => setWishModalOpen(false)}
        onWishGenerated={() => {
          soundEngine.playChime();
          engineRef.current?.triggerCelebrationSalvo(3);
        }}
        onPreviewWish={(from, message) => {
          setWishModalOpen(false);
          setReceiverSender(from);
          setReceiverMessage(message);
          setReceiverError('');
          setEnvelopeOpened(true);
          setStage('receiver');
        }}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 surface-panel rounded-lg px-4 py-2 text-xs text-[#f5cf6d] whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Vercel Web Analytics */}
      <Analytics />
    </div>
  );
}
