// A bunch of flowers wrapped in paper, painted as separate layers so that the paper can be folded back
// one side at a time. art/build-flowers.mjs paints them. The flowers themselves are never part of a
// layer: they are laid on the stems, so a sender's choice costs only its own flowers.
// Everything lies on an 800 × 980 stage. The left side is also the right one, seen in a mirror.
import { between, oval, seed } from './brush.js';
import { GOLD, GREEN, bit, coat, curve, leaf, line, petal, soft } from './flowers.js';
import { shade } from './paint.js';

export const STAGE = [800, 980];
// The upright line the two sides mirror each other about.
export const MIDDLE = 402;
const JADE = '#4f9a86', INSIDE = '#f8ecd2';

// A straight edge in several points, so that corners stay corners under the brush.
const poly = (corners, step = 46) =>
  corners.flatMap(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length];
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / step));
    return Array.from({ length: n }, (_, j) => [ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
  });
// One big sprig on the outside of the paper.
function sprig(p, x, y, a, k) {
  const at = (t, d) => [x + Math.cos(a) * t * k - Math.sin(a) * d * k, y + Math.sin(a) * t * k + Math.cos(a) * d * k];
  const pale = '#8cc4ae';
  line(p, [at(0, 0), at(70, 8), at(150, 0)], 7, pale);
  for (const [t, d] of [[34, -1], [62, 1], [94, -1], [122, 1]]) petal(p, ...at(t, 0), a + d * 0.85, 58 * k, 15 * k, pale, { full: 0.5 });
  petal(p, ...at(146, 0), a, 58 * k, 15 * k, pale, { full: 0.5 });
}

// The side of the paper that lies on top, and the crease it turns about.
const SIDE = [[118, 236], [300, 262], [566, 560], [486, 742], [330, 742]];
export const CREASE = [[118, 236], [330, 742]];
const turned = ([x, y]) => {
  const [[ax, ay], [bx, by]] = CREASE;
  const length = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / length, uy = (by - ay) / length;
  const along = (x - ax) * ux + (y - ay) * uy;
  return [2 * (ax + ux * along) - x, 2 * (ay + uy * along) - y];
};

export const layers = {
  // What the flowers lie in: the inside of the sheet behind them, and its gathered end.
  back(p) {
    seed(221);
    soft(p, 404, 940, 210, 24, 0.3);
    coat(p, poly([[338, 720], [466, 720], [560, 936], [470, 922], [400, 952], [326, 922], [244, 938]]), shade(JADE, -0.16), { size: 34 });
    for (const [x, to] of [[372, 330], [402, 402], [432, 474]]) line(p, [[x, 760], [(x + to) / 2, 830], [to, 916]], 7, shade(JADE, -0.42));
    coat(p, poly([[118, 236], [214, 150], [318, 196], [404, 126], [492, 190], [596, 142], [686, 236], [474, 742], [330, 742]]), shade(INSIDE, -0.1), { size: 46, tone: 0.07 });
  },
  side(p) {
    seed(229);
    p.fill(poly(SIDE).map(([x, y]) => [x + 8, y + 14]), '#14060c', 0.3);
    const edge = coat(p, poly(SIDE), JADE, { angle: 1.0 });
    p.clip(edge, () => sprig(p, 388, 672, -2.15, 1.45));
    line(p, [[310, 276], [436, 416], [556, 556]], 15, INSIDE);
    line(p, [[296, 292], [416, 426], [532, 558]], 5, GOLD);
  },
  // The same side folded back: the inside of the sheet, with jade turned over along the rim.
  folded(p) {
    seed(233);
    const wing = SIDE.map(turned);
    p.fill(poly(wing).map(([x, y]) => [x + 4, y + 14]), '#14060c', 0.28);
    const edge = coat(p, poly(wing), INSIDE, { size: 46, tone: 0.06, angle: 1.0, light: false });
    p.clip(edge, () => p.stroke(poly(wing.slice(1, 4), 60).slice(0, 9), JADE, 54, { taper: 0, vary: 0.06 }));
  },
  // Raffia, wound round twice and knotted: no bow, which the chocolates and the small bouquet have.
  tie(p) {
    seed(211);
    const x = 404, y = 752, k = 1.16;
    const at = (pts) => pts.map(([a, b]) => [x + (a - 110) * k, y + (b - 76) * k]);
    soft(p, x, y, 76, 30, 0.24);
    bit(p, at([...curve([46, 40], [84, 54], [136, 54], [174, 40], 8), ...curve([176, 92], [136, 110], [84, 110], [44, 92], 8)]), '#dcb36a', { size: 22, angle: 0.06 });
    for (const row of [57, 75]) line(p, at(curve([46, row], [84, row + 15], [136, row + 15], [174, row], 8)), 7, shade('#dcb36a', -0.34));
    for (const end of [74, 150]) line(p, at(curve([112, 76], [110, 100], [end, 110], [end, 140])), 14, '#dcb36a');
    bit(p, oval(x + 2, y, 22, 20, 11), shade('#dcb36a', -0.12), { size: 12 });
  },
};

// ---------- the bunch: 800 × 960, tied at (400, 700) ----------
export const BUNCH = [800, 960];
// Where each flower goes, from the back to the front: across, down, size, turn, which view of it, and
// which of the chosen flowers it is when there are two of them and when there are three. No two are
// alike and the sides do not match, or one kind alone would look like a pattern.
export const SLOTS = [
  [310, 92, 0.95, -0.25, 'bud', 1, 2], [668, 236, 0.92, 0.5, 'bud', 0, 0], [92, 292, 0.86, -0.6, 'bud', 0, 1],
  [414, 176, 0.9, 0.08, 'open', 0, 0], [226, 214, 0.9, -0.3, 'aside', 0, 1], [566, 214, 1, 0.3, 'open', 1, 2],
  [126, 392, 0.94, -0.5, 'open', 1, 2], [686, 386, 0.88, 0.55, 'aside', 0, 1],
  [314, 336, 1.06, -0.2, 'open', 1, 2], [502, 344, 0.9, 0.16, 'aside', 0, 1],
  [226, 496, 0.9, -0.42, 'aside', 0, 0], [590, 478, 1.04, 0.35, 'open', 1, 1], [404, 498, 1.14, 0.9, 'open', 0, 0],
];

export function stems(p) {
  seed(201);
  const green = (pts, w, c) => p.stroke(pts, c, w, { taper: 0.25, vary: 0.12 });
  SLOTS.forEach(([x, y, size, , view], i) => green(curve([x, y + (view === 'bud' ? 44 : 30) * size], [x, y + 150], [400 + (x - 400) * 0.12, 600], [400 + (i - 6) * 4, 720]), 13, i % 2 ? '#47763f' : '#5f8f4c'));
  for (let i = -3; i <= 3; i++) green(curve([400 + i * 7, 690], [400 - i * 10, 770], [400 - i * 20, 830], [400 - i * 31 + 4, 900 - Math.abs(i) * 14]), 15, i % 2 ? '#47763f' : '#5f8f4c');
  for (const [x, y, a, len] of [[300, 200, -2.1, 120], [500, 186, -1.0, 130], [160, 300, -2.7, 110], [646, 310, -0.3, 120], [140, 450, 2.8, 120], [668, 450, 0.3, 120], [260, 560, 2.5, 130], [548, 560, 0.65, 130], [340, 470, -2.5, 150], [470, 470, -0.7, 150], [400, 330, -1.57, 140]]) leaf(p, x, y, a, len, between(0, 1) > 0.5 ? GREEN : '#3c6a42');
}

// How the bunch lies in its paper: its size there and where its knot is. Shut, it has sunk a little way
// in, and each flower is drawn in until the paper covers it.
export const IN_PAPER = { scale: 0.84, knot: [402, 668], sunk: 92 };
// How far a flower of the bunch has to come towards the middle for the paper, which narrows towards the
// knot, to cover it.
export const drawnIn = ([x, y, size, , view]) => {
  const [dx, reach] = [x - 400, (view === 'bud' ? 60 : 125) * size];
  const most = Math.max(20, 370 - y * 0.42 - reach);
  return Math.round(Math.abs(dx) > most ? Math.sign(dx) * (Math.abs(dx) - most) : 0);
};

// =================== the letter ===================
// The sheet laid flat, with two corners turned in. It is cut in nine to fit any message: its corners
// keep their shape and the plain sides and middle stretch.
export const SHEET = [520, 520];
export function sheet(p) {
  const [w, h] = SHEET;
  seed(239);
  coat(p, poly([[6, 8], [w - 8, 4], [w - 5, h - 6], [8, h - 5]]), JADE, { size: 34, light: false });
  coat(p, poly([[24, 27], [w - 27, 23], [w - 24, h - 25], [26, h - 24]]), INSIDE, { size: 46, tone: 0.045, light: false });
  for (const [x, dx] of [[4, 1], [w - 4, -1]]) {
    const y = h - 3, reach = 96;
    p.g.globalCompositeOperation = 'destination-out';
    p.fill(poly([[x - dx * 30, y - reach - 30], [x - dx * 30, y + 30], [x + dx * (reach + 30), y + 30]], 20), '#000');
    p.g.globalCompositeOperation = 'source-over';
    p.fill(poly([[x, y - reach], [x + dx * (reach + 6), y - reach - 3], [x + dx * reach, y - 3]], 20), '#14060c', 0.2);
    bit(p, poly([[x - dx, y - reach - 2], [x + dx * (reach - 6), y - reach + 6], [x + dx * (reach + 2), y], [x + dx * 42, y - 42]], 18), shade(JADE, 0.12), { size: 20 });
  }
}
