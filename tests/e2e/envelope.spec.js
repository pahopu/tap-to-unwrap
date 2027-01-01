import { expect, test } from '@playwright/test';
import { hashFor, lettered, lowContrast, once, pictures, settled } from './helpers.js';

// Invented people only.
const letter = { z: 'goat', n: 'Bé Thử Nghiệm', m: 'Năm mới an khang!\nĐường hoa đã nở, nhớ về sớm nhé — ạ ặ ữ ỹ ợ ễ.' };
const url = `./${hashFor(letter, 'lucky-envelope')}`;

const stage = (page) => page.locator('.envelope-stage');
const state = (page, value) => expect(stage(page)).toHaveAttribute('data-state', value);
const button = (page, part) => page.locator(`.hit-${part}`);
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const transform = (page, part) => page.locator(`.${part}`).first().evaluate((element) => element.style.transform);

async function expectMessage(page) {
  await state(page, 'open');
  await expect(page.locator('.note')).toBeVisible();
  expect(await page.locator('.note .message').textContent()).toBe(letter.m);
}

// Drags upwards from the middle of a button, in steps, and can stop before letting go.
async function pull(page, part, distance, { release = true } = {}) {
  const box = await button(page, part).boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - distance, { steps: 8 });
  // A held pause, so letting go is a release and not a flick.
  await page.waitForTimeout(150);
  await page.mouse.move(x, y - distance - 1);
  if (release) await page.mouse.up();
}
const stageHeight = async (page) => (await page.locator('.envelope').boundingBox()).height;

for (const lang of ['en', 'vi']) {
  test(`every state of the envelope, in ${lang}`, async ({ page }, testInfo) => {
    const shot = (name) => page.screenshot({ path: `screenshots/envelope/${testInfo.project.name}-${lang}-${name}.png` });
    let worst = 21;
    const passes = async () => {
      const { lowest, failures } = await lowContrast(page);
      worst = Math.min(worst, lowest);
      expect(failures).toEqual([]);
      expect(await noOverflow(page)).toBe(0);
    };
    await page.addInitScript((code) => localStorage.setItem('tap-to-unwrap:lang', code), lang);
    await page.goto(url);
    await pictures(page);
    await page.evaluate(() => document.fonts.ready);
    await state(page, 'closed');
    await expect(page.locator('.envelope-stage h1')).toContainText(lang === 'vi' ? 'Quà dành cho' : 'A gift for');
    const envelope = await page.locator('.envelope').boundingBox();
    expect(envelope.width).toBeGreaterThan(220);
    expect(envelope.y + envelope.height).toBeLessThan(page.viewportSize().height);
    for (const part of ['body', 'seal']) expect((await button(page, part).boundingBox()).height).toBeGreaterThanOrEqual(44);
    await passes();
    await shot('1-closed');

    await button(page, 'body').click({ position: { x: 20, y: envelope.height * 0.5 } });
    await expect(page.locator('.petals img')).toHaveCount(14);
    await page.waitForTimeout(700);
    await shot('2-petals');

    await pull(page, 'seal', envelope.height * 0.2, { release: false });
    await shot('3-seal-dragged');
    await page.mouse.up();
    await state(page, 'lifted');
    await expect.poll(() => transform(page, 'letter')).toBe('translateY(0%)');
    await expect(page.locator('.letter .greeting')).toHaveText(lang === 'vi' ? 'Chúc mừng năm mới' : 'Happy Lunar New Year');
    await expect(page.locator('.letter .dear')).toHaveText(lang === 'vi' ? `${letter.n} ơi,` : `Dear ${letter.n},`);
    await passes();
    await shot('4-lifted');

    await pull(page, 'letter', envelope.height * 0.09, { release: false });
    await shot('5-letter-dragged');
    await page.mouse.move(envelope.x + envelope.width / 2, envelope.y, { steps: 4 });
    await page.mouse.up();
    await expectMessage(page);
    await settled(page);
    await expect(page.locator('.note .message')).toBeInViewport();
    await passes();
    await shot('6-open');
    console.log(`${testInfo.project.name} envelope ${lang}: lowest text contrast ${worst.toFixed(2)}:1`);
  });
}

test('tapping does every step', async ({ page, hasTouch }) => {
  await page.goto(url);
  const press = (part, options) => (hasTouch ? button(page, part).tap(options) : button(page, part).click(options));
  await press('body', { position: { x: 20, y: 200 } });
  await expect(page.locator('.petals img').first()).toBeAttached();
  await state(page, 'closed');
  await press('seal');
  await state(page, 'lifted');
  await press('letter');
  await expectMessage(page);
});

for (const key of ['Enter', 'Space']) {
  test(`the ${key} key does every step and focus follows`, async ({ page }) => {
    await page.goto(url);
    await button(page, 'body').focus();
    await page.keyboard.press(key);
    await expect(page.locator('.petals img').first()).toBeAttached();
    await button(page, 'seal').focus();
    await page.keyboard.press(key);
    await state(page, 'lifted');
    await expect(button(page, 'letter')).toBeFocused();
    await page.keyboard.press(key);
    await expectMessage(page);
    await expect(page.locator('.note')).toBeFocused();
  });
}

test('the seal and the letter follow the finger', async ({ page }) => {
  await page.goto(url);
  await lettered(page);
  const height = await stageHeight(page);
  const sealTop = async () => (await page.locator('.seal').boundingBox()).y;
  const before = await sealTop();
  const shut = await page.locator('.seal').boundingBox();
  await pull(page, 'seal', height * 0.1, { release: false });
  const moved = await page.locator('.seal').boundingBox();
  // The seal's centre has risen as far as the pointer, give or take the flap shrinking it.
  expect(Math.abs(shut.y + shut.height / 2 - (moved.y + moved.height / 2) - height * 0.1)).toBeLessThan(4);
  await page.mouse.up();
  await expect.poll(sealTop).toBeCloseTo(before, 0);
  await state(page, 'closed');

  await button(page, 'seal').click();
  await state(page, 'lifted');
  const letterTop = async () => (await page.locator('.letter').boundingBox()).y;
  await expect.poll(() => transform(page, 'letter')).toBe('translateY(0%)');
  const rest = await letterTop();
  await pull(page, 'letter', height * 0.08, { release: false });
  expect(Math.abs(rest - (await letterTop()) - height * 0.08)).toBeLessThan(3);
  await page.mouse.up();
  await expect.poll(letterTop).toBeCloseTo(rest, 0);
  await state(page, 'lifted');
});

// On every frame from now on, how far above the foot of the heading's words the letter reaches, in pixels,
// and anything left of it in a fading picture. `window.covered` keeps the worst.
const watchHeading = (page) =>
  page.evaluate(() => {
    const words = document.createRange();
    words.selectNodeContents(document.querySelector('.envelope-stage h1'));
    window.covered = -Infinity;
    const look = () => {
      const foot = words.getBoundingClientRect().bottom;
      for (const letter of document.querySelectorAll('.envelope .letter')) {
        if (Number(getComputedStyle(letter).opacity) > 0) window.covered = Math.max(window.covered, foot - letter.getBoundingClientRect().top);
      }
      requestAnimationFrame(look);
    };
    look();
  });
const covered = (page) => page.evaluate(() => window.covered);
// How far the letter stands out of the envelope, and the envelope's width, in pixels.
const drawn = (page) =>
  page.evaluate(() => {
    const [letter, pocket] = ['.letter', '.pocket'].map((part) => document.querySelector(part).getBoundingClientRect());
    return { out: pocket.top - letter.top, width: pocket.width };
  });

const styles = { red: { z: 'goat' }, lotus: { e: 'lotus' }, mai: { e: 'mai' }, blush: { e: 'blush' } };
async function neverCovers(page, extra) {
  for (const [name, style] of Object.entries(styles)) {
    await page.goto('about:blank');
    await page.goto(`./${hashFor({ ...style, n: 'Nguyễn Hoàng Bảo Anh Thư và cả nhà mình', m: letter.m, ...extra }, 'lucky-envelope')}`);
    await pictures(page);
    await lettered(page);
    await button(page, 'seal').click();
    await state(page, 'lifted');
    await expect(page.locator('.picture-stack.before')).toHaveCount(0);
    await expect.poll(() => transform(page, 'letter')).toBe('translateY(0%)');
    await watchHeading(page);
    const height = await stageHeight(page);
    const before = await drawn(page);
    // As far as it goes, and held there: still drawn out all the way, from an envelope of the same size.
    await pull(page, 'letter', height * 0.4, { release: false });
    const after = await drawn(page);
    expect(await covered(page), `${name}, pulled`).toBeLessThanOrEqual(0);
    expect(Math.abs(after.out - before.out - height * 0.3), `${name}, drawn`).toBeLessThan(2);
    expect(after.width, name).toBeCloseTo(before.width, 1);
    await page.mouse.up();
    await state(page, 'open');
    await expect(page.locator('.picture-stack.before')).toHaveCount(0);
    await expect(page.locator('.envelope .letter')).toHaveCSS('opacity', '0');
    expect(await covered(page), `${name}, opening`).toBeLessThanOrEqual(0);
    // The envelope is back where it stood.
    await expect.poll(() => page.locator('.picture-stack').evaluate((stack) => stack.style.translate)).toBe('');
  }
}
for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
  for (const [label, extra] of [['alone', {}], ['with a note', { w: 'hug' }]]) {
    test(`at ${width} x ${height} the letter ${label} never covers the heading, in any envelope, under a long name`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width, height });
      await neverCovers(page, extra);
    });
  }
}

test('a real touch swipe lifts the flap and draws the letter out, without scrolling', async ({ page, browserName, hasTouch }) => {
  test.skip(browserName !== 'chromium' || !hasTouch, 'touch gestures can only be synthesised in Chromium');
  await page.goto(url);
  const session = await page.context().newCDPSession(page);
  const swipe = async (part, distance) => {
    const box = await button(page, part).boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const touch = (type, at) => session.send('Input.dispatchTouchEvent', { type, touchPoints: at === undefined ? [] : [{ x, y: at }] });
    await touch('touchStart', y);
    for (let i = 1; i <= 10; i++) await touch('touchMove', y - (distance * i) / 10);
    await touch('touchEnd');
  };
  const height = await stageHeight(page);
  await swipe('seal', height * 0.3);
  await state(page, 'lifted');
  await expect.poll(() => transform(page, 'letter')).toBe('translateY(0%)');
  await swipe('letter', height * 0.25);
  await expectMessage(page);
});

test('a cancelled touch settles back', async ({ page }) => {
  await page.goto(url);
  await lettered(page);
  const height = await stageHeight(page);
  await pull(page, 'seal', height * 0.3, { release: false });
  await button(page, 'seal').dispatchEvent('pointercancel', { pointerId: 1 });
  await page.mouse.up();
  await state(page, 'closed');
  await expect.poll(() => transform(page, 'flap')).toBe('scaleY(1)');
});

test('a shaken phone drops petals and leaves the envelope shut', async ({ page }) => {
  await page.goto(url);
  await expect(page.locator('.petals img')).toHaveCount(0);
  await page.evaluate(async () => {
    for (const x of [0, 20, -20]) {
      window.dispatchEvent(Object.assign(new Event('devicemotion'), { accelerationIncludingGravity: { x, y: 9.8, z: 0 } }));
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  });
  await expect(page.locator('.petals img').first()).toBeAttached();
  await state(page, 'closed');
});

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the states cross-fade and nothing moves', async ({ page }) => {
    await page.goto(url);
    const moving = () =>
      page.evaluate(() =>
        document.getAnimations().filter((animation) => animation.effect.getKeyframes().some((k, i, all) => k.transform !== all[0].transform)).length,
      );
    await button(page, 'body').click({ position: { x: 20, y: 200 } });
    await expect(page.locator('.petals img').first()).toBeAttached();
    expect(await moving()).toBe(0);
    await page.evaluate(() => {
      new MutationObserver(() => {
        window.faded ||= document.querySelector('.picture-stack.before') !== null;
      }).observe(document.querySelector('.envelope'), { childList: true });
    });
    await button(page, 'seal').click();
    // The shut envelope fades out over the open one.
    await expect.poll(() => page.evaluate(() => window.faded)).toBe(true);
    await state(page, 'lifted');
    expect(await moving()).toBe(0);
    await expect(page.locator('.picture-stack.before')).toHaveCount(0);
    await button(page, 'letter').click();
    await expectMessage(page);
    expect(await moving()).toBe(0);
  });

  test('the letter never covers the heading, nor does its fading picture', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await neverCovers(page);
  });
});

test('each gift downloads only its own art and fonts', async ({ page }) => {
  const requested = [];
  page.on('request', (request) => requested.push(new URL(request.url()).pathname.split('/').pop()));
  const loaded = () => requested.filter((name) => /\.(webp|woff2?)$/.test(name)).map((name) => name.replace(/-[\w-]{8}(?=\.)/, ''));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const art = loaded().filter((name) => name.endsWith('.webp'));
  expect(art.sort()).toEqual(['back.webp', 'base.webp', 'flap.webp', 'lining.webp', 'pocket.webp', 'seal-goat.webp', 'strokes.webp']);
  // Both gifts share one trimmed copy of Patrick Hand.
  const fonts = () => loaded().filter((name) => name.includes('.woff')).sort();
  expect(fonts()).toEqual(['patrick-hand-latin.woff2', 'patrick-hand-vietnamese.woff2']);

  requested.length = 0;
  await page.goto('about:blank');
  await page.goto(`./${hashFor({ s: 'village', n: 'An', m: 'Hi' })}`, { waitUntil: 'networkidle' });
  expect(loaded().filter((name) => ['pocket.webp', 'flap.webp'].includes(name))).toEqual([]);
  expect(fonts()).toEqual(['patrick-hand-latin.woff2', 'patrick-hand-vietnamese.woff2']);
});

const broken = {
  'no seal': { n: 'An', m: 'Hi' },
  'unknown seal': { ...letter, z: 'dragon' },
  'seal path': { ...letter, z: '../thumb' },
  'no message': { z: 'goat', n: 'An' },
  'name too long': { ...letter, n: 'a'.repeat(41) },
  'message too long': { ...letter, m: 'a'.repeat(301) },
};
for (const [label, data] of Object.entries(broken)) {
  test(`a broken envelope link gets the friendly page: ${label}`, once, async ({ page }) => {
    await page.goto(`./${hashFor(data, 'lucky-envelope')}`);
    await expect(page.locator('.broken')).toBeVisible();
  });
}

test('markup and very long words are shown as plain text', async ({ page }) => {
  await page.goto(`./${hashFor({ z: 'goat', n: '<img src=x onerror=alert(1)>', m: 'W'.repeat(300) }, 'lucky-envelope')}`);
  await button(page, 'seal').click();
  await state(page, 'lifted');
  await button(page, 'letter').click();
  await state(page, 'open');
  await expect(page.locator('.note .dear')).toHaveText('Dear <img src=x onerror=alert(1)>,');
  await expect(page.locator('img[src=x]')).toHaveCount(0);
  expect(await noOverflow(page)).toBe(0);
});
