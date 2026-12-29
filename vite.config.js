import { defineConfig } from 'vite';
import { GIFT_PAGES } from './src/shared/gift-pages.js';

const BASE = '/tap-to-unwrap/';
const SITE = `https://pahopu.github.io${BASE}`;

// The built page again, with another gift's words and picture in the tags chat apps read. It loads
// the same files as the front page, so moving between the two downloads nothing again.
function dressed(html, { path, title, description, alt }) {
  const tags = {
    description,
    'og:title': title,
    'og:description': description,
    'og:image': `${SITE}preview-${path}.jpg`,
    'og:image:alt': alt,
  };
  for (const [key, value] of Object.entries(tags)) {
    const tag = new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*`);
    if (!tag.test(html)) throw new Error(`index.html has no ${key} tag`);
    html = html.replace(tag, (_, start) => start + value);
  }
  return html;
}

// One page for each gift, and 404.html, which GitHub Pages serves at any other address under the
// site, so that a gift link still opens if its path was mistyped or capitalised.
const giftPages = () => ({
  name: 'gift-pages',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    // The logo's link is relative, which from a folder would lead back to the folder.
    const html = String(bundle['index.html'].source).replace('href="./"', `href="${BASE}"`);
    const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
    for (const page of Object.values(GIFT_PAGES)) emit(`${page.path}/index.html`, dressed(html, page));
    emit('404.html', html);
  },
});

// GitHub Pages serves a project site from /<repo>/.
export default defineConfig({
  base: BASE,
  plugins: [giftPages()],
  // Pictures stay as separate files, so a visit only downloads the ones it shows.
  build: { assetsInlineLimit: 0 },
});
