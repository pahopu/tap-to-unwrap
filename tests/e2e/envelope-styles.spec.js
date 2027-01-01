import { expect, test } from '@playwright/test';
import { beforeTet, fillForm, hashFor, lowContrast, once, pictures, sample, settled } from './helpers.js';

const CREATE = './#new/lucky-envelope';
const styles = ['lotus', 'mai', 'blush'];
const parts = ['back', 'base', 'flap', 'lining', 'pocket', 'seal'];
const data = (url) => JSON.parse(Buffer.from(url.split('#')[1].split('/')[2], 'base64url'));
// Fingers where there are any: WebKit's mouse events can land in the wrong place.
const press = (locator, touch) => (touch ? locator.tap() : locator.click());
const choose = (page, name, value, touch) => press(page.locator(`.choice:has(input[name=${name}][value=${value}])`), touch);
const picked = (page, name) => page.locator(`input[name=${name}]:checked`);
const values = (page, name) => page.locator(`input[name=${name}]`).evaluateAll((all) => all.map((input) => input.value));

async function getLink(page, touch) {
  await press(page.locator('button[type=submit]'), touch);
  await press(page.locator('#confirm'), touch);
  return page.locator('#link').inputValue();
}

test('a style suggests its greeting, and never moves one the sender chose', async ({ page, hasTouch }) => {
  await page.goto(CREATE);
  await expect(picked(page, 'envelope')).toHaveValue('red');
  await expect(picked(page, 'greeting')).toHaveValue('newyear');
  for (const [style, greeting] of [['lotus', 'anyday'], ['mai', 'newyear'], ['blush', 'wedding'], ['red', 'newyear']]) {
    await choose(page, 'envelope', style, hasTouch);
    await expect(picked(page, 'greeting')).toHaveValue(greeting);
  }
  await choose(page, 'greeting', 'thanks', hasTouch);
  await choose(page, 'envelope', 'blush', hasTouch);
  await expect(picked(page, 'greeting')).toHaveValue('thanks');
  // It stays through another gift and a reload.
  await choose(page, 'gift', 'snow-globe', hasTouch);
  await choose(page, 'gift', 'lucky-envelope', hasTouch);
  await fillForm(page, sample);
  await page.reload();
  await expect(picked(page, 'envelope')).toHaveValue('blush');
  await expect(picked(page, 'greeting')).toHaveValue('thanks');
});

test('pressing the greeting already marked makes it the sender’s own', async ({ page, hasTouch }) => {
  await page.goto(CREATE);
  await choose(page, 'greeting', 'newyear', hasTouch);
  await choose(page, 'envelope', 'blush', hasTouch);
  await expect(picked(page, 'greeting')).toHaveValue('newyear');
});

test('titles, wishes and keepsakes follow the choice', async ({ page, hasTouch }) => {
  await beforeTet(page);
  await page.goto(CREATE);
  await expect(page.locator('#lead')).toContainText('New Year');
  await expect(page.locator('#suggestions')).toContainText('Happy Lunar New Year');
  expect(await values(page, 'keepsake')).toEqual(['blossom', 'mai', 'flowers', 'draw']);
  await choose(page, 'envelope', 'lotus', hasTouch);
  expect(await values(page, 'keepsake')).toEqual(['flowers', 'cocoa', 'musicbox', 'draw']);
  await expect(picked(page, 'keepsake')).toHaveValue('flowers');
  for (const [greeting, word] of [['birthday', 'birthday'], ['wedding', 'wedding'], ['thanks', 'thank'], ['anyday', 'wish']]) {
    await choose(page, 'greeting', greeting, hasTouch);
    await expect(page.locator('#lead')).toContainText(word);
    for (const words of ['#title', '#lead', '#suggestions']) await expect(page.locator(words)).not.toContainText('New Year');
    await expect(page.locator('#suggestions button')).not.toHaveCount(0);
  }
  // A keepsake the sender chose comes back with a style that offers it.
  await choose(page, 'keepsake', 'musicbox', hasTouch);
  await choose(page, 'envelope', 'red', hasTouch);
  await expect(picked(page, 'keepsake')).toHaveValue('blossom');
  await choose(page, 'envelope', 'blush', hasTouch);
  await expect(picked(page, 'keepsake')).toHaveValue('musicbox');
});

test('the yellow mai envelope picks the mai branch, unless the sender chose another', async ({ page, hasTouch }) => {
  await page.goto(CREATE);
  await choose(page, 'envelope', 'mai', hasTouch);
  expect(await values(page, 'keepsake')).toEqual(['mai', 'blossom', 'flowers', 'draw']);
  await expect(picked(page, 'keepsake')).toHaveValue('mai');
  await choose(page, 'envelope', 'red', hasTouch);
  await expect(picked(page, 'keepsake')).toHaveValue('blossom');
  await choose(page, 'keepsake', 'flowers', hasTouch);
  await choose(page, 'envelope', 'mai', hasTouch);
  await expect(picked(page, 'keepsake')).toHaveValue('flowers');
});

// A link without a keepsake means peach blossom on this envelope, so the mai branch is always named.
test('a new mai link names its mai branch', once, async ({ page, hasTouch }) => {
  await page.goto(CREATE);
  await fillForm(page, sample);
  await choose(page, 'envelope', 'mai', hasTouch);
  expect(data(await getLink(page, hasTouch))).toEqual({ e: 'mai', w: 'smiles', k: 'mai', n: sample.n, m: sample.m });
  await press(page.locator('#edit'), hasTouch);
  await choose(page, 'keepsake', 'blossom', hasTouch);
  expect(data(await getLink(page, hasTouch))).toEqual({ e: 'mai', w: 'smiles', n: sample.n, m: sample.m });
});

test('a mai link sent before the mai branch still opens with peach blossom', once, async ({ page }) => {
  // Written out whole, as the site wrote it: {"e":"mai","n":"An","m":"Hi"}
  await page.goto('./#1/lucky-envelope/eyJlIjoibWFpIiwibiI6IkFuIiwibSI6IkhpIn0');
  await page.locator('.hit-seal').click();
  await page.locator('.hit-letter').click();
  await expect(page.locator('.keepsake')).toHaveAttribute('data-kind', 'blossom');
  await expect(page.locator('.keepsake figcaption')).toHaveText('Peach blossom, for a bright new year');
});

test('the mai branch under another greeting does not wish a new year', once, async ({ page }) => {
  await page.goto(`./${hashFor({ e: 'mai', g: 'birthday', k: 'mai', n: sample.n, m: sample.m }, 'lucky-envelope')}`);
  await page.locator('.hit-seal').click();
  await page.locator('.hit-letter').click();
  await expect(page.locator('.keepsake figcaption')).toHaveText('Yellow mai, just for you');
});

test('the link carries only what differs from the defaults', once, async ({ page, hasTouch }) => {
  await page.goto(CREATE);
  await fillForm(page, sample);
  expect(data(await getLink(page, hasTouch))).toEqual({ z: 'goat', w: 'smiles', n: sample.n, m: sample.m });
  await press(page.locator('#edit'), hasTouch);
  await choose(page, 'envelope', 'lotus', hasTouch);
  expect(data(await getLink(page, hasTouch))).toEqual({ e: 'lotus', g: 'anyday', n: sample.n, m: sample.m });
  await press(page.locator('#edit'), hasTouch);
  await choose(page, 'greeting', 'newyear', hasTouch);
  await choose(page, 'keepsake', 'cocoa', hasTouch);
  expect(data(await getLink(page, hasTouch))).toEqual({ e: 'lotus', w: 'smiles', k: 'cocoa', n: sample.n, m: sample.m });
});

test('both pickers work from the keyboard and are named for a screen reader', async ({ page }) => {
  await page.goto(CREATE);
  await expect(page.getByRole('group', { name: 'Envelope' }).getByRole('radio')).toHaveCount(4);
  await expect(page.getByRole('group', { name: 'Greeting on the letter' }).getByRole('radio', { name: 'Wedding' })).toBeAttached();
  await picked(page, 'envelope').focus();
  await page.keyboard.press('ArrowRight');
  await expect(picked(page, 'envelope')).toHaveValue('lotus');
  await expect(picked(page, 'envelope')).toBeFocused();
  await expect(picked(page, 'greeting')).toHaveValue('anyday');
});

for (const style of ['red', ...styles]) {
  test(`the form with the ${style} envelope is easy to read, in Vietnamese`, async ({ page, hasTouch }, testInfo) => {
    await page.addInitScript(() => localStorage.setItem('tap-to-unwrap:lang', 'vi'));
    await page.goto(CREATE);
    await choose(page, 'envelope', style, hasTouch);
    await pictures(page);
    await settled(page);
    expect((await lowContrast(page)).failures).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    // The bar that floats over a long form is let go, so that it covers nothing in the whole-page picture.
    await page.screenshot({ path: `screenshots/envelope-styles/${testInfo.project.name}-${style}-form.png`, fullPage: true, style: '.submit-bar { position: static !important }' });
  });
}

for (const [style, greeting, heading, keepsake] of [
  ['lotus', 'birthday', 'Chúc mừng sinh nhật'],
  ['mai', undefined, 'Chúc mừng năm mới', 'mai'],
  ['blush', 'wedding', 'Trăm năm hạnh phúc'],
]) {
  test(`${style}: shut, the letter coming out and the whole message`, async ({ page, hasTouch }, testInfo) => {
    const requested = [];
    page.on('request', (request) => requested.push(new URL(request.url()).pathname.split('/').pop().replace(/-[\w-]{8}(?=\.)/, '')));
    await page.addInitScript(() => localStorage.setItem('tap-to-unwrap:lang', 'vi'));
    const shot = (name) => page.screenshot({ path: `screenshots/envelope-styles/${testInfo.project.name}-${style}-${name}.png` });
    const passes = async () => expect((await lowContrast(page)).failures).toEqual([]);
    await page.goto(`./${hashFor({ e: style, g: greeting, k: keepsake, n: sample.n, m: sample.m }, 'lucky-envelope')}`, { waitUntil: 'networkidle' });
    await pictures(page);
    await passes();
    await shot('1-shut');
    expect(requested.filter((name) => name.endsWith('.webp')).sort()).toEqual([...parts.map((part) => `${style}-${part}.webp`), 'strokes.webp'].sort());
    await press(page.locator('.hit-seal'), hasTouch);
    await expect(page.locator('.envelope-stage')).toHaveAttribute('data-state', 'lifted');
    await expect.poll(() => page.locator('.letter').evaluate((letter) => letter.style.transform)).toBe('translateY(0%)');
    await expect(page.locator('.letter .greeting')).toHaveText(heading);
    await passes();
    await shot('2-letter');
    await press(page.locator('.hit-letter'), hasTouch);
    await expect(page.locator('.note h2')).toHaveText(heading);
    expect(await page.locator('.note .message').textContent()).toBe(sample.m);
    await page.locator('#keepsake').scrollIntoViewIfNeeded();
    await pictures(page);
    await passes();
    await page.screenshot({ path: `screenshots/envelope-styles/${testInfo.project.name}-${style}-3-message.png`, fullPage: true });
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()]);
    await download.saveAs(`screenshots/envelope-styles/${testInfo.project.name}-${style}-4-saved.png`);
  });
}

test('an older link opens as the red envelope with its New Year words', async ({ page, hasTouch }) => {
  await page.goto(`./${hashFor({ z: 'goat', n: sample.n, m: sample.m }, 'lucky-envelope')}`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'tet');
  await press(page.locator('.hit-seal'), hasTouch);
  await press(page.locator('.hit-letter'), hasTouch);
  await expect(page.locator('.note h2')).toHaveText('Happy Lunar New Year');
  await expect(page.locator('.keepsake figcaption')).toHaveText('Peach blossom, for a bright new year');
});

test('peach blossom under another greeting does not wish a new year', once, async ({ page }) => {
  await page.goto(`./${hashFor({ z: 'goat', g: 'birthday', n: sample.n, m: sample.m }, 'lucky-envelope')}`);
  await page.locator('.hit-seal').click();
  await page.locator('.hit-letter').click();
  await expect(page.locator('.keepsake figcaption')).toHaveText('Peach blossom, just for you');
});

const letter = { n: 'An', m: 'Hi' };
const broken = {
  'unknown envelope': { ...letter, e: 'gold' },
  'a name every object has': { ...letter, e: 'constructor' },
  'envelope as a list': { ...letter, e: ['lotus'] },
  'unknown greeting': { ...letter, e: 'lotus', g: 'easter' },
  'markup for a greeting': { ...letter, e: 'lotus', g: '<b>' },
  'a seal on another envelope': { ...letter, e: 'lotus', z: 'goat' },
  'a keepsake the envelope does not offer': { ...letter, e: 'lotus', k: 'blossom' },
  'red without its seal': { ...letter, e: 'red' },
};
for (const [label, link] of Object.entries(broken)) {
  test(`a broken envelope link gets the friendly page: ${label}`, once, async ({ page }) => {
    await page.goto(`./${hashFor(link, 'lucky-envelope')}`);
    await expect(page.locator('.broken')).toBeVisible();
  });
}
