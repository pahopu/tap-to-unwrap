import { pageFor } from './gift-pages.js';
import { pack, unpack } from './packing.js';

// Two link formats. Both must be read for ever; only the newest is written.
//   1: #1/<gift id>/<base64url of UTF-8 JSON>[/<base64url bytes for the gift, such as a drawing>]
//   2: #2<base64url of the gift id, the JSON and those bytes, packed and checked by packing.js>
// A change to how either is read would break links already sent: add a format 3 instead.
const MAX_HASH_LENGTH = 8000;

const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const fromBase64 = (text) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));

export function encodeLink(giftId, data, extra) {
  // Chat apps may leave a closing - or _ out of a link, so one that would end so is packed again.
  for (let filler = 0; ; filler++) {
    const payload = toBase64(pack(giftId + JSON.stringify(data), extra && fromBase64(extra), filler));
    if (/[A-Za-z0-9]$/.test(payload)) return `#2${payload}`;
  }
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
  try {
    const packed = /^#2([A-Za-z0-9_-]+)$/.exec(hash);
    if (packed) {
      const { text, extra } = unpack(fromBase64(packed[1]));
      const [, giftId, json] = /^([a-z0-9-]+)(\{.*)$/s.exec(text);
      return { giftId, data: JSON.parse(json), extra: extra.length ? toBase64(extra) : undefined };
    }
    const [, giftId, json, extra] = /^#1\/([a-z0-9-]+)\/([A-Za-z0-9_-]+)(?:\/([A-Za-z0-9_-]+))?$/.exec(hash);
    return { giftId, data: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromBase64(json))), extra };
  } catch {
    // Not a link of ours, or a damaged one.
    return null;
  }
}

// The page with the gift's own preview. Only the part after # decides what opens.
export function shareUrl(giftId, data, extra) {
  const page = pageFor(giftId, data);
  const site = new URL(import.meta.env.BASE_URL, location.origin).href;
  return `${site}${page ? `${page.path}/` : ''}${encodeLink(giftId, data, extra)}`;
}
