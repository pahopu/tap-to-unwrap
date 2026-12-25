import { expect, test } from '@playwright/test';
import { hashFor, lowContrast, sample, stage } from './helpers.js';

// Midnight in Vietnam as Tết 2027 begins, written out here rather than taken from the app.
const TET = Date.UTC(2027, 1, 5, 17, 0, 0);
const at = (seconds) => new Date(TET + seconds * 1000);
const globe = `./${hashFor({ ...sample, o: TET / 1000 })}`;
const envelope = `./${hashFor({ z: 'goat', n: sample.n, m: sample.m, o: TET / 1000 }, 'lucky-envelope')}`;

const clock = async (page) => (await page.locator('.unit:not([hidden]) b').allTextContents()).join(':');
const units = (page) => page.locator('.unit:not([hidden]) span').allTextContents();
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// Each zone's own date and clock for that one moment.
const zones = {
  'Asia/Ho_Chi_Minh': 'Opens at 00:00, Saturday 6 February 2027 (your time)',
  'America/Los_Angeles': 'Opens at 09:00, Friday 5 February 2027 (your time)',
  'Europe/London': 'Opens at 17:00, Friday 5 February 2027 (your time)',
  'Pacific/Auckland': 'Opens at 06:00, Saturday 6 February 2027 (your time)',
};
for (const [timezoneId, due] of Object.entries(zones)) {
  test.describe(`in ${timezoneId}`, () => {
    test.use({ timezoneId });

    test('counts to the same moment and names it in local time', async ({ page }) => {
      await page.clock.install({ time: at(-(2 * 86400 + 3 * 3600 + 4 * 60 + 5)) });
      await page.clock.pauseAt(at(-(2 * 86400 + 3 * 3600 + 4 * 60)));
      await page.goto(globe);
      expect(await clock(page)).toBe('2:03:04:00');
      await expect(page.locator('.countdown time')).toHaveText(due);
    });
  });
}

const clocks = [
  [86400 + 3600 + 61, '1:01:01:01', ['day', 'hour', 'min', 'sec']],
  [86400, '1:00:00:00', ['day', 'hours', 'min', 'sec']],
  [86399, '23:59:59', ['hours', 'min', 'sec']],
  [3600, '1:00:00', ['hour', 'min', 'sec']],
  [3599, '59:59', ['min', 'sec']],
  [59, '59', ['sec']],
];
for (const [left, digits, names] of clocks) {
  test(`with ${left} seconds to go only the units that count are shown`, async ({ page }) => {
    await page.clock.install({ time: at(-left - 5) });
    await page.clock.pauseAt(at(-left));
    await page.goto(globe);
    expect(await clock(page)).toBe(digits);
    expect(await units(page)).toEqual(names);
  });
}

const gifts = [
  ['snow globe', 'snow-globe', globe, '.globe-stage', '.globe', '.globe .scene img', '#text'],
  ['envelope', 'lucky-envelope', envelope, '.envelope-stage', '.hit-body', '.envelope .pocket', '.note .message'],
];
for (const [gift, id, url, stageOf, touch, picture, text] of gifts) {
  test(`the ${gift} waits shut, then becomes itself in place on the second`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.clock.install({ time: at(-10) });
    await page.clock.pauseAt(at(-5));
    await page.goto(url);
    await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
    await expect(page.locator(stageOf)).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('h1')).toContainText(sample.n);
    await expect(page.locator(picture)).toBeVisible();
    // The message is nowhere on the page yet, and there is nothing to open it with.
    expect(await page.locator('body').textContent()).not.toContain(sample.m);
    await expect(page.locator('.hint')).toBeHidden();
    await expect(page.locator('.hit-seal, .hit-letter').filter({ visible: true })).toHaveCount(0);
    await expect(page.locator('.countdown button')).toBeHidden();

    // It plays along when touched, and stays shut.
    await page.locator(touch).click(gift === 'envelope' ? { position: { x: 20, y: 150 } } : {});
    await expect(page.locator('.countdown .note-line')).toHaveText('Not yet! It stays wrapped until then.');
    if (gift === 'envelope') await expect(page.locator('.petals img').first()).toBeAttached();
    await page.clock.runFor(3200);
    await expect(page.locator('.countdown .note-line')).toHaveText('It opens by itself. Come back then!');
    await expect(page.locator(stageOf)).toHaveAttribute('data-state', 'closed');

    // Let the playful wobble finish, so the picture is measured at rest.
    await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
    const before = await page.locator(picture).boundingBox();
    await page.evaluate((selector) => (window.waiting = document.querySelector(selector)), picture);
    await page.clock.runFor(1300);
    expect(await clock(page)).toBe('1');
    await page.clock.runFor(600);
    await expect(page.locator('.countdown')).toHaveCount(0);
    await expect(page.locator('.hint')).toBeVisible();
    // The very same picture, exactly where it was.
    expect(await page.evaluate((selector) => window.waiting === document.querySelector(selector), picture)).toBe(true);
    expect(await page.locator(picture).boundingBox()).toEqual(before);
    // Still shut after any stirred snow has settled; only now can it be opened.
    await page.clock.runFor(5000);
    await expect(page.locator(stageOf)).toHaveAttribute('data-state', 'closed');
    if (gift === 'envelope') {
      await page.locator('.hit-seal').click();
      await page.clock.runFor(2000);
      await page.locator('.hit-letter').click();
    } else await page.locator('.globe').click();
    await page.clock.runFor(8000);
    await expect(page.locator(stageOf)).toHaveAttribute('data-state', 'open');
    expect(await page.locator(text).textContent()).toBe(sample.m);
    expect(errors).toEqual([]);
  });

  test(`the ${gift} is simply itself when its time has passed`, async ({ page }) => {
    await page.clock.install({ time: at(1) });
    await page.goto(url);
    await expect(page.locator(stageOf)).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('.countdown')).toHaveCount(0);
  });

  // Every size a recipient is likely to hold, in both languages.
  for (const [size, viewport] of Object.entries({ phone: [390, 664], 'small-phone': [320, 568], landscape: [844, 390], 'small-landscape': [667, 375], desktop: [1280, 720] })) {
    test(`the waiting ${gift} fits a ${size} in both languages`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: viewport[0], height: viewport[1] });
      await page.clock.install({ time: at(-(12 * 86400)) });
      await page.goto(url);
      await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
      for (const lang of ['en', 'vi']) {
        await page.locator(`#lang button[lang=${lang}]`).click();
        await page.evaluate(() => document.fonts.ready);
        expect(await noOverflow(page)).toBe(0);
        expect((await lowContrast(page)).failures).toEqual([]);
        // The whole wait is on the first screen, and never over the gift.
        await expect(page.locator('.countdown')).toBeInViewport({ ratio: 1 });
        const panel = await page.locator('.countdown').boundingBox();
        const art = await page.locator(picture).boundingBox();
        const apart = panel.y >= art.y + art.height - 1 || panel.x >= art.x + art.width - 1;
        expect(apart).toBe(true);
        const title = await page.locator('h1').boundingBox();
        expect(panel.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
        // One row of boxes, never a lone one underneath.
        expect(new Set(await page.locator('.unit:not([hidden])').evaluateAll((units) => units.map((u) => u.offsetTop))).size).toBe(1);
        await page.screenshot({ path: `screenshots/countdown/${testInfo.project.name}-${id}-${size}-${lang}.png` });
      }
      await expect(page.locator('.countdown time')).toHaveText('Mở lúc ' + (await page.evaluate((ms) => new Date(ms).toTimeString().slice(0, 5), TET)) + (await page.evaluate((ms) => { const d = new Date(ms); return `, ${['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'][d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} (giờ của bạn)`; }, TET)));
    });
  }

  test.describe(`with Reduce motion, the waiting ${gift}`, () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('answers without moving', async ({ page }, testInfo) => {
      await page.clock.install({ time: at(-3600) });
      await page.goto(url);
      await page.locator(touch).click(gift === 'envelope' ? { position: { x: 20, y: 150 } } : {});
      await expect(page.locator('.countdown .note-line')).toHaveText('Not yet! It stays wrapped until then.');
      const moving = await page.evaluate(() =>
        document.getAnimations().filter((animation) => animation.effect.getKeyframes().some((k, i, all) => k.transform !== all[0].transform)).length,
      );
      expect(moving).toBe(0);
      await page.screenshot({ path: `screenshots/countdown/${testInfo.project.name}-${id}-reduced-motion.png` });
    });
  });
}

test('a phone that slept through the moment opens when it wakes', async ({ page }) => {
  await page.clock.install({ time: at(-3600) });
  await page.goto(globe);
  await expect(page.locator('.countdown')).toBeVisible();
  // The clock jumps without the timers having run, as after sleep.
  await page.clock.setSystemTime(at(5));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('.countdown')).toHaveCount(0);
  await expect(stage(page)).toHaveAttribute('data-state', 'closed');
  await expect(page.locator('.hint')).toBeVisible();
});

test('the countdown speaks Vietnamese and follows a change of language', async ({ page }) => {
  await page.clock.install({ time: at(-90_000) });
  await page.goto(envelope);
  await page.locator('#lang button[lang=vi]').click();
  await expect(page.locator('.countdown')).toContainText('Đến giờ quà tự mở');
  await expect(page.locator('.countdown time')).toContainText('(giờ của bạn)');
  expect(await units(page)).toEqual(['ngày', 'giờ', 'phút', 'giây']);
  await page.locator('#lang button[lang=en]').click();
  await expect(page.locator('.countdown time')).toContainText('(your time)');
});

test('inside the sender preview it can be opened early', async ({ page }) => {
  await page.clock.install({ time: at(-3600) });
  await page.goto('./');
  await page.evaluate((src) => {
    const frame = Object.assign(document.createElement('iframe'), { src, id: 'framed' });
    frame.style.cssText = 'width:100%;height:600px';
    document.querySelector('#app').append(frame);
  }, envelope);
  const frame = page.frameLocator('#framed');
  await frame.locator('.countdown button').press('Enter');
  await expect(frame.locator('.countdown')).toHaveCount(0);
  // A keyboard user is left on the gift, not nowhere.
  await expect(frame.locator('.hit-body')).toBeFocused();
});

for (const [label, o] of Object.entries({ text: 'tomorrow', fraction: 1.5, negative: -5, 'far future': 1e12, nothing: null })) {
  test(`a time that makes no sense is a broken link: ${label}`, async ({ page }) => {
    await page.goto(`./${hashFor({ ...sample, o })}`);
    await expect(page.locator('.broken')).toBeVisible();
  });
}
