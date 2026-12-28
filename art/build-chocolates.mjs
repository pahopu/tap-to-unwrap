// Paints the chocolate boxes' layers and writes where each one goes. Run with `npm run art`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const here = new URL('./', import.meta.url);
const out = new URL('../src/gifts/chocolate-box/art/', here);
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
  const { boxes, leftovers, STAGE } = await load('chocolates.js');
  const [W, H] = STAGE;
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const webp = (canvas, quality = 0.8) => canvas.toDataURL('image/webp', quality).split(',')[1];

  // One layer on the whole stage, with the part of it that has any paint.
  const layer = (draw, scale) => {
    const canvas = make(W, H);
    const painter = createPainter(canvas, W, H);
    painter.g.translate((W / 2) * (1 - scale), 0);
    painter.g.scale(scale, scale);
    draw(painter);
    painter.g.resetTransform();
    painter.finish({ vignette: false, grain: 7 });
    const { data } = painter.g.getImageData(0, 0, W, H);
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (data[(y * W + x) * 4 + 3] > 6) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      }
    }
    return { canvas, box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] };
  };
  const cropped = ({ canvas, box: [x, y, w, h] }) => {
    const copy = make(w, h);
    copy.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);
    return copy;
  };
  // The small moving pieces share one sheet, so a box is a few downloads rather than two dozen.
  const sheet = (pieces) => {
    const WIDE = 1024, GAP = 4;
    const places = {};
    let x = 0, y = 0, row = 0;
    for (const [name, { box: [, , w, h] }] of Object.entries(pieces).sort((a, b) => b[1].box[3] - a[1].box[3])) {
      if (x + w > WIDE) [x, y, row] = [0, y + row + GAP, 0];
      places[name] = [x, y];
      x += w + GAP;
      row = Math.max(row, h);
    }
    const canvas = make(WIDE, y + row);
    for (const [name, piece] of Object.entries(pieces)) canvas.getContext('2d').drawImage(cropped(piece), ...places[name]);
    return { canvas, places };
  };

  const pictures = {};
  const layout = {};
  for (const box of boxes) {
    const { id, scale = 1, size = 1 } = box;
    const on = (x, y) => [Math.round((W / 2) * (1 - scale) + x * scale), Math.round(y * scale)];
    const tray = layer(box.tray, scale);
    const lid = layer(box.lid, scale);
    const lining = layer(box.liningArt, scale);
    const treats = box.treats.map((draw, i) =>
      layer((p) => {
        seed(box.seed + i);
        p.g.translate(...box.spots[i]);
        p.g.scale(size, size);
        draw(p, 0, 0);
      }, scale),
    );
    const ribbon = Object.fromEntries(Object.entries(box.ribbon()).map(([name, draw]) => [name, layer(draw, scale)]));
    const pieces = {
      ...ribbon,
      ...Object.fromEntries(treats.map((treat, i) => [`treat-${i}`, treat])),
      crumbs: layer((p) => leftovers(p, box.crumb), 1),
    };
    const { canvas, places } = sheet(pieces);
    for (const [name, picture] of Object.entries({ tray, lid, lining })) pictures[`${id}-${name}`] = webp(cropped(picture));
    pictures[`${id}-pieces`] = webp(canvas);

    // The small picture on the create page: the box shut and tied.
    const shut = make(W, H);
    for (const each of [tray, lid, ...Object.values(ribbon)]) shut.getContext('2d').drawImage(each.canvas, 0, 0);
    const [lx, ly, lw, lh] = lid.box;
    const side = Math.max(lw, lh) + 24;
    const thumb = make(240, 240);
    thumb.getContext('2d').drawImage(shut, lx + lw / 2 - side / 2, ly + lh / 2 - side / 2, side, side, 0, 0, 240, 240);
    pictures[`${id}-thumb`] = webp(thumb);

    layout[id] = {
      tray: tray.box,
      lid: lid.box,
      lining: lining.box,
      sheet: [canvas.width, canvas.height],
      // Each piece: where it lies on the stage, then where it is cut from the sheet.
      pieces: Object.fromEntries(Object.entries(pieces).map(([name, { box: at }]) => [name, [...at, ...places[name]]])),
      ribbon: Object.keys(ribbon),
      spots: box.spots.map(([x, y]) => on(x, y)),
      hit: box.hit.map((v) => Math.round(v * scale)),
      knot: on(...box.knot),
      // The lid turns about `from` when shut and has gone over to `to` when it is edge on.
      hinge: box.hinge.map((y) => Math.round(y * scale)),
      liningBase: Math.round(box.liningBase * scale),
    };
  }
  return { pictures, layout };
});
await browser.close();

const sizes = {};
for (const [name, data] of Object.entries(pictures)) {
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(new URL(`${name}.webp`, out), bytes);
  console.log(`${name}.webp`.padEnd(22), `${(bytes.length / 1024).toFixed(0)} KB`);
  const [id, part] = name.split('-');
  if (part !== 'thumb') sizes[id] = (sizes[id] ?? 0) + bytes.length;
}
for (const [id, bytes] of Object.entries(sizes)) console.log(`a ${id} box downloads ${(bytes / 1024).toFixed(0)} KB`);

// Where each layer sits, for the gift to place them by the same numbers.
const compact = (value) => JSON.stringify(value).replace(/"(\w+)":/g, '$1:').replaceAll('"', "'");
const lines = Object.entries(layout).map(([id, parts]) => `  ${id}: {\n${Object.entries(parts).map(([key, value]) => `    ${key}: ${compact(value).replace(/'([a-z]+-[a-z0-9]+)':/g, "'$1': ")},\n`).join('')}  },\n`);
writeFileSync(
  new URL('chocolate-layout.js', here),
  `// Written by art/build-chocolates.mjs: where each layer of a box sits on its 800 × 1000 stage.\nexport const STAGE = [800, 1000];\n\nexport const BOXES = {\n${lines.join('')}};\n`,
);
