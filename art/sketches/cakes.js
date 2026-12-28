// Sketches only: three ideas for a birthday cake gift, for choosing between. Nothing here ships.
// Each cake lies on an 800 × 1000 stage in layers, as the gift would load it: the cake without its
// candles, then one candle, one flame and one wisp of smoke to be placed again and again.
import { between, bezier, oval, ribbon, rnd, seed, wobble } from '../brush.js';
import { shade } from '../paint.js';

const GOLD = '#e9b552', LIGHT = '#ffe09a', CREAM = '#fbf1da';
const curve = (a, b, c, d, n = 14) => bezier(a, b, c, d, n);
const line = (p, pts, w, color) => p.stroke(pts, color, w, { taper: 0.4, vary: 0.2 });
const soft = (p, x, y, rx, ry, a = 0.3) => p.fill(oval(x, y, rx, ry, 22, 0.06), '#14060c', a);
const shape = (p, pts, color, o = {}) => p.painted(pts, color, { rough: 2, size: 18, ...o });
// Half an ellipse, the near side: from the right-hand end round the front to the left.
const front = (x, y, rx, ry, n = 24) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * Math.PI) * rx, y + Math.sin((i / n) * Math.PI) * ry]);
const wallOf = (x, top, rx, ry, h) => [...front(x, top, rx, ry), ...front(x, top + h, rx, ry).reverse()];

// A round side of a cake or a plate: painted flat, then turned away at both edges.
function drum(p, x, top, rx, ry, h, color, { size = 30, shine = 0.3 } = {}) {
  const wall = wallOf(x, top, rx, ry, h);
  const edge = shape(p, wall, color, { size, angle: 0.02, light: false, tone: 0.12 });
  p.clip(edge, () => {
    for (const [from, w, c, a] of [[x - rx, rx * 0.3, shade(color, -0.4), 0.5], [x + rx * 0.62, rx * 0.4, shade(color, -0.5), 0.65], [x - rx * 0.6, rx * 0.34, shade(color, 0.4), shine]]) {
      for (let i = 0; i < 34; i++) p.dab(from + between(0, w), top + between(0, h + ry), between(30, h), between(10, 22), 1.57 + between(-0.08, 0.08), c, a * 0.45);
    }
  });
}

const flower = (p, x, y, r, color, heart = LIGHT, n = 5) => {
  const turn = between(0, 6);
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * 6.283;
    shape(p, oval(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.52, r * 0.48, r * 0.45, 12), color, { rough: 1, size: 9, tone: 0.1, light: false });
  }
  p.fill(oval(x, y, r * 0.28, r * 0.26, 10), heart);
};
const leaf = (p, x, y, a, len, color = '#5f8f4e') => {
  const tip = [x + Math.cos(a) * len, y + Math.sin(a) * len], side = [-Math.sin(a) * len * 0.32, Math.cos(a) * len * 0.32];
  const mid = [(x + tip[0]) / 2, (y + tip[1]) / 2];
  shape(p, [[x, y], [mid[0] + side[0], mid[1] + side[1]], tip, [mid[0] - side[0], mid[1] - side[1]]], color, { rough: 1.5, size: 10, angle: a });
  line(p, [[x, y], tip], 3, shade(color, 0.3));
};
const star = (p, x, y, r, color = LIGHT) => {
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * 6.283 - 1.5708, k = i % 2 ? r * 0.3 : r;
    return [x + Math.cos(a) * k, y + Math.sin(a) * k];
  });
  p.fill(pts.flatMap((a, i) => {
    const b = pts[(i + 1) % 8];
    return [a, a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]];
  }), color);
};

// ---------- candle, flame and smoke, shared by all three ----------
// The foot of the candle is at (x, y). Its wick ends h + 20 above that.
export function candle(p, x, y, { h = 130, w = 30, wax, stripe }) {
  const body = [[x - w / 2, y - h], [x - w * 0.18, y - h - 6], [x + w * 0.18, y - h - 6], [x + w / 2, y - h], [x + w / 2 + 1, y - 2], [x, y + 5], [x - w / 2 - 1, y - 2]];
  const edge = wobble(body, 1);
  p.fill(edge, wax);
  p.clip(edge, () => {
    for (let k = -1; k < h / 30 + 1; k++) line(p, [[x - w, y - h + k * 30 + 24], [x, y - h + k * 30 + 12], [x + w, y - h + k * 30 - 2]], 11, stripe);
    p.fill([[x + w * 0.14, y - h - 12], [x + w, y - h - 12], [x + w, y + 12], [x + w * 0.14, y + 12]], '#3a1030', 0.2);
    line(p, [[x - w * 0.26, y - h + 8], [x - w * 0.24, y - 8]], w * 0.16, '#fffdf4');
  });
  p.fill(oval(x, y - h - 2, w * 0.46, 7, 14, 0.03), shade(wax, 0.35));
  line(p, [[x, y - h - 2], [x + 1, y - h - 12], [x + 3, y - h - 20]], 5, '#3b2620');
}
export const wickOf = (h) => h + 18;

// Its base sits on the wick at (x, y). No halo of its own here: the gift can do that with CSS.
export function flame(p, x, y, k = 1) {
  const drop = (s, lift, c, a = 1) => p.fill([
    [x + 2 * s * k, y - (78 * s + lift) * k], [x + 2 * s * k, y - (78 * s + lift) * k], [x + 13 * s * k, y - (50 * s + lift) * k], [x + 24 * s * k, y - (24 * s + lift) * k],
    [x + 17 * s * k, y - (2 * s + lift) * k], [x, y - (lift - 6 * s) * k], [x - 17 * s * k, y - (2 * s + lift) * k], [x - 23 * s * k, y - (24 * s + lift) * k], [x - 9 * s * k, y - (50 * s + lift) * k],
  ], c, a);
  drop(1.08, -2, '#ff8a2a', 0.85);
  drop(0.82, 3, '#ffc445');
  drop(0.5, 6, '#fff3b8');
  p.fill(oval(x, y - 3 * k, 6 * k, 7 * k, 10), '#6f8fe0', 0.75);
}

export function smoke(p, x, y, k = 1, color = '#e8e2f4', turn = 1) {
  const path = curve([x, y], [x + 34 * k * turn, y - 36 * k], [x - 34 * k * turn, y - 70 * k], [x + 10 * k * turn, y - 116 * k], 24);
  p.fill(ribbon(path, 13 * k, { taper: 1, vary: 0.2 }), color, 0.55);
  p.fill(ribbon(path.slice(6).map(([a, b]) => [a + 9 * k * turn, b - 6]), 6 * k, { taper: 1 }), color, 0.35);
  p.fill(oval(x, y, 4 * k, 4 * k, 8), '#ff9a4a', 0.95);
}

// =================== A. Strawberry cream: a round sponge on a white stand, the wish on a topper ===================
const BERRY = '#d32f45', SPONGE = '#e7ad5c', CREAMY = '#fff3e2';

function strawberry(p, x, y, s, lean = 0) {
  const at = (pts) => pts.map(([a, b]) => [x + (a * Math.cos(lean) - b * Math.sin(lean)) * s, y + (a * Math.sin(lean) + b * Math.cos(lean)) * s]);
  soft(p, x + 4, y + 6, 36 * s, 14 * s, 0.22);
  const body = at([[0, -62], [20, -48], [36, -18], [28, 4], [0, 10], [-28, 4], [-36, -18], [-20, -48]]);
  shape(p, body, BERRY, { rough: 1, size: 11, angle: 1.4 });
  for (const [a, b] of [[-16, -30], [2, -40], [16, -26], [-22, -10], [0, -16], [22, -8], [-8, 0], [10, -2]]) p.fill(oval(...at([[a, b]])[0], 2.4 * s, 3.4 * s, 7), LIGHT, 0.9);
  line(p, at([[-22, -20], [-18, -38], [-7, -52]]), 5 * s, '#ff8d92');
  for (const a of [-0.2, 0.7, 2.4, 3.3, 1.55]) leaf(p, ...at([[0, 2]])[0], a + lean, 24 * s);
}
// A piped swirl of cream.
function dollop(p, x, y, r) {
  soft(p, x + 3, y + 6, r * 1.1, r * 0.42, 0.14);
  shape(p, oval(x, y, r, r * 0.52, 16), '#fffaf0', { rough: 2, size: 10, tone: 0.05, light: false });
  shape(p, oval(x, y - r * 0.32, r * 0.7, r * 0.42, 14), '#fffdf7', { rough: 1.5, size: 9, tone: 0.04, light: false });
  shape(p, [[x - r * 0.38, y - r * 0.56], [x + r * 0.1, y - r * 1.05], [x + r * 0.4, y - r * 0.5], [x, y - r * 0.34]], '#fffaf0', { rough: 1, size: 8, light: false });
  line(p, curve([x - r * 0.72, y + r * 0.04], [x - r * 0.3, y + r * 0.34], [x + r * 0.4, y + r * 0.3], [x + r * 0.76, y - r * 0.06]), 3.5, '#ecd9c4');
}

const strawberryCake = {
  id: 'strawberry',
  name: 'Strawberry cream',
  theme: { top: '#8c3550', night: '#2b0f1f', accent: '#ffd9a0', muted: '#f3cfd9' },
  // Feet of the candles, back ones higher up the top of the cake.
  candles: [[176, 576], [288, 548], [400, 596], [512, 548], [624, 576]].map(([x, y], i) => ({ x, y, h: 122, w: 32, wax: ['#fff6e6', '#f58ca3'][i % 2], stripe: ['#e2546f', '#fffaf0'][i % 2] })),
  smoke: '#f6e6ee',
  cake(p) {
    seed(501);
    soft(p, 408, 962, 250, 26, 0.34);
    // The stand: a foot, a stem and a wide white plate.
    drum(p, 400, 926, 170, 34, 24, '#e6dbe6', { size: 22 });
    shape(p, oval(400, 926, 170, 34, 34, 0.01), '#f7f0f4', { size: 24, tone: 0.06 });
    shape(p, [[352, 856], [448, 856], [430, 896], [466, 930], [334, 930], [370, 896]], '#e9deea', { size: 18 });
    drum(p, 400, 826, 372, 76, 26, '#ded1e0', { size: 26 });
    shape(p, oval(400, 826, 372, 76, 48, 0.006), '#fbf6f8', { size: 40, tone: 0.05 });
    soft(p, 408, 836, 326, 62, 0.2);
    // Two sponges with cream and strawberry between.
    const X = 400, RX = 310, RY = 62;
    drum(p, X, 714, RX, RY, 112, SPONGE);
    drum(p, X, 684, RX + 4, RY, 36, CREAMY, { size: 14, shine: 0.6 });
    for (let i = 1; i < 14; i++) {
      const a = (i / 14) * Math.PI, x = X + Math.cos(a) * (RX + 2), y = 702 + Math.sin(a) * RY, w = 10 + Math.sin(a) * 18;
      // A strawberry cut in half, point to one side then the other.
      const d = i % 2 ? 1 : -1, slice = (k) => [[x - d * w * 1.25 * k, y + 1], [x - d * w * 0.3 * k, y - 13 * k], [x + d * w * 0.8 * k, y - 12 * k], [x + d * w * k, y], [x + d * w * 0.8 * k, y + 13 * k], [x - d * w * 0.3 * k, y + 11 * k]];
      shape(p, slice(1), BERRY, { rough: 1.5, size: 8, light: false });
      p.fill(slice(0.62), '#ff8e93', 0.95);
      line(p, [[x - d * w * 0.55, y], [x + d * w * 0.4, y]], 4, '#ffe3dc');
    }
    drum(p, X, 586, RX, RY, 100, SPONGE);
    for (const top of [586, 714]) for (let i = 0; i < 150; i++) {
      const a = between(0.04, 3.1);
      p.fill(oval(X + Math.cos(a) * RX * 0.985, top + Math.sin(a) * RY + between(8, 96), between(2, 5), between(2, 4), 7, 0.3), shade(SPONGE, rnd() > 0.5 ? 0.35 : -0.28), 0.8);
    }
    // Cream on top, running over the edge here and there.
    const drips = front(X, 588, RX + 6, RY + 4, 40).map(([x, y], i) => [x, y + 16 + Math.max(0, Math.sin(i * 1.7)) * (20 + 24 * Math.abs(Math.sin(i * 0.63)))]);
    shape(p, [...front(X, 582, RX + 6, RY + 4, 40), ...drips.reverse()], CREAMY, { rough: 1.5, size: 20, tone: 0.05 });
    shape(p, oval(X, 582, RX + 6, RY + 4, 48, 0.008), '#fffaf2', { size: 36, tone: 0.05, angle: 0.15 });
    // Cream and fruit: a ring round the rim, the back ones first.
    for (let i = 0; i < 16; i++) {
      const a = Math.PI + (i / 16) * Math.PI * 2 + 0.2, x = X + Math.cos(a) * (RX - 34), y = 582 + Math.sin(a) * (RY - 8);
      if (i % 2) dollop(p, x, y, 30);
      else strawberry(p, x, y + 10, 0.78 + Math.sin(a) * 0.1, Math.cos(a) * 0.28);
    }
    for (const [x, y, s, a] of [[336, 578, 0.8, -0.4], [462, 574, 0.82, 0.35]]) strawberry(p, x, y, s, a);
    // Sugar blossoms on the plate.
    for (const [x, y, r] of [[92, 838, 30], [134, 866, 20], [706, 836, 26]]) {
      leaf(p, x, y, x < 400 ? 2.7 : 0.4, r * 1.8);
      flower(p, x, y, r, '#f7b9c4', '#e9a23b');
    }
  },
  // The wish rises on two striped sticks and stands in the cake.
  wish(p) {
    seed(521);
    for (const x of [232, 568]) {
      line(p, [[x, 300], [x + (x < 400 ? 4 : -4), 566]], 15, CREAMY);
      for (let y = 396; y < 560; y += 30) line(p, [[x - 6, y + 6], [x + 14, y - 6]], 7, '#e2546f');
    }
    const card = [[46, 14], [754, 8], [760, 372], [40, 380]];
    p.fill(card.map(([x, y]) => [x + 10, y + 12]).flatMap((q) => [q, q, q]), '#14060c', 0.25);
    shape(p, card, '#fff7e9', { rough: 3, size: 46, tone: 0.035, light: false });
    line(p, [[70, 38], [400, 32], [736, 32], [738, 350], [400, 354], [64, 356], [70, 38]], 6, '#e2546f');
    strawberry(p, 96, 80, 0.9, -0.5);
    strawberry(p, 710, 76, 0.9, 0.5);
    for (const [x, y, r] of [[76, 346, 24], [724, 340, 24]]) flower(p, x, y, r, '#f7b9c4', '#e9a23b');
  },
};

// =================== B. Midnight stars: two dark tiers and gold, the wish written in the sky ===================
const INKC = '#27346b', PLUM = '#3b2a63';
const midnightCake = {
  id: 'midnight',
  name: 'Midnight stars',
  theme: { top: '#3a3478', night: '#080a20', accent: '#ffd27d', muted: '#c9cdf2' },
  candles: [
    [130, 728, 108], [288, 462, 118], [400, 484, 150], [512, 462, 118], [670, 728, 108],
  ].map(([x, y, h]) => ({ x, y, h, w: 24, wax: '#f0c566', stripe: '#fff0bd' })),
  smoke: '#b9c4ff',
  cake(p) {
    seed(541);
    soft(p, 408, 966, 270, 24, 0.45);
    // A brass stand on three turned feet.
    drum(p, 400, 934, 180, 30, 20, '#a87c2c', { size: 18 });
    shape(p, [[364, 884], [436, 884], [420, 912], [470, 938], [330, 938], [380, 912]], '#b98d36', { size: 16 });
    drum(p, 400, 858, 372, 66, 24, '#b98d36', { size: 22, shine: 0.7 });
    shape(p, oval(400, 858, 372, 66, 48, 0.006), '#e3b85c', { size: 36, tone: 0.14 });
    soft(p, 408, 862, 340, 54, 0.3);
    const tier = (top, rx, ry, h, color) => {
      drum(p, 400, top, rx, ry, h, color);
      // Gold leaf brushed up from the foot.
      for (let i = 0; i < 260; i++) {
        const a = between(0.1, 3.04), up = rnd() ** 3;
        const r = between(1.5, 4.5) * (1 - up * 0.6);
        p.fill(oval(400 + Math.cos(a) * rx * 0.97, top + h + Math.sin(a) * ry - up * h * 0.6 - 6, r, r, 7, 0.35), [GOLD, LIGHT, '#c99b45'][i % 3], 0.9);
      }
      const drips = front(400, top + 2, rx + 3, ry + 2, 44).map(([x, y], i) => [x, y + 10 + Math.max(0, Math.sin(i * 1.9)) * (16 + 40 * Math.abs(Math.sin(i * 0.71)))]);
      shape(p, [...front(400, top - 2, rx + 3, ry + 2, 44), ...drips.reverse()], GOLD, { rough: 1, size: 12, tone: 0.2 });
      shape(p, oval(400, top - 2, rx + 3, ry + 2, 48, 0.006), shade(color, 0.12), { size: 30, angle: 0.2 });
      line(p, front(400, top - 2, rx - 2, ry - 2, 30), 6, LIGHT);
    };
    tier(724, 318, 58, 132, INKC);
    // Stars on the near side.
    for (const [x, y, r] of [[168, 820, 17], [262, 858, 24], [384, 834, 13], [502, 866, 19], [622, 824, 22], [690, 790, 10], [326, 808, 9], [442, 804, 8], [568, 838, 9]]) star(p, x, y, r);
    soft(p, 408, 724, 222, 42, 0.34);
    tier(500, 208, 42, 216, PLUM);
    const moon = [...curve([392, 570], [316, 576], [316, 676], [392, 684], 16), ...curve([392, 684], [356, 652], [356, 602], [392, 570], 16).slice(1, -1)];
    p.glow(380, 628, 120, '255,214,140', 0.35);
    shape(p, moon, LIGHT, { rough: 0.6, size: 10, tone: 0.1, light: false });
    for (const [x, y, r] of [[452, 598, 22], [492, 656, 13], [268, 610, 14], [540, 586, 10], [430, 676, 9], [250, 676, 9], [556, 690, 14]]) star(p, x, y, r);
    // Sugar pearls and berries where the tiers meet.
    for (const [x, y, r] of [[222, 756, 20], [252, 768, 15], [548, 768, 16], [580, 754, 21], [556, 742, 12]]) {
      shape(p, oval(x, y, r, r * 0.95, 14), '#41518f', { rough: 1, size: 8 });
      p.fill(oval(x - r * 0.35, y - r * 0.35, r * 0.22, r * 0.18, 8), '#dfe6ff', 0.85);
      star(p, x, y + r * 0.1, r * 0.3, '#141b40');
    }
    for (let i = 0; i < 26; i++) {
      const a = 0.06 + (i / 25) * 3.02;
      p.fill(oval(400 + Math.cos(a) * 214, 718 + Math.sin(a) * 45, 7, 7, 9), '#f4ecd6');
    }
  },
  // No paper: the sparks of the candles settle in the sky and the words are written between them.
  wish(p) {
    seed(561);
    const stars = [[70, 150, 20], [150, 62, 12], [268, 34, 9], [402, 66, 26], [540, 30, 10], [654, 74, 14], [736, 164, 21], [44, 300, 9], [760, 318, 11], [96, 392, 13], [700, 404, 15]];
    for (let i = 1; i < 7; i++) line(p, [stars[i - 1].slice(0, 2), stars[i].slice(0, 2)], 2.5, '#8d88c8');
    for (const [x, y, r] of stars) {
      p.glow(x, y, r * 3.4, '255,214,140', 0.5);
      star(p, x, y, r);
    }
    for (let i = 0; i < 70; i++) {
      const x = between(20, 780), y = between(10, 420), r = between(1.5, 3.5);
      p.fill(oval(x, y, r, r, 7), '#fff3d0', between(0.3, 0.8));
    }
  },
};

// =================== C. Cupcake party: six on a tiered stand, one candle each, bunting for the wish ===================
const MINT = '#8fd0bd', CASES = ['#f4a13f', '#e2546f', '#5fa9a0', '#8d78c4', '#f4c542', '#d9668f'];
const FROSTING = ['#ffc7d1', '#fff1cf', '#8a4f38', '#cdb8f0', '#ffe27a', '#bfe6cf'];
export const SPOTS = [[400, 392], [284, 626], [516, 626], [170, 862], [400, 862], [630, 862]];

function cupcake(p, x, y, i) {
  // y is where the paper case stands.
  soft(p, x + 6, y, 92, 18, 0.25);
  const caseShape = [[x - 78, y - 82], [x + 78, y - 82], [x + 58, y - 2], [x, y + 8], [x - 58, y - 2]];
  const edge = shape(p, caseShape, CASES[i], { rough: 1, size: 14 });
  p.clip(edge, () => {
    for (let k = -4; k <= 4; k++) line(p, [[x + k * 19, y - 90], [x + k * 14, y + 14]], 6, shade(CASES[i], k < 1 ? 0.34 : -0.22));
  });
  const c = FROSTING[i];
  const swirl = (cy, rx, ry, k) => {
    shape(p, oval(x, cy, rx, ry, 20, 0.05), shade(c, k), { rough: 2.5, size: 13, angle: 0.3, tone: 0.09 });
    line(p, curve([x - rx * 0.82, cy - ry * 0.05], [x - rx * 0.4, cy + ry * 0.75], [x + rx * 0.4, cy + ry * 0.6], [x + rx * 0.86, cy - ry * 0.35]), 5, shade(c, -0.2));
  };
  swirl(y - 92, 90, 30, -0.04);
  swirl(y - 118, 70, 27, 0.04);
  swirl(y - 141, 47, 23, 0.1);
  for (let k = 0; k < 16; k++) {
    const sx = x + between(-66, 66), sy = y - 100 - between(-8, 40) * (1 - Math.abs(sx - x) / 90), a = between(0, 3.14);
    line(p, [[sx - Math.cos(a) * 6, sy - Math.sin(a) * 6], [sx + Math.cos(a) * 6, sy + Math.sin(a) * 6]], 5.5, ['#e2546f', '#fff7e0', '#3f9c94', '#f4a13f', '#7a5ec0'][(k + i) % 5]);
  }
}

const cupcakes = {
  id: 'cupcakes',
  name: 'Cupcake party',
  theme: { top: '#2f7a72', night: '#0c2529', accent: '#ffd27d', muted: '#cbe9e2' },
  candles: SPOTS.map(([x, y], i) => ({ x, y: y - 150, h: 84, w: 26, wax: ['#fff6e6', '#ffe1a0', '#d8f0ea'][i % 3], stripe: ['#e2546f', '#3f9c94', '#f4a13f'][i % 3] })),
  smoke: '#dff5ef',
  cake(p) {
    seed(601);
    soft(p, 408, 952, 280, 30, 0.34);
    shape(p, [[334, 940], [466, 940], [420, 900], [416, 420], [384, 420], [380, 900]], '#d9b46a', { size: 16 });
    const plate = (y, rx) => {
      drum(p, 400, y, rx, 30, 20, shade(MINT, -0.18), { size: 16 });
      shape(p, oval(400, y, rx, 30, 40, 0.006), MINT, { size: 26, tone: 0.1 });
      line(p, front(400, y + 1, rx - 14, 24, 30), 5, CREAM);
      for (let k = 1; k < 20; k++) {
        const a = (k / 20) * Math.PI;
        shape(p, oval(400 + Math.cos(a) * rx, y + 20 + Math.sin(a) * 30, 13, 9, 10), shade(MINT, -0.18), { rough: 1, size: 7, light: false });
      }
    };
    // From the top down, each plate and then the cakes on it.
    plate(398, 118);
    cupcake(p, ...SPOTS[0], 0);
    plate(632, 236);
    for (const i of [1, 2]) cupcake(p, ...SPOTS[i], i);
    plate(868, 350);
    for (const i of [3, 4, 5]) cupcake(p, ...SPOTS[i], i);
  },
  // Bunting drops in above; the wish itself is on a note under the stand.
  wish(p) {
    seed(621);
    const string = curve([-10, 14], [180, 92], [620, 92], [810, 14], 40);
    line(p, string, 6, CREAM);
    for (let k = 0; k < 9; k++) {
      const i = 3 + k * 4.25 | 0, [x, y] = string[i], [nx, ny] = string[i + 1], a = Math.atan2(ny - y, nx - x);
      const at = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v];
      shape(p, [at(-34, 0), at(34, 0), at(18, 34), at(0, 74), at(-18, 34)], CASES[k % 6], { rough: 1.5, size: 14 });
      p.fill(oval(...at(0, 24), 8, 8, 10), CREAM, 0.95);
    }
    for (let i = 0; i < 40; i++) {
      const x = between(20, 780), y = between(100, 180), a = between(0, 3.14);
      line(p, [[x, y], [x + Math.cos(a) * 16, y + Math.sin(a) * 16]], 8, CASES[i % 6]);
    }
  },
};

export const cakes = [strawberryCake, midnightCake, cupcakes];
