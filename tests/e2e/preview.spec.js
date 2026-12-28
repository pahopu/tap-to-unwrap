import { expect, test } from '@playwright/test';
import { once } from './helpers.js';

// Chat apps read the page without running it, and never see what follows #.
const SITE = 'https://pahopu.github.io/tap-to-unwrap/';

const metas = async (request) => {
  const source = await (await request.get('./')).text();
  return Object.fromEntries(
    [...source.matchAll(/<meta\s+(?:property|name)="((?:og|twitter):[^"]+|description)"\s+content="([^"]*)"/g)].map(([, key, value]) => [key, value]),
  );
};

test('a shared link says in both languages that a gift is waiting', once, async ({ request }) => {
  const meta = await metas(request);
  for (const key of ['og:title', 'og:description', 'og:image:alt', 'description']) {
    expect(meta[key], key).toMatch(/quà/i);
    expect(meta[key], key).toMatch(/gift/i);
  }
  expect(meta['og:type']).toBe('website');
  expect(meta['twitter:card']).toBe('summary_large_image');
  // A card that named one address would send a tap there, without the gift after #.
  expect(meta).not.toHaveProperty('og:url');
});

test('the preview picture has a full address, the size it says and a light file', once, async ({ request }) => {
  const meta = await metas(request);
  expect(meta['og:image']).toBe(`${SITE}preview.jpg`);
  const response = await request.get(meta['og:image'].slice(SITE.length));
  expect(response.headers()['content-type']).toBe('image/jpeg');
  const bytes = await response.body();
  expect(bytes.length).toBeLessThan(150 * 1024);
  // The JPEG's own size, from its first frame header.
  let i = 2;
  while (bytes[i + 1] < 0xc0 || bytes[i + 1] > 0xc2) i += 2 + bytes.readUInt16BE(i + 2);
  expect([bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)]).toEqual([1200, 630]);
  expect([meta['og:image:width'], meta['og:image:height']]).toEqual(['1200', '630']);
});
