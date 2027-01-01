import { expect, test } from '@playwright/test';
import { CREATE, expectOpened, hashFor, lettered, moving, pictures, readNow, sample, scenes, scrollStill, stage } from './helpers.js';

const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function smallTargets(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('button, .button, .brand, .choice, summary, input:not([type=radio], [type=checkbox]), textarea')]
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

// Each gift, the part of its stage from the top that is blank while it is shut, and how to start on it.
const placed = [
  { gift: 'snow-globe', data: sample, part: '.globe-wrap', blank: 0 },
  { gift: 'lucky-envelope', data: { z: 'goat', n: sample.n, m: sample.m }, part: '.envelope', blank: 0.24 },
  { gift: 'chocolate-box', data: { n: sample.n, m: sample.m }, part: '.box', blank: 0.27 },
  { gift: 'birthday-cake', data: { n: sample.n, m: sample.m }, part: '.cake', blank: 0 },
  { gift: 'flowers', data: { n: sample.n, m: sample.m }, part: '.bouquet', blank: 0.12 },
  { gift: 'flowers', data: { w: 'hat', n: sample.n, m: sample.m }, part: '.bouquet', blank: 0.05 },
  { gift: 'flowers', data: { w: 'pot', n: sample.n, m: sample.m }, part: '.bouquet', blank: 0.14 },
];

// Where the painting and what is under it lie, between the heading and the foot of the screen.
const lies = (page, { part, blank }) =>
  page.evaluate(
    ({ part, blank }) => {
      const gift = document.querySelector(part).getBoundingClientRect();
      const under = [...document.querySelectorAll('.hint, .motion, #motion, .countdown')].filter((element) => element.getClientRects().length);
      const top = gift.top + gift.height * blank;
      const bottom = Math.max(gift.bottom, ...under.map((element) => element.getBoundingClientRect().bottom));
      const head = document.querySelector('.recipient h1').getBoundingClientRect().bottom;
      return { gift: gift.top + scrollY, above: top - head, below: innerHeight - bottom, top, bottom, height: innerHeight };
    },
    { part, blank },
  );

// The heading may change shape with its lettering, and the gift is placed again as the page is next
// painted, so this looks until the place has stopped changing.
const settledAt = async (page, gift) => {
  let last;
  await expect(async () => {
    const before = last;
    last = await lies(page, gift);
    expect(last).toEqual(before);
  }).toPass({ intervals: [200] });
  return last;
};

const openAt = async (page, { gift, data }) => {
  await page.goto('about:blank');
  await page.goto(`./${hashFor(data, gift)}`);
  await lettered(page);
};

for (const [width, height] of [[320, 568], [390, 844]]) {
  test(`at ${width} x ${height} every shut gift sits in the middle of the room under its heading`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const each of placed) {
      await openAt(page, each);
      const { above, below } = await settledAt(page, each);
      expect(above, each.gift).toBeGreaterThanOrEqual(0);
      expect(below, each.gift).toBeGreaterThanOrEqual(0);
      // Centred, unless the gift fills so much of the screen that there is nothing left to share.
      if (above > 20) expect(Math.abs(above - below), each.gift).toBeLessThan(12);
      expect(await noOverflow(page)).toBe(0);
    }
  });
}

test('a waiting gift and its whole countdown are on a small screen, and nothing moves when its time comes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.clock.install({ time: new Date('2026-12-20T12:00:00+07:00') });
  const o = Date.parse('2026-12-20T12:01:00+07:00') / 1000;
  for (const each of placed) {
    await page.clock.setSystemTime(new Date('2026-12-20T12:00:00+07:00'));
    await openAt(page, { ...each, data: { ...each.data, o } });
    await expect(page.locator('.countdown')).toBeVisible();
    const waiting = await settledAt(page, each);
    expect(waiting.bottom, each.gift).toBeLessThanOrEqual(waiting.height);
    await page.clock.fastForward('02:00');
    await expect(page.locator('.countdown')).toHaveCount(0);
    expect(Math.abs((await lies(page, each)).gift - waiting.gift), each.gift).toBeLessThan(1);
  }
});

test('opening leaves the space over the gift, and the cake and the flowers give it to their words', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const space = () => page.locator('.recipient h1').evaluate((heading) => parseFloat(getComputedStyle(heading).marginBottom));
  await openAt(page, placed[0]);
  const shut = await space();
  expect(shut).toBeGreaterThan(100);
  await page.locator('.globe').click();
  await expectOpened(page, sample.m);
  expect(await space()).toBe(shut);
  await openAt(page, placed[3]);
  for (const candle of await page.locator('.hit-candle').all()) await candle.click();
  await expect(page.locator('.wish')).toBeVisible();
  expect(await space()).toBeLessThan(10);
  await openAt(page, placed[4]);
  await page.locator('.hit-left').click();
  await page.locator('.hit-right').click();
  await expect(page.locator('.laid-sheet')).toBeVisible();
  expect(await space()).toBeLessThan(10);
  await openAt(page, placed[5]);
  await page.locator('.hit-hat').click();
  await expect(page.locator('.poem-hat')).toBeVisible();
  expect(await space()).toBeLessThan(10);
});

test('a phone on its side shows each shut gift and its hint without scrolling by hand', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  for (const each of placed) {
    await openAt(page, each);
    const { top, bottom, height } = await settledAt(page, each);
    expect(top, each.gift).toBeGreaterThanOrEqual(0);
    // A tall cake's stand may run a little past the foot; its candles are what is tapped.
    expect(bottom, each.gift).toBeLessThanOrEqual(height + 1);
    await expect(page.locator('.hint'), each.gift).toContainText(/./);
    expect(await noOverflow(page)).toBe(0);
  }
});
