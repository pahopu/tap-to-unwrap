// The other lucky envelopes a sender can choose. Each has the same layers as the red one in
// envelope.js, on the same stage and outline, so they all open the same way.
import { between, bezier, oval, seed } from './brush.js';
import { SEAL_Y } from './envelope-layout.js';
import { BOTTOM, L, R, TOP, SCALE, enlarged, line } from './envelope.js';
import { shade } from './paint.js';

const GOLD = '#e9b552', LIGHT = '#ffe09a', CREAM = '#fbf1da';
const flat = { rough: 1, size: 9, tone: 0.1, light: false };
const dot = (p, x, y, r, color, alpha = 1) => p.fill(oval(x, y, r, r, 9, 0.1), color, alpha);
const curve = (...ends) => bezier(...ends, 16);
// Curves laid end to end, sharing their joints.
const join = (...parts) => parts.reduce((all, part) => all.concat(all.length ? part.slice(1) : part), []);
const flecks = (p, n, color) => {
  for (let i = 0; i < n; i++) dot(p, between(250, 550), between(TOP - 150, TOP - 10), between(2, 4.5), color, 0.8);
};
// A leaf or petal from its root towards `a`.
function leaf(p, x, y, len, wide, a, color, vein) {
  const tip = [x + Math.cos(a) * len, y + Math.sin(a) * len];
  const side = [-Math.sin(a) * wide, Math.cos(a) * wide];
  const mid = (t, k) => [x + (tip[0] - x) * t + side[0] * k, y + (tip[1] - y) * t + side[1] * k];
  p.painted([[x, y], mid(0.25, 0.8), mid(0.6, 0.85), tip, mid(0.6, -0.85), mid(0.25, -0.8)], color, { rough: 1.5, size: Math.max(9, wide * 0.6), angle: a, light: false });
  if (vein) line(p, [[x, y], mid(0.8, 0)], 3, vein);
}

// --- 1. Sen: a lotus pond on jade. Any year, any occasion. ----------------------------------------

const PINK = '#ee8fa8', ROSE = '#d5607f', PALE = '#fbd3da', LEAF = '#4d7d3f', VEIN = '#a9c67a';

function lotus(p, x, y, r) {
  const up = -Math.PI / 2;
  for (const [a, len, color] of [[-1.25, 0.9, ROSE], [1.25, 0.9, ROSE], [-0.82, 1.05, PINK], [0.82, 1.05, PINK], [-0.38, 1.18, ROSE], [0.38, 1.18, ROSE], [0, 1.28, PINK]]) {
    leaf(p, x, y, r * len, r * 0.3, up + a, color, PALE);
  }
  for (const [a, len] of [[-1.05, 0.66], [1.05, 0.66], [-0.42, 0.78], [0.42, 0.78]]) leaf(p, x, y + r * 0.08, r * len, r * 0.24, up + a, PALE, PINK);
}
function lotusBud(p, x, y, r) {
  const up = -Math.PI / 2;
  leaf(p, x, y, r * 1.5, r * 0.55, up, PINK, PALE);
  for (const d of [-1, 1]) leaf(p, x, y, r * 1.2, r * 0.3, up + d * 0.4, ROSE);
}
// A lotus leaf seen from a little above: a wide dish with veins from its middle.
function pad(p, x, y, rx, ry, color = LEAF) {
  p.painted(oval(x, y, rx, ry, 22, 0.05), color, { rough: 4, size: 26, angle: 0.3, tone: 0.16 });
  p.fill(oval(x, y - ry * 0.08, rx * 0.5, ry * 0.45, 14), shade(color, 0.14), 0.45);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + 0.3;
    line(p, curve([x, y], [x + Math.cos(a) * rx * 0.3, y + Math.sin(a) * ry * 0.3 - 6], [x + Math.cos(a) * rx * 0.6, y + Math.sin(a) * ry * 0.6 - 4], [x + Math.cos(a) * rx * 0.86, y + Math.sin(a) * ry * 0.86]), 3.5, VEIN);
  }
}

const JADE = '#2f8a74';
const sen = {
  base(p) {
    seed(111);
    p.fill(oval(405, 922, 262, 26, 22, 0.1), '#000000', 0.3);
    const stem = (pts, w = 11) => p.stroke(pts, '#5c7f45', w, { taper: 0.25, vary: 0.12 });
    stem(curve([682, 905], [692, 760], [634, 640], [678, 452]), 13);
    stem(curve([110, 905], [90, 800], [150, 700], [108, 588]), 10);
    stem(curve([716, 905], [716, 850], [752, 800], [728, 720]), 9);
    pad(p, 112, 836, 100, 60);
    pad(p, 674, 858, 114, 58, '#3f6d3a');
    pad(p, 708, 700, 70, 44, '#5d8c46');
    lotus(p, 678, 462, 88);
    lotusBud(p, 108, 596, 46);
    lotus(p, 118, 880, 48);
    for (const [x, y, w] of [[60, 934, 90], [250, 950, 130], [540, 944, 150], [700, 932, 70]]) line(p, curve([x, y], [x + w * 0.3, y + 9], [x + w * 0.7, y + 9], [x + w, y]), 5, '#8fd0c8');
  },
  back(p) {
    seed(113);
    enlarged(p, () => p.painted([[L, TOP], [R, TOP - 6], [R + 6, BOTTOM - 6], [L - 4, BOTTOM]], '#17493f', { rough: 3, size: 40 }));
  },
  pocket(p) {
    seed(117);
    enlarged(p, () => {
      const lip = join(curve([L, TOP + 66], [290, TOP + 140], [320, TOP + 192], [400, TOP + 192]), curve([400, TOP + 192], [480, TOP + 192], [512, TOP + 134], [R, TOP + 60]));
      const body = p.painted([...lip, [R + 6, BOTTOM - 6], [L - 4, BOTTOM]], JADE, { rough: 3, size: 44 });
      line(p, lip.map(([x, y], i) => [x + (i === 0 ? 10 : i === lip.length - 1 ? -10 : 0), y + 22]), 6);
      p.clip(body, () => {
        // Still water, then a leaf, a bloom and a bud growing out of it.
        p.painted([[L - 20, 822], [300, 808], [420, 830], [520, 812], [R + 20, 828], [R + 20, BOTTOM + 20], [L - 20, BOTTOM + 20]], '#1f6a63', { rough: 5, size: 34, angle: 0.02, tone: 0.14, light: false });
        for (const [x, y, w] of [[206, 846, 90], [330, 868, 130], [478, 848, 110], [250, 886, 70], [500, 884, 80]]) line(p, curve([x, y], [x + w * 0.3, y + 8], [x + w * 0.7, y + 8], [x + w, y]), 4.5, '#b8e3d6');
        const stem = (pts) => p.stroke(pts, '#8fb566', 8, { taper: 0.2, vary: 0.12 });
        stem(curve([404, 850], [396, 800], [412, 760], [400, 712]));
        stem(curve([470, 846], [500, 790], [508, 750], [504, 712]));
        pad(p, 322, 822, 76, 32);
        pad(p, 508, 832, 60, 24, '#5d8c46');
        lotus(p, 400, 716, 66);
        lotusBud(p, 504, 720, 25);
      });
      // A dragonfly, drawn in the gold of the trim.
      const [x, y] = [268, 690];
      for (const [a, len] of [[-2.7, 44], [-0.45, 44], [2.75, 36], [0.4, 36]]) leaf(p, x, y, len, 10, a, '#bfe6da');
      line(p, [[x, y - 14], [x + 5, y + 42]], 8);
      dot(p, x - 1, y - 18, 8, GOLD);
      for (const [a, b] of [[L + 26, TOP + 120], [R - 30, TOP + 128], [R - 46, 600], [L + 44, 596]]) dot(p, a, b, 4.5, LIGHT, 0.9);
    });
  },
  flap(p) {
    seed(119);
    enlarged(p, () => {
      // Drawn to a point like a lotus petal.
      const edge = join(curve([R + 2, TOP + 96], [556, TOP + 190], [446, TOP + 178], [400, TOP + 236]), curve([400, TOP + 236], [354, TOP + 178], [244, TOP + 190], [L - 1, TOP + 102]));
      const shape = [[L, TOP], [R, TOP - 6], ...edge];
      p.fill(shape.map(([x, y]) => [x, y + 16]), '#0c2f28', 0.45);
      p.painted(shape, '#3a9a80', { rough: 2, size: 34, angle: 0.3 });
      line(p, join(curve([R - 10, TOP + 82], [548, TOP + 170], [444, TOP + 160], [400, TOP + 214]), curve([400, TOP + 214], [356, TOP + 160], [252, TOP + 170], [L + 10, TOP + 88])), 7);
      for (const d of [-1, 1]) {
        const x = 400 + d * 150;
        line(p, curve([x - d * 30, TOP + 40], [x, TOP + 14], [x + d * 30, TOP + 30], [x + d * 26, TOP + 62]), 5);
        dot(p, x - d * 34, TOP + 44, 6, LIGHT);
      }
    });
  },
  lining(p) {
    seed(121);
    enlarged(p, () => {
      const edge = join(curve([L, TOP + 2], [L + 30, TOP - 120], [356, TOP - 130], [400, TOP - 206]), curve([400, TOP - 206], [444, TOP - 130], [R - 30, TOP - 120], [R, TOP - 4]));
      p.painted([...edge, [R, TOP + 4], [L, TOP + 8]], '#c65c7c', { rough: 2, size: 34, angle: 1.2 });
      for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) leaf(p, 400, TOP - 4, 120 - Math.abs(a) * 24, 24, -Math.PI / 2 + a, '#e58aa3', PALE);
      flecks(p, 30, LIGHT);
    });
  },
  seal(p, x, y, r) {
    seed(127);
    p.painted(oval(x, y, r, r, 26, 0.03), GOLD, { rough: 2, size: 18 });
    p.painted(oval(x, y, r * 0.83, r * 0.83, 24, 0.02), '#14524a', { rough: 1.5, size: 18, tone: 0.1 });
    for (let i = 0; i < 20; i++) dot(p, x + Math.cos((i / 20) * 6.283) * r * 0.915, y + Math.sin((i / 20) * 6.283) * r * 0.915, r * 0.033, '#14524a');
    pad(p, x, y + r * 0.46, r * 0.56, r * 0.2, '#5d8c46');
    lotus(p, x, y + r * 0.34, r * 0.7);
  },
  petal(p) {
    seed(129);
    leaf(p, 6, 26, 54, 17, -0.08, PINK, PALE);
  },
};

// --- 2. Mai vàng: the southern Tet, apricot blossom and watermelon on lucky yellow. ---------------

const YOLK = '#edb735', TET_RED = '#b7302c';

function mai(p, x, y, r, turn) {
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * 6.283;
    p.painted(oval(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, r * 0.5, 12, 0.1), i % 2 ? '#ffd93d' : '#ffc919', flat);
  }
  dot(p, x, y, r * 0.24, '#e8811a');
  for (let i = 0; i < 7; i++) {
    const a = turn + i * 0.9;
    const tip = [x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46];
    line(p, [[x, y], tip], Math.max(2, r * 0.05), '#a5560f');
    dot(p, ...tip, r * 0.07, '#a5560f');
  }
}
// The word itself, brushed by hand: L, ô with its hat and the dot below, c.
function loc(p, x, y, s, color) {
  const at = (a, b) => [x + a * s, y + b * s];
  const brush = (pts, w) => p.stroke(pts, color, w * s, { taper: 0.4, vary: 0.08 });
  brush(curve(at(-36, -44), at(-48, -40), at(-44, 6), at(-52, 28)), 12);
  brush(curve(at(-55, 30), at(-46, 22), at(-36, 36), at(-22, 24)), 12);
  brush(curve(at(3, -12), at(-22, -14), at(-21, 33), at(3, 31)), 11);
  brush(curve(at(3, 31), at(26, 29), at(26, -12), at(1, -12)), 11);
  brush([at(-13, -24), at(2, -41)], 8);
  brush([at(2, -41), at(17, -25)], 8);
  dot(p, ...at(3, 52), 7.5 * s, color);
  brush(curve(at(56, -6), at(22, -26), at(20, 46), at(58, 24)), 11);
}
function melon(p, x, y, r) {
  const skin = p.painted(oval(x, y, r, r * 0.9, 24, 0.02), '#2f6b36', { rough: 2, size: 20 });
  p.clip(skin, () => {
    for (let i = -3; i <= 3; i++) p.stroke(curve([x + i * r * 0.1, y - r], [x + i * r * 0.42, y - r * 0.5], [x + i * r * 0.42, y + r * 0.5], [x + i * r * 0.1, y + r]), '#14401f', r * 0.09, { taper: 0.2, vary: 0.4 });
  });
  line(p, curve([x, y - r * 0.88], [x + 6, y - r * 1.1], [x + 24, y - r * 1.02], [x + 22, y - r * 1.18]), 6, '#6b5a2a');
  dot(p, x - r * 0.4, y - r * 0.4, r * 0.14, '#cfe6b0', 0.5);
}
function slice(p, x, y, w) {
  const half = (grow, color) => p.painted([[x - w - grow, y], [x + w + grow, y], ...curve([x + w + grow, y], [x + w * 0.8, y + w * 1.05 + grow], [x - w * 0.8, y + w * 1.05 + grow], [x - w - grow, y]).slice(1, -1)], color, { rough: 1.5, size: 14, light: false });
  half(0, '#2f6b36');
  half(-9, '#e6efc4');
  half(-18, '#dc3f3a');
  for (const [a, b] of [[-0.42, 0.18], [-0.12, 0.34], [0.22, 0.22], [0.45, 0.14], [0.08, 0.1]]) p.fill(oval(x + a * w, y + b * w, 3.5, 6, 8), '#2a1a14');
}
// The key fret border of temple doors and Tet prints.
function fret(p, x0, x1, y, k, color) {
  for (let x = x0; x + 4 * k <= x1; x += 5 * k) {
    line(p, [[x, y + 3 * k], [x, y], [x + 4 * k, y], [x + 4 * k, y + 3 * k], [x + 1.5 * k, y + 3 * k], [x + 1.5 * k, y + 1.4 * k], [x + 2.6 * k, y + 1.4 * k]], k * 0.55, color);
  }
}

const maiVang = {
  base(p) {
    seed(131);
    p.fill(oval(405, 922, 262, 26, 22, 0.1), '#000000', 0.3);
    const branch = (pts, w) => p.stroke(pts, '#6a4630', w, { taper: 0.7, vary: 0.3 });
    branch(curve([14, 912], [96, 760], [58, 560], [176, 372]), 27);
    branch(curve([78, 680], [20, 610], [72, 540], [34, 470]), 13);
    branch(curve([86, 530], [150, 470], [96, 390], [126, 302]), 12);
    branch(curve([788, 640], [724, 590], [736, 500], [668, 446]), 13);
    for (const [x, y] of [[56, 486], [118, 352], [190, 370], [704, 480], [66, 730], [748, 606]]) leaf(p, x, y, 40, 13, between(-2.6, -0.4), '#6f9144', '#c3d680');
    for (const [x, y, r] of [[108, 456, 40], [172, 368, 33], [46, 480, 32], [126, 306, 27], [78, 640, 44], [128, 566, 27], [44, 790, 31], [682, 456, 34], [746, 560, 29], [62, 376, 20]]) mai(p, x, y, r, between(0, 6));
    for (const [x, y] of [[146, 418], [96, 318], [30, 566], [656, 424], [780, 604], [198, 340]]) p.painted(oval(x, y, 9, 11, 9), '#c9b42c', { rough: 1, size: 6, light: false });
    melon(p, 696, 822, 88);
    slice(p, 110, 858, 78);
  },
  back(p) {
    seed(133);
    enlarged(p, () => p.painted([[L, TOP], [R, TOP - 6], [R + 6, BOTTOM - 6], [L - 4, BOTTOM]], '#8c1f24', { rough: 3, size: 40 }));
  },
  pocket(p) {
    seed(137);
    enlarged(p, () => {
      const lip = [...curve([L, TOP + 56], [270, TOP + 96], [350, TOP + 186], [400, TOP + 188]), ...curve([400, TOP + 188], [450, TOP + 186], [530, TOP + 92], [R, TOP + 50]).slice(1)];
      p.painted([...lip, [R + 6, BOTTOM - 6], [L - 4, BOTTOM]], YOLK, { rough: 3, size: 44, tone: 0.14 });
      line(p, lip.map(([x, y], i) => [x + (i === 0 ? 10 : i === lip.length - 1 ? -10 : 0), y + 20]), 7, TET_RED);
      p.painted([[L - 2, 812], [R + 4, 806], [R + 5, 872], [L - 3, 878]], TET_RED, { rough: 2, size: 24, angle: 0.02, tone: 0.1 });
      fret(p, 206, 602, 826, 13, LIGHT);
      // Coins of luck, round with a square hole, strung on red.
      line(p, curve([262, 706], [330, 760], [470, 760], [538, 706]), 6, TET_RED);
      for (const [x, y, r] of [[304, 731, 27], [400, 748, 38], [496, 731, 27]]) {
        p.painted(oval(x, y, r, r, 18, 0.03), '#c98a1e', { rough: 1, size: 9 });
        p.painted(oval(x, y, r * 0.78, r * 0.78, 16, 0.03), '#f7d160', { rough: 1, size: 9, light: false });
        p.painted([[x - r * 0.26, y - r * 0.26], [x + r * 0.26, y - r * 0.26], [x + r * 0.26, y + r * 0.26], [x - r * 0.26, y + r * 0.26]], TET_RED, { rough: 0.5, size: 8, light: false });
      }
    });
  },
  flap(p) {
    seed(139);
    enlarged(p, () => {
      const shape = [[L, TOP], [R, TOP - 6], [R + 2, TOP + 84], [520, TOP + 150], [428, TOP + 222], [400, TOP + 232], [372, TOP + 222], [280, TOP + 152], [L - 1, TOP + 90]];
      p.fill(shape.map(([x, y]) => [x, y + 16]), '#5b2a05', 0.4);
      p.painted(shape, '#f4c542', { rough: 3, size: 34, angle: 0.3, tone: 0.14 });
      line(p, [[L + 10, TOP + 78], [284, TOP + 138], [380, TOP + 208], [400, TOP + 214], [420, TOP + 208], [516, TOP + 136], [R - 10, TOP + 72]], 8, TET_RED);
      fret(p, L + 22, R - 14, TOP + 18, 9, TET_RED);
    });
  },
  lining(p) {
    seed(141);
    enlarged(p, () => {
      const shape = [[L, TOP + 6], [L + 8, TOP - 70], [296, TOP - 142], [376, TOP - 200], [400, TOP - 208], [424, TOP - 200], [504, TOP - 146], [R - 8, TOP - 76], [R, TOP]];
      p.painted(shape, TET_RED, { rough: 3, size: 34, angle: 1.2 });
      flecks(p, 30, GOLD);
      for (const [x, y, r] of [[300, TOP - 60, 24], [500, TOP - 70, 28], [400, TOP - 116, 20]]) mai(p, x, y, r, between(0, 6));
      line(p, [[L + 16, TOP - 6], [L + 26, TOP - 62], [302, TOP - 130], [380, TOP - 182], [400, TOP - 188], [420, TOP - 182], [498, TOP - 134], [R - 26, TOP - 68], [R - 16, TOP - 8]], 7);
    });
  },
  seal(p, x, y, r) {
    seed(143);
    p.painted(oval(x, y, r, r, 26, 0.03), GOLD, { rough: 2, size: 18 });
    p.painted(oval(x, y, r * 0.86, r * 0.86, 24, 0.02), TET_RED, { rough: 1.5, size: 18, tone: 0.1 });
    line(p, [...oval(x, y, r * 0.76, r * 0.76, 30, 0.005), [x + r * 0.76, y]], r * 0.028, GOLD);
    loc(p, x, y - r * 0.02, r / 100, LIGHT);
  },
  petal(p) {
    seed(149);
    p.painted(oval(32, 24, 24, 19, 11, 0.1), '#ffd42e', flat);
    p.fill(oval(17, 24, 8, 6, 8), '#e8911a', 0.7);
  },
};

// --- 3. Hoa: a garden party in blush and plum, for a wedding, a birthday, a thank-you. ------------

const BLUSH = '#e8939a', PLUM = '#6c2c55', PEACH = '#f6b48c', LILAC = '#b9a3de', SAGE = '#7fa185';

// Rings of petals, each ring turned from the one outside it, round a tight cup.
function rose(p, x, y, r, color) {
  for (const [k, n, turn, tint] of [[1, 5, 0.3, -0.06], [0.68, 4, 1.1, 0.1], [0.4, 3, 0.2, -0.02]]) {
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.283;
      const cx = x + Math.cos(a) * r * k * 0.44, cy = y + Math.sin(a) * r * k * 0.44;
      p.painted(oval(cx, cy, r * k * 0.58, r * k * 0.58, 12, 0.07), shade(color, tint), { rough: 1.5, size: 11, tone: 0.1, light: false });
      const rim = Array.from({ length: 9 }, (_, j) => {
        const b = a - 1.1 + (j / 8) * 2.2;
        return [cx + Math.cos(b) * r * k * 0.54, cy + Math.sin(b) * r * k * 0.54];
      });
      line(p, rim, r * 0.07, shade(color, 0.34));
    }
  }
  dot(p, x, y, r * 0.17, shade(color, -0.3));
  dot(p, x - r * 0.04, y - r * 0.05, r * 0.08, shade(color, 0.2));
}
function daisy(p, x, y, r, color) {
  for (let i = 0; i < 8; i++) leaf(p, x, y, r, r * 0.22, (i / 8) * 6.283 + 0.2, color);
  dot(p, x, y, r * 0.24, GOLD);
}
function sprig(p, pts, size = 34) {
  line(p, pts, 6, '#5f7f66');
  for (let i = 3; i < pts.length - 1; i += 3) {
    const a = Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]);
    for (const d of [-1, 1]) leaf(p, ...pts[i], size * between(0.8, 1.1), size * 0.34, a + d * 0.9, d > 0 ? SAGE : '#97b59b');
  }
}
function heart(p, x, y, s, color) {
  p.painted([...curve([x, y - s * 0.3], [x + s * 0.3, y - s * 0.95], [x + s * 1.2, y - s * 0.35], [x, y + s * 0.8]), ...curve([x, y + s * 0.8], [x - s * 1.2, y - s * 0.35], [x - s * 0.3, y - s * 0.95], [x, y - s * 0.3]).slice(1, -1)], color, { rough: 0.8, size: 10, light: false });
}
function confetti(p, spots) {
  spots.forEach(([x, y], i) => {
    const color = [GOLD, LILAC, PEACH, '#9fd0c4'][i % 4], a = between(0, 3);
    line(p, [[x - Math.cos(a) * 9, y - Math.sin(a) * 9], [x + Math.cos(a) * 9, y + Math.sin(a) * 9]], 7, color);
  });
}

const hoa = {
  base(p) {
    seed(151);
    p.fill(oval(405, 922, 262, 26, 22, 0.1), '#000000', 0.3);
    sprig(p, curve([190, 900], [30, 800], [160, 640], [70, 500]), 42);
    sprig(p, curve([610, 900], [780, 780], [640, 620], [736, 470]), 42);
    sprig(p, curve([160, 900], [90, 920], [50, 850], [24, 760]));
    sprig(p, curve([650, 900], [730, 926], [764, 850], [786, 778]));
    rose(p, 112, 822, 66, PEACH);
    rose(p, 690, 834, 60, '#f7dcc4');
    rose(p, 190, 880, 42, '#d9657c');
    rose(p, 618, 888, 36, PEACH);
    daisy(p, 74, 514, 42, CREAM);
    daisy(p, 732, 482, 38, LILAC);
    daisy(p, 66, 706, 34, LILAC);
    daisy(p, 738, 712, 42, CREAM);
    // A loose ribbon trailing along the table.
    line(p, curve([214, 918], [330, 986], [430, 884], [560, 946]), 13, GOLD);
    line(p, curve([560, 946], [620, 972], [670, 930], [748, 944]), 11, GOLD);
    confetti(p, [[60, 400], [140, 300], [44, 610], [690, 340], [752, 594], [640, 210], [170, 190], [770, 400], [100, 950], [360, 962]]);
  },
  back(p) {
    seed(153);
    enlarged(p, () => p.painted([[L, TOP], [R, TOP - 6], [R + 6, BOTTOM - 6], [L - 4, BOTTOM]], '#4d1d3c', { rough: 3, size: 40 }));
  },
  pocket(p) {
    seed(157);
    enlarged(p, () => {
      const lip = [...curve([L, TOP + 66], [290, TOP + 140], [320, TOP + 192], [400, TOP + 192]), ...curve([400, TOP + 192], [480, TOP + 192], [512, TOP + 134], [R, TOP + 60]).slice(1)];
      const body = p.painted([...lip, [R + 6, BOTTOM - 6], [L - 4, BOTTOM]], BLUSH, { rough: 3, size: 44, tone: 0.14 });
      line(p, lip.map(([x, y], i) => [x + (i === 0 ? 10 : i === lip.length - 1 ? -10 : 0), y + 18]), 6, CREAM);
      // A garland along the foot.
      p.clip(body, () => {
        sprig(p, curve([400, 862], [330, 880], [240, 850], [206, 746]), 32);
        sprig(p, curve([400, 862], [470, 880], [560, 850], [594, 746]), 32);
        rose(p, 400, 842, 48, '#f7dcc4');
        rose(p, 326, 856, 33, PLUM);
        rose(p, 474, 856, 33, PEACH);
        daisy(p, 254, 828, 32, CREAM);
        daisy(p, 546, 828, 32, LILAC);
        daisy(p, 208, 750, 22, LILAC);
        daisy(p, 592, 750, 22, CREAM);
      });
      for (const [x, y] of [[262, 640], [538, 640], [316, 702], [484, 702], [400, 672], [232, 562], [568, 562]]) {
        for (let i = 0; i < 4; i++) dot(p, x + Math.cos(i * 1.571) * 8, y + Math.sin(i * 1.571) * 8, 5, CREAM, 0.9);
        dot(p, x, y, 4, GOLD);
      }
    });
  },
  flap(p) {
    seed(159);
    enlarged(p, () => {
      // Scalloped like a lace collar.
      const stops = [[R + 2, TOP + 96], [556, TOP + 146], [506, TOP + 184], [454, TOP + 208], [400, TOP + 218], [346, TOP + 208], [294, TOP + 184], [244, TOP + 146], [L - 1, TOP + 102]];
      const edge = join(...stops.slice(1).map(([x, y], i) => {
        const [ax, ay] = stops[i];
        return curve([ax, ay], [ax - 4, ay + 30], [x + 8, y + 30], [x, y]);
      }));
      const shape = [[L, TOP], [R, TOP - 6], ...edge];
      p.fill(shape.map(([x, y]) => [x, y + 15]), '#3d0f2c', 0.4);
      p.painted(shape, '#f0a3a6', { rough: 1.5, size: 34, angle: 0.3, tone: 0.13 });
      line(p, edge.map(([x, y]) => [400 + (x - 400) * 0.96, y - 9]), 5, CREAM);
      for (const [x, y] of stops.slice(1, -1)) dot(p, x, y - 2, 5, CREAM);
      for (const d of [-1, 1]) {
        sprig(p, curve([400 + d * 180, TOP + 24], [400 + d * 130, TOP + 22], [400 + d * 110, TOP + 56], [400 + d * 68, TOP + 62]), 24);
        daisy(p, 400 + d * 180, TOP + 28, 20, CREAM);
      }
    });
  },
  lining(p) {
    seed(161);
    enlarged(p, () => {
      const shape = [[L, TOP + 6], [L + 14, TOP - 74], [300, TOP - 160], [400, TOP - 204], [500, TOP - 164], [R - 14, TOP - 80], [R, TOP]];
      p.painted(shape, PLUM, { rough: 3, size: 34, angle: 1.2 });
      for (let i = 0; i < 26; i++) heart(p, between(252, 548), between(TOP - 140, TOP - 16), between(6, 9), i % 3 ? GOLD : BLUSH);
      line(p, [[L + 16, TOP - 6], [L + 30, TOP - 68], [308, TOP - 146], [400, TOP - 184], [492, TOP - 150], [R - 30, TOP - 74], [R - 16, TOP - 8]], 6, CREAM);
    });
  },
  // Sealing wax: a little uneven, pressed with one heart.
  seal(p, x, y, r) {
    seed(163);
    p.fill(oval(x + 4, y + 8, r, r, 20, 0.05), '#3d0f2c', 0.35);
    p.painted(oval(x, y, r, r * 0.97, 17, 0.07), '#94304f', { rough: 3, size: 20 });
    p.painted(oval(x, y, r * 0.73, r * 0.73, 24, 0.015), '#7d2444', { rough: 1, size: 16, tone: 0.1, light: false });
    line(p, [...oval(x, y, r * 0.75, r * 0.75, 30, 0.01), [x + r * 0.75, y]], r * 0.05, '#c25b78');
    heart(p, x + 3, y + 5, r * 0.45, '#5e1731');
    heart(p, x, y, r * 0.45, '#f7c9b4');
    for (let i = 0; i < 12; i++) dot(p, x + Math.cos((i / 12) * 6.283) * r * 0.6, y + Math.sin((i / 12) * 6.283) * r * 0.6, r * 0.028, '#e79aae');
  },
  petal(p) {
    seed(167);
    p.painted(oval(32, 24, 27, 18, 10, 0.12), '#f7b2b6', flat);
    p.fill(oval(18, 24, 9, 6, 8), '#d9657c', 0.7);
  },
};

export const sealAt = (draw) => (p) => draw(p, 400, SEAL_Y, 92 * SCALE);
// By the names links carry. Never rename or remove one.
export const styles = { lotus: sen, mai: maiVang, blush: hoa };
