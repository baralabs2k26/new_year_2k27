import { useEffect, useState } from 'react';
import type { Character2DAsset } from '../data/characterAssets';

interface QuoteCharacterShowcaseProps {
  character: Character2DAsset;
  companionCharacter?: Character2DAsset;
  quoteId: number;
  /** Desktop/tablet greeting anchor paired with 3D pathway standee vs frameless mobile cutout */
  variant: 'flank' | 'inline';
}

function CharacterCutoutImage({
  character,
  className,
}: {
  character: Character2DAsset;
  className: string;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [character.imageSrc]);

  if (!character.imageSrc || hasError) {
    return (
      <div className="px-3 py-2 text-center text-[11px] text-[#cfc8b8]/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
        <span className="block font-medium text-[#e0be6c]">{character.name}</span>
        <span className="block text-[10px] mt-0.5">
          {character.pendingCleanCutout ? 'Awaiting plain-background upload' : 'Artwork unavailable'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={character.imageSrc}
      alt={character.alt}
      draggable={false}
      onError={() => setHasError(true)}
      style={{
        aspectRatio: `${character.naturalWidth} / ${character.naturalHeight}`,
      }}
      className={className}
    />
  );
}

/**
 * Displays transparent character artwork directly without rectangular frames,
 * borders, cards, or solid background panels.
 */
export function QuoteCharacterShowcase({
  character,
  companionCharacter,
  quoteId,
  variant,
}: QuoteCharacterShowcaseProps) {
  const isLeft = character.side === 'left';

  if (variant === 'flank') {
    return (
      <>
        <aside
          key={`flank-greeting-${quoteId}-${character.id}`}
          aria-label={`${character.name} greeting`}
          className={`hidden md:flex [@media(max-height:540px)]:hidden fixed z-10 bottom-[118px] lg:bottom-[128px] pointer-events-none ${
            isLeft
              ? 'left-6 lg:left-[clamp(28px,5.5vw,92px)]'
              : 'right-6 lg:right-[clamp(28px,5.5vw,92px)]'
          }`}
        >
          <div className="character-enter max-w-[230px] text-center leading-snug drop-shadow-[0_2px_10px_rgba(0,0,0,0.92)]">
            <span className="block text-xs font-semibold tracking-wide text-[#f0d07a]">
              {character.name}
            </span>
            <span className="block text-[11px] text-[#f3ede0]/95 mt-0.5">
              {character.greeting}
            </span>
          </div>
        </aside>

        {companionCharacter && (
          <aside
            key={`flank-companion-${quoteId}-${companionCharacter.id}`}
            aria-label={`${companionCharacter.name} greeting`}
            className={`hidden md:flex [@media(max-height:540px)]:hidden fixed z-10 bottom-[118px] lg:bottom-[128px] pointer-events-none ${
              companionCharacter.side === 'left'
                ? 'left-6 lg:left-[clamp(28px,5.5vw,92px)]'
                : 'right-6 lg:right-[clamp(28px,5.5vw,92px)]'
            }`}
          >
            <div className="character-enter max-w-[230px] text-center leading-snug drop-shadow-[0_2px_10px_rgba(0,0,0,0.92)]">
              <span className="block text-xs font-semibold tracking-wide text-[#f0d07a]">
                {companionCharacter.name}
              </span>
              <span className="block text-[11px] text-[#f3ede0]/95 mt-0.5">
                {companionCharacter.greeting}
              </span>
            </div>
          </aside>
        )}
      </>
    );
  }

  // Mobile portrait inline view: pure frameless transparent PNG(s) directly on the scene
  return (
    <div
      key={`inline-${quoteId}-${character.id}`}
      className="md:hidden [@media(max-height:540px)]:hidden flex flex-col items-center justify-center my-auto py-1 pointer-events-none w-full"
    >
      <figure className="character-enter flex flex-col items-center select-none">
        <div className="flex items-end justify-center gap-3">
          <div className="character-float character-sway flex flex-col items-center origin-bottom">
            <CharacterCutoutImage
              character={character}
              className={`block w-auto h-auto object-contain bg-transparent border-0 rounded-none drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)] ${character.mobileWidthClass} max-h-[24dvh]`}
            />
          </div>

          {companionCharacter && (
            <div className="character-float flex flex-col items-center origin-bottom">
              <CharacterCutoutImage
                character={companionCharacter}
                className={`block w-auto h-auto object-contain bg-transparent border-0 rounded-none drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)] ${companionCharacter.mobileWidthClass} max-h-[21dvh]`}
              />
            </div>
          )}
        </div>

        <div
          aria-hidden="true"
          className={`mt-1 h-2 rounded-full bg-black/55 blur-[4px] ${
            companionCharacter ? 'w-48' : 'w-28'
          }`}
        />

        <figcaption className="mt-1 max-w-[300px] text-center leading-tight px-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          <span className="block text-[11px] font-semibold text-[#f0d07a]">
            {companionCharacter
              ? `${character.name} & ${companionCharacter.name}`
              : character.name}
          </span>
          <span className="block text-[10px] text-[#f3ede0]/95 mt-0.5">
            {character.greeting}
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
