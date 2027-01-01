// Six stickers to say thank you with, for anybody: a friend, a parent, a colleague. Each is painted about
// (0, 0) on a 300 × 300 square in the hand of the flowers and cakes, then cut out of cream paper, so that
// it reads on any wall or table. A sent thank-you names its sticker, so only ever add.
import { between, oval, seed } from './brush.js';
import { CREAM, GOLD, GREEN, LIGHT, bit, coat, curve, leaf, line, petal } from './flowers.js';
import { createPainter, shade } from './paint.js';

export const SIDE = 300;
const TAU = Math.PI * 2, UP = -Math.PI / 2, RED = '#c92f3c', DARK = '#4a2233', PINK = '#ef8fa6';

const heartShape = (x, y, k) => {
  const half = [...curve([0, -46], [-16, -92], [-96, -96], [-98, -28], 9), ...curve([-96, -6], [-84, 34], [-34, 62], [0, 94], 9)];
  return [...half, ...half.slice(1, -1).reverse().map(([a, b]) => [-a, b])].map(([a, b]) => [x + a * k, y + b * k]);
};
function smile(p, x, y, k, color = DARK) {
  for (const d of [-1, 1]) line(p, curve([x + d * 42 * k - 15 * k, y], [x + d * 42 * k - 9 * k, y - 15 * k], [x + d * 42 * k + 9 * k, y - 15 * k], [x + d * 42 * k + 15 * k, y], 8), 9 * k, color);
  line(p, curve([x - 24 * k, y + 20 * k], [x - 12 * k, y + 42 * k], [x + 12 * k, y + 42 * k], [x + 24 * k, y + 20 * k], 10), 9 * k, color);
}

const paints = {
  heart(p) {
    const edge = coat(p, heartShape(0, 2, 1.12), RED, { size: 44, angle: 1.0, edges: false });
    p.clip(edge, () => p.stroke(curve([104, -44], [112, 10], [60, 60], [2, 102]), shade(RED, -0.28), 34, { taper: 0.5, vary: 0.1 }));
    p.stroke(curve([-84, -14], [-90, -52], [-64, -74], [-40, -70]), '#f2989a', 17, { taper: 0.5, vary: 0.15 });
  },
  sun(p) {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + 0.1;
      petal(p, Math.cos(a) * 54, Math.sin(a) * 54, a, 60, 24, i % 2 ? '#e8892a' : '#f0a02f', { full: 0.36 });
    }
    coat(p, oval(0, 0, 76, 74, 24, 0.02), '#f8c63d', { rough: 2, size: 34, tone: 0.1 });
    for (const d of [-1, 1]) p.fill(oval(d * 50, 18, 13, 10, 12, 0.05), '#ee8452', 0.9);
    smile(p, 0, -2, 0.9);
  },
  // A cat with its arms round a heart.
  cat(p) {
    const FUR = '#dd8a3c', PALE = '#fbe6c6';
    p.stroke(curve([62, 96], [124, 100], [126, 40], [98, 26]), shade(FUR, -0.16), 27, { taper: 0.3, vary: 0.08 });
    coat(p, [[-62, 118], [-72, 66], [-52, 12], [52, 12], [72, 66], [62, 118], [0, 124]], FUR, { size: 34 });
    for (const d of [-1, 1]) {
      coat(p, [[d * 78, -38], [d * 82, -84], [d * 74, -124], [d * 44, -104], [d * 14, -84], [d * 30, -40]], FUR, { size: 24 });
      bit(p, [[d * 66, -72], [d * 66, -102], [d * 38, -84]], PINK, { size: 12 });
    }
    coat(p, oval(0, -36, 88, 64, 26, 0.02), FUR, { rough: 2, size: 34 });
    for (const x of [-20, 0, 20]) p.stroke([[x * 1.15, -97], [x * 0.9, -74]], shade(FUR, -0.34), 11, { taper: 0.5 });
    bit(p, oval(0, -14, 42, 28, 18, 0.03), PALE, { size: 18, tone: 0.06 });
    for (const d of [-1, 1]) {
      line(p, curve([d * 46 - 17, -40], [d * 46 - 10, -57], [d * 46 + 10, -57], [d * 46 + 17, -40], 8), 9, DARK);
      p.fill(oval(d * 64, -16, 12, 9, 12, 0.05), PINK, 0.9);
      line(p, curve([0, -18], [d * 2, -4], [d * 16, -2], [d * 20, -12], 8), 6, DARK);
    }
    bit(p, [[-10, -28], [10, -28], [0, -17]], '#b8475c', { size: 8 });
    coat(p, heartShape(0, 66, 0.52), RED, { rough: 2, size: 24, edges: false });
    p.stroke(curve([-38, 54], [-40, 36], [-28, 28], [-18, 30]), '#f2989a', 8, { taper: 0.5 });
    for (const d of [-1, 1]) {
      p.stroke(curve([d * 62, 38], [d * 82, 74], [d * 56, 92], [d * 26, 82]), shade(FUR, -0.14), 31, { taper: 0.2, vary: 0.06 });
      bit(p, oval(d * 26, 82, 16, 15, 14, 0.04), PALE, { size: 12, tone: 0.06 });
    }
  },
  // A cup of something hot.
  tea(p) {
    const JADE = '#3f8f7c';
    for (const [x, d] of [[-28, 1], [26, -1]]) p.stroke(curve([x, -46], [x - d * 34, -78], [x + d * 34, -92], [x + d * 2, -130], 18), '#b4a7d6', 19, { taper: 0.55, vary: 0.12 });
    coat(p, oval(-4, 98, 112, 20, 26, 0.02), shade(JADE, -0.3), { rough: 1.5, size: 24 });
    p.stroke([...curve([72, -6], [132, -20], [134, 54], [58, 56], 18)], shade(JADE, -0.14), 21, { taper: 0.1, vary: 0.06 });
    coat(p, [[-92, -34], [84, -34], [82, 12], [64, 62], [34, 94], [-42, 94], [-72, 62], [-90, 12]], JADE, { size: 40 });
    bit(p, oval(-4, -33, 89, 23, 26, 0.015), '#f6e7c4', { size: 16, tone: 0.06 });
    bit(p, oval(-4, -29, 73, 15, 24, 0.02), '#a4552a', { size: 16 });
    line(p, curve([-50, -32], [-30, -39], [0, -40], [20, -37]), 6, '#dd9a5a');
    coat(p, heartShape(-4, 34, 0.34), '#f6e7c4', { rough: 1, size: 16, light: false, tone: 0.06 });
  },
  // One big blossom with two leaves.
  blossom(p) {
    for (const [a, len] of [[2.45, 92], [0.72, 92]]) leaf(p, Math.cos(a) * 48, Math.sin(a) * 48, a, len, GREEN);
    for (let i = 0; i < 5; i++) {
      const a = UP + (i / 5) * TAU, x = Math.cos(a) * 62, y = Math.sin(a) * 62 - 4;
      const edge = coat(p, oval(x, y, 52, 50, 20, 0.03), i % 2 ? '#ee8fab' : '#f4a3b9', { rough: 2, size: 30, angle: a, tone: 0.1, edges: false });
      p.clip(edge, () => p.stroke([[Math.cos(a) * 12, Math.sin(a) * 12 - 4], [Math.cos(a) * 66, Math.sin(a) * 66 - 4]], '#d6567f', 30, { taper: 0.9, vary: 0.1 }));
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.2, x = Math.cos(a) * 36, y = Math.sin(a) * 36 - 4;
      line(p, [[0, -4], [x * 0.6, y * 0.6], [x, y]], 6, LIGHT);
      p.fill(oval(x, y, 7.5, 7.5, 9, 0.08), GOLD);
    }
    bit(p, oval(0, -4, 17, 16, 12), '#a8304f', { size: 10 });
  },
  // A paper cone, just popped.
  popper(p) {
    const BLUE = '#5b55b5';
    const cone = [[-116, 112], [-92, 46], [-58, -42], [-18, -14], [20, 24], [46, 58], [-42, 88]];
    const edge = coat(p, cone, BLUE, { size: 32, angle: 0.7 });
    p.clip(edge, () => {
      for (const t of [0, 1]) p.stroke([[-100 + t * 42, 12 - t * 20], [-66 + t * 34, 66 - t * 14], [-28 + t * 40, 116 - t * 28]], LIGHT, 19, { taper: 0, vary: 0.08 });
    });
    p.g.save();
    p.g.translate(-6, 8);
    p.g.rotate(0.77);
    bit(p, oval(0, 0, 72, 21, 24, 0.02), shade(BLUE, -0.45), { size: 14 });
    p.g.restore();
    p.stroke(curve([-20, -14], [-58, -74], [6, -86], [-26, -126], 20), '#e2574e', 17, { taper: 0.4, vary: 0.08 });
    p.stroke(curve([18, 20], [72, 54], [78, -8], [122, 30], 20), '#3f9a84', 17, { taper: 0.4, vary: 0.08 });
    p.stroke(curve([0, 0], [34, -30], [30, -70], [76, -86], 20), GOLD, 17, { taper: 0.4, vary: 0.08 });
    coat(p, heartShape(56, -30, 0.26), RED, { rough: 1, size: 14, light: false });
    bit(p, oval(22, -98, 15, 14, 12), '#4f9ac4', { size: 10 });
    bit(p, oval(97, -36, 15, 14, 12), PINK, { size: 10 });
    bit(p, oval(82, 62, 15, 14, 12), '#f0a02f', { size: 10 });
  },
};
export const STICKERS = Object.keys(paints);
// Where a painting is in pieces, the paper that holds them together.
const backing = { popper: [[-20, -126], [30, -118], [84, -92], [112, -36], [124, 26], [98, 66], [50, 62], [0, 20], [-50, -46]] };

// The sticker on its own paper: the painting, and a cream rim all round it. `scale` is its size in
// pixels, as a share of its own drawing.
export function sticker(name, scale = 1) {
  const side = SIDE * scale;
  const make = () => document.createElement('canvas');
  const centred = (p, draw) => {
    p.g.save();
    p.g.translate(side / 2, side / 2);
    p.g.scale(0.94 * scale, 0.94 * scale);
    draw();
    p.g.restore();
  };
  const art = make();
  const painting = createPainter(art, side, side);
  seed(500 + STICKERS.indexOf(name) * 20);
  centred(painting, () => paints[name](painting));
  // The rim is the painting's own outline, pushed out all round and filled with cream.
  const whole = make();
  const paper = createPainter(whole, side, side);
  if (backing[name]) centred(paper, () => paper.fill(backing[name], CREAM));
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU, out = (12 + between(-1, 1)) * scale;
    paper.g.drawImage(art, Math.cos(a) * out, Math.sin(a) * out);
  }
  paper.g.globalCompositeOperation = 'source-in';
  paper.g.fillStyle = CREAM;
  paper.g.fillRect(0, 0, side, side);
  paper.g.globalCompositeOperation = 'source-over';
  paper.g.drawImage(art, 0, 0);
  return whole;
}
