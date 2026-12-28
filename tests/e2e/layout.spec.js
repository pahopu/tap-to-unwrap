import { expect, test } from '@playwright/test';
import { CREATE, expectOpened, hashFor, lettered, moving, pictures, readNow, sample, scenes, scrollStill, stage } from './helpers.js';

const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function smallTargets(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('button, .button, .brand, .choice, summary, input:not([type=radio]), textarea')]
      .filter((element) => element.offsetParent)
      .map((element) => ({ name: element.id || element.className, height: element.getBoundingClientRect().height }))
      .filter(({ height }) => height < 44),
  );
}

// A resize redraws the canvas once; wait for that so it is not mistaken for motion.
const canvasSized = (page) =>
  page.waitForFunction(() => {
    const canvas = document.querySelector('.globe canvas');
    return canvas.width === Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
  });

// Fraction of the snow canvas that changed over a third of a second, and at least three frames: a
// busy machine can go longer than that without drawing any, which says nothing about the snow.
const snowMovement = async (page) => {
  await canvasSized(page);
  return page.locator('.globe canvas').evaluate(async (canvas) => {
    const pixels = () => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    const before = pixels();
    await new Promise((resolve) => setTimeout(resolve, 330));
    for (let i = 0; i < 3; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
    const after = pixels();
    let changed = 0;
    for (let i = 3; i < before.length; i += 4) if (before[i] !== after[i]) changed++;
    return changed / (before.length / 4);
  });
};

test('the create page fits the screen with comfortable touch targets', async ({ page }) => {
  await page.goto(CREATE);
  await page.locator('#lang button[lang=vi]').click();
  expect(await noOverflow(page)).toBe(0);
  expect(await smallTargets(page)).toEqual([]);
});

test('the preview and share steps fit the screen', async ({ page }, testInfo) => {
  await page.goto(CREATE);
  await pictures(page);
  await page.screenshot({ path: `screenshots/${testInfo.project.name}-create.png`, fullPage: true });
  await page.locator('#lang button[lang=vi]').click();
  expect(await noOverflow(page)).toBe(0);
  await page.screenshot({ path: `screenshots/${testInfo.project.name}-create-vi.png`, fullPage: true });
  await page.locator('#lang button[lang=en]').click();
  await page.locator('#name').fill(sample.n);
  await page.locator('#message').fill(sample.m);
  await page.locator('button[type=submit]').click();
  await expect(page.frameLocator('#preview iframe').locator('.globe')).toBeVisible();
  await page.frameLocator('#preview iframe').locator('.scene img').evaluate((image) => image.decode());
  await expect(page.locator('#confirm')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#back')).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: `screenshots/${testInfo.project.name}-preview.png` });
  await page.locator('#confirm').click();
  expect(await noOverflow(page)).toBe(0);
  expect(await smallTargets(page)).toEqual([]);
  await page.locator('#share').screenshot({ path: `screenshots/${testInfo.project.name}-share.png` });
});

test('very long words do not break the layout', async ({ page }) => {
  await page.goto(`./${hashFor({ s: 'cat', n: 'W'.repeat(40), m: 'W'.repeat(300) })}`);
  await page.locator('.globe').click();
  await expect(page.locator('#card')).toBeVisible();
  expect(await noOverflow(page)).toBe(0);
});

for (const s of scenes) {
  test(`${s}: the globe is whole on screen, then the message comes into view`, async ({ page }, testInfo) => {
    await page.goto(`./${hashFor({ ...sample, s })}`);
    await lettered(page);
    const viewport = page.viewportSize();
    const globe = await page.locator('.globe').boundingBox();
    expect(Math.abs(globe.width - globe.height)).toBeLessThan(1);
    expect(globe.width).toBeGreaterThan(220);
    expect(Math.abs(globe.x + globe.width / 2 - viewport.width / 2)).toBeLessThan(2);
    expect(globe.y + globe.height).toBeLessThan(viewport.height);
    expect(await noOverflow(page)).toBe(0);
    await pictures(page);
    // At rest nothing glides or slides into place; only idle life loops.
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.effect.getTiming().iterations !== Infinity).length)).toBe(0);
    await page.screenshot({ path: `screenshots/${testInfo.project.name}-${s}-closed.png` });

    await page.locator('.globe').click();
    await expectOpened(page, sample.m);
    await expect(page.locator('#text')).toBeInViewport();
    // Wait for the reveal, the scroll to the message and the shrinking globe to finish.
    await readNow(page);
    await scrollStill(page);
    await expect(page.locator('#text')).toBeInViewport({ ratio: 0.95 });
    // The scene stays on screen next to the words.
    await expect(page.locator('.globe')).toBeInViewport({ ratio: 0.8 });
    expect(await noOverflow(page)).toBe(0);
    expect(await smallTargets(page)).toEqual([]);
    await page.screenshot({ path: `screenshots/${testInfo.project.name}-${s}-opened.png` });
  });
}

test('the message appears while the snow settles, not at once', async ({ page }) => {
  await page.goto(`./${hashFor(sample)}`);
  expect(await snowMovement(page)).toBeGreaterThan(0);
  const start = Date.now();
  await page.locator('.globe').click();
  await expect(stage(page)).toHaveAttribute('data-state', 'stirring');
  await expect(stage(page)).toHaveAttribute('data-state', 'open', { timeout: 10_000 });
  const elapsed = Date.now() - start;
  expect(elapsed).toBeGreaterThan(1200);
  expect(elapsed).toBeLessThan(6000);
});

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing moves and the message appears at once', async ({ page }, testInfo) => {
    await page.goto(`./${hashFor(sample)}`);
    expect(await snowMovement(page)).toBe(0);
    await page.locator('.globe').click();
    await expect(stage(page)).toHaveAttribute('data-state', 'open', { timeout: 500 });
    expect(await moving(page)).toEqual([]);
    expect(await snowMovement(page)).toBe(0);
    await expect(page.locator('#text')).toBeInViewport();
    expect(await noOverflow(page)).toBe(0);
    await page.screenshot({ path: `screenshots/${testInfo.project.name}-reduced-motion-opened.png` });
  });
});
