// The bow logo: hand-lettered wordmark and a bow coming undone, as SVG.
import { between, bezier, ribbon, seed } from './brush.js';

// Lettering skeletons: baseline 0, x-height -100. Numbers are cubic strokes.
const G = {
  t: [62, ['M24 -140 C22 -100 14 -42 22 -16 C28 4 48 2 60 -14', 'M2 -96 C20 -98 38 -100 56 -105']],
  a: [86, ['M66 -80 C50 -112 6 -102 6 -48 C6 4 52 10 66 -34', 'M68 -100 C68 -62 58 -4 84 -6']],
  p: [84, ['M12 -102 C15 -46 9 14 10 52', 'M13 -72 C30 -112 78 -108 76 -54 C74 -4 34 10 13 -22']],
  '-': [52, ['M8 -46 C20 -52 32 -46 44 -54']],
  o: [86, ['M50 -100 C22 -106 4 -80 6 -48 C8 -14 30 2 48 -2 C72 -7 82 -32 78 -58 C74 -88 58 -104 34 -94']],
  u: [88, ['M11 -100 C13 -64 2 -4 34 -2 C54 0 68 -22 70 -44', 'M72 -102 C70 -64 62 -4 86 -6']],
  n: [82, ['M11 -102 C14 -70 10 -30 12 0', 'M13 -62 C28 -108 72 -114 70 -64 C69 -44 72 -20 70 0']],
  w: [108, ['M4 -99 C10 -62 16 -18 30 -2 C40 -24 44 -52 53 -70', 'M53 -70 C60 -46 66 -18 78 -2 C92 -28 100 -62 102 -102']],
  r: [64, ['M12 -101 C14 -66 11 -30 13 0', 'M14 -58 C22 -96 44 -110 62 -92']],
};
const parse = (d) => {
  const n = d.match(/-?\d+(\.\d+)?/g).map(Number);
  let from = [n[0], n[1]];
  const pts = [from];
  for (let i = 2; i < n.length; i += 6) {
    const to = [n[i + 4], n[i + 5]];
    pts.push(...bezier(from, [n[i], n[i + 1]], [n[i + 2], n[i + 3]], to, 10).slice(1));
    from = to;
  }
  return pts;
};
const poly = (pts) => `M${pts.map((p) => p.map((v) => Math.round(v)).join(' ')).join(' ')}Z`;
const brush = (d, width, o) => {
  const pts = parse(d);
  const dot = (p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(width * (1 - (o?.taper ?? 0.6)) * 0.5).toFixed(1)}"/>`;
  return `<path d="${poly(ribbon(pts, width, o))}"/>${dot(pts[0])}${dot(pts.at(-1))}`;
};

function word({ width, taper, vary, bounce = 0, tilt = 0, gap = 6, stretch = 1 }) {
  let x = 0, out = '';
  for (const c of 'tap-to-unwrap') {
    const [w, strokes] = G[c];
    out += `<g transform="translate(${x.toFixed(1)} ${between(-bounce, bounce).toFixed(1)}) rotate(${between(-tilt, tilt).toFixed(1)} ${w / 2} -50) scale(${stretch} 1)">${strokes.map((d) => brush(d, width, { taper, vary })).join('')}</g>`;
    x += w * stretch + gap;
  }
  return { out, width: x };
}

const INK = '#f4f8ff';
const DOT = '#ff7a59';

const bow = (width, pulled) => {
  seed(5);
  return [
    brush('M43 50 C30 24 4 20 6 40 C8 58 28 60 43 50', width, { taper: 0.2, vary: 0.07 }),
    brush('M43 50 C50 20 80 8 87 24 C93 39 74 48 58 42', width, { taper: 0.45, vary: 0.07 }),
    brush('M43 52 C36 64 30 76 16 85', width, { taper: 0.4, vary: 0.06 }),
    pulled ? brush('M45 52 C54 62 58 74 74 78', width, { taper: 0.25, vary: 0.06 }) : '',
    '<path d="M34 45C40 38 52 40 53 49C54 58 42 63 36 58C31 54 31 49 34 45Z"/>',
  ].join('');
};

const svg = (viewBox, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="${INK}">${body}</svg>\n`;

// Bow, tap dot and the name; the long ribbon end runs into the first letter.
export function lockup() {
  seed(21);
  const name = word({ width: 17, taper: 0.35, vary: 0.12, bounce: 2 });
  const tail = brush('M82 -55 C108 -12 140 24 184 16 C214 10 230 -20 250 -19', 13, { taper: 0.1, vary: 0.08 });
  const mark = `<g transform="translate(0 -150) scale(1.85)">${bow(10, false)}</g><circle cx="126" cy="-22" r="18" fill="${DOT}"/>`;
  return svg(`-4 -160 ${Math.ceil(232 + name.width + 8)} 226`, `${mark}${tail}<g transform="translate(232 0)">${name.out}</g>`);
}

// Only the bow and the dot, on a tile so it shows on light and dark tab bars.
export const favicon = () =>
  svg('0 0 64 64', `<rect width="64" height="64" rx="14" fill="#1b2a55"/><svg x="4" y="4" width="56" height="56" viewBox="0 4 102 92">${bow(13, true)}<circle cx="88" cy="72" r="11" fill="${DOT}"/></svg>`);
