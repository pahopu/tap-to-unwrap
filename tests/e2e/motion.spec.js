import { expect, test } from '@playwright/test';
import { CREATE, beforeTet, fillForm, lowContrast, pictures, sample, scenes, settled } from './helpers.js';

const bar = (page, selector) => page.locator(selector).evaluate((element) => Number(getComputedStyle(element, '::before').opacity));
const toBottom = (page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
const scrollTo = (page, y) => page.evaluate((to) => window.scrollTo(0, to), y);
const pick = (page, value) => page.locator(`.choice:has(input[value=${value}])`).click();
const running = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity).length);
const colour = (page) => page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--wall'));

test('the header bar fades in once the page runs under it, and out again at the top', async ({ page }) => {
  await page.goto(CREATE);
  await pictures(page);
  const header = page.locator('.topbar');
  const at = () => header.boundingBox();
  const still = await at();
  expect(await bar(page, '.topbar')).toBe(0);
  await scrollTo(page, 300);
  await expect(header).toHaveClass(/stuck/);
  await expect.poll(() => bar(page, '.topbar')).toBe(1);
  expect((await at()).height).toBe(still.height);
  await scrollTo(page, 0);
  await expect.poll(() => bar(page, '.topbar')).toBe(0);
});

test('resting on the edge of the header bar does not make it flicker', async ({ page }) => {
  await page.goto(CREATE);
  await pictures(page);
  const header = page.locator('.topbar');
  const stuckAt = async (y) => {
    await scrollTo(page, y);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    return header.evaluate((element) => element.classList.contains('stuck'));
  };
  // The same spot reads differently coming down and going back up.
  expect(await stuckAt(4)).toBe(false);
  expect(await stuckAt(20)).toBe(true);
  expect(await stuckAt(4)).toBe(true);
  expect(await stuckAt(0)).toBe(false);
});

test('the docked button has an edge only while the form runs on under it', async ({ page }) => {
  await page.goto(CREATE);
  await pictures(page);
  const docked = page.locator('.submit-bar');
  await expect(docked).toHaveClass(/floating/);
  await expect.poll(() => bar(page, '.submit-bar')).toBe(1);
  await toBottom(page);
  await expect(docked).not.toHaveClass(/floating/);
  await expect.poll(() => bar(page, '.submit-bar')).toBe(0);
});

test('the page fades from one theme to the next, and stays easy to read on the way', async ({ page }) => {
  await page.goto(CREATE);
  await pictures(page);
  await page.locator('.suggest summary').click();
  for (const scene of [...scenes.slice(1), scenes[0]]) {
    await settled(page);
    const before = await colour(page);
    // Stops the fade half way, to look at it.
    await page.evaluate((value) => {
      document.querySelector(`input[value=${value}]`).closest('label').click();
      getComputedStyle(document.body).getPropertyValue('--wall');
      for (const fade of document.body.getAnimations()) {
        fade.pause();
        fade.currentTime = fade.effect.getTiming().duration / 2;
      }
    }, scene);
    const midway = await colour(page);
    expect(midway).not.toBe(before);
    const { failures } = await lowContrast(page, { midway: true });
    expect(failures).toEqual([]);
    await page.evaluate(() => document.body.getAnimations().forEach((fade) => fade.play()));
    await settled(page);
    expect(await colour(page)).not.toBe(midway);
  }
});

test('the chosen picture settles forward of the rest', async ({ page }) => {
  await page.goto(CREATE);
  const size = (value) => page.locator(`input[value=${value}] + .picture`).evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a);
  await pick(page, 'hanoi');
  await expect.poll(() => size('hanoi')).toBe(1);
  await expect.poll(() => size('village')).toBeCloseTo(0.92);
});

test('switching gift eases the form to its new height, and quick second taps still count', async ({ page }) => {
  await page.goto(CREATE);
  await pictures(page);
  const choices = page.locator('#choices');
  const height = () => choices.evaluate((element) => element.offsetHeight);
  const full = await height();
  await pick(page, 'chocolate-box');
  await expect(page.locator('input[name=scene]')).toHaveCount(0);
  await expect.poll(height).toBeLessThan(full);
  // There and back without waiting for anything to finish.
  await pick(page, 'snow-globe');
  await pick(page, 'chocolate-box');
  await pick(page, 'snow-globe');
  await expect(page.locator('input[name=scene][value=village]')).toBeChecked();
  await settled(page);
  expect(await height()).toBe(full);
});

test('folded sections and the drawing pad open and shut, however quickly they are tapped', async ({ page }) => {
  await beforeTet(page);
  await page.goto(CREATE);
  await pictures(page);
  for (const [summary, inside, details] of [['.suggest summary', '.chip >> nth=0', '.suggest'], ['#timed summary', '#tet', '#timed']]) {
    const closed = await page.locator(details).evaluate((element) => element.offsetHeight);
    await page.locator(summary).click();
    await expect(page.locator(inside)).toBeVisible();
    await page.locator(summary).click();
    await page.locator(summary).click();
    await page.locator(summary).click();
    await expect(page.locator(inside)).toBeHidden();
    await settled(page);
    await expect.poll(() => page.locator(details).evaluate((element) => element.offsetHeight)).toBe(closed);
  }
  await pick(page, 'draw');
  await expect(page.locator('#pad')).toBeVisible();
  await pick(page, 'flake');
  await expect(page.locator('#pad')).toBeHidden();
});

test('the preview eases in and out without holding anything up', async ({ page }) => {
  await page.goto(CREATE);
  await fillForm(page, sample);
  await page.locator('button[type=submit]').click();
  const dialog = page.locator('#preview');
  await expect(dialog).toHaveCSS('opacity', '1');
  await page.locator('#back').click();
  // Already shut while it fades: the form underneath takes the next tap.
  await expect(dialog).not.toHaveAttribute('open');
  await page.locator('button[type=submit]').click();
  await expect(dialog).toHaveAttribute('open', '');
  await expect(page.locator('#preview iframe')).toHaveCount(1);
  await expect(page.frameLocator('#preview iframe').locator('.globe')).toBeVisible();
  await page.locator('#back').click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#preview iframe')).toHaveCount(0);
});

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('everything changes at once', async ({ page }) => {
    await page.goto(CREATE);
    await pictures(page);
    await pick(page, 'hanoi');
    expect(await running(page)).toBe(0);
    expect(await colour(page)).toBe(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--wall')));
    await pick(page, 'lucky-envelope');
    await page.locator('.suggest summary').click();
    await scrollTo(page, 300);
    await expect(page.locator('.topbar')).toHaveClass(/stuck/);
    expect(await bar(page, '.topbar')).toBe(1);
    expect(await running(page)).toBe(0);
    await fillForm(page, sample);
    await page.locator('button[type=submit]').click();
    await expect(page.locator('#preview')).toHaveCSS('opacity', '1');
    await page.locator('#back').click();
    await expect(page.locator('#preview')).toBeHidden();
  });
});
