import { expect, test } from '@playwright/test';
import { hashFor, lowContrast, readNow, sample, scenes } from './helpers.js';

const envelope = { z: 'goat', n: sample.n, m: sample.m };
const globeLink = (extra) => `./${hashFor({ ...sample, ...extra })}`;
const envelopeLink = `./${hashFor(envelope, 'lucky-envelope')}`;
const falling = (page) => page.locator('.falling');
// The page drops the falling where it costs frames, as on a test machine with no graphics processor.
// These tests are about what falls, so they tell it to stay whatever it costs.
const keepWhateverItCosts = (page) =>
  page.addInitScript(() => addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--falling-tolerance', '1000')));
test.beforeEach(({ page }) => keepWhateverItCosts(page));
// Kept is decided by frames drawn, not by the clock: the page counts at least five gaps without the
// falling and five with it, a dozen frames in all. A cold WebKit with no graphics processor, sharing
// its machine, can take a second over one, far past the usual 5 s. So allow for a dozen such frames.
// Even its arrival waits for the first half of those, and a new WebKit can stall for seconds on a
// frame. Name the kind after a change of gift, or the one that is leaving can answer for the new one.
const arrived = (page, kind) =>
  expect(kind ? page.locator(`.falling[data-kind="${kind}"]`) : falling(page)).toHaveAttribute('data-kept', '', { timeout: 15_000 });
const openGlobe = async (page) => {
  await page.locator('.globe').click();
  await expect(page.locator('.globe-stage')).toHaveAttribute('data-state', 'open');
};
const openEnvelope = async (page) => {
  await page.locator('.hit-seal').click();
  await page.locator('.hit-letter').click();
  await expect(page.locator('.envelope-stage')).toHaveAttribute('data-state', 'open');
};
const openBox = async (page) => {
  await page.locator('.hit-ribbon').click();
  await page.locator('.hit-lid').click();
  await page.locator('.read-all').click();
  await expect(page.locator('.box-stage')).toHaveAttribute('data-state', 'open');
};
const openCake = async (page) => {
  // The candles go out one by one.
  for (const candle of await page.locator('.hit-candle').all()) await candle.click();
  await expect(page.locator('.cake-stage')).toHaveAttribute('data-state', 'open');
};
const openFlowers = async (page) => {
  await page.locator('.hit-left').click();
  await page.locator('.hit-right').click();
  await expect(page.locator('.flower-stage')).toHaveAttribute('data-state', 'open');
};
const openHat = async (page) => {
  await page.locator('.hit-hat').click();
  await expect(page.locator('.flower-stage')).toHaveAttribute('data-state', 'open');
};
const openPot = async (page) => {
  await page.locator('.hit-can').click();
  await expect(page.locator('.flower-stage')).toHaveAttribute('data-state', 'open', { timeout: 15_000 });
};
const animations = (page) =>
  falling(page).evaluate((layer) =>
    layer.getAnimations({ subtree: true }).filter((animation) => ['fall', 'sway'].includes(animation.animationName)).map(({ playState, playbackRate }) => `${playState} ${playbackRate}`),
  );
const kinds = async (page) => [...new Set(await animations(page))];

for (const [name, link, kind, open] of [
  ['snow globe', globeLink(), 'snow', openGlobe],
  ['lucky envelope', envelopeLink, 'petals', openEnvelope],
  ['chocolate box', `./${hashFor({ n: sample.n, m: sample.m }, 'chocolate-box')}`, 'confetti', openBox],
  ['birthday cake', `./${hashFor({ n: sample.n, m: sample.m }, 'birthday-cake')}`, 'confetti', openCake],
  ['flowers', `./${hashFor({ n: sample.n, m: sample.m }, 'flowers')}`, 'petals', openFlowers],
  ['flowers under a hat', `./${hashFor({ w: 'hat', n: sample.n, m: sample.m }, 'flowers')}`, 'petals', openHat],
  ['flowers in a pot', `./${hashFor({ w: 'pot', n: sample.n, m: sample.m }, 'flowers')}`, 'petals', openPot],
]) {
  test(`${name}: ${kind} fall behind the page and never take a touch`, async ({ page }) => {
    await page.goto(link);
    await arrived(page);
    await expect(falling(page)).toHaveAttribute('data-kind', kind);
    await expect(falling(page)).toHaveCSS('z-index', '-1');
    await expect(falling(page)).toHaveCSS('pointer-events', 'none');
    await expect(falling(page)).toHaveAttribute('aria-hidden', 'true');
    const count = await falling(page).locator('span').count();
    expect(count).toBeGreaterThanOrEqual(12);
    expect(count).toBeLessThanOrEqual(26);
    // Whatever is under a finger, it is never a flake.
    const hits = await page.evaluate(() =>
      [...document.querySelectorAll('.falling b')].filter((flake) => {
        const box = flake.getBoundingClientRect();
        return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('.falling');
      }).length,
    );
    expect(hits).toBe(0);
    expect(await kinds(page)).toEqual(['running 1']);
  });

  test(`${name}: ${kind} ease off once the message is open`, async ({ page }) => {
    await page.goto(link);
    await arrived(page);
    await open(page);
    await expect(falling(page)).toHaveAttribute('data-calm', '');
    await expect.poll(() => kinds(page)).toEqual(['running 0.6']);
    await expect(falling(page).locator('span').nth(1)).toHaveCSS('opacity', '0');
    await expect(falling(page).locator('span').nth(0)).toHaveCSS('opacity', '1');
  });

  test(`${name}: ${kind} stop while the page is hidden`, async ({ page }) => {
    await page.goto(link);
    await arrived(page);
    const hide = (hidden) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await hide(true);
    await expect.poll(() => kinds(page)).toEqual(['paused 1']);
    await hide(false);
    await expect.poll(() => kinds(page)).toEqual(['running 1']);
  });
}

test('only a gift has something falling, and it goes when the gift does', async ({ page }) => {
  await frames(page, 17, 17);
  await page.goto('./');
  await expect(page.locator('#form')).toBeVisible();
  await timeToArrive(page);
  await expect(falling(page)).toHaveCount(0);
  await page.goto(globeLink());
  await arrived(page);
  await expect(falling(page)).toHaveCount(1);
  await page.evaluate((hash) => (location.hash = hash), hashFor(envelope, 'lucky-envelope'));
  await arrived(page, 'petals');
  await expect(falling(page)).toHaveAttribute('data-kind', 'petals');
  await expect(falling(page)).toHaveCount(1);
  await page.evaluate(() => (location.hash = '#broken'));
  await expect(falling(page)).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-falling');
});

// The strongest each colour of flake gets, read off the page itself.
const strongest = (page) =>
  falling(page).evaluate((layer) => {
    const flakes = [...layer.querySelectorAll('b')].map((flake) => {
      const { backgroundColor, opacity } = getComputedStyle(flake);
      return [layer.dataset.kind === 'snow' ? '#ffffff' : backgroundColor, Number(opacity)];
    });
    return [...new Map(flakes)].map(([color, alpha]) => ({ color, alpha }));
  });

// Pink mixed into the dark green turns grey-brown unless there is enough of it, and strong enough.
test('lucky envelope: a petal still reads as blossom pink against the wall and the table', async ({ page }) => {
  await page.goto(envelopeLink);
  await arrived(page);
  const mixed = (ground) => falling(page).evaluate((layer, ground) => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const flake = getComputedStyle(layer.querySelector('b'));
    context.fillStyle = getComputedStyle(document.body).getPropertyValue(ground);
    context.fillRect(0, 0, 1, 1);
    context.fillStyle = flake.backgroundColor;
    context.globalAlpha = Number(flake.opacity);
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data];
  }, ground);
  // The blossoms on the branch are a rose red leaning to blue, around 345 degrees of hue.
  for (const ground of ['--wall', '--table']) {
    const [r, g, b] = await mixed(ground);
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const hue = 360 - (60 * (b - g)) / chroma;
    expect(Math.max(r, g, b)).toBe(r);
    expect(chroma).toBeGreaterThan(55);
    expect(hue).toBeGreaterThan(330);
    expect(hue).toBeLessThan(355);
  }
});

for (const [name, id, data, open] of [
  ...scenes.map((s) => [s, 'snow-globe', { ...sample, s }, openGlobe]),
  ['tet', 'lucky-envelope', envelope, openEnvelope],
  ...['lotus', 'mai', 'blush'].map((e) => [`${e} envelope`, 'lucky-envelope', { e, n: envelope.n, m: envelope.m }, openEnvelope]),
  ...['blossom', 'midnight', 'sunny'].map((b) => [`${b} box`, 'chocolate-box', { b, n: sample.n, m: sample.m }, openBox]),
  ...['strawberry', 'midnight', 'cupcakes'].map((c) => [`${c} cake`, 'birthday-cake', { c, n: sample.n, m: sample.m }, openCake]),
  ['flowers', 'flowers', { n: sample.n, m: sample.m }, openFlowers],
  ['flowers under a hat', 'flowers', { w: 'hat', n: sample.n, m: sample.m }, openHat],
  ['flowers in a pot', 'flowers', { w: 'pot', n: sample.n, m: sample.m }, openPot],
]) {
  test(`${name}: text still meets AA with a flake behind it`, async ({ page }) => {
    const passes = async () => {
      await arrived(page);
      for (const flake of await strongest(page)) {
        expect(flake.alpha).toBeGreaterThan(0.1);
        const { checked, failures } = await lowContrast(page, { flake });
        expect(checked).toBeGreaterThan(4);
        expect(failures).toEqual([]);
      }
    };
    await page.goto(`./${hashFor(data, id)}`);
    await passes();
    await open(page);
    await readNow(page);
    await passes();
    // And while it waits for its time.
    await page.goto(`./${hashFor({ ...data, o: 1_900_000_000 }, id)}`);
    await page.reload();
    await expect(page.locator('.countdown')).toBeVisible();
    await passes();
  });
}

// Frames that take `without` ms, or `within` ms while something is falling: a device under test.
const frames = (page, without, within) =>
  page.addInitScript(
    ([plain, laden]) => {
      let clock = 0;
      window.requestAnimationFrame = (callback) =>
        setTimeout(() => {
          clock += document.querySelector('.falling') ? laden : plain;
          callback(clock);
        }, 4);
    },
    [without, within],
  );
// The falling joins only after the page has timed some frames, 30 at the most, so finding none means
// something only once more than that have passed. Call this with the page drawn, so that the site's
// count is already under way. On the faked frames they take next to no time, however slow the machine.
const timeToArrive = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        let left = 40;
        const step = () => (left-- ? requestAnimationFrame(step) : resolve());
        step();
      }),
  );

test.describe('with Reduce motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing falls', async ({ page }) => {
    await frames(page, 17, 17);
    for (const [link, gift] of [[globeLink(), '.globe-stage'], [envelopeLink, '.envelope-stage']]) {
      await page.goto(link);
      await expect(page.locator(gift)).toBeVisible();
      await timeToArrive(page);
      await expect(falling(page)).toHaveCount(0);
    }
    // The wait is long enough: without Reduce motion the falling has come by the end of it.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.reload();
    await expect(page.locator('.envelope-stage')).toBeVisible();
    await timeToArrive(page);
    expect(await falling(page).count()).toBe(1);
  });
});

// Where it is turned away, the falling is there for only a few frames: too brief to catch by looking.
const noteTheFalling = (page) =>
  page.addInitScript(() =>
    new MutationObserver(() => {
      window.fell ||= document.documentElement.hasAttribute('data-falling');
    }).observe(document, { attributeFilter: ['data-falling'], subtree: true }),
  );
// On a timer: polling by frames would draw frames of its own on the faked clock, and be measured.
const itCame = (page) => page.waitForFunction(() => window.fell, null, { polling: 50 });

test.describe('what the falling costs', () => {
  // The page as shipped, without the override above.
  const shipped = async (context, without, within) => {
    const page = await context.newPage();
    await frames(page, without, within);
    await noteTheFalling(page);
    await page.goto(globeLink());
    return page;
  };

  test('it goes away again where it slows the page down', async ({ context }) => {
    const page = await shipped(context, 17, 33);
    await itCame(page);
    await expect(falling(page)).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-falling');
  });

  test('a slow device is not held to it for long before the answer', async ({ context }) => {
    const page = await context.newPage();
    await frames(page, 400, 900);
    // Counts the callbacks while something is falling: the check's own and the globe's snow.
    await page.addInitScript(() => {
      const next = window.requestAnimationFrame;
      window.laden = 0;
      window.requestAnimationFrame = (callback) =>
        next((now) => {
          if (document.querySelector('.falling')) window.laden++;
          callback(now);
        });
    });
    await noteTheFalling(page);
    await page.goto(globeLink());
    await itCame(page);
    await expect(falling(page)).toHaveCount(0);
    expect(await page.evaluate(() => window.laden)).toBeLessThan(20);
  });

  test('it stays where the page runs as well with it, fast or slow', async ({ context }) => {
    for (const pace of [17, 33]) {
      const page = await shipped(context, pace, pace);
      await arrived(page);
      await page.close();
    }
  });
});
