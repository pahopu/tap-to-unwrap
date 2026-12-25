// A ginger cat in a Santa hat, sitting up in the snow with two parcels.
import { between, bezier, oval, rnd, seed } from '../brush.js';
import { INK, shade } from '../paint.js';

const FUR = '#e8953f';
const CREAM = '#fbead0';

// Short strokes that follow the body, so it reads as fur and not as a cut-out.
function fur(p, cx, cy, rx, ry, color, n) {
  for (let i = 0; i < n; i++) {
    const a = between(0, 6.28), r = Math.sqrt(rnd());
    const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
    p.dab(x, y, between(14, 30), between(5, 9), Math.atan2(y - cy + ry * 0.7, x - cx), shade(color, between(-0.2, 0.3)), 0.6);
  }
}

function gift(p, x, y, w, h, color, ribbon) {
  p.shadow(x + w / 2 + 12, y + h, w * 0.7);
  p.painted([[x, y], [x + w, y - 4], [x + w - 4, y + h], [x + 4, y + h + 2]], color, { size: 24 });
  p.painted([[x - 8, y - 20], [x + w + 9, y - 24], [x + w + 7, y + 2], [x - 6, y + 5]], shade(color, 0.12), { rough: 2, size: 16 });
  p.stroke([[x + w * 0.48, y - 20], [x + w * 0.5, y + h]], ribbon, 15, { taper: 0.1 });
  for (const d of [-1, 1]) p.stroke(bezier([x + w / 2, y - 24], [x + w / 2 + d * 30, y - 62], [x + w / 2 + d * 46, y - 30], [x + w / 2 + d * 6, y - 24], 12), ribbon, 10, { taper: 0.3 });
}

function pine(p, x, y, s) {
  p.stroke([[x, y], [x, y - 30 * s]], '#3c2a30', 12 * s);
  for (const [dy, w, h] of [[18, 62, 74], [60, 48, 68], [102, 34, 64]]) {
    const base = y - dy * s;
    p.painted([[x - w * s, base], [x + between(-4, 4), base - h * s], [x + w * s, base + between(-4, 6)], [x, base + 12 * s]], '#2c5a58', { rough: 5, size: 18, angle: 1.1 });
    p.snow([[x - w * 0.5 * s, base - h * 0.32 * s], [x, base - h * s], [x + w * 0.5 * s, base - h * 0.32 * s], [x + w * 0.08 * s, base - h * 0.48 * s]]);
  }
}

// `behind` takes the tail, so idle life can move it on a layer of its own.
export function cat(p, behind = p) {
  seed(41);
  p.sky();
  p.moon(230, 190, 40);
  p.painted([[-20, 700], [140, 560], [330, 600], [520, 720], [-20, 760]], '#454a86', { rough: 9, size: 60, light: false });
  p.painted([[480, 730], [700, 580], [860, 556], [1020, 620], [1020, 760]], '#565592', { rough: 9, size: 60, light: false });
  pine(p, 128, 712, 1.25);
  pine(p, 888, 704, 1.05);
  pine(p, 814, 690, 0.66);
  p.ground([[-10, 726], [200, 704], [420, 736], [640, 712], [850, 738], [1010, 708], [1010, 1010], [-10, 1010]], '#cdd6f0');
  p.ground([[-10, 872], [220, 846], [480, 884], [720, 852], [1010, 888], [1010, 1010], [-10, 1010]]);
  // Lamplight behind the sitter keeps the eye there.
  p.glow(500, 540, 430, '255,170,90', 0.5);
  p.shadow(540, 862, 230, 30);

  // Tail.
  const tail = bezier([630, 830], [800, 866], [792, 700], [728, 678], 26);
  behind.stroke(tail, FUR, 62, { taper: 0.25, vary: 0.12 });
  behind.stroke(tail.slice(19), CREAM, 46, { taper: 0.5, vary: 0.15 });
  for (const i of [8, 13]) behind.stroke([tail[i], [tail[i][0] - 26, tail[i][1] - 30]], '#c46c28', 13);

  // Body and chest.
  p.painted([[348, 850], [322, 726], [366, 610], [436, 548], [566, 546], [640, 606], [684, 724], [658, 850], [502, 872]], FUR, { rough: 6, size: 30 });
  fur(p, 502, 710, 160, 150, FUR, 190);
  p.painted([[438, 848], [414, 736], [444, 640], [502, 612], [560, 642], [590, 736], [566, 848], [502, 858]], CREAM, { rough: 9, size: 22 });
  fur(p, 502, 730, 70, 108, CREAM, 70);
  for (const x of [426, 578]) {
    p.painted(oval(x, 850, 56, 34), CREAM, { rough: 3, size: 18 });
    for (const dx of [-15, 14]) p.stroke([[x + dx, 846], [x + dx + 2, 874]], '#c9955f', 5);
  }

  // The head is cocked to one side, hat and all.
  p.g.save();
  p.g.translate(500, 600);
  p.g.rotate(-0.13);
  p.g.translate(-500, -600);
  // Ears, then head.
  p.painted([[338, 420], [342, 250], [468, 344]], FUR, { rough: 4, size: 22 });
  p.painted([[664, 420], [668, 248], [534, 344]], FUR, { rough: 4, size: 22 });
  p.painted([[366, 380], [368, 298], [432, 346]], '#f2a9a0', { rough: 3, size: 14 });
  p.painted([[640, 378], [642, 296], [572, 346]], '#f2a9a0', { rough: 3, size: 14 });
  const head = [[314, 468], [344, 386], [420, 336], [502, 322], [588, 338], [660, 390], [688, 472], [652, 552], [584, 596], [500, 608], [414, 594], [346, 550]];
  p.painted(head, FUR, { rough: 6, size: 28 });
  fur(p, 502, 466, 178, 130, FUR, 170);
  for (const [x0, y0, x1, y1] of [[322, 456, 376, 468], [318, 500, 372, 496], [682, 458, 628, 470], [686, 500, 632, 496]]) p.stroke([[x0, y0], [x1, y1]], '#c46c28', 15);
  p.painted([[404, 536], [452, 498], [502, 514], [552, 498], [602, 538], [578, 580], [502, 596], [428, 580]], CREAM, { rough: 6, size: 18 });

  for (const x of [428, 576]) {
    p.painted(oval(x, x < 500 ? 468 : 472, x < 500 ? 31 : 28, x < 500 ? 39 : 35), INK, { rough: 1.5, size: 14, tone: 0.1 });
    p.fill(oval(x + 4, 480, 19, 20), '#6a4a8a', 0.55);
    p.fill(oval(x + 11, 452, 11, 12), '#ffffff');
    p.fill(oval(x - 10, 484, 5, 5, 8), '#ffffff', 0.85);
  }
  p.painted([[478, 520], [526, 518], [514, 540], [500, 546], [488, 540]], '#e8736f', { rough: 2, size: 10 });
  p.stroke(bezier([501, 546], [498, 574], [472, 580], [458, 560], 10), '#8a4a3a', 6);
  p.stroke(bezier([501, 546], [506, 574], [532, 580], [546, 560], 10), '#8a4a3a', 6);
  for (const x of [380, 624]) p.fill(oval(x, 540, 30, 17), '#f7827a', 0.45);
  for (const [x0, y0, x1, y1] of [[410, 538, 270, 516], [412, 558, 278, 574], [594, 538, 738, 512], [592, 558, 730, 576]]) p.stroke([[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2 - 7], [x1, y1]], '#fff8ee', 4.5, { taper: 0.9 });

  // Santa hat, flopped to one side.
  p.painted([[356, 370], [392, 286], [462, 222], [552, 214], [640, 250], [700, 322], [722, 418], [680, 430], [662, 366], [626, 336], [640, 374], [500, 348]], '#c42f3c', { rough: 6, size: 30, angle: 0.8 });
  p.stroke(bezier([500, 248], [580, 252], [636, 290], [660, 356], 14), '#8f1f30', 9);
  p.painted([[340, 374], [400, 332], [500, 312], [598, 326], [668, 372], [658, 408], [588, 382], [500, 368], [412, 386], [352, 414]], '#f4f1fa', { rough: 9, size: 18, tone: 0.08 });
  p.painted(oval(712, 436, 40, 38, 14, 0.14), '#f4f1fa', { rough: 6, size: 16, tone: 0.08 });

  p.g.restore();

  // Scarf and bell.
  p.painted([[372, 584], [440, 612], [502, 622], [566, 612], [634, 584], [644, 628], [574, 660], [502, 670], [428, 660], [362, 628]], '#2f7d62', { rough: 5, size: 20, angle: 0 });
  p.painted([[564, 646], [612, 636], [656, 750], [596, 766]], '#2a6e58', { rough: 4, size: 18 });
  for (const t of [0.66, 0.84]) p.stroke([[564 + 40 * t, 646 + 118 * t], [612 + 46 * t, 636 + 112 * t]], '#eef6ff', 8);
  p.painted(oval(502, 672, 24, 23), '#ffd25e', { rough: 1.5, size: 10 });
  p.stroke([[486, 678], [519, 676]], '#8a5a14', 5);

  gift(p, 190, 802, 122, 92, '#b83a47', '#ffd25e');
  gift(p, 708, 834, 94, 66, '#3f7fa8', '#f4f1fa');
  for (let i = 0; i < 5; i++) p.print(360 - i * 30 + (i % 2) * 18, 912 + i * 16, 1.2);
}

// Closed eyes, painted over the open ones for a blink.
export function catBlink(p) {
  seed(5);
  p.g.translate(500, 600);
  p.g.rotate(-0.13);
  p.g.translate(-500, -600);
  for (const [x, y, rx, ry] of [[428, 468, 36, 44], [576, 472, 33, 40]]) {
    p.painted(oval(x, y, rx, ry), FUR, { rough: 1.5, size: 16, tone: 0.08, light: false });
    p.stroke(bezier([x - rx * 0.8, y + 6], [x - rx * 0.3, y + 26], [x + rx * 0.3, y + 26], [x + rx * 0.8, y + 6], 12), INK, 8);
  }
}
