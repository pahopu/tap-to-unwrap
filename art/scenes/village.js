// A village under snow: a church, a few crooked cottages and one window where the lamp is on.
import { between, bezier, oval, rnd, seed } from '../brush.js';
import { INK, shade } from '../paint.js';

function pine(p, x, y, s, color = '#2c5a58') {
  p.shadow(x + 16 * s, y + 4, 56 * s, 12 * s);
  p.stroke([[x, y], [x + 1, y - 40 * s]], '#3c2a30', 14 * s);
  for (const [dy, w, h] of [[24, 66, 80], [68, 52, 72], [112, 37, 68]]) {
    const base = y - dy * s;
    p.painted([[x - w * s, base + between(-6, 6)], [x - w * 0.3 * s, base - h * 0.55 * s], [x + between(-5, 5), base - h * s], [x + w * 0.36 * s, base - h * 0.5 * s], [x + w * s, base + between(-6, 8)], [x, base + 12 * s]], color, { rough: 5, size: 18, angle: 1.1 });
    p.snow([[x - w * 0.52 * s, base - h * 0.3 * s], [x - w * 0.14 * s, base - h * 0.72 * s], [x, base - h * s], [x + w * 0.2 * s, base - h * 0.68 * s], [x + w * 0.5 * s, base - h * 0.3 * s], [x + w * 0.1 * s, base - h * 0.46 * s], [x - w * 0.18 * s, base - h * 0.32 * s]]);
  }
}

function cottage(p, x, y, w, h, wall, roof, rise, lean = 0) {
  p.painted([[x, y], [x + lean, y - h], [x + w + lean, y - h + between(-6, 6)], [x + w, y]], wall, { size: 34 });
  const top = y - h;
  const mid = x + w * 0.46 + lean;
  // Chimney.
  p.painted([[x + w * 0.7, top - rise * 0.8], [x + w * 0.7 + 30, top - rise * 0.8 + 2], [x + w * 0.7 + 32, top - 6], [x + w * 0.7 - 2, top - 20]], '#7d4448', { size: 14 });
  p.ledge(x + w * 0.7 - 2, top - rise * 0.8, 34, 14);
  p.painted([[x - 26 + lean, top + 12], [mid, top - rise], [x + w + 24 + lean, top + 8]], roof, { angle: 1.2, size: 26 });
  for (let t = 0.14; t < 0.9; t += between(0.09, 0.14)) {
    const bx = x - 20 + lean + (w + 40) * t;
    p.stroke([[mid + (bx - mid) * 0.35, top - rise * 0.6], [bx, top + 4]], shade(roof, -0.3), 4.5);
  }
  p.snow([[x - 24 + lean, top + 4], [x + w * 0.18, top - rise * 0.52], [mid, top - rise - 12], [x + w * 0.76, top - rise * 0.5], [x + w + 26 + lean, top + 2], [x + w * 0.74, top - rise * 0.34], [mid + 6, top - rise * 0.62], [x + w * 0.24, top - rise * 0.22]]);
}

// A ball of snow that stands out from snow: a painted contour, a blue shaded side and warm white light.
function snowball(p, x, y, rx, ry) {
  const rim = oval(x, y, rx, ry, 18, 0.04);
  p.painted(rim.map(([a, b]) => [x + (a - x) * 1.12, y + (b - y) * 1.12]), '#4d528c', { rough: 2, size: 14, light: false });
  p.painted(rim, '#f7f8ff', { rough: 2, size: 20, tone: 0.05, light: false });
  p.clip(rim, () => {
    p.painted(oval(x + rx * 0.62, y + ry * 0.45, rx * 0.95, ry * 0.95), '#a3aeda', { rough: 4, size: 18, tone: 0.1, light: false });
    p.painted(oval(x - rx * 0.28, y - ry * 0.3, rx * 0.55, ry * 0.5), '#ffffff', { rough: 3, size: 14, tone: 0.03, light: false });
  });
}

function snowman(p, x, y) {
  p.shadow(x + 40, y + 62, 108, 19);
  const head = y - 92;
  p.stroke([[x - 52, y - 30], [x - 110, y - 74], [x - 128, y - 70]], '#3c2a30', 9);
  p.stroke([[x - 100, y - 68], [x - 108, y - 98]], '#3c2a30', 7);
  p.stroke([[x + 54, y - 32], [x + 104, y - 80]], '#3c2a30', 9);
  snowball(p, x, y, 68, 62);
  snowball(p, x + 2, head, 47, 44);
  p.stroke([[x - 40, head + 34], [x + 2, head + 47], [x + 44, head + 30]], '#c8433c', 23);
  p.stroke([[x + 30, head + 40], [x + 46, head + 96]], '#c8433c', 20);
  for (const dx of [-16, 14]) p.fill(oval(x + dx, head - 8, 6.5, 7, 8), INK);
  p.painted([[x + 1, head + 4], [x + 50, head + 14], [x, head + 20]], '#f08a2c', { rough: 1, size: 8 });
  for (const dy of [-6, 24]) p.fill(oval(x - 4, y + dy, 7, 7, 8), INK);
  p.painted([[x - 46, head - 34], [x + 48, head - 43], [x + 46, head - 26], [x - 44, head - 21]], INK, { rough: 2, size: 10 });
  p.painted([[x - 28, head - 34], [x - 25, head - 86], [x + 25, head - 88], [x + 30, head - 38]], INK, { rough: 2, size: 14 });
  p.stroke([[x - 27, head - 45], [x + 29, head - 49]], '#c8433c', 9);
}

export function village(p) {
  seed(23);
  p.sky();
  p.moon(720, 170, 46);
  // Hills.
  p.painted([[-20, 660], [90, 470], [250, 420], [420, 520], [560, 700], [-20, 720]], '#454a86', { rough: 9, size: 60, light: false });
  p.painted([[420, 720], [640, 500], [800, 430], [920, 480], [1020, 560], [1020, 720]], '#565592', { rough: 9, size: 60, light: false });
  for (const [x, y, s] of [[120, 520, 0.42], [178, 500, 0.5], [846, 486, 0.46], [900, 514, 0.38], [600, 590, 0.4]]) pine(p, x, y, s, '#2c3f66');

  // The church on the rise.
  p.painted([[528, 660], [532, 468], [648, 462], [652, 660]], '#7d709a', { size: 28 });
  p.painted([[646, 660], [648, 540], [760, 546], [762, 660]], '#6c628c', { size: 28 });
  p.painted([[636, 548], [700, 494], [776, 552]], '#4a3b63', { angle: 1.2, size: 20 });
  p.snow([[640, 540], [672, 516], [700, 486], [742, 522], [778, 546], [730, 532], [702, 510], [668, 540]]);
  p.painted([[514, 476], [588, 322], [666, 470]], '#4a3b63', { angle: 1.3, size: 22 });
  p.snow([[526, 454], [560, 394], [588, 316], [618, 388], [652, 452], [610, 424], [590, 390], [566, 440]]);
  p.stroke([[588, 322], [590, 282]], '#e9b552', 6);
  p.stroke([[574, 298], [604, 296]], '#e9b552', 6);
  p.fill(oval(590, 510, 22, 22), INK);
  p.glow(590, 510, 60, '255,190,100', 0.3);
  p.fill(oval(590, 510, 16, 16), '#d8964a');
  p.door(568, 582, 44, 76, '#5a3a3c', { arch: true, knob: false });

  p.ground([[-10, 690], [180, 650], [400, 688], [610, 656], [820, 682], [1010, 646], [1010, 1010], [-10, 1010]], '#cdd6f0');

  pine(p, 92, 716, 1.05);
  pine(p, 912, 700, 1.2);
  pine(p, 812, 690, 0.62);

  // Cottages: a small dim one, and the big one whose lamp is lit.
  cottage(p, 692, 776, 160, 120, '#6f86a0', '#6e3a44', 100, -6);
  p.window(722, 690, 44, 52, { shutters: '#35507a' });
  p.door(792, 696, 42, 80, '#4d6a57', { arch: true });
  p.ledge(712, 744, 66, 16);

  cottage(p, 196, 806, 300, 196, '#a8665a', '#7d3a35', 158, 8);
  p.litWindow(232, 640, 152, 120, () => {
    // A little lit tree and a candle on the sill: someone is waiting up.
    const tx = 330, ty = 762;
    p.painted([[tx - 40, ty - 12], [tx, ty - 96], [tx + 40, ty - 10]], '#2f5b45', { rough: 4, size: 14, angle: 1.1 });
    for (const [dx, dy, c] of [[-14, -34, '#d8362f'], [12, -46, '#ffe9a0'], [-2, -66, '#f6f1ff'], [18, -24, '#d8362f'], [-22, -20, '#ffe9a0']]) p.fill(oval(tx + dx, ty + dy, 6, 6, 8), c);
    p.stroke([[268, 760], [268, 726]], '#f6f1ff', 12, { taper: 0.1 });
    p.fill(oval(268, 712, 6, 11, 9), '#ff9a2e');
  });
  p.door(414, 690, 56, 116, '#3b5478', { arch: true });

  // Path, fence, footprints and a snowman keeping watch.
  p.painted([[424, 808], [468, 806], [560, 858], [540, 920], [640, 1010], [470, 1010], [452, 920], [486, 866]], '#b9c3e0', { rough: 9, size: 44, light: false });
  p.spill(312, 830, 150);
  for (let x = 632; x < 980; x += between(40, 58)) {
    const h = between(34, 52);
    p.stroke([[x, 846], [x + between(-6, 6), 846 - h]], '#5a3a3c', 11);
    p.ledge(x - 10, 846 - h, 20, 10);
  }
  p.stroke([[624, 822], [790, 832], [982, 814]], '#5a3a3c', 7);
  for (let i = 0; i < 6; i++) p.print(466 + i * 12 + (i % 2) * 34 + between(-4, 4), 838 + i * 25 + rnd() * 6, 1 + i * 0.12);

  snowman(p, 718, 842);
  // A lamp post lights the lane.
  p.stroke([[612, 800], [610, 700], [614, 648]], INK, 9, { taper: 0.1 });
  p.lantern(614, 646, 17, 6);
}
