import { expect, test } from '@playwright/test';
import { carried, createLink, hashFor, lettered, lowContrast, moving, once, readNow, sample, scrollStill, settled } from './helpers.js';
import { encodeLink } from '../../src/shared/link.js';

// Written here independently of the app: sent links rely on these names, and on their addresses.
const STICKERS = ['heart', 'sun', 'cat', 'tea', 'blossom', 'popper'];
// Every gift in every style, with what its link says of how it looks.
const GIFTS = [
  ['snow-globe', { s: 'village' }],
  ['snow-globe', { s: 'hanoi', b: 'brass' }],
  ['snow-globe', { s: 'cat', b: 'celadon' }],
  ['lucky-envelope', { z: 'goat' }],
  ['lucky-envelope', { e: 'lotus' }],
  ['lucky-envelope', { e: 'mai' }],
  ['lucky-envelope', { e: 'blush' }],
  ['chocolate-box', {}],
  ['chocolate-box', { b: 'midnight' }],
  ['chocolate-box', { b: 'sunny' }],
  ['birthday-cake', {}],
  ['birthday-cake', { c: 'midnight' }],
  ['birthday-cake', { c: 'cupcakes' }],
  ['flowers', {}],
  ['flowers', { w: 'hat', f: 'lotus.lily' }],
  ['flowers', { w: 'pot', f: 'sunflower.daisy.hydrangea' }],
];
const named = (id, looks) => `${id} ${Object.values(looks).join(' ') || 'as it comes'}`;
const BOX = ['chocolate-box', {}];
const giftLink = ([id, looks], more) => `./${hashFor({ ...looks, n: sample.n, m: sample.m, ...more }, id)}`;
const thanksLink = (data, path = `thanks/${data.t}/`) => `./${path}${encodeLink('thanks', data)}`;
const reply = { t: 'cat', g: 'chocolate-box', n: 'Mai', m: 'Ôm một cái thật chặt!' };
const LONG = 'Cảm ơn bạn đã ở bên suốt năm qua. '.repeat(9).slice(0, 298);

const row = (page) => page.locator('.thanks-give');
const sticker = (page, name) => page.locator(`.thanks-sticker:has([value=${name}])`);
const line = (page) => page.locator('#thanks-line');
const sign = (page) => page.locator('#thanks-sign');
const send = (page) => page.locator('.thanks-line button');
const near = (page) => page.locator('.thanks-near');
const status = (page) => page.locator('.thanks-status');
const thanks = (page) => page.locator('.thanks');
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

// Opens a gift the way its own tests do, as quickly as it can be.
async function openGift(page, [id, looks]) {
  const press = async (selector) => {
    await page.locator(selector).first().waitFor();
    await page.locator(selector).first().click({ force: true });
  };
  if (id === 'snow-globe') await press('.globe');
  if (id === 'lucky-envelope') {
    await press('.hit-seal');
    await settled(page);
    await press('.hit-letter');
  }
  if (id === 'chocolate-box') {
    await press('.hit-ribbon');
    await press('.hit-lid');
    await page.locator('.read-all').click();
  }
  if (id === 'birthday-cake') for (const candle of await page.locator('.hit-candle').all()) await candle.click({ force: true });
  if (id === 'flowers' && looks.w) await press(looks.w === 'hat' ? '.hit-hat' : '.hit-can');
  if (id === 'flowers' && !looks.w) {
    await press('.hit-left');
    await press('.hit-right');
  }
  await expect(row(page)).toBeVisible({ timeout: 15000 });
}
async function opened(page, gift = BOX, more) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(giftLink(gift, more));
  await openGift(page, gift);
  await readNow(page);
}

// What the page shares or copies is kept in `window.sent`. `share` and `copy` say how each goes:
// 'ok', 'missing', or the name of the error it throws.
const device = (page, { share = 'missing', copy = 'ok', select = false } = {}) =>
  page.addInitScript(
    ({ share, copy, select }) => {
      window.sent = [];
      const way = (how, name) => async (what) => {
        window.sent.push({ [name]: what });
        if (how !== 'ok') throw new DOMException('', how);
      };
      const set = (name, value) => Object.defineProperty(navigator, name, { configurable: true, value });
      set('share', share === 'missing' ? undefined : way(share, 'share'));
      set('clipboard', copy === 'missing' ? undefined : { writeText: way(copy, 'copy') });
      document.execCommand = (command) => {
        window.sent.push({ [command]: document.activeElement.value });
        return select;
      };
    },
    { share, copy, select },
  );
const sent = (page) => page.evaluate(() => window.sent);

// ---------- giving thanks ----------

for (const gift of GIFTS) {
  const [id, looks] = gift;
  test(`${named(id, looks)}: the stickers wait under the opened gift, clear of the letter, and the sender sees that gift again`, async ({ page }, testInfo) => {
    await device(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(giftLink(gift));
    await expect(page.locator('[data-gift]')).toBeVisible();
    await expect(row(page)).toHaveCount(0);
    await openGift(page, gift);
    await readNow(page);
    const foot = (selector) => page.locator(selector).first().evaluate((element) => element.getBoundingClientRect().bottom);
    const top = await row(page).evaluate((element) => element.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(await foot('#text'));
    expect(top).toBeGreaterThanOrEqual(await foot('.send-back, #send-back'));
    expect(await overflow(page)).toBe(0);
    const room = await page.evaluate(() => document.documentElement.dataset.theme);

    await sticker(page, 'sun').click();
    await settled(page);
    expect((await lowContrast(page)).failures).toEqual([]);
    await page.screenshot({ path: `screenshots/thanks/${testInfo.project.name}-give-${named(id, looks).replaceAll(' ', '-')}.png`, fullPage: true });
    await send(page).click();
    await expect(status(page)).toHaveText('Link copied. Now paste it in your chat.');
    const [{ copy: url }] = await sent(page);
    expect(carried(url)).toEqual({ giftId: 'thanks', data: { t: 'sun', g: id, ...(Object.keys(looks).length && { d: looks }), n: sample.n, m: 'You made my day!' }, extra: undefined });

    await page.goto(url);
    await expect(thanks(page)).toHaveAttribute('data-burst', 'done');
    await settled(page);
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(room);
    // All of the gift is painted, standing on the table under the sticker.
    const [given, said, table] = await Promise.all(['.thanks-gift', '.thanks-said', '.room .table'].map((selector) => page.locator(selector).boundingBox()));
    expect(given.y).toBeGreaterThanOrEqual(said.y + said.height);
    expect(table.y).toBeGreaterThan(given.y + given.height / 2);
    expect(table.y).toBeLessThan(given.y + given.height);
    expect(await page.locator('.thanks-gift img').evaluateAll((all) => all.length > 0 && all.every((image) => image.naturalWidth))).toBe(true);
    expect(await overflow(page)).toBe(0);
    expect((await lowContrast(page)).failures).toEqual([]);
    await page.screenshot({ path: `screenshots/thanks/${testInfo.project.name}-see-${named(id, looks).replaceAll(' ', '-')}.png` });
  });
}

test('each sticker has a line of its own, until the reader writes theirs', async ({ page }) => {
  await opened(page);
  await expect(line(page)).toBeHidden();
  const lines = new Set();
  for (const name of STICKERS) {
    await sticker(page, name).click();
    await expect(line(page)).toBeVisible();
    lines.add(await line(page).inputValue());
  }
  expect(lines.size).toBe(STICKERS.length);
  await page.locator('#lang button[lang=vi]').click();
  await expect(line(page)).toHaveValue('Bất ngờ quá, cảm ơn nhé!');
  await line(page).fill('Bánh ngon lắm');
  await sticker(page, 'heart').click();
  await page.locator('#lang button[lang=en]').click();
  await expect(line(page)).toHaveValue('Bánh ngon lắm');
});

test('the share sheet gets the link alone, after two taps', async ({ page, baseURL }) => {
  await device(page, { share: 'ok' });
  await opened(page);
  await sticker(page, 'tea').click();
  await expect(send(page)).toHaveText('Send');
  await send(page).click();
  await expect.poll(() => sent(page)).toHaveLength(1);
  const [{ share }] = await sent(page);
  expect(Object.keys(share)).toEqual(['url']);
  expect(share.url.split('#')[0]).toBe(new URL('thanks/tea/', baseURL).href);
  await expect(status(page)).toBeEmpty();
});

test('a change of mind in the share sheet says nothing, and a share that fails copies the link', async ({ page }) => {
  await device(page, { share: 'AbortError' });
  await opened(page);
  await sticker(page, 'tea').click();
  await send(page).click();
  await expect.poll(() => sent(page)).toHaveLength(1);
  await expect(status(page)).toBeEmpty();
  await page.evaluate(() => {
    navigator.share = undefined;
    Object.defineProperty(navigator, 'share', { configurable: true, value: async () => { throw new DOMException('', 'NotAllowedError'); } });
  });
  await send(page).click();
  await expect(status(page)).toHaveText('Link copied. Now paste it in your chat.');
});

test('with no share sheet the button copies the link, and says so in sight', async ({ page }) => {
  await device(page);
  await page.setViewportSize({ width: 390, height: 664 });
  await opened(page);
  await sticker(page, 'heart').click();
  await expect(send(page)).toHaveText('Copy link');
  await send(page).click();
  await expect(status(page)).toHaveText('Link copied. Now paste it in your chat.');
  await expect(page.locator('.thanks-link')).toBeHidden();
  await expect(status(page)).toBeInViewport({ ratio: 1 });
  await expect(send(page)).toBeFocused();
  // What was copied is not what the form says any more.
  await line(page).fill('Hi!');
  await expect(status(page)).toBeEmpty();
});

test('an old browser copies what is selected, and where nothing copies the link is there to take', async ({ page }) => {
  await device(page, { copy: 'missing' });
  await opened(page);
  await sticker(page, 'heart').click();
  await send(page).click();
  const link = page.locator('.thanks-link');
  await expect(link).toBeVisible();
  await expect(link).toBeFocused();
  await expect(status(page)).not.toBeEmpty();
  const url = await link.inputValue();
  expect(carried(url).giftId).toBe('thanks');
  expect(await link.evaluate((field) => field.selectionEnd - field.selectionStart)).toBe(url.length);
  expect((await sent(page)).at(-1)).toEqual({ copy: url });
  await page.evaluate(() => {
    document.execCommand = () => true;
  });
  await send(page).click();
  await expect(link).toBeHidden();
  await expect(status(page)).toHaveText('Link copied. Now paste it in your chat.');
});

test('the signature is the name on the gift, and can be changed or left out', async ({ page }) => {
  await device(page);
  await opened(page, BOX, { n: 'Cả nhà' });
  await sticker(page, 'heart').click();
  await expect(sign(page)).toHaveValue('Cả nhà');
  await sign(page).fill('  Lan ');
  await send(page).click();
  await expect(status(page)).not.toBeEmpty();
  await sign(page).fill('');
  await line(page).fill('  ');
  // Enter sends too.
  await sign(page).press('Enter');
  await expect.poll(() => sent(page)).toHaveLength(2);
  const [first, second] = (await sent(page)).map(({ copy }) => copy);
  expect(carried(first).data.n).toBe('Lan');
  expect(carried(second).data).toEqual({ t: 'heart', g: 'chocolate-box' });
  await page.goto(second);
  await expect(page.locator('h1')).toHaveText('A thank-you for you');
  await expect(page.locator('.thanks-slip')).toBeHidden();
});

test('six stickers fit in a row at 320 wide, each large enough to tap', async ({ page }, testInfo) => {
  await device(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await opened(page);
  await sticker(page, 'tea').click();
  await settled(page);
  const boxes = await page.locator('.thanks-sticker').evaluateAll((all) => all.map((each) => each.getBoundingClientRect().toJSON()));
  expect(boxes).toHaveLength(6);
  expect(new Set(boxes.map(({ top }) => Math.round(top))).size).toBe(1);
  for (const { width, height, left, right } of boxes) {
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(320);
  }
  // The line and its button are in sight at once, and the button's words are all there.
  await scrollStill(page);
  await expect(send(page)).toBeInViewport({ ratio: 1 });
  expect(await send(page).evaluate((button) => button.scrollWidth <= button.clientWidth)).toBe(true);
  expect(await overflow(page)).toBe(0);
  await page.screenshot({ path: `screenshots/thanks/${testInfo.project.name}-320.png` });
});

test('the line and its button stay above the keyboard', async ({ page }) => {
  await device(page);
  await page.addInitScript(() => {
    const view = Object.assign(new EventTarget(), { scale: 1, offsetTop: 0, up: 0 });
    Object.defineProperty(view, 'height', { get: () => innerHeight - view.up });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: view });
    window.keyboard = (up) => {
      view.up = up;
      view.dispatchEvent(new Event('resize'));
    };
  });
  await page.setViewportSize({ width: 390, height: 664 });
  await opened(page);
  await sticker(page, 'cat').click();
  await scrollStill(page);
  for (const [field, last] of [[line(page), send(page)], [sign(page), sign(page)]]) {
    await field.focus();
    await page.evaluate(() => keyboard(336));
    await scrollStill(page);
    const box = await last.boundingBox();
    expect(box.y).toBeGreaterThan(0);
    expect(box.y + box.height).toBeLessThanOrEqual(664 - 336);
  }
  await sign(page).blur();
  await page.evaluate(() => keyboard(0));
  expect(await row(page).evaluate((form) => form.style.paddingBottom)).toBe('');
});

for (const gift of [GIFTS[0], GIFTS[3], GIFTS[14], GIFTS[15]]) {
  test(`${named(...gift)}: under a long letter there is a way down to the stickers, never over the message or "Send one back"`, async ({ page }, testInfo) => {
    await device(page);
    await page.setViewportSize({ width: 390, height: 664 });
    await opened(page, gift, { m: LONG });
    const facts = () =>
      page.evaluate(() => {
        const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        const [pill, text, back, form] = ['.thanks-near', '#text', '.send-back, #send-back', '.thanks-give'].map(box);
        const apart = (a, b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        return { shown: pill.width > 0, clear: apart(pill, text) && apart(pill, back), inSight: form.top < innerHeight - 84 };
      });
    const seen = [];
    const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y <= end; y += 40) {
      await page.evaluate((y) => scrollTo(0, y), y);
      await scrollStill(page);
      const now = await facts();
      seen.push(now);
      if (now.shown) {
        expect(now.clear, `at ${y}`).toBe(true);
        expect(now.inSight, `at ${y}`).toBe(false);
      }
    }
    expect(seen.some(({ shown }) => shown)).toBe(true);
    expect(seen.at(-1)).toMatchObject({ shown: false, inSight: true });

    await page.evaluate((y) => scrollTo(0, y), 40 * seen.findIndex(({ shown }) => shown));
    await expect(near(page)).toBeVisible();
    await settled(page);
    await expect(near(page)).toHaveAccessibleName('Say thanks');
    await page.screenshot({ path: `screenshots/thanks/${testInfo.project.name}-long-${gift[0]}-${gift[1].w ?? ''}.png` });
    await near(page).click();
    await scrollStill(page);
    await expect(page.locator('.thanks-six')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[name=sticker]').first()).toBeFocused();
    await expect(near(page)).toBeHidden();
  });
}

test('it is all there for the keyboard and for a screen reader, in both languages', async ({ page }) => {
  await device(page);
  await opened(page);
  const group = page.getByRole('group', { name: 'Tap one to say thanks' });
  for (const name of ['Heart', 'Sun', 'Cat with a heart', 'Cup of tea', 'Blossom', 'Party popper']) await expect(group.getByRole('radio', { name, exact: true })).toHaveCount(1);
  await group.getByRole('radio', { name: 'Heart', exact: true }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: 'Sun' })).toBeChecked();
  await expect(page.getByRole('textbox', { name: 'Your line' })).toHaveValue('You made my day!');
  await expect(page.getByRole('textbox', { name: 'Signed' })).toHaveValue(sample.n);
  await page.locator('#lang button[lang=vi]').click();
  await expect(page.getByRole('radio', { name: 'Mặt trời' })).toBeChecked();
  await expect(page.getByRole('textbox', { name: 'Ký tên' })).toBeVisible();
  await line(page).press('Enter');
  await expect(status(page)).toHaveText('Đã chép link. Bạn dán vào khung chat nhé.');
  await expect(status(page)).toHaveAttribute('role', 'status');
});

test('the sender’s own preview has nobody to thank', async ({ page }) => {
  const url = await (async () => {
    await page.goto('./#new/snow-globe');
    await page.locator('#name').fill(sample.n);
    await page.locator('#message').fill(sample.m);
    await page.locator('button[type=submit]').click();
    return page.locator('#preview iframe').getAttribute('src');
  })();
  const frame = page.frameLocator('#preview iframe');
  await frame.locator('.globe').click();
  await expect(frame.locator('#text')).toBeVisible();
  await expect(frame.locator('.globe-stage')).toHaveAttribute('data-state', 'open');
  await expect(frame.locator('.thanks-give, .thanks-near')).toHaveCount(0);
  // The same link on its own page has.
  await page.goto('about:blank');
  await page.goto(url);
  await openGift(page, GIFTS[0]);
});

test('a locked gift offers no thanks before its time, and does once it is opened', async ({ page }) => {
  const time = new Date('2027-02-06T00:00:00+07:00').getTime();
  await page.clock.install({ time: time - 5000 });
  await page.goto(giftLink(BOX, { o: time / 1000 }));
  await expect(page.locator('.countdown')).toBeVisible();
  await page.locator('[data-gift]').click({ force: true });
  await expect(page.locator('.thanks-give, .thanks-near')).toHaveCount(0);
  await page.clock.runFor(7000);
  await expect(page.locator('.countdown')).toHaveCount(0);
  await expect(row(page)).toHaveCount(0);
  await page.clock.resume();
  await openGift(page, BOX);
});

// ---------- what is downloaded ----------

const pictureNames = (page) => {
  const names = [];
  page.on('request', (request) => request.resourceType() === 'image' && names.push(request.url().replace(/.*\/|-[\w-]{8}\.webp.*$/g, '')));
  return names;
};

test('the stickers are fetched once the gift is open, and only the small ones', async ({ page }) => {
  const names = pictureNames(page);
  await page.goto(giftLink(BOX), { waitUntil: 'networkidle' });
  const small = STICKERS.map((name) => `${name}-small`);
  expect(names.filter((name) => small.includes(name))).toEqual([]);
  await openGift(page, BOX);
  await expect.poll(() => names.filter((name) => small.includes(name)).sort()).toEqual([...small].sort());
  await sticker(page, 'cat').click();
  await page.waitForLoadState('networkidle');
  expect(names.filter((name) => STICKERS.includes(name))).toEqual([]);
});

test('the sender fetches one large sticker, and the gift only as it is once opened', async ({ page }) => {
  const names = pictureNames(page);
  await page.goto(thanksLink({ ...reply, g: 'lucky-envelope', d: { z: 'goat' } }), { waitUntil: 'networkidle' });
  expect(names.filter((name) => STICKERS.includes(name))).toEqual(['cat']);
  expect(names.some((name) => /keepsake|blossom-night|paper/.test(name))).toBe(false);
});

// ---------- the sender's side ----------

test('the sticker bursts out of the gift, and a tap plays it again', async ({ page }) => {
  await page.goto(thanksLink(reply));
  await expect(page.locator('h1')).toHaveText('A thank-you from Mai');
  await expect(thanks(page)).toHaveAttribute('data-burst', 'bursting');
  // It starts at the gift.
  const begins = await page.evaluate(() => {
    const big = document.querySelector('.thanks-big');
    for (const animation of document.getAnimations()) if (animation.effect.target === big) {
      animation.pause();
      animation.currentTime = 621;
      const [a, b] = [big, document.querySelector('.thanks-gift')].map((element) => element.getBoundingClientRect());
      animation.play();
      return Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < 20 && a.y + a.height / 2 > b.y && a.y + a.height / 2 < b.bottom;
    }
  });
  expect(begins).toBe(true);
  await expect(thanks(page)).toHaveAttribute('data-burst', 'done');
  await settled(page);
  await expect(page.locator('.thanks-slip')).toHaveText(reply.m);
  await expect(page.getByRole('img', { name: 'The gift you gave: Chocolate box' })).toBeVisible();
  const again = page.getByRole('button', { name: 'Cat with a heart. Press to see it again.' });
  await again.press('Enter');
  await expect(thanks(page)).toHaveAttribute('data-burst', 'bursting');
  await expect(again).toBeFocused();
  await expect(thanks(page)).toHaveAttribute('data-burst', 'done');
  await expect(page.getByRole('link', { name: 'Send another gift' })).toBeVisible();
});

test('with Reduce motion nothing moves, and it is all there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(thanksLink(reply));
  await expect(thanks(page)).toHaveAttribute('data-burst', 'done');
  expect(await moving(page)).toEqual([]);
  await settled(page);
  await expect(page.getByRole('img', { name: 'Cat with a heart' })).toHaveCSS('opacity', '1');
  await expect(page.locator('.thanks-slip')).toHaveCSS('opacity', '1');
  await expect(page.locator('.thanks-again')).toHaveCount(0);
});

test('the longest line and name fit, on a small phone and on its side', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.goto('about:blank');
    await page.goto(thanksLink({ t: 'popper', g: 'flowers', d: { w: 'pot' }, n: 'Nguyễn'.repeat(7).slice(0, 40), m: 'w'.repeat(80) }));
    await expect(thanks(page)).toHaveAttribute('data-burst', 'done');
    await lettered(page);
    await settled(page);
    expect(await overflow(page)).toBe(0);
    const fits = await page.locator('.thanks-slip, h1').evaluateAll((all) => all.every((element) => element.scrollWidth <= element.clientWidth + 1));
    expect(fits).toBe(true);
    await page.screenshot({ path: `screenshots/thanks/${testInfo.project.name}-longest-${width}.png`, fullPage: true });
  }
});

test('a picture that fails leaves the words, and can be asked for again', async ({ page }) => {
  await page.route('**/assets/cat-*.webp', (route) => route.abort());
  await page.goto(thanksLink(reply));
  await page.locator('.skip').click();
  await expect(thanks(page)).toHaveAttribute('data-burst', 'done');
  await expect(page.locator('.thanks-slip')).toHaveCSS('opacity', '1');
  await page.unroute('**/assets/cat-*.webp');
  await page.locator('.retry').click();
  await expect(thanks(page)).toHaveAttribute('data-burst', 'bursting');
  await expect(thanks(page)).toHaveAttribute('data-burst', 'done');
});

test('another gift starts from the plain address', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(thanksLink(reply));
  await page.getByRole('link', { name: 'Send another gift' }).click();
  await expect(page.locator('input[value=chocolate-box]')).toBeChecked();
  expect(page.url()).toBe(baseURL);
});

// ---------- the link ----------

test('the room is that of the gift before the app arrives', async ({ page }) => {
  await page.route('**/assets/*.js', (route) => route.abort());
  const early = () => page.evaluate(() => document.documentElement.dataset.theme);
  await page.goto(thanksLink({ ...reply, g: 'flowers', d: { w: 'hat' } }));
  expect(await early()).toBe('flowers-hat');
  await page.goto('about:blank');
  await page.goto(thanksLink(reply));
  expect(await early()).toBe('box-blossom');
});

test('a thank-you link that is not as the page writes it is a broken link', once, async ({ page }) => {
  const wrong = [
    { ...reply, t: 'skull' },
    { ...reply, g: 'thanks' },
    { ...reply, g: '__proto__' },
    { ...reply, g: undefined },
    { ...reply, d: { b: 'nope' } },
    { ...reply, n: 'x'.repeat(41) },
    { ...reply, m: 'x'.repeat(81) },
    { ...reply, m: '  ' },
    { ...reply, m: { html: 1 } },
    null,
  ];
  for (const data of wrong) {
    await page.goto('about:blank');
    await page.goto(thanksLink(data, ''));
    await expect(page.locator('html'), JSON.stringify(data)).toHaveAttribute('data-page', 'broken');
  }
  // Its words are text, whatever they say, and it opens at any address.
  await page.goto('about:blank');
  await page.goto(thanksLink({ ...reply, n: '<b>Mai</b>', m: '<img src=x onerror=alert(1)>' }, 'globe/'));
  await expect(page.locator('h1')).toHaveText('A thank-you from <b>Mai</b>');
  await expect(page.locator('.thanks-slip')).toHaveText('<img src=x onerror=alert(1)>');
});

test('a gift link is written as it was, with nothing about thanks', once, async ({ page, baseURL }) => {
  const url = await createLink(page, { n: 'An', m: 'Hi' });
  expect(url.split('#')[0]).toBe(new URL('globe/', baseURL).href);
  expect(Object.keys(carried(url).data).sort()).toEqual(['m', 'n', 's']);
});
