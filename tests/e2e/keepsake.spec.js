import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { CREATE, doodle, draw, expectOpened, fillForm, hashFor, keepsakes, moving, once, paths, pictures, readNow, sample, scrollStill, settled } from './helpers.js';

const fileName = { flake: 'snowflake.png', draw: 'drawing.png' };
const pick = (page, kind) => page.locator(`.choice:has(input[value=${kind}])`).click();
const payload = (url) => JSON.parse(Buffer.from(url.split('#')[1].split('/')[2], 'base64url'));
const segment = (bytes) => Buffer.from(bytes).toString('base64url');
const open = async (page) => {
  await page.locator('.globe').click();
  await expectOpened(page, sample.m);
};

async function getLink(page) {
  await page.locator('button[type=submit]').click();
  await page.locator('#confirm').click();
  return page.locator('#link').inputValue();
}

test('the snowflake is the default and every keepsake is offered', async ({ page }, testInfo) => {
  await page.goto(CREATE);
  await expect(page.locator('input[name=keepsake]')).toHaveCount(keepsakes.length);
  await expect(page.locator('input[name=keepsake][value=flake]')).toBeChecked();
  await expect(page.locator('.draw')).toBeHidden();
  await pictures(page);
  const choice = page.locator('fieldset:has(input[name=keepsake])');
  await choice.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: `screenshots/${testInfo.project.name}-keepsake-choice.png` });

  // The snowflake's picture follows the name.
  const flake = page.locator('input[value=flake] + .picture');
  const before = await flake.innerHTML();
  await page.locator('#name').fill(sample.n);
  expect(await flake.innerHTML()).not.toBe(before);
});

for (const kind of keepsakes) {
  test(`${kind}: chosen, previewed, opened in a fresh browser and saved`, async ({ page, browser }, testInfo) => {
    await page.goto(CREATE);
    await fillForm(page, sample);
    await pick(page, kind);
    if (kind === 'draw') await draw(page, doodle);
    await page.locator('button[type=submit]').click();
    const frame = page.frameLocator('#preview iframe');
    await frame.locator('.globe').click();
    await expect(frame.locator('.keepsake')).toHaveAttribute('data-kind', kind);
    await page.locator('#confirm').click();
    const url = await page.locator('#link').inputValue();
    expect(payload(url).k).toBe(kind === 'flake' ? undefined : kind);

    const context = await browser.newContext();
    const recipient = await context.newPage();
    const requested = [];
    recipient.on('request', (request) => requested.push(new URL(request.url()).pathname.split('/').pop()));
    await recipient.goto(url, { waitUntil: 'networkidle' });
    expect(requested.filter((name) => name.startsWith('keep-'))).toEqual([]);
    await open(recipient);
    await readNow(recipient);
    await expect(recipient.locator('#keepsake')).toBeVisible();
    // The opening's own scroll must have finished, or it can carry the keepsake away again.
    await scrollStill(recipient);
    await recipient.locator('#keepsake').scrollIntoViewIfNeeded();
    await expect(recipient.locator('#keepsake')).not.toHaveClass(/waiting/);
    await pictures(recipient);
    await settled(recipient);

    // Only the chosen painting, at full size, is ever fetched.
    const fetched = requested.filter((name) => name.startsWith('keep-')).map((name) => name.replace(/-[\w-]{8}\.webp$/, ''));
    expect(fetched).toEqual(['flake', 'draw'].includes(kind) ? [] : [`keep-${kind}`]);

    const [download] = await Promise.all([recipient.waitForEvent('download'), recipient.locator('#download').click()]);
    expect(download.suggestedFilename()).toBe(fileName[kind] ?? `${kind}.png`);
    const png = PNG.sync.read(await readFile(await download.path()));
    expect([png.width, png.height]).toEqual([1080, 1350]);
    // Something is painted where the present goes, not only the night sky.
    const shades = new Set();
    for (let y = 200; y < 950; y += 10) for (let x = 150; x < 930; x += 10) shades.add(png.data.readUInt32BE((y * 1080 + x) * 4));
    expect(shades.size).toBeGreaterThan(kind === 'flake' || kind === 'draw' ? 20 : 200);
    await download.saveAs(`screenshots/${testInfo.project.name}-saved-${kind}.png`);
    await recipient.locator('.card').screenshot({ path: `screenshots/${testInfo.project.name}-card-${kind}.png` });
    await context.close();
  });
}

test('a drawing looks the same to the sender and the recipient', async ({ page }, testInfo) => {
  await page.goto(CREATE);
  await fillForm(page, sample);
  await pick(page, 'draw');
  await draw(page, doodle);
  const drawn = await paths(page.locator('#pad'));
  expect(drawn).toHaveLength(doodle.length);
  await page.locator('#pad').screenshot({ path: `screenshots/${testInfo.project.name}-drawing-pad.png` });
  await page.locator('.draw').screenshot({ path: `screenshots/${testInfo.project.name}-drawing-editor.png` });
  const url = await getLink(page);
  await page.goto(url);
  await open(page);
  expect(await paths(page.locator('#keepsake'))).toEqual(drawn);
});

test('undo takes back a line, clear empties the pad and can itself be undone', async ({ page }) => {
  await page.goto(CREATE);
  await pick(page, 'draw');
  const lines = page.locator('#pad path');
  await expect(page.locator('#undo')).toHaveAttribute('aria-disabled', 'true');
  await draw(page, doodle);
  await expect(lines).toHaveCount(3);
  await page.locator('#undo').click();
  await expect(lines).toHaveCount(2);
  await page.locator('#clear').click();
  await expect(lines).toHaveCount(0);
  await page.locator('#undo').click();
  await expect(lines).toHaveCount(2);
  // Switching away and back keeps the work.
  await pick(page, 'cocoa');
  await expect(page.locator('.draw')).toBeHidden();
  await pick(page, 'draw');
  await expect(lines).toHaveCount(2);
});

test('an empty drawing is asked for, not sent', async ({ page }) => {
  await page.goto(CREATE);
  await fillForm(page, sample);
  await pick(page, 'draw');
  await page.locator('button[type=submit]').click();
  await expect(page.locator('#error')).toHaveText('Please draw something, or pick another present.');
  await expect(page.locator('#pad')).toBeFocused();
  await expect(page.locator('#preview')).toBeHidden();
});

test('a full drawing says so while drawing, and still fits the link and QR with the longest message', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const data = { n: 'ữ'.repeat(40), m: 'ữ'.repeat(300) };
  await page.goto(CREATE);
  await fillForm(page, data);
  await pick(page, 'celadon');
  await pick(page, 'draw');
  await expect(page.locator('#draw-status')).toBeEmpty();
  // Zigzags use the room up quickly; no point in them can be simplified away.
  const zigzag = (row) => Array.from({ length: 40 }, (_, i) => [0.05 + i * 0.023, 0.04 + row * 0.066 + (i % 2) * 0.055]);
  for (let row = 0; row < 14; row++) {
    // One move a point: the pad keeps only the ends of a straight run anyway.
    await draw(page, [zigzag(row)], { steps: 1 });
    if ((await page.locator('#percent').textContent()) === '0%') break;
  }
  await expect(page.locator('#draw-status')).toHaveText('The drawing is full. Undo a line to make room.');
  await page.locator('.draw').screenshot({ path: `screenshots/${testInfo.project.name}-drawing-full.png` });
  const drawn = await paths(page.locator('#pad'));
  // A further line changes nothing.
  await draw(page, [zigzag(2)], { steps: 1 });
  expect(await paths(page.locator('#pad'))).toEqual(drawn);

  const url = await getLink(page);
  const hash = url.slice(url.indexOf('#'));
  testInfo.annotations.push({ type: 'longest link', description: `${url.length} characters` });
  console.log(`${testInfo.project.name}: longest link ${url.length} characters, hash ${hash.length}`);
  expect(hash.length).toBeLessThan(8000);
  expect(hash.split('/')[3].length).toBeGreaterThan(1100);
  await expect(page.locator('#dense')).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download-qr').click()]);
  const png = PNG.sync.read(await readFile(await download.path()));
  expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe(url);

  await page.goto(url);
  await page.locator('.globe').click();
  await expectOpened(page, data.m);
  expect(await paths(page.locator('#keepsake'))).toEqual(drawn);
});

test('control characters pasted into a message are left out of the link', async ({ page }) => {
  await page.goto(CREATE);
  await fillForm(page, { n: 'An', m: `Hi${'\u0001'.repeat(200)}\nthere` });
  expect(payload(await getLink(page)).m).toBe('Hi\nthere');
});

test('a drawing appears stroke by stroke when the gift opens', async ({ page }) => {
  await page.goto(`./${hashFor({ ...sample, k: 'draw' })}/${segment([2, 10, 10, 200, 200, 2, 200, 10, 10, 200])}`);
  await open(page);
  await page.locator('#keepsake').scrollIntoViewIfNeeded();
  await expect(page.locator('#keepsake')).toHaveClass(/drawing-in/);
  const delays = await page.locator('#keepsake path').evaluateAll((all) =>
    all.map((path) => path.getAnimations()[0]?.effect.getTiming().delay),
  );
  expect(delays[0]).toBe(0);
  expect(delays[1]).toBeGreaterThan(300);
});

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('a drawing is simply there', async ({ page }) => {
    await page.goto(`./${hashFor({ ...sample, k: 'draw' })}/${segment([2, 10, 10, 200, 200])}`);
    await open(page);
    await expect(page.locator('#keepsake path')).toHaveCSS('opacity', '1');
    expect(await moving(page)).toEqual([]);
  });
});

test('a link made before there was a choice still gets the snowflake', once, async ({ page }) => {
  await page.goto(`./${hashFor(sample)}`);
  await open(page);
  await expect(page.locator('.keepsake')).toHaveAttribute('data-kind', 'flake');
  await expect(page.locator('#keepsake svg')).toBeVisible();
  await expect(page.locator('.keepsake figcaption')).toHaveText('A snowflake made only from your name');
});

const drawing = { ...sample, k: 'draw' };
const broken = {
  'unknown keepsake': hashFor({ ...sample, k: 'pony' }),
  'drawing missing': hashFor(drawing),
  'drawing without the keepsake': `${hashFor(sample)}/${segment([1, 5, 5])}`,
  'empty stroke': `${hashFor(drawing)}/${segment([0])}`,
  'stroke cut short': `${hashFor(drawing)}/${segment([3, 5, 5])}`,
  'drawing too big': `${hashFor(drawing)}/${segment(Array(451).fill([1, 5]).flat().concat(1, 5, 5))}`,
  'impossible base64': `${hashFor(drawing)}/A`,
  'one part too many': `${hashFor(drawing)}/${segment([1, 5, 5])}/${segment([1, 5, 5])}`,
};

for (const [label, hash] of Object.entries(broken)) {
  test(`a broken keepsake link gets a friendly page: ${label}`, once, async ({ page }) => {
    await page.goto(`./${hash}`);
    await expect(page.locator('.broken h1')).toBeVisible();
  });
}
