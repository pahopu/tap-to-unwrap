import { expect, test } from '@playwright/test';
import { fillForm, once, sample, sentData } from './helpers.js';

// Every test here names its own moment, so none of them depends on today's date.
const at = (page, moment) => page.clock.setFixedTime(new Date(moment));
const chosen = (page) => page.locator('input[name=gift]:checked');
const inTet = '2027-01-20T12:00:00+07:00';
const on8March = '2027-03-07T12:00:00+07:00';
const way = (page) => page.locator('input[name=way]:checked');
const pick = (page, value) => page.locator(`.choice:has(input[value=${value}])`).click();
const outside = '2026-12-20T12:00:00+07:00';

for (const [moment, gift] of [
  ['2027-01-14T23:59:59+07:00', 'snow-globe'],
  ['2027-01-15T00:00:00+07:00', 'lucky-envelope'],
  ['2027-02-09T23:59:59+07:00', 'lucky-envelope'],
  ['2027-02-10T00:00:00+07:00', 'chocolate-box'],
  ['2027-02-14T23:59:59+07:00', 'chocolate-box'],
  ['2027-02-15T00:00:00+07:00', 'lucky-envelope'],
  ['2027-02-15T23:59:59+07:00', 'lucky-envelope'],
  ['2027-02-16T00:00:00+07:00', 'snow-globe'],
  ['2027-03-05T23:59:59+07:00', 'snow-globe'],
  ['2027-03-06T00:00:00+07:00', 'flowers'],
  ['2027-03-08T23:59:59+07:00', 'flowers'],
  ['2027-03-09T00:00:00+07:00', 'snow-globe'],
  ['2028-01-20T12:00:00+07:00', 'snow-globe'],
  ['2028-02-14T12:00:00+07:00', 'snow-globe'],
]) {
  test(`at ${moment} the form starts with the ${gift}`, once, async ({ page }) => {
    await at(page, moment);
    await page.goto('./');
    await expect(chosen(page)).toHaveValue(gift);
  });
}

test.describe('far from Vietnam', () => {
  test.use({ timezoneId: 'America/Los_Angeles' });
  test('the season still turns on Vietnam time', once, async ({ page }) => {
    await at(page, '2027-01-15T00:00:00+07:00');
    await page.goto('./');
    await expect(chosen(page)).toHaveValue('lucky-envelope');
  });
});

test('a saved draft keeps its gift during Tet', async ({ page }) => {
  await at(page, outside);
  await page.goto('./');
  await page.locator('#name').fill(sample.n);
  await at(page, inTet);
  await page.reload();
  await expect(page.locator('#name')).toHaveValue(sample.n);
  await expect(chosen(page)).toHaveValue('snow-globe');
});

test('a gift the sender picked stays picked during Tet', async ({ page }) => {
  await at(page, inTet);
  await page.goto('./');
  await page.locator('.choice:has(input[value=snow-globe])').click();
  await page.reload();
  await expect(chosen(page)).toHaveValue('snow-globe');
});

test('"send one back" keeps the gift that was received during Tet', async ({ page }) => {
  await at(page, inTet);
  await page.goto('./#new/snow-globe');
  await expect(chosen(page)).toHaveValue('snow-globe');
});

test('a draft, a choice and "send one back" win on Valentine’s days too', once, async ({ page }) => {
  await at(page, '2027-02-12T12:00:00+07:00');
  await page.goto('./#new/lucky-envelope');
  await expect(chosen(page)).toHaveValue('lucky-envelope');
  await page.goto('./');
  await page.reload();
  await expect(chosen(page)).toHaveValue('lucky-envelope');
  await page.locator('.choice:has(input[value=snow-globe])').click();
  await page.reload();
  await expect(chosen(page)).toHaveValue('snow-globe');
});

test('for 8 March the flowers start under the hat, and the draft and the link keep it', async ({ page }) => {
  await at(page, on8March);
  await page.goto('./');
  await expect(way(page)).toHaveValue('hat');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'flowers-hat');
  await fillForm(page, sample);
  // Still so when the draft is taken up after those days.
  await at(page, '2027-03-10T12:00:00+07:00');
  await page.reload();
  await expect(chosen(page)).toHaveValue('flowers');
  await expect(way(page)).toHaveValue('hat');
  await page.locator('button[type=submit]').click();
  await page.locator('#confirm').click();
  const url = await page.locator('#link').inputValue();
  expect(url).toContain('/flowers-hat/#2');
  expect(sentData(url)).toEqual({ w: 'hat', n: sample.n, m: sample.m });
});

test('on 8 March paper stays picked, and is still not written in the link', once, async ({ page }) => {
  await at(page, on8March);
  await page.goto('./');
  await pick(page, 'paper');
  await fillForm(page, sample);
  await page.reload();
  await expect(way(page)).toHaveValue('paper');
  await page.locator('button[type=submit]').click();
  await page.locator('#confirm').click();
  const url = await page.locator('#link').inputValue();
  expect(url).toContain('/flowers/#2');
  expect(sentData(url)).toEqual({ n: sample.n, m: sample.m });
});

test('on 8 March a draft, a link that names a gift and a picked gift come first', once, async ({ page }) => {
  // A draft of flowers from before, in the paper nobody had to pick.
  await at(page, outside);
  await page.goto('./#new/flowers');
  await page.locator('#name').fill(sample.n);
  await at(page, on8March);
  await page.reload();
  await expect(page.locator('#name')).toHaveValue(sample.n);
  await expect(way(page)).toHaveValue('paper');

  for (const gift of ['flowers', 'snow-globe']) {
    await page.evaluate(() => localStorage.clear());
    await page.goto(`./#new/${gift}`);
    await expect(chosen(page)).toHaveValue(gift);
    if (gift === 'flowers') await expect(way(page)).toHaveValue('paper');
  }

  await page.evaluate(() => localStorage.clear());
  await page.goto('./');
  await page.reload();
  await pick(page, 'birthday-cake');
  await page.reload();
  await expect(chosen(page)).toHaveValue('birthday-cake');
});

test('on 8 March a cleared form is as it started', once, async ({ page }) => {
  await at(page, on8March);
  await page.goto('./');
  await pick(page, 'pot');
  await page.locator('#name').fill(sample.n);
  await page.locator('#clear-draft').click();
  await expect(way(page)).toHaveValue('hat');
  await page.locator('#undo-clear').click();
  await expect(way(page)).toHaveValue('pot');
  await expect(page.locator('#name')).toHaveValue(sample.n);
});

for (const [name, moment] of [['during', inTet], ['outside', outside]]) {
  test(`the create page ${name} Tet, in Vietnamese`, async ({ page }, testInfo) => {
    await at(page, moment);
    await page.addInitScript(() => localStorage.setItem('tap-to-unwrap:lang', 'vi'));
    await page.goto('./');
    await expect(page.locator('h1')).toHaveText(name === 'during' ? 'Gửi một bao lì xì' : 'Gửi một quả cầu tuyết');
    await expect(page.locator('html')).not.toHaveAttribute('data-fonts');
    await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
    await page.screenshot({ path: `screenshots/season/${testInfo.project.name}-${name}-tet.png`, animations: 'disabled' });
  });
}
