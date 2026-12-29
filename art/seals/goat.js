// The zodiac seal for Đinh Mùi 2027, the year of the goat: a round-faced kid.
// Next year: paint the new animal in a file beside this one, with the same shape of function.
import { bezier, oval, seed } from '../brush.js';
import { INK } from '../paint.js';

// `small` is for the picture of the envelope on the create page, where the seal is some 20px across:
// no studs, a wider red field and a larger kid.
export function goat(p, x, y, r, { small = false } = {}) {
  const GOLD = '#e9b552', LIGHT = '#ffe09a', DEEP = '#8c1f2e', CREAM = '#fbf1da';
  const HORN = '#c97c38', BEARD = '#f0cf98', SHADOW = '#3f0815', MOUTH = '#8a4a3a';
  // Drawn in units of which the seal's radius is 100.
  const s = (r / 100) * (small ? 1.14 : 1);
  const field = small ? 0.94 : 0.82;
  const at = (a, b) => [x + a * s, y + b * s];
  const map = (pts, d = 1) => pts.map(([a, b]) => at(a * d, b));
  const shape = (pts, color, opt) => p.painted(map(pts), color, { rough: 0.8, size: 12, tone: 0.09, light: false, ...opt });
  // Short and soft: the same shape, a little lower.
  const drop = (pts, d = 5) => p.fill(map(pts).map(([a, b]) => [a + d * 0.3 * s, b + d * s]), SHADOW, 0.42);
  const dot = (a, b, rx, ry, color, alpha = 1) => p.fill(oval(...at(a, b), rx * s, ry * s, 14, 0.02), color, alpha);
  const line = (pts, w, color, taper = 0.45) => p.stroke(map(pts), color, w * s, { taper, vary: 0.1 });
  const mirror = (pts, d) => pts.map(([a, b]) => [a * d, b]);

  seed(27);
  p.painted(oval(x, y, r, r, 26, 0.03), GOLD, { rough: 2, size: 18 });
  p.painted(oval(x, y, r * field, r * field, 24, 0.02), DEEP, { rough: 1.5, size: 18, tone: 0.1 });
  for (let i = 0; !small && i < 18; i++) {
    const a = (i / 18) * 6.283;
    p.fill(oval(x + Math.cos(a) * r * 0.91, y + Math.sin(a) * r * 0.91, r * 0.035, r * 0.035, 8), DEEP);
  }

  const horn = [[9, -32], [10, -53], [19, -67], [31, -72], [43, -66], [50, -52], [43, -56], [37, -53], [35, -44], [35, -30]];
  const ear = [[34, -22], [52, -23], [68, -10], [76, 8], [74, 19], [63, 20], [48, 10], [36, 0]];
  const head = [[0, -40], [24, -37], [40, -22], [42, -2], [47, 18], [40, 34], [25, 45], [12, 50], [0, 52], [-12, 50], [-25, 45], [-40, 34], [-47, 18], [-42, -2], [-40, -22], [-24, -37]];
  // It starts well inside the chin, so it cannot float.
  const beard = [[-20, 38], [20, 38], [15, 56], [9, 66], [4, 80], [-2, 71], [-10, 76], [-12, 62], [-18, 52]];

  for (const d of [-1, 1]) {
    drop(mirror(horn, d), 4);
    shape(mirror(horn, d), HORN, { rough: 0.5 });
    line(mirror([[17, -46], [20, -60], [30, -66], [39, -63]], d), 5, LIGHT, 0.85);
  }
  for (const d of [-1, 1]) {
    drop(mirror(ear, d));
    shape(mirror(ear, d), '#f0d3a4');
    shape(mirror([[44, -14], [58, -12], [68, 3], [69, 13], [59, 11], [47, 1]], d), '#f2a29c', { rough: 0.5 });
  }
  drop(beard);
  drop(head);
  shape(beard, BEARD, { rough: 0.5, size: 9 });
  shape(head, CREAM, { rough: 1.2, size: 16, tone: 0.06 });
  // The tuft.
  shape([[-13, -36], [-12, -49], [-5, -44], [0, -58], [6, -45], [14, -50], [12, -37], [0, -33]], CREAM, { rough: 0.4, size: 9 });
  line(bezier([-7, -35], [-4, -28], [1, -28], [3, -33], 8), 3.6, '#d9bd8c');

  dot(0, 29, 24, 17, '#ffdcc6');
  for (const d of [-1, 1]) {
    dot(d * 21, -1, 9.5, 11.5, INK);
    dot(d * 21 + 3, -5.5, 3.6, 4, '#fff');
    dot(d * 21 - 3, 5, 1.6, 1.6, '#fff', 0.85);
    dot(d * 33, 19, 9, 6, '#f2857f', 0.55);
  }
  shape([[-10, 19], [0, 17], [10, 19], [6, 27], [0, 31], [-6, 27]], '#d9737a', { rough: 0.3 });
  line([[0, 30], [0, 37]], 3.6, MOUTH, 0);
  for (const d of [-1, 1]) line(bezier([0, 37], [d * 2, 44], [d * 10, 44], [d * 13, 37], 8), 3.6, MOUTH);
}
