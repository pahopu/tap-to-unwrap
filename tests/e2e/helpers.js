import { expect } from '@playwright/test';
import { decodeLink } from '../../src/shared/link.js';

// Built here independently of the app, so a format change that breaks old links fails the suite.
export const hashFor = (data, gift = 'snow-globe', version = '1') =>
  `#${version}/${gift}/${Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)).toString('base64url')}`;

// What a link the app has made carries: the gift it names, its data, and any drawing beside it.
export const carried = (url) => decodeLink(new URL(url).hash);
export const sentData = (url) => carried(url).data;

// Invented people only.
export const sample = { s: 'village', n: 'Bé Thử Nghiệm', m: 'Chúc mừng Giáng sinh!\nĐường phố Hà Nội lạnh rồi, nhớ giữ ấm nhé — ạ ặ ữ ỹ.' };

export const scenes = ['village', 'hanoi', 'cat'];

// A blank form starts with a different gift around Tết, so a test that wants the snow globe says so.
export const CREATE = './#new/snow-globe';

export async function fillForm(page, { n, m }) {
  await page.locator('#name').fill(n);
  await page.locator('#message').fill(m);
}

export async function createLink(page, data) {
  await page.goto(CREATE);
  await fillForm(page, data);
  await page.locator('button[type=submit]').click();
  await page.locator('#confirm').click();
  return page.locator('#link').inputValue();
}

// The one-tap choice for Tết goes once it has come, so a test that presses or measures it names a day
// before. Call it before the page is opened.
export const beforeTet = (page) => page.clock.setFixedTime(new Date('2026-12-20T12:00:00+07:00'));

export const stage = (page) => page.locator('.globe-stage');

// For a test the device cannot change the answer of, such as reading a link or working out a date:
// it runs on desktop only. Anything about layout, touch, drawing, fonts, motion, focus, downloads
// or how browsers differ runs on all three devices.
export const once = { tag: '@once' };

// The page is drawn before its hand lettering is ready, and a heading may wrap differently once it
// is. Wait for that before measuring where anything is. Works on a page or a frame.
export const lettered = (page) => expect(page.locator('html')).not.toHaveAttribute('data-fonts');

// Pictures load after the page does; wait before looking at them.
export const pictures = async (page) => {
  await lettered(page);
  await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
  // And for any fade from the placeholder to have finished.
  await expect(page.locator('[data-art]')).toHaveCount(0);
};

// Waits until the page has stopped scrolling, as after a smooth scroll.
export const scrollStill = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        let last = scrollY;
        let same = 0;
        const look = () => {
          same = scrollY === last ? same + 1 : 0;
          last = scrollY;
          if (same < 10) requestAnimationFrame(look);
          else resolve();
        };
        requestAnimationFrame(look);
      }),
  );

export async function expectOpened(page, message) {
  await expect(stage(page)).toHaveAttribute('data-state', 'open');
  await expect(page.locator('#text')).toBeVisible();
  expect(await page.locator('#text').textContent()).toBe(message);
}

export const keepsakes = ['flake', 'cocoa', 'mittens', 'house', 'musicbox', 'flowers', 'draw'];

// Draws on the pad with the mouse. Points are fractions of the pad's size.
export async function draw(page, strokes, { steps = 3 } = {}) {
  const pad = page.locator('#pad');
  // The pad may still be unfolding.
  await settled(page);
  await pad.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  const box = await pad.boundingBox();
  const at = ([x, y]) => [box.x + x * box.width, box.y + y * box.height];
  for (const [first, ...rest] of strokes) {
    await page.mouse.move(...at(first));
    await page.mouse.down();
    for (const point of rest) await page.mouse.move(...at(point), { steps });
    await page.mouse.up();
  }
}

export const doodle = [
  [[0.5, 0.3], [0.7, 0.2], [0.85, 0.35], [0.5, 0.75], [0.15, 0.35], [0.3, 0.2], [0.5, 0.3]],
  [[0.2, 0.85], [0.8, 0.85]],
  [[0.5, 0.92]],
];

export const paths = (locator) => locator.locator('path').evaluateAll((all) => all.map((path) => path.getAttribute('d')));
// The small stickers to say thank you with, which any gift fetches once it is open.
export const stickers = ['blossom', 'cat', 'heart', 'popper', 'sun', 'tea'].map((name) => `${name}-small.webp`);

// Waits out every animation that ends. Idle life loops for ever, so it is left out.
export const settled = (page) =>
  page.evaluate(async () => {
    const ending = () => document.getAnimations().filter((animation) => animation.effect.getTiming().iterations !== Infinity);
    while (ending().some((animation) => animation.playState !== 'finished')) {
      await Promise.all(ending().map((animation) => animation.finished.catch(() => {})));
    }
  });


// Shows the whole letter at once, as any key does, instead of waiting for it word by word. For tests
// of the opened page at rest; the arrival itself is tested in effects.spec.js.
export async function readNow(page) {
  await page.keyboard.press('Shift');
  await settled(page);
}

// Animations that change anything besides how see-through something is.
export const moving = (page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) =>
        animation.effect.getKeyframes().some((frame) => Object.keys(frame).some((key) => !['offset', 'computedOffset', 'easing', 'composite', 'opacity'].includes(key))),
      )
      .map((animation) => animation.animationName ?? animation.transitionProperty),
  );

// WCAG contrast of every visible piece of text against what is painted behind it. Where that is the
// room, it is held against the wall and the table alike, and the round if it touches it, all with a
// brush mark over them.
export const lowContrast = async (page, { flake, midway = false } = {}) => {
  await lettered(page);
  // `midway` measures a fade where the caller has stopped it, instead of waiting for it to end.
  if (!midway) await settled(page);
  return page.evaluate(async (flake) => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgba = (color) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = ([r, g, b, a], under) => [r, g, b].map((channel, i) => channel * a + under[i] * (1 - a));
    const light = (color) => {
      const [r, g, b] = color.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
    // The body has the colours on screen, even while they are still fading in.
    const root = getComputedStyle(document.body);
    const strokes = Number(getComputedStyle(document.querySelector('.room'), '::after').opacity);
    const painted = (name) => {
      const paint = over([255, 255, 255, strokes], rgba(root.getPropertyValue(name)));
      // Something falling behind the page: a flake of this colour and strength under the text.
      return flake ? over([...rgba(flake.color).slice(0, 3), flake.alpha], paint) : paint;
    };
    const wallAndTable = ['--wall', '--table'].map(painted);
    const round = document.querySelector('.room .round').getBoundingClientRect();
    // The table is in front of the round's foot.
    const roundFoot = Math.min(round.bottom, document.querySelector('.room .table').getBoundingClientRect().top);
    const room = (element) => {
      const box = element.getBoundingClientRect();
      const touches = box.left < round.right && box.right > round.left && box.top < roundFoot && box.bottom > round.top;
      return touches ? [...wallAndTable, painted('--round')] : wallAndTable;
    };
    const backgrounds = (element) => {
      const layers = [];
      for (let node = element; node && node !== document.body; node = node.parentElement) {
        // Sheets and strokes of paint are drawn just behind what they belong to.
        const brush = node.matches('.panel, .button, .choice, .topbar, .hat-open, .pot-open, .verse-slip, .thanks-slip') && getComputedStyle(node, '::before');
        if (brush && brush.display !== 'none') {
          const [r, g, b, a] = rgba(brush.backgroundColor);
          if (a * brush.opacity > 0) layers.push([r, g, b, a * brush.opacity]);
        }
        const color = rgba(getComputedStyle(node).backgroundColor);
        if (color[3] > 0) layers.push(color);
        if (layers.at(-1)?.[3] > 0.99) break;
      }
      const opaque = layers.at(-1)?.[3] > 0.99;
      return (opaque ? [layers.at(-1)] : room(element)).map((base) => layers.reduceRight((under, layer) => over(layer, under), base));
    };

    const failures = [];
    let checked = 0;
    let lowest = 21;
    const check = (element, color, label, opacity = 1) => {
      const [r, g, b, a] = rgba(color);
      for (const background of backgrounds(element)) {
        checked++;
        const value = ratio(over([r, g, b, a * opacity], background), background);
        lowest = Math.min(lowest, value);
        // With a flake behind it, headings are held to the bar WCAG sets for large text.
        const bar = flake && parseFloat(getComputedStyle(element).fontSize) >= 24 ? 3 : 4.5;
        if (value < bar) failures.push(`${label}: ${value.toFixed(2)}`);
      }
    };
    for (const element of document.querySelectorAll('body *')) {
      if (!element.checkVisibility() || element.closest('svg, iframe')) continue;
      const style = getComputedStyle(element);
      const text = [...element.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
      if (text) check(element, style.color, text.slice(0, 30));
      if (element.matches('input:not([type=radio], [type=checkbox]), textarea')) {
        if (element.value) check(element, style.color, `value of ${element.id}`);
        else {
          const hint = getComputedStyle(element, '::placeholder');
          check(element, hint.color, `placeholder of ${element.id}`, Number(hint.opacity));
        }
      }
    }
    return { checked, lowest, failures };
  }, flake);
};
