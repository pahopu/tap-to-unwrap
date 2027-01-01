import { readdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { CREATE, fillForm, hashFor, once, sample } from './helpers.js';

const folder = new URL('../../src/i18n/', import.meta.url);
const dictionaries = Object.fromEntries(
  await Promise.all(
    (await readdir(folder)).map(async (file) => [file.replace('.js', ''), (await import(new URL(file, folder))).default]),
  ),
);

test('every language has every string, and none is left as a copy', once, () => {
  const { en } = dictionaries;
  for (const [code, dictionary] of Object.entries(dictionaries)) {
    expect(Object.keys(dictionary.strings).sort(), code).toEqual(Object.keys(en.strings).sort());
    for (const gift of ['snow-globe', 'lucky-envelope', ...['birthday', 'wedding', 'thanks', 'anyday'].map((each) => `lucky-envelope.${each}`), 'chocolate-box', 'birthday-cake', 'flowers']) expect(dictionary.suggestions[gift]?.length, `${code} ${gift}`).toBeGreaterThan(0);
    for (const [key, value] of Object.entries(dictionary.strings)) {
      expect(value.trim(), `${code} ${key}`).not.toBe('');
      // A plain number may read the same everywhere.
      if (code !== 'en' && /\p{L}/u.test(value)) expect(value, `${code} ${key}`).not.toBe(en.strings[key]);
    }
  }
});

// Each visible text must come from the dictionary (or be the brand, a code or what people typed).
async function untranslated(page, code) {
  const known = [
    ...Object.values(dictionaries[code].strings),
    ...dictionaries[code].suggestions['snow-globe'],
    'tap-to-unwrap', 'EN', 'VI', '❄', sample.n, sample.m,
  ];
  return page.evaluate((allowed) => {
    const found = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.textContent.trim();
      if (!text || node.parentElement.closest('svg, script, .counter, .ink')) continue;
      if (!allowed.includes(text)) found.push(text);
    }
    for (const element of document.querySelectorAll('[placeholder], [aria-label], [title]')) {
      for (const attribute of ['placeholder', 'aria-label', 'title']) {
        const value = element.getAttribute(attribute);
        if (value && !allowed.includes(value) && !['English', 'Tiếng Việt'].includes(value)) found.push(value);
      }
    }
    return found;
  }, known);
}

for (const [locale, code] of [['vi-VN', 'vi'], ['en-US', 'en'], ['fr-FR', 'en']]) {
  test.describe(`browser language ${locale}`, () => {
    test.use({ locale });

    test(`shows ${code}`, async ({ page }) => {
      await page.goto(CREATE);
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      await expect(page.locator('h1')).toHaveText(dictionaries[code].strings['create.title']);
    });
  });
}

test('switching keeps the typed text, translates everything and is remembered', async ({ page }) => {
  await page.goto(CREATE);
  await fillForm(page, sample);
  await page.locator('.choice:has(input[value=hanoi])').click();
  await expect(page.locator('input[value=hanoi]')).toBeChecked();
  await page.locator('#lang button[lang=vi]').click();
  await expect(page.locator('#name')).toHaveValue(sample.n);
  await expect(page.locator('#message')).toHaveValue(sample.m);
  await expect(page.locator('input[value=hanoi]')).toBeChecked();
  expect(await untranslated(page, 'vi')).toEqual([]);
  await expect(page).toHaveTitle(dictionaries.vi.strings['common.title']);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
});

for (const code of ['en', 'vi']) {
  test(`no untranslated text on any screen (${code})`, async ({ page }) => {
    await page.goto(CREATE);
    await page.locator(`#lang button[lang=${code}]`).click();

    await page.locator('button[type=submit]').click();
    expect(await untranslated(page, code)).toEqual([]);
    await page.locator('.choice:has(input[value=draw])').click();
    await fillForm(page, sample);
    await page.locator('button[type=submit]').click();
    expect(await untranslated(page, code)).toEqual([]);
    await page.locator('.choice:has(input[value=flake])').click();

    await fillForm(page, sample);
    await page.locator('button[type=submit]').click();
    await expect(page.frameLocator('#preview iframe').locator('#who')).toHaveText(sample.n);
    expect(await untranslated(page, code)).toEqual([]);
    await page.locator('#confirm').click();
    await page.locator('#copy').click();
    await expect(page.locator('#status')).not.toBeEmpty();
    expect(await untranslated(page, code)).toEqual([]);

    await page.goto(`./${hashFor(sample)}`);
    expect(await untranslated(page, code)).toEqual([]);
    await page.locator('.globe').click();
    await expect(page.locator('#card')).toBeVisible();
    expect(await untranslated(page, code)).toEqual([]);

    await page.goto('./#broken');
    await expect(page.locator('.broken')).toBeVisible();
    expect(await untranslated(page, code)).toEqual([]);
  });
}

test('the recipient can switch language; the message is left as written', async ({ page }) => {
  await page.goto(`./${hashFor(sample)}`);
  await page.locator('.globe').click();
  await expect(page.locator('#card')).toBeVisible();
  await page.locator('#lang button[lang=vi]').click();
  await expect(page.locator('#send-back')).toHaveText('Gửi lại một món quà');
  expect(await page.locator('#text').textContent()).toBe(sample.m);
});
