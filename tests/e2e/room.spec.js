import { expect, test } from '@playwright/test';
import { hashFor, lowContrast, once, pictures, sample, scenes, settled } from './helpers.js';
import { GIFT_PAGES } from '../../src/shared/gift-pages.js';
import { encodeLink } from '../../src/shared/link.js';

// Every style there is, by the gift and the link that carries it.
const styles = [
  ...scenes.map((s) => ['snow-globe', { s }]),
  ...[{ z: 'goat' }, { e: 'lotus' }, { e: 'mai' }, { e: 'blush' }].map((data) => ['lucky-envelope', data]),
  ...[{}, { b: 'midnight' }, { b: 'sunny' }].map((data) => ['chocolate-box', data]),
  ...[{}, { c: 'midnight' }, { c: 'cupcakes' }].map((data) => ['birthday-cake', data]),
  ...[{}, { w: 'hat' }, { w: 'pot' }].map((data) => ['flowers', data]),
];
const link = (id, data) => `./${hashFor({ n: sample.n, m: sample.m, ...data }, id)}`;
const named = (id, data) => `${id} ${Object.values(data)[0] ?? 'as it comes'}`;
const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme);
const colours = (page) =>
  page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return ['--wall', '--round', '--table'].map((name) => root.getPropertyValue(name));
  });
// Top and bottom of something, as it is drawn.
const edges = (page, selector) =>
  page.locator(selector).evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });

for (const id of Object.keys(GIFT_PAGES)) {
  // Read off the form itself, so a gift or a style added later is held to this too.
  test(`${id}: every style has a room of its own, easy to read in`, once, async ({ page }) => {
    await page.goto('./#broken');
    const plain = await colours(page);
    await page.goto(`./#new/${id}`);
    await pictures(page);
    const first = page.locator('#choices .pick').first();
    const rooms = new Map();
    for (const choice of await first.locator('.choice').all()) {
      await choice.click();
      const room = await colours(page);
      expect(room[0]).not.toBe(plain[0]);
      expect(new Set(room).size).toBe(3);
      rooms.set(room.join(), await theme(page));
      expect((await lowContrast(page)).failures).toEqual([]);
    }
    // Where several things go in one gift, they all stand in its one room.
    const several = await first.locator('input[type=checkbox]').count();
    expect(rooms.size).toBe(several ? 1 : await first.locator('.choice').count());
  });
}

test('every gift can be chosen on the create page', once, async ({ page }) => {
  await page.goto('./');
  const offered = await page.locator('input[name=gift]').evaluateAll((all) => all.map(({ value }) => value));
  expect(offered.sort()).toEqual(Object.keys(GIFT_PAGES).sort());
});

for (const [id, data] of styles) {
  for (const [format, address] of [['1', link(id, data)], ['2', `./${encodeLink(id, { ...data, n: sample.n, m: sample.m })}`]]) {
    test(`${named(id, data)}: the room is right before the app arrives, from a format ${format} link`, async ({ page }) => {
      await page.route('**/assets/*.js', (route) => route.abort());
      await page.goto(address);
      const early = await theme(page);
      expect(early).toBe(GIFT_PAGES[id].theme(data));
      await page.unroute('**/assets/*.js');
      await page.reload();
      await expect(page.locator('[data-gift]')).toBeVisible();
      expect(await theme(page)).toBe(early);
    });
  }

  test(`${named(id, data)}: the shut gift stands on the table, and is the brightest thing there`, async ({ page }) => {
    await page.goto(link(id, data));
    await pictures(page);
    await settled(page);
    const gift = await edges(page, '[data-gift]');
    const table = await edges(page, '.room .table');
    expect(table.top).toBeGreaterThan(gift.top + (gift.bottom - gift.top) / 2);
    expect(table.top).toBeLessThan(gift.bottom);
    const box = await page.locator('[data-gift]').boundingBox();
    const shot = await page.screenshot({ clip: { x: box.x + box.width * 0.25, y: box.y + box.height * 0.3, width: box.width * 0.5, height: box.height * 0.5 } });
    const light = await page.evaluate(async (data) => {
      const context = document.createElement('canvas').getContext('2d');
      const grey = (pixels) => {
        let sum = 0;
        for (let i = 0; i < pixels.length; i += 4) sum += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
        return sum / (pixels.length / 4);
      };
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      context.canvas.width = context.canvas.height = 64;
      context.drawImage(image, 0, 0, 64, 64);
      const gift = grey(context.getImageData(0, 0, 64, 64).data);
      const room = ['--wall', '--round', '--table'].map((name) => {
        context.fillStyle = getComputedStyle(document.body).getPropertyValue(name);
        context.fillRect(0, 0, 1, 1);
        return grey(context.getImageData(0, 0, 1, 1).data);
      });
      return { gift, room: Math.max(...room) };
    }, shot.toString('base64'));
    expect(light.gift).toBeGreaterThan(light.room);
  });
}

test('the table stays under a gift as it opens', async ({ page }) => {
  await page.goto(link('lucky-envelope', { z: 'goat' }));
  await pictures(page);
  await page.locator('.hit-seal').click();
  await page.locator('.hit-letter').click();
  await expect(page.locator('.envelope-stage')).toHaveAttribute('data-state', 'open');
  await settled(page);
  await expect
    .poll(async () => {
      const gift = await edges(page, '.envelope');
      const { top } = await edges(page, '.room .table');
      return (top - gift.top) / (gift.bottom - gift.top);
    })
    .toBeCloseTo(0.77, 0);
});

test('on a phone, every gift and its styles can be chosen without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const id of Object.keys(GIFT_PAGES)) {
    await page.goto(`./#new/${id}`);
    await pictures(page);
    await settled(page);
    const bar = await edges(page, '.submit-bar');
    expect((await edges(page, '#gifts')).bottom).toBeLessThan(bar.top);
    expect((await edges(page, '#choices .pick >> nth=0')).bottom, id).toBeLessThan(bar.top);
    // The flowers are the gift, so with the way to give them chosen first, they are still in sight.
    if (id === 'flowers') expect((await edges(page, '.choice:has(input[value=rose])')).bottom).toBeLessThan(bar.top);
  }
});

test('the create page loads no more than the small pictures and the brush marks', once, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const art = [];
  page.on('response', async (response) => response.url().endsWith('.webp') && art.push([response.url(), (await response.body()).length]));
  await page.goto('./#new/lucky-envelope', { waitUntil: 'networkidle' });
  expect(art.length).toBeGreaterThan(4);
  for (const [url, size] of art) expect(size, url).toBeLessThan(17 * 1024);
});

// The script in the page that names the room, run here on any link: what it names, or undefined.
async function roomScript(request) {
  const script = /<script>(\(function firstRoom[\s\S]*?)<\/script>/.exec(await (await request.get('./')).text())[1];
  const run = new Function('location', 'document', script);
  return (hash) => {
    const dataset = {};
    // As a browser would write it in the address.
    run({ hash: new URL(hash, 'https://a.test/').hash }, { documentElement: { dataset } });
    // And as `dataset` keeps it: as text.
    return dataset.theme === undefined ? undefined : String(dataset.theme);
  };
}
const words = [
  { n: sample.n, m: sample.m },
  { n: 'An', m: '新年快樂 🧧 {"s":"cat","e":"mai"} \\" “ữ”\n' },
  { n: '🧧', m: 'ữ'.repeat(300), o: 1801846800 },
  { w: 'hug', k: 'draw', n: 'Ñ', m: 'a\u0000b\ufeff' },
];
const drawing = Buffer.from([2, 0, 255, 255, 0, 1, 5, 5]).toString('base64url');

test('whatever a link says, and whatever a chat app adds to it, its room is known first', once, async ({ request }) => {
  const room = await roomScript(request);
  const tails = ['', '.', ')', '”', '。', '🎁', '%20', '%', '/', '\u200b', '?fbclid=abc', '&utm_source=x'];
  for (const [id, data] of styles) {
    for (const each of words) {
      const all = { ...data, ...each };
      for (const good of [`${hashFor(all, id)}/${drawing}`, encodeLink(id, all), encodeLink(id, all, drawing)]) {
        const added = [...tails.map((tail) => good + tail), `${good.slice(0, 30)}%20${good.slice(30)}`, `${good.slice(0, 30)}%0A${good.slice(30)}`, good.replaceAll('/', '%2F')];
        for (const hash of added) expect(room(hash), hash).toBe(GIFT_PAGES[id].theme(all));
      }
    }
  }
});

test('a cut, changed or hostile link names no room but a known one, and never fails', once, async ({ request }) => {
  const room = await roomScript(request);
  const good = encodeLink('snow-globe', { s: 'cat', ...words[0] });
  for (let i = 1; i < good.length - 4; i++) expect(room(good.slice(0, i)), `${i} characters`).toBeUndefined();
  // A changed link may still name its gift's room, or a name no style has, which leaves the plain one.
  for (let i = 1; i < good.length; i++) for (const other of 'Az0_-') expect(['string', 'undefined']).toContain(typeof room(good.slice(0, i) + other + good.slice(i + 1)));
  for (const hash of ['#', '#2', '#2A', '#2____', '#2%%%', '#1/', '#new/snow-globe', '#broken', encodeLink('nope', {}), hashFor('null'), hashFor('[]')]) expect(room(hash), hash).toBeUndefined();
  for (const id of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    for (const hash of [hashFor({ s: 'cat' }, id), encodeLink(id, { s: 'cat' })]) expect(room(hash), hash).toBeUndefined();
  }
  for (const s of [{ a: 1 }, ['cat'], '"><script>alert(1)</script>', 5, null]) {
    for (const hash of [hashFor({ ...sample, s }), encodeLink('snow-globe', { ...sample, s })]) expect(['string', 'undefined']).toContain(typeof room(hash));
  }
  expect({}.theme).toBeUndefined();
});
