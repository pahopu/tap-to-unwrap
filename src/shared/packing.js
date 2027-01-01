// How a format 2 link packs its text: one byte for each of the 254 symbols below, which are the
// letters of Vietnamese and English and the pieces every gift's JSON is made of. Anything else is
// written as plain UTF-8 between two SWITCH bytes, so any field and any script can be carried.
//
// FROZEN. Every format 2 link ever sent is read with this table: never add, remove, reorder or
// change a symbol, not even at the end. A better table is a new format, beside this one. New gifts
// and fields need nothing here; they are spelled out. tests/e2e/packing.spec.js guards it.
const END = 0; // What follows is the gift's own bytes, such as a drawing.
const SWITCH = 255; // To plain UTF-8, where this byte never occurs, and back.

export const SYMBOLS = [
  // Pieces of JSON, gift names and the commonest fields.
  ...['{"', '"}', '":"', '","', '","n":"', '","m":"', 'k":"', 'z":"goat', 'w":"smiles', '\\n', '\\"'],
  ...['snow-globe', 'lucky-envelope', 'chocolate-box', 'birthday-cake', 'flowers'],
  // ASCII, without < > ^ ` |
  ...' !"#$%&\'()*+,-./0123456789:;=?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]_abcdefghijklmnopqrstuvwxyz{}~',
  // Whole Vietnamese letters (NFC).
  ...'àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ',
  ...'ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬĐÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴ',
  // The five tone marks by themselves, as some keyboards write them.
  ...['\u0300', '\u0301', '\u0303', '\u0309', '\u0323'],
  // What phones turn quotes, dots and dashes into, and a few hearts and smiles.
  ...['\u201c', '\u201d', '\u2018', '\u2019', '\u2026', '\u2014'],
  ...['\u2764\ufe0f', '\u{1f970}', '\u{1f60a}'],
];

const byFirst = new Map();
SYMBOLS.forEach((symbol, code) => byFirst.set(symbol[0], [...(byFirst.get(symbol[0]) ?? []), code]));

// CRC-24 (RFC 9580): a link cut short or changed on its way is told from a whole one.
function checksum(bytes) {
  let crc = 0xb704ce;
  for (const byte of bytes) {
    crc ^= byte << 16;
    for (let i = 0; i < 8; i++) crc = crc & 0x800000 ? ((crc << 1) ^ 0x1864cfb) & 0xffffff : crc << 1;
  }
  return [crc >> 16, (crc >> 8) & 255, crc & 255];
}

// The fewest bytes for the text, found from its end: at each place, the best way on as symbols and
// as plain UTF-8.
function packText(text) {
  const encoder = new TextEncoder();
  const symbols = Array(text.length + 1);
  const plain = Array(text.length + 1);
  symbols[text.length] = { cost: 0 };
  plain[text.length] = { cost: 1, bytes: [SWITCH], next: symbols[text.length] };
  for (let i = text.length - 1; i >= 0; i--) {
    let best = { cost: Infinity };
    for (const code of byFirst.get(text[i]) ?? []) {
      const next = symbols[i + SYMBOLS[code].length];
      if (text.startsWith(SYMBOLS[code], i) && next.cost + 1 < best.cost) best = { cost: next.cost + 1, bytes: [code + 1], next };
    }
    const char = String.fromCodePoint(text.codePointAt(i));
    const bytes = [...encoder.encode(char)];
    // Half of a pair is never started from, so its cost does not matter.
    const after = plain[i + char.length];
    const raw = { cost: after.cost + bytes.length, bytes, next: after };
    symbols[i] = raw.cost + 1 < best.cost ? { cost: raw.cost + 1, bytes: [SWITCH], next: raw } : best;
    plain[i] = best.cost + 1 < raw.cost ? { cost: best.cost + 1, bytes: [SWITCH], next: best } : raw;
  }
  const packed = [];
  for (let step = symbols[0]; step.next; step = step.next) packed.push(...step.bytes);
  return packed;
}

// `filler` pairs of SWITCH bytes say nothing; they let the caller ask for other bytes for the same text.
export function pack(text, extra = [], filler = 0) {
  const body = [...packText(text), ...Array(filler * 2).fill(SWITCH), ...(extra.length ? [END, ...extra] : [])];
  return Uint8Array.from([...body, ...checksum(body)]);
}

// Throws on anything `pack` could not have written.
export function unpack(bytes) {
  const body = bytes.slice(0, -3);
  if (bytes.length < 4 || checksum(body).some((byte, i) => byte !== bytes[body.length + i])) throw new Error('damaged link');
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  let text = '';
  let at = 0;
  while (at < body.length && body[at] !== END) {
    if (body[at] !== SWITCH) {
      text += SYMBOLS[body[at++] - 1];
      continue;
    }
    const close = body.indexOf(SWITCH, at + 1);
    if (close < 0) throw new Error('damaged link');
    text += decoder.decode(body.slice(at + 1, close));
    at = close + 1;
  }
  return { text, extra: body.slice(at + 1) };
}
