import { expect, test } from '@playwright/test';
import { beforeTet, fillForm, hashFor, lettered, lowContrast, moving, once, pictures, settled } from './helpers.js';

// Invented people only.
const message = 'Chúc mừng sinh nhật!\nCảm ơn vì những buổi sáng bình thường mà ngọt ngào — ạ ặ ữ ỹ ợ ễ. Here is to many more of them.';
const letter = { n: 'Bé Thử Nghiệm', m: message };
const link = (data = {}) => `./${hashFor({ ...letter, ...data }, 'birthday-cake')}`;
const cakes = { strawberry: 5, midnight: 5, cupcakes: 6 };

const stage = (page) => page.locator('.cake-stage');
const state = (page, value) => expect(stage(page)).toHaveAttribute('data-state', value);
const candles = (page) => page.locator('.hit-candle');
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const speak = (page, lang) => page.addInitScript((code) => localStorage.setItem('tap-to-unwrap:lang', code), lang);
const cakeData = (cake) => (cake === 'strawberry' ? {} : { c: cake });

// A press on the cake away from every candle: its foot, at the left.
const shake = async (page) => {
  const body = page.locator('.hit-body');
  await body.click({ position: { x: 5, y: (await body.boundingBox()).height - 5 } });
};

async function blowAll(page) {
  for (const candle of await candles(page).all()) await candle.click();
}
async function expectWish(page, whole = message) {
  await state(page, 'open');
  await expect(page.locator('#text')).toBeVisible();
  expect(await page.locator('#text').textContent()).toBe(whole);
  await expect(page.locator('.send-back')).toBeVisible();
}

for (const [cake, lang] of [['strawberry', 'vi'], ['midnight', 'en'], ['cupcakes', 'vi']]) {
  test(`every state of the ${cake} cake, in ${lang}`, async ({ page }, testInfo) => {
    const shot = (name) => page.screenshot({ path: `screenshots/birthday-cake/${testInfo.project.name}-${cake}-${name}.png` });
    const passes = async () => {
      expect((await lowContrast(page)).failures).toEqual([]);
      expect(await noOverflow(page)).toBe(0);
    };
    await speak(page, lang);
    await page.goto(link(cakeData(cake)));
    await pictures(page);
    await state(page, 'lit');
    await expect(page.locator('html')).toHaveAttribute('data-theme', `cake-${cake}`);
    await expect(page.locator('.cake-stage h1')).toContainText(lang === 'vi' ? 'Bánh dành cho' : 'A cake for');
    // The message is nowhere on the page yet.
    expect(await page.locator('body').textContent()).not.toContain('Cảm ơn vì');
    await expect(candles(page)).toHaveCount(cakes[cake]);
    await passes();
    await shot('1-lit');

    for (const i of [0, 2]) {
      await candles(page).nth(i).click();
      await expect(candles(page).nth(i)).toBeDisabled();
      await expect(page.locator(`.flame[data-candle="${i}"]`)).toHaveCSS('opacity', '0');
    }
    await expect(page.locator('.flame:not(.out)')).toHaveCount(cakes[cake] - 2);
    await settled(page);
    await expect(page.locator('.smoke[data-candle="0"]')).not.toHaveCSS('opacity', '0');
    await passes();
    await shot('2-part-way');

    for (const i of [...Array(cakes[cake]).keys()]) if (i !== 0 && i !== 2) await candles(page).nth(i).click();
    await expectWish(page);
    await expect(page.locator('.cake-stage h1')).toContainText(lang === 'vi' ? 'Chúc mừng sinh nhật' : 'Happy birthday');
    await settled(page);
    await passes();
    await shot('3-wish');
  });

  test(`the ${cake} cake's candles are big enough on a narrow phone and never share a spot`, async ({ page }) => {
    for (const [width, height] of [[320, 568], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto(link(cakeData(cake)));
      await pictures(page);
      const boxes = await candles(page).evaluateAll((all) => all.map((button) => button.getBoundingClientRect().toJSON()));
      for (const [i, a] of boxes.entries()) {
        expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(44);
        for (const b of boxes.slice(i + 1)) {
          const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          expect(Math.min(across, down)).toBeLessThanOrEqual(0.5);
        }
      }
      // A finger on a flame or on its candle reaches that candle's own button.
      const astray = await page.evaluate(() =>
        [...document.querySelectorAll('.hit-candle')].flatMap((button, i) => {
          const flame = document.querySelector(`.flame[data-candle="${i}"]`).getBoundingClientRect();
          const candle = document.querySelectorAll('.candle')[i].getBoundingClientRect();
          return [flame, candle]
            .map(({ x, y, width: w, height: h }) => document.elementFromPoint(x + w / 2, y + h / 2))
            .filter((found) => found !== button)
            .map(() => i);
        }),
      );
      expect(astray).toEqual([]);
    }
  });
}

test('one word is the whole wish, written large', async ({ page }) => {
  await page.goto(link({ m: 'Yêu!' }));
  await blowAll(page);
  await expectWish(page, 'Yêu!');
  await expect(page.locator('#text')).toHaveClass(/short/);
});

for (const cake of Object.keys(cakes)) {
  for (const [name, long] of [
    ['many lines', Array.from({ length: 30 }, (_, i) => `dòng ${i + 1}`).join('\n').slice(0, 300)],
    ['one long word', 'W'.repeat(300)],
  ]) {
    test(`the longest message, ${name}, can all be reached on the ${cake} cake`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(link({ ...cakeData(cake), m: long }));
      await blowAll(page);
      await expectWish(page, long);
      await settled(page);
      expect(await noOverflow(page)).toBe(0);
      // It opens at its first line, wherever the last candle was.
      await expect
        .poll(() => page.locator('#text').evaluate((words) => words.getBoundingClientRect().top / innerHeight))
        .toBeGreaterThanOrEqual(0);
      expect(await page.locator('#text').evaluate((words) => words.getBoundingClientRect().top / innerHeight)).toBeLessThan(0.6);
      // Nothing cuts the words off or scrolls inside itself: the page holds them all.
      expect(await page.locator('.wish').evaluate((wish) => wish.scrollHeight - wish.clientHeight)).toBeLessThanOrEqual(1);
      await page.locator('.send-back').scrollIntoViewIfNeeded();
      await expect(page.locator('.send-back')).toBeInViewport({ ratio: 1 });
    });
  }
}

test('tapping does every step', async ({ page, hasTouch }) => {
  await page.goto(link({ m: 'hai từ' }));
  const press = (locator) => (hasTouch ? locator.tap() : locator.click());
  await shake(page);
  await expect(page.locator('.hint')).toHaveText('Now tap a candle');
  await expect(candles(page).filter({ visible: true })).toHaveCount(5);
  for (const candle of await candles(page).all()) await press(candle);
  await expectWish(page, 'hai từ');
});

for (const key of ['Enter', 'Space']) {
  test(`the ${key} key does every step, focus follows and each candle is announced`, async ({ page }) => {
    await page.goto(link());
    await candles(page).nth(0).focus();
    await expect(candles(page).nth(0)).toHaveAttribute('aria-label', 'Candle 1 of 5. Blow it out.');
    await page.keyboard.press(key);
    await expect(page.locator('.left')).toHaveText('4 candles still lit');
    await expect(candles(page).nth(0)).toHaveAttribute('aria-label', 'Candle 1 of 5, out');
    for (const i of [1, 2, 3]) {
      await expect(candles(page).nth(i)).toBeFocused();
      await page.keyboard.press(key);
    }
    await expect(page.locator('.left')).toHaveText('1 candle still lit');
    await expect(candles(page).nth(4)).toBeFocused();
    await page.keyboard.press(key);
    await expect(page.locator('.left')).toHaveText('All the candles are out');
    await expectWish(page);
    await expect(page.locator('.wish')).toBeFocused();
  });
}

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const cake of Object.keys(cakes)) {
    test(`nothing moves on the ${cake} cake`, async ({ page }) => {
      await page.goto(link(cakeData(cake)));
      await pictures(page);
      await shake(page);
      expect(await moving(page)).toEqual([]);
      await candles(page).nth(0).click();
      await expect(page.locator('.smoke[data-candle="0"]')).not.toHaveCSS('opacity', '0');
      expect(await moving(page)).toEqual([]);
      for (let i = 1; i < cakes[cake]; i++) await candles(page).nth(i).click();
      await expectWish(page);
      expect(await moving(page)).toEqual([]);
    });
  }
});

for (const cake of Object.keys(cakes)) {
  test(`only the ${cake} cake is downloaded`, once, async ({ page }) => {
    const requested = [];
    page.on('request', (request) => requested.push(new URL(request.url()).pathname.split('/').pop()));
    await page.goto(link(cakeData(cake)), { waitUntil: 'networkidle' });
    await blowAll(page);
    await expectWish(page);
    const art = requested.filter((name) => name.endsWith('.webp')).map((name) => name.replace(/-[\w-]{8}(?=\.)/, ''));
    expect([...new Set(art)].sort()).toEqual([`${cake}-cake.webp`, `${cake}-pieces.webp`, `${cake}-wish.webp`]);
  });
}

test('the wish can be read even if the pictures never come', async ({ page }) => {
  await page.route(/strawberry-(cake|wish)-[\w-]{8}\.webp/, (route) => route.abort());
  await page.goto(link());
  await page.locator('.art-notice .skip').click();
  await expectWish(page);
  await settled(page);
  expect((await lowContrast(page)).failures).toEqual([]);
});

for (const [label, data] of Object.entries({
  'unknown cake': { c: 'carrot' },
  'cake that is a path': { c: '../midnight' },
  'cake that every object has': { c: 'toString' },
  'no message': { m: undefined },
  'message too long': { m: 'a'.repeat(301) },
  'name too long': { n: 'a'.repeat(41) },
})) {
  test(`a broken birthday cake link gets the friendly page: ${label}`, once, async ({ page }) => {
    await page.goto(link(data));
    await expect(page.locator('.broken')).toBeVisible();
  });
}

test('markup is shown as plain text', once, async ({ page }) => {
  await page.goto(link({ n: '<img src=x onerror=alert(1)>', m: '<b>not bold</b>' }));
  await blowAll(page);
  await expectWish(page, '<b>not bold</b>');
  await expect(page.locator('img[src=x], #text b')).toHaveCount(0);
});

test('it waits for its time with the message nowhere on the page, then lights up in place', async ({ page }) => {
  const due = Date.UTC(2027, 1, 13, 17);
  await page.clock.install({ time: new Date(due - 10_000) });
  await page.clock.pauseAt(new Date(due - 5000));
  await page.goto(link({ o: due / 1000 }));
  await expect(page.locator('.countdown')).toBeVisible();
  await expect(candles(page).filter({ visible: true })).toHaveCount(0);
  expect(await page.locator('body').textContent()).not.toContain('Cảm ơn vì');
  await shake(page);
  await expect(page.locator('.countdown .note-line')).toHaveText('Not yet! It stays wrapped until then.');
  await page.clock.runFor(6000);
  await expect(page.locator('.countdown')).toHaveCount(0);
  await expect(page.locator('.hint')).toHaveText('Tap each candle to blow it out');
  await lettered(page);
  for (const candle of await candles(page).all()) await candle.click();
  await page.clock.runFor(2000);
  await expectWish(page);
});

const sent = (url) => JSON.parse(Buffer.from(url.split('#')[1].split('/')[2], 'base64url'));

for (const cake of Object.keys(cakes)) {
  test(`a ${cake} cake is chosen, previewed, linked and sent back`, async ({ page, hasTouch }) => {
    const press = (locator) => (hasTouch ? locator.tap() : locator.click());
    await beforeTet(page);
    await page.goto('./#new/birthday-cake');
    await expect(page.locator('input[name=cake][value=strawberry]')).toBeChecked();
    await fillForm(page, letter);
    await press(page.locator(`.choice:has(input[value=${cake}])`));
    await expect(page.locator('html')).toHaveAttribute('data-theme', `cake-${cake}`);

    // The draft keeps the cake.
    await page.reload();
    await expect(page.locator(`input[name=cake][value=${cake}]`)).toBeChecked();
    await expect(page.locator('input[name=gift][value=birthday-cake]')).toBeChecked();

    await press(page.locator('button[type=submit]'));
    const frame = page.frameLocator('#preview iframe');
    for (let i = 0; i < cakes[cake]; i++) await press(frame.locator('.hit-candle').nth(i));
    await expect(frame.locator('#text')).toHaveText(message);
    await press(page.locator('#confirm'));
    const url = await page.locator('#link').inputValue();
    expect(url).toContain('#1/birthday-cake/');
    // The default cake is not written.
    expect(sent(url)).toEqual({ ...cakeData(cake), ...letter });

    await page.goto(url);
    await blowAll(page);
    await page.getByRole('link', { name: 'Send one back' }).click();
    await expect(page.locator('input[name=gift][value=birthday-cake]')).toBeChecked();
    await expect(page.locator('#message')).toHaveValue('');
  });
}

for (const lang of ['en', 'vi']) {
  test(`the birthday cake form is translated, readable and fits (${lang})`, async ({ page }, testInfo) => {
    await beforeTet(page);
    await speak(page, lang);
    await page.goto('./#new/birthday-cake');
    await expect(page.locator('h1')).toHaveText(lang === 'vi' ? 'Gửi một chiếc bánh sinh nhật' : 'Send a birthday cake');
    await page.locator('.suggest summary').click();
    await pictures(page);
    await settled(page);
    expect((await lowContrast(page)).failures).toEqual([]);
    expect(await noOverflow(page)).toBe(0);
    await page.screenshot({ path: `screenshots/birthday-cake/${testInfo.project.name}-form-${lang}-full.png`, fullPage: true });
    // Four gifts make two even rows on a phone, and one row where there is room.
    const rows = await page.locator('#gifts .choice').evaluateAll((tiles) => new Set(tiles.map((tile) => Math.round(tile.getBoundingClientRect().top))).size);
    expect(rows).toBe(page.viewportSize().width < 544 ? 2 : 1);
  });
}
