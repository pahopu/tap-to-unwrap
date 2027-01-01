import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { carried, fillForm, hashFor, once, sample, stage } from './helpers.js';
import { encodeLink } from '../../src/shared/link.js';

// Chat apps read the page without running it, and never see what follows #.
const SITE = 'https://pahopu.github.io/tap-to-unwrap/';

// Each gift's own address, written here independently of the app: sent links rely on these.
const PAGES = [
  { gift: 'snow-globe', path: 'globe', style: 'cat', words: [/quả cầu tuyết/i, /snow globe/i] },
  { gift: 'lucky-envelope', path: 'envelope', style: 'lotus', words: [/lì xì/i, /envelope/i] },
  { gift: 'chocolate-box', path: 'chocolates', style: 'midnight', words: [/sô-cô-la/i, /chocolates/i] },
  { gift: 'birthday-cake', path: 'cake', style: 'midnight', words: [/bánh sinh nhật/i, /birthday cake/i] },
  { gift: 'flowers', path: 'flowers', style: 'lily', words: [/hoa/i, /flowers/i] },
];
// Styles with an address of their own, on top of their gift's.
const STYLE_PAGES = [
  { gift: 'flowers', path: 'flowers-hat', style: 'hat', words: [/hoa.*nón lá/i, /flowers.*hat/i] },
  { gift: 'flowers', path: 'flowers-pot', style: 'pot', words: [/chậu hoa/i, /pot/i] },
];
// The plain address first: a gift of no particular kind.
const ADDRESSES = [{ path: '', words: [/quà/i, /gift/i] }, ...[...PAGES, ...STYLE_PAGES].map((page) => ({ ...page, path: `${page.path}/` }))];
// A thank-you's address names its sticker, which the picture shows.
const THANKS = [
  ['heart', /trái tim.*heart/i], ['sun', /mặt trời.*sun/i], ['cat', /mèo.*cat/i], ['tea', /trà.*tea/i], ['blossom', /hoa.*blossom/i], ['popper', /pháo giấy.*popper/i],
].map(([sticker, shows]) => ({ path: `thanks/${sticker}/`, shows }));

const read = async (request, path) => {
  const response = await request.get(`./${path}`);
  expect(response.status(), path).toBe(200);
  const source = await response.text();
  const tags = source.matchAll(/<meta\s+(?:property|name)="((?:og|twitter):[^"]+|description)"\s+content="([^"]*)"/g);
  return { source, meta: Object.fromEntries([...tags].map(([, key, value]) => [key, value])) };
};

test('each address says in both languages which gift is waiting, and nothing more', once, async ({ request }) => {
  const front = await read(request, '');
  const files = (source) => source.match(/(?:src|href)="[^"]*\/assets\/[^"]*"/g);
  const titles = new Set();
  for (const { path, words } of ADDRESSES) {
    const { source, meta } = await read(request, path);
    for (const word of words) {
      expect(meta['og:title'], path).toMatch(word);
      expect(meta['og:image:alt'], path).toMatch(word);
    }
    expect(meta['og:description']).toBe(meta.description);
    expect(meta.description, path).toMatch(/chạm.*tap/i);
    expect(meta['og:type']).toBe('website');
    expect(meta['twitter:card']).toBe('summary_large_image');
    // A card that named one address would send a tap there, without the gift after #.
    expect(meta).not.toHaveProperty('og:url');
    // The same app as the front page, so that going between them downloads nothing again.
    expect(files(source), path).toEqual(files(front.source));
    titles.add(meta['og:title']);
  }
  expect(titles.size).toBe(ADDRESSES.length);
  // What GitHub Pages serves at any other address under the site.
  expect(files((await read(request, '404.html')).source)).toEqual(files(front.source));
});

test('a thank-you’s address shows its sticker, and says nothing of the gift or the words', once, async ({ request }) => {
  for (const { path, shows } of THANKS) {
    const { meta } = await read(request, path);
    expect(meta['og:title'], path).toMatch(/cảm ơn.*thank-you/i);
    expect(meta['og:image:alt'], path).toMatch(shows);
    expect(meta['og:description']).toBe(meta.description);
    expect(meta.description).toMatch(/chạm.*tap/i);
  }
});

test('every preview picture has a full address, the size it says and a light file', once, async ({ request }) => {
  const pictures = new Set();
  for (const { path } of [...ADDRESSES, ...THANKS]) {
    const { meta } = await read(request, path);
    const file = path ? `preview-${path.slice(0, -1).replace('/', '-')}.jpg` : 'preview.jpg';
    const response = await request.get(`./${file}`);
    expect(response.headers()['content-type']).toBe('image/jpeg');
    const bytes = await response.body();
    // Chat apps keep a picture by its address, so a repainted one needs a new address to be seen.
    const version = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
    expect(meta['og:image']).toBe(`${SITE}${file}?v=${version}`);
    expect(bytes.length, file).toBeLessThan(150 * 1024);
    // The JPEG's own size, from its first frame header.
    let i = 2;
    while (bytes[i + 1] < 0xc0 || bytes[i + 1] > 0xc2) i += 2 + bytes.readUInt16BE(i + 2);
    expect([bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)]).toEqual([1200, 630]);
    expect([meta['og:image:width'], meta['og:image:height']]).toEqual(['1200', '630']);
    pictures.add(bytes.toString('base64'));
  }
  expect(pictures.size).toBe(ADDRESSES.length + THANKS.length);
});

test('a new link is at its gift’s own address, or its style’s, whatever else it holds', once, async ({ page, baseURL }) => {
  await page.goto('./#new/snow-globe');
  const offered = await page.locator('input[name=gift]').evaluateAll((inputs) => inputs.map((input) => input.value));
  expect(offered).toEqual(PAGES.map(({ gift }) => gift));
  for (const { gift, path, style } of [...PAGES, ...STYLE_PAGES]) {
    await page.evaluate(() => localStorage.clear());
    await page.goto(`./#new/${gift}`);
    await fillForm(page, sample);
    await page.locator(`.pick .choice:has(input[value=${style}])`).first().click();
    await page.locator('#timed summary').click();
    await page.locator('.when:has(input[value=custom])').click();
    await page.locator('#at').fill('2099-01-01T00:00');
    await page.locator('button[type=submit]').click();
    const frame = await page.locator('#preview iframe').getAttribute('src');
    await page.locator('#confirm').click();
    const url = await page.locator('#link').inputValue();
    expect(url.split('#')[0]).toBe(new URL(`${path}/`, baseURL).href);
    expect(carried(url).giftId).toBe(gift);
    expect(frame).toBe(url);
  }
});

test('a gift opens at any address, and its contents say which gift', once, async ({ page }) => {
  // The plain address is where every link sent before now points.
  for (const address of ['', 'index.html', 'globe/', 'cake/', 'cake', 'envelope/index.html', 'chocolates/?fbclid=abc', 'flowers/', 'flowers-hat/', 'flowers-pot/']) {
    await page.goto('about:blank');
    await page.goto(`./${address}${hashFor(sample)}`);
    await expect(stage(page), address).toBeVisible();
    await expect(page.locator('#who')).toHaveText(sample.n);
  }
});

test('flowers under a hat or in a pot sent from the flowers’ one address still open', once, async ({ page }) => {
  for (const [w, part] of [['hat', '.hit-hat'], ['pot', '.pot-body']]) {
    for (const address of ['flowers/', 'flowers-hat/', 'flowers-pot/']) {
      for (const hash of [hashFor({ w, n: sample.n, m: sample.m }, 'flowers'), encodeLink('flowers', { w, n: sample.n, m: sample.m })]) {
        await page.goto('about:blank');
        await page.goto(`./${address}${hash}`);
        await expect(page.locator(part).first(), `${w} at ${address}`).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-theme', `flowers-${w}`);
      }
    }
  }
});

test('reload, send one back, back and the logo work from a gift’s own address', async ({ page, baseURL }) => {
  const gift = new URL(`globe/${hashFor(sample)}`, baseURL).href;
  const form = baseURL;
  await page.goto(gift, { waitUntil: 'networkidle' });
  await page.reload();
  await page.locator('.globe').click();
  await expect(stage(page)).toHaveAttribute('data-state', 'open');

  const loaded = [];
  page.on('request', (request) => ['document', 'script', 'stylesheet'].includes(request.resourceType()) && loaded.push(request.url()));
  await page.locator('#send-back').click();
  await expect(page.locator('input[value=snow-globe]')).toBeChecked();
  expect(page.url()).toBe(form);
  await page.goBack();
  await expect(page.locator('#who')).toHaveText(sample.n);
  expect(page.url()).toBe(gift);
  await page.goForward();
  await expect(page.locator('#form')).toBeVisible();
  expect(loaded).toEqual([]);

  await page.locator('#name').fill(sample.n);
  await page.reload();
  await expect(page.locator('#name')).toHaveValue(sample.n);

  await page.goto(gift);
  await page.locator('#lang button[lang=vi]').click();
  await page.locator('#brand').click();
  await expect(page.locator('#form')).toBeVisible();
  expect(page.url()).toBe(form);
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
});
