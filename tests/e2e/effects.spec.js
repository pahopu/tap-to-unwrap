import { expect, test } from '@playwright/test';
import { expectOpened, hashFor, moving, sample, scenes, settled, stage } from './helpers.js';

const message = 'Giáng sinh an lành nhé, Na ơi!\nHà Nội lạnh rồi, nhớ giữ ấm và ngủ thật kỹ.';
const long = 'Chúc bạn một mùa đông thật ấm áp. '.repeat(9).slice(0, 299).trim();
const gift = (extra) => `./${hashFor({ ...sample, m: message, ...extra })}`;
const ink = (page) => page.locator('.ink');
const open = async (page) => {
  await page.locator('.globe').click();
  await expect(stage(page)).toHaveAttribute('data-state', 'open');
};
const selected = (page) => page.evaluate(() => window.getSelection().toString());
const names = (page, selector) => page.locator(selector).evaluate((element) => element.getAnimations().map((animation) => animation.animationName));
const snow = (page) => page.locator('.globe canvas').evaluate((canvas) => canvas.toDataURL());

test('the message arrives word by word while staying whole for readers and copying', async ({ page }) => {
  await page.goto(gift());
  await open(page);
  await expect(ink(page)).toHaveAttribute('aria-hidden', 'true');
  expect(await ink(page).locator('.word').count()).toBe(message.split(/\s+/).length);
  // In mid-arrival: one whole message for screen readers, and a copy of exactly what was written.
  expect(await page.locator('#text').textContent()).toBe(message);
  const spoken = await page.locator('.card').ariaSnapshot();
  expect(spoken.split('Hà Nội')).toHaveLength(2);
  await page.locator('#text').selectText();
  expect(await selected(page)).toBe(message);
  await settled(page);
  await expect(ink(page)).toHaveCount(0);
  await page.locator('#text').selectText();
  expect(await selected(page)).toBe(message);
});

test('a drag across the arriving card picks up the message once', async ({ page }) => {
  await page.goto(gift());
  await open(page);
  await page.locator('.card').evaluate((card) => {
    const range = document.createRange();
    range.selectNodeContents(card);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
  });
  expect((await selected(page)).split('Hà Nội')).toHaveLength(2);
});

test('a long message never keeps the reader waiting', async ({ page }) => {
  await page.goto(gift({ m: long }));
  await open(page);
  const start = Date.now();
  await expect(ink(page)).toHaveCount(0, { timeout: 8000 });
  expect(Date.now() - start).toBeLessThan(5000);
  await expect(page.locator('#download')).toHaveCSS('opacity', '1');
});

for (const [how, act] of [
  ['a tap', (page) => page.locator('#who').click()],
  ['a key press', (page) => page.keyboard.press('Shift')],
]) {
  test(`${how} shows all of the letter at once`, async ({ page }) => {
    await page.goto(gift({ m: long }));
    await open(page);
    await expect(ink(page)).toHaveCount(1);
    await act(page);
    await expect(ink(page)).toHaveCount(0, { timeout: 300 });
    await expect(page.locator('#text')).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('.keepsake')).toHaveCSS('opacity', '1');
    await expect(page.locator('#download')).toHaveCSS('opacity', '1');
  });
}

test('the glass glows and the letter unfolds when the gift opens', async ({ page }) => {
  await page.goto(gift());
  await expect(page.locator('.halo')).toHaveCSS('opacity', '0');
  await open(page);
  expect(await names(page, '.halo')).toContain('bloom');
  expect(await names(page, '.glint')).toEqual(['glint']);
  expect(await names(page, '.card')).toEqual(['unfold']);
  await settled(page);
  await expect(page.locator('.halo')).toHaveCSS('opacity', '0.45');
  await expect(page.locator('.glint')).toHaveCSS('opacity', '0');
});

test('lamps flicker in the village and Hanoi; the cat swishes and blinks', async ({ page }) => {
  for (const [scene, lamps] of [['village', 2], ['hanoi', 4], ['cat', 0]]) {
    await page.goto(gift({ s: scene }));
    await expect(page.locator('.lamp')).toHaveCount(lamps);
    for (let i = 0; i < lamps; i++) expect(await names(page, `.lamp >> nth=${i}`)).toEqual(['flicker']);
  }
  expect(await names(page, '.tail')).toEqual(['swish']);
  expect(await names(page, '.blink')).toEqual(['blink']);
  await page.locator('.tail, .blink').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
});

test('only the cat fetches its tail and eyelids', async ({ page }) => {
  // A fresh page each time: moving between two links on one page would reuse what it has.
  const fetched = async (s) => {
    const fresh = await page.context().newPage();
    const requested = [];
    fresh.on('request', (request) => requested.push(request.url().split('/').pop()));
    await fresh.goto(gift({ s }), { waitUntil: 'networkidle' });
    await expect(fresh.locator('.globe')).toBeVisible();
    await fresh.close();
    return requested.filter((name) => /^cat-(tail|blink)/.test(name)).length;
  };
  expect(await fetched('village')).toBe(0);
  expect(await fetched('cat')).toBe(2);
});

for (const scene of scenes) {
  test(`${scene}: everything holds still while the page is hidden`, async ({ page }) => {
    await page.goto(gift({ s: scene }));
    const hide = (hidden) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    const states = () => page.locator('.globe-wrap').evaluate((wrap) => [...new Set(wrap.getAnimations({ subtree: true }).map((animation) => animation.playState))]);
    // The canvas is redrawn once when it gets its size; that is not the snow moving.
    await expect.poll(() => page.locator('.globe canvas').evaluate((c) => c.width === Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)))).toBe(true);
    await hide(true);
    await expect.poll(states).toEqual(['paused']);
    const before = await snow(page);
    await page.waitForTimeout(400);
    expect(await snow(page)).toBe(before);
    await hide(false);
    await expect.poll(states).toEqual(['running']);
    await expect.poll(() => snow(page)).not.toBe(before);
  });
}

test('the globe rests once the reader has scrolled past it, and wakes on the way back', async ({ page }) => {
  await page.goto(gift({ m: 'A line.\n'.repeat(30).trim() }));
  await open(page);
  await page.keyboard.press('Shift');
  await settled(page);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(stage(page)).toHaveAttribute('data-paused', '');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(stage(page)).not.toHaveAttribute('data-paused');
});

// Midnight in Vietnam as Tết 2027 begins.
const TET = Date.UTC(2027, 1, 5, 17, 0, 0);

for (const scene of scenes) {
  test(`${scene}: idle life goes on while the gift waits, and the effects arrive when its time comes`, async ({ page }) => {
    await page.clock.install({ time: new Date(TET - 10_000) });
    await page.clock.pauseAt(new Date(TET - 5_000));
    await page.goto(gift({ s: scene, o: TET / 1000 }));
    const idle = scene === 'cat' ? '.tail' : '.lamp >> nth=0';
    expect(await names(page, idle)).toEqual([scene === 'cat' ? 'swish' : 'flicker']);
    // Trying the shut gift wobbles it, with no glow and no letter.
    await page.locator('.globe').click();
    await expect(page.locator('.halo')).toHaveCSS('opacity', '0');
    await expect(ink(page)).toHaveCount(0);
    await page.clock.runFor(6000);
    await expect(page.locator('.countdown')).toHaveCount(0);
    await page.locator('.globe').click();
    // The clock is held here, so the snow is moved on by hand until it settles.
    await page.clock.runFor(8000);
    await expect(stage(page)).toHaveAttribute('data-state', 'open');
    expect(await names(page, '.card')).toEqual(['unfold']);
    expect(await page.locator('#text').textContent()).toBe(message);
    await settled(page);
    await expect(ink(page)).toHaveCount(0);
    await expect(page.locator('.halo')).toHaveCSS('opacity', '0.45');
    expect(await names(page, idle)).toEqual([scene === 'cat' ? 'swish' : 'flicker']);
  });
}

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const scene of scenes) {
    test(`${scene}: only fades; nothing moves`, async ({ page }) => {
      await page.goto(gift({ s: scene }));
      expect(await moving(page)).toEqual([]);
      await page.locator('.globe').click();
      await expectOpened(page, message);
      await expect(ink(page)).toHaveCount(0);
      expect(await moving(page)).toEqual([]);
      expect(await names(page, '.card')).toEqual(['fade']);
      await settled(page);
      await expect(page.locator('.halo')).toHaveCSS('opacity', '0.45');
      if (scene !== 'cat') await expect(page.locator('.lamp').first()).toHaveCSS('opacity', '0.35');
      else await expect(page.locator('.blink')).toHaveCSS('opacity', '0');
    });
  }
});
