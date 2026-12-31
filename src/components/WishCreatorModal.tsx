import { useEffect, useState } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  ExternalLink,
  MessageCircle,
  Eye,
  Heart,
} from 'lucide-react';
import {
  buildWhatsAppShareUrl,
  copyToClipboard,
  generateShareableWishUrl,
  isLocalOrigin,
  triggerNativeShare,
} from '../utils/share';

interface WishCreatorModalProps {
  isOpen: boolean;
  defaultSenderName: string;
  onClose: () => void;
  onPreviewWish: (from: string, message: string) => void;
  onWishGenerated: () => void;
}

export function WishCreatorModal({
  isOpen,
  defaultSenderName,
  onClose,
  onPreviewWish,
  onWishGenerated,
}: WishCreatorModalProps) {
  const [senderName, setSenderName] = useState(defaultSenderName);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [shareResult, setShareResult] = useState<{
    url: string;
    storageMode: 'url' | 'server';
    from: string;
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareStatus, setShareStatus] = useState('');

  useEffect(() => {
    if (isOpen && !senderName && defaultSenderName) {
      setSenderName(defaultSenderName);
    }
  }, [isOpen, defaultSenderName, senderName]);

  if (!isOpen) return null;

  const previewName = senderName.trim() || 'Your Name';
  const previewMsg =
    message.trim() ||
    'Happy New Year 2027! May all your dreams come true. Keep smiling always!';

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setShareStatus('');
    setCopied(false);

    if (!senderName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!message.trim()) {
      setError('Please write a personal New Year message.');
      return;
    }

    setGenerating(true);
    try {
      const result = await generateShareableWishUrl(senderName, message);
      setShareResult({
        ...result,
        from: senderName.trim(),
        message: message.trim(),
      });
      onWishGenerated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate link right now.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!shareResult) return;
    const ok = await copyToClipboard(shareResult.url);
    if (ok) {
      setCopied(true);
      setShareStatus('Link copied to your clipboard.');
      window.setTimeout(() => setCopied(false), 3000);
    } else {
      setShareStatus('Could not auto-copy. Please select and copy the link manually.');
    }
  };

  const handleNativeShare = async () => {
    if (!shareResult) return;
    const outcome = await triggerNativeShare(shareResult.url);
    if (outcome === 'shared') {
      setShareStatus('Share sheet opened — complete sending in your chosen app.');
    } else if (outcome === 'unsupported') {
      setShareStatus('Direct sharing is unavailable on this browser. Use WhatsApp or Copy Link.');
    }
  };

  const handleReset = () => {
    setShareResult(null);
    setError('');
    setCopied(false);
    setShareStatus('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wish-creator-heading"
    >
      <div className="surface-panel rounded-2xl w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#c9a042]/20">
          <div>
            <h2
              id="wish-creator-heading"
              className="font-display text-base sm:text-xl font-semibold gold-gradient-text"
            >
              Create Your 2K27 Wish Card
            </h2>
            <p className="text-[11px] sm:text-xs text-[#c7c0b0] mt-0.5">
              Supports English, தமிழ் (Tamil), emojis, and special characters
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wish creator"
            className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#c7c0b0] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto wish-scroll p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 items-stretch">
          {/* Left column: Form or Share confirmation */}
          {!shareResult ? (
            <form onSubmit={handleGenerate} className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="wish-sender-name"
                  className="block text-xs font-medium text-[#e9d59b] mb-1.5"
                >
                  Sender Name
                </label>
                <input
                  id="wish-sender-name"
                  type="text"
                  maxLength={80}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0d1224] border border-[#d4af37]/30 text-[#f8f4ea] placeholder:text-[#7f8394] text-sm focus:outline-none focus:border-[#f5cf6d]"
                />
              </div>

              <div className="flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="wish-personal-message"
                    className="text-xs font-medium text-[#e9d59b]"
                  >
                    Personal Message
                  </label>
                  <span className="text-[11px] text-[#9b988e] tabular-nums">
                    {message.length} / 10000
                  </span>
                </div>
                <textarea
                  id="wish-personal-message"
                  rows={6}
                  maxLength={10000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Happy New Year 2027! May all your dreams come true. Keep smiling always!"
                  className="w-full flex-1 min-h-[140px] px-3.5 py-3 rounded-lg bg-[#0d1224] border border-[#d4af37]/30 text-[#f8f4ea] placeholder:text-[#7f8394] text-sm leading-relaxed focus:outline-none focus:border-[#f5cf6d] resize-y"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-[#ff9aa2]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={generating}
                className="btn-gold w-full py-3 px-5 rounded-xl font-semibold text-sm tracking-wide cursor-pointer disabled:opacity-60"
              >
                {generating ? 'Generating Link...' : 'Generate & Share Your Wish'}
              </button>
            </form>
          ) : (
            <div className="flex flex-col gap-4 justify-between">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-[#f5cf6d]">
                  <Check className="w-5 h-5 shrink-0" />
                  <h3 className="font-display text-base font-semibold">
                    Your Shareable Link Is Ready
                  </h3>
                </div>
                <p className="text-xs text-[#c7c0b0] leading-relaxed">
                  {shareResult.storageMode === 'server'
                    ? 'Because your message is wonderfully long, it was safely saved so every single word arrives intact on any device.'
                    : 'Your exact name and complete message are securely encoded inside this unique link — ready to open on any device.'}
                </p>

                {isLocalOrigin() && (
                  <p className="text-[11px] text-[#e9c46a] bg-[#2a2210] border border-[#d4af37]/30 rounded-lg px-3 py-2">
                    Note: Share links automatically use your live deployed website domain once published.
                  </p>
                )}

                <div className="p-3 rounded-lg bg-[#0a0e1d] border border-[#d4af37]/25 break-all text-xs text-[#dfd8c8] max-h-24 overflow-y-auto wish-scroll select-all">
                  {shareResult.url}
                </div>

                {/* Sharing actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="btn-gold inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied!' : 'Copy Link'}</span>
                  </button>

                  <a
                    href={buildWhatsAppShareUrl(shareResult.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1d5e3c] hover:bg-[#237047] border border-[#34a869]/40 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                    <ExternalLink className="w-3 h-3 opacity-80" />
                  </a>

                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="btn-ghost inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4 text-[#f5cf6d]" />
                    <span>Share via App</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPreviewWish(shareResult.from, shareResult.message)}
                    className="btn-ghost inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-4 h-4 text-[#f5cf6d]" />
                    <span>Preview Receiver View</span>
                  </button>
                </div>

                {shareStatus && (
                  <p className="text-xs text-[#e9d59b] pt-1" role="status">
                    {shareStatus}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="text-xs text-[#c7c0b0] hover:text-[#f5cf6d] underline underline-offset-4 self-start cursor-pointer"
              >
                Create another greeting
              </button>
            </div>
          )}

          {/* Right column: Live Greeting Card Preview */}
          <div className="flex flex-col">
            <div className="text-xs font-medium text-[#c7c0b0] mb-1.5">Live Preview</div>
            <div className="flex-1 rounded-xl border border-[#d4af37]/40 bg-[#0b1022] p-6 flex flex-col justify-between relative overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 50% 0%, rgba(245,207,109,0.16), transparent 62%)',
                }}
              />
              <div className="relative z-10 text-center">
                <p className="text-[11px] tracking-[0.22em] text-[#e9d59b]">
                  A Special Message For You
                </p>
                <h3 className="font-display text-2xl font-bold gold-gradient-text mt-2">
                  Welcome to 2K27
                </h3>
                <p className="text-sm text-[#e8e1d1] mt-1">Happy New Year!</p>
                <div className="w-16 h-px bg-[#d4af37]/45 mx-auto my-4" />
                <p className="text-xs text-[#c7c0b0] text-left mb-2">Dear Friend,</p>
                <p className="text-sm sm:text-[15px] text-[#f8f4ea] text-left leading-relaxed whitespace-pre-wrap break-words max-h-48 overflow-y-auto wish-scroll">
                  {previewMsg}
                </p>
              </div>

              <div className="relative z-10 pt-5 mt-4 border-t border-[#d4af37]/20 flex items-center justify-end gap-1.5 text-sm text-[#f5cf6d] font-medium">
                <span>— With love, {previewName}</span>
                <Heart className="w-3.5 h-3.5 fill-[#e25d6c] text-[#e25d6c] shrink-0" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
