// Regressions found by going through the finished site as a first-time user.
import { expect, test } from '@playwright/test';
import { CREATE, createLink, fillForm, hashFor, keepsakes, once, pictures, readNow, sample, settled } from './helpers.js';
import { encodeLink } from '../../src/shared/link.js';

const envelope = { z: 'goat', n: 'Bé Thử Nghiệm', m: 'Năm mới an khang!' };
const DRAFT_KEY = 'tap-to-unwrap:draft';

async function openGift(page, gift) {
  if (gift === 'snow-globe') await page.locator('.globe').click();
  else {
    await page.locator('.hit-seal').click();
    await page.locator('.hit-letter').click();
  }
  await expect(page.locator('#text')).toBeVisible();
}

test('what was typed survives a reload and leaving the page, and can be cleared', async ({ page, context, baseURL }) => {
  const requests = [];
  page.on('request', (request) => requests.push(request.url() + (request.postData() ?? '')));
  await page.goto(CREATE);
  await expect(page.locator('#clear-draft')).toBeHidden();
  await page.locator('input[value=lucky-envelope]').check({ force: true });
  await fillForm(page, { n: 'Bé Na', m: 'Chưa viết xong' });
  // The keepsakes glide to their place after the gift changes; a forced click does not wait for that.
  await settled(page);
  await page.locator('input[name=keepsake][value=flowers]').check({ force: true });
  await page.locator('#timed summary').click();
  await page.locator('input[value=custom]').check();
  await page.locator('#at').fill('2030-01-02T03:04');

  for (const leave of [() => page.reload(), async () => { await page.goto('about:blank'); await page.goto('./'); }]) {
    await leave();
    await expect(page.locator('input[value=lucky-envelope]')).toBeChecked();
    await expect(page.locator('#name')).toHaveValue('Bé Na');
    await expect(page.locator('#message')).toHaveValue('Chưa viết xong');
    await expect(page.locator('input[name=keepsake][value=flowers]')).toBeChecked();
    await expect(page.locator('#at')).toBeVisible();
    await expect(page.locator('#at')).toHaveValue('2030-01-02T03:04');
  }
  // It stays on the device: nothing in a request, a cookie or the address.
  expect(requests.join(' ')).not.toContain('Na');
  expect(await context.cookies()).toEqual([]);
  expect(page.url()).toBe(new URL('./', baseURL).href);

  await page.locator('#clear-draft').click();
  await expect(page.locator('#name')).toHaveValue('');
  await expect(page.locator('#message')).toHaveValue('');
  expect(await page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY)).toBeNull();
  await page.locator('#undo-clear').click();
  await expect(page.locator('#name')).toHaveValue('Bé Na');
  await page.locator('#clear-draft').click();
  await page.reload();
  await expect(page.locator('#message')).toHaveValue('');
});

test('a drawing is part of the draft', async ({ page }) => {
  await page.goto(CREATE);
  await page.locator('input[value=draw]').check({ force: true });
  const pad = page.locator('#pad');
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.boundingBox();
  await page.mouse.move(box.x + 30, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 120, { steps: 4 });
  await page.mouse.up();
  const drawn = await pad.locator('path').getAttribute('d');
  await page.reload();
  expect(await pad.locator('path').getAttribute('d')).toBe(drawn);
});

test('a damaged or blocked draft store leaves the form usable', async ({ page }) => {
  // With no gift to go by, the one it starts with follows the date, so this names a day outside Tết.
  await page.clock.setFixedTime(new Date('2026-12-20T12:00:00+07:00'));
  await page.addInitScript((key) => localStorage.setItem(key, '{"gift":"nope","name":5,"picked":{"snow-globe":{"scene":"x"}}'), DRAFT_KEY);
  await page.goto('./');
  await expect(page.locator('input[value=village]')).toBeChecked();
  await page.addInitScript((key) => localStorage.setItem(key, '{"gift":"nope","name":5,"picked":{"snow-globe":{"scene":"x"}}}'), DRAFT_KEY);
  await page.reload();
  await expect(page.locator('input[value=village]')).toBeChecked();
  await expect(page.locator('#name')).toHaveValue('');
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get: () => { throw new Error('blocked'); } }));
  await page.reload();
  await fillForm(page, sample);
  await page.locator('button[type=submit]').click();
  await expect(page.locator('#preview')).toBeVisible();
});

for (const [gift, data] of [['snow-globe', sample], ['lucky-envelope', envelope]]) {
  test(`"send one back" from a ${gift} starts with that gift`, async ({ page }) => {
    // A half-written gift of the other kind is waiting on this device.
    await page.goto('./');
    await page.locator(`input[value=${gift === 'snow-globe' ? 'lucky-envelope' : 'snow-globe'}]`).check({ force: true });
    await fillForm(page, { n: 'Dở', m: 'đang viết' });
    await page.goto(`./${hashFor(data, gift)}`);
    await openGift(page, gift);
    await page.getByRole('link', { name: 'Send one back' }).click();
    await expect(page.locator(`input[name=gift][value=${gift}]`)).toBeChecked();
    await expect(page.locator('#message')).toHaveValue('đang viết');
    await page.reload();
    await expect(page.locator(`input[name=gift][value=${gift}]`)).toBeChecked();
  });
}

for (const [format, good] of [['1', hashFor(sample)], ['2', encodeLink('snow-globe', sample)]]) test(`a format ${format} link a chat app has added to still opens, and a cut one does not`, async ({ page }) => {
  const mangled = ['.', ')', ',', '>', '"', '”', '。', '!!', '🎁', '%20', '/', '\u200b', '?fbclid=abc', '&utm_source=x'].map((tail) => good + tail);
  mangled.push(`${good.slice(0, 40)}%20${good.slice(40)}`, good.replaceAll('/', '%2F'));
  for (const hash of mangled) {
    await page.goto('about:blank');
    await page.goto(`./${hash}`);
    await expect(page.locator('#who'), hash).toHaveText(sample.n);
  }
  await page.goto('about:blank');
  await page.goto(`./${good.slice(0, -6)}`);
  await expect(page.locator('.broken')).toBeVisible();
});

test('the logo inside the preview goes back to the form instead of loading one in the frame', async ({ page }) => {
  await page.goto(CREATE);
  await fillForm(page, sample);
  await page.locator('button[type=submit]').click();
  const frame = page.frameLocator('#preview iframe');
  await expect(frame.locator('#who')).toBeVisible();
  await frame.locator('#brand').click();
  await expect(page.locator('#preview')).toBeHidden();
  await expect(page.locator('#message')).toHaveValue(sample.m);
});

// Twice the usual text size, as some people set their phone.
const enlarge = (page) => page.addStyleTag({ content: ':root { font-size: 200%; }' });

for (const gift of ['snow-globe', 'lucky-envelope', 'chocolate-box', 'birthday-cake', 'flowers']) {
  test(`the ${gift} form holds together with very large text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(CREATE);
    await page.locator(`input[name=gift][value=${gift}]`).check({ force: true });
    await enlarge(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    // No label spills out of its tile into its neighbour.
    const spilling = await page.locator('.choice').evaluateAll((tiles) =>
      tiles.filter((tile) => tile.scrollWidth > tile.clientWidth + 1).map((tile) => tile.textContent.trim()),
    );
    expect(spilling).toEqual([]);
  });
}

test('the countdown numbers stay inside their tiles with very large text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const o = Math.floor(Date.now() / 1000) + 400 * 86400;
  await page.goto(`./${hashFor({ ...sample, o })}`);
  await enlarge(page);
  const spilling = await page.locator('.unit').evaluateAll((units) =>
    units.filter((unit) => !unit.hidden && [...unit.children].some((child) => child.scrollWidth > unit.clientWidth)).map((unit) => unit.dataset.unit),
  );
  expect(spilling).toEqual([]);
});

for (const [gift, data] of [['snow-globe', { ...sample, k: 'cocoa' }], ['lucky-envelope', envelope]]) {
  test(`a ${gift} keeps its present when the network drops after the first touch`, async ({ page, context }) => {
    await page.goto(`./${hashFor(data, gift)}`, { waitUntil: 'networkidle' });
    const painting = page.waitForResponse(/keep-/);
    if (gift === 'snow-globe') await page.locator('.globe').click();
    else await page.locator('.hit-seal').click();
    await (await painting).finished();
    // Fetched ahead: the message is not out yet.
    await expect(page.locator('#text')).toBeHidden();
    await context.setOffline(true);
    if (gift === 'lucky-envelope') await page.locator('.hit-letter').click();
    await expect.poll(() => page.locator('#keepsake img').evaluate((image) => image.naturalWidth).catch(() => 0)).toBeGreaterThan(0);
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()]);
    expect(download.suggestedFilename()).toMatch(/\.png$/);
  });
}

test('a present that cannot be fetched is reported, and arrives when the network returns', async ({ page }) => {
  let down = true;
  await page.route(/keep-/, (route) => (down ? route.abort() : route.continue()));
  await page.goto(`./${hashFor({ ...sample, k: 'cocoa' })}`);
  await openGift(page, 'snow-globe');
  await page.locator('#download').click();
  await expect(page.locator('.save-status')).toHaveText('Could not save the picture. Check your connection and try again.');
  down = false;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => page.locator('#keepsake img').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()]);
  expect(download.suggestedFilename()).toBe('cocoa.png');
  await expect(page.locator('.save-status')).toHaveText('');
});

// How far the middle of each picture is from the middle of the circle or square holding it.
const offCentre = (page, selector) =>
  page.locator(selector).evaluateAll((holders) =>
    holders.map((holder) => {
      const outer = holder.getBoundingClientRect();
      const inner = holder.firstElementChild.getBoundingClientRect();
      return Math.max(
        Math.abs(inner.x + inner.width / 2 - outer.x - outer.width / 2),
        Math.abs(inner.y + inner.height / 2 - outer.y - outer.height / 2),
      );
    }),
  );

test('every picture on the create page sits in the middle of its circle', async ({ page }) => {
  await page.goto(CREATE);
  for (const gift of ['snow-globe', 'lucky-envelope']) {
    await page.locator(`input[name=gift][value=${gift}]`).check({ force: true });
    await pictures(page);
    const distances = await offCentre(page, '.choice input[name=keepsake] + .picture');
    expect(distances.length).toBeGreaterThan(2);
    expect(Math.max(...distances), gift).toBeLessThan(1);
  }
});

const drawing = Buffer.from([3, 10, 10, 200, 10, 100, 200]).toString('base64url');
const cards = [
  ...keepsakes.map((k) => ['snow-globe', k]),
  ...['blossom', 'mai', 'flowers', 'draw'].map((k) => ['lucky-envelope', k]),
];
for (const [gift, k] of cards) {
  test(`the ${k} sits in the middle of the ${gift} card`, async ({ page }) => {
    const data = { ...(gift === 'snow-globe' ? sample : envelope), k };
    await page.goto(`./${hashFor(data, gift)}${k === 'draw' ? `/${drawing}` : ''}`);
    await openGift(page, gift);
    await expect(page.locator('#keepsake > *')).toHaveCount(1);
    await pictures(page);
    // The card unfolds in three dimensions, and WebKit's two readings part by a pixel while it moves.
    await readNow(page);
    expect((await offCentre(page, '#keepsake'))[0]).toBeLessThan(1);
  });
}

test('names and messages in right-to-left scripts keep their punctuation in place', async ({ page }) => {
  for (const [gift, base] of [['snow-globe', { s: 'village' }], ['lucky-envelope', { z: 'goat' }]]) {
    await page.goto(`./${hashFor({ ...base, n: 'ليلى!', m: 'كل عام وأنت بخير!' }, gift)}`);
    await openGift(page, gift);
    const direction = (locator) => locator.evaluate((element) => getComputedStyle(element).direction);
    expect(await direction(page.locator('h1 bdi'))).toBe('rtl');
    expect(await direction(page.locator('#text'))).toBe('rtl');
    if (gift === 'lucky-envelope') {
      expect(await direction(page.locator('.note .dear bdi'))).toBe('rtl');
      await expect(page.locator('.note .dear')).toHaveText('Dear ليلى!,');
    }
  }
});

test('the Vietnamese envelope calls the letter by one name', once, async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tap-to-unwrap:lang', 'vi'));
  await page.goto(`./${hashFor(envelope, 'lucky-envelope')}`);
  await page.locator('.hit-seal').click();
  await expect(page.locator('.hint')).toHaveText('Kéo lá thư ra nào');
  await expect(page.locator('.hit-letter')).toHaveAttribute('aria-label', 'Lá thư. Nhấn để rút ra.');
});

test('a finished gift does not come back after "send one back"', async ({ page }) => {
  const url = await createLink(page, sample);
  await page.goto('./');
  await expect(page.locator('#message')).toHaveValue(sample.m);
  await page.goto(url);
  await openGift(page, 'snow-globe');
  await page.getByRole('link', { name: 'Send one back' }).click();
  await expect(page.locator('#message')).toHaveValue('');
});

// Fonts that take their time, as on a slow connection. They are let through when the test says so.
async function holdFonts(page) {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/*.woff2', async (route) => {
    await held;
    await route.continue().catch(() => {});
  });
  return release;
}

test('a slow font never leaves the page blank or uncoloured', async ({ page }) => {
  // On a clock that stands still the page never gives up on its fonts, so a page that waited for them
  // would stay blank for good. That shows however slow the machine is, where a time limit would not.
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const release = await holdFonts(page);
  // `commit`, not `load`: what is looked at here is the wait itself.
  await page.goto(`./${hashFor({ ...sample, s: 'hanoi' })}`, { waitUntil: 'commit' });
  await expect(page.locator('.globe')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'hanoi');
  // Only the lettering waits for its font, so it does not change shape under the reader.
  await expect(page.locator('.for')).toBeHidden();
  release();
  await expect(page.locator('.for')).toBeVisible();
});

// WebKit can run the page's script before its stylesheet has been applied.
test('nothing is drawn before the stylesheet, however late it is', async ({ page }) => {
  await page.route('**/*.css', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue().catch(() => {});
  });
  await page.addInitScript(() => {
    new MutationObserver((_, watch) => {
      const halo = document.querySelector('.halo');
      if (!halo) return;
      watch.disconnect();
      window.opacityAtFirstDraw = getComputedStyle(halo).opacity;
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto(`./${hashFor(sample)}`);
  await expect.poll(() => page.evaluate(() => window.opacityAtFirstDraw)).toBe('0');
});
