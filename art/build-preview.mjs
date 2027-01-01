// Paints the link preview pictures. Run with `npm run art`.
import { readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { chromium } from '@playwright/test';
import { ALL_PAGES, GIFT_PAGES } from '../src/shared/gift-pages.js';
import { THANKS_PAGES } from '../src/shared/thanks-pages.js';

const root = new URL('../', import.meta.url);
// Small enough for every chat app to fetch it, and quick on a phone.
const MAX_BYTES = 130 * 1024;
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
// The styles the gifts' pictures show: each one's default, which a link leaves out, but the globe's.
const DEFAULTS = { s: 'village' };

// The room is the site's own, from its style sheets, so its colours and brushwork are written down once.
const sheets = ['shared/room/room.css', ...Object.keys(GIFT_PAGES).map((id) => `gifts/${id}/style.css`)];
const html = `<!doctype html><meta charset="utf-8">${sheets.map((sheet) => `<link rel="stylesheet" href="/src/${sheet}">`).join('')}
  <div class="room"><div class="round"></div><div class="table"></div></div>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  if (path) return route.fulfill({ contentType: TYPES[extname(path)], body: readFileSync(new URL(path, root)) });
  return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
});
await page.goto('http://art.test/');
const size = await page.evaluate(async () => (await import('http://art.test/art/preview.js')).SIZE);
await page.setViewportSize({ width: size[0], height: size[1] });

// The one of all five stands in the room a page has before a gift is chosen, as do the thank-yous, whose
// gift the address does not say.
const named = ({ path }) => path.replace('/', '-');
const pictures = [['all'], ...THANKS_PAGES.map((each) => [named(each)]), ...ALL_PAGES.map(({ path, theme }) => [path, theme(DEFAULTS)])];
for (const [name, theme] of pictures) {
  await page.evaluate(
    async ([name, theme]) => {
      const { PICTURES } = await import('http://art.test/art/preview.js');
      const { table, round: [x, y, across] } = PICTURES[name];
      if (theme) document.documentElement.dataset.theme = theme;
      const room = document.querySelector('.room');
      for (const [key, value] of Object.entries({ stands: table, across, x: x - across / 2, y: y - across / 2 })) room.style.setProperty(`--${key}`, `${value}px`);
    },
    [name, theme],
  );
  const room = (await page.screenshot()).toString('base64');
  // JPEG, since not every chat app shows WebP.
  const data = await page.evaluate(
    async ([name, room, limit]) => {
      const { preview } = await import('http://art.test/art/preview.js');
      const empty = Object.assign(new Image(), { src: `data:image/png;base64,${room}` });
      await empty.decode();
      const canvas = document.createElement('canvas');
      preview(canvas, name, empty);
      const jpeg = (quality) => canvas.toDataURL('image/jpeg', quality).split(',')[1];
      let quality = 0.9;
      while ((jpeg(quality).length * 3) / 4 > limit && quality > 0.4) quality -= 0.02;
      return jpeg(quality);
    },
    [name, room, MAX_BYTES],
  );
  const file = name === 'all' ? 'preview.jpg' : `preview-${name}.jpg`;
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(new URL(`public/${file}`, root), bytes);
  console.log(file.padEnd(24), `${(bytes.length / 1024).toFixed(0)} KB`);
}
await browser.close();
