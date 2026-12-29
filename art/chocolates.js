// The three boxes of chocolates, painted as separate layers so the ribbon can come undone, the lid can
// lift and each chocolate can be taken. A box lists its layers; art/build-chocolates.mjs paints them.
import { aside, between, bezier, oval, ribbon, rnd, seed, wobble } from './brush.js';
import { shade } from './paint.js';

export const STAGE = [800, 1000];
const GOLD = '#e9b552', LIGHT = '#ffe09a', CREAM = '#fbf1da';
const DARK = '#57291f', MILK = '#94512f', WHITE = '#f4e2be', RUBY = '#d8647c', COCOA = '#6d3826';

const line = (p, pts, w, color) => p.stroke(pts, color, w, { taper: 0.4, vary: 0.2 });
const soft = (p, x, y, rx, ry, a = 0.3) => p.fill(oval(x, y, rx, ry, 20, 0.08), '#14060c', a);
const shape = (p, pts, color, o = {}) => p.painted(pts, color, { rough: 2, size: 18, ...o });
const move = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
// A straight edge in several points, so that corners stay corners under the brush.
const poly = (corners, step = 40) =>
  corners.flatMap(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length];
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / step));
    return Array.from({ length: n }, (_, j) => [ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
  });

// ---------- ribbon and bow ----------
// The painter's stroke wobbles with its width, which would scallop anything this broad.
const broad = (p, pts, w, color) => {
  const outline = ribbon(wobble(pts, 2.5, false, 22), w, { taper: 0, vary: 0.025 });
  p.fill(outline, color);
  return outline;
};
// The brush on a ribbon: strokes dragged along its length, kept inside it. Colour stays; only the
// tone varies.
const brushed = (p, outline, color, pts, w) =>
  aside(() =>
    p.clip(outline, () => {
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        const length = Math.hypot(bx - ax, by - ay), angle = Math.atan2(by - ay, bx - ax);
        for (let n = 0; n < (length * w) / 260; n++) {
          const t = between(0, 1), across = between(-0.5, 0.5) * w;
          p.dab(ax + (bx - ax) * t - Math.sin(angle) * across, ay + (by - ay) * t + Math.cos(angle) * across, between(24, 62), between(7, 14), angle + between(-0.12, 0.12), shade(color, between(-0.2, 0.24)), 0.6);
        }
      }
    }),
  );
function band(p, pts, w, color, edge) {
  broad(p, pts.map(([x, y]) => [x + 5, y + 8]), w, 'rgba(30,5,15,0.3)');
  brushed(p, broad(p, pts, w, color), color, pts, w);
  for (const d of [-0.33, 0.33]) {
    const beside = pts.map(([x, y], i) => {
      const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      return [x - ((by - ay) / len) * w * d, y + ((bx - ax) / len) * w * d];
    });
    p.stroke(beside, edge, w * 0.09, { taper: 0.3, vary: 0.15 });
  }
}

const curve = (a, b, c, d, n = 12) => bezier(a, b, c, d, n);
const placed = (x, y, s) => (pts) => pts.map(([a, b]) => [x + a * s, y + b * s]);

// A bow in the pieces that move apart as it is untied: two tails, two loops and the knot.
function bowPieces(x, y, s, color, { edge = shade(color, 0.35), tail = 1, seed: from }) {
  const at = placed(x, y, s);
  const tailOf = (d) => (p) => {
    seed(from + d + 1);
    // Long and notched: this is what the finger takes hold of.
    const t = curve([d * 6, 6], [d * 40, 50], [d * 30, 92], [d * 82, 150 * tail])
      .concat([[d * 90, 118 * tail], [d * 122, 138 * tail]])
      .concat(curve([d * 122, 138 * tail], [d * 74, 82], [d * 78, 34], [d * 26, -4]));
    const outline = shape(p, at(t), shade(color, -0.08), { rough: 1.5, size: 16, angle: 1.3 });
    brushed(p, outline, shade(color, -0.08), at(curve([d * 6, 6], [d * 40, 50], [d * 50, 92], [d * 100, 134 * tail])), 40 * s);
    line(p, at(curve([d * 22, 14], [d * 56, 50], [d * 52, 84], [d * 92, 118 * tail])), 5 * s, edge);
  };
  const loopOf = (d) => (p) => {
    seed(from + d + 4);
    const loop = curve([d * 8, -6], [d * 56, -96], [d * 164, -92], [d * 158, -24]).concat(curve([d * 158, -24], [d * 154, 40], [d * 70, 40], [d * 8, 10]).slice(1, -1));
    soft(p, x + d * 92 * s, y + 6 * s, 66 * s, 34 * s, 0.22);
    const outline = shape(p, at(loop), color, { rough: 1.5, size: 20, angle: 0.4 * d });
    brushed(p, outline, color, at(curve([d * 14, -4], [d * 70, -78], [d * 148, -74], [d * 142, -20]).concat(curve([d * 142, -20], [d * 132, 24], [d * 70, 24], [d * 14, 4]).slice(1))), 44 * s);
    shape(p, at(curve([d * 38, -12], [d * 66, -58], [d * 128, -60], [d * 126, -24]).concat(curve([d * 126, -24], [d * 112, -6], [d * 70, -2], [d * 38, -12]).slice(1, -1))), shade(color, -0.34), { rough: 1, size: 12, light: false });
    line(p, at(curve([d * 34, -44], [d * 80, -84], [d * 140, -76], [d * 144, -36])), 7 * s, edge);
  };
  return {
    'tail-left': tailOf(-1),
    'tail-right': tailOf(1),
    'loop-left': loopOf(-1),
    'loop-right': loopOf(1),
    knot: (p) => {
      seed(from + 8);
      shape(p, at(oval(0, 0, 33, 30, 14)), shade(color, 0.06), { rough: 1, size: 12 });
      line(p, at([[-14, -16], [6, -21], [20, -12]]), 6 * s, edge);
    },
  };
}

// Four lengths of ribbon from the knot to the edges of the lid, so each can slide off its own side.
function bandPieces({ top, bottom, left, right }, w, color, edge, from, stripe) {
  return Object.fromEntries(
    Object.entries({ top, bottom, left, right }).map(([side, pts], i) => [
      `band-${side}`,
      (p) => {
        seed(from + i);
        band(p, pts, side === 'left' || side === 'right' ? w[1] : w[0], color, edge);
        if (stripe) broad(p, pts, w[0] * 0.14, stripe);
      },
    ]),
  );
}

// ---------- paper cups and chocolates ----------
function cup(p, x, y, r, color, ry = r * 0.84) {
  const flutes = (k, dy) => Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2, f = i % 2 ? 0.91 : 1.03;
    return [x + Math.cos(a) * r * k * f, y + dy + Math.sin(a) * ry * k * f];
  });
  soft(p, x + 5, y + 13, r * 1.03, ry * 1.02, 0.34);
  shape(p, flutes(1, 0), color, { rough: 1, size: 12, light: false });
  for (let i = 0; i < 36; i += 2) {
    const a = (i / 36) * Math.PI * 2;
    line(p, [[x + Math.cos(a) * r * 0.74, y + Math.sin(a) * ry * 0.74], [x + Math.cos(a) * r, y + Math.sin(a) * ry]], 4, shade(color, i < 18 ? 0.35 : -0.25));
  }
  p.fill(oval(x, y + 3, r * 0.74, ry * 0.74, 20, 0.03), shade(color, -0.3), 0.8);
}

const shine = (p, x, y, r, a = 0.55) => {
  p.g.globalAlpha = a;
  line(p, bezier([x - r * 0.62, y - r * 0.02], [x - r * 0.58, y - r * 0.44], [x - r * 0.24, y - r * 0.62], [x + r * 0.08, y - r * 0.6], 10), r * 0.12, '#fff3e0');
  p.g.globalAlpha = 1;
  p.fill(oval(x - r * 0.68, y + r * 0.17, r * 0.055, r * 0.055, 8), '#fff3e0', a);
};

function dome(p, x, y, rx, ry, color) {
  soft(p, x + 4, y + ry * 0.32, rx * 1.02, ry * 0.86, 0.38);
  shape(p, oval(x, y + ry * 0.12, rx, ry, 22, 0.025), shade(color, -0.3), { rough: 1.5 });
  shape(p, oval(x - rx * 0.04, y - ry * 0.05, rx * 0.93, ry * 0.9, 22, 0.025), color, { rough: 1.5, size: 16, angle: 0.7, tone: 0.14 });
}

function drizzle(p, x, y, r, color, n = 4) {
  for (let i = 0; i < n; i++) {
    const t = -0.5 + (i + 0.5) / n;
    const w = Math.sqrt(1 - 3 * t * t * 0.9) * r * 0.78;
    line(p, bezier([x - w, y + t * r * 1.3 + r * 0.12], [x - w * 0.3, y + t * r * 1.3 - r * 0.14], [x + w * 0.3, y + t * r * 1.3 + r * 0.16], [x + w, y + t * r * 1.3 - r * 0.1], 14), r * 0.09, color);
  }
}

function crumbs(p, x, y, rx, ry, color, n = 60, size = 5) {
  for (let i = 0; i < n; i++) {
    const a = between(0, 6.283), d = Math.sqrt(rnd()) * 0.86;
    p.fill(oval(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, between(size * 0.4, size), between(size * 0.4, size), 7, 0.3), shade(color, between(-0.2, 0.3)), 0.9);
  }
}

function flower(p, x, y, r, color, heart = LIGHT, n = 5) {
  const turn = between(0, 6);
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * 6.283;
    shape(p, oval(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.52, r * 0.48, r * 0.45, 12), color, { rough: 1, size: 9, tone: 0.1, light: false });
  }
  p.fill(oval(x, y, r * 0.28, r * 0.26, 10), heart);
}

const leaf = (p, x, y, a, len, color = '#6f9a5c') => {
  const tip = [x + Math.cos(a) * len, y + Math.sin(a) * len], side = [-Math.sin(a) * len * 0.3, Math.cos(a) * len * 0.3];
  const mid = [(x + tip[0]) / 2, (y + tip[1]) / 2];
  shape(p, [[x, y], [mid[0] + side[0], mid[1] + side[1]], tip, [mid[0] - side[0], mid[1] - side[1]]], color, { rough: 1.5, size: 10, angle: a });
  line(p, [[x, y], tip], 3, shade(color, 0.3));
};

// =================== A. The blossom hatbox: round, blush and raspberry, seven flower chocolates ===================
const A = { wall: '#c24766', lid: '#e98ca0', inside: '#8f2b4a', paper: '#fbeee6', ribbon: '#7d2450', edge: '#c96a92' };
const AX = 400, AY = 610, RX = 340, RY = 292, DEEP_A = 92;
const ring = (cx, cy, rx, ry, n = 48) => oval(cx, cy, rx, ry, n, 0.004);
// The visible wall of a round box: the front half of the rim down to the same curve below.
const wall = (cy, rx, ry, h) => {
  const half = (y) => Array.from({ length: 25 }, (_, i) => [AX + Math.cos((i / 24) * Math.PI) * rx, y + Math.sin((i / 24) * Math.PI) * ry]);
  return [...half(cy), ...half(cy + h).reverse()];
};
function dots(p, cy, rx, ry, h) {
  for (let i = 1; i < 16; i++) {
    const a = (i / 16) * Math.PI;
    flower(p, AX + Math.cos(a) * rx * 0.99, cy + Math.sin(a) * ry + h * 0.55, 15 * (0.5 + Math.sin(a) * 0.5), '#f8d5da');
  }
}

const roundTray = (p) => {
  seed(101);
  soft(p, AX + 6, AY + DEEP_A + 40, RX * 1.05, RY * 0.98, 0.32);
  shape(p, wall(AY, RX, RY, DEEP_A), A.wall, { rough: 2, size: 34 });
  dots(p, AY, RX, RY, DEEP_A);
  shape(p, ring(AX, AY, RX, RY), '#f6c4cc', { rough: 1.5, size: 30 });
  shape(p, ring(AX, AY + 6, RX - 24, RY - 23), A.inside, { rough: 1.5, size: 30, light: false });
  shape(p, ring(AX, AY + 24, RX - 36, RY - 40), A.paper, { rough: 3, size: 30, angle: 0.1, tone: 0.07, light: false });
};

const roundSpots = [[400, 624], ...Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * 6.283 - Math.PI / 2;
  return [400 + Math.cos(a) * 206, 624 + Math.sin(a) * 176];
})];

const roundTreats = [
  // Centre: a ruby rose.
  (p, x, y) => {
    dome(p, x, y, 74, 66, RUBY);
    for (let i = 0; i < 4; i++) {
      const r = 58 - i * 14, turn = i * 2.1;
      line(p, Array.from({ length: 15 }, (_, k) => [x + Math.cos(turn + k * 0.3) * r, y - 6 + Math.sin(turn + k * 0.3) * r * 0.82]), 9 - i, '#f7b3bd');
    }
    shine(p, x, y, 66, 0.35);
  },
  // White chocolate with a sugar blossom.
  (p, x, y) => {
    dome(p, x, y, 70, 61, WHITE);
    shine(p, x, y, 62);
    leaf(p, x + 8, y + 6, 0.5, 46);
    flower(p, x, y - 6, 34, '#f2849c');
  },
  // Dark, with ruby drizzle.
  (p, x, y) => {
    dome(p, x, y, 68, 60, DARK);
    drizzle(p, x, y - 4, 64, '#ee8ea4');
    shine(p, x, y, 62, 0.4);
  },
  // Cocoa truffle.
  (p, x, y) => {
    dome(p, x, y, 66, 61, COCOA);
    crumbs(p, x, y - 2, 64, 58, '#9a5b3c', 110, 5);
  },
  // Milk with candied violet.
  (p, x, y) => {
    dome(p, x, y, 68, 60, MILK);
    shine(p, x, y, 62);
    flower(p, x + 6, y - 8, 28, '#9d7bd0');
    crumbs(p, x - 20, y + 16, 22, 14, '#b59ae0', 8);
  },
  // White, rolled in freeze-dried raspberry.
  (p, x, y) => {
    dome(p, x, y, 66, 60, '#eed8bb');
    crumbs(p, x, y - 4, 62, 54, '#c73c5c', 58, 8);
  },
  // Dark, with a pistachio crown.
  (p, x, y) => {
    dome(p, x, y, 68, 60, DARK);
    shine(p, x, y, 62, 0.4);
    crumbs(p, x + 6, y - 8, 34, 26, '#8fae4e', 30, 9);
  },
];

const blossomBox = {
  id: 'blossom',
  scale: 0.93,
  seed: 110,
  // Where the lid turns: its back edge when shut, and the line it goes over to.
  hinge: [296, 300],
  liningBase: 478,
  knot: [AX, AY - 22],
  crumb: ['#7a4230', '#c9566f'],
  tray: (p) => {
    roundTray(p);
    roundSpots.forEach(([x, y], i) => {
      seed(120 + i);
      cup(p, x, y + 8, 90, i ? '#c9566f' : '#e9b552', 76);
    });
  },
  spots: roundSpots,
  hit: [176, 154],
  treats: roundTreats,
  liningArt: (p) => {
    seed(130);
    shape(p, ring(400, 250, 322, 228), A.wall, { rough: 2, size: 36 });
    shape(p, ring(400, 238, 310, 216), '#f6c4cc', { rough: 1.5, size: 30 });
    shape(p, ring(400, 236, 282, 190), A.inside, { rough: 2, size: 40, angle: 0.9 });
    for (const [x, y, r] of [[235, 190, 22], [326, 112, 18], [480, 102, 24], [578, 184, 18], [400, 190, 30], [170, 280, 15], [632, 276, 16], [300, 240, 14], [512, 236, 14]]) flower(p, x, y, r, '#e98ca0');
  },
  lid: (p) => {
    seed(140);
    const y = AY - 18;
    // The box shows under the lid.
    shape(p, wall(y + 66, RX - 8, RY - 6, 74), shade(A.wall, -0.18), { rough: 2, size: 30 });
    shape(p, wall(y, RX + 8, RY + 6, 78), A.wall, { rough: 2, size: 34 });
    dots(p, y, RX + 8, RY + 6, 72);
    const top = ring(AX, y, RX + 8, RY + 6);
    shape(p, top, A.lid, { rough: 2, size: 46, angle: 0.8 });
    line(p, ring(AX, y, RX - 14, RY - 12).concat([[AX + RX - 14, y]]), 6, '#f8d5da');
    p.clip(top, () => {
      for (const [x, yy, r] of [[190, 500, 44], [250, 420, 24], [612, 470, 36], [560, 392, 22], [178, 680, 27], [262, 762, 40], [590, 742, 30], [642, 660, 46], [400, 352, 22]]) {
        leaf(p, x, yy, between(0, 6), r * 1.5, '#8aa870');
        flower(p, x, yy, r, rnd() > 0.5 ? '#fbe3e2' : '#f7b9c4', '#e9a23b');
      }
    });
  },
  ribbon: () => {
    const y = AY - 18;
    return {
      ...bandPieces(
        {
          top: [[AX, y - RY - 4], [AX, y + 6]],
          bottom: [[AX, y - 6], [AX, y + RY + 6], [AX, y + RY + 84]],
          left: [[AX - RX + 16, y + 58], [AX - RX + 10, y - 2], [AX + 6, y - 2]],
          right: [[AX - 6, y - 2], [AX + RX - 10, y - 2], [AX + RX - 16, y + 58]],
        },
        [66, 62],
        A.ribbon,
        A.edge,
        150,
      ),
      ...bowPieces(AX, y - 4, 1.35, A.ribbon, { edge: A.edge, tail: 1.2, seed: 160 }),
    };
  },
};

// =================== B. The midnight keepsake box: square, hinged, ink blue and gold, nine pralines ===================
const B = { body: '#1f3566', lid: '#27447c', velvet: '#101c3d', ribbon: '#f3e3bd', edge: '#e9b552' };
const tray = [[82, 372], [718, 372], [754, 888], [46, 888]];
const inset = (q, dx, dt, db) => [[q[0][0] + dx, q[0][1] + dt], [q[1][0] - dx, q[1][1] + dt], [q[2][0] - dx, q[2][1] - db], [q[3][0] + dx, q[3][1] - db]];
function star(p, x, y, r, color = LIGHT) {
  p.fill(poly([[x, y - r], [x + r * 0.22, y - r * 0.22], [x + r, y], [x + r * 0.22, y + r * 0.22], [x, y + r], [x - r * 0.22, y + r * 0.22], [x - r, y], [x - r * 0.22, y - r * 0.22]], r / 3), color);
}
const gild = (p, q, w = 9) => line(p, poly(q, 60).concat([q[0]]), w, GOLD);

const squareTray = (p) => {
  seed(201);
  soft(p, 408, 938, 390, 50, 0.4);
  shape(p, poly([[46, 888], [754, 888], [750, 962], [50, 962]]), B.body, { rough: 2, size: 34 });
  line(p, [[62, 928], [400, 934], [738, 928]], 10, GOLD);
  shape(p, poly(tray), B.lid, { rough: 2, size: 36 });
  gild(p, inset(tray, 12, 10, 10), 7);
  shape(p, poly(inset(tray, 30, 24, 24)), B.velvet, { rough: 2, size: 40, light: false });
  for (const x of [301, 499]) line(p, [[x + (x < 400 ? 6 : -6), 402], [x + (x < 400 ? -5 : 5), 862]], 7, GOLD);
  for (const y of [554, 708]) line(p, [[84, y + 3], [400, y], [716, y + 3]], 7, GOLD);
};

const squareSpots = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => [400 + (c - 1) * (198 + r * 6), 480 + r * 153]));

function block(p, x, y, w, h, color, cut = 14, depth = 20) {
  const face = (d) => poly([[x - w + cut, y - h + d], [x + w - cut, y - h + d], [x + w, y - h + cut + d], [x + w, y + h - cut + d], [x + w - cut, y + h + d], [x - w + cut, y + h + d], [x - w, y + h - cut + d], [x - w, y - h + cut + d]], 24);
  soft(p, x + 6, y + depth + 8, w * 1.04, h, 0.45);
  shape(p, face(depth / 2), shade(color, -0.34), { rough: 1, size: 14, edges: false });
  shape(p, face(-depth / 2), color, { rough: 1, size: 16, angle: 0.5, tone: 0.12, edges: false });
  line(p, [[x - w + 8, y + h - depth / 2 - cut], [x - w + 8, y - h - depth / 2 + cut], [x - w + cut + 6, y - h - depth / 2 + 7], [x + w - cut - 8, y - h - depth / 2 + 7]], 5, shade(color, 0.3));
}
const nut = (p, x, y, r) => {
  shape(p, [[x, y - r * 1.15], [x + r * 0.9, y - r * 0.2], [x + r * 0.7, y + r * 0.8], [x - r * 0.7, y + r * 0.8], [x - r * 0.9, y - r * 0.2]], '#c98a49', { rough: 1, size: 9 });
  line(p, [[x - r * 0.4, y - r * 0.35], [x - r * 0.1, y - r * 0.75]], 5, '#f2cf9a');
};
const goldLeaf = (p, x, y, r) => {
  shape(p, poly([[x - r, y - r * 0.3], [x - r * 0.2, y - r * 0.7], [x + r * 0.9, y - r * 0.4], [x + r * 0.5, y + r * 0.2], [x + r * 0.8, y + r * 0.7], [x - r * 0.4, y + r * 0.5]], 12), GOLD, { rough: 4, size: 8 });
  crumbs(p, x, y, r * 1.6, r * 1.3, LIGHT, 9, 4);
};

const squareTreats = [
  (p, x, y) => { block(p, x, y, 62, 50, DARK); goldLeaf(p, x + 10, y - 16, 24); },
  (p, x, y) => { dome(p, x, y - 4, 62, 56, MILK); shine(p, x, y - 4, 56); nut(p, x, y - 14, 24); },
  (p, x, y) => { block(p, x, y, 58, 52, WHITE); for (const d of [-26, 0, 26]) line(p, [[x - 42, y + d + 6], [x + 40, y + d - 26]], 7, MILK); },
  (p, x, y) => {
    dome(p, x, y - 4, 56, 62, COCOA);
    shine(p, x, y - 4, 56, 0.4);
    shape(p, oval(x, y - 10, 19, 28, 14), '#3a1b12', { rough: 1, size: 8 });
    line(p, bezier([x - 3, y - 34], [x + 12, y - 16], [x - 14, y - 6], [x + 2, y + 16], 10), 5, '#c98a5a');
  },
  // The centre: a gilded star praline.
  (p, x, y) => { block(p, x, y, 60, 52, GOLD, 30); star(p, x, y - 10, 36, '#fff1c2'); },
  (p, x, y) => { dome(p, x, y - 4, 64, 55, DARK); drizzle(p, x, y - 8, 60, '#f0d9ab', 5); },
  (p, x, y) => { block(p, x, y, 62, 50, MILK); crumbs(p, x, y - 10, 58, 46, '#e0b26c', 75, 7); },
  (p, x, y) => { dome(p, x, y - 4, 62, 55, '#3e1d18'); shine(p, x, y - 4, 56); goldLeaf(p, x + 12, y - 16, 17); },
  (p, x, y) => {
    block(p, x, y, 56, 56, '#b98a4a', 24);
    shape(p, oval(x, y - 10, 34, 32, 16), '#8fae4e', { rough: 1.5, size: 10 });
    crumbs(p, x, y - 10, 28, 26, '#c3d27c', 16, 6);
  },
];

// The lid standing open on its hinge at the back.
const lidUp = [[96, 36], [704, 36], [718, 376], [82, 376]];
// A crescent drawn as one shape: the outer edge of one circle and the inner edge of another.
function crescent(x, y, r) {
  const [cx, cy, cr] = [x + r * 0.46, y - r * 0.26, r * 0.86];
  const d = Math.hypot(cx - x, cy - y);
  const towards = Math.atan2(cy - y, cx - x);
  // Where the two circles cross, seen from each centre.
  const outer = Math.acos((r * r + d * d - cr * cr) / (2 * r * d));
  const inner = Math.acos((cr * cr + d * d - r * r) / (2 * cr * d));
  const arc = (ax, ay, radius, from, to) => Array.from({ length: 29 }, (_, i) => [ax + Math.cos(from + ((to - from) * i) / 28) * radius, ay + Math.sin(from + ((to - from) * i) / 28) * radius]);
  const back = towards + Math.PI;
  return arc(x, y, r, towards + outer, towards + Math.PI * 2 - outer).concat(arc(cx, cy, cr, back + inner, back - inner).slice(1, -1));
}

const nightBox = {
  id: 'midnight',
  seed: 210,
  hinge: [318, 372],
  liningBase: 376,
  knot: [400, 588],
  crumb: ['#e9b552', '#6d3826'],
  tray: squareTray,
  spots: squareSpots,
  hit: [184, 146],
  size: 1.14,
  treats: squareTreats,
  liningArt: (p) => {
    seed(230);
    shape(p, poly(lidUp), B.body, { rough: 2, size: 38 });
    gild(p, [[110, 50], [690, 50], [703, 362], [97, 362]], 8);
    shape(p, poly([[128, 70], [672, 70], [682, 342], [118, 342]]), B.velvet, { rough: 2, size: 40, angle: 1.2, light: false });
    // A night sky in gold inside the lid.
    p.glow(400, 200, 190, '255,214,140', 0.3);
    shape(p, crescent(400, 196, 64), LIGHT, { rough: 0.6, size: 12, tone: 0.1, light: false });
    for (const [x, y, r] of [[196, 130, 20], [268, 262, 13], [306, 108, 10], [524, 118, 15], [604, 220, 22], [500, 282, 10], [172, 252, 9], [640, 118, 10], [466, 218, 8], [350, 290, 7]]) star(p, x, y, r);
    for (const x of [176, 624]) shape(p, oval(x, 374, 30, 9, 12), GOLD, { rough: 1, size: 8 });
  },
  lid: (p) => {
    seed(240);
    const top = [[78, 318], [722, 318], [756, 866], [44, 866]];
    shape(p, poly([[46, 882], [754, 882], [750, 962], [50, 962]]), shade(B.body, -0.2), { rough: 2, size: 34 });
    line(p, [[62, 936], [400, 942], [738, 936]], 10, GOLD);
    shape(p, poly([[44, 866], [756, 866], [755, 906], [45, 906]]), B.body, { rough: 2, size: 30 });
    shape(p, poly(top), B.lid, { rough: 2, size: 48, angle: 0.8 });
    gild(p, inset(top, 20, 18, 18), 10);
    gild(p, inset(top, 42, 38, 38), 4);
    for (const [x, y, r] of [[170, 420, 20], [240, 500, 10], [620, 414, 24], [560, 500, 9], [168, 760, 13], [642, 752, 18], [250, 800, 8], [560, 810, 11], [130, 590, 8], [672, 600, 9]]) star(p, x, y, r, '#f5cf7c');
    // Two sprigs of gold laurel.
    for (const d of [-1, 1]) {
      const stem = bezier([400 + d * 40, 800], [400 + d * 250, 790], [400 + d * 270, 640], [400 + d * 250, 520], 16);
      line(p, stem, 6, GOLD);
      for (let i = 2; i < 16; i += 3) for (const side of [-1, 1]) leaf(p, stem[i][0], stem[i][1], (d < 0 ? Math.PI : 0) - d * (i / 16) * 1.5 + side * 0.7, 42, '#c99b45');
    }
  },
  ribbon: () => ({
    ...bandPieces(
      {
        top: [[400, 318], [400, 596]],
        bottom: [[400, 580], [400, 866], [400, 958]],
        left: [[60, 596], [406, 592]],
        right: [[394, 592], [740, 596]],
      },
      [74, 70],
      B.ribbon,
      B.edge,
      250,
    ),
    ...bowPieces(400, 588, 1.35, B.ribbon, { edge: B.edge, tail: 1.2, seed: 260 }),
  }),
};

// =================== C. The sunny treat crate: tall, kraft and gingham, eight hand-dipped treats ===================
const C = { kraft: '#c9955a', dark: '#9c6b3c', paper: '#f7e9c8', gingham: '#e8842f', sage: '#7f9c6a' };
function gingham(p, clipTo, color, gap = 46) {
  p.clip(clipTo, () => {
    p.g.fillStyle = color;
    p.g.globalAlpha = 0.34;
    for (let x = 0; x < 800; x += gap * 2) p.g.fillRect(x, 0, gap, 1000);
    for (let y = 0; y < 1000; y += gap * 2) p.g.fillRect(0, y, 800, gap);
    p.g.globalAlpha = 1;
  });
}
const crate = [[122, 278], [678, 278], [712, 902], [88, 902]];

const crateTray = (p) => {
  seed(301);
  soft(p, 408, 950, 355, 46, 0.36);
  shape(p, poly([[88, 902], [712, 902], [704, 972], [96, 972]]), C.dark, { rough: 3, size: 30, angle: 0.03 });
  shape(p, poly(crate), C.kraft, { rough: 3, size: 34 });
  const inner = poly(inset(crate, 28, 26, 24));
  shape(p, inner, C.paper, { rough: 3, size: 34, tone: 0.07, light: false });
  gingham(p, inner, '#eca24c', 34);
  // Shredded paper for the treats to sit in.
  for (let i = 0; i < 430; i++) {
    const x = between(160, 640), y = between(328, 852);
    line(p, bezier([x, y], [x + between(-24, 24), y + between(-20, 20)], [x + between(-30, 30), y + between(-20, 20)], [x + between(-36, 36), y + between(-24, 24)], 8), between(3, 6), ['#f3d9a4', '#e8c07c', '#fbeecb', '#d9a866'][i % 4]);
  }
  for (const y of [938]) line(p, [[100, y], [400, y + 4], [700, y]], 5, shade(C.dark, -0.35));
};

const crateSpots = [0, 1, 2, 3].flatMap((r) => [0, 1].map((c) => [400 + (c ? 1 : -1) * (128 + r * 4), 374 + r * 144]));

function berry(p, x, y, dip) {
  const body = (s) => [[x, y + 74 * s], [x - 42 * s, y + 40 * s], [x - 62 * s, y - 14 * s], [x - 40 * s, y - 50 * s], [x, y - 40 * s], [x + 40 * s, y - 50 * s], [x + 62 * s, y - 14 * s], [x + 42 * s, y + 40 * s]];
  const turned = (pts) => pts.map(([a, b]) => [x + (a - x) * 0.82 - (b - y) * 0.57, y + (a - x) * 0.57 + (b - y) * 0.82]);
  soft(p, x + 6, y + 30, 76, 50, 0.3);
  const whole = turned(body(1.04));
  shape(p, whole, '#d23a3a', { rough: 1.5, size: 16 });
  p.clip(whole, () => {
    for (const [dx, dy] of [[-22, -26], [8, -30], [30, -16], [-38, -6], [-6, -8], [22, 4]]) p.fill(oval(...turned([[x + dx, y + dy]])[0], 3, 5, 7), LIGHT);
    shape(p, turned([[x - 80, y + 4], [x - 30, y + 16], [x + 4, y + 6], [x + 40, y + 20], [x + 80, y + 8], [x + 70, y + 100], [x - 70, y + 100]]), dip, { rough: 2, size: 14 });
  });
  for (const a of [-2.7, -2.0, -1.2, -0.45, 2.9]) leaf(p, ...turned([[x, y - 42]])[0], a + 0.6, 40, '#4f8a4a');
  shine(p, ...turned([[x, y + 26]])[0], 40, 0.4);
}

function orange(p, x, y) {
  soft(p, x + 6, y + 20, 74, 54, 0.3);
  const slice = oval(x, y, 72, 64, 28, 0.02);
  shape(p, slice, '#e8781f', { rough: 1.5, size: 16 });
  shape(p, oval(x, y, 60, 53, 26, 0.02), '#fbe0a8', { rough: 1, size: 12, light: false });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283;
    const at = (da, d) => [x + Math.cos(a + da) * 54 * d, y + Math.sin(a + da) * 47 * d];
    shape(p, [at(0, 0.14), at(-0.28, 0.9), at(0, 1), at(0.28, 0.9)], '#f6a12f', { rough: 0.5, size: 8, light: false });
  }
  p.clip(slice, () => shape(p, [[x - 10, y - 90], [x + 16, y - 20], [x - 4, y + 24], [x + 20, y + 90], [x + 100, y + 90], [x + 100, y - 90]], DARK, { rough: 2, size: 14 }));
  shine(p, x + 34, y, 34, 0.35);
}

const chunk = (p, x, y, pts, color) => {
  const at = pts.map(([a, b]) => [x + a, y + b]);
  soft(p, x + 6, y + 24, 76, 48, 0.3);
  shape(p, poly(move(at, 0, 10), 20), shade(color, -0.35), { rough: 3, size: 12, edges: false });
  shape(p, poly(at, 20), color, { rough: 3, size: 16, angle: 0.4, edges: false });
};

const crateTreats = [
  (p, x, y) => berry(p, x, y, DARK),
  // Bark, studded with fruit and pistachio.
  (p, x, y) => {
    chunk(p, x, y, [[-78, -30], [-22, -52], [36, -40], [76, -48], [66, 4], [80, 36], [14, 50], [-30, 34], [-70, 44]], '#6b3424');
    crumbs(p, x - 10, y - 4, 66, 40, '#c8324c', 11, 11);
    crumbs(p, x + 6, y, 66, 40, '#96b552', 14, 9);
  },
  (p, x, y) => orange(p, x, y),
  // A rocher.
  (p, x, y) => {
    dome(p, x, y - 4, 64, 58, MILK);
    crumbs(p, x, y - 8, 62, 54, '#c58a4c', 46, 11);
    shine(p, x, y - 4, 56, 0.3);
  },
  // A sweet twisted up in sage paper.
  (p, x, y) => {
    soft(p, x + 6, y + 20, 84, 36, 0.3);
    for (const d of [-1, 1]) shape(p, [[x + d * 40, y - 8], [x + d * 90, y - 40], [x + d * 82, y - 8], [x + d * 92, y + 30], [x + d * 40, y + 10]], '#a9c28e', { rough: 3, size: 12 });
    shape(p, oval(x, y, 54, 45, 22), C.sage, { rough: 1.5, size: 16, angle: 0.8 });
    for (const d of [-20, 8, 36]) line(p, [[x + d - 22, y + 36], [x + d + 2, y], [x + d + 4, y - 36]], 8, CREAM);
    shine(p, x, y, 48, 0.5);
  },
  (p, x, y) => berry(p, x, y, '#efdcb4'),
  // A white chocolate button with a pressed daisy.
  (p, x, y) => {
    dome(p, x, y - 2, 70, 58, WHITE);
    flower(p, x, y - 8, 36, '#fffaf0', '#f0a92f', 8);
    shine(p, x, y - 2, 60);
  },
  // Cinnamon-dusted square with an almond.
  (p, x, y) => {
    chunk(p, x, y - 6, [[-62, -44], [62, -48], [66, 40], [-60, 44]], COCOA);
    crumbs(p, x, y - 6, 60, 42, '#b46a3c', 70, 4);
    shape(p, [[x - 34, y + 6], [x - 8, y - 22], [x + 34, y - 30], [x + 18, y + 2]], '#dca86a', { rough: 1.5, size: 9 });
  },
];

function daisies(p, x, y) {
  for (const [a, len] of [[-2.5, 150], [-2.05, 120], [-0.9, 135], [-2.9, 105]]) {
    const tip = [x + Math.cos(a) * len, y + Math.sin(a) * len];
    line(p, bezier([x, y], [x + Math.cos(a) * len * 0.3, y + Math.sin(a) * len * 0.3 - 20], [tip[0], tip[1] + 30], tip, 14), 7, '#5f8a52');
    leaf(p, x + Math.cos(a) * len * 0.45, y + Math.sin(a) * len * 0.45 - 6, a + 0.9, 46);
    flower(p, ...tip, 32, '#fffaf0', '#f0a92f', 8);
  }
}

const sunnyCrate = {
  id: 'sunny',
  seed: 310,
  hinge: [262, 282],
  liningBase: 298,
  knot: [288, 590],
  crumb: ['#6b3424', '#d9a866'],
  tray: crateTray,
  spots: crateSpots,
  hit: [204, 136],
  size: 1.1,
  treats: crateTreats,
  // The lid slid back and leaning behind the crate.
  liningArt: (p) => {
    seed(330);
    const q = [[152, 48], [660, 24], [682, 292], [130, 300]];
    shape(p, poly(q), C.kraft, { rough: 3, size: 34 });
    const inner = poly([[178, 72], [636, 50], [654, 268], [158, 276]]);
    shape(p, inner, C.paper, { rough: 2, size: 30, tone: 0.07, light: false });
    gingham(p, inner, C.gingham, 34);
    // A plain card tucked inside the lid.
    soft(p, 412, 180, 150, 74, 0.2);
    shape(p, poly([[272, 98], [538, 86], [546, 234], [278, 244]]), '#fffaf0', { rough: 2, size: 24, tone: 0.04, light: false });
    flower(p, 408, 138, 26, '#f2a14a');
    for (const [y, w] of [[188, 100], [214, 68]]) line(p, [[410 - w, y + 3], [410, y - 3], [410 + w, y - 6]], 7, '#b9986c');
  },
  lid: (p) => {
    seed(340);
    const top = [[118, 262], [682, 262], [718, 882], [82, 882]];
    shape(p, poly([[90, 918], [710, 918], [704, 974], [96, 974]]), shade(C.dark, -0.15), { rough: 3, size: 30 });
    shape(p, poly([[82, 882], [718, 882], [716, 932], [84, 932]]), C.dark, { rough: 3, size: 26 });
    shape(p, poly(top), C.kraft, { rough: 3, size: 52, angle: 0.9 });
    // Kraft paper fibres and a stitched border.
    for (let i = 0; i < 160; i++) p.dab(between(140, 660), between(290, 860), between(8, 26), 3, between(0, 3.14), shade(C.kraft, rnd() > 0.5 ? 0.3 : -0.3), 0.6);
    const b = inset(top, 30, 28, 28);
    b.forEach(([ax, ay], i) => {
      const [bx, by] = b[(i + 1) % 4];
      const n = Math.round(Math.hypot(bx - ax, by - ay) / 40);
      for (let j = 0; j < n; j++) line(p, [[ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n], [ax + ((bx - ax) * (j + 0.55)) / n, ay + ((by - ay) * (j + 0.55)) / n]], 6, CREAM);
    });
  },
  // A broad gingham ribbon, tied off-centre like a picnic parcel, with daisies and a blank tag.
  ribbon: () => ({
    ...bandPieces(
      {
        top: [[292, 262], [288, 598]],
        bottom: [[289, 582], [282, 882], [281, 966]],
        left: [[98, 596], [294, 590]],
        right: [[282, 590], [400, 590], [702, 596]],
      },
      [84, 80],
      '#f4a13f',
      '#fff0cf',
      350,
      '#fff0cf',
    ),
    flowers: (p) => {
      seed(355);
      daisies(p, 312, 580);
    },
    ...bowPieces(288, 590, 1.12, '#f4a13f', { edge: '#fff0cf', tail: 1.3, seed: 360 }),
    tag: (p) => {
      seed(370);
      line(p, bezier([306, 600], [400, 640], [450, 660], [500, 700], 14), 4, CREAM);
      soft(p, 560, 742, 84, 50, 0.25);
      shape(p, poly([[484, 704], [514, 676], [636, 712], [616, 790], [488, 752]], 24), '#fffaf0', { rough: 1.5, size: 18, tone: 0.04, light: false });
      p.fill(oval(510, 712, 8, 8, 10), C.dark);
      flower(p, 578, 735, 22, '#f2a14a');
    },
  }),
};

// What is left where a chocolate was, painted about the middle of the stage.
export function leftovers(p, [dark, pale]) {
  seed(401);
  for (let i = 0; i < 22; i++) {
    const r = between(3, i < 6 ? 11 : 7);
    p.fill(oval(400 + between(-52, 52), 500 + between(-30, 34), r, r * between(0.6, 0.9), 7, 0.35), i % 3 ? dark : pale, 0.95);
  }
}

export const boxes = [blossomBox, nightBox, sunnyCrate];
