import { expect, test } from '@playwright/test';
import { expectOpened, hashFor, once, sample, scenes } from './helpers.js';

for (const s of scenes) {
  test(`a version 1 link keeps opening (${s})`, async ({ page }) => {
    await page.goto(`./${hashFor({ ...sample, s })}`);
    await page.locator('.globe').click();
    await expectOpened(page, sample.m);
  });
}

const broken = {
  'no payload': '#1/snow-globe/',
  'unknown text': '#hello',
  'not base64': '#1/snow-globe/%%%',
  'truncated': hashFor(sample).slice(0, -12),
  'not JSON': hashFor('nonsense'),
  'not UTF-8': '#1/snow-globe/_____w',
  'null data': hashFor('null'),
  'missing fields': hashFor({ s: 'village' }),
  'wrong types': hashFor({ s: 'village', n: ['a'], m: { b: 1 } }),
  'unknown scene': hashFor({ ...sample, s: 'constructor' }),
  'unknown base': hashFor({ ...sample, b: 'gold' }),
  'message too long': hashFor({ ...sample, m: 'a'.repeat(301) }),
  'huge link': hashFor({ ...sample, m: 'a'.repeat(20000) }),
  'unknown gift': hashFor(sample, 'nope'),
  'unknown version': hashFor(sample, 'snow-globe', '9'),
};

for (const [label, hash] of Object.entries(broken)) {
  test(`a broken link gets a friendly page: ${label}`, once, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.goto(`./${hash}`);
    await expect(page.locator('.broken h1')).toHaveText('This gift got lost in the snow');
    await page.locator('.broken a').click();
    await expect(page.locator('#form')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('markup in a link is shown as text and never runs', async ({ page }) => {
  const evil = '<img src=x onerror="window.pwned=1"><script>window.pwned=1</script>';
  await page.goto(`./${hashFor({ s: 'cat', n: '<b onclick=alert(1)>x</b>', m: evil })}`);
  await page.locator('.globe').click();
  await expectOpened(page, evil);
  await expect(page.locator('#who')).toHaveText('<b onclick=alert(1)>x</b>');
  await expect(page.locator('.card img, .card script, #who b')).toHaveCount(0);
  expect(await page.evaluate(() => window.pwned)).toBeUndefined();
});
