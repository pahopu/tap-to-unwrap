import { stat } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { createLink, expectOpened, fillForm, hashFor, pictures, sample, scenes } from './helpers.js';

const bases = ['walnut', 'lacquer', 'brass', 'celadon'];
const stand = (page) => page.locator('.stand');
const payload = (url) => JSON.parse(Buffer.from(url.split('/').pop(), 'base64url'));

test('the sender picks a base, sees it in the preview, and the recipient gets it', async ({ page }) => {
  await page.goto('./');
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

test('a walnut link is written exactly as links were before bases existed', async ({ page }) => {
  const url = await createLink(page, sample);
  expect(payload(url)).toEqual({ s: 'village', n: sample.n, m: sample.m });
});

test('a link made before bases existed opens with walnut', async ({ page }) => {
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
  expect(images.sort()).toEqual(['base-walnut', 'hanoi']);
});

test('each scene stays light enough for a phone', async () => {
  for (const scene of scenes) {
    const file = new URL(`../../src/gifts/snow-globe/art/${scene}.webp`, import.meta.url);
    expect((await stat(file)).size, scene).toBeLessThan(115 * 1024);
  }
});

test('the page takes its colours from the scene, on both pages', async ({ page }) => {
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme ?? '');
  await page.goto('./');
  expect(await theme()).toBe('village');
  for (const scene of scenes) {
    await page.locator(`.choice:has(input[value=${scene}])`).click();
    expect(await theme()).toBe(scene);
  }
  for (const scene of scenes) {
    await page.goto(`./${hashFor({ ...sample, s: scene })}`);
    await expect.poll(theme).toBe(scene);
  }
  await page.goto('./#broken');
  await expect.poll(theme).toBe('');
});

test('the logo has a name and the favicon loads', async ({ page, request, baseURL }) => {
  await page.goto('./');
  await expect(page.getByRole('link', { name: 'tap-to-unwrap' })).toBeVisible();
  await pictures(page);
  const href = await page.locator('link[rel=icon]').getAttribute('href');
  expect(href).toBe('/tap-to-unwrap/favicon.svg');
  expect((await request.get(new URL(href, baseURL).href)).ok()).toBe(true);
});

// WCAG contrast of every visible piece of text against what is painted behind it. Where that
// is the page gradient, both of its ends are tried and the worse one counts.
const lowContrast = (page) =>
  page.evaluate(async () => {
    await Promise.all(document.getAnimations().map((animation) => animation.finished));
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgba = (color) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = ([r, g, b, a], under) => [r, g, b].map((channel, i) => channel * a + under[i] * (1 - a));
    const light = (color) => {
      const [r, g, b] = color.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
    const root = getComputedStyle(document.documentElement);
    const pageEnds = ['--top', '--night'].map((name) => rgba(root.getPropertyValue(name)));
    const backgrounds = (element) => {
      const layers = [];
      for (let node = element; node && node !== document.body; node = node.parentElement) {
        const color = rgba(getComputedStyle(node).backgroundColor);
        if (color[3] > 0) layers.push(color);
        if (color[3] > 0.99) break;
      }
      const opaque = layers.at(-1)?.[3] > 0.99;
      return (opaque ? [layers.at(-1)] : pageEnds).map((base) => layers.reduceRight((under, layer) => over(layer, under), base));
    };

    const failures = [];
    let checked = 0;
    let lowest = 21;
    const check = (element, color, label, opacity = 1) => {
      const [r, g, b, a] = rgba(color);
      for (const background of backgrounds(element)) {
        checked++;
        const value = ratio(over([r, g, b, a * opacity], background), background);
        lowest = Math.min(lowest, value);
        if (value < 4.5) failures.push(`${label}: ${value.toFixed(2)}`);
      }
    };
    for (const element of document.querySelectorAll('body *')) {
      if (!element.checkVisibility() || element.closest('svg, iframe')) continue;
      const style = getComputedStyle(element);
      const text = [...element.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
      if (text) check(element, style.color, text.slice(0, 30));
      if (element.matches('input:not([type=radio]), textarea')) {
        if (element.value) check(element, style.color, `value of ${element.id}`);
        else {
          const hint = getComputedStyle(element, '::placeholder');
          check(element, hint.color, `placeholder of ${element.id}`, Number(hint.opacity));
        }
      }
    }
    return { checked, lowest, failures };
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
    await page.goto('./');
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
    await page.locator('.choice:has(input[value=draw])').click();
    await page.locator('button[type=submit]').click();
    await expect(page.locator('#error')).not.toBeEmpty();
    await passes();

    await page.goto(`./${hashFor({ ...sample, s: scene })}`);
    await passes();
    await page.locator('.globe').click();
    await expectOpened(page, sample.m);
    await passes();
    console.log(`${test.info().project.name} ${scene}: lowest text contrast ${worst.toFixed(2)}:1`);
  });
}

test('the contrast measure does catch faint text', async ({ page }) => {
  await page.goto('./');
  await page.addStyleTag({ content: '.lead { color: #3a5a6a !important }' });
  expect((await lowContrast(page)).failures).toHaveLength(2);
});
