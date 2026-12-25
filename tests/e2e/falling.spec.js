import { expect, test } from '@playwright/test';
import { hashFor, lowContrast, sample, scenes } from './helpers.js';

const envelope = { z: 'goat', n: sample.n, m: sample.m };
const globeLink = (extra) => `./${hashFor({ ...sample, ...extra })}`;
const envelopeLink = `./${hashFor(envelope, 'lucky-envelope')}`;
const falling = (page) => page.locator('.falling');
const openGlobe = async (page) => {
  await page.locator('.globe').click();
  await expect(page.locator('.globe-stage')).toHaveAttribute('data-state', 'open');
};
const openEnvelope = async (page) => {
  await page.locator('.hit-seal').click();
  await page.locator('.hit-letter').click();
  await expect(page.locator('.envelope-stage')).toHaveAttribute('data-state', 'open');
};
const animations = (page) =>
  falling(page).evaluate((layer) =>
    layer.getAnimations({ subtree: true }).filter((animation) => ['fall', 'sway'].includes(animation.animationName)).map(({ playState, playbackRate }) => `${playState} ${playbackRate}`),
  );
const kinds = async (page) => [...new Set(await animations(page))];

for (const [name, link, kind, open] of [
  ['snow globe', globeLink(), 'snow', openGlobe],
  ['lucky envelope', envelopeLink, 'petals', openEnvelope],
]) {
  test(`${name}: ${kind} fall behind the page and never take a touch`, async ({ page }) => {
    await page.goto(link);
    await expect(falling(page)).toHaveAttribute('data-kind', kind);
    await expect(falling(page)).toHaveCSS('z-index', '-1');
    await expect(falling(page)).toHaveCSS('pointer-events', 'none');
    await expect(falling(page)).toHaveAttribute('aria-hidden', 'true');
    const count = await falling(page).locator('span').count();
    expect(count).toBeGreaterThanOrEqual(12);
    expect(count).toBeLessThanOrEqual(26);
    // Whatever is under a finger, it is never a flake.
    const hits = await page.evaluate(() =>
      [...document.querySelectorAll('.falling b')].filter((flake) => {
        const box = flake.getBoundingClientRect();
        return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('.falling');
      }).length,
    );
    expect(hits).toBe(0);
    expect(await kinds(page)).toEqual(['running 1']);
  });

  test(`${name}: ${kind} ease off once the message is open`, async ({ page }) => {
    await page.goto(link);
    await open(page);
    await expect(falling(page)).toHaveAttribute('data-calm', '');
    await expect.poll(() => kinds(page)).toEqual(['running 0.6']);
    await expect(falling(page).locator('span').nth(1)).toHaveCSS('opacity', '0');
    await expect(falling(page).locator('span').nth(0)).toHaveCSS('opacity', '1');
  });

  test(`${name}: ${kind} stop while the page is hidden`, async ({ page }) => {
    await page.goto(link);
    const hide = (hidden) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await hide(true);
    await expect.poll(() => kinds(page)).toEqual(['paused 1']);
    await hide(false);
    await expect.poll(() => kinds(page)).toEqual(['running 1']);
  });
}

test('only a gift has something falling, and it goes when the gift does', async ({ page }) => {
  await page.goto('./');
  await expect(falling(page)).toHaveCount(0);
  await page.goto(globeLink());
  await expect(falling(page)).toHaveCount(1);
  await page.evaluate((hash) => (location.hash = hash), hashFor(envelope, 'lucky-envelope'));
  await expect(falling(page)).toHaveAttribute('data-kind', 'petals');
  await expect(falling(page)).toHaveCount(1);
  await page.evaluate(() => (location.hash = '#broken'));
  await expect(falling(page)).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-falling');
});

// The strongest a flake gets, read off the page itself.
const strongest = (page) =>
  falling(page).evaluate((layer) => {
    const flake = getComputedStyle(layer.querySelector('b'));
    return { color: layer.dataset.kind === 'snow' ? '#ffffff' : flake.backgroundColor, alpha: Number(flake.opacity) };
  });

for (const [name, id, data, open] of [
  ...scenes.map((s) => [s, 'snow-globe', { ...sample, s }, openGlobe]),
  ['tet', 'lucky-envelope', envelope, openEnvelope],
]) {
  test(`${name}: text still meets AA with a flake behind it`, async ({ page }) => {
    const passes = async () => {
      const flake = await strongest(page);
      expect(flake.alpha).toBeGreaterThan(0.1);
      const { checked, failures } = await lowContrast(page, { flake });
      expect(checked).toBeGreaterThan(4);
      expect(failures).toEqual([]);
    };
    await page.goto(`./${hashFor(data, id)}`);
    await passes();
    await open(page);
    await passes();
    // And while it waits for its time.
    await page.goto(`./${hashFor({ ...data, o: 1_900_000_000 }, id)}`);
    await page.reload();
    await expect(page.locator('.countdown')).toBeVisible();
    await passes();
  });
}

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing falls', async ({ page }) => {
    for (const link of [globeLink(), envelopeLink]) {
      await page.goto(link);
      await expect(page.locator('h1')).toBeVisible();
      await expect(falling(page)).toHaveCount(0);
    }
  });
});
