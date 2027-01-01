import { expect, test } from '@playwright/test';
import { expectOpened, hashFor, once, sample, stage } from './helpers.js';
import { encodeLink } from '../../src/shared/link.js';

// A deploy removes the files the last one named, while a page from before it may still be open in a tab
// or kept by the browser. Here the built site is the new deploy, and the first page the visitor gets is
// from an older one: its script is `index-OLD.js`, changed by `age`, or gone when there is no `age`.
async function beforeDeploy(page, age, { stuck = false } = {}) {
  const visits = [];
  await page.route(/\/tap-to-unwrap\/(globe\/)?(\?.*)?$/, async (route) => {
    const first = visits.length === 0;
    const navigation = route.request().isNavigationRequest();
    if (navigation) visits.push(route.request().url());
    const response = await route.fetch();
    const html = await response.text();
    const old = navigation && (first || stuck);
    await route.fulfill({ response, body: old ? html.replace(/index-[\w-]{8}\.js/, 'index-OLD.js') : html });
  });
  await page.route('**/index-OLD.js', async (route) => {
    if (!age) return route.fulfill({ status: 404, contentType: 'text/html', body: 'gone' });
    const html = await (await page.request.get('./')).text();
    const script = await (await page.request.get(/src="([^"]*\/index-[\w-]{8}\.js)"/.exec(html)[1])).text();
    const aged = age(script);
    expect(aged).not.toBe(script);
    await route.fulfill({ contentType: 'text/javascript', body: aged });
  });
  await page.route('**/*GONE.webp', (route) => route.fulfill({ status: 404, contentType: 'text/html', body: 'gone' }));
  return visits;
}
const withoutCat = (script) => script.replace(/([`'"])cat\1/g, '$1dog$1');
const cat = { ...sample, s: 'cat', n: 'Người Thứ Hai' };

test('a page whose script a deploy has removed fetches the new page and opens the gift', async ({ page }) => {
  const visits = await beforeDeploy(page);
  await page.goto(`./globe/${hashFor(cat)}`);
  await expect(page.locator('#who')).toHaveText(cat.n);
  await page.locator('.globe').click();
  await expectOpened(page, cat.m);
  expect(visits).toHaveLength(2);
});

test('a tab from before a deploy opens a link whose style it does not know', async ({ page }) => {
  const visits = await beforeDeploy(page, withoutCat);
  await page.goto(`./globe/${hashFor(sample)}`);
  await expect(page.locator('#who')).toHaveText(sample.n);
  await page.goto(`./globe/${hashFor(cat)}`);
  await expect(page.locator('#who')).toHaveText(cat.n);
  await expect(page.locator('.broken')).toHaveCount(0);
  expect(visits).toHaveLength(2);
});

test('a tab from before links were packed opens a packed one', async ({ page }) => {
  // How the page tells a format 2 link, in the built script.
  const visits = await beforeDeploy(page, (script) => script.replace('^#2(', '^#none('));
  await page.goto(`./globe/${hashFor(sample)}`);
  await expect(page.locator('#who')).toHaveText(sample.n);
  await page.goto(`./globe/${encodeLink('snow-globe', cat)}`);
  await expect(page.locator('#who')).toHaveText(cat.n);
  await expect(page.locator('.broken')).toHaveCount(0);
  expect(visits).toHaveLength(2);
});

for (const [gift, style, holder, file] of [
  ['snow-globe', { s: 'cat' }, '.globe-wrap', 'cat'],
  ['lucky-envelope', { e: 'lotus' }, '.envelope', 'lotus-pocket'],
  ['chocolate-box', { b: 'midnight' }, '.box', 'midnight-tray'],
  ['birthday-cake', { c: 'midnight' }, '.cake', 'midnight-cake'],
]) {
  test(`a tab from before a deploy shows a gift whose picture has been repainted since: ${gift}`, async ({ page }) => {
    const pictureGone = (script) => script.replace(new RegExp(`/${file}-[\\w-]{8}\\.webp`, 'g'), `/${file}-GONE.webp`);
    const visits = await beforeDeploy(page, pictureGone);
    await page.goto(`./globe/${hashFor(sample)}`);
    await expect(page.locator('#who')).toHaveText(sample.n);
    await page.goto(`./globe/${hashFor({ ...style, n: cat.n, m: cat.m }, gift)}`);
    await expect.poll(() => visits.length).toBe(2);
    await expect(page.locator(holder)).not.toHaveAttribute('data-art');
    await expect(page.locator('.art-notice:visible')).toHaveCount(0);
  });
}

test('a browser that keeps giving back the old page is asked only once', once, async ({ page }) => {
  const visits = await beforeDeploy(page, undefined, { stuck: true });
  await page.goto(`./globe/${hashFor(cat)}`);
  await expect.poll(() => visits.length).toBe(2);
  await page.waitForTimeout(1500);
  expect(visits).toHaveLength(2);
  await expect(page.locator('.boot')).toBeVisible();
});

test('a damaged link or a lost picture on the current page does not reload it', once, async ({ page }) => {
  const visits = [];
  page.on('request', (request) => request.isNavigationRequest() && visits.push(request.url()));
  await page.goto('./#hello', { waitUntil: 'networkidle' });
  await expect(page.locator('.broken')).toBeVisible();
  await page.route(/\/cat-[\w-]{8}\.webp/, (route) => route.abort());
  await page.goto(`./${hashFor(cat)}`);
  await expect(page.locator('.globe-wrap')).toHaveAttribute('data-art', 'failed');
  await page.waitForTimeout(500);
  expect(visits).toHaveLength(1);
});

test('the next link opened in the same tab shows its own gift, shut', async ({ page }) => {
  await page.goto(`./globe/${hashFor(sample)}`);
  await page.locator('.globe').click();
  await expectOpened(page, sample.m);
  await page.goto(`./globe/${hashFor(cat)}`);
  await expect(page.locator('#who')).toHaveText(cat.n);
  await expect(stage(page)).toHaveAttribute('data-state', 'closed');
});
