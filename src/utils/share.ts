export interface SharedWishPayload {
  mode: 'inline' | 'remote';
  from: string;
  message: string;
  id?: string;
}

const MAX_INLINE_URL_LENGTH = 1850;
const WISH_ID_REGEX = /^[a-zA-Z0-9_-]{6,32}$/;

/**
 * Returns the real deployed website origin. Avoids exposing raw trailing slashes.
 */
export function getSiteOrigin(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin.replace(/\/+$/, '');
}

/**
 * Returns the clean root URL for re-entering the full Welcome to 2K27 experience.
 */
export function getBaseSiteUrl(): string {
  if (typeof window === 'undefined') return '';
  const path = window.location.pathname || '/';
  return `${getSiteOrigin()}${path}`;
}

/**
 * Inspects URL query parameters for either inline (?from=&message=) or remote (?wish=<id>) wishes.
 */
export function readWishParamsFromUrl():
  | { kind: 'inline'; from: string; message: string }
  | { kind: 'remote'; id: string }
  | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);

  const wishId = params.get('wish')?.trim() ?? '';
  if (wishId && WISH_ID_REGEX.test(wishId)) {
    return { kind: 'remote', id: wishId };
  }

  const from = params.get('from');
  const message = params.get('message');
  if (from !== null && message !== null && message.trim().length > 0) {
    return {
      kind: 'inline',
      from: from.trim() || 'A Friend',
      message,
    };
  }
  return null;
}

export async function fetchStoredWish(id: string): Promise<{ from: string; message: string }> {
  if (!WISH_ID_REGEX.test(id)) {
    throw new Error('Invalid wish identifier.');
  }
  const res = await fetch(`/api/wishes/${encodeURIComponent(id)}`);
  if (!res.ok) {
    throw new Error('This New Year wish could not be found or has expired.');
  }
  const data = (await res.json()) as { from?: unknown; message?: unknown };
  if (typeof data.from !== 'string' || typeof data.message !== 'string') {
    throw new Error('Malformed wish data received.');
  }
  return { from: data.from, message: data.message };
}

/**
 * Builds a unique shareable URL for a wish.
 * Normal-length messages use pure URLSearchParams (?from=&message=) with zero backend dependency.
 * Very long messages automatically persist to /api/wishes and generate a compact ?wish=<id> link
 * so messages are never truncated.
 */
export async function generateShareableWishUrl(
  rawFrom: string,
  rawMessage: string
): Promise<{ url: string; storageMode: 'url' | 'server' }> {
  const from = rawFrom.trim();
  const message = rawMessage.trim();

  if (!from) {
    throw new Error('Please enter your name.');
  }
  if (!message) {
    throw new Error('Please write a personal New Year message.');
  }

  const base = getBaseSiteUrl();
  const params = new URLSearchParams();
  params.set('from', from);
  params.set('message', message);

  const inlineUrl = `${base}?${params.toString()}`;
  if (inlineUrl.length <= MAX_INLINE_URL_LENGTH) {
    return { url: inlineUrl, storageMode: 'url' };
  }

  // Fallback to persistent server storage for very long wishes
  const res = await fetch('/api/wishes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, message }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg =
      typeof errBody?.error === 'string'
        ? errBody.error
        : 'Unable to save this long message right now. Please try again.';
    throw new Error(msg);
  }

  const data = (await res.json()) as { id?: string };
  if (!data.id || !WISH_ID_REGEX.test(data.id)) {
    throw new Error('Unexpected response while saving your wish.');
  }

  const remoteParams = new URLSearchParams();
  remoteParams.set('wish', data.id);
  return {
    url: `${base}?${remoteParams.toString()}`,
    storageMode: 'server',
  };
}

export const SHARE_TITLE = 'A Special New Year Wish For You!';
export const SHARE_TEXT =
  'Someone has sent you a special New Year 2027 greeting! Open this link to see your message.';

export function buildWhatsAppShareUrl(shareUrl: string): string {
  const text = `${SHARE_TEXT}\n\n${shareUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function triggerNativeShare(shareUrl: string): Promise<'shared' | 'unsupported' | 'cancelled'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported';
  }
  try {
    await navigator.share({
      title: SHARE_TITLE,
      text: SHARE_TEXT,
      url: shareUrl,
    });
    return 'shared';
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'unsupported';
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function isLocalOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0';
}
