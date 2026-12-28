// Small things the owner asked for after the final review.
import { expect, test } from '@playwright/test';
import { CREATE, beforeTet, fillForm, hashFor, once, sample } from './helpers.js';

const envelope = `./${hashFor({ z: 'goat', n: sample.n, m: sample.m }, 'lucky-envelope')}`;
const inVietnamese = (page) => page.addInitScript(() => localStorage.setItem('tap-to-unwrap:lang', 'vi'));

for (const [code, hint, label] of [
  ['en', 'Swipe the seal up', 'Seal. Swipe up, or press, to lift the flap.'],
  ['vi', 'Vuốt con dấu lên nhé', 'Con dấu. Vuốt lên hoặc nhấn để mở nắp.'],
]) {
  test(`the envelope asks for a swipe on the seal, and still takes a press or a key (${code})`, async ({ page }) => {
    await page.addInitScript((lang) => localStorage.setItem('tap-to-unwrap:lang', lang), code);
    await page.goto(envelope);
    await expect(page.locator('.hint')).toHaveText(hint);
    const seal = page.getByRole('button', { name: label });
    await seal.press('Enter');
    await expect(page.locator('.envelope-stage')).toHaveAttribute('data-state', 'lifted');
  });
}

async function makeLink(page) {
  await page.locator('button[type=submit]').click();
  await page.locator('#confirm').click();
}

test('once the link is made the form folds into a summary, and Edit brings it all back', async ({ page }) => {
  await page.goto(CREATE);
  await expect(page.locator('#summary')).toBeHidden();
  await page.locator('input[value=hanoi]').check({ force: true });
  await fillForm(page, sample);
  await makeLink(page);
  await expect(page.locator('#form')).toBeHidden();
  const summary = page.locator('#summary');
  await expect(summary).toContainText('Snow globe');
  await expect(summary).toContainText(`For ${sample.n}`);
  await expect(summary).toContainText('Chúc mừng Giáng sinh!');
  await expect(summary).toContainText('Right away');
  // The link is in view without scrolling past a form.
  await expect(page.locator('#link')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#share-title')).toBeFocused();
  // The summary speaks the language of the moment.
  await page.locator('#lang button[lang=vi]').click();
  await expect(summary).toContainText(`Gửi ${sample.n}`);
  await expect(summary).toContainText('Mở được ngay');
  await page.locator('#lang button[lang=en]').click();

  await page.getByRole('button', { name: 'Edit', exact: true }).press('Enter');
  await expect(summary).toBeHidden();
  await expect(page.locator('#form')).toBeVisible();
  await expect(page.locator('#name')).toHaveValue(sample.n);
  await expect(page.locator('#message')).toHaveValue(sample.m);
  await expect(page.locator('input[value=hanoi]')).toBeChecked();
  await expect(page.locator('input[name=gift]:checked')).toBeFocused();
  // Nothing has changed yet, so the link is still good.
  await expect(page.locator('#share')).toBeVisible();
  await page.locator('#message').fill('Changed');
  await expect(page.locator('#share')).toBeHidden();
  await makeLink(page);
  await expect(summary).toContainText('Changed');
});

test('the time summary shows the chosen date and time in the reader’s language', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, locale: 'en-US', timezoneId: 'Asia/Ho_Chi_Minh' });
  const page = await context.newPage();
  await beforeTet(page);
  await page.goto('./');
  const chosen = page.locator('#when-now');
  await expect(chosen).toHaveText('Right away');
  await page.locator('#timed summary').click();
  await page.locator('input[value=custom]').check();
  await expect(chosen).toHaveText('not chosen yet');
  await page.locator('#at').fill('2030-05-04T09:30');
  await expect(chosen).toHaveText('09:30, Saturday 4 May 2030');
  await page.locator('#lang button[lang=vi]').click();
  await expect(chosen).toHaveText('09:30, thứ Bảy 4/5/2030');
  await page.locator('input[value=tet]').check();
  await expect(chosen).toHaveText('giao thừa 2027, 00:00, thứ Bảy 6/2/2027');
  await page.locator('#lang button[lang=en]').click();
  await expect(chosen).toHaveText('Tet 2027, 00:00, Saturday 6 February 2027');
  await fillForm(page, sample);
  await makeLink(page);
  await expect(page.locator('#summary')).toContainText('Tet 2027, 00:00, Saturday 6 February 2027');
  await context.close();
});

for (const code of ['en', 'vi']) {
  test(`the snow globe has warm words for any day too (${code})`, once, async ({ page }) => {
    if (code === 'vi') await inVietnamese(page);
    await page.goto('./');
    await page.locator('.suggest summary').click();
    const all = await page.locator('.suggestions .chip').allTextContents();
    const seasonal = /Christmas|Giáng sinh|this year|năm qua/;
    expect(all.filter((text) => !seasonal.test(text)).length).toBeGreaterThanOrEqual(2);
  });
}

test('the summary holds long words on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./');
  await fillForm(page, { n: 'W'.repeat(40), m: 'W'.repeat(300) });
  await makeLink(page);
  await expect(page.locator('#summary')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await page.locator('#summary').boundingBox()).height).toBeLessThan(320);
});
