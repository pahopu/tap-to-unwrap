import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';
import { CREATE, beforeTet, doodle, draw, fillForm, lowContrast, once, paths, pictures, sample, settled } from './helpers.js';

const TET = Date.parse('2027-02-06T00:00:00+07:00') / 1000;
const data = (url) => JSON.parse(Buffer.from(url.split('#')[1].split('/')[2], 'base64url'));
// Fingers where there are any: WebKit's mouse events can land in the wrong place.
const press = (locator, touch) => (touch ? locator.tap() : locator.click());
const choose = (page, value, touch) => press(page.locator(`.choice:has(input[value=${value}])`), touch);
const when = async (page, value, touch) => {
  if (!(await page.locator('#timed').evaluate((details) => details.open))) await press(page.locator('#timed summary'), touch);
  await press(page.locator(`.when:has(input[value=${value}])`), touch);
};

async function getLink(page, touch) {
  await press(page.locator('button[type=submit]'), touch);
  await press(page.locator('#confirm'), touch);
  return page.locator('#link').inputValue();
}

async function openEnvelope(frame, touch) {
  await press(frame.locator('.hit-seal'), touch);
  await press(frame.locator('.hit-letter'), touch);
  await expect(frame.locator('.note')).toBeVisible();
}

test('each gift shows only its own choices, title and suggestions, and typed words stay', async ({ page, hasTouch }, testInfo) => {
  await page.goto(CREATE);
  await fillForm(page, sample);
  await choose(page, 'hanoi', hasTouch);
  await choose(page, 'house', hasTouch);
  await choose(page, 'lucky-envelope', hasTouch);

  await expect(page.locator('h1')).toHaveText('Send a lucky envelope');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'tet');
  await expect(page.locator('input[name=scene], input[name=base]')).toHaveCount(0);
  expect(await page.locator('input[name=keepsake]').evaluateAll((all) => all.map((input) => input.value))).toEqual(['blossom', 'mai', 'flowers', 'draw']);
  await expect(page.locator('input[value=blossom]')).toBeChecked();
  await expect(page.locator('#name')).toHaveValue(sample.n);
  await expect(page.locator('#message')).toHaveValue(sample.m);
  await press(page.locator('.suggest summary'), hasTouch);
  await expect(page.locator('.chip').first()).toContainText('Lunar New Year');
  await pictures(page);
  await page.screenshot({ path: `screenshots/envelope/${testInfo.project.name}-create.png`, fullPage: true });

  // Each gift remembers what was picked for it.
  await choose(page, 'flowers', hasTouch);
  await choose(page, 'snow-globe', hasTouch);
  await expect(page.locator('h1')).toHaveText('Send a little snow globe');
  await expect(page.locator('input[value=hanoi]')).toBeChecked();
  await expect(page.locator('input[value=house]')).toBeChecked();
  await expect(page.locator('input[value=blossom]')).toHaveCount(0);
  await choose(page, 'lucky-envelope', hasTouch);
  await expect(page.locator('input[value=flowers]')).toBeChecked();
});

for (const lang of ['en', 'vi']) {
  test(`the envelope's create page is translated, readable and fits (${lang})`, async ({ page, hasTouch }, testInfo) => {
    await beforeTet(page);
    await page.goto('./');
    await press(page.locator(`#lang button[lang=${lang}]`), hasTouch);
    await choose(page, 'lucky-envelope', hasTouch);
    await when(page, 'custom', hasTouch);
    await press(page.locator('.suggest summary'), hasTouch);
    await pictures(page);
    expect((await lowContrast(page)).failures).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    const small = await page.locator('.when, .choice, summary, #at').evaluateAll((all) => all.filter((e) => e.getBoundingClientRect().height < 44).length);
    expect(small).toBe(0);
    await page.screenshot({ path: `screenshots/envelope/${testInfo.project.name}-create-timed-${lang}.png`, fullPage: true });
  });
}

for (const kind of ['blossom', 'mai', 'flowers', 'draw']) {
  test(`envelope with ${kind}: previewed, linked, opened and saved`, async ({ page, browser, hasTouch }, testInfo) => {
    await page.goto('./');
    await fillForm(page, sample);
    await choose(page, 'lucky-envelope', hasTouch);
    // By its row too: the yellow mai envelope is called `mai` as well.
    await press(page.locator(`.choice:has(input[name=keepsake][value=${kind}])`), hasTouch);
    if (kind === 'draw') await draw(page, doodle);
    const drawn = kind === 'draw' ? await paths(page.locator('#pad')) : null;
    await press(page.locator('button[type=submit]'), hasTouch);
    await openEnvelope(page.frameLocator('#preview iframe'), hasTouch);
    await press(page.locator('#confirm'), hasTouch);
    const url = await page.locator('#link').inputValue();
    expect(url).toContain('#1/lucky-envelope/');
    expect(data(url)).toEqual({ z: 'goat', w: 'smiles', ...(kind !== 'blossom' && { k: kind }), n: sample.n, m: sample.m });

    const context = await browser.newContext();
    const recipient = await context.newPage();
    const requested = [];
    recipient.on('request', (request) => requested.push(new URL(request.url()).pathname.split('/').pop()));
    await recipient.goto(url, { waitUntil: 'networkidle' });
    expect(requested.filter((name) => name.startsWith('keep-'))).toEqual([]);
    await recipient.locator('.hit-seal').click();
    await recipient.locator('.hit-letter').click();
    await expect(recipient.locator('#text')).toHaveText(sample.m);
    await expect(recipient.locator('.keepsake')).toHaveAttribute('data-kind', kind);
    await recipient.locator('#keepsake').scrollIntoViewIfNeeded();
    await expect(recipient.locator('#keepsake')).not.toHaveClass(/waiting/);
    if (drawn) expect(await paths(recipient.locator('#keepsake'))).toEqual(drawn);
    await pictures(recipient);
    await settled(recipient);
    expect((await lowContrast(recipient)).failures).toEqual([]);
    await recipient.locator('.note').screenshot({ path: `screenshots/envelope/${testInfo.project.name}-card-${kind}.png` });

    const [download] = await Promise.all([recipient.waitForEvent('download'), recipient.locator('#download').click()]);
    expect(download.suggestedFilename()).toBe(kind === 'draw' ? 'drawing.png' : `${kind}.png`);
    const png = PNG.sync.read(await readFile(await download.path()));
    expect([png.width, png.height]).toEqual([1080, 1350]);
    // Lucky red behind it, not the winter night.
    expect(png.data[0]).toBeGreaterThan(png.data[2] * 2);
    await download.saveAs(`screenshots/envelope/${testInfo.project.name}-saved-${kind}.png`);
    await context.close();
  });
}

test.describe('the timed opening', () => {
  test.use({ timezoneId: 'Asia/Tokyo' });

  for (const gift of ['snow-globe', 'lucky-envelope']) {
    test(`${gift}: Tet in one tap, with a countdown in the preview`, async ({ page, hasTouch }) => {
      await beforeTet(page);
      await page.goto('./');
      await fillForm(page, sample);
      await choose(page, gift, hasTouch);
      await when(page, 'tet', hasTouch);
      await expect(page.locator('#timed .notice')).toContainText('not a lock');
      await press(page.locator('button[type=submit]'), hasTouch);
      const frame = page.frameLocator('#preview iframe');
      await expect(frame.locator('.countdown')).toBeVisible();
      await expect(frame.locator('.due')).toContainText('02:00');
      await press(page.locator('#confirm'), hasTouch);
      expect(data(await page.locator('#link').inputValue()).o).toBe(TET);
    });
  }

  test('a chosen date and time is read in the sender’s own zone', async ({ page, hasTouch }) => {
    await page.goto('./');
    await fillForm(page, sample);
    await when(page, 'custom', hasTouch);
    await page.locator('#at').fill('2030-05-04T09:30');
    expect(data(await getLink(page, hasTouch)).o).toBe(Date.parse('2030-05-04T09:30:00+09:00') / 1000);
    // Going back to right away leaves no time in the link.
    await press(page.locator('#edit'), hasTouch);
    await when(page, 'now', hasTouch);
    await expect(page.locator('#share')).toBeHidden();
    expect(data(await getLink(page, hasTouch)).o).toBeUndefined();
  });

  for (const [label, value, error] of [
    ['missing', '', 'Please choose a date and time before 2100.'],
    ['past', '2020-01-01T00:00', 'That time has already passed.'],
    ['absurd', '2200-01-01T00:00', 'Please choose a date and time before 2100.'],
  ]) {
    test(`a ${label} time is asked for again, not sent`, async ({ page, hasTouch }) => {
      await page.goto('./');
      await fillForm(page, sample);
      await when(page, 'custom', hasTouch);
      await page.locator('#at').fill(value);
      await press(page.locator('#timed summary'), hasTouch);
      await press(page.locator('button[type=submit]'), hasTouch);
      await expect(page.locator('#error')).toHaveText(error);
      await expect(page.locator('#at')).toBeFocused();
      await expect(page.locator('#at')).toHaveAttribute('aria-invalid', '');
      await expect(page.locator('#preview')).toBeHidden();
    });
  }

  test('once Tet has come it is no longer offered', once, async ({ page, hasTouch }) => {
    await page.clock.setFixedTime(new Date('2027-02-06T00:00:01+07:00'));
    await page.goto('./');
    await press(page.locator('#timed summary'), hasTouch);
    await expect(page.locator('#tet')).toBeHidden();
    await expect(page.locator('input[value=now]')).toBeChecked();
  });
});

test('the envelope and its wait follow the same selection and header rules', async ({ page, hasTouch }) => {
  await beforeTet(page);
  const selectable = (selector) =>
    page.locator(selector).first().evaluate((start) => {
      for (let element = start; element; element = element.parentElement) {
        const value = getComputedStyle(element).userSelect || getComputedStyle(element).webkitUserSelect;
        if (value && value !== 'auto') return value !== 'none';
      }
      return true;
    });
  const link = (extra) => `./#1/lucky-envelope/${Buffer.from(JSON.stringify({ z: 'goat', n: sample.n, m: sample.m, ...extra })).toString('base64url')}`;

  await page.goto(link({ o: TET }));
  for (const selector of ['.envelope', '.countdown', '.envelope-stage h1']) expect(await selectable(selector), selector).toBe(false);
  await page.goto(link({}));
  await page.reload();
  for (const selector of ['.envelope', '.hint']) expect(await selectable(selector), selector).toBe(false);
  await expect(page.locator('.topbar')).toHaveCSS('position', 'static');
  await openEnvelope(page, hasTouch);
  for (const selector of ['#download', '.send-back']) expect(await selectable(selector), selector).toBe(false);
  for (const selector of ['#text', '.note .dear', '.who']) expect(await selectable(selector), selector).toBe(true);

  await page.goto('./');
  await page.reload();
  await choose(page, 'lucky-envelope', hasTouch);
  await when(page, 'tet', hasTouch);
  for (const selector of ['.gifts .choice', '.timed summary', '.when']) expect(await selectable(selector), selector).toBe(false);
});
