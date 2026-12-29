import { GIFT_PAGES } from './gift-pages.js';

// Link format: #<version>/<gift id>/<base64url of UTF-8 JSON>[/<base64url bytes for the gift, such as a drawing>]
// Old links must keep working: add a new version here, never change how "1" is read.
export const VERSION = '1';
const MAX_HASH_LENGTH = 8000;

export function encodeLink(giftId, data, extra) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const base64 = btoa(String.fromCharCode(...bytes));
  const payload = base64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return `#${VERSION}/${giftId}/${payload}${extra ? `/${extra}` : ''}`;
}

// Chat apps add closing punctuation, spaces, line breaks or tracking parameters to a link, or
// percent-encode its slashes. None of those characters belongs in one, so they are dropped.
function tidy(hash) {
  let text = hash;
  try {
    text = decodeURIComponent(hash);
  } catch {
    // A stray % is dealt with below.
  }
  return text
    .replace(/[\s\u200b-\u200f\u2060\ufeff]+/g, '')
    .replace(/[?&].*$/, '')
    .replace(/[^A-Za-z0-9_-]+$/, '');
}

export function decodeLink(raw) {
  if (raw.length > MAX_HASH_LENGTH) return null;
  const hash = tidy(raw);
  const match = /^#1\/([a-z0-9-]+)\/([A-Za-z0-9_-]+)(?:\/([A-Za-z0-9_-]+))?$/.exec(hash);
  if (!match) return null;
  try {
    const binary = atob(match[2].replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    return { giftId: match[1], data, extra: match[3] };
  } catch {
    return null;
  }
}

// The gift's own page, for its preview. Only the part after # decides what opens.
export function shareUrl(giftId, data, extra) {
  const page = GIFT_PAGES[giftId];
  const site = new URL(import.meta.env.BASE_URL, location.origin).href;
  return `${site}${page ? `${page.path}/` : ''}${encodeLink(giftId, data, extra)}`;
}
