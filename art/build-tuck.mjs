// Paints the notes that can be tucked into a lucky envelope. Run with `npm run art`.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const here = new URL('./', import.meta.url);
const out = new URL('../src/gifts/lucky-envelope/art/', here);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  if (path) return route.fulfill({ contentType: 'text/javascript', body: readFileSync(new URL(path, here)) });
  return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<meta charset="utf-8">' });
});
await page.goto('http://art.test/');

const pictures = await page.evaluate(async () => {
  const load = (path) => import(`http://art.test/${path}`);
  const { createPainter } = await load('paint.js');
  const { notes, STAGE, CUT, THUMB_CUT } = await load('tuck.js');
  // A note is also looked at close up, so it is painted larger than the envelope's other layers.
  const SCALE = 1.5;
  const paint = (draw, [x, y, w, h], width, quality) => {
    const canvas = document.createElement('canvas');
    const painter = createPainter(canvas, STAGE[0] * SCALE, STAGE[1] * SCALE);
    painter.g.scale(SCALE, SCALE);
    draw(painter);
    painter.g.resetTransform();
    painter.finish({ vignette: false, grain: 7 });
    const copy = Object.assign(document.createElement('canvas'), { width, height: Math.round((width * h) / w) });
    copy.getContext('2d').drawImage(canvas, x * SCALE, y * SCALE, w * SCALE, h * SCALE, 0, 0, copy.width, copy.height);
    return copy.toDataURL('image/webp', quality).split(',')[1];
  };
  return Object.fromEntries(
    Object.entries(notes).flatMap(([name, draw]) => [
      [`tuck-${name}`, paint(draw, CUT, CUT[2] * SCALE, 0.78)],
      [`tuck-${name}-thumb`, paint((p) => draw(p, { short: true }), THUMB_CUT, 240, 0.8)],
    ]),
  );
});
await browser.close();

for (const [name, data] of Object.entries(pictures)) {
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(new URL(`${name}.webp`, out), bytes);
  console.log(`${name}.webp`.padEnd(22), `${(bytes.length / 1024).toFixed(0)} KB`);
}
