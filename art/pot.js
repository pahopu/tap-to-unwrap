// The third way to give the flowers: still in bud, in a blue and white porcelain pot from Bát Tràng, with
// a can to water them. The message comes up on the pot, so its belly is left plain.
import { between, oval, seed } from './brush.js';
import { CREAM, GOLD, GREEN, LIGHT, bit, coat, curve, leaf, line, petal, soft } from './flowers.js';
import { shade } from './paint.js';

const COBALT = '#2f5796', PALE = '#a9c0e2', GLAZE = '#f4f2e8', CLAY = '#d8643f';
const UP = -Math.PI / 2;

// Everything lies on an 800 × 1200 stage: flowers above, the pot below.
export const STAGE = [800, 1200];
export const SOIL = 590;

// Where each flower is when it is out, from the back to the front: across, down, size, turn, which view of
// it, and which of the chosen flowers it is when there are two of them and when there are three.
const SLOTS = [
  [404, 104, 1, 0, 'open', 0, 0], [232, 158, 0.94, -0.2, 'aside', 1, 1], [574, 150, 0.98, 0.2, 'open', 1, 2],
  [104, 290, 0.92, -0.35, 'open', 0, 2], [698, 290, 0.92, 0.35, 'aside', 0, 1],
  [312, 306, 1.02, -0.1, 'open', 1, 2], [500, 306, 1, 0.1, 'aside', 0, 0],
  [196, 440, 0.94, -0.2, 'aside', 1, 0], [606, 438, 0.96, 0.2, 'open', 1, 1], [402, 462, 1.02, 0, 'open', 0, 1],
];
// Each with its stem: where it leaves the soil, how long it is and how it leans, and how much of it is up
// before it has had any water.
export const PLANTS = SLOTS.map(([x, y, size, turn, view, two, three], i) => {
  const foot = Math.round(400 + (x - 400) * 0.68), ground = SOIL + 4 + i;
  const length = Math.round(Math.hypot(x - foot, ground - y));
  return { x: foot, y: ground, length, lean: Number(Math.atan2(x - foot, ground - y).toFixed(3)), young: Math.round(length * 0.18 + 62 + (i % 3) * 14), size, turn, view, two, three };
});

// One stem with its leaves, its top at the middle of the picture's top. Each plant shows as much of it as
// is out of the soil.
export const STEM = [220, 560];
export function stem(p) {
  seed(263);
  p.stroke(curve([110, 4], [104, 180], [118, 380], [110, 556], 20), '#5f8f4c', 15, { taper: 0.06, vary: 0.1 });
  for (const [y, a, len, color] of [[196, -0.55, 104, GREEN], [272, -2.6, 108, '#3c6a42'], [384, -0.6, 104, '#3c6a42'], [470, -2.55, 104, GREEN]]) leaf(p, 110, y, a, len, color);
}

const poly = (corners, step = 40) =>
  corners.flatMap(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length];
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / step));
    return Array.from({ length: n }, (_, j) => [ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
  });

export const layers = {
  body(p) {
    seed(251);
    soft(p, 404, 1164, 268, 26, 0.34);
    const side = [...curve([84, 600], [84, 800], [112, 1020], [190, 1158], 16), ...curve([190, 1158], [320, 1182], [480, 1182], [610, 1158], 10).slice(1), ...curve([610, 1158], [688, 1020], [716, 800], [716, 600], 16).slice(1)];
    const edge = coat(p, side, GLAZE, { size: 54, tone: 0.035, light: false });
    p.clip(edge, () => {
      for (let i = 0; i < 20; i++) { const t = between(0, 1); p.dab(716 - t * t * 92 + between(-16, 8), 690 + t * 450, between(100, 160), 26, 1.62 + t * 0.35, '#d6d6ce', 0.5); }
      // Big lotus petals round the foot, as on old Bát Tràng ware.
      for (let i = -3; i <= 3; i++) {
        petal(p, 400 + i * 80, 1190, UP + i * 0.05, 80, 34, COBALT, { full: 0.45 });
        petal(p, 400 + i * 80, 1190, UP + i * 0.05, 52, 18, PALE, { full: 0.45 });
      }
      line(p, curve([110, 1086], [280, 1112], [520, 1112], [690, 1086]), 9, COBALT);
      line(p, curve([78, 690], [280, 722], [520, 722], [722, 690]), 9, COBALT);
    });
    coat(p, oval(400, 594, 340, 50, 30, 0.01), GLAZE, { size: 34, tone: 0.05, light: false, angle: 0.1 });
    coat(p, [...curve([60, 594], [70, 664], [730, 664], [740, 594], 18), ...curve([734, 638], [700, 692], [100, 692], [66, 638], 18)], COBALT, { size: 26, angle: 0.05 });
    line(p, curve([86, 646], [240, 682], [560, 682], [714, 646]), 7, PALE);
    coat(p, oval(400, 592, 306, 36, 26, 0.02), '#5b3a2b', { size: 28, angle: 0.1 });
  },
  // Leaves in front of the stems, where they come out of the soil.
  leaves(p) {
    seed(269);
    for (const [x, a, len] of [[122, -2.55, 92], [188, -1.95, 96], [300, -2.2, 84], [366, -1.3, 78], [458, -1.85, 80], [520, -0.95, 88], [618, -1.2, 96], [680, -0.6, 90]]) leaf(p, x, SOIL + 18, a, len, a < UP ? GREEN : '#3c6a42');
  },
};

// The can, its spout to the left. It is painted upright and tipped on the page.
export const CAN = [470, 400];
export function can(p) {
  seed(271);
  p.stroke(curve([196, 112], [230, -20], [396, 0], [388, 250], 22), shade(CLAY, -0.26), 25, { taper: 0.05, vary: 0.05 });
  coat(p, poly([[196, 292], [92, 128], [70, 142], [56, 120], [110, 84], [124, 104], [218, 214]]), shade(CLAY, -0.1), { size: 24 });
  bit(p, poly([[40, 128], [100, 66], [118, 86], [60, 150]], 24), GOLD, { size: 16 });
  coat(p, poly([[186, 130], [390, 130], [412, 366], [300, 378], [170, 366]]), CLAY, { size: 38 });
  bit(p, oval(288, 130, 102, 21, 20, 0.02), shade(CLAY, -0.46), { size: 18 });
  line(p, curve([186, 134], [230, 160], [346, 160], [390, 134]), 9, shade(CLAY, 0.34));
  line(p, curve([178, 318], [240, 334], [350, 334], [406, 318]), 9, LIGHT);
  for (let i = 0; i < 5; i++) { const a = i * 1.257 - 0.3; bit(p, oval(292 + Math.cos(a) * 24, 236 + Math.sin(a) * 24, 20, 20, 12), CREAM, { size: 12 }); }
  p.fill(oval(292, 236, 12, 12, 9), GOLD);
}
// Where the can waits, its size and its tilt there, and where on its picture the water leaves it.
export const PLACE = { at: [418, 176], scale: 0.8, tilt: -0.16, spout: [70, 112] };
