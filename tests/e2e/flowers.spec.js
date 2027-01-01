import { expect, test } from '@playwright/test';
import { beforeTet, carried, fillForm, hashFor, lowContrast, moving, once, pictures, scrollStill, sentData, settled, stickers } from './helpers.js';

// Invented people only.
const message = 'Hoa này hái riêng cho em!\nCảm ơn vì những buổi sáng bình thường mà ngọt ngào — ạ ặ ữ ỹ ợ ễ. Here is to many more of them.';
const letter = { n: 'Bé Thử Nghiệm', m: message };
const link = (data = {}) => `./${hashFor({ ...letter, ...data }, 'flowers')}`;
const all = ['rose', 'lotus', 'sunflower', 'daisy', 'lily', 'hydrangea'];

const stage = (page) => page.locator('.flower-stage');
const state = (page, value) => expect(stage(page)).toHaveAttribute('data-state', value);
const left = (page) => page.locator('.hit-left');
const right = (page) => page.locator('.hit-right');
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const speak = (page, lang) => page.addInitScript((code) => localStorage.setItem('tap-to-unwrap:lang', code), lang);
// A press on the paper beside the sides' own buttons: its foot.
const shake = async (page) => {
  const body = page.locator('.hit-body');
  const { width, height } = await body.boundingBox();
  await body.click({ position: { x: width / 2, y: height - 10 } });
};
async function unfold(page) {
  await left(page).click();
  await state(page, 'half');
  await right(page).click();
}
async function expectLetter(page, whole = message) {
  await state(page, 'open');
  await expect(page.locator('#text')).toBeVisible();
  expect(await page.locator('#text').textContent()).toBe(whole);
  await expect(page.locator('.send-back')).toBeVisible();
}

for (const [flowers, lang] of [[undefined, 'vi'], ['sunflower', 'en'], ['lotus.lily.hydrangea', 'vi']]) {
  test(`every state of a bouquet of ${flowers ?? 'the default flowers'}, in ${lang}`, async ({ page }, testInfo) => {
    const shot = (name) => page.screenshot({ path: `screenshots/flowers/${testInfo.project.name}-${flowers ?? 'default'}-${name}.png` });
    const passes = async () => {
      expect((await lowContrast(page)).failures).toEqual([]);
      expect(await noOverflow(page)).toBe(0);
    };
    await speak(page, lang);
    await page.goto(link({ f: flowers }));
    await pictures(page);
    await state(page, 'closed');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'flowers-paper');
    await expect(page.locator('.flower-stage h1')).toContainText(lang === 'vi' ? 'Hoa dành cho' : 'Flowers for');
    // The message is nowhere on the page yet.
    expect(await page.locator('body').textContent()).not.toContain('Cảm ơn vì');
    await passes();
    await shot('1-shut');

    await left(page).click();
    await state(page, 'half');
    await expect(right(page)).toBeVisible();
    await passes();
    await shot('2-half');

    await right(page).click();
    await expectLetter(page);
    await settled(page);
    await passes();
    await expect(page.locator('.lying .flower')).toHaveCount(13);
    await shot('3-open');
  });
}

// Drags from the middle of a side's button by a part of the bouquet's width.
async function pull(page, button, part, { release = true } = {}) {
  const box = await button.boundingBox();
  const { width } = await page.locator('.bouquet').boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + part * width, y, { steps: 8 });
  if (release) {
    // Held still first, so that it is no flick.
    await page.waitForTimeout(60);
    await page.mouse.move(x + part * width, y);
    await page.mouse.up();
  }
}
const held = (page, side) => page.locator('.bouquet .bunch').evaluate((bunch, side) => Number(bunch.style.getPropertyValue(`--held-${side}`)), side);

test('each side follows the finger, falls back if let go early and folds over if pulled far enough', async ({ page }) => {
  await page.goto(link());
  await pictures(page);
  await pull(page, left(page), -0.12);
  await expect.poll(() => held(page, 'left')).toBe(1);
  await state(page, 'closed');
  // The wrong way does nothing.
  await pull(page, left(page), 0.3);
  await state(page, 'closed');
  expect(await held(page, 'left')).toBe(1);

  await pull(page, left(page), -0.3, { release: false });
  expect(await held(page, 'left')).toBeLessThan(0.7);
  expect(await held(page, 'right')).toBe(1);
  await page.mouse.up();
  await state(page, 'half');
  await expect.poll(() => held(page, 'left')).toBe(0);
  await pull(page, right(page), 0.3);
  await expectLetter(page);
});

test('a swipe of a finger opens it, and up or down still scrolls the page', async ({ page, hasTouch, browserName }) => {
  test.skip(!hasTouch || browserName !== 'chromium', 'needs real touches, which only Chromium lets a test make');
  await page.goto(link());
  await pictures(page);
  await expect(left(page)).toHaveCSS('touch-action', 'pan-y');
  const client = await page.context().newCDPSession(page);
  const swipe = async (button, across) => {
    const box = await button.boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 8; i++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (across * i) / 8, y }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await swipe(left(page), -130);
  await state(page, 'half');
  await swipe(right(page), 130);
  await expectLetter(page);
});

test('tapping does every step', async ({ page, hasTouch }) => {
  await page.goto(link({ m: 'hai từ' }));
  const press = (locator) => (hasTouch ? locator.tap() : locator.click());
  await shake(page);
  await expect(page.locator('.hint')).toHaveText('Now fold the paper back to the left');
  await press(left(page));
  await expect(page.locator('.hint')).toHaveText('Now the other side, to the right');
  await press(right(page));
  await expectLetter(page, 'hai từ');
  await expect(page.locator('#text')).toHaveClass(/short/);
});

for (const key of ['Enter', 'Space']) {
  test(`the ${key} key does every step, focus follows and the flowers are named`, async ({ page }) => {
    await page.goto(link({ f: 'lily.rose' }));
    await expect(page.locator('.hit-body')).toHaveAttribute('aria-label', 'Wrapped flowers. Press to shake them.');
    await expect(left(page)).toHaveAttribute('aria-label', /^Left side of the paper/);
    await left(page).focus();
    await page.keyboard.press(key);
    await expect(right(page)).toBeFocused();
    await expect(right(page)).toHaveAttribute('aria-label', /^Right side of the paper/);
    await page.keyboard.press(key);
    await expectLetter(page);
    await expect(page.locator('.laid-sheet')).toBeFocused();
    await expect(page.getByRole('img', { name: 'A bouquet: Lily, Rose' })).toBeVisible();
    await page.locator('#lang button[lang=vi]').click();
    await expect(page.getByRole('img', { name: 'Loa kèn, Hoa hồng' })).toBeVisible();
  });
}

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing moves, and it opens by a press or a drag', async ({ page }) => {
    await page.goto(link());
    await pictures(page);
    await shake(page);
    expect(await moving(page)).toEqual([]);
    await left(page).click();
    await state(page, 'half');
    expect(await moving(page)).toEqual([]);
    await pull(page, right(page), 0.3);
    await expectLetter(page);
    expect(await moving(page)).toEqual([]);
  });
});

for (const [name, long] of [
  ['many lines', Array.from({ length: 30 }, (_, i) => `dòng ${i + 1}`).join('\n').slice(0, 300)],
  ['one long word', 'W'.repeat(300)],
]) {
  for (const [width, height] of [[320, 568], [844, 390]]) {
    test(`the longest message, ${name}, can all be reached at ${width} x ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(link({ m: long }));
      await unfold(page);
      await expectLetter(page, long);
      await settled(page);
      await scrollStill(page);
      expect(await noOverflow(page)).toBe(0);
      // It opens at the flowers, and the sheet holds all the words.
      await expect(page.locator('.lying')).toBeInViewport({ ratio: 0.9 });
      const spills = await page.locator('.laid-sheet').evaluate((sheet) => {
        const [outer, words] = [sheet, sheet.querySelector('#text')].map((element) => element.getBoundingClientRect());
        return words.left < outer.left + 18 || words.right > outer.right - 18 || words.bottom > outer.bottom - 18 || sheet.scrollHeight - sheet.clientHeight > 1;
      });
      expect(spills).toBe(false);
      await page.locator('.send-back').scrollIntoViewIfNeeded();
      await expect(page.locator('.send-back')).toBeInViewport({ ratio: 1 });
    });
  }
}

for (const flowers of [undefined, 'hydrangea', 'sunflower.lily.lotus']) {
  test(`only the chosen flowers are downloaded: ${flowers ?? 'the default'}`, once, async ({ page }) => {
    const requested = [];
    let bytes = 0;
    page.on('response', async (response) => {
      // The room's brush marks are every page's.
      if (!response.url().endsWith('.webp') || response.url().includes('/strokes-')) return;
      requested.push(new URL(response.url()).pathname.split('/').pop().replace(/-[\w-]{8}(?=\.)/, ''));
      bytes += Number(response.headers()['content-length'] ?? 0);
    });
    await page.goto(link({ f: flowers }), { waitUntil: 'networkidle' });
    await unfold(page);
    await expectLetter(page);
    await page.waitForLoadState('networkidle');
    const paper = ['back', 'folded', 'sheet', 'side', 'stems', 'tie'].map((name) => `paper-${name}.webp`);
    const chosen = (flowers ?? 'rose.daisy').split('.').map((name) => `${name}.webp`);
    expect([...new Set(requested)].sort()).toEqual([...paper, ...chosen, ...stickers].sort());
    expect(bytes).toBeLessThan(200 * 1024);
  });
}

test('the letter can be read even if the pictures never come', async ({ page }) => {
  await page.route(/(rose|paper-\w+)-[\w-]{8}\.webp/, (route) => route.abort());
  await page.goto(link());
  await page.locator('.art-notice .skip').click();
  await expectLetter(page);
  await settled(page);
  await expect(page.locator('.lying')).toBeHidden();
  expect((await lowContrast(page)).failures).toEqual([]);
});

for (const [label, data] of Object.entries({
  'unknown flower': { f: 'tulip' },
  'flower that is a path': { f: '../rose' },
  'flower that every object has': { f: 'toString' },
  'no flowers': { f: '' },
  'flowers as a list': { f: ['rose'] },
  'four flowers': { f: 'rose.lotus.lily.daisy' },
  'the same flower twice': { f: 'rose.rose' },
  'unknown way to give them': { w: 'balloon' },
  'no message': { m: undefined },
  'message too long': { m: 'a'.repeat(301) },
  'name too long': { n: 'a'.repeat(41) },
})) {
  test(`a broken flower link gets the friendly page: ${label}`, once, async ({ page }) => {
    await page.goto(link(data));
    await expect(page.locator('.broken')).toBeVisible();
  });
}

test('markup is shown as plain text', once, async ({ page }) => {
  await page.goto(link({ n: '<img src=x onerror=alert(1)>', m: '<b>not bold</b>' }));
  await unfold(page);
  await expectLetter(page, '<b>not bold</b>');
  await expect(page.locator('img[src=x], #text b')).toHaveCount(0);
});

test('it waits for its time with the message nowhere on the page, then opens where it stands', async ({ page }) => {
  const due = Date.UTC(2027, 1, 13, 17);
  await page.clock.install({ time: new Date(due - 10_000) });
  await page.clock.pauseAt(new Date(due - 5000));
  await page.goto(link({ o: due / 1000 }));
  await expect(page.locator('.countdown')).toBeVisible();
  await expect(left(page)).toBeHidden();
  await expect(right(page)).toBeHidden();
  expect(await page.locator('body').textContent()).not.toContain('Cảm ơn vì');
  await shake(page);
  await expect(page.locator('.countdown .note-line')).toHaveText('Not yet! It stays wrapped until then.');
  await page.clock.runFor(6000);
  await expect(page.locator('.countdown')).toHaveCount(0);
  await expect(page.locator('.hint')).toHaveText('Fold the paper back to the left');
  await left(page).click();
  await page.clock.runFor(2000);
  await right(page).click();
  await page.clock.runFor(2000);
  await expectLetter(page);
});

const ticked = (page) => page.locator('input[name=flower]:checked').evaluateAll((inputs) => inputs.map((input) => input.value));
const tile = (page, flower) => page.locator(`.choice:has(input[value=${flower}])`);

test('one to three flowers can be chosen, and the form says so when that is broken', async ({ page }) => {
  await page.goto('./#new/flowers');
  const note = page.locator('.pick-note');
  await expect(page.locator('input[name=flower]')).toHaveCount(all.length);
  expect(await ticked(page)).toEqual(['rose', 'daisy']);
  await expect(note).toHaveText('One to three kinds.');
  await tile(page, 'lily').click();
  expect(await ticked(page)).toEqual(['rose', 'daisy', 'lily']);
  await tile(page, 'lotus').click();
  expect(await ticked(page)).toEqual(['rose', 'daisy', 'lily']);
  await expect(note).toHaveText('That is three already. Take one out to add another.');
  for (const flower of ['rose', 'daisy']) await tile(page, flower).click();
  await expect(note).toHaveText('One to three kinds.');
  await tile(page, 'lily').click();
  expect(await ticked(page)).toEqual(['lily']);
  await expect(note).toHaveText('A bouquet needs at least one kind.');
  // By keyboard too, and kept while another gift is tried.
  await page.locator('input[value=hydrangea]').focus();
  await page.keyboard.press('Space');
  expect(await ticked(page)).toEqual(['lily', 'hydrangea']);
  await page.locator('.choice:has(input[value=birthday-cake])').click();
  await page.locator('.choice:has(input[value=flowers])').click();
  await expect.poll(() => ticked(page)).toEqual(['lily', 'hydrangea']);
});

for (const flowers of [['rose', 'daisy'], ['lotus'], ['sunflower', 'lily', 'hydrangea']]) {
  test(`a bouquet of ${flowers.join(', ')} is chosen, previewed, linked and sent back`, async ({ page, hasTouch }) => {
    const press = (locator) => (hasTouch ? locator.tap() : locator.click());
    await beforeTet(page);
    await page.goto('./#new/flowers');
    await fillForm(page, letter);
    // Out first, as no more than three fit; but never the last one.
    const [first, ...rest] = flowers;
    if (!(await ticked(page)).includes(first)) await press(tile(page, first));
    for (const flower of ['rose', 'daisy'].filter((each) => !flowers.includes(each))) await press(tile(page, flower));
    for (const flower of rest) if (!(await ticked(page)).includes(flower)) await press(tile(page, flower));
    expect(await ticked(page)).toEqual(flowers);

    // The draft keeps the flowers.
    await page.reload();
    await expect(page.locator('input[name=gift][value=flowers]')).toBeChecked();
    expect(await ticked(page)).toEqual(flowers);

    await press(page.locator('button[type=submit]'));
    const frame = page.frameLocator('#preview iframe');
    await press(frame.locator('.hit-left'));
    await press(frame.locator('.hit-right'));
    await expect(frame.locator('#text')).toHaveText(message);
    await press(page.locator('#confirm'));
    const url = await page.locator('#link').inputValue();
    expect(url).toContain('/flowers/#2');
    // The default flowers are not written, nor is the way they are given.
    expect(carried(url).giftId).toBe('flowers');
    expect(sentData(url)).toEqual({ ...(flowers.join('.') === 'rose.daisy' ? {} : { f: flowers.join('.') }), ...letter });

    await page.goto(url);
    await unfold(page);
    await page.getByRole('link', { name: 'Send one back' }).click();
    await expect(page.locator('input[name=gift][value=flowers]')).toBeChecked();
    await expect(page.locator('#message')).toHaveValue('');
  });
}

for (const lang of ['en', 'vi']) {
  test(`the flower form is translated, readable and fits (${lang})`, async ({ page }, testInfo) => {
    await beforeTet(page);
    await speak(page, lang);
    await page.goto('./#new/flowers');
    await expect(page.locator('h1')).toHaveText(lang === 'vi' ? 'Gửi tặng hoa' : 'Send flowers');
    await page.locator('.suggest summary').click();
    await pictures(page);
    await settled(page);
    expect((await lowContrast(page)).failures).toEqual([]);
    expect(await noOverflow(page)).toBe(0);
    await page.screenshot({ path: `screenshots/flowers/${testInfo.project.name}-form-${lang}-full.png`, fullPage: true });
  });
}
