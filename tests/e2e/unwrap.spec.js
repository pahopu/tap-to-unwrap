import { expect, test } from '@playwright/test';
import { expectOpened, hashFor, lettered, sample, stage } from './helpers.js';

const url = `./${hashFor(sample)}`;

test('opens with a tap', async ({ page, hasTouch }) => {
  await page.goto(url);
  await expect(stage(page)).toHaveAttribute('data-state', 'closed');
  if (hasTouch) await page.locator('.globe').tap();
  else await page.locator('.globe').click();
  await expectOpened(page, sample.m);
});

test('opens with a drag alone', async ({ page }) => {
  await page.goto(url);
  await lettered(page);
  const box = await page.locator('.globe').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  // Released outside the globe, so no click happens.
  await page.mouse.move(box.x - 5, box.y - 5, { steps: 12 });
  await page.mouse.up();
  await expectOpened(page, sample.m);
});

for (const key of ['Enter', 'Space']) {
  test(`opens with the ${key} key`, async ({ page }) => {
    await page.goto(url);
    await page.locator('.globe').focus();
    await page.keyboard.press(key);
    await expectOpened(page, sample.m);
    await expect(page.locator('#card')).toBeFocused();
  });
}

test.describe('motion', () => {
  // A plain event carrying the reading works in every engine, unlike the DeviceMotionEvent constructor.
  const reading = `const reading = (x, y = 9.8, z = 0) => window.dispatchEvent(
    Object.assign(new Event('devicemotion'), { accelerationIncludingGravity: { x, y, z } }));`;

  const shake = (page) =>
    page.evaluate(`(async () => {
      ${reading}
      for (const x of [0, 20, -20]) {
        reading(x);
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    })()`);

  test('opens when the phone is shaken', async ({ page }) => {
    await page.goto(url);
    await shake(page);
    await expectOpened(page, sample.m);
  });

  test('a phone lying still stays closed', async ({ page }) => {
    await page.goto(url);
    await page.evaluate(`${reading} for (let i = 0; i < 20; i++) reading(0.2, 9.8, 0.1);`);
    await expect(stage(page)).toHaveAttribute('data-state', 'closed');
  });

  test.describe('where motion needs permission (iOS)', () => {
    test.skip(({ hasTouch }) => !hasTouch, 'only touch devices are asked');

    const fakePermission = (page, answer) =>
      page.addInitScript((value) => {
        DeviceMotionEvent.requestPermission = async () => {
          window.askedFromTap = navigator.userActivation.isActive;
          return value;
        };
      }, answer);

    test('asks only from a tap, then shaking works', async ({ page }) => {
      await fakePermission(page, 'granted');
      await page.goto(url);
      await expect(page.locator('#motion')).toBeVisible();
      expect(await page.evaluate(() => window.askedFromTap)).toBeUndefined();
      await page.locator('#motion').tap();
      expect(await page.evaluate(() => window.askedFromTap)).toBe(true);
      await expect(page.locator('#motion')).toBeHidden();
      await expect(page.locator('#hint')).toHaveText('Shake your phone, or tap or drag the globe');
      await shake(page);
      await expectOpened(page, sample.m);
    });

    test('the shaking button is gone once the gift is open, however it was opened', async ({ page }) => {
      await fakePermission(page, 'granted');
      await page.goto(url);
      await expect(page.locator('#motion')).toBeVisible();
      await page.locator('.globe').tap();
      await expectOpened(page, sample.m);
      await expect(page.locator('#motion')).toBeHidden();
    });

    test('a refused permission still leaves tapping', async ({ page }) => {
      await fakePermission(page, 'denied');
      await page.goto(url);
      await page.locator('#motion').tap();
      await expect(page.locator('#hint')).toHaveText('Shaking is off. Tap or drag the globe instead.');
      await page.locator('.globe').tap();
      await expectOpened(page, sample.m);
    });
  });

  test('a phone that already sends readings needs no button', async ({ page }) => {
    await page.goto(url);
    await page.evaluate(`${reading} reading(0);`);
    await expect(page.locator('#motion')).toBeHidden();
  });
});

test('opens on a browser with no motion sensor support', async ({ page }) => {
  await page.addInitScript(() => delete window.DeviceMotionEvent);
  await page.goto(url);
  await expect(page.locator('#motion')).toBeHidden();
  await expect(page.locator('#hint')).toHaveText('Tap or drag the globe');
  await page.locator('.globe').click();
  await expectOpened(page, sample.m);
});

test('a device that draws slowly does not wait longer for the message', async ({ page }) => {
  // Frames 400 ms apart on the page's own clock, handed out quickly, and counted.
  await page.addInitScript(() => {
    let queue = [];
    let clock = 0;
    window.frames400 = 0;
    window.requestAnimationFrame = (callback) => queue.push(callback);
    setInterval(() => {
      clock = Math.max(clock + 400, performance.now());
      window.frames400++;
      const due = queue;
      queue = [];
      for (const callback of due) callback(clock);
    }, 16);
    addEventListener('click', () => (window.tapped ??= window.frames400), true);
    new MutationObserver(() => {
      if (document.querySelector('.globe-stage[data-state=open]')) window.opened ??= window.frames400;
    }).observe(document, { attributeFilter: ['data-state'], subtree: true });
  });
  await page.goto(`./${hashFor(sample)}`);
  await page.locator('.globe').click();
  await expectOpened(page, sample.m);
  // About two and a half seconds of settling: some six of these frames, not the two dozen it takes at 100 ms a frame.
  expect(await page.evaluate(() => window.opened - window.tapped)).toBeLessThan(12);
});
