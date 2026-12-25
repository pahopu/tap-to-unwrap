import { expect, test } from '@playwright/test';
import { fillForm, hashFor, pictures, sample } from './helpers.js';

const top = (page) => page.locator('.topbar').evaluate((bar) => bar.getBoundingClientRect().top);
const toBottom = (page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

// Is the middle of the focused control what a finger would actually touch there?
const uncovered = (page) =>
  page.evaluate(() => {
    let element = document.activeElement;
    // Past the last control the focus leaves the page.
    if (element === document.body) return true;
    if (element.type === 'radio') element = element.closest('label');
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + Math.min(box.height / 2, 24));
    return element.contains(hit) ? true : `${element.id || element.className} is under ${hit?.className || hit?.tagName}`;
  });

test('the header and the main button stay in reach down the create page', async ({ page }, testInfo) => {
  await page.goto('./');
  await pictures(page);
  const submit = page.locator('button[type=submit]');
  await expect(submit).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => window.scrollTo(0, 450));
  expect(await top(page)).toBe(0);
  await expect(page.locator('#lang button[lang=vi]')).toBeInViewport({ ratio: 1 });
  await expect(submit).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.topbar')).toHaveClass(/stuck/);
  await page.screenshot({ path: `screenshots/${testInfo.project.name}-create-scrolled.png` });
  await toBottom(page);
  expect(await top(page)).toBe(0);
});

test('nothing that gets focus is hidden behind the header or the button bar', async ({ page }) => {
  await page.goto('./');
  await fillForm(page, sample);
  await page.locator('.choice:has(input[value=draw])').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('#brand').focus();
  // Forwards then backwards through the whole form. WebKit needs Alt to tab to every control.
  const tab = page.context().browser().browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
  for (const key of [tab, `Shift+${tab}`]) {
    let reached = false;
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press(key);
      // The page may move the control clear a frame after it takes focus.
      await expect.poll(() => uncovered(page)).toBe(true);
      reached ||= await page.evaluate((id) => document.activeElement.matches(id), key === tab ? 'button[type=submit]' : '#name');
    }
    expect(reached).toBe(true);
  }
});

test('the logo does not throw away what was typed', async ({ page }) => {
  await page.goto('./');
  await fillForm(page, sample);
  await toBottom(page);
  await page.locator('#brand').click();
  await expect(page.locator('#message')).toHaveValue(sample.m);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('Return on the name moves to the message', async ({ page }) => {
  await page.goto('./');
  await page.locator('#name').fill('An');
  await page.locator('#name').press('Enter');
  await expect(page.locator('#message')).toBeFocused();
  await expect(page.locator('#error')).toBeEmpty();
});

test('a missing field is marked, and the mark goes when typing', async ({ page }) => {
  await page.goto('./');
  await page.locator('button[type=submit]').click();
  await expect(page.locator('#name')).toHaveAttribute('aria-invalid', '');
  await expect(page.locator('#name')).toHaveAttribute('aria-describedby', 'error');
  await page.locator('#name').fill('A');
  await expect(page.locator('#name')).not.toHaveAttribute('aria-invalid');
  await page.locator('#message').fill('a'.repeat(285));
  await expect(page.locator('#left')).toHaveText('15 characters left');
});

test('on the gift page the header scrolls away, so it never lies over the globe or message', async ({ page }) => {
  await page.goto(`./${hashFor({ ...sample, m: 'A long line.\n'.repeat(20).trim() })}`);
  await page.locator('.globe').click();
  await expect(page.locator('#card')).toBeVisible();
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  await toBottom(page);
  expect(await top(page)).toBeLessThan(0);
});

test.describe('on a very narrow phone', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  for (const code of ['en', 'vi']) {
    test(`nothing spills sideways (${code})`, async ({ page }) => {
      const overflow = () => page.evaluate(() => Math.max(document.documentElement.scrollWidth, window.innerWidth) - 320);
      await page.goto('./');
      await page.locator(`#lang button[lang=${code}]`).click();
      await page.locator('.choice:has(input[value=draw])').click();
      await page.locator('.suggest summary').click();
      expect(await overflow()).toBe(0);
      await page.goto(`./${hashFor({ ...sample, n: 'W'.repeat(40), m: 'W'.repeat(300), k: 'house' })}`);
      await page.locator('.globe').click();
      await expect(page.locator('#card')).toBeVisible();
      expect(await overflow()).toBe(0);
    });
  }
});

test.describe('on a phone held sideways', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('the globe is whole on screen', async ({ page }) => {
    await page.goto(`./${hashFor(sample)}`);
    await expect(page.locator('.globe')).toBeInViewport({ ratio: 1 });
  });

  test('the preview gets the full height', async ({ page }) => {
    await page.goto('./');
    await fillForm(page, sample);
    await page.locator('button[type=submit]').click();
    expect((await page.locator('#preview iframe').boundingBox()).height).toBeGreaterThan(330);
    await expect(page.locator('#confirm')).toBeInViewport({ ratio: 1 });
  });
});
