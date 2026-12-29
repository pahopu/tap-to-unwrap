// Paints the birthday cakes' layers and writes where each one goes. Run with `npm run art`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const here = new URL('./', import.meta.url);
const out = new URL('../src/gifts/birthday-cake/art/', here);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  if (path) return route.fulfill({ contentType: 'text/javascript', body: readFileSync(new URL(path, here)) });
  return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<meta charset="utf-8">' });
});
await page.goto('http://art.test/');

const { pictures, layout } = await page.evaluate(async () => {
  const load = (path) => import(`http://art.test/${path}`);
  const { createPainter } = await load('paint.js');
  const { seed } = await load('brush.js');
  const { cakes, candle, flame, smoke, wickOf, FLAMES } = await load('cakes.js');
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const webp = (canvas, quality = 0.8) => canvas.toDataURL('image/webp', quality).split(',')[1];
  const layer = (draw, width = 800, height = 1000, grain = 9) => {
    const canvas = make(width, height);
    const painter = createPainter(canvas, width, height);
    draw(painter);
    painter.finish({ vignette: false, grain });
    return canvas;
  };
  // The part of a canvas that has any paint: [left, top, width, height].
  const painted = (canvas) => {
    const { width, height } = canvas;
    const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
    let x0 = width, y0 = height, x1 = 0, y1 = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 6) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
    return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  };
  const cropped = (canvas, [x, y, w, h]) => {
    const copy = make(w, h);
    copy.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);
    return copy;
  };
  // Candles, flames and smoke share one sheet, so a cake is a few downloads.
  const sheet = (pieces) => {
    const WIDE = 512, GAP = 4;
    const places = {};
    let x = 0, y = 0, row = 0;
    for (const [name, canvas] of Object.entries(pieces).sort((a, b) => b[1].height - a[1].height)) {
      if (x + canvas.width > WIDE) [x, y, row] = [0, y + row + GAP, 0];
      places[name] = [x, y, canvas.width, canvas.height];
      x += canvas.width + GAP;
      row = Math.max(row, canvas.height);
    }
    const canvas = make(WIDE, y + row);
    for (const [name, piece] of Object.entries(pieces)) canvas.getContext('2d').drawImage(piece, places[name][0], places[name][1]);
    return { canvas, places };
  };

  // A flame and a wisp are painted once, about the foot of their own small canvas.
  const FLAME = { size: [72, 116], foot: [36, 110] };
  const SMOKE = { size: [72, 136], foot: [36, 130] };

  const pictures = {};
  const layout = {};
  for (const cake of cakes) {
    const base = layer(cake.cake);
    const baseAt = painted(base);
    const pieces = {};
    const kinds = new Map();
    const candles = cake.candles.map((c, i) => {
      const key = `${c.wax} ${c.stripe} ${c.h}`;
      if (!kinds.has(key)) {
        const whole = layer((p) => { seed(700 + i); candle(p, c.x, c.y, c); });
        const [x, y, w, h] = painted(whole);
        const name = `candle-${kinds.size}`;
        pieces[name] = cropped(whole, [x, y, w, h]);
        kinds.set(key, { name, from: [x - c.x, y - c.y, w, h] });
      }
      const { name, from: [dx, dy, w, h] } = kinds.get(key);
      const wick = c.y - wickOf(c.h);
      return {
        kind: name,
        candle: [c.x + dx, c.y + dy, w, h],
        flame: [c.x - FLAME.foot[0], wick - FLAME.foot[1], ...FLAME.size],
        smoke: [c.x + 2 - SMOKE.foot[0], wick - SMOKE.foot[1], ...SMOKE.size],
        hit: c.hit,
      };
    });
    // The frames of the flame lie side by side in one strip.
    const frames = make(FLAME.size[0] * FLAMES.length, FLAME.size[1]);
    FLAMES.forEach((_, i) => {
      frames.getContext('2d').drawImage(layer((p) => { seed(800 + i); flame(p, ...FLAME.foot, i); }, ...FLAME.size), i * FLAME.size[0], 0);
    });
    pieces.flames = frames;
    pieces.smoke = layer((p) => { seed(900); smoke(p, ...SMOKE.foot, cake.smoke); }, ...SMOKE.size, 0);
    if (cake.stick) pieces.stick = layer(cake.stick, 40, 200);
    const { canvas, places } = sheet(pieces);

    pictures[`${cake.id}-cake`] = webp(cropped(base, baseAt));
    pictures[`${cake.id}-pieces`] = webp(canvas);
    pictures[`${cake.id}-wish`] = webp(layer(cake.wish.paint, ...cake.wish.size));

    // The small picture on the create page: the cake with its candles lit.
    const lit = make(800, 1000);
    const g = lit.getContext('2d');
    g.drawImage(base, 0, 0);
    for (const each of candles) {
      g.drawImage(pieces[each.kind], each.candle[0], each.candle[1]);
      g.drawImage(frames, 0, 0, ...FLAME.size, each.flame[0], each.flame[1], ...FLAME.size);
    }
    const [x, y, w, h] = painted(lit);
    const side = Math.max(w, h) + 8;
    const thumb = make(240, 240);
    thumb.getContext('2d').drawImage(lit, x + w / 2 - side / 2, y + h / 2 - side / 2, side, side, 0, 0, 240, 240);
    pictures[`${cake.id}-thumb`] = webp(thumb);

    layout[cake.id] = { view: cake.view, cake: baseAt, sheet: [canvas.width, canvas.height], pieces: places, candles };
  }
  return { pictures, layout };
});
await browser.close();

const sizes = {};
for (const [name, data] of Object.entries(pictures)) {
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(new URL(`${name}.webp`, out), bytes);
  console.log(`${name}.webp`.padEnd(24), `${(bytes.length / 1024).toFixed(0)} KB`);
  const [id, part] = name.split('-');
  if (part !== 'thumb') sizes[id] = (sizes[id] ?? 0) + bytes.length;
}
for (const [id, bytes] of Object.entries(sizes)) console.log(`a ${id} cake downloads ${(bytes / 1024).toFixed(0)} KB`);

// Where each layer sits, for the gift to place them by the same numbers.
const compact = (value) => JSON.stringify(value).replace(/"(\w+)":/g, '$1:').replaceAll('"', "'");
const lines = Object.entries(layout).map(([id, parts]) => `  ${id}: {\n${Object.entries(parts).map(([key, value]) => `    ${key}: ${compact(value)},\n`).join('')}  },\n`);
writeFileSync(
  new URL('cake-layout.js', here),
  `// Written by art/build-cakes.mjs: where each layer of a cake sits on its 800 × 1000 stage.\nexport const CAKES = {\n${lines.join('')}};\n`,
);
