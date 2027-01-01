import { expect, test } from '@playwright/test';
import { fillForm, hashFor, lettered, lowContrast, moving, once, pictures, sample, settled } from './helpers.js';

// The note a sender may tuck into a lucky envelope beside the letter.
const CREATE = './#new/lucky-envelope';
const wishes = ['smiles', 'peace', 'sleep'];
const promises = ['coffee', 'hug', 'meal'];
const tucks = [...wishes, ...promises];
const red = { z: 'goat', n: sample.n, m: sample.m };
const envelopes = { red, lotus: { e: 'lotus', n: sample.n, m: sample.m }, mai: { e: 'mai', n: sample.n, m: sample.m }, blush: { e: 'blush', n: sample.n, m: sample.m } };
const link = (data) => `./${hashFor(data, 'lucky-envelope')}`;
const data = (url) => JSON.parse(Buffer.from(url.split('#')[1].split('/')[2], 'base64url'));
const press = (locator, touch) => (touch ? locator.tap() : locator.click());
const choose = (page, name, value, touch) => press(page.locator(`.choice:has(input[name=${name}][value=${value}])`), touch);
const picked = (page, name) => page.locator(`input[name=${name}]:checked`);
const state = (page, value) => expect(page.locator('.envelope-stage')).toHaveAttribute('data-state', value);
// Under Reduce motion a copy of the last picture fades away over the new one.
const faded = (page) => expect(page.locator('.picture-stack.before')).toHaveCount(0);
const view = (page) => page.locator('.tuck-view');
const opener = (page) => page.locator('.hit-tuck');

async function goTo(page, address) {
  await page.goto('about:blank');
  await page.goto(address);
  await pictures(page);
}
async function lift(page) {
  await page.locator('.hit-seal').click();
  await state(page, 'lifted');
  await faded(page);
  await expect.poll(() => page.locator('.letter').evaluate((letter) => letter.style.transform)).toBe('translateY(0%)');
}
// The note has come to rest in the opened envelope, 480 units of its own 640 above where it peeked out.
async function read(page) {
  await page.locator('.hit-letter').click();
  await state(page, 'open');
  await faded(page);
  await expect.poll(() => page.locator('.tuck-slot .tuck').evaluate((tuck) => tuck.style.transform)).toBe('translateY(-75%)');
  await settled(page);
}
// Anything of the note, its magnifier included, that lies over the heading, in pixels.
const overHeading = (page) =>
  page.evaluate(() => {
    const words = document.createRange();
    words.selectNodeContents(document.querySelector('.envelope-stage h1'));
    const foot = words.getBoundingClientRect().bottom;
    const tops = [...document.querySelectorAll('.tuck-slot .tuck, .hit-tuck, .hit-tuck span')].filter((each) => each.getClientRects().length).map((each) => each.getBoundingClientRect().top);
    return Math.max(0, foot - Math.min(...tops));
  });

test('New Year suggests a wish, other greetings none, and the sender’s own pick stays', async ({ page, hasTouch }) => {
  await page.goto(CREATE);
  await expect(page.getByRole('group', { name: 'Tuck in a note' }).getByRole('radio')).toHaveCount(7);
  await expect(picked(page, 'tuck')).toHaveValue('smiles');
  await choose(page, 'greeting', 'thanks', hasTouch);
  await expect(picked(page, 'tuck')).toHaveValue('none');
  await choose(page, 'greeting', 'newyear', hasTouch);
  await expect(picked(page, 'tuck')).toHaveValue('smiles');
  await choose(page, 'tuck', 'hug', hasTouch);
  await choose(page, 'envelope', 'blush', hasTouch);
  await expect(picked(page, 'tuck')).toHaveValue('hug');
  // It stays through another gift and a reload, and goes with the rest of a cleared form.
  await choose(page, 'gift', 'snow-globe', hasTouch);
  await choose(page, 'gift', 'lucky-envelope', hasTouch);
  await fillForm(page, sample);
  await page.reload();
  await expect(picked(page, 'tuck')).toHaveValue('hug');
  await press(page.locator('#clear-draft'), hasTouch);
  await expect(picked(page, 'tuck')).toHaveValue('smiles');
  await press(page.locator('#undo-clear'), hasTouch);
  await expect(picked(page, 'tuck')).toHaveValue('hug');
});

test('a link names its note, and names nothing when there is none', once, async ({ page }) => {
  await page.goto(CREATE);
  await fillForm(page, sample);
  for (const [value, expected] of [['meal', { ...red, w: 'meal' }], ['none', red]]) {
    await choose(page, 'tuck', value);
    await page.locator('button[type=submit]').click();
    await page.locator('#confirm').click();
    expect(data(await page.locator('#link').inputValue())).toEqual(expected);
    await page.locator('#edit').click();
  }
});

test('a link with no note, or one this page does not know, opens as it always has', once, async ({ page }) => {
  const requested = [];
  page.on('request', (request) => requested.push(request.url()));
  // The first is written out whole, as the site wrote it before there were notes: {"z":"goat","n":"An","m":"Hi"}
  const old = './#1/lucky-envelope/eyJ6IjoiZ29hdCIsIm4iOiJBbiIsIm0iOiJIaSJ9';
  for (const address of [old, ...['none', 'dragon', '../back', 'constructor', ['hug'], 5, null].map((w) => link({ ...red, w }))]) {
    await goTo(page, address);
    await lift(page);
    await page.locator('.hit-letter').click();
    await state(page, 'open');
    await expect(page.locator('.note .message')).toBeVisible();
    await expect(page.locator('.tuck, .hit-tuck, .tuck-view')).toHaveCount(0);
  }
  expect(requested.filter((url) => url.includes('tuck-'))).toEqual([]);
});

test('only the note that was sent is downloaded', once, async ({ page }) => {
  const requested = [];
  page.on('request', (request) => requested.push(new URL(request.url()).pathname.split('/').pop().replace(/-[\w-]{8}(?=\.)/, '')));
  await page.goto(link({ ...red, w: 'peace' }), { waitUntil: 'networkidle' });
  await lift(page);
  await read(page);
  await opener(page).click();
  await expect(view(page)).toBeVisible();
  expect(requested.filter((name) => name.startsWith('tuck-'))).toEqual(['tuck-peace.webp']);
});

test('the words follow the page’s language while it is open', once, async ({ page }) => {
  await goTo(page, link({ ...red, w: 'sleep' }));
  await expect(opener(page)).toHaveAttribute('aria-label', 'Note tucked in: 1,001 restful nights. Press to enlarge.');
  await page.locator('#lang button[lang=vi]').click();
  await expect(opener(page)).toHaveAttribute('aria-label', 'Tờ kèm theo: 1.001 giấc ngủ ngon. Nhấn để xem lớn.');
  await expect(page.locator('.tuck-slot .tuck p')).toHaveText(['1.001', 'giấc ngủ ngon']);
});

test('a tap enlarges the note and another puts it back', async ({ page, hasTouch }) => {
  await goTo(page, link({ ...red, w: 'coffee' }));
  await expect(opener(page)).toBeHidden();
  await lift(page);
  await expect(opener(page)).toBeHidden();
  await read(page);
  const small = await opener(page).boundingBox();
  expect(Math.min(small.width, small.height)).toBeGreaterThanOrEqual(44);
  for (const target of ['.tuck-view .tuck', '.tuck-view .button']) {
    await press(opener(page), hasTouch);
    await expect(view(page)).toBeVisible();
    await settled(page);
    expect((await view(page).locator('.tuck').boundingBox()).width).toBeGreaterThan(small.width * 2);
    await expect(view(page).locator('.tuck')).toBeInViewport({ ratio: 1 });
    await press(page.locator(target), hasTouch);
    await expect(view(page)).toBeHidden();
  }
});

test('the keyboard enlarges the note and puts it back, and a screen reader is told its name', async ({ page }) => {
  await goTo(page, link({ ...red, w: 'hug' }));
  await lift(page);
  await read(page);
  const button = page.getByRole('button', { name: 'Note tucked in: Promise a hug. Press to enlarge.' });
  for (const key of ['Enter', 'Escape']) {
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Promise a hug' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Put it back' })).toBeFocused();
    await page.keyboard.press(key);
    await expect(view(page)).toBeHidden();
    await expect(button).toBeFocused();
  }
});

test('a note waits with its envelope and comes out once the time has come', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-20T12:00:00+07:00') });
  await page.goto(link({ ...red, w: 'smiles', o: Date.parse('2026-12-20T12:01:00+07:00') / 1000 }));
  await lettered(page);
  await expect(page.locator('.countdown')).toBeVisible();
  await expect(page.locator('.tuck-slot .tuck')).toBeHidden();
  await expect(opener(page)).toBeHidden();
  await page.clock.fastForward('02:00');
  await expect(page.locator('.countdown')).toHaveCount(0);
  await page.locator('.hit-seal').click();
  await page.clock.runFor(2000);
  await state(page, 'lifted');
  await page.locator('.hit-letter').click();
  await page.clock.runFor(2000);
  await state(page, 'open');
  await expect(opener(page)).toBeVisible();
});

// Where everything ends up, and how it reads. Reduce motion goes straight there.
test.describe('at rest', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const code of ['en', 'vi']) {
    test(`every note has its words, on the paper and easy to read (${code})`, async ({ page }, testInfo) => {
      test.slow();
      await page.addInitScript((lang) => localStorage.setItem('tap-to-unwrap:lang', lang), code);
      for (const w of tucks) {
        await goTo(page, link({ ...red, w }));
        await lift(page);
        await read(page);
        expect((await lowContrast(page)).failures, w).toEqual([]);
        await opener(page).click();
        await settled(page);
        const lines = view(page).locator('.tuck p');
        await expect(lines).toHaveCount(wishes.includes(w) ? 2 : 3);
        // The words stay inside the paper's own edge, which is some way in from the picture's.
        const room = await view(page).locator('.tuck').evaluate((tuck) => {
          const paper = tuck.getBoundingClientRect();
          return [...tuck.querySelectorAll('p')].map((line) => {
            const words = document.createRange();
            words.selectNodeContents(line);
            const box = words.getBoundingClientRect();
            return { text: line.textContent, room: Math.min(box.left - paper.left, paper.right - box.right) / paper.width };
          });
        });
        for (const each of room) {
          expect(each.text, w).toMatch(/^[^.]*[\p{L}\d]/u);
          expect(each.text, w).not.toContain('lucky-envelope');
          expect(each.room, each.text).toBeGreaterThan(0.07);
        }
        expect((await lowContrast(page)).failures, w).toEqual([]);
        await page.screenshot({ path: `screenshots/tuck/${testInfo.project.name}-${code}-${w}.png` });
      }
    });
  }

  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [568, 320]]) {
    test(`at ${width} x ${height} the note never covers the heading, in any envelope, under a long name`, async ({ page }, testInfo) => {
      test.slow();
      await page.setViewportSize({ width, height });
      for (const [name, each] of Object.entries(envelopes)) {
        await goTo(page, link({ ...each, n: 'Nguyễn Hoàng Bảo Anh Thư và cả nhà mình', w: 'hug' }));
        await lift(page);
        expect(await overHeading(page), `${name}, peeking`).toBe(0);
        // Pulled as far as it goes, and held there.
        const box = await page.locator('.hit-letter').boundingBox();
        const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x, y - (await page.locator('.envelope').boundingBox()).height * 0.4, { steps: 5 });
        expect(await overHeading(page), `${name}, pulled`).toBe(0);
        await page.mouse.up();
        await state(page, 'open');
        await faded(page);
        await settled(page);
        await expect.poll(() => page.locator('.tuck-slot .tuck').evaluate((tuck) => tuck.style.transform)).toBe('translateY(-75%)');
        expect(await overHeading(page), `${name}, open`).toBe(0);
        expect((await opener(page).boundingBox()).width).toBeGreaterThanOrEqual(44);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        await page.screenshot({ path: `screenshots/tuck/${testInfo.project.name}-${width}-${name}.png` });
        await opener(page).click();
        await settled(page);
        for (const part of ['.tuck', '.button']) await expect(view(page).locator(part)).toBeInViewport({ ratio: 1 });
      }
    });
  }
});

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the note is simply there, in the envelope and close up', async ({ page }) => {
    await goTo(page, link({ ...red, w: 'meal' }));
    await page.locator('.hit-seal').click();
    await state(page, 'lifted');
    await page.locator('.hit-letter').click();
    await state(page, 'open');
    expect(await page.locator('.envelope > .picture-stack:not(.before) .tuck').evaluate((tuck) => tuck.style.transform)).toBe('translateY(-75%)');
    expect(await moving(page)).toEqual([]);
    await opener(page).click();
    await expect(view(page)).toBeVisible();
    expect(await moving(page)).toEqual([]);
  });
});
