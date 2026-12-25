import { expect, test } from '@playwright/test';
import { hashFor, lowContrast, sample, stage } from './helpers.js';

// Midnight in Vietnam as Tết 2027 begins, written out here rather than taken from the app.
const TET = Date.UTC(2027, 1, 5, 17, 0, 0);
const at = (seconds) => new Date(TET + seconds * 1000);
const globe = `./${hashFor({ ...sample, o: TET / 1000 })}`;
const envelope = `./${hashFor({ z: 'goat', n: sample.n, m: sample.m, o: TET / 1000 }, 'lucky-envelope')}`;

const clock = async (page) => (await page.locator('.clock b').allTextContents()).join(':');

const zones = {
  'Asia/Ho_Chi_Minh': ['Saturday, February 6, 2027', '12:00 AM', 'GMT+7'],
  'America/Los_Angeles': ['Friday, February 5, 2027', '09:00 AM', 'PST'],
  'Europe/London': ['Friday, February 5, 2027', '05:00 PM', 'GMT'],
  'Pacific/Auckland': ['Saturday, February 6, 2027', '06:00 AM', 'GMT+13'],
};
for (const [timezoneId, expected] of Object.entries(zones)) {
  test.describe(`in ${timezoneId}`, () => {
    test.use({ timezoneId });

    test('counts to the same moment and names it in local time', async ({ page }) => {
      await page.clock.install({ time: at(-(2 * 86400 + 3 * 3600 + 4 * 60 + 5)) });
      await page.clock.pauseAt(at(-(2 * 86400 + 3 * 3600 + 4 * 60)));
      await page.goto(globe);
      expect(await clock(page)).toBe('02:03:04:00');
      for (const part of expected) await expect(page.locator('.countdown time')).toContainText(part);
    });
  });
}

for (const [gift, url, closed] of [['snow globe', globe, '.globe-stage'], ['envelope', envelope, '.envelope-stage']]) {
  test(`the ${gift} waits, then opens by itself on the second`, async ({ page }, testInfo) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error));
    const requested = [];
    page.on('request', (request) => requested.push(request.url()));
    await page.clock.install({ time: at(-10) });
    await page.clock.pauseAt(at(-5));
    await page.goto(url);
    await expect(page.locator('.countdown h1')).toContainText(sample.n);
    await expect(page.locator(closed)).toHaveCount(0);
    // Nothing of the gift is fetched early, and the message is nowhere on the page.
    expect(requested.filter((request) => request.endsWith('.webp'))).toEqual([]);
    expect(await page.locator('body').textContent()).not.toContain(sample.m);
    await expect(page.locator('.countdown button')).toBeHidden();
    expect((await lowContrast(page)).failures).toEqual([]);
    if (gift === 'envelope') await page.screenshot({ path: `screenshots/envelope/${testInfo.project.name}-en-0-countdown.png` });

    await page.clock.runFor(4500);
    expect(await clock(page)).toBe('00:00:00:01');
    await expect(page.locator('.countdown')).toBeVisible();
    await page.clock.runFor(600);
    await expect(page.locator(closed)).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('.countdown')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test(`the ${gift} opens at once when its time has passed`, async ({ page }) => {
    await page.clock.install({ time: at(1) });
    await page.goto(url);
    await expect(page.locator(closed)).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('.countdown')).toHaveCount(0);
  });
}

test('a phone that slept through the moment opens when it wakes', async ({ page }) => {
  await page.clock.install({ time: at(-3600) });
  await page.goto(globe);
  await expect(page.locator('.countdown')).toBeVisible();
  // The clock jumps without the timers having run, as after sleep.
  await page.clock.setSystemTime(at(5));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(stage(page)).toHaveAttribute('data-state', 'closed');
});

test('the countdown speaks Vietnamese and follows a change of language', async ({ page }, testInfo) => {
  await page.clock.install({ time: at(-90_000) });
  await page.goto(envelope);
  await page.locator('#lang button[lang=vi]').click();
  await expect(page.locator('.countdown')).toContainText('Quà sẽ mở sau');
  await expect(page.locator('.countdown time')).toContainText('tháng 2');
  await page.screenshot({ path: `screenshots/envelope/${testInfo.project.name}-vi-0-countdown.png` });
  await page.locator('#lang button[lang=en]').click();
  await expect(page.locator('.countdown time')).toContainText('February');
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
  await expect(frame.locator('.envelope-stage')).toHaveAttribute('data-state', 'closed');
});

for (const [label, o] of Object.entries({ text: 'tomorrow', fraction: 1.5, negative: -5, 'far future': 1e12, nothing: null })) {
  test(`a time that makes no sense is a broken link: ${label}`, async ({ page }) => {
    await page.goto(`./${hashFor({ ...sample, o })}`);
    await expect(page.locator('.broken')).toBeVisible();
  });
}
