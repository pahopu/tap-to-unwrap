// Paints the flowers, their paper, their hat and their pot, and writes where each layer goes. Run with `npm run art`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const here = new URL('./', import.meta.url);
const out = new URL('../src/gifts/flowers/art/', here);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (error) => console.error(error));
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  if (path) return route.fulfill({ contentType: 'text/javascript', body: readFileSync(new URL(path, here)) });
  return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<meta charset="utf-8">' });
});
await page.goto('http://art.test/');

const { pictures, layout, hat, pot, flowers } = await page.evaluate(async () => {
  const load = (path) => import(`http://art.test/${path}`);
  const { createPainter } = await load('paint.js');
  const { FLOWERS, STRIP, VIEWS, strip } = await load('flowers.js');
  const B = await load('bouquet.js');
  const H = await load('hat.js');
  const P = await load('pot.js');
  const { hatted, potted, wrapped } = await load('wrapped.js');
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const webp = (canvas, quality = 0.78) => canvas.toDataURL('image/webp', quality).split(',')[1];
  const layer = (draw, [width, height]) => {
    const canvas = make(width, height);
    const painter = createPainter(canvas, width, height);
    draw(painter);
    painter.finish({ vignette: false, grain: 9 });
    return canvas;
  };
  // The part of a canvas that has any paint: [left, top, width, height].
  const painted = (canvas) => {
    const { width, height } = canvas;
    const { data } = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, width, height);
    let x0 = width, y0 = height, x1 = 0, y1 = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 6) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
    return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  };
  const cropped = (canvas, [x, y, w, h], scale = 1) => {
    const copy = make(Math.round(w * scale), Math.round(h * scale));
    const g = copy.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(canvas, x, y, w, h, 0, 0, copy.width, copy.height);
    return copy;
  };
  const square = (canvas, [x, y, w, h], size, margin) => {
    const side = Math.max(w, h) + margin;
    return cropped(canvas, [x + w / 2 - side / 2, y + h / 2 - side / 2, side, side], size / side);
  };

  const pictures = {};
  const boxes = {};
  for (const [name, draw] of Object.entries(B.layers)) {
    const canvas = layer(draw, B.STAGE);
    boxes[name] = painted(canvas);
    pictures[`paper-${name}`] = webp(cropped(canvas, boxes[name]));
  }
  const stems = layer(B.stems, B.BUNCH);
  boxes.stems = painted(stems);
  pictures['paper-stems'] = webp(cropped(stems, boxes.stems));
  pictures['paper-sheet'] = webp(layer(B.sheet, B.SHEET));
  const shut = wrapped();
  pictures['paper-thumb'] = webp(square(shut, painted(shut), 240, 8));
  // The hat uses the same flowers and stems.
  const hatBoxes = {};
  for (const [name, draw, size] of [['cone', H.hat.cone, H.HAT], ['under', H.hat.under, H.HAT], ['strap', H.turned.strap, H.TURNED], ['inside', H.turned.inside, H.TURNED], ['tie', H.tie, B.BUNCH]]) {
    const canvas = layer(draw, size);
    hatBoxes[name] = painted(canvas);
    pictures[`hat-${name}`] = webp(cropped(canvas, hatBoxes[name]));
  }
  const under = hatted();
  pictures['hat-thumb'] = webp(square(under, painted(under), 240, 8));
  const potBoxes = {};
  for (const [name, draw, size] of [['body', P.layers.body, P.STAGE], ['leaves', P.layers.leaves, P.STAGE], ['stem', P.stem, P.STEM], ['can', P.can, P.CAN]]) {
    const canvas = layer(draw, size);
    potBoxes[name] = painted(canvas);
    pictures[`pot-${name}`] = webp(cropped(canvas, potBoxes[name]));
  }
  const inPot = potted();
  pictures['pot-thumb'] = webp(square(inPot, painted(inPot), 240, 8));
  for (const name of FLOWERS) {
    const canvas = layer((p) => strip(p, name), STRIP);
    pictures[name] = webp(canvas);
    const open = cropped(canvas, VIEWS.open);
    pictures[`${name}-thumb`] = webp(square(open, painted(open), 160, 6));
  }
  return {
    pictures,
    flowers: { FLOWERS, STRIP, VIEWS },
    hat: { stage: H.STAGE, hat: H.HAT, opening: H.OPENING, boxes: { ...hatBoxes, stems: boxes.stems }, bunch: B.BUNCH, ...H.PLACE, pressed: B.SLOTS.map(H.pressed) },
    pot: { stage: P.STAGE, can: P.CAN, stem: P.STEM, boxes: potBoxes, ...P.PLACE, plants: P.PLANTS },
    layout: {
      stage: B.STAGE,
      middle: B.MIDDLE,
      crease: B.CREASE,
      boxes,
      bunch: B.BUNCH,
      inPaper: B.IN_PAPER,
      slots: B.SLOTS.map((slot) => {
        const [x, y, size, turn, view, two, three] = slot;
        return { x, y, size, turn, view, two, three, drawn: B.drawnIn(slot) };
      }),
    },
  };
});
await browser.close();

const sizes = {};
for (const [name, data] of Object.entries(pictures)) {
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(new URL(`${name}.webp`, out), bytes);
  sizes[name] = bytes.length;
  console.log(`${name}.webp`.padEnd(24), `${(bytes.length / 1024).toFixed(1)} KB`);
}
const sum = (names) => names.reduce((total, name) => total + sizes[name], 0) / 1024;
const ways = {
  'in paper': sum(Object.keys(sizes).filter((name) => /^paper-(?!thumb)/.test(name))),
  'under a hat': sum(['paper-stems', ...Object.keys(sizes).filter((name) => /^hat-(?!thumb)/.test(name))]),
  'in a pot': sum(Object.keys(sizes).filter((name) => /^pot-(?!thumb)/.test(name))),
};
const heads = flowers.FLOWERS.map((name) => sizes[name] / 1024).sort((a, b) => a - b);
const most = heads.slice(-3).reduce((a, b) => a + b);
for (const [way, kb] of Object.entries(ways)) console.log(`a bouquet ${way} downloads ${(kb + heads[0]).toFixed(0)} KB with the lightest flower alone, ${(kb + most).toFixed(0)} KB with the three heaviest`);

// Where each layer sits, for the gift to place them by the same numbers.
const compact = (value) => JSON.stringify(value).replace(/"(\w+)":/g, '$1:').replaceAll('"', "'");
const list = (items) => `[\n${items.map((item) => `    ${compact(item)},\n`).join('')}  ]`;
const { slots, ...rest } = layout;
writeFileSync(
  new URL('flower-layout.js', here),
  `// Written by art/build-flowers.mjs: the flowers, where the three views of each lie on its strip, and\n// where each layer of the paper, the hat and the pot and each flower goes.\nexport const FLOWERS = ${compact(flowers.FLOWERS)};\nexport const STRIP = ${compact(flowers.STRIP)};\nexport const VIEWS = ${compact(flowers.VIEWS)};\nexport const PAPER = {\n${Object.entries(rest).map(([key, value]) => `  ${key}: ${compact(value)},\n`).join('')}  slots: ${list(slots)},\n};\nexport const HAT = {\n${Object.entries(hat).map(([key, value]) => `  ${key}: ${compact(value)},\n`).join('')}};\nexport const POT = {\n${Object.entries(pot).map(([key, value]) => `  ${key}: ${key === 'plants' ? list(value) : compact(value)},\n`).join('')}};\n`,
);
