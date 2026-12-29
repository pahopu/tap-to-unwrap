// Sketches only: the pictures for judging the repaint. Run after build-cakes.mjs, from the repository:
// node art/sketches/compare.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('../../', import.meta.url);
const out = new URL('screenshots/cakes/v2/', root);
const types = { js: 'text/javascript', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e));
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  if (!path) return route.fulfill({ contentType: 'text/html', body: '<meta charset="utf-8">' });
  return route.fulfill({ contentType: types[path.split('.').pop()], body: readFileSync(new URL(path, root)) });
});
await page.goto('http://art.test/');

const pictures = await page.evaluate(async () => {
  const L = await import('http://art.test/art/sketches/lineup.js');
  const { cakeGifts } = await import('http://art.test/art/sketches/gifts.js');
  const face = new FontFace('Hand', 'url(http://art.test/src/shared/fonts/patrick-hand-latin.woff2)');
  document.fonts.add(await face.load());
  const image = async (path) => {
    const img = new Image();
    img.src = `http://art.test/${path}`;
    await img.decode();
    return img;
  };
  const board = (w, h) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    const bg = g.createRadialGradient(w / 2, 0, 0, w / 2, 0, Math.max(w, h));
    bg.addColorStop(0, '#27406f');
    bg.addColorStop(1, '#0b1530');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f8ff';
    g.textAlign = 'center';
    g.font = '30px Hand';
    return [c, g];
  };
  const png = (c) => c.toDataURL('image/png').split(',')[1];
  const files = {};

  // Six gifts, each with about the same painted area. The cakes stand between the others, so that
  // the eye cannot sort them out by row.
  const cakes = Object.fromEntries(await cakeGifts());
  const six = [await L.globe(), cakes.strawberry, await L.envelope(), cakes.midnight, await L.chocolates(), cakes.cupcakes];
  const [all, g] = board(1800, 1220);
  six.forEach((gift, i) => L.place(g, gift, 300 + (i % 3) * 600, 540 + Math.floor(i / 3) * 610, 450));
  files['all-gifts'] = png(all);
  const small = Object.assign(document.createElement('canvas'), { width: 360, height: 244 });
  const s = small.getContext('2d');
  s.imageSmoothingQuality = 'high';
  s.drawImage(all, 0, 0, 360, 244);
  files['all-gifts-thumbnail'] = png(small);

  const [ba, b] = board(1260, 1860);
  for (const [i, name] of ['a-strawberry', 'b-midnight', 'c-cupcakes'].entries()) {
    for (const [row, folder] of ['', 'v2/'].entries()) {
      const shot = await image(`screenshots/cakes/${folder}${name}-lit.png`);
      b.drawImage(shot, 15 + i * 420, 60 + row * 910, 390, 844);
    }
    b.fillText(`${'ABC'[i]}, before`, 210 + i * 420, 42);
    b.fillText(`${'ABC'[i]}, after`, 210 + i * 420, 952);
  }
  files['before-after'] = png(ba);

  // Where the present gifts differ among themselves, cut from their shipped pictures.
  const [mm, m] = board(1500, 1000);
  const crop = (gift, [x, y, w, h], cx, cy, side = 400) => {
    const k = Math.min(side / (gift.width * w), side / (gift.height * h));
    m.drawImage(gift, gift.width * x, gift.height * y, gift.width * w, gift.height * h, cx - (gift.width * w * k) / 2, cy - (gift.height * h * k) / 2, gift.width * w * k, gift.height * h * k);
  };
  const whole = [0, 0, 1, 1];
  const panel = (i, title, pairs) => {
    const x = 250 + (i % 3) * 500, y = Math.floor(i / 3) * 500;
    m.fillText(title, x, y + 45);
    pairs.forEach(([gift, box], k) => crop(gift, box, x - 118 + k * 236, y + 270, 222));
  };
  const hanoi = await L.globe('hanoi'), cat = await L.globe('cat'), village = await L.globe();
  const red = await L.envelope(), blossom = await L.chocolates(), night = await L.chocolates('midnight');
  panel(0, '1. Viewed from the front / from above', [[red, whole], [blossom, whole]]);
  panel(1, '2. Faces: big glossy eyes / small dots', [[cat, [0.28, 0.2, 0.44, 0.34]], [red, [0.27, 0.22, 0.4, 0.34]]]);
  panel(2, '3. Flat ribbon on brushed paper', [[blossom, [0.2, 0.2, 0.6, 0.6]], [night, [0.2, 0.2, 0.6, 0.6]]]);
  panel(3, '4. Detail: a street / a few flowers', [[hanoi, [0, 0, 1, 0.8]], [red, whole]]);
  panel(4, '5. Outline on the snowman only', [[village, [0.55, 0.52, 0.32, 0.3]], [village, [0.12, 0.34, 0.32, 0.3]]]);
  files['present-gift-mismatches'] = png(mm);
  return files;
});
await browser.close();
for (const [name, data] of Object.entries(pictures)) writeFileSync(new URL(`${name}.png`, out), Buffer.from(data, 'base64'));
