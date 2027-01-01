import { expect, test } from '@playwright/test';
import { beforeTet, fillForm, hashFor, lettered, lowContrast, once, pictures, settled } from './helpers.js';

// Invented people only.
const message = 'Chúc mừng ngày kỷ niệm!\nCảm ơn vì những buổi sáng bình thường mà ngọt ngào — ạ ặ ữ ỹ ợ ễ. Here is to many more of them.';
const letter = { n: 'Bé Thử Nghiệm', m: message };
const link = (data = {}) => `./${hashFor({ ...letter, ...data }, 'chocolate-box')}`;
const boxes = { blossom: 7, midnight: 9, sunny: 8 };

const stage = (page) => page.locator('.box-stage');
const state = (page, value) => expect(stage(page)).toHaveAttribute('data-state', value);
const ribbon = (page) => page.locator('.hit-ribbon');
const lid = (page) => page.locator('.hit-lid');
const chocolates = (page) => page.locator('.hit-treat');
const text = (page) => page.locator('#text').textContent();
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const speak = (page, lang) => page.addInitScript((code) => localStorage.setItem('tap-to-unwrap:lang', code), lang);

async function openBox(page) {
  await ribbon(page).click();
  await lid(page).click();
  await state(page, 'tasting');
}
async function expectWhole(page, whole = message) {
  await state(page, 'open');
  await expect(page.locator('#text')).toBeVisible();
  expect(await text(page)).toBe(whole);
  await expect(page.locator('.send-back')).toBeVisible();
}
// Takes hold of the bow and draws it down, and can stop before letting go.
async function pull(page, distance, { release = true } = {}) {
  const box = await ribbon(page).boundingBox();
  const [x, y] = [box.x + box.width * 0.65, box.y + box.height * 0.65];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + distance, { steps: 8 });
  // A held pause, so letting go is a release and not a flick.
  await page.waitForTimeout(150);
  await page.mouse.move(x, y + distance + 1);
  if (release) await page.mouse.up();
}
const boxHeight = async (page) => (await page.locator('.box').boundingBox()).height;

for (const [box, lang] of [['blossom', 'vi'], ['midnight', 'en'], ['sunny', 'vi']]) {
  test(`every state of the ${box} box, in ${lang}`, async ({ page }, testInfo) => {
    const shot = (name) => page.screenshot({ path: `screenshots/chocolate-box/${testInfo.project.name}-${box}-${name}.png` });
    const passes = async () => {
      expect((await lowContrast(page)).failures).toEqual([]);
      expect(await noOverflow(page)).toBe(0);
    };
    await speak(page, lang);
    await page.goto(link(box === 'blossom' ? {} : { b: box }));
    await pictures(page);
    await state(page, 'closed');
    await expect(page.locator('html')).toHaveAttribute('data-theme', `box-${box}`);
    await expect(page.locator('.box-stage h1')).toContainText(lang === 'vi' ? 'Quà dành cho' : 'A gift for');
    // The message is nowhere on the page yet.
    expect(await page.locator('body').textContent()).not.toContain('Chúc mừng ngày');
    await passes();
    await shot('1-shut');

    await pull(page, (await boxHeight(page)) * 0.06, { release: false });
    await shot('2-untying');
    await page.mouse.up();
    await pull(page, (await boxHeight(page)) * 0.25);
    await state(page, 'untied');
    await passes();

    await lid(page).click();
    await state(page, 'tasting');
    await expect(chocolates(page)).toHaveCount(boxes[box]);
    for (const hit of await chocolates(page).all()) {
      const size = await hit.boundingBox();
      expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(44);
    }
    // Nothing lies over a chocolate but its own button.
    for (let i = 0; i < boxes[box]; i++) {
      expect(await chocolates(page).nth(i).evaluate((button) => {
        const { x, y, width, height } = button.getBoundingClientRect();
        return document.elementFromPoint(x + width / 2, y + height / 2) === button;
      })).toBe(true);
    }
    await passes();
    await shot('3-open');

    const seen = [];
    for (const i of [0, 3, 4]) {
      await chocolates(page).nth(i).click();
      await expect(chocolates(page).nth(i)).toBeDisabled();
      await expect(page.locator(`.piece[data-piece=treat-${i}]`)).toHaveCSS('opacity', '0');
      await expect(page.locator(`.piece[data-piece=crumbs-${i}]`)).toHaveCSS('opacity', '1');
      const now = await text(page);
      expect(message.startsWith(now)).toBe(true);
      expect(now.length).toBeGreaterThan(seen.at(-1)?.length ?? 0);
      // Only whole words.
      expect(message.slice(now.length)).toMatch(/^(\s|$)/);
      seen.push(now);
    }
    await settled(page);
    await expect(page.locator('#text .new')).toBeInViewport();
    await expect(page.locator('.read-all')).toBeInViewport({ ratio: 1 });
    await passes();
    await shot('4-part-way');

    await page.locator('.read-all').click();
    await expectWhole(page);
    await settled(page);
    await expect(page.locator('#text')).toBeInViewport();
    expect(await page.locator('.slip').evaluate((slip) => slip.scrollHeight - slip.clientHeight)).toBeLessThanOrEqual(1);
    await passes();
    await shot('5-whole');
  });
}

for (const [box, count] of Object.entries(boxes)) {
  test(`the last of the words comes with the last of the ${count} chocolates in the ${box} box`, once, async ({ page }) => {
    await page.goto(link(box === 'blossom' ? {} : { b: box }));
    await openBox(page);
    for (let i = 0; i < count; i++) {
      await state(page, 'tasting');
      await chocolates(page).nth(i).click();
    }
    await expectWhole(page);
  });
}

test('one word comes out with the first chocolate', async ({ page }) => {
  await page.goto(link({ m: 'Yêu!' }));
  await openBox(page);
  await chocolates(page).nth(2).click();
  await expectWhole(page, 'Yêu!');
});

test('three words take three chocolates', once, async ({ page }) => {
  await page.goto(link({ m: 'one two three' }));
  await openBox(page);
  for (const [i, shown] of [[0, 'one'], [1, 'one two']]) {
    await chocolates(page).nth(i).click();
    expect(await text(page)).toBe(shown);
  }
  await chocolates(page).nth(2).click();
  await expectWhole(page, 'one two three');
});

for (const [name, long] of [
  ['many lines', Array.from({ length: 30 }, (_, i) => `dòng ${i + 1}`).join('\n').slice(0, 300)],
  ['one long word', 'W'.repeat(300)],
]) {
  test(`the longest message, ${name}, reads well part-way and whole`, async ({ page }) => {
    await page.goto(link({ m: long }));
    await openBox(page);
    await chocolates(page).nth(0).click();
    expect(await noOverflow(page)).toBe(0);
    // One word alone is out with the first chocolate.
    if (/\s/.test(long)) await page.locator('.read-all').click();
    await expectWhole(page, long);
    expect(await noOverflow(page)).toBe(0);
  });
}

test('tapping does every step', async ({ page, hasTouch }) => {
  await page.goto(link({ m: 'hai từ' }));
  const press = (locator) => (hasTouch ? locator.tap() : locator.click());
  await page.locator('.hit-body').click({ position: { x: 5, y: 5 } });
  await expect(page.locator('.hint')).toHaveText('Now pull the ribbon down');
  await press(ribbon(page));
  await press(lid(page));
  await state(page, 'tasting');
  await press(chocolates(page).nth(1));
  await press(chocolates(page).nth(3));
  await expectWhole(page, 'hai từ');
});

for (const key of ['Enter', 'Space']) {
  test(`the ${key} key does every step, focus follows and each part is announced`, async ({ page }) => {
    await page.goto(link({ m: 'one two three' }));
    await ribbon(page).focus();
    await page.keyboard.press(key);
    await expect(lid(page)).toBeFocused();
    await page.keyboard.press(key);
    await expect(chocolates(page).nth(0)).toBeFocused();
    await expect(chocolates(page).nth(0)).toHaveAttribute('aria-label', 'Chocolate 1 of 7');
    await page.keyboard.press(key);
    await expect(page.locator('.tasted')).toHaveText('one');
    await expect(chocolates(page).nth(0)).toHaveAttribute('aria-label', 'Chocolate 1 of 7, taken');
    await expect(chocolates(page).nth(1)).toBeFocused();
    await page.keyboard.press(key);
    await expect(page.locator('.tasted')).toHaveText('two');
    await page.keyboard.press(key);
    await expectWhole(page, 'one two three');
    await expect(page.locator('.slip')).toBeFocused();
  });
}

test('the ribbon and the lid follow the finger, and spring back if let go early', async ({ page }) => {
  await page.goto(link());
  await lettered(page);
  const height = await boxHeight(page);
  const loop = page.locator('.piece[data-piece=loop-right]');
  const width = async () => (await loop.boundingBox()).width;
  const tied = await width();
  await pull(page, height * 0.08, { release: false });
  // The pulled loop is drawn in through the knot.
  expect(await width()).toBeLessThan(tied * 0.85);
  await page.mouse.up();
  await expect.poll(width).toBeCloseTo(tied, 0);
  await state(page, 'closed');

  await ribbon(page).click();
  await state(page, 'untied');
  const box = await lid(page).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8 - height * 0.05, { steps: 6 });
  await page.waitForTimeout(150);
  await expect.poll(() => page.locator('.box-lid').evaluate((element) => element.style.transform)).not.toContain('scaleY(1)');
  await page.mouse.up();
  await expect.poll(() => page.locator('.box-lid').evaluate((element) => element.style.transform)).toContain('scaleY(1)');
  await state(page, 'untied');
});

test('a real touch pull unties the ribbon and a swipe lifts the lid, without scrolling', async ({ page, browserName, hasTouch }) => {
  test.skip(browserName !== 'chromium' || !hasTouch, 'touch gestures can only be synthesised in Chromium');
  await page.goto(link());
  await lettered(page);
  const session = await page.context().newCDPSession(page);
  const swipe = async (locator, distance) => {
    const box = await locator.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const touch = (type, at) => session.send('Input.dispatchTouchEvent', { type, touchPoints: at === undefined ? [] : [{ x, y: at }] });
    await touch('touchStart', y);
    for (let i = 1; i <= 10; i++) await touch('touchMove', y + (distance * i) / 10);
    await touch('touchEnd');
  };
  const height = await boxHeight(page);
  await swipe(ribbon(page), height * 0.2);
  await state(page, 'untied');
  await swipe(lid(page), -height * 0.25);
  await state(page, 'tasting');
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the states cross-fade and nothing moves', async ({ page }) => {
    await page.goto(link());
    const moving = () =>
      page.evaluate(() =>
        document.getAnimations().filter((animation) => animation.effect.getKeyframes().some((k, i, all) => k.transform !== all[0].transform)).length,
      );
    await page.locator('.hit-body').click({ position: { x: 5, y: 5 } });
    expect(await moving()).toBe(0);
    await ribbon(page).click();
    await state(page, 'untied');
    expect(await moving()).toBe(0);
    await lid(page).click();
    await state(page, 'tasting');
    await expect(page.locator('.picture-stack.before')).toHaveCount(0);
    await chocolates(page).nth(0).click();
    expect(await moving()).toBe(0);
    await page.locator('.read-all').click();
    await expectWhole(page);
    expect(await moving()).toBe(0);
  });
});

test('only the chosen box is downloaded', async ({ page }) => {
  const requested = [];
  page.on('request', (request) => requested.push(new URL(request.url()).pathname.split('/').pop()));
  await page.goto(link({ b: 'midnight' }), { waitUntil: 'networkidle' });
  const art = requested.filter((name) => name.endsWith('.webp')).map((name) => name.replace(/-[\w-]{8}(?=\.)/, ''));
  expect([...new Set(art)].sort()).toEqual(['midnight-lid.webp', 'midnight-lining.webp', 'midnight-pieces.webp', 'midnight-tray.webp', 'strokes.webp']);
});

for (const [label, data] of Object.entries({
  'unknown box': { b: 'gold' },
  'box that is a path': { b: '../blossom' },
  'box that every object has': { b: 'toString' },
  'no message': { m: undefined },
  'message too long': { m: 'a'.repeat(301) },
  'name too long': { n: 'a'.repeat(41) },
})) {
  test(`a broken chocolate box link gets the friendly page: ${label}`, once, async ({ page }) => {
    await page.goto(link(data));
    await expect(page.locator('.broken')).toBeVisible();
  });
}

test('markup is shown as plain text', once, async ({ page }) => {
  await page.goto(link({ n: '<img src=x onerror=alert(1)>', m: '<b>not bold</b>' }));
  await openBox(page);
  await page.locator('.read-all').click();
  await expectWhole(page, '<b>not bold</b>');
  await expect(page.locator('img[src=x], #text b')).toHaveCount(0);
});

test('it waits for its time with the message nowhere on the page, then opens in place', async ({ page }) => {
  const due = Date.UTC(2027, 1, 13, 17);
  await page.clock.install({ time: new Date(due - 10_000) });
  await page.clock.pauseAt(new Date(due - 5000));
  await page.goto(link({ o: due / 1000 }));
  await expect(page.locator('.countdown')).toBeVisible();
  await expect(page.locator('.hit-ribbon, .hit-lid, .hit-treat, .read-all').filter({ visible: true })).toHaveCount(0);
  expect(await page.locator('body').textContent()).not.toContain('Chúc mừng ngày');
  await page.locator('.hit-body').click({ position: { x: 5, y: 5 } });
  await expect(page.locator('.countdown .note-line')).toHaveText('Not yet! It stays wrapped until then.');
  await page.clock.runFor(6000);
  await expect(page.locator('.countdown')).toHaveCount(0);
  await expect(page.locator('.hint')).toHaveText('Pull the ribbon down');
  await ribbon(page).click();
  await page.clock.runFor(2000);
  await state(page, 'untied');
});

const data = (url) => JSON.parse(Buffer.from(url.split('#')[1].split('/')[2], 'base64url'));

for (const box of Object.keys(boxes)) {
  test(`a ${box} box is chosen, previewed, linked and sent back`, async ({ page, hasTouch }) => {
    const press = (locator) => (hasTouch ? locator.tap() : locator.click());
    await beforeTet(page);
    await page.goto('./#new/chocolate-box');
    await expect(page.locator('input[name=box][value=blossom]')).toBeChecked();
    await fillForm(page, letter);
    await press(page.locator(`.choice:has(input[value=${box}])`));
    await expect(page.locator('html')).toHaveAttribute('data-theme', `box-${box}`);

    // The draft keeps the box.
    await page.reload();
    await expect(page.locator(`input[name=box][value=${box}]`)).toBeChecked();
    await expect(page.locator('input[name=gift][value=chocolate-box]')).toBeChecked();

    await press(page.locator('button[type=submit]'));
    const frame = page.frameLocator('#preview iframe');
    await press(frame.locator('.hit-ribbon'));
    await press(frame.locator('.hit-lid'));
    await press(frame.locator('.read-all'));
    await expect(frame.locator('#text')).toHaveText(message);
    await press(page.locator('#confirm'));
    const url = await page.locator('#link').inputValue();
    expect(url).toContain('#1/chocolate-box/');
    // The default box is not written.
    expect(data(url)).toEqual({ ...(box !== 'blossom' && { b: box }), ...letter });

    await page.goto(url);
    await openBox(page);
    await page.locator('.read-all').click();
    await page.getByRole('link', { name: 'Send one back' }).click();
    await expect(page.locator('input[name=gift][value=chocolate-box]')).toBeChecked();
    await expect(page.locator('#message')).toHaveValue('');
  });
}

for (const lang of ['en', 'vi']) {
  test(`the chocolate box form is translated, readable and fits (${lang})`, async ({ page }, testInfo) => {
    await beforeTet(page);
    await speak(page, lang);
    await page.goto('./#new/chocolate-box');
    await expect(page.locator('h1')).toHaveText(lang === 'vi' ? 'Gửi một hộp sô-cô-la' : 'Send a box of chocolates');
    await page.locator('.suggest summary').click();
    await pictures(page);
    await settled(page);
    expect((await lowContrast(page)).failures).toEqual([]);
    expect(await noOverflow(page)).toBe(0);
    await page.screenshot({ path: `screenshots/chocolate-box/${testInfo.project.name}-form-${lang}-full.png`, fullPage: true });
    await page.locator('#gifts').evaluate((element) => element.scrollIntoView());
    await page.evaluate(() => scrollBy(0, -110));
    await page.screenshot({ path: `screenshots/chocolate-box/${testInfo.project.name}-form-${lang}.png` });
  });
}
