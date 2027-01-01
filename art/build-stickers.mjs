// Paints the thank-you stickers: a small one to choose by, and the large one its sender opens. Run with
// `npm run art`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const here = new URL('./', import.meta.url);
const out = new URL('../src/thanks/art/', here);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (error) => console.error(error));
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  return route.fulfill(path ? { contentType: 'text/javascript', body: readFileSync(new URL(path, here)) } : { contentType: 'text/html', body: '' });
});
await page.goto('http://art.test/');
const pictures = await page.evaluate(async () => {
  const { SIDE, STICKERS, sticker } = await import('http://art.test/stickers.js');
  const webp = (canvas) => canvas.toDataURL('image/webp', 0.78).split(',')[1];
  return STICKERS.flatMap((name) => {
    const small = Object.assign(document.createElement('canvas'), { width: 144, height: 144 });
    const g = small.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(sticker(name), 0, 0, SIDE, SIDE, 0, 0, 144, 144);
    return [[`${name}-small`, webp(small)], [name, webp(sticker(name, 1.6))]];
  });
});
await browser.close();
for (const [name, data] of pictures) {
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(new URL(`${name}.webp`, out), bytes);
  console.log(`${name}.webp`.padEnd(20), `${(bytes.length / 1024).toFixed(1)} KB`);
}
