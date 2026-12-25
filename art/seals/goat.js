// The zodiac seal for Đinh Mùi 2027, the year of the goat.
// Next year: paint the new animal in a file beside this one, with the same shape of function.
import { bezier, oval, seed } from '../brush.js';
import { INK } from '../paint.js';

export function goat(p, x, y, r) {
  const GOLD = '#e9b552', LIGHT = '#ffe09a', DEEP = '#8c1f2e', CREAM = '#fbf1da';
  const line = (pts, w, color) => p.stroke(pts, color, w, { taper: 0.35, vary: 0.2 });
  const s = r / 100;
  const at = (a, b) => [x + a * s, y + b * s];
  seed(27);
  p.painted(oval(x, y, r, r, 26, 0.03), GOLD, { rough: 2, size: 18 });
  p.painted(oval(x, y, r * 0.82, r * 0.82, 24, 0.02), DEEP, { rough: 1.5, size: 18, tone: 0.1 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 6.283;
    p.fill(oval(x + Math.cos(a) * r * 0.91, y + Math.sin(a) * r * 0.91, r * 0.035, r * 0.035, 8), DEEP);
  }
  // Curled horns, then ears and face.
  for (const d of [-1, 1]) {
    p.stroke(bezier(at(d * 12, -28), at(d * 30, -84), at(d * 82, -56), at(d * 62, -14), 20), LIGHT, 17 * s, { taper: 0.75, vary: 0.1 });
    for (const [a, b, c, e] of [[24, -50, 34, -40], [41, -57, 46, -43], [57, -48, 52, -37]]) line([at(d * a, b), at(d * c, e)], 4 * s, '#c8903a');
    p.painted([at(d * 24, -12), at(d * 66, 2), at(d * 58, 18), at(d * 26, 12)], '#f4d9ae', { rough: 1, size: 10, light: false });
  }
  p.painted([at(-32, -26), at(0, -36), at(32, -26), at(30, 8), at(17, 46), at(0, 53), at(-17, 46), at(-30, 8)], CREAM, { rough: 2, size: 14, tone: 0.07 });
  for (const d of [-1, 1]) {
    p.fill(oval(...at(d * 15, -4), 6 * s, 8 * s, 10), INK);
    p.fill(oval(...at(d * 13, -7), 2.4 * s, 2.4 * s, 8), '#fff');
    p.fill(oval(...at(d * 22, 16), 9 * s, 6 * s, 10), '#f2857f', 0.55);
  }
  p.fill(oval(...at(0, 29), 13 * s, 9 * s, 12), '#f2a9a0');
  line([at(-8, 39), at(0, 43), at(8, 39)], 3.5 * s, '#8a4a3a');
  p.painted([at(-10, 52), at(10, 52), at(1, 76)], '#f4e7cc', { rough: 1.5, size: 8, light: false });
  line(bezier(at(-6, -33), at(-4, -48), at(8, -46), at(6, -34), 10), 6 * s, CREAM);
}
