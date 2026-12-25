// Paints the lucky envelope's layers. Run with `npm run art`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const here = new URL('./', import.meta.url);
const out = new URL('../src/gifts/lucky-envelope/art/', here);
mkdirSync(out, { recursive: true });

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
  const art = await load('envelope.js');
  const { BOXES, STAGE, HINGE } = await load('envelope-layout.js');
  // Every seal here is painted, so links sent in an earlier year keep theirs.
  const seals = { goat: (await load('seals/goat.js')).goat };

  const webp = (canvas, quality = 0.82) => canvas.toDataURL('image/webp', quality).split(',')[1];
  const paint = (draw, width, height) => {
    const canvas = document.createElement('canvas');
    const painter = createPainter(canvas, width, height);
    draw(painter);
    painter.finish({ vignette: false, grain: 9 });
    return canvas;
  };
  const crop = (canvas, [x, y, w, h]) => {
    const copy = document.createElement('canvas');
    copy.width = w;
    copy.height = h;
    copy.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);
    return copy;
  };

  const layers = {
    base: [art.base, BOXES.base],
    back: [art.back, BOXES.body],
    pocket: [art.pocket, BOXES.body],
    flap: [art.flap, BOXES.flap],
    lining: [art.lining, BOXES.lining],
    ...Object.fromEntries(Object.entries(seals).map(([name, animal]) => [`seal-${name}`, [(p) => art.seal(p, animal), BOXES.seal]])),
  };
  const files = {};
  const canvases = {};
  for (const [name, [draw, box]] of Object.entries(layers)) {
    canvases[name] = paint(draw, ...STAGE);
    files[name] = webp(crop(canvases[name], box));
  }
  files.petal = webp(paint(art.petal, 64, 48), 0.9);

  // The small picture on the create page: the envelope shut.
  const thumb = document.createElement('canvas');
  thumb.width = thumb.height = 240;
  const g = thumb.getContext('2d');
  for (const name of ['base', 'pocket', 'flap', 'seal-goat']) g.drawImage(canvases[name], 0, HINGE - 90, 800, 800, 0, 0, 240, 240);
  files.thumb = webp(thumb, 0.8);
  return files;
});
await browser.close();

for (const [name, data] of Object.entries(pictures)) {
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(new URL(`${name}.webp`, out), bytes);
  console.log(`${name}.webp`.padEnd(22), `${(bytes.length / 1024).toFixed(0)} KB`);
}
