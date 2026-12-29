// Paints the lucky envelopes' layers. Run with `npm run art`.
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
  const { styles, sealAt } = await load('envelope-styles.js');
  // Every seal here is painted, so links sent in an earlier year keep theirs.
  const animals = { goat: (await load('seals/goat.js')).goat };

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

  const files = {};
  // One envelope: its layers, a loose petal and the small picture on the create page. The red one's
  // files have bare names; every other style's start with its own. The small picture wears `thumbSeal`
  // where one is given, a plainer painting of the seal.
  function envelope(prefix, { base, back, pocket, flap, lining, petal }, seals, thumbSeal) {
    const layers = {
      base: [base, BOXES.base],
      back: [back, BOXES.body],
      pocket: [pocket, BOXES.body],
      flap: [flap, BOXES.flap],
      lining: [lining, BOXES.lining],
      ...Object.fromEntries(Object.entries(seals).map(([name, seal]) => [name, [seal, BOXES.seal]])),
    };
    const canvases = {};
    for (const [name, [draw, box]] of Object.entries(layers)) {
      canvases[name] = paint(draw, ...STAGE);
      files[prefix + name] = webp(crop(canvases[name], box));
    }
    files[`${prefix}petal`] = webp(paint(petal, 64, 48), 0.9);

    // The envelope shut, with the newest seal.
    const thumb = document.createElement('canvas');
    thumb.width = thumb.height = 240;
    const g = thumb.getContext('2d');
    const top = thumbSeal ? paint(thumbSeal, ...STAGE) : canvases[Object.keys(seals).at(-1)];
    for (const each of [canvases.base, canvases.pocket, canvases.flap, top]) g.drawImage(each, 0, HINGE - 90, 800, 800, 0, 0, 240, 240);
    files[`${prefix}thumb`] = webp(thumb, 0.8);
  }
  const newest = Object.values(animals).at(-1);
  envelope(
    '',
    art,
    Object.fromEntries(Object.entries(animals).map(([name, animal]) => [`seal-${name}`, (p) => art.seal(p, animal)])),
    (p) => art.seal(p, (...at) => newest(...at, { small: true })),
  );
  for (const [name, style] of Object.entries(styles)) envelope(`${name}-`, style, { seal: sealAt(style.seal) });
  return files;
});
await browser.close();

for (const [name, data] of Object.entries(pictures)) {
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(new URL(`${name}.webp`, out), bytes);
  console.log(`${name}.webp`.padEnd(22), `${(bytes.length / 1024).toFixed(0)} KB`);
}
