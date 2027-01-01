import { expect, test } from '@playwright/test';
import { expectOpened, hashFor, once, sample, settled } from './helpers.js';

const tones = ['', '\u0300', '\u0309', '\u0303', '\u0301', '\u0323'];
const letters = [...'aăâeêioôơuưy'].flatMap((letter) => tones.map((tone) => (letter + tone).normalize('NFC'))).concat('đ');
// Each case on its own: typed with separate marks, both together would not fit in a message.
const cases = { small: letters.join(''), capital: letters.join('').toLocaleUpperCase('vi') };

const gift = (data) => `./${hashFor({ ...sample, ...data })}`;
const family = (page, selector) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).fontFamily);
const handLoaded = (page) => page.evaluate(() => [...document.fonts].some((face) => face.family.includes('Patrick Hand') && face.status === 'loaded'));
const fontFiles = (page) => {
  const files = [];
  page.on('request', (request) => {
    const name = request.url().split('/').pop();
    if (/\.woff2?$/.test(name)) files.push(name.replace(/-[\w-]{8}\.woff2$/, ''));
  });
  return files;
};

// Which fonts the engine really drew an element with. Only Chromium can say.
async function drawnWith(page, selector) {
  const session = await page.context().newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root } = await session.send('DOM.getDocument');
  const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
  return fonts.map((font) => font.familyName).sort();
}

async function openAll(page, data) {
  await page.goto(gift(data));
  await page.locator('.globe').click();
  await expect(page.locator('#card')).toBeVisible();
  await page.keyboard.press('Shift');
  await settled(page);
}

test('headings, labels, name and message use Patrick Hand; the rest of the interface keeps the system font', async ({ page }) => {
  const files = fontFiles(page);
  await openAll(page, {});
  for (const selector of ['.for', '#who', '#text']) expect(await family(page, selector), selector).toContain('Patrick Hand');
  for (const selector of ['#lang button', 'figcaption', '.hint']) expect(await family(page, selector), selector).not.toContain('Patrick');
  expect(await handLoaded(page)).toBe(true);
  expect(files.sort()).toEqual(['patrick-hand-latin', 'patrick-hand-vietnamese']);
  await page.goto('./');
  for (const selector of ['h1', '#preview-title', '#share-title', 'legend', 'label[for]', '.button']) expect(await family(page, selector), selector).toContain('Patrick Hand');
  for (const selector of ['.lead', '.choice', '#name', '#message']) expect(await family(page, selector), selector).not.toContain('Patrick');
});

test('other Latin letters bring one more file, only when a page needs it', async ({ page }) => {
  const files = fontFiles(page);
  await openAll(page, { n: 'Łukasz Dvořák' });
  expect(files).toContain('patrick-hand-latin-ext');
});

for (const form of ['NFC', 'NFD']) {
  for (const [label, written] of Object.entries(cases)) {
    test(`every ${label} Vietnamese letter is drawn by the font, typed as ${form}`, async ({ page, browserName }) => {
      await openAll(page, { m: written.normalize(form), n: 'Đỗ Thị Ỹ'.normalize(form) });
      expect(await page.locator('#text').textContent()).toBe(written);
      expect(await page.locator('#who').textContent()).toBe('Đỗ Thị Ỹ');
      test.skip(browserName !== 'chromium', 'only Chromium reports the fonts it used');
      expect(await drawnWith(page, '#text')).toEqual(['Patrick Hand']);
      expect(await drawnWith(page, '#who')).toEqual(['Patrick Hand']);
    });
  }
}

test('emoji and other scripts fall back, with the text left as written', async ({ page, browserName }) => {
  const text = 'Chúc mừng 🎄❤️ · Счастья · 圣诞快乐 · สวัสดี';
  await openAll(page, { m: text });
  expect(await page.locator('#text').textContent()).toBe(text);
  test.skip(browserName !== 'chromium', 'only Chromium reports the fonts it used');
  const used = await drawnWith(page, '#text');
  expect(used).toContain('Patrick Hand');
  expect(used.length).toBeGreaterThan(1);
});

const place = (page) => page.evaluate(() => JSON.stringify(['.for', '.globe', '.stand', '#hint'].map((s) => document.querySelector(s).getBoundingClientRect())));
const delayFonts = (page, ms) =>
  page.route('**/*.woff2', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, ms));
    await route.continue().catch(() => {});
  });

test('a late font moves nothing: the page is built once it has arrived', async ({ page }) => {
  await delayFonts(page, 700);
  await page.goto(gift({}));
  await expect(page.locator('.for')).toBeVisible();
  expect(await handLoaded(page)).toBe(true);
  await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
  const first = await place(page);
  await page.waitForTimeout(600);
  expect(await place(page)).toBe(first);
});

test('a font that is far too slow is not swapped in under the reader', async ({ page }) => {
  await delayFonts(page, 3500);
  await page.goto(gift({}));
  await expect(page.locator('.for')).toBeVisible();
  const first = await place(page);
  await page.waitForTimeout(2500);
  expect(await handLoaded(page)).toBe(false);
  expect(await place(page)).toBe(first);
  await page.locator('.globe').click();
  await expectOpened(page, sample.m);
});

test('the font licence is published with the site', once, async ({ request }) => {
  const licence = await request.get('./patrick-hand-OFL.txt');
  expect(await licence.text()).toContain('SIL OPEN FONT LICENSE');
});

test('the envelope shares the one font, and draws marks typed separately', async ({ page, browserName }) => {
  const files = fontFiles(page);
  const name = 'Đỗ Thị Ỹ';
  await page.goto(`./${hashFor({ z: 'goat', n: name.normalize('NFD'), m: cases.small.normalize('NFD') }, 'lucky-envelope')}`);
  await page.locator('.hit-seal').click();
  await page.locator('.hit-letter').click();
  await expect(page.locator('.note')).toBeVisible();
  await settled(page);
  expect(await page.locator('#text').textContent()).toBe(cases.small);
  expect(await page.locator('h1 .who').textContent()).toBe(name);
  expect(files.sort()).toEqual(['patrick-hand-latin', 'patrick-hand-vietnamese']);
  test.skip(browserName !== 'chromium', 'only Chromium reports the fonts it used');
  expect(await drawnWith(page, '#text')).toEqual(['Patrick Hand']);
  expect(await drawnWith(page, 'h1 .who')).toEqual(['Patrick Hand']);
});
