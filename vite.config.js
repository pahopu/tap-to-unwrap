import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { ALL_PAGES, GIFT_PAGES } from './src/shared/gift-pages.js';
import { SYMBOLS } from './src/shared/packing.js';
import { THANKS, THANKS_PAGES, thanksTheme } from './src/shared/thanks-pages.js';

const BASE = '/tap-to-unwrap/';
const SITE = `https://pahopu.github.io${BASE}`;

const sha256 = (content) => createHash('sha256').update(content);

// A preview picture's full address. Chat apps keep a picture by its address, so the address changes
// when the picture does; the file's name stays, so cards already sent still find it.
const preview = (file) => `${SITE}${file}?v=${sha256(readFileSync(new URL(`public/${file}`, import.meta.url))).digest('hex').slice(0, 8)}`;

// Runs in the page before anything is painted: names the room of the gift in the link, as the app
// will once it has arrived, so no other colours show first. A link it cannot read keeps the plain room.
// It reads both formats (src/shared/link.js), dropping what chat apps add. Only names of styles are
// needed, so letters beyond ASCII come out wrong here, and a format 2 link's checksum is left to the
// app: a changed link names at worst another room for a moment.
function firstRoom(themes, symbols) {
  try {
    const hash = decodeURIComponent(location.hash.replace(/%(?![\da-f]{2})/gi, '')).replace(/[\s\u200b-\u200f\u2060]/g, '');
    const [, id, json, packed] = /^#(?:1\/([\w-]+)\/([\w-]+)|2([\w-]+))/.exec(hash);
    const bytes = atob((json ?? packed).replaceAll('-', '+').replaceAll('_', '/'));
    let text = id + bytes;
    if (packed) {
      text = '';
      let plain = false;
      for (const byte of bytes.slice(0, -3)) {
        if (byte === '\xff') plain = !plain;
        else if (byte === '\0') break;
        else text += plain ? byte : (symbols[byte.charCodeAt() - 1] ?? '?');
      }
    }
    const at = text.indexOf('{');
    document.documentElement.dataset.theme = themes[text.slice(0, at)](JSON.parse(text.slice(at)), themes);
  } catch {}
}
// No prototype, so that a link cannot name one of its functions as a gift.
const themes = ['__proto__: null', ...Object.entries(GIFT_PAGES).map(([id, { theme }]) => `'${id}': ${theme}`), `'${THANKS}': ${thanksTheme}`];
// The table's pieces of JSON, then its ASCII; the letters after them are not needed.
const ascii = SYMBOLS.indexOf(' ');
const symbols = `[...${JSON.stringify(SYMBOLS.slice(0, ascii))}, ...${JSON.stringify(SYMBOLS.slice(ascii, SYMBOLS.indexOf('~') + 1).join(''))}]`;

const frontPage = () => ({
  name: 'front-page',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const page = html.replace('<link rel="icon"', (link) => `<script>(${firstRoom})({ ${themes.join(', ')} }, ${symbols});</script>\n    ${link}`);
      // The policy lets in the scripts written in the page itself, and no others.
      const hashes = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, script]) => `'sha256-${sha256(script).digest('base64')}'`);
      return page
        .replace("script-src 'self'", `script-src 'self' ${hashes.join(' ')}`)
        .replace(`${SITE}preview.jpg`, preview('preview.jpg'));
    },
  },
});

// The built page again, with another gift's words and picture in the tags chat apps read. It loads
// the same files as the front page, so moving between the two downloads nothing again.
function dressed(html, { path, title, description, alt }) {
  const tags = {
    description,
    'og:title': title,
    'og:description': description,
    'og:image': preview(`preview-${path.replace('/', '-')}.jpg`),
    'og:image:alt': alt,
  };
  for (const [key, value] of Object.entries(tags)) {
    const tag = new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*`);
    if (!tag.test(html)) throw new Error(`index.html has no ${key} tag`);
    html = html.replace(tag, (_, start) => start + value);
  }
  return html;
}

// One page for each gift, each style with its own and each thank-you sticker, and 404.html, which GitHub
// Pages serves at any other address under the site, so that a gift link still opens if its path was
// mistyped or capitalised.
const giftPages = () => ({
  name: 'gift-pages',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    // The logo's link is relative, which from a folder would lead back to the folder.
    const html = String(bundle['index.html'].source).replace('href="./"', `href="${BASE}"`);
    const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
    for (const page of [...ALL_PAGES, ...THANKS_PAGES]) emit(`${page.path}/index.html`, dressed(html, page));
    emit('404.html', html);
  },
});

// GitHub Pages serves a project site from /<repo>/.
export default defineConfig({
  base: BASE,
  plugins: [frontPage(), giftPages()],
  // Pictures stay as separate files, so a visit only downloads the ones it shows.
  build: { assetsInlineLimit: 0 },
});
