import { expect, test } from '@playwright/test';
import { beforeTet, carried, fillForm, hashFor, lettered, lowContrast, moving, once, pictures, scrollStill, sentData, settled, stickers } from './helpers.js';
import { cut } from '../../src/gifts/flowers/cut.js';

// Invented people only.
const message = 'Hoa này hái riêng cho em!\nCảm ơn vì những buổi sáng bình thường mà ngọt ngào — ạ ặ ữ ỹ.';
const longest = 'Chúc mừng ngày của em! Cảm ơn em vì những bữa cơm nóng, những lần chờ cửa và những câu chuyện kể mãi không hết. Mong năm nay em có thật nhiều buổi sáng thong thả, bánh mì ngon, người tử tế và những con đường rợp bóng cây. Đồ nặng cứ để anh xách. Thương em nhiều hơn mọi lời anh viết được trong nón này đó!'.slice(0, 300);
const letter = { n: 'Bé Thử Nghiệm', m: message };
const link = (data = {}) => `./${hashFor({ w: 'hat', ...letter, ...data }, 'flowers')}`;

const state = (page, value) => expect(page.locator('.flower-stage')).toHaveAttribute('data-state', value);
const hat = (page) => page.locator('.hit-hat');
const slip = (page) => page.locator('.verse-slip');
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const speak = (page, lang) => page.addInitScript((code) => localStorage.setItem('tap-to-unwrap:lang', code), lang);
// How tightly the hat holds the flowers: 1 when it is down.
const pressed = (page) => page.locator('.bunch').evaluate((bunch) => Number(bunch.style.getPropertyValue('--pressed')));
// A press on the flowers below the hat.
const shake = async (page) => {
  const body = page.locator('.hit-body');
  const { width, height } = await body.boundingBox();
  await body.click({ position: { x: width / 2, y: height - 10 } });
};
async function expectLetter(page, whole = message) {
  await state(page, 'open');
  await expect(page.locator('.verse .message')).toBeVisible();
  expect(await page.locator('#text').textContent()).toBe(whole);
  await expect(page.locator('.send-back')).toBeVisible();
}
// Whether the words keep inside the hat's opening, which is round: every corner of every line.
const inside = (page) =>
  page.evaluate(() => {
    const box = document.querySelector('.hat-open').getBoundingClientRect();
    const words = document.createRange();
    words.selectNodeContents(document.querySelector('.verse .message'));
    return [...words.getClientRects()].every(({ left, right, top, bottom }) =>
      [left, right].every((x) => [top, bottom].every((y) => ((x - box.x) / box.width - 0.5) ** 2 / 0.4625 ** 2 + ((y - box.y) / box.height - 0.5925) ** 2 / 0.36 ** 2 < 1)),
    );
  });

for (const [flowers, lang] of [[undefined, 'vi'], ['lotus', 'en'], ['sunflower.lily.hydrangea', 'vi']]) {
  test(`every state of ${flowers ?? 'the default flowers'} under a hat, in ${lang}`, async ({ page }, testInfo) => {
    const shot = (name) => page.screenshot({ path: `screenshots/hat/${testInfo.project.name}-${flowers ?? 'default'}-${name}.png` });
    const passes = async () => {
      expect((await lowContrast(page)).failures).toEqual([]);
      expect(await noOverflow(page)).toBe(0);
    };
    await speak(page, lang);
    await page.goto(link({ f: flowers }));
    await pictures(page);
    await state(page, 'closed');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'flowers-hat');
    await expect(page.locator('.hint')).toHaveText(lang === 'vi' ? 'Nhấc nón lên nhé' : 'Lift the hat');
    // The message is nowhere on the page yet.
    expect(await page.locator('body').textContent()).not.toContain('Cảm ơn vì');
    await passes();
    await shot('1-shut');
    await hat(page).click();
    await expectLetter(page);
    await settled(page);
    await passes();
    await expect(page.locator('.lying .flower')).toHaveCount(13);
    await expect(slip(page)).toBeHidden();
    await shot('2-open');
  });
}

// Drags the hat up by a part of the bouquet's height.
async function pull(page, part, { release = true } = {}) {
  const box = await hat(page).boundingBox();
  const { height } = await page.locator('.bouquet').boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - part * height, { steps: 8 });
  if (release) {
    // Held still first, so that it is no flick.
    await page.waitForTimeout(60);
    await page.mouse.move(x, y - part * height);
    await page.mouse.up();
  }
}

test('the hat follows the finger, settles back if let go early and comes off if lifted far enough', async ({ page }) => {
  await page.goto(link());
  await pictures(page);
  const top = async () => (await page.locator('.hat').boundingBox()).y;
  const down = await top();
  await pull(page, 0.07);
  await expect.poll(() => pressed(page)).toBe(1);
  await state(page, 'closed');
  // The wrong way does nothing.
  await pull(page, -0.2);
  await state(page, 'closed');
  expect(await pressed(page)).toBe(1);

  await pull(page, 0.2, { release: false });
  expect(await pressed(page)).toBeLessThan(0.5);
  expect(await top()).toBeLessThan(down - 20);
  await page.mouse.up();
  await expectLetter(page);
});

test('a swipe of a finger lifts it', async ({ page, hasTouch, browserName }) => {
  test.skip(!hasTouch || browserName !== 'chromium', 'needs real touches, which only Chromium lets a test make');
  await page.goto(link());
  await pictures(page);
  const client = await page.context().newCDPSession(page);
  const box = await hat(page).boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 8; i++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 16 * i }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expectLetter(page);
});

test('a tap shakes the flowers, and a tap on the hat lifts it', async ({ page, hasTouch }) => {
  await page.goto(link({ m: 'hai từ' }));
  await shake(page);
  await expect(page.locator('.hint')).toHaveText('Now lift the hat off');
  await (hasTouch ? hat(page).tap() : hat(page).click());
  await expectLetter(page, 'hai từ');
});

for (const key of ['Enter', 'Space']) {
  test(`the ${key} key lifts the hat, focus follows and the flowers are named`, async ({ page }) => {
    await page.goto(link({ f: 'lily.rose' }));
    await expect(page.locator('.hit-body')).toHaveAttribute('aria-label', 'Flowers under a conical hat. Press to shake them.');
    await expect(hat(page)).toHaveAttribute('aria-label', /^The hat\./);
    await hat(page).focus();
    await page.keyboard.press(key);
    await expectLetter(page);
    await expect(page.locator('.poem-hat')).toBeFocused();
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
    await pull(page, 0.25);
    await expectLetter(page);
    expect(await moving(page)).toEqual([]);
    await page.reload();
    await hat(page).click();
    await expectLetter(page);
  });
});

for (const [name, text] of [
  ['the longest message', longest],
  ['many lines', Array.from({ length: 34 }, (_, i) => `dòng ${i + 1}`).join('\n').slice(0, 300)],
  ['one long word', 'W'.repeat(300)],
]) {
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    test(`${name}: what does not fit in the hat is on the slip, at ${width} x ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(link({ m: text }));
      await hat(page).click();
      await expectLetter(page, text);
      await lettered(page);
      await settled(page);
      await scrollStill(page);
      expect(await noOverflow(page)).toBe(0);
      expect(await inside(page)).toBe(true);
      await expect(page.locator('.hat-open')).toBeInViewport({ ratio: 0.9 });
      await expect(slip(page)).toBeVisible();
      const spills = await slip(page).evaluate((element) => {
        const words = document.createRange();
        words.selectNodeContents(element);
        const [outer, inner] = [element, words].map((each) => each.getBoundingClientRect());
        return inner.left < outer.left + 8 || inner.right > outer.right - 8 || inner.bottom > outer.bottom - 8;
      });
      expect(spills).toBe(false);
      // The flowers lie on its edge and not on its words.
      const covered = await page.evaluate(() => {
        const words = document.createRange();
        words.selectNodeContents(document.querySelector('.verse-slip'));
        const lowest = words.getBoundingClientRect().bottom;
        return [...document.querySelectorAll('.lying .flower')].some((flower) => flower.getBoundingClientRect().top < lowest - 4);
      });
      expect(covered).toBe(false);
      expect((await lowContrast(page)).failures).toEqual([]);
      await page.locator('.send-back').scrollIntoViewIfNeeded();
      await expect(page.locator('.send-back')).toBeInViewport({ ratio: 1 });
    });
  }
}

test('the words are laid out again when the phone is turned', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(link({ m: longest }));
  await hat(page).click();
  await expectLetter(page, longest);
  const first = () => page.locator('.verse .message').textContent();
  await lettered(page);
  const narrow = await first();
  await page.setViewportSize({ width: 1000, height: 900 });
  await expect.poll(first).not.toBe(narrow);
  expect(await inside(page)).toBe(true);
  expect(await page.locator('#text').textContent()).toBe(longest);
});

test('a message is cut where a reader would pause, and never loses a letter', once, () => {
  const room = (letters) => (text) => text.length <= letters;
  const cases = [
    ['Một câu ngắn. Rồi một câu dài hơn ở phía sau.', 20, ['Một câu ngắn.', ' ', 'Rồi một câu dài hơn ở phía sau.']],
    ['Dòng một\n\nDòng hai dài hơn nhiều lắm', 14, ['Dòng một', '\n\n', 'Dòng hai dài hơn nhiều lắm']],
    ['Bánh mì ngon, người tử tế và nắng', 18, ['Bánh mì ngon,', ' ', 'người tử tế và nắng']],
    ['không có dấu nghỉ nào ở trong câu này', 12, ['không có dấu', ' ', 'nghỉ nào ở trong câu này']],
    // A last word alone is not left for the slip.
    ['không có dấu nghỉ nào ở trong câu', 30, ['không có dấu', ' ', 'nghỉ nào ở trong câu']],
    ['W'.repeat(40), 15, ['W'.repeat(15), '', 'W'.repeat(25)]],
  ];
  for (const [text, letters, parts] of cases) expect(cut(text, room(letters))).toEqual(parts);
  // An emoji made of several characters stays whole.
  const family = '👩‍👩‍👧'.repeat(10);
  const [head, , rest] = cut(family, room(20));
  expect(head.length % '👩‍👩‍👧'.length).toBe(0);
  expect(head + rest).toBe(family);
});

for (const flowers of ['hydrangea', 'sunflower.daisy.rose']) {
  test(`only the hat and the chosen flowers are downloaded: ${flowers}`, once, async ({ page }) => {
    const requested = [];
    let bytes = 0;
    page.on('response', async (response) => {
      // The room's brush marks are every page's.
      if (!response.url().endsWith('.webp') || response.url().includes('/strokes-')) return;
      requested.push(new URL(response.url()).pathname.split('/').pop().replace(/-[\w-]{8}(?=\.)/, ''));
      bytes += Number(response.headers()['content-length'] ?? 0);
    });
    await page.goto(link({ f: flowers }), { waitUntil: 'networkidle' });
    await hat(page).click();
    await expectLetter(page);
    await page.waitForLoadState('networkidle');
    const art = ['hat-cone', 'hat-inside', 'hat-strap', 'hat-tie', 'hat-under', 'paper-stems', ...flowers.split('.')];
    expect([...new Set(requested)].sort()).toEqual([...art.map((name) => `${name}.webp`), ...stickers].sort());
    // The gift, and the stickers that come once it is open.
    expect(bytes).toBeLessThan((200 + 24) * 1024);
  });
}

test('the letter can be read even if the pictures never come', async ({ page }) => {
  await page.route(/(rose|hat-\w+)-[\w-]{8}\.webp/, (route) => route.abort());
  await page.goto(link({ m: longest }));
  await page.locator('.art-notice .skip').click();
  await expectLetter(page, longest);
  await settled(page);
  await expect(page.locator('.lying')).toBeHidden();
  expect((await lowContrast(page)).failures).toEqual([]);
});

test('markup is shown as plain text', once, async ({ page }) => {
  await page.goto(link({ n: '<img src=x onerror=alert(1)>', m: '<b>not bold</b>' }));
  await hat(page).click();
  await expectLetter(page, '<b>not bold</b>');
  await expect(page.locator('img[src=x], #text b')).toHaveCount(0);
});

test('it waits for its time with the message nowhere on the page, then opens where it stands', async ({ page }) => {
  const due = Date.UTC(2027, 2, 7, 17);
  await page.clock.install({ time: new Date(due - 10_000) });
  await page.clock.pauseAt(new Date(due - 5000));
  await page.goto(link({ o: due / 1000 }));
  await expect(page.locator('.countdown')).toBeVisible();
  await expect(hat(page)).toBeHidden();
  expect(await page.locator('body').textContent()).not.toContain('Cảm ơn vì');
  await shake(page);
  await expect(page.locator('.countdown .note-line')).toHaveText('Not yet! It stays wrapped until then.');
  await state(page, 'closed');
  await page.clock.runFor(6000);
  await expect(page.locator('.countdown')).toHaveCount(0);
  await expect(page.locator('.hint')).toHaveText('Lift the hat');
  await hat(page).click();
  await page.clock.runFor(2000);
  await expectLetter(page);
});

test('the hat is chosen, previewed, kept in the draft, linked and sent back', async ({ page, hasTouch }) => {
  const press = (locator) => (hasTouch ? locator.tap() : locator.click());
  const way = (value) => page.locator(`.choice:has(input[name=way][value=${value}])`);
  await beforeTet(page);
  await page.goto('./#new/flowers');
  // Paper unless the sender chooses; the row for the way is above the flowers.
  await expect(page.locator('input[name=way]:checked')).toHaveValue('paper');
  expect(await page.locator('#choices .choices').evaluateAll((rows) => rows.map((row) => row.dataset.choice))).toEqual(['way', 'flower']);
  await expect(page.locator('#lead')).toContainText('fold the paper back');
  await fillForm(page, letter);
  await press(way('hat'));
  await expect(page.locator('#lead')).toContainText('lift the hat');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'flowers-hat');
  await expect(page.locator('input[name=gift][value=flowers] + .picture img')).toHaveAttribute('src', /hat-thumb/);
  // Trying the other way keeps the flowers.
  await press(page.locator('.choice:has(input[value=lotus])'));
  await press(way('paper'));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'flowers-paper');
  await press(way('hat'));
  await page.reload();
  await expect(page.locator('input[name=way]:checked')).toHaveValue('hat');
  await expect(page.locator('input[name=flower]:checked')).toHaveCount(3);

  await press(page.locator('button[type=submit]'));
  const frame = page.frameLocator('#preview iframe');
  await press(frame.locator('.hit-hat'));
  await expect(frame.locator('#text')).toHaveText(message);
  await press(page.locator('#confirm'));
  const url = await page.locator('#link').inputValue();
  expect(url).toContain('/flowers-hat/#2');
  expect(carried(url).giftId).toBe('flowers');
  expect(sentData(url)).toEqual({ w: 'hat', f: 'rose.lotus.daisy', ...letter });

  await page.goto(url);
  await hat(page).click();
  await page.getByRole('link', { name: 'Send one back' }).click();
  await expect(page.locator('input[name=gift][value=flowers]')).toBeChecked();
  await expect(page.locator('#message')).toHaveValue('');
});

for (const lang of ['en', 'vi']) {
  test(`the form for flowers under a hat is readable and fits (${lang})`, async ({ page }, testInfo) => {
    await beforeTet(page);
    await speak(page, lang);
    await page.goto('./#new/flowers');
    await page.locator('.choice:has(input[value=hat])').click();
    await pictures(page);
    await settled(page);
    await expect(page.locator('#lead')).toContainText(lang === 'vi' ? 'nón bài thơ' : 'poem hat');
    expect((await lowContrast(page)).failures).toEqual([]);
    expect(await noOverflow(page)).toBe(0);
    await page.screenshot({ path: `screenshots/hat/${testInfo.project.name}-form-${lang}-full.png`, fullPage: true });
  });
}
