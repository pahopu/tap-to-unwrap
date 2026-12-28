// Paints the link preview picture. Run with `npm run art`.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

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

// JPEG, since not every chat app shows WebP.
const data = await page.evaluate(async (limit) => {
  const { preview } = await import('http://art.test/preview.js');
  const canvas = document.createElement('canvas');
  preview(canvas);
  const jpeg = (quality) => canvas.toDataURL('image/jpeg', quality).split(',')[1];
  let quality = 0.9;
  while ((jpeg(quality).length * 3) / 4 > limit && quality > 0.4) quality -= 0.02;
  return jpeg(quality);
}, MAX_BYTES);
await browser.close();

const bytes = Buffer.from(data, 'base64');
writeFileSync(new URL('../public/preview.jpg', here), bytes);
console.log('preview.jpg'.padEnd(22), `${(bytes.length / 1024).toFixed(0)} KB`);
