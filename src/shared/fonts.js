// Patrick Hand, for headings and the recipient's name and message. Cut by art/fonts.sh.
import latinExt from './fonts/patrick-hand-latin-ext.woff2?url';
import latin from './fonts/patrick-hand-latin.woff2?url';
import vietnamese from './fonts/patrick-hand-vietnamese.woff2?url';

const FAMILY = 'Patrick Hand';
const WAIT_MS = 2000;

const face = (url, unicodeRange) => new FontFace(FAMILY, `url(${url})`, { unicodeRange });
const basic = [
  face(latin, 'U+0020-007E, U+00A0-00FF, U+0131, U+0152-0153, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026, U+20AC'),
  face(vietnamese, 'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+1EA0-1EF9, U+20AB'),
];
// Other Latin letters (Polish, Czech, Turkish…): fetched only by a page that shows one.
const EXTRA = /[\u0100\u0101\u0104-\u010f\u0112-\u0127\u012a-\u0130\u0132-\u0151\u0154-\u0167\u016a-\u017f]/;
const extended = face(latinExt, 'U+0100-0101, U+0104-010F, U+0112-0127, U+012A-0130, U+0132-0151, U+0154-0167, U+016A-017F');

// Waits for the font before the page is built, so nothing moves when it arrives. A font that is too
// slow is not swapped in later: that visit keeps the system font, and the next one has it cached.
let ready;
export function loadFonts(text = '') {
  const needed = EXTRA.test(text.normalize('NFC')) ? [...basic, extended] : basic;
  ready ??= Promise.race([
    Promise.all(needed.map((each) => each.load())).then(
      () => true,
      () => false,
    ),
    new Promise((resolve) => setTimeout(resolve, WAIT_MS, false)),
  ]).then((arrived) => {
    if (arrived) for (const each of [...basic, extended]) document.fonts.add(each);
    return arrived;
  });
  return ready;
}
