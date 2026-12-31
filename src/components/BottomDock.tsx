import {
  ChevronDown,
  ChevronUp,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Sparkles,
} from 'lucide-react';
import { JOURNEY_STEPS, type JourneyStage } from '../data/content';

interface BottomDockProps {
  stage: JourneyStage;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate: (stage: JourneyStage) => void;
  onLaunchFireworks: () => void;
  musicPlaying: boolean;
  musicMuted: boolean;
  volume: number;
  onToggleMusic: () => void;
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
}

export function BottomDock({
  stage,
  collapsed,
  onToggleCollapse,
  onNavigate,
  onLaunchFireworks,
  musicPlaying,
  musicMuted,
  volume,
  onToggleMusic,
  onToggleMute,
  onVolumeChange,
}: BottomDockProps) {
  return (
    <div
      className="fixed bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none w-[min(940px,95vw)]"
    >
      {/* Collapse / Expand toggle handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show controls' : 'Hide controls'}
        className="pointer-events-auto mb-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-t-md surface-panel-soft text-[11px] font-medium tracking-wider text-[#decb92] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d4af55]"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Show Controls' : 'Hide Controls'}</span>
      </button>

      {/* Main collapsible horizontal dock — adapts smoothly to mobile portrait & desktop */}
      <div
        className={`pointer-events-auto surface-panel rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 transition-all duration-300 max-w-full ${
          collapsed
            ? 'opacity-0 translate-y-6 pointer-events-none h-0 py-0 overflow-hidden border-0'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2.5 justify-center max-w-full">
          {/* Chapter navigation (single-line scrollable on narrow phones) */}
          <nav
            aria-label="Journey chapters"
            className="flex items-center gap-1 overflow-x-auto max-w-[88vw] sm:max-w-none pb-0.5 sm:pb-0"
          >
            {JOURNEY_STEPS.map((step) => {
              const active = stage === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onNavigate(step.id)}
                  className={`px-2.5 py-1.5 min-h-[34px] rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d4af55] ${
                    active
                      ? 'bg-[#c9a042] text-[#090b12] font-semibold'
                      : 'text-[#d8d1c2] hover:text-[#e9cf84] hover:bg-white/5'
                  }`}
                >
                  {step.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden sm:block w-px h-5 bg-[#c9a042]/25 shrink-0" />

          {/* Action + Audio row */}
          <div className="flex items-center justify-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLaunchFireworks}
              title="Launch fireworks salvo"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg btn-ghost text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d4af55]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#d9b85b]" />
              <span>Fireworks</span>
            </button>

            <div className="w-px h-4 bg-[#c9a042]/25 shrink-0" />

            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={musicPlaying ? 'Pause music' : 'Play music'}
              title={musicPlaying ? 'Pause ambient music' : 'Play ambient music'}
              className="p-2 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg btn-ghost text-[#d9b85b] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d4af55]"
            >
              {musicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={musicMuted ? 'Unmute audio' : 'Mute audio'}
              title={musicMuted ? 'Unmute' : 'Mute'}
              className="p-2 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#d8d1c2] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d4af55]"
            >
              {musicMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-[#9a9690]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={musicMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Volume"
              className="gold-range w-14 hidden md:block cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
