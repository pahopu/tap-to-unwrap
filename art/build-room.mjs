// Paints what the room behind every page is made of: brush marks to lay over its colours, and the
// edges one broad brush leaves. Run with `npm run art`. None of it has a colour of its own, except the
// gilt frame round a letter, so a gift only names its colours (see src/shared/room/room.css).
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { between, seed, wobble } from './brush.js';

const here = new URL('./', import.meta.url);
const out = new URL('../src/shared/room/', here);

const round = (value) => Math.round(value * 10) / 10;
// Curves through the midpoints, as the painter draws them, so nothing has a ruler edge.
function outline(points) {
  const count = points.length;
  const middle = (i) => [0, 1].map((k) => round((points[i % count][k] + points[(i + 1) % count][k]) / 2));
  return `M${middle(count - 1).join(' ')}${points.map(([x, y], i) => `Q${round(x)} ${round(y)} ${middle(i).join(' ')}`).join('')}Z`;
}
const picture = (width, height, body, more = '') =>
  `url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}'${more}>${body}</svg>`.replaceAll('"', "'").replaceAll('#', '%23').replaceAll('<', '%3C').replaceAll('>', '%3E')}")`;
const stretched = " preserveAspectRatio='none'";
// A four-sided patch whose sides wander by about `rough`.
function patch(width, height, rough, step) {
  const a = rough * 1.5;
  return wobble([[a, a], [width - a, rough], [width - rough, height - a], [rough, height - rough]], rough, true, step);
}

seed(4);
const sheet = picture(400, 800, `<path d='${outline(patch(400, 800, 5, 46))}'/>`, stretched);

seed(8);
const crest = Array.from({ length: 30 }, (_, i) => [i * 52 - 20, 17 + between(-13, 13)]);
const edge = picture(1440, 40, `<path d='${outline([[-90, 60], ...crest, [1560, 60]])}'/>`, stretched);

// One pull of a loaded brush, its bristles running dry at either end.
seed(47);
const bristle = (x, y, length, width) => `<path d='M${round(x - length / 2)} ${round(y)}q${round(length / 2)} ${round(between(-3, 3))} ${round(length)} ${round(between(-2, 2))}' stroke='#000' stroke-width='${round(width)}' stroke-linecap='round' fill='none'/>`;
const pull = `<path d='${outline(wobble([[24, 10], [690, 7], [700, 60], [692, 112], [26, 114], [14, 62]], 4, true, 60))}'/>`;
const ends = [
  ...Array.from({ length: 8 }, (_, i) => bristle(between(672, 692), 15 + i * 13, between(44, 70), between(7, 12))),
  ...Array.from({ length: 6 }, (_, i) => bristle(between(24, 34), 20 + i * 16, between(26, 40), between(8, 13))),
];
const stroke = picture(720, 120, pull + ends.join(''), stretched);

// The frame of a letter, cut in nine so that its corners keep their shape.
seed(12);
const gilt = outline(patch(300, 300, 3, 34));
const paper = outline(wobble([[13, 13], [288, 12], [287, 288], [12, 287]], 2, true, 34));
const frame = picture(300, 300, `<path d='${gilt}' fill='#ffc94d'/><path d='${paper}' fill='#fbf1da'/>`, " width='300' height='300'");

const css = `/* Painted by art/build-room.mjs: run \`npm run art\` rather than editing this. */
:root {
  --sheet: ${sheet};
  --table-edge: ${edge};
  --stroke: ${stroke};
  --frame: ${frame};
}
`;
writeFileSync(new URL('shapes.css', out), css);
console.log('shapes.css'.padEnd(22), `${(css.length / 1024).toFixed(1)} KB`);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  return route.fulfill(path ? { contentType: 'text/javascript', body: readFileSync(new URL(path, here)) } : { contentType: 'text/html', body: '' });
});
await page.goto('http://art.test/');
// A few long, broad strokes in white. Small, and in few strengths: it is only ever a tint.
const data = await page.evaluate(async () => {
  const { between, seed } = await import('http://art.test/brush.js');
  const { createPainter } = await import('http://art.test/paint.js');
  const size = 400;
  const canvas = document.createElement('canvas');
  const painter = createPainter(canvas, size, size);
  seed(41);
  const strokes = Array.from({ length: 24 }, () => [between(0, size), between(0, size), between(150, 260), between(30, 46), -0.28 + between(-0.16, 0.16), between(0.3, 0.6)]);
  strokes.forEach(([x, y, length, width, angle, alpha], i) => {
    // Again past every side, so the tile meets itself without a seam.
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        seed(900 + i);
        painter.dab(x + dx, y + dy, length, width, angle, '#ffffff', alpha);
      }
    }
  });
  const image = painter.g.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data.fill(255, i, i + 3);
    image.data[i + 3] = Math.round(image.data[i + 3] / 32) * 32;
  }
  painter.g.putImageData(image, 0, 0);
  return canvas.toDataURL('image/webp', 0.1).split(',')[1];
});
await browser.close();
const bytes = Buffer.from(data, 'base64');
writeFileSync(new URL('strokes.webp', out), bytes);
console.log('strokes.webp'.padEnd(22), `${(bytes.length / 1024).toFixed(1)} KB`);
