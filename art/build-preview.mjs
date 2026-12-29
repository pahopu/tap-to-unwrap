// Paints the link preview pictures. Run with `npm run art`.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { GIFT_PAGES } from '../src/shared/gift-pages.js';

const here = new URL('./', import.meta.url);
// Small enough for every chat app to fetch it, and quick on a phone.
const MAX_BYTES = 130 * 1024;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  if (path) return route.fulfill({ contentType: 'text/javascript', body: readFileSync(new URL(path, here)) });
  return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<meta charset="utf-8">' });
});
await page.goto('http://art.test/');

const pictures = [undefined, ...Object.values(GIFT_PAGES).map(({ path }) => path)];
for (const which of pictures) {
  // JPEG, since not every chat app shows WebP.
  const data = await page.evaluate(
    async ([which, limit]) => {
      const { preview } = await import('http://art.test/preview.js');
      const canvas = document.createElement('canvas');
      preview(canvas, which);
      const jpeg = (quality) => canvas.toDataURL('image/jpeg', quality).split(',')[1];
      let quality = 0.9;
      while ((jpeg(quality).length * 3) / 4 > limit && quality > 0.4) quality -= 0.02;
      return jpeg(quality);
    },
    [which, MAX_BYTES],
  );
  const name = which ? `preview-${which}.jpg` : 'preview.jpg';
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(new URL(`../public/${name}`, here), bytes);
  console.log(name.padEnd(24), `${(bytes.length / 1024).toFixed(0)} KB`);
}
await browser.close();
