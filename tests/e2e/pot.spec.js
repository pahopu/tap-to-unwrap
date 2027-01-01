import { expect, test } from '@playwright/test';
import { beforeTet, carried, fillForm, hashFor, lettered, lowContrast, moving, once, pictures, scrollStill, sentData, settled, stickers } from './helpers.js';

// Invented people only.
const message = 'Hoa này hái riêng cho em!\nCảm ơn vì những buổi sáng bình thường mà ngọt ngào — ạ ặ ữ ỹ.';
const longest = 'Chúc mừng ngày của em! Cảm ơn em vì những bữa cơm nóng, những lần chờ cửa và những câu chuyện kể mãi không hết. Mong năm nay em có thật nhiều buổi sáng thong thả, bánh mì ngon, người tử tế và những con đường rợp bóng cây. Đồ nặng cứ để anh xách. Thương em nhiều hơn mọi lời anh viết được trên chậu này đó!'.slice(0, 300);
const letter = { n: 'Bé Thử Nghiệm', m: message };
const link = (data = {}) => `./${hashFor({ w: 'pot', ...letter, ...data }, 'flowers')}`;

const state = (page, value) => expect(page.locator('.flower-stage')).toHaveAttribute('data-state', value);
const can = (page) => page.locator('.hit-can');
const slip = (page) => page.locator('.verse-slip');
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const speak = (page, lang) => page.addInitScript((code) => localStorage.setItem('tap-to-unwrap:lang', code), lang);
// How far each plant is out of the soil, from 0 to 1.
const grown = (page) => page.locator('.plant').evaluateAll((plants) => plants.map((plant) => Number(plant.style.getPropertyValue('--up'))));
const sum = (all) => all.reduce((a, b) => a + b);
// A press on the pot.
const shake = async (page) => {
  const body = page.locator('.hit-body');
  const { width, height } = await body.boundingBox();
  await body.click({ position: { x: width / 2, y: height - 10 } });
};
async function expectLetter(page, whole = message) {
  await expect(page.locator('.flower-stage')).toHaveAttribute('data-state', 'open', { timeout: 15_000 });
  await expect(page.locator('.verse .message')).toBeVisible();
  expect(await page.locator('#text').textContent()).toBe(whole);
  await expect(page.locator('.send-back')).toBeVisible();
}
// Whether the words keep on the plain part of the pot, between its blue lines.
const onPot = (page) =>
  page.evaluate(() => {
    const box = document.querySelector('.pot-open').getBoundingClientRect();
    const words = document.createRange();
    words.selectNodeContents(document.querySelector('.verse .message'));
    return [...words.getClientRects()].every(({ left, right, top, bottom }) => left > box.x + box.width * 0.17 && right < box.x + box.width * 0.83 && top > box.y + box.height * 0.59 && bottom < box.y + box.height * 0.91);
  });

for (const [flowers, lang] of [[undefined, 'vi'], ['lotus', 'en'], ['sunflower.lily.hydrangea', 'vi']]) {
  test(`every state of ${flowers ?? 'the default flowers'} in a pot, in ${lang}`, async ({ page }, testInfo) => {
    const shot = (name) => page.screenshot({ path: `screenshots/pot/${testInfo.project.name}-${flowers ?? 'default'}-${name}.png` });
    const passes = async () => {
      expect((await lowContrast(page)).failures).toEqual([]);
      expect(await noOverflow(page)).toBe(0);
    };
    await speak(page, lang);
    await page.goto(link({ f: flowers }));
    await pictures(page);
    await state(page, 'closed');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'flowers-pot');
    await expect(page.locator('.hint')).toHaveText(lang === 'vi' ? 'Tưới nước cho hoa nhé' : 'Water the flowers');
    // The message is nowhere on the page yet.
    expect(await page.locator('body').textContent()).not.toContain('Cảm ơn vì');
    await passes();
    await shot('1-shut');
    await can(page).click();
    await expectLetter(page);
    await settled(page);
    await passes();
    await expect(page.locator('.lying .plant')).toHaveCount(10);
    await expect(slip(page)).toBeHidden();
    await shot('2-open');
  });
}

// Takes hold of the can and carries it by parts of the pot's width.
async function carry(page, across, down = 0) {
  const box = await can(page).boundingBox();
  const { width } = await page.locator('.bouquet').boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + across * width, y + down * width, { steps: 8 });
}

test('plants grow for as long as the can is over them, the nearest first, and keep what they have grown', async ({ page }) => {
  await page.goto(link());
  await pictures(page);
  const before = await grown(page);
  await carry(page, -0.3);
  await expect.poll(async () => sum(await grown(page)), { intervals: [50] }).toBeGreaterThan(sum(before) + 1.6);
  // Held still, so that it is no flick, and let go before they are all out.
  await page.mouse.up();
  const after = await grown(page);
  await expect(page.locator('.hint')).toHaveText('A little more water');
  await state(page, 'closed');
  // The second plant is under the spout there and the fifth is on the far side.
  expect(after[1] - before[1]).toBeGreaterThan(after[4] - before[4]);
  await expect(page.locator('.water')).toHaveCSS('opacity', '0');
  expect(sum(await grown(page))).toBeGreaterThanOrEqual(sum(after));
  // Once more, for as long as it takes.
  await carry(page, -0.15, -0.05);
  await expectLetter(page);
  await page.mouse.up();
});

test('the water falls behind the flowers, so pale ones stay clear of it', once, async ({ page }) => {
  await page.goto(link({ f: 'lily' }));
  const order = await page.locator('.picture-stack').evaluate((stack) => [...stack.children].map((each) => each.className.split(' ')[0]));
  expect(order.lastIndexOf('water')).toBeLessThan(order.indexOf('plant'));
});

test('a swipe of a finger waters all of it', async ({ page, hasTouch, browserName }) => {
  test.skip(!hasTouch || browserName !== 'chromium', 'needs real touches, which only Chromium lets a test make');
  await page.goto(link());
  await pictures(page);
  const client = await page.context().newCDPSession(page);
  const box = await can(page).boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 8; i++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 16 * i, y: y + 4 * i }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expectLetter(page);
});

test('a tap shakes the pot, and one tap on the can waters it all', async ({ page, hasTouch }) => {
  await page.goto(link({ m: 'hai từ' }));
  await shake(page);
  await expect(page.locator('.hint')).toHaveText('Now water them with the can');
  await (hasTouch ? can(page).tap() : can(page).click());
  await expectLetter(page, 'hai từ');
});

for (const key of ['Enter', 'Space']) {
  test(`the ${key} key waters the pot, focus follows and the flowers are named`, async ({ page }) => {
    await page.goto(link({ f: 'lily.rose' }));
    await expect(page.locator('.hit-body')).toHaveAttribute('aria-label', 'Flowers in bud, in a porcelain pot. Press to shake them.');
    await expect(can(page)).toHaveAttribute('aria-label', /^The watering can\./);
    await can(page).focus();
    await page.keyboard.press(key);
    await expectLetter(page);
    await expect(page.locator('.planted')).toBeFocused();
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
    await carry(page, -0.25);
    expect(await moving(page)).toEqual([]);
    await page.mouse.up();
    await expectLetter(page);
    expect(await moving(page)).toEqual([]);
    await page.reload();
    await can(page).click();
    await expectLetter(page);
  });
});

for (const [name, text] of [
  ['the longest message', longest],
  ['many lines', Array.from({ length: 34 }, (_, i) => `dòng ${i + 1}`).join('\n').slice(0, 300)],
  ['one long word', 'W'.repeat(300)],
]) {
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    test(`${name}: what does not fit on the pot is on the slip, at ${width} x ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(link({ m: text }));
      await can(page).click();
      await expectLetter(page, text);
      await lettered(page);
      await settled(page);
      await scrollStill(page);
      expect(await noOverflow(page)).toBe(0);
      expect(await onPot(page)).toBe(true);
      await expect(page.locator('.verse')).toBeInViewport({ ratio: 0.9 });
      await expect(slip(page)).toBeVisible();
      const spills = await slip(page).evaluate((element) => {
        const words = document.createRange();
        words.selectNodeContents(element);
        const [outer, inner] = [element, words].map((each) => each.getBoundingClientRect());
        return inner.left < outer.left + 8 || inner.right > outer.right - 8 || inner.bottom > outer.bottom - 8;
      });
      expect(spills).toBe(false);
      expect((await lowContrast(page)).failures).toEqual([]);
      await page.locator('.send-back').scrollIntoViewIfNeeded();
      await expect(page.locator('.send-back')).toBeInViewport({ ratio: 1 });
    });
  }
}

test('the words are laid out again when the phone is turned', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(link({ m: longest }));
  await can(page).click();
  await expectLetter(page, longest);
  const first = () => page.locator('.verse .message').textContent();
  await lettered(page);
  const narrow = await first();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(first).not.toBe(narrow);
  expect(await onPot(page)).toBe(true);
  expect(await page.locator('#text').textContent()).toBe(longest);
});

for (const flowers of ['hydrangea', 'sunflower.daisy.rose']) {
  test(`only the pot and the chosen flowers are downloaded: ${flowers}`, once, async ({ page }) => {
    const requested = [];
    let bytes = 0;
    page.on('response', async (response) => {
      // The room's brush marks are every page's.
      if (!response.url().endsWith('.webp') || response.url().includes('/strokes-')) return;
      requested.push(new URL(response.url()).pathname.split('/').pop().replace(/-[\w-]{8}(?=\.)/, ''));
      bytes += Number(response.headers()['content-length'] ?? 0);
    });
    await page.goto(link({ f: flowers }), { waitUntil: 'networkidle' });
    await can(page).click();
    await expectLetter(page);
    await page.waitForLoadState('networkidle');
    const art = ['pot-body', 'pot-can', 'pot-leaves', 'pot-stem', ...flowers.split('.')];
    expect([...new Set(requested)].sort()).toEqual([...art.map((name) => `${name}.webp`), ...stickers].sort());
    expect(bytes).toBeLessThan(130 * 1024);
  });
}

test('the letter can be read even if the pictures never come', async ({ page }) => {
  await page.route(/(rose|pot-\w+)-[\w-]{8}\.webp/, (route) => route.abort());
  await page.goto(link({ m: longest }));
  await page.locator('.art-notice .skip').click();
  await expectLetter(page, longest);
  await settled(page);
  await expect(page.locator('.lying')).toBeHidden();
  expect((await lowContrast(page)).failures).toEqual([]);
});

test('markup is shown as plain text', once, async ({ page }) => {
  await page.goto(link({ n: '<img src=x onerror=alert(1)>', m: '<b>not bold</b>' }));
  await can(page).click();
  await expectLetter(page, '<b>not bold</b>');
  await expect(page.locator('img[src=x], #text b')).toHaveCount(0);
});

test('it waits for its time with the message nowhere on the page, then opens where it stands', async ({ page }) => {
  const due = Date.UTC(2027, 2, 7, 17);
  await page.clock.install({ time: new Date(due - 10_000) });
  await page.clock.pauseAt(new Date(due - 5000));
  await page.goto(link({ o: due / 1000 }));
  await expect(page.locator('.countdown')).toBeVisible();
  await expect(can(page)).toBeHidden();
  expect(await page.locator('body').textContent()).not.toContain('Cảm ơn vì');
  await shake(page);
  await expect(page.locator('.countdown .note-line')).toHaveText('Not yet! It stays wrapped until then.');
  await state(page, 'closed');
  await page.clock.runFor(6000);
  await expect(page.locator('.countdown')).toHaveCount(0);
  await expect(page.locator('.hint')).toHaveText('Water the flowers');
  await can(page).click();
  await page.clock.runFor(6000);
  await expectLetter(page);
});

test('the pot is chosen, previewed, kept in the draft, linked and sent back', async ({ page, hasTouch }) => {
  const press = (locator) => (hasTouch ? locator.tap() : locator.click());
  const way = (value) => page.locator(`.choice:has(input[name=way][value=${value}])`);
  await beforeTet(page);
  await page.goto('./#new/flowers');
  // Paper unless the sender chooses; the row for the way is above the flowers.
  await expect(page.locator('input[name=way]:checked')).toHaveValue('paper');
  expect(await page.locator('#choices .choices').evaluateAll((rows) => rows.map((row) => row.dataset.choice))).toEqual(['way', 'flower']);
  await expect(page.locator('#lead')).toContainText('fold the paper back');
  await fillForm(page, letter);
  await press(way('pot'));
  await expect(page.locator('#lead')).toContainText('water the pot');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'flowers-pot');
  await expect(page.locator('input[name=gift][value=flowers] + .picture img')).toHaveAttribute('src', /pot-thumb/);
  // Trying the other way keeps the flowers.
  await press(page.locator('.choice:has(input[value=lotus])'));
  await press(way('paper'));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'flowers-paper');
  await press(way('pot'));
  await page.reload();
  await expect(page.locator('input[name=way]:checked')).toHaveValue('pot');
  await expect(page.locator('input[name=flower]:checked')).toHaveCount(3);

  await press(page.locator('button[type=submit]'));
  const frame = page.frameLocator('#preview iframe');
  await press(frame.locator('.hit-can'));
  await expect(frame.locator('#text')).toHaveText(message, { timeout: 15_000 });
  await press(page.locator('#confirm'));
  const url = await page.locator('#link').inputValue();
  expect(url).toContain('/flowers-pot/#2');
  expect(carried(url).giftId).toBe('flowers');
  expect(sentData(url)).toEqual({ w: 'pot', f: 'rose.lotus.daisy', ...letter });

  await page.goto(url);
  await can(page).click();
  await page.getByRole('link', { name: 'Send one back' }).click();
  await expect(page.locator('input[name=gift][value=flowers]')).toBeChecked();
  await expect(page.locator('#message')).toHaveValue('');
});

for (const lang of ['en', 'vi']) {
  test(`the form for flowers in a pot is readable and fits (${lang})`, async ({ page }, testInfo) => {
    await beforeTet(page);
    await speak(page, lang);
    await page.goto('./#new/flowers');
    await page.locator('.choice:has(input[value=pot])').click();
    await pictures(page);
    await settled(page);
    await expect(page.locator('#lead')).toContainText(lang === 'vi' ? 'chậu sứ' : 'porcelain');
    expect((await lowContrast(page)).failures).toEqual([]);
    expect(await noOverflow(page)).toBe(0);
    await page.screenshot({ path: `screenshots/pot/${testInfo.project.name}-form-${lang}-full.png`, fullPage: true });
  });
}
