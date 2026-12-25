// Paints every picture and writes it into the gift. Run with `npm run art`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { favicon, lockup } from './logo.js';

const here = new URL('./', import.meta.url);
const out = new URL('../src/gifts/snow-globe/art/', here);
const MAX_SCENE_BYTES = 112 * 1024;
const MAX_PRESENT_BYTES = 68 * 1024;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
const lora = readFileSync(new URL('../node_modules/@fontsource/lora/files/lora-vietnamese-600-normal.woff2', here));
const latin = readFileSync(new URL('../node_modules/@fontsource/lora/files/lora-latin-600-normal.woff2', here));
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  if (path.endsWith('.js')) return route.fulfill({ contentType: 'text/javascript', body: readFileSync(new URL(path, here)) });
  if (path) return route.fulfill({ contentType: 'font/woff2', body: path === 'vietnamese' ? lora : latin });
  // Two faces, split the way the font package splits them, so shop signs get every Vietnamese mark.
  return route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: `<meta charset="utf-8"><style>
      @font-face{font-family:Lora;font-weight:600;src:url(/vietnamese);unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}
      @font-face{font-family:Lora;font-weight:600;src:url(/latin);unicode-range:U+0000-00FF}
    </style>`,
  });
});
await page.goto('http://art.test/');

const pictures = await page.evaluate(async ([limit, presentLimit]) => {
  const load = (path) => import(`http://art.test/${path}`);
  const { createPainter } = await load('paint.js');
  const { base, finishes, BASE_SIZE } = await load('base.js');
  await document.fonts.load('600 30px Lora', 'PHỞ CÀ PHÊ HOA');
  const webp = (canvas, quality) => canvas.toDataURL('image/webp', quality).split(',')[1];
  const files = {};
  for (const name of ['village', 'hanoi', 'cat']) {
    const canvas = document.createElement('canvas');
    const painter = createPainter(canvas);
    (await load(`scenes/${name}.js`))[name](painter);
    painter.finish();
    let quality = 0.86;
    while ((webp(canvas, quality).length * 3) / 4 > limit && quality > 0.4) quality -= 0.03;
    files[name] = webp(canvas, quality);
    const thumb = document.createElement('canvas');
    thumb.width = thumb.height = 240;
    thumb.getContext('2d').drawImage(canvas, 0, 0, 240, 240);
    files[`${name}-thumb`] = webp(thumb, 0.8);
  }
  // The cat again, in the layers that move: the scene without its tail, the tail, and shut eyes.
  const { cat, catBlink } = await load('scenes/cat.js');
  const layer = () => {
    const canvas = document.createElement('canvas');
    return [canvas, createPainter(canvas)];
  };
  const [back, painter] = layer();
  const [tail, behind] = layer();
  cat(painter, behind);
  painter.finish();
  behind.g.globalCompositeOperation = 'source-atop';
  behind.finish();
  let quality = 0.86;
  while ((webp(back, quality).length * 3) / 4 > limit && quality > 0.4) quality -= 0.03;
  files.cat = webp(back, quality);
  const [eyes, lids] = layer();
  catBlink(lids);
  // Cut to the part each layer covers; the page places them by the same numbers.
  for (const [name, source, x, y, w, h] of [['cat-tail', tail, 580, 620, 280, 280], ['cat-blink', eyes, 370, 400, 270, 150]]) {
    const cut = document.createElement('canvas');
    cut.width = w;
    cut.height = h;
    cut.getContext('2d').drawImage(source, x, y, w, h, 0, 0, w, h);
    files[name] = webp(cut, 0.85);
  }
  // Presents are shown small, so they are saved smaller than the scenes.
  for (const [name, paint] of Object.entries((await load('presents.js')).presents)) {
    const canvas = document.createElement('canvas');
    const painter = createPainter(canvas);
    paint(painter);
    painter.finish();
    const scaled = (size) => {
      const copy = document.createElement('canvas');
      copy.width = copy.height = size;
      copy.getContext('2d').drawImage(canvas, 0, 0, size, size);
      return copy;
    };
    const full = scaled(720);
    let quality = 0.86;
    while ((webp(full, quality).length * 3) / 4 > presentLimit && quality > 0.4) quality -= 0.03;
    files[`keep-${name}`] = webp(full, quality);
    files[`keep-${name}-thumb`] = webp(scaled(200), 0.8);
  }
  for (const [name, finish] of Object.entries(finishes)) {
    const canvas = document.createElement('canvas');
    const painter = createPainter(canvas, ...BASE_SIZE);
    base(painter, finish);
    files[`base-${name}`] = webp(canvas, 0.85);
  }
  return files;
}, [MAX_SCENE_BYTES, MAX_PRESENT_BYTES]);
await browser.close();

for (const [name, data] of Object.entries(pictures)) {
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(new URL(`${name}.webp`, out), bytes);
  console.log(`${name}.webp`.padEnd(22), `${(bytes.length / 1024).toFixed(0)} KB`);
}

writeFileSync(new URL('../src/shared/logo.svg', here), lockup());
writeFileSync(new URL('../public/favicon.svg', here), favicon());
