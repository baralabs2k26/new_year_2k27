import { Heart, MailOpen, Sparkles, ExternalLink } from 'lucide-react';
import { getBaseSiteUrl } from '../utils/share';

interface ReceiverViewProps {
  senderName: string;
  message: string;
  envelopeOpened: boolean;
  onToggleEnvelope: () => void;
  onExploreWebsite: () => void;
  onCreateOwnWish: () => void;
  loading?: boolean;
  error?: string;
}

export function ReceiverView({
  senderName,
  message,
  envelopeOpened,
  onToggleEnvelope,
  onExploreWebsite,
  onCreateOwnWish,
  loading = false,
  error = '',
}: ReceiverViewProps) {
  const siteUrl = getBaseSiteUrl();

  if (loading) {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center p-6 pointer-events-none">
        <div className="surface-panel rounded-2xl px-8 py-7 text-center pointer-events-auto max-w-md w-full">
          <p className="font-display text-lg gold-gradient-text">Opening Your 2K27 Greeting...</p>
          <p className="text-xs text-[#c7c0b0] mt-2">Preparing your special New Year message</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center p-6 pointer-events-none">
        <div className="surface-panel rounded-2xl px-8 py-7 text-center pointer-events-auto max-w-md w-full flex flex-col gap-4">
          <h2 className="font-display text-xl gold-gradient-text">Greeting Not Found</h2>
          <p className="text-sm text-[#d4cdbe] leading-relaxed">{error}</p>
          <button
            type="button"
            onClick={onExploreWebsite}
            className="btn-gold py-2.5 px-5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            Explore Welcome to 2K27
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-center p-3.5 sm:p-6 overflow-y-auto pointer-events-none">
      <div className="pointer-events-auto w-full max-w-2xl flex flex-col items-center gap-4 sm:gap-5 my-auto">
        {!envelopeOpened ? (
          <div className="surface-panel rounded-2xl px-6 py-7 sm:px-10 text-center max-w-md w-full">
            <p className="text-[11px] sm:text-xs tracking-[0.2em] text-[#decb92]">
              A Special Message For You
            </p>
            <h1 className="font-display font-bold gold-gradient-text mt-2 text-[clamp(1.5rem,4vw,2rem)]">
              Welcome to 2K27
            </h1>
            <p className="text-sm text-[#d9d2c4] mt-3 leading-relaxed">
              {senderName} sent you a golden New Year envelope.
            </p>
            <button
              type="button"
              onClick={onToggleEnvelope}
              className="btn-gold mt-6 inline-flex items-center gap-2 py-3 px-6 rounded-xl text-sm font-semibold cursor-pointer min-h-[42px]"
            >
              <MailOpen className="w-4 h-4" />
              <span>Open Your Greeting</span>
            </button>
          </div>
        ) : (
          <div className="surface-panel rounded-2xl w-full p-5 sm:p-8 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 50% 0%, rgba(201,160,66,0.12), transparent 60%)',
              }}
            />

            <div className="relative z-10 text-center">
              <p className="text-[11px] sm:text-xs tracking-[0.22em] text-[#decb92]">
                A Special Message For You
              </p>
              <h1 className="font-display font-bold gold-gradient-text mt-2 text-[clamp(1.65rem,4.5vw,2.35rem)]">
                Welcome to 2K27
              </h1>
              <p className="text-sm sm:text-base text-[#f3ede0] mt-1">Happy New Year!</p>
            </div>

            <div className="relative z-10 w-24 h-px bg-[#c9a042]/45 mx-auto my-4 sm:my-5" />

            <div className="relative z-10 text-left space-y-2.5 sm:space-y-3">
              <p className="font-display text-xs sm:text-sm text-[#decb92]">Dear Friend,</p>
              <p className="text-sm sm:text-lg text-[#f3ede0] leading-relaxed whitespace-pre-wrap break-words max-h-[34dvh] overflow-y-auto wish-scroll pr-1">
                {message}
              </p>
            </div>

            <div className="relative z-10 mt-6 pt-4 border-t border-[#d4af37]/25 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onToggleEnvelope}
                className="text-xs text-[#c7c0b0] hover:text-[#f5cf6d] underline underline-offset-4 cursor-pointer"
              >
                Close envelope
              </button>
              <div className="inline-flex items-center gap-1.5 font-display text-base text-[#f5cf6d] font-semibold">
                <span>— With love, {senderName}</span>
                <Heart className="w-4 h-4 fill-[#e25d6c] text-[#e25d6c] shrink-0" />
              </div>
            </div>
          </div>
        )}

        {/* Re-entry & Create Your Own Wish Footer Card */}
        <div className="surface-panel-soft rounded-xl px-6 py-4 text-center w-full max-w-2xl">
          <p className="text-xs sm:text-sm text-[#dfd8c8]">
            Want to experience the magic of 2K27?
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-3">
            <button
              type="button"
              onClick={onExploreWebsite}
              className="btn-gold inline-flex items-center gap-2 py-2.5 px-5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>Explore Welcome to 2K27</span>
            </button>
            <button
              type="button"
              onClick={onCreateOwnWish}
              className="btn-ghost py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              Send Your Own Wish
            </button>
          </div>
          {siteUrl && (
            <div className="mt-3 text-[11px] text-[#b9b2a4] flex items-center justify-center gap-1.5 flex-wrap">
              <span>Visit our website:</span>
              <a
                href={siteUrl}
                onClick={(e) => {
                  e.preventDefault();
                  onExploreWebsite();
                }}
                className="text-[#f5cf6d] hover:underline inline-flex items-center gap-1 break-all"
              >
                <span>{siteUrl}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
