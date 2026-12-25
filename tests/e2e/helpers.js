import { expect } from '@playwright/test';

// Built here independently of the app, so a format change that breaks old links fails the suite.
export const hashFor = (data, gift = 'snow-globe', version = '1') =>
  `#${version}/${gift}/${Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)).toString('base64url')}`;

// Invented people only.
export const sample = { s: 'village', n: 'Bé Thử Nghiệm', m: 'Chúc mừng Giáng sinh!\nĐường phố Hà Nội lạnh rồi, nhớ giữ ấm nhé — ạ ặ ữ ỹ.' };

export const scenes = ['village', 'hanoi', 'cat'];

export async function fillForm(page, { n, m }) {
  await page.locator('#name').fill(n);
  await page.locator('#message').fill(m);
}

export async function createLink(page, data) {
  await page.goto('./');
  await fillForm(page, data);
  await page.locator('button[type=submit]').click();
  await page.locator('#confirm').click();
  return page.locator('#link').inputValue();
}

export const stage = (page) => page.locator('.globe-stage');

// Pictures load after the page does; wait before looking at them.
export const pictures = (page) =>
  page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));

export async function expectOpened(page, message) {
  await expect(stage(page)).toHaveAttribute('data-state', 'open');
  await expect(page.locator('#text')).toBeVisible();
  expect(await page.locator('#text').textContent()).toBe(message);
}

export const keepsakes = ['flake', 'cocoa', 'mittens', 'house', 'musicbox', 'flowers', 'draw'];

// Draws on the pad with the mouse. Points are fractions of the pad's size.
export async function draw(page, strokes) {
  const pad = page.locator('#pad');
  await pad.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  const box = await pad.boundingBox();
  const at = ([x, y]) => [box.x + x * box.width, box.y + y * box.height];
  for (const [first, ...rest] of strokes) {
    await page.mouse.move(...at(first));
    await page.mouse.down();
    for (const point of rest) await page.mouse.move(...at(point), { steps: 3 });
    await page.mouse.up();
  }
}

export const doodle = [
  [[0.5, 0.3], [0.7, 0.2], [0.85, 0.35], [0.5, 0.75], [0.15, 0.35], [0.3, 0.2], [0.5, 0.3]],
  [[0.2, 0.85], [0.8, 0.85]],
  [[0.5, 0.92]],
];

export const paths = (locator) => locator.locator('path').evaluateAll((all) => all.map((path) => path.getAttribute('d')));
