// Sketches only: the evidence behind the repaint. Crops of every gift at one scale and a few
// measurements. Run from the repository: node art/sketches/study.mjs <out.png>
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('../../', import.meta.url);
const types = { js: 'text/javascript', webp: 'image/webp' };
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e));
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  if (!path) return route.fulfill({ contentType: 'text/html', body: '<meta charset="utf-8">' });
  return route.fulfill({ contentType: types[path.split('.').pop()], body: readFileSync(new URL(path, root)) });
});
await page.goto('http://art.test/');

const { sheet, numbers } = await page.evaluate(async () => {
  const L = await import('http://art.test/art/sketches/lineup.js');
  const { cakeGifts } = await import('http://art.test/art/sketches/gifts.js');
  const gifts = [['globe', await L.globe()], ['envelope', await L.envelope()], ['box', await L.chocolates()], ...(await cakeGifts())];
  const sheet = Object.assign(document.createElement('canvas'), { width: 1800, height: 1240 });
  const g = sheet.getContext('2d');
  g.fillStyle = '#17264a';
  g.fillRect(0, 0, 1800, 1240);
  const numbers = {};
  gifts.forEach(([name, gift], i) => {
    // Each gift at 600 px of painted size; below it the middle of it, twice as large again.
    const k = 600 / Math.sqrt(gift.width * gift.height);
    const one = Object.assign(document.createElement('canvas'), { width: Math.round(gift.width * k), height: Math.round(gift.height * k) });
    one.getContext('2d').drawImage(gift, 0, 0, one.width, one.height);
    const x = (i % 3) * 600, y = Math.floor(i / 3) * 620;
    g.drawImage(one, one.width * 0.22, one.height * 0.42, 300, 300, x, y, 600, 600);
    g.fillStyle = '#fff';
    g.font = '24px sans-serif';
    g.fillText(name, x + 12, y + 30);
    // Texture: mean step in lightness between neighbours, and how much of the paint sits on a hard edge.
    const { data, width, height } = one.getContext('2d').getImageData(0, 0, one.width, one.height);
    const lum = (j) => 0.3 * data[j] + 0.59 * data[j + 1] + 0.11 * data[j + 2];
    let steps = 0, hard = 0, n = 0;
    const colours = new Set();
    for (let yy = 1; yy < height - 1; yy++) for (let xx = 1; xx < width - 1; xx++) {
      const j = (yy * width + xx) * 4;
      if ([j, j + 4, j + width * 4].some((q) => data[q + 3] < 250)) continue;
      const d = (Math.abs(lum(j) - lum(j + 4)) + Math.abs(lum(j) - lum(j + width * 4))) / 2;
      steps += d;
      if (d > 28) hard++;
      n++;
      colours.add(((data[j] >> 5) << 6) | ((data[j + 1] >> 5) << 3) | (data[j + 2] >> 5));
    }
    numbers[name] = { grain: +(steps / n).toFixed(1), hardEdges: +((100 * hard) / n).toFixed(1), colours: colours.size };
  });
  return { sheet: sheet.toDataURL('image/png').split(',')[1], numbers };
});
await browser.close();
writeFileSync(process.argv[2], Buffer.from(sheet, 'base64'));
console.table(numbers);
