// The notes a sender can tuck into a lucky envelope: three wishes and three promises. The words are not
// painted: the gift writes them over the art, in the reader's language. art/build-tuck.mjs paints them.
// A sent link names its note, so only ever add. Each lies on a 520 × 720 stage, in the envelope's units.
//
// A toy at first glance, never a banknote: upright, cut to a shape no money has, one big cartoon to a
// note and a count of something nobody can spend. No frame, portrait, emblem, serial or currency, and
// never a count that is also the value of a real note.
import { bezier, oval, seed } from './brush.js';
import { TUCK } from './envelope-layout.js';
import { INK } from './paint.js';

export const STAGE = [520, 720];
// What is cut out of the stage for the gift. The small picture on the create page has no room for words,
// so its paper starts lower down, and a square is cut out.
export const CUT = [40, 60, TUCK.width, TUCK.height];
export const THUMB_CUT = [32, 238, 456, 456];
const [L, T, R, B, MID] = [60, 80, 460, 680, 260];
const SHORT = 250;
const GOLD = '#e9b552', LIGHT = '#ffe09a', CREAM = '#fbf1da';

// ---------- the shared hand, as in the cakes ----------
// Points laid twice where two curves meet would leave a coat without its strokes.
const once = (pts) => pts.filter(([x, y], i) => Math.hypot(x - pts.at(i - 1)[0], y - pts.at(i - 1)[1]) > 0.5);
const coat = (p, pts, color, o = {}) => p.painted(once(pts), color, { rough: 3, size: 42, angle: 1.35, tone: 0.16, edges: false, ...o });
const bit = (p, pts, color, o = {}) => coat(p, pts, color, { rough: 1.2, size: 16, light: false, tone: 0.12, ...o });
const line = (p, pts, w = 7, color = GOLD) => p.stroke(pts, color, w, { taper: 0.35, vary: 0.2 });
const curve = (a, b, c, d, n = 14) => bezier(a, b, c, d, n);
const dot = (p, x, y, rx, ry, color, alpha = 1) => p.fill(oval(x, y, rx, ry, 14, 0.02), color, alpha);
const disc = (p, x, y, r, color, o) => bit(p, oval(x, y, r, r, 26, 0.015), color, { size: Math.max(12, r * 0.45), ...o });
const arc = (x, y, r, from, to, n = 10) => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / n;
  return [x + Math.cos(a) * r, y + Math.sin(a) * r];
});
// A happy face: the seal's eyes and cheeks on something round.
function happy(p, x, y, r, { asleep = false, mouth = '#8a4a3a', cheek = '#f2857f' } = {}) {
  for (const d of [-1, 1]) {
    if (asleep) p.stroke(curve([x + d * r * 0.2, y - r * 0.02], [x + d * r * 0.26, y + r * 0.14], [x + d * r * 0.5, y + r * 0.14], [x + d * r * 0.56, y - r * 0.02]), INK, r * 0.07, { taper: 0.4, vary: 0.1 });
    else {
      dot(p, x + d * r * 0.36, y - r * 0.06, r * 0.11, r * 0.14, INK);
      dot(p, x + d * r * 0.36 + r * 0.035, y - r * 0.11, r * 0.042, r * 0.048, '#fff');
    }
    dot(p, x + d * r * 0.62, y + r * 0.2, r * 0.13, r * 0.085, cheek, 0.6);
  }
  const w = asleep ? 0.13 : 0.27;
  p.stroke(curve([x - r * w, y + r * 0.24], [x - r * w * 0.6, y + r * (0.24 + w)], [x + r * w * 0.6, y + r * (0.24 + w)], [x + r * w, y + r * 0.24]), mouth, r * 0.065, { taper: 0.4, vary: 0.1 });
}

// ---------- wishes: a biscuit-edged card, room for a count of something good, a small world below ----------
// Round bites of a biscuit cutter all the way round. Never an arch: with "peace" on it, that is a headstone.
function biscuit(top) {
  const r = 40, [x0, y0, x1, y1] = [L + 28, top + 28, R - 28, B - 28];
  const side = (ax, ay, bx, by, n, turn) => Array.from({ length: n }, (_, i) => arc(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, r, turn - (i ? 1 : 1.9), turn + 1, 7)).flat();
  const down = Math.round((y1 - y0) / 68);
  return [...side(x0, y0, x1, y0, 5, -Math.PI / 2), ...side(x1, y0, x1, y1, down, 0), ...side(x1, y1, x0, y1, 5, Math.PI / 2), ...side(x0, y1, x0, y0, down, Math.PI)];
}

function wishCard(p, { paper, scene }, top) {
  const edge = coat(p, biscuit(top), paper, { rough: 1, tone: 0.09, light: false });
  p.clip(edge, () => scene(p));
}

const wishes = [
  {
    id: 'smiles',
    paper: '#f7cf7a',
    scene(p) {
      // The sun comes up out of the envelope.
      const [x, y] = [MID, 520];
      for (let i = 0; i < 13; i++) {
        const a = -Math.PI + (i / 12) * Math.PI;
        bit(p, [[x + Math.cos(a - 0.1) * 138, y + Math.sin(a - 0.1) * 138], [x + Math.cos(a) * (i % 2 ? 172 : 190), y + Math.sin(a) * (i % 2 ? 172 : 190)], [x + Math.cos(a + 0.1) * 138, y + Math.sin(a + 0.1) * 138]], '#e4672f', { size: 12, angle: a });
      }
      disc(p, x, y, 128, '#f08a34', { size: 40 });
      happy(p, x, y - 12, 128);
      coat(p, [[L - 10, 620], ...curve([L - 10, 612], [150, 560], [230, 588], [300, 616], 12), ...curve([300, 616], [360, 590], [420, 580], [R + 10, 600], 10), [R + 10, B + 10], [L - 10, B + 10]], '#5d8c46', { size: 34, angle: 0.1, light: false });
    },
  },
  {
    id: 'peace',
    paper: '#8ec5bd',
    scene(p) {
      // A paper boat on still water.
      disc(p, 384, 374, 32, '#fbe2a0');
      coat(p, [[L - 10, 540], [200, 532], [340, 542], [R + 10, 534], [R + 10, B + 10], [L - 10, B + 10]], '#2a7480', { size: 40, angle: 0.02, light: false });
      const [x, y] = [MID, 560];
      bit(p, [[x - 64, y - 54], [x, y - 186], [x + 4, y - 50]], '#fbf1da', { size: 26 });
      bit(p, [[x + 64, y - 54], [x, y - 186], [x + 2, y - 50]], '#e6cfa6', { size: 26 });
      bit(p, [[x - 150, y - 80], [x - 50, y - 50], [x, y - 64], [x + 50, y - 50], [x + 150, y - 80], [x + 92, y + 14], [x - 92, y + 14]], '#d83b3a', { size: 30, angle: 0.1 });
      bit(p, [[x - 50, y - 50], [x, y - 64], [x + 50, y - 50], [x + 8, y + 13], [x - 8, y + 13]], '#ef6a58', { size: 22 });
      for (const [a, b, w] of [[96, 590, 130], [270, 606, 150], [120, 640, 110]]) line(p, curve([a, b], [a + w * 0.3, b + 11], [a + w * 0.7, b + 11], [a + w, b]), 7, '#bfe6da');
    },
  },
  {
    id: 'sleep',
    paper: '#4b3f86',
    scene(p) {
      // The moon asleep on a cloud.
      const [x, y] = [MID, 506];
      disc(p, x, y, 112, '#ffe09a', { size: 36 });
      happy(p, x, y - 4, 112, { asleep: true });
      // A striped nightcap with a star at its tip, flopping to one side.
      const cap = bit(p, [[x - 92, y - 64], [x - 66, y - 120], [x - 4, y - 150], [x + 66, y - 140], [x + 128, y - 92], [x + 156, y - 34], [x + 138, y - 30], [x + 108, y - 68], [x + 88, y - 62], [x + 40, y - 92], [x - 30, y - 94]], '#3f9482', { size: 24, angle: 0.3 });
      p.clip(cap, () => {
        for (const [a, b, c, d] of [[-50, -160, -34, -80], [10, -165, 24, -76], [76, -160, 64, -60], [150, -110, 100, -50]]) line(p, [[x + a, y + b], [x + c, y + d]], 17, '#bfe6da');
      });
      const tip = [x + 148, y - 20];
      bit(p, Array.from({ length: 10 }, (_, i) => [tip[0] + Math.cos(i * 0.628 - 1.57) * (i % 2 ? 13 : 30), tip[1] + Math.sin(i * 0.628 - 1.57) * (i % 2 ? 13 : 30)]), GOLD, { size: 10 });
      coat(p, [[L - 20, 604], [110, 574], [170, 594], [226, 568], [300, 592], [360, 566], [420, 590], [R + 20, 572], [R + 20, B + 10], [L - 20, B + 10]], '#c9c0ea', { size: 34, angle: 0.1, light: false });
    },
  },
];

// ---------- promises: a ticket with a stub, kept by the sender in person ----------
// On tinted paper, so that it is never taken for the cream letter behind it.
const TEAR = T + 448;
const ticket = (top) => [[L + 22, top], [R - 22, top - 2], ...arc(R, top, 24, Math.PI, Math.PI / 2, 5), ...arc(R, TEAR, 28, -Math.PI / 2, -Math.PI * 1.5, 10), ...arc(R, B, 24, -Math.PI / 2, -Math.PI, 5), ...arc(L, B, 24, 0, -Math.PI / 2, 5), ...arc(L, TEAR, 28, Math.PI / 2, -Math.PI / 2, 10), ...arc(L, top, 24, Math.PI / 2, 0, 5)];

function promise(p, { paper, stub, scene }, top) {
  const edge = coat(p, ticket(top), paper, { tone: 0.07, light: false, rough: 2 });
  p.clip(edge, () => coat(p, [[L - 10, TEAR], [R + 10, TEAR], [R + 10, B + 10], [L - 10, B + 10]], stub, { rough: 1, size: 36, light: false }));
  for (let x = L + 52; x < R - 60; x += 31) line(p, [[x, TEAR + 20], [x + 18, TEAR + 20]], 7, CREAM);
  scene(p);
}
const steam = (p, x, y, color) => {
  for (const d of [-1, 0, 1]) p.stroke(curve([x + d * 38, y], [x + d * 38 - 22, y - 20], [x + d * 38 + 22, y - 34], [x + d * 38, y - 58]), color, 9, { taper: 0.7, vary: 0.2 });
};

const promises = [
  {
    id: 'coffee',
    paper: '#c3e2d3', stub: '#23705d',
    scene(p) {
      // A phin dripping into a glass, condensed milk at the bottom.
      const [x, y] = [MID, 500];
      const glass = bit(p, [[x - 66, y - 120], [x + 66, y - 120], [x + 54, y], [x - 54, y]], '#cfe3da', { size: 24 });
      p.clip(glass, () => {
        bit(p, [[x - 80, y - 84], [x + 80, y - 84], [x + 80, y - 30], [x - 80, y - 30]], '#5a3222', { size: 24 });
        bit(p, [[x - 80, y - 32], [x + 80, y - 32], [x + 80, y + 10], [x - 80, y + 10]], '#f7e6bf', { size: 20 });
      });
      line(p, [[x - 50, y - 106], [x - 41, y - 12]], 8, '#f4fbf6');
      line(p, [[x, y - 118], [x, y - 88]], 8, '#5a3222');
      bit(p, [[x - 98, y - 132], [x + 98, y - 132], [x + 88, y - 116], [x - 88, y - 116]], '#b9862f', { size: 16, angle: 0 });
      bit(p, [[x - 58, y - 202], [x + 58, y - 202], [x + 50, y - 130], [x - 50, y - 130]], GOLD, { size: 26 });
      bit(p, [[x - 68, y - 214], [x + 68, y - 214], [x + 64, y - 198], [x - 64, y - 198]], '#b9862f', { size: 14, angle: 0 });
      disc(p, x, y - 224, 13, '#b9862f');
      line(p, [[x - 38, y - 188], [x - 33, y - 144]], 9, LIGHT);
    },
  },
  {
    id: 'hug',
    paper: '#f9ccd2', stub: '#b23f63',
    scene(p) {
      // A heart with its arms round itself.
      const [x, y] = [MID, 372];
      const shape = [...curve([x, y - 48], [x - 36, y - 122], [x - 150, y - 100], [x - 128, y + 6], 14), ...curve([x - 128, y + 6], [x - 112, y + 64], [x - 40, y + 104], [x, y + 132], 10).slice(1), ...curve([x, y + 132], [x + 40, y + 104], [x + 112, y + 64], [x + 128, y + 6], 10).slice(1), ...curve([x + 128, y + 6], [x + 150, y - 100], [x + 36, y - 122], [x, y - 48], 14).slice(1, -1)];
      bit(p, shape, '#d83b3a', { size: 36, light: true });
      happy(p, x, y - 10, 96, { mouth: '#5e131c', cheek: '#ffb3a6' });
      const ARM = '#a92430';
      for (const d of [-1, 1]) {
        const reach = curve([x + d * 124, y + 14], [x + d * 122, y + 80], [x + d * 50, y + 96], [x - d * 16, y + (d < 0 ? 62 : 90)], 18);
        p.fill(oval(...reach[0], 15, 15, 14, 0.02), ARM);
        p.stroke(reach, ARM, 30, { taper: 0, vary: 0.04 });
      }
      for (const d of [-1, 1]) disc(p, x - d * 24, y + (d < 0 ? 60 : 90), 19, CREAM);
    },
  },
  {
    id: 'meal',
    paper: '#c6d8f2', stub: '#3c5fa0',
    scene(p) {
      const [x, y] = [MID, 400];
      steam(p, x - 6, y - 72, '#e3c98f');
      bit(p, [[x - 104, y], [x - 92, y - 40], [x - 50, y - 62], [x, y - 72], [x + 52, y - 60], [x + 92, y - 38], [x + 104, y]], '#fffaf0', { size: 24, angle: 0.3, tone: 0.1 });
      for (const k of [0, 1]) line(p, [[x + 30 + k * 24, y + 14], [x + 112 + k * 30, y - 112 + k * 12]], 12, '#8f5232');
      bit(p, [[x - 126, y - 6], [x + 126, y - 6], [x + 104, y + 58], [x + 54, y + 96], [x - 54, y + 96], [x - 104, y + 58]], '#3c5fa0', { size: 32, light: true });
      bit(p, [[x - 50, y + 90], [x + 50, y + 90], [x + 44, y + 110], [x - 44, y + 110]], '#2c4a86', { size: 16 });
      line(p, curve([x - 112, y + 16], [x - 50, y + 32], [x + 50, y + 32], [x + 112, y + 16]), 7, CREAM);
      for (let i = 0; i < 5; i++) dot(p, x + Math.cos(i * 1.257 - 1.57) * 15, y + 62 + Math.sin(i * 1.257 - 1.57) * 15, 11, 11, CREAM);
      dot(p, x, y + 62, 7, 7, GOLD);
    },
  },
];

// Each paints itself whole, or `short` for the create page.
const painters = (card, notes, first) =>
  notes.map((note, i) => [
    note.id,
    (p, { short = false } = {}) => {
      seed(first + i * 7);
      card(p, note, short ? SHORT : T);
    },
  ]);
export const notes = Object.fromEntries([...painters(wishCard, wishes, 901), ...painters(promise, promises, 981)]);
