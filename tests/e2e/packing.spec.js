import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { decodeLink, encodeLink } from '../../src/shared/link.js';
import { pack, SYMBOLS, unpack } from '../../src/shared/packing.js';
import { expectOpened, hashFor, once, sample } from './helpers.js';

// Format 2, which packs what a link carries. Most of this needs no page: it reads and writes links.
test.describe('packed links', once, () => {
  const drawing = Buffer.from([3, 10, 10, 200, 200, 251, 255, 2, 0, 255, 255, 0]).toString('base64url');
  const gifts = ['snow-globe', 'lucky-envelope', 'chocolate-box', 'birthday-cake', 'flowers', 'some-later-gift'];
  const texts = {
    Vietnamese: 'Chúc mừng năm mới! Đường phố Hà Nội lạnh rồi, nhớ giữ ấm nhé — ạ ặ ữ ỹ Ỵ Ẵ.',
    'taken apart': 'Chúc mừng năm mới, ữ ặ ỵ Đ'.normalize('NFD'),
    'tone marks by themselves': 'Chu\u0301c mư\u0300ng năm mơ\u0301i, thâ\u0323t vui nhe\u0301',
    emoji: '👨‍👩‍👧‍👦🇻🇳👍🏽❤️❤🥰😊🎉🧧a🧧b🧧',
    'other scripts': '新年快樂 明けまして おめでとう 새해 복 С Новым годом שנה טובה كل عام وأنتم بخير สวัสดี',
    'lines and quotes': 'a\nb\r\n\tc "d" \\n \\" “e” ‘f’… {"n":"g","m":"h"}',
    'invisible characters': '\ufeffa\u200bb\u200d\u2060\ufeff\u00a0\u0000\u007f\u2028',
    'not in the table': '<b>^`|</b> ÿ ñ ß Œ',
    'half an emoji': 'a\ud83db\udc00',
    empty: '',
  };
  // Every letter of the first planes, and some beyond them.
  const everything = Array.from({ length: 0x3000 }, (_, i) => String.fromCodePoint(i * 7));
  for (let i = 0; i < everything.length; i += 200) texts[`characters from ${i * 7}`] = everything.slice(i, i + 200).join('');

  test('the table is the one sent links were packed with', () => {
    expect(SYMBOLS).toHaveLength(254);
    // If this fails, put the table back: links already sent are read with it. See packing.js.
    expect(createHash('sha256').update(JSON.stringify(SYMBOLS)).digest('hex')).toBe('cd12b1df4725c6bc6218ebb47acf6f54103ce56f73ab450fedf1a58cf3c6b4bf');
  });

  test('links sent in format 2 say what they always said', () => {
    const sent = [
      ['#2DAFgA2NWWVlOVFIETwNQUllOUVxbBTF-EUNVphE9VFVWh1oGNlZsW1QRYFZbVRFOWxFZa1tVEVtVfhIK3hFbVWsRUFVcEXhaEW8R__CfjoT_AtV6Vg', { giftId: 'snow-globe', data: { s: 'village', b: 'celadon', n: 'Bé Thử Nghiệm', m: 'Giáng sinh an lành nhé!\nỞ nhà cho ấm ạ 🎄' }, extra: undefined }],
      ['#2DQEIBAdRX05kBTBbBj1wWhFamlYR9mNiVvcRW1VOEfwEXBMrIikhIiklJykhIWkAAwoKyMj7_wIA__8Ay_cl', { giftId: 'lucky-envelope', data: { z: 'goat', k: 'draw', n: 'An', m: 'Năm mới “vui” nha ❤️', o: 1801846800 }, extra: drawing }],
      ['#2DQFSA1pOVgRkA1ViVARUA05bZlFOZgUyVYwRMU4G_-aWsOW5tOW_q-aogv8CAZOw', { giftId: 'lucky-envelope', data: { e: 'mai', w: 'hug', g: 'anyday', n: 'Chị Ba', m: '新年快樂' }, extra: undefined }],
      ['#2DgFPA1pWUVtWVFVhBTRaBkNVo5hbVBFSWhFbVVaDYgJzCaU', { giftId: 'chocolate-box', data: { b: 'midnight', n: 'Em', m: 'Thương em nhiều' }, extra: undefined }],
      ['#2DwFbA0lc_8Or_wY3Tl1dZhFPVl9hVVFOZhErGgJepmQ', { giftId: 'birthday-cake', data: { n: 'Zoë', m: 'Happy birthday :)' }, extra: undefined }],
      ['#2EAFTA19cYFIfWVZZZgU8gQYyXFsRUG1aEZhbEVqBAi-WvA', { giftId: 'flowers', data: { f: 'rose.lily', n: 'Mẹ', m: 'Con cảm ơn mẹ' }, extra: undefined }],
      ['#2Th5ZTmFSXx5UVlNhAWUTK0oiHQFmEytbYllZaUwdE1sDMFYGfI4CEidy', { giftId: 'a-later-gift', data: { x: [1, { y: null }], n: 'Ai', m: 'đó' }, extra: undefined }],
      ['#2DQEIBAkFMpIRQ6MGMqOZVhFbVVaDYhFbVX4SAnpbnQ', { giftId: 'lucky-envelope', data: { z: 'goat', w: 'smiles', n: 'Cô Tư', m: 'Cười nhiều nhé!' }, extra: undefined }],
    ];
    for (const [hash, gift] of sent) expect(decodeLink(hash)).toEqual(gift);
  });

  test('every text comes back exactly, in a link no longer than format 1’s', () => {
    for (const gift of gifts) {
      for (const [label, m] of Object.entries(texts)) {
        for (const extra of [undefined, drawing]) {
          const data = { z: 'goat', n: 'Bé', m, later: { list: [1, null, true], tên: 'mới' } };
          const hash = encodeLink(gift, data, extra);
          expect(decodeLink(hash), label).toEqual({ giftId: gift, data, extra });
          expect(hash.length, label).toBeLessThanOrEqual(`${hashFor(data, gift)}${extra ? `/${extra}` : ''}`.length);
          // Chat apps may leave any other closing character out of the link.
          expect(hash).toMatch(/^#2[A-Za-z0-9_-]*[A-Za-z0-9]$/);
        }
      }
    }
  });

  test('a link always ends in a letter or a digit', () => {
    const wrong = [];
    for (let i = 0; i < 3000; i++) {
      const hash = encodeLink('cake', { n: `An ${i}`, m: 'ơi' }, i % 2 ? drawing : undefined);
      if (!/[A-Za-z0-9]$/.test(hash) || decodeLink(hash).data.n !== `An ${i}`) wrong.push(hash);
    }
    expect(wrong).toEqual([]);
  });

  test('a cut or changed link is refused, never read as something else', () => {
    for (const extra of [undefined, drawing]) {
      const good = encodeLink('snow-globe', sample, extra);
      const whole = decodeLink(good);
      const damaged = [];
      for (let i = 2; i < good.length; i++) {
        damaged.push(good.slice(0, i), good.slice(0, i) + good.slice(i + 1), `${good.slice(0, i)}a${good.slice(i)}`);
        for (const other of 'AZaz09_-') damaged.push(good.slice(0, i) + other + good.slice(i + 1));
        damaged.push(good.slice(0, i) + (good[i + 1] ?? '') + good[i] + good.slice(i + 2));
      }
      damaged.push(good.toLowerCase(), good.toUpperCase(), `${good}${good.slice(2)}`);
      let refused = 0;
      for (const hash of damaged) {
        const read = decodeLink(hash);
        if (read === null) refused++;
        // The bits base64 leaves over at the very end may differ and change nothing.
        else expect(read, hash).toEqual(whole);
      }
      expect(refused).toBeGreaterThan(damaged.length * 0.9);
    }
  });

  test('bytes that only look right are refused', () => {
    // Each has the right checksum; only what it says is wrong.
    expect(unpack(pack('', [1, 2]))).toEqual({ text: '', extra: Uint8Array.from([1, 2]) });
    const link = (text) => `#2${Buffer.from(pack(text)).toString('base64url')}`;
    expect(decodeLink(link('snow-globe{"n":"An"}'))?.data).toEqual({ n: 'An' });
    for (const text of ['', 'snow-globe', '{"n":"An"}', 'snow-globe{"n":', 'Snow Globe{}', 'snow-globe"An"']) expect(decodeLink(link(text)), text).toBeNull();
    for (const bytes of ['', 'AA', 'AAAA', '/w', '_____w']) expect(decodeLink(`#2${bytes}`), bytes).toBeNull();
  });
});

const wrong = {
  'nothing in it': '#2',
  'not base64': '#2%%%',
  'missing fields': encodeLink('snow-globe', { s: 'village' }),
  'wrong types': encodeLink('snow-globe', { s: 'village', n: ['a'], m: { b: 1 } }),
  'unknown scene': encodeLink('snow-globe', { ...sample, s: 'constructor' }),
  'message too long': encodeLink('snow-globe', { ...sample, m: 'a'.repeat(301) }),
  'huge link': encodeLink('snow-globe', { ...sample, m: '雪'.repeat(5000) }),
  'unknown gift': encodeLink('nope', sample),
  'drawing without the keepsake': encodeLink('snow-globe', sample, 'AQUF'),
  'drawing missing': encodeLink('snow-globe', { ...sample, k: 'draw' }),
  'time that makes no sense': encodeLink('snow-globe', { ...sample, o: -1 }),
};
for (const [label, hash] of Object.entries(wrong)) {
  test(`a wrong packed link gets the friendly page: ${label}`, once, async ({ page }) => {
    await page.goto(`./${hash}`);
    await expect(page.locator('.broken h1')).toBeVisible();
  });
}

test('a packed link shows its markup as text and never runs it', async ({ page }) => {
  const evil = '<img src=x onerror="window.pwned=1"><script>window.pwned=1</script> 🧧\n“ữ”';
  await page.goto(`./${encodeLink('snow-globe', { s: 'cat', n: 'An', m: evil })}`);
  await page.locator('.globe').click();
  await expectOpened(page, evil);
  expect(await page.evaluate(() => window.pwned)).toBeUndefined();
});

test('a packed envelope link brings its note', once, async ({ page }) => {
  for (const w of ['smiles', 'peace', 'sleep', 'coffee', 'hug', 'meal']) {
    await page.goto('about:blank');
    await page.goto(`./envelope/${encodeLink('lucky-envelope', { z: 'goat', w, n: sample.n, m: sample.m })}`);
    await expect(page.locator('.recipient h1')).toContainText(sample.n);
    await expect(page.locator(`.tuck[data-tuck=${w}]`).first()).toBeAttached();
  }
  await page.goto('about:blank');
  await page.goto(`./envelope/${encodeLink('lucky-envelope', { z: 'goat', n: sample.n, m: sample.m })}`);
  await expect(page.locator('.recipient h1')).toContainText(sample.n);
  await expect(page.locator('.tuck')).toHaveCount(0);
});
