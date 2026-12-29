// Sketches only: three ideas for a birthday cake gift, for choosing between. Nothing here ships.
// Each cake lies on an 800 × 1000 stage in layers, as the gift would load it: the cake without its
// candles, then one candle, one flame and one wisp of smoke to be placed again and again.
//
// The rules, taken from the lucky envelope and the box of chocolates:
//  1. One broad brush. Every surface is a `coat`: long strokes, lit from the upper left, dry edges.
//  2. No gradients and no speckle. Roundness comes from the coat and two loose strokes at its sides.
//  3. Few, large motifs, five petals to a flower, never dots by the hundred.
//  4. One body colour to a surface, gold and cream for trim, one hand-drawn line round each big face.
//  5. The same short shadow, down and to the right, under whatever stands on something.
import { between, bezier, oval, ribbon, seed } from '../brush.js';
import { shade } from '../paint.js';

const GOLD = '#e9b552', LIGHT = '#ffe09a', CREAM = '#fbf1da';
const curve = (a, b, c, d, n = 14) => bezier(a, b, c, d, n);

// ---------- the shared hand ----------
// Rule 1. `size` only drops for shapes too small to hold a broad stroke.
const coat = (p, pts, color, o = {}) => p.painted(pts, color, { rough: 3.5, size: 42, angle: 1.35, tone: 0.2, ...o });
const bit = (p, pts, color, o = {}) => coat(p, pts, color, { rough: 1.5, size: 16, light: false, tone: 0.16, ...o });
// Rule 4: the envelope's gold line.
const line = (p, pts, w = 8, color = GOLD) => p.stroke(pts, color, w, { taper: 0.35, vary: 0.2 });
// Rule 5: the box's shadow.
const soft = (p, x, y, rx, ry, a = 0.3) => p.fill(oval(x + 6, y + 8, rx, ry, 22, 0.08), '#14060c', a);
// Half an ellipse, the near side: from the right-hand end round the front to the left.
const front = (x, y, rx, ry, n = 16) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * Math.PI) * rx, y + Math.sin((i / n) * Math.PI) * ry]);

// A round wall, rule 2: the coat, then a few loose strokes of light on the left and shade on the right.
function side(p, x, top, rx, ry, h, color, o = {}) {
  const edge = coat(p, [...front(x, top, rx, ry), ...front(x, top + h, rx, ry).reverse()], color, o);
  p.clip(edge, () => {
    for (const [at, c, n] of [[-0.82, shade(color, 0.22), 7], [0.8, shade(color, -0.28), 9], [0.94, shade(color, -0.4), 5]]) {
      for (let i = 0; i < n; i++) p.dab(x + rx * at + between(-14, 14), top + between(0.1, 1.1) * h, between(50, 110), between(16, 26), 1.5 + between(-0.16, 0.16), c, 0.55);
    }
  });
  return edge;
}
const face = (p, x, y, rx, ry, color, o = {}) => coat(p, oval(x, y, rx, ry, 30, 0.012), color, { angle: 0.5, ...o });
// Icing that has run over the edge, in a few fat drops.
function drips(p, x, y, rx, ry, color, deep = 62, n = 6) {
  const lip = Array.from({ length: n * 6 + 1 }, (_, i) => {
    const a = (i / (n * 6)) * Math.PI;
    const fall = Math.max(0, Math.sin((i / 6) * Math.PI * 2 - 1.2)) ** 0.7 * deep * (0.55 + 0.45 * Math.abs(Math.sin(i * 0.37 + 1)));
    return [x + Math.cos(a) * (rx + 5), y + Math.sin(a) * (ry + 3) + 20 + fall];
  });
  coat(p, [...front(x, y - 4, rx + 5, ry + 3), ...lip.reverse()], color, { rough: 2, size: 34 });
}
// A cake stand like the globe's: a foot, and a plate with one line round it.
function stand(p, y, rx, color) {
  soft(p, 400, y + 92, rx * 0.7, 24, 0.32);
  coat(p, [[352, y + 30], [448, y + 30], [436, y + 60], [520, y + 90], [400, y + 104], [280, y + 90], [364, y + 60]], shade(color, -0.12), { size: 30 });
  side(p, 400, y, rx, 46, 32, shade(color, -0.1), { size: 30 });
  face(p, 400, y, rx, 46, color);
  line(p, front(400, y + 17, rx - 6, 46), 8);
}
// The envelope's flower: five round petals and a plain heart.
function flower(p, x, y, r, color, heart = GOLD) {
  const turn = between(0, 6);
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * 6.283;
    bit(p, oval(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, r * 0.5, 12, 0.08), color, { rough: 1, size: 11 });
  }
  p.fill(oval(x, y, r * 0.3, r * 0.3, 9), heart);
}
const leaf = (p, x, y, a, len, color = '#4f7d45') => {
  const tip = [x + Math.cos(a) * len, y + Math.sin(a) * len], w = [-Math.sin(a) * len * 0.34, Math.cos(a) * len * 0.34];
  const mid = [(x + tip[0]) / 2, (y + tip[1]) / 2];
  bit(p, [[x, y], [mid[0] + w[0], mid[1] + w[1]], tip, [mid[0] - w[0], mid[1] - w[1]]], color, { size: 11, angle: a });
  line(p, [[x, y], tip], 4, '#a9c67a');
};
// Painted like the flowers, not cut out: a four-pointed star.
const star = (p, x, y, r, color = LIGHT) =>
  bit(p, [[x, y - r], [x + r * 0.3, y - r * 0.3], [x + r, y], [x + r * 0.3, y + r * 0.3], [x, y + r], [x - r * 0.3, y + r * 0.3], [x - r, y], [x - r * 0.3, y - r * 0.3]], color, { rough: r * 0.07, size: Math.max(9, r * 0.6) });

// ---------- candle, flame and smoke, shared by all three ----------
// The foot of the candle is at (x, y). Its wick ends h + 20 above that.
export function candle(p, x, y, { h = 130, w = 38, wax, stripe }) {
  soft(p, x, y - 4, w * 0.7, 10, 0.25);
  const edge = bit(p, [[x - w / 2, y - h], [x, y - h - 7], [x + w / 2, y - h], [x + w / 2 + 2, y - 2], [x, y + 7], [x - w / 2 - 2, y - 2]], wax, { rough: 2, size: 18, angle: 1.57 });
  p.clip(edge, () => {
    for (let k = 0; k < h / 46; k++) line(p, [[x - w, y - h + k * 46 + 34], [x, y - h + k * 46 + 18], [x + w, y - h + k * 46 + 6]], 17, stripe);
    for (let i = 0; i < 5; i++) p.dab(x + w * 0.34, y - between(0.1, 0.9) * h, between(34, 60), 12, 1.57, '#4a1230', 0.25);
  });
  line(p, [[x, y - h - 3], [x + 1, y - h - 13], [x + 4, y - h - 20]], 7, '#4a2a22');
}
export const wickOf = (h) => h + 18;

// Its base sits on the wick at (x, y). A painted drop in two coats, like the lamp in the globe.
export function flame(p, x, y, k = 1) {
  const drop = (s, lift, color) => bit(p, [
    [x + 3 * s * k, y - (82 * s + lift) * k], [x + 13 * s * k, y - (50 * s + lift) * k], [x + 27 * s * k, y - (24 * s + lift) * k],
    [x + 19 * s * k, y - (2 * s + lift) * k], [x, y - (lift - 6 * s) * k], [x - 19 * s * k, y - (2 * s + lift) * k], [x - 25 * s * k, y - (24 * s + lift) * k], [x - 9 * s * k, y - (52 * s + lift) * k],
  ], color, { rough: 2.2 * s, size: 14, angle: 1.57, tone: 0.1 });
  drop(1.05, -2, '#f08a2c');
  drop(0.62, 6, '#ffdc6e');
}

export function smoke(p, x, y, k = 1, color = CREAM, turn = 1) {
  const path = curve([x, y], [x + 34 * k * turn, y - 36 * k], [x - 34 * k * turn, y - 70 * k], [x + 12 * k * turn, y - 112 * k], 24);
  p.fill(ribbon(path, 17 * k, { taper: 0.95, vary: 0.3 }), color, 0.6);
  p.fill(oval(x, y, 5 * k, 5 * k, 8), '#f08a2c');
}

// =================== A. Strawberry cream: a round sponge on a stand, the wish on a topper ===================
const BERRY = '#c92f3c', SPONGE = '#d9933f';

function strawberry(p, x, y, s, lean = 0) {
  const at = (pts) => pts.map(([a, b]) => [x + (a * Math.cos(lean) - b * Math.sin(lean)) * s, y + (a * Math.sin(lean) + b * Math.cos(lean)) * s]);
  soft(p, x, y + 4, 40 * s, 14 * s, 0.25);
  coat(p, at([[0, -68], [23, -52], [40, -20], [30, 4], [0, 12], [-30, 4], [-40, -20], [-23, -52]]), BERRY, { rough: 2, size: 18 });
  for (const [a, b] of [[-17, -30], [5, -44], [17, -22], [-3, -12]]) p.fill(oval(...at([[a, b]])[0], 3.5 * s, 5 * s, 7), LIGHT);
  for (const a of [0.15, 1.57, 3.0]) leaf(p, ...at([[0, 2]])[0], a + lean, 32 * s);
}
const cream = (p, x, y, r) => {
  soft(p, x, y + 4, r, r * 0.4, 0.18);
  coat(p, [[x - r, y], [x - r * 0.7, y - r * 0.55], [x - r * 0.2, y - r * 0.65], [x + r * 0.12, y - r * 1.15], [x + r * 0.35, y - r * 0.62], [x + r * 0.8, y - r * 0.45], [x + r, y + r * 0.05], [x, y + r * 0.38]], CREAM, { rough: 2, size: 18 });
  line(p, curve([x - r * 0.8, y - r * 0.05], [x - r * 0.3, y + r * 0.34], [x + r * 0.35, y + r * 0.24], [x + r * 0.7, y - r * 0.3]), 6, '#d9b99a');
};

const strawberryCake = {
  id: 'strawberry',
  name: 'Strawberry cream',
  theme: { top: '#8c3550', night: '#2b0f1f', accent: '#ffd9a0', muted: '#f3cfd9' },
  // Feet of the candles, back ones higher up the top of the cake.
  candles: [[180, 560], [290, 530], [400, 582], [510, 530], [620, 560]].map(([x, y], i) => ({ x, y, h: 134, wax: ['#fbf1da', '#e45a70'][i % 2], stripe: ['#c92f3c', '#fbf1da'][i % 2] })),
  smoke: CREAM,
  cake(p) {
    seed(501);
    stand(p, 852, 330, '#b83a58');
    const X = 400, RX = 272, RY = 58;
    soft(p, X, 854, RX, 46, 0.28);
    // Two sponges and a broad band of cream and fruit between them.
    side(p, X, 700, RX, RY, 148, SPONGE);
    side(p, X, 668, RX + 4, RY, 46, CREAM, { size: 26 });
    // Strawberries cut in half, lying in the cream, point to one side then the other.
    [0.5, 1.03, 1.57, 2.11, 2.64].forEach((a, i) => {
      const x = X + Math.cos(a) * (RX + 2), y = 692 + Math.sin(a) * RY, w = 25 + Math.sin(a) * 19, d = i % 2 ? 1 : -1;
      const half = (k) => [[x - d * w * 1.2 * k, y + 2], [x - d * w * 0.4 * k, y - 18 * k], [x + d * w * 0.6 * k, y - 23 * k], [x + d * w * k, y - 6 * k], [x + d * w * k, y + 8 * k], [x + d * w * 0.6 * k, y + 22 * k], [x - d * w * 0.4 * k, y + 17 * k]];
      bit(p, half(1), BERRY, { size: 14 });
      bit(p, half(0.58), '#f48a8c', { size: 11 });
      line(p, [[x - d * w * 0.45, y], [x + d * w * 0.3, y]], 5, CREAM);
    });
    side(p, X, 552, RX, RY, 122, SPONGE);
    drips(p, X, 552, RX, RY, CREAM, 70);
    face(p, X, 548, RX + 5, RY + 3, CREAM);
    line(p, front(X, 548, RX - 18, RY - 9), 7);
    // Five berries at the back, four swirls of cream and two berries at the front.
    for (const [x, y, s, a] of [[238, 536, 0.95, -0.2], [344, 516, 0.9, 0.1], [456, 516, 0.9, -0.1], [564, 536, 0.95, 0.2]]) strawberry(p, x, y, s, a);
    for (const [x, y] of [[180, 572], [290, 596], [510, 596], [620, 572]]) cream(p, x, y, 38);
    strawberry(p, 344, 600, 1.05, -0.35);
    strawberry(p, 458, 602, 1.05, 0.35);
    // Blossom on the plate, as beside the envelope.
    for (const [x, y, r] of [[110, 848, 40], [160, 884, 28], [690, 852, 36]]) {
      leaf(p, x, y, x < 400 ? 2.8 : 0.3, r * 1.8);
      flower(p, x, y, r, '#f49db0', '#c9486a');
    }
  },
  // The wish rises on two striped sticks and stands in the cake.
  wish(p) {
    seed(521);
    for (const x of [236, 564]) {
      line(p, [[x, 300], [x + (x < 400 ? 4 : -4), 540]], 17, CREAM);
      for (let y = 400; y < 530; y += 44) line(p, [[x - 6, y + 6], [x + 12, y - 6]], 10, BERRY);
    }
    const card = [[44, 16], [756, 8], [762, 374], [38, 382]];
    soft(p, 402, 196, 362, 180, 0.22);
    coat(p, card, '#fbf3e2', { rough: 4, size: 46, tone: 0.07 });
    line(p, [[68, 40], [400, 33], [734, 34], [738, 350], [400, 356], [64, 358], [68, 40]], 7);
    strawberry(p, 98, 86, 0.9, -0.5);
    strawberry(p, 706, 82, 0.9, 0.5);
    for (const [x, y] of [[80, 344], [722, 338]]) flower(p, x, y, 30, '#f49db0', '#c9486a');
  },
};

// =================== B. Midnight stars: two dark tiers and gold, the wish written in the sky ===================
const BLUE = '#2c4a86', PLUM = '#4b3579';
const midnightCake = {
  id: 'midnight',
  name: 'Midnight stars',
  theme: { top: '#3a3478', night: '#080a20', accent: '#ffd27d', muted: '#c9cdf2' },
  candles: [[152, 690, 104], [290, 420, 112], [400, 442, 134], [510, 420, 112], [648, 690, 104]].map(([x, y, h]) => ({ x, y, h, wax: '#eab64c', stripe: '#fbf1da' })),
  smoke: '#c3ccf5',
  cake(p) {
    seed(541);
    stand(p, 860, 340, '#c99a3f');
    soft(p, 400, 862, 286, 46, 0.32);
    const tier = (top, rx, ry, h, color) => {
      side(p, 400, top, rx, ry, h, color);
      drips(p, 400, top, rx, ry, GOLD, 58, rx > 230 ? 6 : 5);
      face(p, 400, top - 4, rx + 5, ry + 3, shade(color, 0.14));
      line(p, front(400, top - 4, rx - 16, ry - 8), 7);
    };
    tier(690, 286, 56, 168, BLUE);
    for (const [x, y, r] of [[196, 830, 30], [330, 866, 24], [482, 868, 32], [616, 826, 26]]) star(p, x, y, r);
    soft(p, 400, 694, 200, 40, 0.34);
    tier(462, 194, 40, 226, PLUM);
    const moon = [...curve([388, 544], [304, 552], [304, 656], [388, 668], 14), ...curve([388, 668], [346, 636], [346, 578], [388, 544], 14).slice(1, -1)];
    bit(p, moon, LIGHT, { size: 18, rough: 2 });
    for (const [x, y, r] of [[466, 576, 30], [504, 648, 18], [262, 590, 18]]) star(p, x, y, r);
    for (const [x, y] of [[232, 728], [568, 728]]) {
      leaf(p, x, y, x < 400 ? 2.7 : 0.4, 62, '#3f6a5a');
      flower(p, x, y, 36, CREAM);
    }
  },
  // No paper: the sparks of the candles settle in the sky and the words are written between them.
  wish(p) {
    seed(561);
    const stars = [[70, 150, 30], [150, 62, 19], [268, 34, 15], [402, 66, 38], [540, 30, 16], [654, 74, 21], [736, 164, 31]];
    for (let i = 1; i < stars.length; i++) p.stroke([stars[i - 1].slice(0, 2), stars[i].slice(0, 2)], '#8d88c8', 5, { taper: 0.5, vary: 0.3 });
    for (const [x, y, r] of [...stars, [44, 300, 16], [756, 318, 19], [96, 392, 22], [700, 404, 24]]) star(p, x, y, r);
  },
};

// =================== C. Cupcake party: six on a tiered stand, one candle each, bunting for the wish ===================
const JADE = '#3f9482';
const CASES = ['#e9a53c', '#c24766', '#c24766', '#e9a53c', '#c24766', '#e9a53c'];
const FROSTING = ['#ee9aae', '#fbf1da', '#fbf1da', '#ee9aae', '#fbf1da', '#ee9aae'];
export const SPOTS = [[400, 392], [284, 626], [516, 626], [170, 862], [400, 862], [630, 862]];

function cupcake(p, x, y, i) {
  // y is where the paper case stands.
  soft(p, x, y - 4, 86, 18, 0.28);
  const edge = coat(p, [[x - 82, y - 86], [x + 82, y - 86], [x + 60, y - 2], [x, y + 10], [x - 60, y - 2]], CASES[i], { rough: 2.5, size: 30 });
  p.clip(edge, () => {
    for (const k of [-3, -1, 1, 3]) line(p, [[x + k * 22, y - 92], [x + k * 16, y + 14]], 9, shade(CASES[i], k < 0 ? 0.3 : -0.25));
  });
  const c = FROSTING[i];
  for (const [dy, rx, ry] of [[94, 94, 34], [124, 72, 31], [150, 46, 27]]) {
    coat(p, oval(x, y - dy, rx, ry, 18, 0.07), c, { rough: 3, size: 24, angle: 0.3 });
    line(p, curve([x - rx * 0.8, y - dy + 2], [x - rx * 0.4, y - dy + ry * 0.8], [x + rx * 0.4, y - dy + ry * 0.66], [x + rx * 0.84, y - dy - ry * 0.3]), 7, shade(c, -0.22));
  }
  flower(p, x + (i % 2 ? -46 : 46), y - 96, 24, c === CREAM ? '#f49db0' : CREAM);
}

const cupcakes = {
  id: 'cupcakes',
  name: 'Cupcake party',
  theme: { top: '#2f7a72', night: '#0c2529', accent: '#ffd27d', muted: '#cbe9e2' },
  candles: SPOTS.map(([x, y], i) => ({ x, y: y - 156, h: 84, w: 32, wax: '#fbf1da', stripe: CASES[i] })),
  smoke: CREAM,
  cake(p) {
    seed(601);
    soft(p, 400, 958, 270, 28, 0.32);
    coat(p, [[324, 946], [476, 946], [426, 906], [422, 420], [378, 420], [374, 906]], '#8f5232', { size: 28 });
    const plate = (y, rx) => {
      side(p, 400, y, rx, 30, 30, shade(JADE, -0.14), { size: 24 });
      face(p, 400, y, rx, 30, JADE, { size: 36 });
      line(p, front(400, y + 14, rx - 6, 30), 7);
    };
    // From the top down, each plate and then the cakes on it.
    plate(398, 122);
    cupcake(p, ...SPOTS[0], 0);
    plate(632, 238);
    for (const i of [1, 2]) cupcake(p, ...SPOTS[i], i);
    plate(868, 350);
    for (const i of [3, 4, 5]) cupcake(p, ...SPOTS[i], i);
  },
  // Bunting drops in above; the wish itself is on a note under the stand.
  wish(p) {
    seed(621);
    const string = curve([-10, 14], [180, 92], [620, 92], [810, 14], 40);
    line(p, string, 8, CREAM);
    for (let k = 0; k < 7; k++) {
      const i = (3 + k * 5.6) | 0, [x, y] = string[i], [nx, ny] = string[i + 1], a = Math.atan2(ny - y, nx - x);
      const at = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v];
      const color = ['#e9a53c', '#c24766', CREAM][k % 3];
      coat(p, [at(-44, 0), at(44, 0), at(24, 44), at(0, 96), at(-24, 44)], color, { rough: 2.5, size: 24 });
      flower(p, ...at(0, 32), 17, color === CREAM ? '#c24766' : CREAM);
    }
  },
};

export const cakes = [strawberryCake, midnightCake, cupcakes];
