// Paints the cake sketches into screenshots/cakes/ and prints what each would weigh.
// Run from the repository: node art/sketches/build-cakes.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const art = new URL('../', import.meta.url);
const root = new URL('../../', import.meta.url);
const out = new URL('screenshots/cakes/', root);
mkdirSync(out, { recursive: true });

const types = { js: 'text/javascript', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png' };
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await context.newPage();
page.on('pageerror', (e) => console.error(e));
await page.route('http://art.test/**', (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  if (!path) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<meta charset="utf-8">' });
  return route.fulfill({ contentType: types[path.split('.').pop()], body: readFileSync(new URL(path, root)) });
});
await page.goto('http://art.test/');

const font = 'src/shared/fonts/patrick-hand-latin.woff2';


const weights = await page.evaluate(async (font) => {
  const load = (path) => import(`http://art.test/art/${path}`);
  const { createPainter } = await load('paint.js');
  const { seed } = await load('brush.js');
  const { cakes, candle, flame, smoke, wickOf } = await load('sketches/cakes.js');
  const face = new FontFace('Hand', `url(http://art.test/${font})`);
  document.fonts.add(await face.load());

  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const layer = (draw, w = 800, h = 1000, grain = 7) => {
    const canvas = make(w, h);
    const painter = createPainter(canvas, w, h);
    draw(painter);
    painter.finish({ vignette: false, grain });
    return canvas;
  };
  // Bytes of the painted part of a layer, as WebP at the quality the gifts use.
  const bytes = (canvas) => {
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    let x0 = canvas.width, y0 = canvas.height, x1 = 0, y1 = 0;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] > 6) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
    const copy = make(x1 - x0 + 1, y1 - y0 + 1);
    copy.getContext('2d').drawImage(canvas, -x0, -y0);
    return Math.round((copy.toDataURL('image/webp', 0.8).split(',')[1].length * 3) / 4);
  };

  const painted = {};
  const weights = {};
  for (const cake of cakes) {
    const base = layer(cake.cake);
    const wish = layer(cake.wish);
    const candles = cake.candles.map((c, i) => layer((p) => { seed(700 + i); candle(p, c.x, c.y, c); }));
    const flames = cake.candles.map((c, i) => layer((p) => { seed(800 + i); flame(p, c.x, c.y - wickOf(c.h), c.h < 100 ? 0.9 : 1); }, 800, 1000, 0));
    const smokes = cake.candles.map((c, i) => layer((p) => { seed(900 + i); smoke(p, c.x + 2, c.y - wickOf(c.h), 1, cake.smoke, i % 2 ? -1 : 1); }, 800, 1000, 0));
    painted[cake.id] = { base, wish, candles, flames, smokes };

    // What the gift would fetch: the cake, the wish's art, one of each kind of candle, a flame and a wisp.
    const kinds = new Map(cake.candles.map((c, i) => [`${c.wax}${c.stripe}${c.h}`, candles[i]]));
    weights[cake.id] = { cake: bytes(base), wish: bytes(wish), candles: [...kinds.values()].reduce((n, c) => n + bytes(c), 0), flameAndSmoke: bytes(flames[0]) + bytes(smokes[0]) };
  }
  window.painted = painted;
  window.cakes = cakes;
  window.layer = layer;
  return weights;
}, font);

// ---------- phone pictures ----------
const WISH = 'Happy birthday! May the year ahead be kind to you, full of good mornings, easy laughs and plenty of cake.';

async function phone(id, state, targets = false) {
  await page.evaluate(({ id, state, WISH, targets }) => {
    const cake = window.cakes.find((c) => c.id === id);
    const art = window.painted[id];
    const lit = state === 'lit';
    const { top, night, accent, muted } = cake.theme;
    const stage = document.createElement('canvas');
    stage.width = 800;
    stage.height = 1000;
    const g = stage.getContext('2d');
    const halo = (x, y, r, rgb, a) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${rgb},${a})`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    if (lit) halo(400, 460, 400, '255,190,110', 0.34);
    const topper = id === 'strawberry';
    g.drawImage(art.base, 0, 0);
    // Unlit candles stand in a cooler light; the topper goes behind them.
    if (!lit && topper) g.drawImage(art.wish, 0, 0);
    for (const c of art.candles) g.drawImage(c, 0, 0);
    if (lit) {
      for (const c of cake.candles) halo(c.x, c.y - c.h - 50, 88, '255,200,110', 0.6);
      for (const f of art.flames) g.drawImage(f, 0, 0);
    } else for (const s of art.smokes) g.drawImage(s, 0, 0);
    if (targets) {
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      g.setLineDash([10, 8]);
      for (const c of cake.candles) {
        if (id === 'cupcakes') g.strokeRect(c.x - 100, c.y - 180, 200, 330);
        else g.strokeRect(c.x - 55, c.y - c.h - 110, 110, c.h + 120);
      }
    }

    const sky = id === 'midnight' && !lit;
    const paper = id === 'cupcakes' && !lit;
    // The page shrinks the stand to make room for the note, as the globe shrinks when it opens.
    const width = paper ? 310 : 359;
    // The stand glides down to leave the sky or the card its room.
    const drop = sky ? 190 : paper ? 46 : lit ? 60 : 20;
    const words = !lit && (id === 'strawberry'
      ? `<div class="on card">${WISH}</div>`
      : '');
    document.head.innerHTML = `<meta charset="utf-8"><style>
      body { margin: 0; width: 390px; height: 844px; overflow: hidden; color: #f4f8ff; font-family: -apple-system, sans-serif; text-align: center;
        background: radial-gradient(120% 80% at 50% 0%, ${sky ? '#211e55' : top} 0%, ${night} 70%) ${night}; }
      header { display: flex; justify-content: space-between; align-items: center; padding: 10px 16px; height: 44px; }
      header b { font: 24px Hand; } header span { font-size: 13px; color: ${muted}; }
      h1 { font: 400 31px/1.25 Hand; margin: 6px 0 14px; } h1 i { font-style: normal; color: ${accent}; }
      .stage { position: relative; width: ${width}px; height: ${width * 1.25}px; margin: ${drop}px auto 0; }
      .stage canvas { width: 100%; height: 100%; }
      .on { position: absolute; display: flex; align-items: center; justify-content: center; font-family: Hand; text-wrap: balance; }
      .card { left: 11%; width: 78%; top: 3.5%; height: 32%; color: #5a1a30; font-size: 23px; line-height: 1.3; }
      .stars { position: absolute; left: 0; top: 112px; width: 390px; }
      .bunting { position: absolute; left: 0; top: 104px; width: 390px; }
      .sky { left: 40px; width: 310px; top: 150px; height: 140px; color: #ffe9b4; font-size: 25px; line-height: 1.35; text-shadow: 0 0 12px #ffb84a99, 0 2px 6px #000; }
      .note { margin: 8px 24px 0; padding: 18px 20px; font: 22px/1.35 Hand; color: #2b2118; background: #fbf1da; border-radius: 20px; box-shadow: inset 0 0 0 6px #fbf1da, inset 0 0 0 9px #e9b552; text-wrap: balance; }
      p { margin: 12px 0 0; color: ${muted}; font-size: 15px; }
    </style>`;
    document.body.innerHTML = `<header><b>tap-to-unwrap</b><span>EN &nbsp; VI</span></header>
      <h1>${lit ? 'A cake for <i>you</i>' : 'Happy birthday, <i>you</i>'}</h1>
      <div class="stage">${words || ''}</div>
      ${paper ? `<div class="note">${WISH}</div>` : ''}
      <p>${lit ? (id === 'cupcakes' ? 'Tap each cupcake to blow out its candle' : 'Tap each candle to blow it out') : ''}</p>`;
    document.querySelector('.stage').prepend(stage);
    if (sky || paper) {
      art.wish.className = sky ? 'stars' : 'bunting';
      document.body.append(art.wish);
      if (sky) document.body.insertAdjacentHTML('beforeend', `<div class="on sky">${WISH}</div>`);
    }
  }, { id, state, WISH, targets });
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot();
}

const letters = { strawberry: 'a', midnight: 'b', cupcakes: 'c' };
for (const [id, letter] of Object.entries(letters)) {
  for (const state of ['lit', 'out']) writeFileSync(new URL(`${letter}-${id}-${state}.png`, out), await phone(id, state));
  writeFileSync(new URL(`targets-${letter}-${id}.png`, out), await phone(id, 'lit', true));
}

// ---------- beside the gifts there are now ----------
await page.setViewportSize({ width: 1080, height: 860 });
const lineup = await page.evaluate(async () => {
  const load = (path) => import(`http://art.test/art/${path}`);
  const envelope = await load('envelope.js');
  const { STAGE } = await load('envelope-layout.js');
  const { boxes } = await load('chocolates.js');
  const { goat } = await load('seals/goat.js');
  const image = async (path) => {
    const img = new Image();
    img.src = `http://art.test/${path}`;
    await img.decode();
    return img;
  };
  const canvas = document.createElement('canvas');
  canvas.width = 2160;
  canvas.height = 1720;
  const g = canvas.getContext('2d');
  g.scale(2, 2);
  const bg = g.createRadialGradient(540, 0, 0, 540, 0, 1000);
  bg.addColorStop(0, '#27406f');
  bg.addColorStop(1, '#0b1530');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1080, 860);
  const label = (text, x, y) => {
    g.fillStyle = '#f4f8ff';
    g.font = '26px Hand';
    g.textAlign = 'center';
    g.fillText(text, x, y);
  };

  // The globe, from its own pictures.
  const scene = await image('src/gifts/snow-globe/art/village.webp');
  const stand = await image('src/gifts/snow-globe/art/base-walnut.webp');
  g.save();
  g.beginPath();
  g.arc(180, 190, 140, 0, 7);
  g.clip();
  g.drawImage(scene, 40, 50, 280, 280);
  g.restore();
  g.strokeStyle = '#cfe0ff88';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(180, 190, 140, 0, 7);
  g.stroke();
  g.drawImage(stand, 68, 310, 224, (224 * stand.height) / stand.width);
  label('Snow globe', 180, 405);

  const envelopeLayers = [envelope.base, envelope.pocket, envelope.flap, (q) => envelope.seal(q, goat)].map((d) => window.layer(d, ...STAGE, 6));
  for (const each of envelopeLayers) g.drawImage(each, 540 - 400 * 0.4, 370 - 922 * 0.4, 320, 400);
  label('Lucky envelope', 540, 405);

  const { tray, lid, ribbon, scale } = boxes[0];
  for (const draw of [tray, lid, ...Object.values(ribbon())]) {
    const each = window.layer((p) => {
      p.g.translate(400 * (1 - scale), 0);
      p.g.scale(scale, scale);
      draw(p);
      p.g.resetTransform();
    }, 800, 1000, 6);
    g.drawImage(each, 900 - 160, 370 - 940 * 0.4, 320, 400);
  }
  label('Box of chocolates', 900, 405);

  window.cakes.forEach((cake, i) => {
    const art = window.painted[cake.id];
    const x = 180 + i * 360 - 160, y = 420;
    const gr = g.createRadialGradient(x + 160, y + 180, 0, x + 160, y + 180, 170);
    gr.addColorStop(0, 'rgba(255,190,110,0.28)');
    gr.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = gr;
    g.fillRect(x, y, 320, 400);
    for (const each of [art.base, ...art.candles, ...art.flames]) g.drawImage(each, x, y, 320, 400);
    label(`${'ABC'[i]}. ${cake.name}`, x + 160, 843);
  });
  return canvas.toDataURL('image/png').split(',')[1];
});
writeFileSync(new URL('all-gifts.png', out), Buffer.from(lineup, 'base64'));
await browser.close();

for (const [id, w] of Object.entries(weights)) {
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  console.log(id.padEnd(12), Object.entries(w).map(([k, v]) => `${k} ${(v / 1024).toFixed(0)} KB`).join(', '), `=> ${(total / 1024).toFixed(0)} KB`);
}
