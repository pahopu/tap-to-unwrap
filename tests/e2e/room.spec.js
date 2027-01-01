import { expect, test } from '@playwright/test';
import { hashFor, lowContrast, once, pictures, sample, scenes, settled } from './helpers.js';
import { GIFT_PAGES } from '../../src/shared/gift-pages.js';

// Every style there is, by the gift and the link that carries it.
const styles = [
  ...scenes.map((s) => ['snow-globe', { s }]),
  ...[{ z: 'goat' }, { e: 'lotus' }, { e: 'mai' }, { e: 'blush' }].map((data) => ['lucky-envelope', data]),
  ...[{}, { b: 'midnight' }, { b: 'sunny' }].map((data) => ['chocolate-box', data]),
  ...[{}, { c: 'midnight' }, { c: 'cupcakes' }].map((data) => ['birthday-cake', data]),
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
    expect(rooms.size).toBe(await first.locator('.choice').count());
  });
}

test('every gift can be chosen on the create page', once, async ({ page }) => {
  await page.goto('./');
  const offered = await page.locator('input[name=gift]').evaluateAll((all) => all.map(({ value }) => value));
  expect(offered.sort()).toEqual(Object.keys(GIFT_PAGES).sort());
});

for (const [id, data] of styles) {
  test(`${named(id, data)}: the room is right before the app arrives`, async ({ page }) => {
    await page.route('**/assets/*.js', (route) => route.abort());
    await page.goto(link(id, data));
    const early = await theme(page);
    expect(early).toBeTruthy();
    await page.unroute('**/assets/*.js');
    await page.reload();
    await expect(page.locator('[data-gift]')).toBeVisible();
    expect(await theme(page)).toBe(early);
  });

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
