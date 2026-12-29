import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { CREATE, createLink, expectOpened, fillForm, once, sample, stage } from './helpers.js';

test('a created link shows the exact message in a fresh browser profile', async ({ page, browser }) => {
  const url = await createLink(page, sample);
  expect(url).toContain('/tap-to-unwrap/globe/#1/snow-globe/');

  const context = await browser.newContext();
  const recipient = await context.newPage();
  await recipient.goto(url);
  await expect(recipient.locator('#who')).toHaveText(sample.n);
  await expect(recipient.locator('#text')).toBeHidden();
  await recipient.locator('.globe').click();
  await expectOpened(recipient, sample.m);
  await context.close();
});

test('every request stays on our own origin and never carries the message', async ({ page, baseURL }) => {
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  const url = await createLink(page, sample);
  await page.goto(url);
  await page.locator('.globe').click();
  await expectOpened(page, sample.m);
  const payload = url.split('/').pop();
  for (const request of requests.filter((r) => r.startsWith('http'))) {
    expect(new URL(request).origin).toBe(new URL(baseURL).origin);
    expect(request.split('#')[0]).not.toContain(payload);
  }
});

test('the sender previews the recipient view before a link is offered', async ({ page }) => {
  await page.goto(CREATE);
  await expect(page.locator('#share')).toBeHidden();
  await fillForm(page, sample);
  await page.locator('.choice:has(input[value=cat])').click();
  await expect(page.locator('input[value=cat]')).toBeChecked();
  await page.locator('button[type=submit]').click();

  const frame = page.frameLocator('#preview iframe');
  await expect(frame.locator('#who')).toHaveText(sample.n);
  const previewUrl = await page.locator('#preview iframe').getAttribute('src');
  await frame.locator('.globe').click();
  await expect(frame.locator('#text')).toBeVisible();
  expect(await frame.locator('#text').textContent()).toBe(sample.m);

  // Inside the preview, "send one back" returns to the form with the text intact.
  // Let the card finish sliding in; a click on a moving button can miss.
  await frame.locator('#card').evaluate((card) => Promise.all(card.getAnimations().map((animation) => animation.finished)));
  await frame.locator('#send-back').click();
  await expect(page.locator('#preview')).toBeHidden();
  await expect(page.locator('#message')).toHaveValue(sample.m);

  await page.locator('button[type=submit]').click();
  await page.locator('#confirm').click();
  await expect(page.locator('#link')).toHaveValue(previewUrl);

  // Editing makes the shared link stale, so it is withdrawn.
  await page.locator('#edit').click();
  await page.locator('#message').fill('Changed');
  await expect(page.locator('#share')).toBeHidden();
});

test('closing the preview with Escape keeps the form', async ({ page }) => {
  await page.goto(CREATE);
  await fillForm(page, sample);
  await page.locator('button[type=submit]').click();
  await expect(page.locator('#preview')).toBeVisible();
  await page.locator('#back').press('Escape');
  await expect(page.locator('#preview')).toBeHidden();
  await expect(page.locator('#share')).toBeHidden();
  await expect(page.locator('#name')).toHaveValue(sample.n);
});

test('name and message are required', async ({ page }) => {
  await page.goto(CREATE);
  await page.locator('button[type=submit]').click();
  await expect(page.locator('#error')).toHaveText('Please add their name.');
  await expect(page.locator('#name')).toBeFocused();
  await page.locator('#name').fill('An');
  await page.locator('#message').fill('   ');
  await page.locator('button[type=submit]').click();
  await expect(page.locator('#error')).toHaveText('Please write a message.');
  await expect(page.locator('#preview')).toBeHidden();
});

test('a suggested message can be picked', async ({ page }) => {
  await page.goto(CREATE);
  await page.locator('.suggest summary').click();
  const chip = page.locator('.chip').first();
  const text = await chip.textContent();
  await chip.click();
  await expect(page.locator('#message')).toHaveValue(text);
});

test('a suggestion never wipes what the sender typed', once, async ({ page }) => {
  await page.goto(CREATE);
  await page.locator('.suggest summary').click();
  const [first, second] = await page.locator('.chip').allTextContents();
  const message = page.locator('#message');
  await page.locator('.chip').nth(0).click();
  await page.locator('.chip').nth(1).click();
  await expect(message).toHaveValue(second);
  await message.fill('My own words');
  await page.locator('.chip').nth(0).click();
  await expect(message).toHaveValue(`My own words\n${first}`);
  await message.fill('a'.repeat(290));
  await page.locator('.chip').nth(0).click();
  await expect(message).toHaveValue('a'.repeat(290));
  await expect(page.locator('#error')).toHaveText('Not enough room to add that suggestion.');
});

test('the whole journey logs no errors, including content policy violations', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  const url = await createLink(page, sample);
  await page.goto(url);
  await page.locator('.globe').click();
  await expectOpened(page, sample.m);
  await Promise.all([page.waitForEvent('download'), page.locator('#download').click()]);
  await page.evaluate(() => document.fonts.ready);
  expect(errors).toEqual([]);
});

test('the QR code decodes to the link and downloads as an image', async ({ page }) => {
  const url = await createLink(page, sample);
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download-qr').click()]);
  expect(download.suggestedFilename()).toBe('tap-to-unwrap-qr.png');
  const png = PNG.sync.read(await readFile(await download.path()));
  expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe(url);
});

test('the longest allowed message still fits in the link and the QR code', async ({ page }) => {
  const data = { n: 'ữ'.repeat(40), m: 'ữ'.repeat(300) };
  const url = await createLink(page, data);
  await expect(page.locator('#qr')).toBeVisible();
  await page.goto(url);
  await page.locator('.globe').click();
  await expectOpened(page, data.m);
});

test('the snowflake is unique to the name and downloads as an image', async ({ page }) => {
  const flakeFor = async (name) => {
    const url = await createLink(page, { n: name, m: 'Hi' });
    await page.goto(url);
    await page.locator('.globe').click();
    await expectOpened(page, 'Hi');
    return page.locator('#keepsake').innerHTML();
  };
  const first = await flakeFor('An');
  expect(await flakeFor('Bình')).not.toBe(first);
  expect(await flakeFor('An')).toBe(first);

  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()]);
  expect(download.suggestedFilename()).toBe('snowflake.png');
  const png = PNG.sync.read(await readFile(await download.path()));
  expect([png.width, png.height]).toEqual([1080, 1350]);
});

test('"send one back" leads the recipient to an empty create page', async ({ page }) => {
  const url = await createLink(page, sample);
  await page.goto(url);
  await page.locator('.globe').click();
  await page.locator('#send-back').click();
  await expect(page.locator('#form')).toBeVisible();
  await expect(page.locator('#name')).toHaveValue('');
  await expect(stage(page)).toHaveCount(0);
});
