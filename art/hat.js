// The other way to give the bunch: under a conical hat (nón lá), which is lifted off and turned to show
// its inside, where a poem hat from Huế keeps its poem. The bunch is the one in art/bouquet.js.
import { between, oval, ribbon, seed } from './brush.js';
import { bit, coat, curve, line, petal, soft } from './flowers.js';
import { shade } from './paint.js';

const PALM = '#e9cd8d', PALE = '#fbeabb', RIB = '#a9793a', SILK = '#a868c4';
const TAU = Math.PI * 2;
const arc = (x, y, rx, ry, from, to, n = 24) =>
  Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });

// ---------- shut, and being lifted: the hat on its own 700 × 480, its brim about (350, 360) ----------
export const HAT = [700, 480];
const TIP = [350, 34], BRIM = [350, 356, 330, 72];
export const hat = {
  // Seen a little from above, with its shadow on what is under it.
  cone(p) {
    seed(281);
    const [x, y, rx, ry] = BRIM, top = TIP[1];
    p.fill(arc(x + 2, y + 16, rx - 26, ry + 2, 0, Math.PI), '#14060c', 0.34);
    const rim = arc(x, y, rx, ry, 0, Math.PI, 20);
    const edge = coat(p, [[x - 9, top + 6], [x + 9, top + 6], [x + rx * 0.52, (top + y) / 2 + 6], ...rim, [x - rx * 0.52, (top + y) / 2 + 6]], PALM, { size: 46, tone: 0.1, angle: 1.57, edges: false });
    p.clip(edge, () => {
      // Palm leaves run from the point to the brim; the far side turns from the light.
      for (let i = 0; i < 15; i++) {
        const a = Math.PI * (0.04 + (i / 14) * 0.92);
        line(p, [[x, top + 20], [x + Math.cos(a) * rx * 0.5, (top + y) / 2 + Math.sin(a) * ry * 0.5], [x + Math.cos(a) * rx, y + Math.sin(a) * ry]], i % 2 ? 9 : 14, i % 2 ? PALE : shade(PALM, i < 6 ? -0.2 : -0.08));
      }
      for (const t of [0.24, 0.44, 0.63, 0.82]) line(p, arc(x, top + (y - top) * t, rx * t, ry * t, 0, Math.PI, 14), 6, RIB);
    });
    line(p, rim.map(([a, b]) => [a, b - 8]), 15, shade(RIB, -0.05));
    bit(p, [[x - 15, top + 24], [x, top - 14], [x + 15, top + 24], [x, top + 32]], SILK, { size: 12 });
  },
  // Its dark inside, which shows as it goes up.
  under(p) {
    seed(283);
    const [x, y, rx] = BRIM, ry = 92;
    coat(p, oval(x, y, rx, ry, 32, 0.006), '#9c6c35', { size: 34, tone: 0.1, angle: 0.1, light: false });
    for (const t of [0.4, 0.7]) line(p, [...oval(x, y - 12 * (1 - t), rx * t, ry * t, 28, 0.01)], 6, shade(RIB, -0.35));
    line(p, [...oval(x, y, rx - 5, ry - 5, 34, 0.005), [x + rx - 5, y]], 15, shade(PALM, -0.12));
  },
};

// ---------- turned to the reader: 800 × 1000 with its strap; the opening is an oval about (400, 474) ----------
export const TURNED = [800, 1000];
export const OPENING = [400, 474, 370, 288];
export const turned = {
  // The strap hangs in one loop from both sides, behind whatever is below the hat.
  strap(p) {
    seed(307);
    const strap = curve([66, 540], [44, 1060], [756, 1060], [734, 540], 34);
    p.fill(ribbon(strap.map(([x, y]) => [x + 5, y + 9]), 30, { taper: 0, vary: 0.02 }), '#14060c', 0.25);
    p.fill(ribbon(strap, 30, { taper: 0, vary: 0.02 }), SILK);
    line(p, strap.map(([x, y]) => [x - 5, y - 5]), 6, shade(SILK, 0.35));
  },
  inside(p) {
    seed(293);
    const [X, Y, RX, RY] = OPENING, top = 24;
    soft(p, X + 4, Y + 16, RX, RY, 0.28);
    // The outside of the cone rises behind the opening to its point: this is what makes it a hat.
    const side = 0.5;
    const back = arc(X, Y, RX, RY, -side, side - Math.PI, 20);
    const cone = coat(p, [[X - 12, top + 8], [X + 12, top + 8], ...back], shade(PALM, -0.1), { size: 46, tone: 0.1, angle: 1.57, light: false });
    p.clip(cone, () => {
      for (let i = 0; i < 15; i++) {
        const a = -side - ((Math.PI - 2 * side) * i) / 14;
        line(p, [[X, top + 16], [X + Math.cos(a) * RX * 0.5, (top + Y + Math.sin(a) * RY) / 2], [X + Math.cos(a) * RX, Y + Math.sin(a) * RY]], i % 2 ? 8 : 13, i % 2 ? PALE : shade(PALM, -0.3));
      }
      for (const t of [0.36, 0.7]) line(p, arc(X, top + (Y - top) * t, RX * t, RY * t, -side, side - Math.PI, 14), 6, RIB);
    });
    bit(p, [[X - 15, top + 22], [X, top - 14], [X + 15, top + 22], [X, top + 30]], SILK, { size: 12 });

    // The inside. Its leaves and hoops run up to the point, which lies high in the opening, not at its
    // middle as on a plate.
    const deep = [X, Y - 96];
    const at = (a, t) => [deep[0] + (X + Math.cos(a) * RX - deep[0]) * t, deep[1] + (Y + Math.sin(a) * RY - deep[1]) * t];
    const hoop = (t) => Array.from({ length: 41 }, (_, i) => at((i / 40) * TAU, t));
    const edge = coat(p, oval(X, Y, RX, RY, 44, 0.004), PALM, { size: 52, tone: 0.06, light: false });
    p.clip(edge, () => {
      coat(p, hoop(0.84), '#fff0c8', { size: 50, tone: 0.03, light: false, edges: false });
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * TAU + 0.05;
        if (i % 2) line(p, [at(a, 0.1), at(a, 0.45), at(a, 0.84)], 4, '#f8e6b6');
        line(p, [at(a, 0.83), at(a, 0.92), at(a, 1.02)], i % 2 ? 7 : 9, i % 2 ? PALE : shade(PALM, -0.1));
      }
      for (const t of [0.24, 0.44, 0.64]) line(p, hoop(t), 6, '#edd190');
      line(p, hoop(0.84), 8, '#c79a55');
    });
    poem(p);
    p.fill(ribbon(arc(X, Y, RX - 5, RY - 5, 0, TAU + 0.12, 62), 20, { taper: 0, vary: 0.05 }), RIB);
    line(p, arc(X, Y, RX - 9, RY - 9, 2.2, 5.2, 40), 5, shade(PALM, 0.1));
    for (const x of [66, 734]) bit(p, oval(x, 540, 22, 20, 12), shade(SILK, -0.25), { size: 12 });
  },
};

// The cut papers between the leaves of a poem hat, which show when it is held to the light: the long
// bridge over the river at the top, and a spray of bamboo either side.
function poem(p) {
  const SHADE = '#cfa45f';
  const y = 272;
  line(p, [[262, y], [400, y - 3], [538, y]], 6, SHADE);
  for (let i = 0; i < 5; i++) line(p, arc(284 + i * 58, y - 1, 27, 24, Math.PI, TAU, 10), 6, SHADE);
  for (const d of [-1, 1]) {
    const x = 400 + d * 282;
    line(p, curve([x - d * 6, 540], [x - d * 2, 490], [x - d * 4, 440], [x - d * 22, 390], 8), 5, SHADE);
    for (const [dy, a, len] of [[510, -1.0, 56], [486, -2.2, 50], [452, -0.9, 54], [432, -2.2, 46], [400, -1.35, 50]]) petal(p, x - d * 5, dy, d > 0 ? Math.PI - a : a, len * between(0.9, 1.1), 8, SHADE, { full: 0.4, size: 10 });
  }
}

// ---------- where it all goes, shut: an 800 × 1000 stage ----------
export const STAGE = [800, 1000];
// The bunch: its size and where its knot is. The hat: where its picture's corner is, and its tilt.
export const PLACE = { scale: 0.9, knot: [404, 796], at: [44, 74], tilt: -0.13 };
// Shut, each flower that would stand up through the hat is pressed down and in until the hat covers it.
// From its place in the bunch: across and down.
export const pressed = ([x, y, size, , view]) => {
  const reach = (view === 'bud' ? 60 : 110) * size;
  const low = Math.max(y, 268 + y * 0.24);
  const room = Math.max(40, (low - 20) * 0.98 - reach);
  const dx = x - 400;
  return [Math.round(low < 372 && Math.abs(dx) > room ? Math.sign(dx) * (room - Math.abs(dx)) : 0), Math.round(low - y)];
};

// The bunch's knot, in the silk of the strap. Painted on the bunch's own 800 × 960.
export function tie(p) {
  seed(211);
  const x = 402, y = 712;
  soft(p, x, y, 66, 26, 0.24);
  bit(p, [...curve([x - 62, y - 32], [x - 24, y - 20], [x + 24, y - 20], [x + 62, y - 32], 8), ...curve([x + 64, y + 16], [x + 26, y + 32], [x - 26, y + 32], [x - 64, y + 16], 8)], SILK, { size: 22, angle: 0.06 });
  for (const row of [-14, 4]) line(p, curve([x - 60, y + row - 2], [x - 24, y + row + 10], [x + 24, y + row + 10], [x + 60, y + row - 2], 8), 6, shade(SILK, -0.34));
  for (const [end, far] of [[-40, 84], [46, 74]]) line(p, curve([x, y + 4], [x + end * 0.2, y + 30], [x + end, y + 40], [x + end, y + far], 8), 15, SILK);
  bit(p, oval(x, y, 21, 19, 11), shade(SILK, -0.14), { size: 12 });
}
