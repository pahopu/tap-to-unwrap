// The six flowers a sender can choose. Each is painted three times about (0, 0): open, seen another
// way or only half open, and as a bud, so that a bunch of a single kind does not repeat itself. Every
// bouquet is these few small pictures laid in different places. A sent link names its flowers, so only
// ever add.
// The hand is the cakes': broad coats, few large shapes, a short shadow down and to the right.
import { between, bezier, oval, seed } from './brush.js';
import { shade } from './paint.js';

export const GOLD = '#e9b552', LIGHT = '#ffe09a', CREAM = '#fbf1da', GREEN = '#4f7d45', VEIN = '#a9c67a';
export const curve = (a, b, c, d, n = 14) => bezier(a, b, c, d, n);
export const coat = (p, pts, color, o = {}) => p.painted(pts, color, { rough: 3.5, size: 42, angle: 1.35, tone: 0.2, ...o });
export const bit = (p, pts, color, o = {}) => coat(p, pts, color, { rough: 1.5, size: 16, light: false, tone: 0.16, ...o });
export const line = (p, pts, w = 8, color = GOLD) => p.stroke(pts, color, w, { taper: 0.35, vary: 0.2 });
export const soft = (p, x, y, rx, ry, a = 0.3) => p.fill(oval(x + 6, y + 8, rx, ry, 22, 0.08), '#14060c', a);

// A petal or leaf from its root towards `a`; `full` says where along it is widest.
export function petal(p, x, y, a, len, wide, color, { vein, full = 0.58, size, tone = 0.13, blunt = 0 } = {}) {
  const c = Math.cos(a), s = Math.sin(a);
  const at = (t, k) => [x + c * len * t - s * wide * k, y + s * len * t + c * wide * k];
  const tip = blunt ? [at(0.96, blunt), at(1.02, 0), at(0.96, -blunt)] : [at(1, 0.06), at(1.03, 0), at(1, -0.06)];
  const edge = bit(p, [at(0, 0.14), at(full * 0.5, 0.72), at(full, 1), at(full + (1 - full) * 0.55, 0.7), ...tip, at(full + (1 - full) * 0.55, -0.7), at(full, -1), at(full * 0.5, -0.72), at(0, -0.14)], color, { size: size ?? Math.max(10, wide * 0.7), angle: a, tone });
  if (vein) line(p, [at(0.08, 0), at(0.45, 0.05), at(0.82, 0)], 4.5, vein);
  return edge;
}
export const leaf = (p, x, y, a, len, color = GREEN) => petal(p, x, y, a, len, len * 0.3, color, { vein: VEIN, full: 0.45 });

const TAU = Math.PI * 2, UP = -Math.PI / 2;
const ring = (n, turn, draw) => { for (let i = 0; i < n; i++) draw(turn + (i / n) * TAU, i); };

// Hoa hồng: broad petals folded round one another, a curl at the heart.
function rose(p) {
  const RED = '#c92f3c';
  soft(p, 0, 4, 92, 88, 0.26);
  const lip = (x, y, r, a) => line(p, Array.from({ length: 9 }, (_, i) => { const b = a - 0.85 + i * 0.21; return [x + Math.cos(b) * r, y + Math.sin(b) * r]; }), 6, '#ee7f80');
  for (const [n, turn, out, r, color] of [[5, 0.3, 48, 50, shade(RED, -0.2)], [4, 0.9, 30, 41, RED], [3, 0.2, 15, 30, shade(RED, -0.14)]]) {
    ring(n, turn, (a) => {
      const x = Math.cos(a) * out, y = Math.sin(a) * out;
      bit(p, oval(x, y, r, r, 14, 0.05), color, { size: 20, angle: a + 1.57 });
      lip(x, y, r - 5, a);
    });
  }
  bit(p, oval(0, 0, 23, 22, 12), shade(RED, -0.36), { size: 12 });
  line(p, Array.from({ length: 16 }, (_, i) => [Math.cos(i * 0.55) * (3 + i * 1.15), Math.sin(i * 0.55) * (3 + i * 1.15)]), 6, '#ee7f80');
}

// Hoa sen: a cup of pointed petals, pale at the root and deep at the tip, seen from the side.
function lotus(p) {
  soft(p, 0, 56, 84, 22, 0.24);
  const one = (x, a, len, wide, color, tip) => {
    const edge = petal(p, x, 62, UP + a, len, wide, color, { full: 0.52, size: 20 });
    p.clip(edge, () => {
      for (let i = 0; i < 7; i++) {
        const t = len * between(0.8, 1.02), d = between(-0.5, 0.5) * wide;
        p.dab(x + Math.cos(UP + a) * t - Math.sin(UP + a) * d, 62 + Math.sin(UP + a) * t + Math.cos(UP + a) * d, 34, 13, UP + a, tip, 0.6);
      }
    });
  };
  for (const d of [-1, 1]) one(0, d * 1.24, 122, 27, '#dd6f8e', '#b93f66');
  for (const d of [-1, 1]) one(d * 4, d * 0.8, 140, 33, '#ee93ac', '#cf4f76');
  one(0, 0, 166, 40, '#e27b98', '#b93f66');
  for (const d of [-1, 1]) one(d * 8, d * 0.4, 152, 37, '#f3a6ba', '#d65c80');
  for (const d of [-1, 1]) one(d * 4, d * 0.98, 98, 27, '#f9cbd5', '#e27b98');
  for (const d of [-1, 1]) one(d * 12, d * 0.26, 104, 31, '#fbdce2', '#e88aa4');
}

// Hoa hướng dương: one row of pointed petals behind another, and a big dark heart.
function sunflower(p) {
  soft(p, 0, 4, 92, 90, 0.24);
  ring(13, 0.1, (a) => petal(p, Math.cos(a) * 30, Math.sin(a) * 30, a, 76, 20, '#d98a1c', { full: 0.45 }));
  ring(13, 0.34, (a) => petal(p, Math.cos(a) * 30, Math.sin(a) * 30, a, 66, 18, '#f6bd2c', { full: 0.45 }));
  coat(p, oval(0, 0, 44, 43, 20, 0.03), '#5f3320', { rough: 2, size: 18 });
  ring(11, 0, (a) => line(p, [[Math.cos(a) * 27, Math.sin(a) * 27], [Math.cos(a) * 37, Math.sin(a) * 37]], 7, '#b8702c'));
  bit(p, oval(0, 0, 18, 17, 12), '#3d2018', { size: 10 });
}

// Cúc hoạ mi, Hanoi's November daisies: always a small spray of three.
function daisy(p) {
  p.stroke(curve([6, 104], [0, 60], [-30, 20], [-44, -20]), GREEN, 8);
  p.stroke(curve([6, 104], [10, 50], [40, 10], [46, -36]), GREEN, 8);
  for (const [x, y, r, turn] of [[46, -42, 48, 0.2], [-46, -18, 52, 0], [26, 44, 50, 0.3]]) {
    soft(p, x, y, r * 0.9, r * 0.86, 0.24);
    ring(10, turn, (a) => petal(p, x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16, a, r * 0.84, r * 0.2, '#fdf8ec', { full: 0.66, blunt: 0.6, tone: 0.08 }));
    bit(p, oval(x, y, r * 0.3, r * 0.29, 12), '#efae2e', { size: 9 });
  }
}

// Hoa loa kèn, Hanoi's April lily: a long trumpet with a rolled lip.
function lily(p) {
  const WHITE = '#fbf6e6', SHADE = '#dfe3bd';
  soft(p, 4, 30, 34, 62, 0.2);
  for (const [a, len] of [[-0.95, 92], [0.95, 92], [0, 88]]) petal(p, 0, -14, UP + a, len, 27, a ? '#eeeed2' : WHITE, { full: 0.5, vein: '#c9d196', tone: 0.07 });
  coat(p, [[-52, -32], [-20, -14], [20, -14], [52, -32], [36, 24], [20, 74], [10, 108], [-10, 108], [-20, 74], [-36, 24]], WHITE, { rough: 2, size: 24, tone: 0.07 });
  for (const [x, c] of [[-10, SHADE], [18, '#cfd6a4']]) line(p, curve([x * 2.1, -4], [x * 1.5, 34], [x * 0.9, 64], [x * 0.5, 100]), 7, c);
  bit(p, oval(0, -26, 38, 18, 16, 0.03), '#b9c77c', { size: 12 });
  for (const [x, y] of [[-20, -70], [3, -80], [25, -68]]) {
    line(p, [[x * 0.3, -24], [x, y]], 5, '#e6e7b4');
    bit(p, oval(x, y, 9, 6, 9), '#e08a24', { size: 7 });
  }
  for (const d of [-1, 1]) petal(p, d * 14, -16, d > 0 ? 0.12 : Math.PI - 0.12, 82, 23, WHITE, { full: 0.45, vein: '#c9d196', tone: 0.07 });
  petal(p, 0, -20, UP + Math.PI, 56, 27, '#fffdf3', { full: 0.42, vein: '#c9d196', tone: 0.06 });
}

// Cẩm tú cầu, Da Lat's hydrangea: a round head of four-petalled florets.
function hydrangea(p) {
  for (const a of [2.5, 0.6]) leaf(p, Math.cos(a) * 52, Math.sin(a) * 52, a, 74);
  soft(p, 0, 4, 92, 84, 0.26);
  coat(p, oval(0, 0, 88, 80, 22, 0.05), '#3d5aa6', { rough: 2, size: 26 });
  const spots = [[-62, -24], [-34, -60], [14, -66], [56, -40], [74, 6], [-74, 20], [-46, 52], [2, 66], [48, 48], [-24, -14], [22, -18], [-4, 26], [40, 12], [-40, 18]];
  spots.forEach(([x, y], i) => {
    const color = ['#7f9be0', '#9fb6ec', '#a796dd'][i % 3], turn = between(0, 1.5);
    ring(4, turn, (a) => bit(p, oval(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 13.5, 13, 10, 0.06), color, { rough: 1, size: 11, tone: 0.1 }));
    p.fill(oval(x, y, 5, 5, 8), CREAM);
  });
}

// ---------- the same flowers, seen another way ----------
// A rose half open, from the side.
function roseCup(p) {
  const RED = '#d23b47';
  soft(p, 0, 20, 62, 62, 0.24);
  for (const d of [-1, 1]) petal(p, d * 6, 74, UP + d * 0.62, 138, 42, shade(RED, -0.22), { full: 0.62, size: 20 });
  bit(p, oval(0, 18, 50, 66, 18, 0.03), shade(RED, -0.3), { size: 20 });
  bit(p, oval(0, -36, 52, 28, 16, 0.04), shade(RED, -0.38), { size: 16 });
  line(p, curve([-26, -40], [-10, -58], [22, -52], [20, -34]), 7, '#ee7f80');
  for (const [pts, c] of [
    [[[-62, -38], [-20, -14], [26, 20], [22, 70], [-14, 82], [-50, 46]], RED],
    [[[64, -40], [30, -18], [-16, 18], [-20, 62], [12, 84], [50, 48]], shade(RED, -0.1)],
  ]) bit(p, pts, c, { size: 22 });
  line(p, curve([62, -36], [30, -16], [2, 2], [-12, 34]), 7, '#ee7f80');
  line(p, curve([-60, -34], [-42, -24], [-24, -14], [-8, 0]), 7, '#ee7f80');
  for (const a of [-0.9, 0, 0.9]) petal(p, 0, 92, UP + a, 46, 13, GREEN, { full: 0.4 });
}

// A lotus still closing over its heart.
function lotusCup(p) {
  soft(p, 0, 66, 50, 18, 0.22);
  const one = (a, len, wide, color, tip) => {
    const edge = petal(p, 0, 74, UP + a, len, wide, color, { full: 0.5, size: 20 });
    p.clip(edge, () => {
      for (let i = 0; i < 6; i++) p.dab(Math.cos(UP + a) * len * between(0.82, 1), 74 + Math.sin(UP + a) * len * between(0.82, 1), 34, 15, UP + a, tip, 0.6);
    });
  };
  for (const d of [-1, 1]) one(d * 0.66, 126, 30, '#dd6f8e', '#b93f66');
  one(0, 172, 42, '#e27b98', '#b93f66');
  for (const d of [-1, 1]) one(d * 0.27, 160, 39, '#f3a6ba', '#cf4f76');
  one(0.05, 128, 34, '#fbdce2', '#e27b98');
}

// A sunflower turned aside: the same flower on a plate seen at a slant.
function sunflowerAside(p) {
  soft(p, 0, 8, 90, 60, 0.24);
  p.g.save();
  p.g.rotate(-0.25);
  p.g.scale(1, 0.66);
  ring(13, 0.2, (a) => petal(p, Math.cos(a) * 28, Math.sin(a) * 28, a, 74, 20, '#cf7f18', { full: 0.45 }));
  ring(12, 0.5, (a) => petal(p, Math.cos(a) * 26, Math.sin(a) * 26 - 8, a, 62, 18, '#f2b024', { full: 0.45 }));
  coat(p, oval(0, -14, 40, 40, 20, 0.03), '#54291a', { rough: 2, size: 18 });
  bit(p, oval(0, -22, 22, 20, 12), '#7d4627', { size: 10 });
  p.g.restore();
}

// One large daisy with a small one beside it.
function daisyPair(p) {
  p.stroke(curve([4, 104], [0, 70], [-8, 40], [-12, 10]), GREEN, 8);
  p.stroke(curve([4, 104], [20, 80], [52, 70], [58, 44]), GREEN, 8);
  for (const [x, y, r, turn, n] of [[58, 34, 34, 0.1, 9], [-14, -12, 72, 0.2, 12]]) {
    soft(p, x, y, r * 0.9, r * 0.86, 0.24);
    ring(n, turn, (a) => petal(p, x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16, a, r * 0.84, r * 0.19, '#fdf8ec', { full: 0.66, blunt: 0.6, tone: 0.08 }));
    bit(p, oval(x, y, r * 0.29, r * 0.28, 12), '#efae2e', { size: 9 });
  }
}

// A lily from the side, its lip only beginning to roll back.
function lilyAside(p) {
  const WHITE = '#f8f3df';
  soft(p, 6, 30, 30, 66, 0.2);
  p.g.save();
  p.g.rotate(-0.32);
  petal(p, 0, 10, UP, 128, 30, '#e6e8c4', { full: 0.5, tone: 0.07 });
  for (const d of [-1, 1]) petal(p, d * 8, 26, UP + d * 0.5, 136, 30, '#eeeed2', { full: 0.5, vein: '#c9d196', tone: 0.07 });
  coat(p, [[-34, -28], [0, -4], [34, -28], [30, 14], [18, 66], [9, 108], [-9, 108], [-18, 66], [-30, 14]], WHITE, { rough: 2, size: 24, tone: 0.07 });
  petal(p, 0, 54, UP, 126, 33, '#fffdf3', { full: 0.5, vein: '#c9d196', tone: 0.06 });
  for (const [x, c] of [[-17, '#dfe3bd'], [16, '#cfd6a4']]) line(p, curve([x, 30], [x * 1, 50], [x * 0.7, 76], [x * 0.35, 100]), 7, c);
  p.g.restore();
}

// A smaller, younger hydrangea, more lilac than blue.
function hydrangeaYoung(p) {
  leaf(p, -36, 44, 2.3, 70);
  soft(p, 0, 4, 72, 66, 0.26);
  coat(p, oval(0, 0, 70, 64, 20, 0.05), '#5a4f9e', { rough: 2, size: 24 });
  [[-44, -22], [-12, -48], [30, -42], [56, -6], [-56, 16], [-22, 44], [20, 48], [48, 30], [-16, -4], [18, 4]].forEach(([x, y], i) => {
    const color = ['#b3a1e4', '#9fa9ea', '#cdb9ee'][i % 3], turn = between(0, 1.5);
    ring(4, turn, (a) => bit(p, oval(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 13.5, 13, 10, 0.06), color, { rough: 1, size: 11, tone: 0.1 }));
    p.fill(oval(x, y, 5, 5, 8), CREAM);
  });
}

// A shut bud standing up from its stalk, whose top is at (0, 34).
function bud(p, color) {
  soft(p, 0, 22, 22, 12, 0.18);
  petal(p, 0, 34, UP, 92, 29, color, { full: 0.42, size: 18 });
  line(p, curve([-4, -48], [10, -30], [12, -14], [6, 6]), 5, shade(color, -0.25));
  for (const a of [-0.34, 0.34]) petal(p, 0, 38, UP + a, 62, 17, '#5f8f4c', { full: 0.4, vein: VEIN });
}

// `tip` is the colour a bud shows before it opens.
const kinds = {
  rose: { open: rose, aside: roseCup, tip: '#c92f3c' },
  lotus: { open: lotus, aside: lotusCup, tip: '#ee93ac' },
  sunflower: { open: sunflower, aside: sunflowerAside, tip: '#f6bd2c' },
  daisy: { open: daisy, aside: daisyPair, tip: '#fdf8ec' },
  lily: { open: lily, aside: lilyAside, tip: '#f3f1d2' },
  hydrangea: { open: hydrangea, aside: hydrangeaYoung, tip: '#8ea6e4' },
};
export const FLOWERS = Object.keys(kinds);

// The three views of a flower lie side by side on one strip: [left, top, width, height].
export const STRIP = [660, 270];
export const VIEWS = { open: [0, 0, 270, 270], aside: [270, 0, 270, 270], bud: [540, 0, 120, 160] };
export function strip(p, name) {
  const from = 300 + FLOWERS.indexOf(name);
  const { open, aside, tip } = kinds[name];
  Object.entries({ open, aside, bud: (q) => bud(q, tip) }).forEach(([view, paint], i) => {
    const [x, y, w, h] = VIEWS[view];
    p.g.save();
    p.g.translate(x + w / 2, y + h / 2);
    seed(from + i * 30);
    paint(p);
    p.g.restore();
  });
}
