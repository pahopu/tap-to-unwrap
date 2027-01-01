import { stat } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { CREATE, createLink, expectOpened, fillForm, hashFor, lowContrast, once, pictures, readNow, sample, scenes } from './helpers.js';

const bases = ['walnut', 'lacquer', 'brass', 'celadon'];
const stand = (page) => page.locator('.stand');
const payload = (url) => JSON.parse(Buffer.from(url.split('/').pop(), 'base64url'));

test('the sender picks a base, sees it in the preview, and the recipient gets it', async ({ page }) => {
  await page.goto(CREATE);
  await expect(page.locator('input[name=base][value=walnut]')).toBeChecked();
  await fillForm(page, sample);
  await page.locator('.choice:has(input[value=celadon])').click();
  await page.locator('button[type=submit]').click();
  await expect(page.frameLocator('#preview iframe').locator('.stand')).toHaveAttribute('src', /base-celadon/);
  await page.locator('#confirm').click();
  const url = await page.locator('#link').inputValue();
  expect(payload(url).b).toBe('celadon');
  await page.goto(url);
  await expect(stand(page)).toHaveAttribute('src', /base-celadon/);
});

test('a walnut link is written exactly as links were before bases existed', once, async ({ page }) => {
  const url = await createLink(page, sample);
  expect(payload(url)).toEqual({ s: 'village', n: sample.n, m: sample.m });
});

test('a link made before bases existed opens with walnut', once, async ({ page }) => {
  await page.goto(`./${hashFor(sample)}`);
  await expect(stand(page)).toHaveAttribute('src', /base-walnut/);
});

for (const base of bases) {
  test(`the ${base} base is painted and loads`, async ({ page }) => {
    await page.goto(`./${hashFor({ ...sample, b: base })}`);
    await pictures(page);
    await expect(stand(page)).toHaveAttribute('src', new RegExp(`base-${base}`));
    expect(await stand(page).evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  });
}

test('only the chosen scene is downloaded', async ({ page }) => {
  const requested = [];
  page.on('request', (request) => requested.push(new URL(request.url()).pathname.split('/').pop()));
  await page.goto(`./${hashFor({ ...sample, s: 'hanoi' })}`, { waitUntil: 'networkidle' });
  const images = requested.filter((name) => name.endsWith('.webp')).map((name) => name.replace(/-[\w-]{8}\.webp$/, ''));
  expect(images.sort()).toEqual(['base-walnut', 'hanoi', 'strokes']);
});

test('each scene stays light enough for a phone', once, async () => {
  for (const scene of scenes) {
    const file = new URL(`../../src/gifts/snow-globe/art/${scene}.webp`, import.meta.url);
    expect((await stat(file)).size, scene).toBeLessThan(115 * 1024);
  }
});

test('the page takes its colours from the scene, on both pages', async ({ page }) => {
  const theme = (scene) => expect(page.locator('html')).toHaveAttribute('data-theme', scene);
  await page.goto(CREATE);
  await theme('village');
  for (const scene of scenes) {
    await page.locator(`.choice:has(input[value=${scene}])`).click();
    await theme(scene);
  }
  for (const scene of scenes) {
    await page.goto(`./${hashFor({ ...sample, s: scene })}`);
    await theme(scene);
  }
  await page.goto('./#broken');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
});

test('the logo has a name and the favicon loads', async ({ page, request, baseURL }) => {
  await page.goto(CREATE);
  await expect(page.getByRole('link', { name: 'tap-to-unwrap' })).toBeVisible();
  await pictures(page);
  const href = await page.locator('link[rel=icon]').getAttribute('href');
  expect(href).toBe('/tap-to-unwrap/favicon.svg');
  expect((await request.get(new URL(href, baseURL).href)).ok()).toBe(true);
});

for (const scene of scenes) {
  test(`text meets WCAG AA on the ${scene} theme`, async ({ page }) => {
    let worst = 21;
    const passes = async () => {
      const { checked, lowest, failures } = await lowContrast(page);
      worst = Math.min(worst, lowest);
      expect(checked).toBeGreaterThan(4);
      expect(failures).toEqual([]);
    };
    await page.goto(CREATE);
    await page.locator(`.choice:has(input[value=${scene}])`).click();
    await page.locator('.suggest summary').click();
    await passes();
    await page.locator('button[type=submit]').click();
    await expect(page.locator('#error')).not.toBeEmpty();
    await passes();
    await fillForm(page, sample);
    await page.locator('button[type=submit]').click();
    await passes();
    await page.locator('#confirm').click();
    await page.locator('#copy').click();
    await expect(page.locator('#status')).not.toBeEmpty();
    await passes();
    await page.locator('#edit').click();
    await page.locator('.choice:has(input[value=draw])').click();
    await page.locator('button[type=submit]').click();
    await expect(page.locator('#error')).not.toBeEmpty();
    await passes();

    await page.goto(`./${hashFor({ ...sample, s: scene })}`);
    await passes();
    await page.locator('.globe').click();
    await expectOpened(page, sample.m);
    await readNow(page);
    await passes();
    console.log(`${test.info().project.name} ${scene}: lowest text contrast ${worst.toFixed(2)}:1`);
  });
}

test('the contrast measure does catch faint text', async ({ page }) => {
  await page.goto(CREATE);
  await page.addStyleTag({ content: '.lead { color: #3a5a6a !important }' });
  expect((await lowContrast(page)).failures).toHaveLength(2);
});
