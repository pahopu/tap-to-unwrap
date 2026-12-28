// The Tet lucky envelope, painted as separate layers so it can open.
import { between, bezier, oval, seed } from './brush.js';
import { HINGE, SEAL_Y } from './envelope-layout.js';

const RED = '#c92f34', DEEP = '#8c1f2e', GOLD = '#e9b552', LIGHT = '#ffe09a';
// The envelope is composed in these units, then drawn a little larger.
export const SCALE = 1.14;
export const L = 190, R = 610, TOP = 330, BOTTOM = 905;

export const line = (p, pts, w = 7, color = GOLD) => p.stroke(pts, color, w, { taper: 0.35, vary: 0.2 });

export function enlarged(p, draw) {
  p.g.save();
  p.g.translate(400, BOTTOM);
  p.g.scale(SCALE, SCALE);
  p.g.translate(-400, -BOTTOM);
  draw();
  p.g.restore();
}

function corner(p, x, y, dx, dy) {
  line(p, [[x, y + dy * 62], [x, y], [x + dx * 62, y]], 8);
  line(p, bezier([x + dx * 16, y + dy * 46], [x + dx * 14, y + dy * 16], [x + dx * 46, y + dy * 10], [x + dx * 40, y + dy * 34], 12), 6);
  p.fill(oval(x + dx * 24, y + dy * 24, 6, 6, 8), LIGHT);
}

function blossom(p, x, y, r, turn) {
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * 6.283;
    p.painted(oval(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, r * 0.52, 12, 0.08), i % 2 ? '#f7a8ba' : '#f28ba4', { rough: 1, size: 9, tone: 0.1, light: false });
  }
  p.fill(oval(x, y, r * 0.3, r * 0.3, 9), '#c9486a', 0.8);
  for (let i = 0; i < 6; i++) {
    const a = turn + i * 1.05;
    p.fill(oval(x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.36, r * 0.09, r * 0.09, 8), LIGHT);
  }
}

// What stands behind: the floor shadow and a peach branch, the flower of a northern Tet.
export function base(p) {
  seed(68);
  p.fill(oval(410, 922, 250, 24, 22, 0.1), '#000000', 0.3);
  const branch = (pts, w) => p.stroke(pts, '#5a3330', w, { taper: 0.7, vary: 0.25 });
  branch(bezier([790, 900], [690, 760], [700, 560], [612, 430], 26), 24);
  branch(bezier([694, 690], [760, 620], [736, 540], [772, 486], 16), 13);
  branch(bezier([652, 520], [690, 430], [650, 370], [682, 300], 16), 11);
  branch(bezier([10, 846], [110, 850], [120, 760], [186, 732], 18), 14);
  for (const [x, y, r] of [[668, 604, 46], [762, 494, 34], [672, 424, 38], [690, 296, 30], [722, 770, 40], [132, 800, 42], [70, 846, 28]]) blossom(p, x, y, r, between(0, 6));
  for (const [x, y, r] of [[636, 388, 15], [744, 444, 13], [662, 258, 11], [160, 724, 15], [668, 540, 12]]) {
    p.painted(oval(x, y, r, r * 1.15, 10), '#e96f8f', { rough: 1, size: 7, light: false });
    line(p, [[x - r, y + r * 0.6], [x, y + r * 1.1], [x + r, y + r * 0.5]], 5, '#5d7a45');
  }
}

// The inside, seen once the flap is up.
export function back(p) {
  seed(71);
  enlarged(p, () => p.painted([[L, TOP], [R, TOP - 6], [R + 6, BOTTOM - 6], [L - 4, BOTTOM]], DEEP, { rough: 3, size: 40 }));
}

// The front pocket. Its lip stays under the shut flap, so it only shows once the flap lifts.
export function pocket(p) {
  seed(73);
  enlarged(p, () => {
    const lip = bezier([L, TOP + 66], [290, TOP + 140], [320, TOP + 192], [400, TOP + 192], 12).concat(bezier([400, TOP + 192], [480, TOP + 192], [512, TOP + 134], [R, TOP + 60], 12).slice(1));
    p.painted([...lip, [R + 6, BOTTOM - 6], [L - 4, BOTTOM]], RED, { rough: 3, size: 44 });
    line(p, lip.map(([x, y], i) => [x + (i === 0 ? 10 : i === lip.length - 1 ? -10 : 0), y + 20]), 7);
    corner(p, L + 30, BOTTOM - 30, 1, -1);
    corner(p, R - 26, BOTTOM - 34, -1, -1);
    for (const [x, y, r] of [[352, 770, 26], [412, 735, 36], [462, 786, 22]]) {
      for (let i = 0; i < 5; i++) {
        const a = -1.57 + (i / 5) * 6.283;
        p.painted(oval(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.46, r * 0.46, 10), GOLD, { rough: 1, size: 8, light: false });
      }
      p.fill(oval(x, y, r * 0.3, r * 0.3, 9), DEEP);
    }
    line(p, bezier([250, 840], [330, 800], [430, 860], [548, 792], 24), 6);
  });
}

export function flap(p) {
  seed(79);
  enlarged(p, () => {
    const shape = [[L, TOP], [R, TOP - 6], [R + 2, TOP + 96], [500, TOP + 188], [400, TOP + 212], [300, TOP + 190], [L - 1, TOP + 102]];
    p.fill(shape.map(([x, y]) => [x, y + 16]), '#4d0c1c', 0.45);
    p.painted(shape, '#d83b3a', { rough: 3, size: 34, angle: 0.3 });
    line(p, [[L + 8, TOP + 92], [300, TOP + 174], [400, TOP + 195], [500, TOP + 172], [R - 8, TOP + 86]], 7);
    corner(p, L + 28, TOP + 26, 1, 1);
    corner(p, R - 28, TOP + 20, -1, 1);
  });
}

// The same flap standing open, showing its gold-flecked lining.
export function lining(p) {
  seed(83);
  enlarged(p, () => {
    const shape = [[L, TOP + 6], [L + 14, TOP - 74], [300, TOP - 160], [400, TOP - 200], [500, TOP - 164], [R - 14, TOP - 80], [R, TOP]];
    p.painted(shape, '#a5263a', { rough: 3, size: 34, angle: 1.2 });
    for (let i = 0; i < 46; i++) p.fill(oval(between(250, 550), between(TOP - 150, TOP - 10), between(2, 5), between(2, 5), 7, 0.3), GOLD, 0.8);
    line(p, [[L + 16, TOP - 6], [L + 30, TOP - 68], [308, TOP - 146], [400, TOP - 180], [492, TOP - 150], [R - 30, TOP - 74], [R - 16, TOP - 8]], 7);
  });
}

export const seal = (p, animal) => animal(p, 400, SEAL_Y, 92 * SCALE);

// One loose petal, on its own small canvas.
export function petal(p) {
  seed(89);
  p.painted(oval(32, 24, 28, 17, 10, 0.12), '#f7a8ba', { rough: 1, size: 9, light: false });
  p.fill(oval(18, 24, 9, 6, 8), '#e96f8f', 0.7);
}

export { HINGE };
