import { expect, test } from '@playwright/test';
import { CREATE, hashFor, sample } from './helpers.js';

const message = 'Giáng sinh an lành nhé, Na ơi!';
const gifts = [
  {
    id: 'snow-globe',
    data: { ...sample, m: message },
    holder: '.globe-wrap',
    art: ['.globe', '.stand'],
    fragile: /village-[\w-]{8}\.webp/,
    stage: '.globe-stage',
  },
  {
    id: 'lucky-envelope',
    data: { z: 'goat', n: sample.n, m: message },
    holder: '.envelope',
    art: ['.picture-stack'],
    fragile: /pocket-[\w-]{8}\.webp/,
    stage: '.envelope-stage',
  },
  {
    id: 'chocolate-box',
    data: { n: sample.n, m: message },
    holder: '.box',
    art: ['.picture-stack'],
    fragile: /blossom-tray-[\w-]{8}\.webp/,
    stage: '.box-stage',
  },
  {
    id: 'birthday-cake',
    data: { n: sample.n, m: message },
    holder: '.cake',
    art: ['.picture-stack'],
    fragile: /strawberry-cake-[\w-]{8}\.webp/,
    stage: '.cake-stage',
  },
  {
    id: 'flowers',
    data: { n: sample.n, m: message },
    holder: '.bouquet',
    art: ['.picture-stack'],
    fragile: /rose-[\w-]{8}\.webp/,
    stage: '.flower-stage',
  },
  {
    name: 'flowers under a hat',
    id: 'flowers',
    data: { w: 'hat', n: sample.n, m: message },
    holder: '.bouquet',
    art: ['.picture-stack'],
    fragile: /hat-inside-[\w-]{8}\.webp/,
    stage: '.flower-stage',
  },
  {
    name: 'flowers in a pot',
    id: 'flowers',
    data: { w: 'pot', n: sample.n, m: message },
    holder: '.bouquet',
    art: ['.picture-stack'],
    fragile: /pot-body-[\w-]{8}\.webp/,
    stage: '.flower-stage',
  },
];
const address = ({ id, data }, extra) => `./${hashFor({ ...data, ...extra }, id)}`;

// Holds matching requests until `release` is called: a connection as slow as the test needs.
async function hold(page, pattern) {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route(pattern, async (route) => {
    await held;
    await route.continue();
  });
  return release;
}
const boxes = (page, selectors) =>
  Promise.all(selectors.map((selector) => page.locator(selector).evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x, y, width, height].map(Math.round);
  })));
const delay = (locator) => locator.evaluate((element) => getComputedStyle(element).animationDelay);
const bowMoves = (locator) => locator.evaluate((element) => element.getAnimations().map((animation) => animation.animationName));

test('a bow shows while the page itself is still on its way', async ({ page }) => {
  const release = await hold(page, '**/*.js');
  await page.goto(address(gifts[0]), { waitUntil: 'commit' });
  const boot = page.locator('.boot');
  // It waits a moment before showing, so a quick visit never sees it.
  expect(await delay(boot)).toBe('0.35s');
  await expect(boot).toHaveCSS('opacity', '1');
  await expect(boot).toContainText('Your gift is on its way');
  await expect(boot).toContainText('Quà đang trên đường tới');
  expect(await bowMoves(boot.locator('.bow'))).toEqual(['sway-bow']);
  release();
  await expect(boot).toHaveCount(0);
});

test('if the script never arrives, the visitor is told so rather than left with the logo', async ({ page }) => {
  await page.route('**/*.js', (route) => route.abort());
  await page.goto(address(gifts[0]));
  const boot = page.locator('.boot');
  await expect(boot).toHaveCSS('opacity', '1');
  await expect(boot).toContainText('Your gift is on its way');
  // The second line comes after ten seconds; finishing the animations stands in for waiting.
  const later = boot.locator('.later').first();
  await expect(later).toHaveCSS('opacity', '0');
  await page.evaluate(() => document.getAnimations().filter((a) => a.effect.getTiming().iterations === 1).forEach((a) => a.finish()));
  await expect(later).toHaveCSS('opacity', '1');
  await expect(later).toContainText('Reload the page');
});

test('a soft line holds the heading’s place while the lettering is on its way', async ({ page }) => {
  const release = await hold(page, '**/*.woff2');
  await page.goto(address(gifts[0]), { waitUntil: 'commit' });
  const heading = page.locator('.recipient h1');
  const line = () => heading.evaluate((element) => Number(getComputedStyle(element, '::after').opacity));
  await expect.poll(line, { intervals: [100] }).toBeGreaterThan(0.5);
  release();
  await expect(page.locator('html')).not.toHaveAttribute('data-fonts');
  await expect(heading).toBeVisible();
  expect(await heading.evaluate((element) => getComputedStyle(element, '::after').content)).toBe('none');
});

for (const gift of gifts) {
  test.describe(gift.name ?? gift.id, () => {
    test('a wrapped shape holds the place, then the pictures fade in without a jump', async ({ page }) => {
      const release = await hold(page, '**/*.webp');
      await page.goto(address(gift), { waitUntil: 'commit' });
      const holder = page.locator(gift.holder);
      const wrapping = holder.locator('> .wrapping');
      await expect(holder).toHaveAttribute('data-art', 'loading');
      expect(['0.35s', '0s']).toContain(await delay(wrapping));
      await expect(wrapping).toHaveCSS('opacity', '1');
      await expect(wrapping).toContainText('Your gift is on its way');
      expect(await bowMoves(wrapping.locator('.bow'))).toEqual(['sway-bow']);
      for (const art of gift.art) await expect(page.locator(art)).toHaveCSS('opacity', '0');
      const measured = [...gift.art, '.hint'];
      const before = await boxes(page, measured);
      release();
      await expect(wrapping).toHaveCount(0);
      await expect(holder).not.toHaveAttribute('data-art');
      for (const art of gift.art) await expect(page.locator(art)).toHaveCSS('opacity', '1');
      expect(await boxes(page, measured)).toEqual(before);
    });

    test('pictures already here are simply shown', async ({ page }) => {
      await page.goto(address(gift), { waitUntil: 'networkidle' });
      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.locator(`${gift.holder} > .wrapping`)).toHaveCount(0);
      await expect(page.locator(gift.holder)).not.toHaveAttribute('data-art');
      await expect(page.locator('.art-notice:visible')).toHaveCount(0);
    });

    test('a picture that fails can be tried again', async ({ page }) => {
      await page.route(gift.fragile, (route) => route.abort());
      await page.goto(address(gift));
      const holder = page.locator(gift.holder);
      await expect(holder).toHaveAttribute('data-art', 'failed');
      await expect(page.locator('.art-notice').first()).toContainText('The picture did not arrive.');
      await page.unroute(gift.fragile);
      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(holder).not.toHaveAttribute('data-art');
      await expect(page.locator('.art-notice:visible')).toHaveCount(0);
      for (const art of gift.art) await expect(page.locator(art)).toHaveCSS('opacity', '1');
    });

    test('the message can still be reached without the picture', async ({ page }) => {
      await page.route(gift.fragile, (route) => route.abort());
      await page.goto(address(gift));
      await page.getByRole('button', { name: 'Open without the picture' }).click();
      await expect(page.locator(gift.stage)).toHaveAttribute('data-state', 'open');
      await expect(page.locator('#text')).toBeVisible();
      expect(await page.locator('#text').textContent()).toBe(message);
      await expect(page.locator('.art-notice .skip').first()).toBeHidden();
    });

    test('before its time there is no way round, and one appears when the time comes', async ({ page }) => {
      const due = Date.UTC(2027, 1, 5, 17);
      await page.clock.install({ time: new Date(due - 5000) });
      await page.route(gift.fragile, (route) => route.abort());
      await page.goto(address(gift, { o: due / 1000 }));
      await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
      await expect(page.locator('.art-notice .skip').first()).toBeHidden();
      await page.clock.runFor(6000);
      await expect(page.locator('.art-notice .skip').first()).toBeVisible();
    });

    test('a picture that never comes gets the same way out', async ({ page }) => {
      await page.clock.install();
      const release = await hold(page, gift.fragile);
      await page.goto(address(gift), { waitUntil: 'commit' });
      await expect(page.locator(gift.holder)).toHaveAttribute('data-art', 'loading');
      await expect(page.locator('.art-notice').first()).toBeHidden();
      await page.clock.fastForward(16_000);
      await expect(page.locator('.art-notice').first()).toBeVisible();
      release();
      await expect(page.locator('.art-notice').first()).toBeHidden();
    });
  });
}

test('a present that fails to load can be tried again', async ({ page }) => {
  const present = /keep-cocoa-[\w-]{8}\.webp/;
  await page.route(present, (route) => route.abort());
  await page.goto(address(gifts[0], { k: 'cocoa' }));
  await page.locator('.globe').click();
  const retry = page.locator('.keepsake .art-notice .retry');
  await expect(retry).toBeVisible();
  await expect(page.locator('#text')).toBeVisible();
  await page.unroute(present);
  await retry.click();
  await expect(page.locator('#keepsake')).not.toHaveAttribute('data-art');
  expect(await page.locator('#keepsake img').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
});

test('the create page marks each picture’s place until it is in', async ({ page }) => {
  const release = await hold(page, '**/*.webp');
  await page.goto(CREATE, { waitUntil: 'commit' });
  const tile = page.locator('input[name=scene][value=village] + .picture img');
  await expect(tile).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.08)');
  const stand = page.locator('input[name=base][value=walnut] + .picture img');
  const before = await boxes(page, ['input[name=scene][value=village] + .picture img', 'input[name=base][value=walnut] + .picture img']);
  expect(before[0][3]).toBe(before[0][2]);
  expect(before[1][3]).toBeGreaterThan(0);
  release();
  await expect(tile).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(stand).toHaveAttribute('data-loaded', '');
  expect(await boxes(page, ['input[name=scene][value=village] + .picture img', 'input[name=base][value=walnut] + .picture img'])).toEqual(before);
});

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the wait holds still', async ({ page }) => {
    const release = await hold(page, '**/*.webp');
    await page.goto(address(gifts[0]), { waitUntil: 'commit' });
    const bow = page.locator('.wrapping .bow');
    await expect(bow).toBeVisible();
    expect(await bowMoves(bow)).toEqual([]);
    release();
    await expect(page.locator('.wrapping')).toHaveCount(0);
  });
});
