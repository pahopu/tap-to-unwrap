import { expect, test } from '@playwright/test';
import { expectOpened, fillForm, hashFor, sample } from './helpers.js';

const gift = `./${hashFor({ ...sample, k: 'cocoa' })}`;

// What the engine will actually do: `auto` takes after the parent.
const selectable = (page, selector) =>
  page.locator(selector).first().evaluate((start) => {
    for (let element = start; element; element = element.parentElement) {
      const style = getComputedStyle(element);
      const value = style.userSelect || style.webkitUserSelect;
      if (value && value !== 'auto') return value !== 'none';
    }
    return true;
  });

const selection = (page) => page.evaluate(() => window.getSelection().toString());
const menuBlocked = (page, selector) =>
  page.locator(selector).first().evaluate((element) => !element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));

async function open(page) {
  await page.goto(gift);
  await page.locator('.globe').click();
  await expectOpened(page, sample.m);
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
}

test('create page: controls and pickers do not select, fields do', async ({ page }) => {
  await page.goto('./');
  await page.locator('.choice:has(input[value=draw])').click();
  await page.locator('.suggest summary').click();
  for (const selector of ['.topbar', '#lang button', '.choice', 'legend', 'label[for=name]', '.suggest summary', '.chip', '.draw-label', '.meter', '#pad', '#undo', 'button[type=submit]']) {
    expect(await selectable(page, selector), selector).toBe(false);
  }
  for (const selector of ['#name', '#message']) expect(await selectable(page, selector), selector).toBe(true);
  await fillForm(page, sample);
  await page.locator('#message').selectText();
  expect(await page.locator('#message').evaluate((field) => field.value.slice(field.selectionStart, field.selectionEnd))).toBe(sample.m);
  await page.locator('.choice:has(input[value=flake])').click();
  await page.locator('button[type=submit]').click();
  await page.locator('#confirm').click();
  expect(await selectable(page, '#link')).toBe(true);
  await page.locator('#link').focus();
  expect(await page.locator('#link').evaluate((field) => field.selectionEnd - field.selectionStart === field.value.length)).toBe(true);
});

test('gift page: the gift and hints do not select; the name and message do', async ({ page }) => {
  await page.goto(gift);
  for (const selector of ['.for', '.globe', '.stand', '#hint']) expect(await selectable(page, selector), selector).toBe(false);
  expect(await selectable(page, '#who')).toBe(true);
  await open(page);
  for (const selector of ['#download', '#send-back']) expect(await selectable(page, selector), selector).toBe(false);
  for (const selector of ['#text', '#who', '.keepsake img']) expect(await selectable(page, selector), selector).toBe(true);
  for (const selector of ['#who', '#text']) {
    await page.evaluate(() => window.getSelection().removeAllRanges());
    await page.locator(selector).click({ clickCount: 3 });
    expect((await selection(page)).trim().length, selector).toBeGreaterThan(0);
  }
});

test('dragging across the gift selects nothing', async ({ page }) => {
  await open(page);
  for (const part of ['.globe', '.stand']) {
    await page.locator(part).evaluate((element) => element.scrollIntoView({ block: 'center' }));
    const box = await page.locator(part).boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(5, box.y - 60, { steps: 6 });
    await page.mouse.move(box.x + box.width, box.y + box.height + 150, { steps: 6 });
    await page.mouse.up();
    expect(await selection(page), part).toBe('');
  }
});

test('pictures cannot be dragged off; the keepsake can still be saved by a long press', async ({ page }) => {
  await open(page);
  for (const selector of ['.globe .scene img', '.stand', '.brand img']) await expect(page.locator(selector)).toHaveAttribute('draggable', 'false');
  const callout = await page.locator('.keepsake img').evaluate((image) => getComputedStyle(image).webkitTouchCallout ?? '');
  expect(callout).not.toBe('none');
  expect(await menuBlocked(page, '.keepsake img')).toBe(false);
  expect(await menuBlocked(page, '#text')).toBe(false);
});

test('a long press opens no menu on the gift or controls, but a right click still does', async ({ page }) => {
  await open(page);
  // Only touch screens are held back.
  const touch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  for (const selector of ['.globe', '.stand', '#send-back', '#lang button', '#brand']) {
    expect(await menuBlocked(page, selector), selector).toBe(touch);
  }
});

test('only the gift and pad hold on to a drag; the rest of the page scrolls and zooms', async ({ page }) => {
  await page.goto('./');
  await page.locator('.choice:has(input[value=draw])').click();
  const action = (selector) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).touchAction);
  const held = await page.evaluate(() => (CSS.supports('touch-action', 'pinch-zoom') ? 'pinch-zoom' : 'none'));
  expect(await action('#pad')).toBe(held);
  for (const selector of ['body', 'main', '#form', '.choices', '.draw']) expect(await action(selector), selector).toBe('auto');
  await page.goto(gift);
  for (const selector of ['.globe', '.stand']) expect(await action(selector), selector).toBe(held);
  for (const selector of ['body', '.globe-stage', '.for']) expect(await action(selector), selector).toBe('auto');
  expect(await page.locator('meta[name=viewport]').getAttribute('content')).not.toMatch(/user-scalable|maximum-scale/);
});

test('a finger dragged on the gift leaves the page still; elsewhere it scrolls', async ({ page, browserName, hasTouch }) => {
  test.skip(browserName !== 'chromium' || !hasTouch, 'real touch gestures can only be sent to Chromium');
  await page.setViewportSize({ width: 390, height: 500 });
  await open(page);
  // Room to scroll either way, whatever the fonts make of the layout: a still page must mean held, not stuck.
  await page.addStyleTag({ content: 'body { padding-block: 600px }' });
  const session = await page.context().newCDPSession(page);
  // Swipes up on an element and hands back a way to ask how far the page has moved since.
  const swipeUp = async (selector) => {
    await page.locator(selector).evaluate((element) => element.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(500);
    const before = await page.evaluate(() => scrollY);
    const box = await page.locator(selector).boundingBox();
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    // Raw touch events: Chromium's synthesized scroll gesture moves nothing on headless Linux.
    const touch = (type, at) => session.send('Input.dispatchTouchEvent', { type, touchPoints: at === undefined ? [] : [{ x, y: at }] });
    await touch('touchStart', y);
    for (let step = 1; step <= 12; step++) {
      await touch('touchMove', y - step * 10);
      await page.waitForTimeout(16);
    }
    await touch('touchEnd');
    const found = await page.evaluate(
      ([x, y]) => `under the finger: ${document.elementFromPoint(x, y)?.outerHTML.slice(0, 60)}; scrollY ${scrollY} of ${document.body.scrollHeight - innerHeight}`,
      [x, y],
    );
    return { moved: async () => (await page.evaluate(() => scrollY)) - before, found };
  };

  // The message first: it proves a swipe does scroll here, so a still page over the gift means something.
  const text = await swipeUp('#text');
  await expect.poll(text.moved, { message: text.found }).toBeGreaterThan(50);
  const globe = await swipeUp('.globe');
  // Give a scroll that should not happen the time to show up.
  await page.waitForTimeout(1000);
  expect(await globe.moved(), globe.found).toBe(0);
  expect(await selection(page)).toBe('');
});
