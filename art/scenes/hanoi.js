// Hanoi's Old Quarter: thin tube houses shoulder to shoulder, balconies, shop signs,
// lanterns and a knot of wires. A cat in the one warm window.
import { between, bezier, catShape, oval, rnd, seed } from '../brush.js';
import { INK, shade } from '../paint.js';

const STREET = 778;

function house(p, x0, x1, top, wall, lean = 0) {
  p.painted([[x0, STREET], [x0 + lean, top], [x1 + lean, top + between(-8, 8)], [x1, STREET]], wall, { rough: 4, size: 36 });
  p.stroke([[x0 + lean, top], [x0, STREET]], shade(wall, -0.45), 6);
}

function balcony(p, x, y, w, pot) {
  p.painted([[x - 8, y + 36], [x + w + 8, y + 32], [x + w + 6, y + 48], [x - 6, y + 50]], '#46283a', { rough: 2, size: 14 });
  for (let bx = x + 2; bx < x + w; bx += between(17, 23)) p.stroke([[bx, y + 4], [bx + between(-3, 3), y + 36]], INK, 4);
  p.stroke([[x - 8, y + 4], [x + w / 2, y], [x + w + 8, y + 2]], INK, 6);
  p.ledge(x - 4, y + 2, w * between(0.45, 0.7), 9);
  if (pot) {
    for (let i = 0; i < 14; i++) p.dab(x + w - 18 + between(-13, 13), y + 2 + between(-20, 6), between(9, 17), between(5, 8), between(0, 3.14), ['#2f5b45', '#4f7c4a', '#c4524a'][i % 3], 0.95);
    p.painted([[x + w - 30, y + 6], [x + w - 6, y + 5], [x + w - 10, y + 24], [x + w - 26, y + 24]], '#a3543a', { rough: 2, size: 10 });
  }
}

function roof(p, x0, x1, y, kind) {
  if (kind === 'tile') {
    const mid = (x0 + x1) / 2;
    p.painted([[x0 - 10, y + 12], [x0 + 18, y - 40], [mid, y - 52], [x1 - 14, y - 38], [x1 + 10, y + 10]], '#8c3b33', { angle: 1.2, size: 24 });
    for (let x = x0 + 4; x < x1 - 8; x += between(15, 21)) p.stroke([[x + (mid - x) * 0.25, y - 38], [x + between(-3, 3), y + 6]], '#5e2830', 4.5);
    p.snow([[x0 + 8, y - 34], [x0 + 30, y - 54], [mid, y - 66], [x1 - 22, y - 52], [x1 - 6, y - 30], [mid + 14, y - 34], [mid - 20, y - 24], [x0 + 26, y - 20]]);
  } else {
    p.painted([[x0 - 8, y - 18], [x1 + 8, y - 14], [x1 + 6, y + 8], [x0 - 6, y + 6]], '#6d6a8c', { rough: 3, size: 16 });
    if (kind === 'tank') {
      const x = x0 + (x1 - x0) * 0.52;
      for (const dx of [6, 30, 54]) p.stroke([[x + dx, y - 6], [x + dx + 2, y - 44]], '#c9d2ee', 6);
      p.painted([[x - 6, y - 82], [x + 16, y - 92], [x + 48, y - 91], [x + 66, y - 80], [x + 64, y - 40], [x - 4, y - 38]], '#9aa9c4', { rough: 2, size: 18, angle: 0 });
      p.ledge(x - 2, y - 86, 64, 18);
    }
    p.ledge(x0 - 6, y - 17, (x1 - x0) * (kind === 'tank' ? 0.42 : 1) + 8, 18);
  }
}

function sign(p, x, y, w, text, color) {
  p.painted([[x, y], [x + w, y - 3], [x + w - 2, y + 40], [x + 2, y + 42]], color, { rough: 2, size: 14 });
  const g = p.g;
  g.save();
  g.fillStyle = '#ffe9b0';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `600 ${text.length > 4 ? 26 : 31}px Lora`;
  g.translate(x + w / 2, y + 20);
  g.rotate(between(-0.035, 0.035));
  g.fillText(text, 0, 1, w - 10);
  g.restore();
}

function awning(p, x, y, w, color) {
  p.painted([[x, y], [x + w, y - 4], [x + w + 14, y + 30], [x - 12, y + 34]], color, { angle: 1.9, size: 18 });
  for (let t = 0.12; t < 0.95; t += between(0.17, 0.24)) p.stroke([[x + w * t, y + 2], [x + w * t - 8 + 24 * t, y + 30]], shade(color, 0.4), 8);
  p.ledge(x, y + 2, w, 12);
}

function shopfront(p, x, w, color, top = 672) {
  p.painted([[x, top], [x + w, top - 3], [x + w + 2, STREET], [x - 2, STREET]], INK, { rough: 2, size: 18 });
  p.painted([[x + 8, top + 10], [x + w - 8, top + 8], [x + w - 7, STREET], [x + 7, STREET]], color, { rough: 2, size: 20 });
  for (let sx = x + 8 + w / 4; sx < x + w - 12; sx += w / 4) p.stroke([[sx, top + 14], [sx + between(-2, 2), STREET]], shade(color, -0.35), 4);
}

// The little plastic stools of every pavement.
function stool(p, x, y, color) {
  p.g.save();
  p.g.translate(x, y);
  p.g.scale(1.25, 1.25);
  p.g.translate(-x, -y);
  for (const dx of [-17, 17]) p.stroke([[x + dx * 0.7, y], [x + dx, y + 34]], color, 8);
  p.painted([[x - 24, y - 8], [x + 24, y - 10], [x + 22, y + 6], [x - 22, y + 7]], color, { rough: 2, size: 10 });
  p.ledge(x - 20, y - 8, 40, 9);
  p.g.restore();
}

function bicycle(p, x, y) {
  const lean = -0.07;
  const at = (dx, dy) => [x + dx * Math.cos(lean) - (dy - 50) * Math.sin(lean), y + 50 + dx * Math.sin(lean) + (dy - 50) * Math.cos(lean)];
  const bar = (pts, w) => p.stroke(pts.map(([a, b]) => at(a, b)), INK, w, { taper: 0.25 });
  p.shadow(x + 20, y + 58, 145);
  for (const dx of [-72, 82]) {
    const [cx, cy] = at(dx, 0);
    const c = oval(cx, cy, 54, 52, 26, 0.025);
    p.stroke([...c, c[0], c[1]], INK, 9, { taper: 0.3, vary: 0.2 });
    for (let a = between(0, 1); a < 6.2; a += between(0.6, 0.95)) p.stroke([[cx, cy], [cx + Math.cos(a) * 47, cy + Math.sin(a) * 47]], '#5c5478', 2);
  }
  bar([[-72, 0], [-26, -68], [56, -72], [82, 0]], 9);
  bar([[-26, -68], [0, 0], [-72, 0]], 9);
  bar([[0, 0], [56, -72], [46, -108], [20, -112]], 9);
  bar([[-26, -68], [-34, -94]], 8);
  p.painted([at(-60, -100), at(-10, -106), at(-16, -92), at(-52, -86)], INK, { rough: 2, size: 10 });
  p.ledge(...at(-60, -104), 50, 16);
  p.painted([at(56, -92), at(140, -98), at(126, -42), at(70, -40)], '#9a6a3a', { rough: 3, size: 14 });
  for (let i = 0; i < 16; i++) flower(p, ...at(98 + between(-40, 40), -108 + between(-28, 12)), between(12, 19), i % 4);
  // A conical hat hung on the handlebar.
  p.painted([at(-6, -88), at(30, -128), at(70, -84), at(32, -72)], '#e6c98a', { rough: 2, size: 14 });
  p.stroke([at(30, -126), at(12, -82)], '#a8854c', 2.5);
  p.stroke([at(30, -126), at(50, -80)], '#a8854c', 2.5);
}

function flower(p, x, y, r, kind) {
  const color = ['#f6f1ff', '#ffcf4a', '#ff8ba0', '#f6f1ff'][kind];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + between(-0.2, 0.2);
    p.dab(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r, r * 0.55, a, color, 1);
  }
  p.fill(oval(x, y, r * 0.28, r * 0.28, 8), kind === 1 ? '#c96a20' : '#f0b12e');
}

function wire(p, points, width) {
  p.stroke(points, '#17112e', width, { taper: 0, vary: 0.2 });
  for (let i = 4; i < points.length - 4; i += 4) if (width > 2.6 && rnd() > 0.55) p.stroke([points[i], points[i + 1], points[i + 2]].map(([x, y]) => [x, y - width]), '#dfe3f6', width * 1.1, { taper: 1 });
}

export function hanoi(p) {
  seed(11);
  p.sky();
  p.moon(330, 150, 40);
  // Roofs further down the street.
  for (const [x, w, top] of [[40, 110, 300], [250, 90, 250], [640, 100, 270], [890, 100, 290]]) {
    p.painted([[x, 700], [x + 4, top], [x + w * 0.5, top - 34], [x + w, top + 6], [x + w, 700]], '#353463', { rough: 8, size: 56, light: false });
  }

  // Six houses, none the same height or colour, packed wall to wall.
  house(p, 34, 160, 410, '#48707a', 17);
  house(p, 158, 282, 282, '#b08a4e', -11);
  house(p, 280, 374, 432, '#9a5c62', 9);
  house(p, 630, 726, 366, '#5c7658', 11);
  house(p, 724, 858, 246, '#b59154', -14);
  house(p, 856, 968, 430, '#52649a', -15);
  house(p, 372, 632, 318, '#a8665a', -3);

  roof(p, 51, 177, 414, 'flat');
  roof(p, 147, 271, 284, 'tank');
  roof(p, 289, 383, 434, 'tile');
  roof(p, 641, 737, 368, 'tile');
  roof(p, 710, 844, 248, 'tank');
  roof(p, 841, 953, 432, 'flat');
  roof(p, 369, 629, 322, 'tile');

  // Upper floors: every window its own.
  p.window(70, 428, 58, 92, { arch: true, shutters: '#2e5f55' });
  balcony(p, 52, 500, 94, true);
  p.window(72, 572, 54, 58, { shut: true, shutters: '#35577d' });

  p.window(188, 336, 58, 80, { shutters: '#3d6b50' });
  p.window(186, 452, 62, 94, { open: true, shutters: '#3d6b50' });
  balcony(p, 170, 526, 98);
  p.window(200, 598, 46, 40);

  p.window(304, 446, 46, 66, { shut: true, shutters: '#3e5a78' });
  p.window(302, 544, 50, 80, { arch: true });
  balcony(p, 290, 604, 76, true);

  p.window(654, 422, 48, 74, { arch: true, shutters: '#8a4a3a' });
  balcony(p, 642, 478, 74);
  p.window(656, 564, 46, 60, { lit: true });

  p.window(762, 302, 54, 74, { shut: true, shutters: '#46706f' });
  p.window(758, 416, 66, 92, { arch: true, shutters: '#46706f' });
  balcony(p, 740, 488, 104, true);
  p.window(766, 570, 50, 62, { open: true, shutters: '#46706f' });

  p.window(886, 446, 50, 68, { shutters: '#2b4468' });
  balcony(p, 872, 540, 82);
  p.window(892, 600, 40, 36);

  // The warm window and its cat.
  p.litWindow(408, 376, 186, 180, () => {
    const cat = catShape(530, 557, 1.18);
    p.painted(cat.body.map(([a, b]) => [a - 5, b - 3]), '#e8772e', { rough: 2, size: 16 });
    p.painted(cat.body, '#3a1c36', { rough: 2.5, size: 18, tone: 0.14 });
  });
  p.stroke(catShape(530, 557, 1.18).tail, '#3a1c36', 15, { taper: 0.4 });
  balcony(p, 392, 590, 222);

  // Shops along the pavement.
  shopfront(p, 48, 98, '#3b5478', 686);
  shopfront(p, 172, 96, '#4d6a57', 666);
  shopfront(p, 288, 78, '#6a4a70', 694);
  shopfront(p, 400, 100, '#c8813e');
  shopfront(p, 512, 100, '#3b5478');
  shopfront(p, 640, 78, '#6a4a70', 660);
  shopfront(p, 742, 104, '#4d6a57');
  shopfront(p, 868, 88, '#3b5478', 690);
  awning(p, 46, 670, 100, '#38607a');
  awning(p, 866, 678, 92, '#a63d40');
  awning(p, 640, 644, 80, '#c08a3a');
  sign(p, 168, 642, 108, 'CÀ PHÊ', '#2e6152');
  sign(p, 424, 650, 152, 'PHỞ', '#a9302c');
  sign(p, 746, 644, 98, 'HOA', '#8a4a7a');

  p.lantern(306, 668, 27);
  p.lantern(718, 640, 24);
  p.lantern(864, 624, 21);

  // A utility pole and the famous tangle.
  p.stroke([[627, STREET], [622, 560], [628, 250]], '#3a3350', 15, { taper: 0.1 });
  p.stroke([[600, 292], [658, 284]], '#3a3350', 9);
  wire(p, bezier([0, 300], [200, 420], [430, 250], [626, 290], 40), 4);
  wire(p, bezier([626, 290], [760, 410], [880, 300], [1000, 330], 34), 4);
  wire(p, bezier([0, 350], [250, 350], [420, 390], [628, 306], 40), 3);
  wire(p, bezier([628, 306], [700, 360], [850, 420], [1000, 392], 30), 3);
  wire(p, bezier([626, 292], [460, 440], [250, 270], [0, 420], 44), 2.4);
  wire(p, bezier([628, 312], [720, 470], [860, 250], [1000, 450], 30), 2.2);
  for (let i = 0; i < 4; i++) {
    wire(p, Array.from({ length: 16 }, (_, k) => {
      const a = (k / 15) * 6.6 + i * 1.7;
      return [626 + Math.cos(a) * (30 - i * 4) + i * 4 - 5, 330 + Math.sin(a) * (22 - i * 3) + i * 5];
    }), 2.2);
  }

  p.ground([[-10, 766], [140, 786], [340, 770], [520, 790], [700, 774], [880, 788], [1010, 764], [1010, 1010], [-10, 1010]]);
  p.ground([[-10, 912], [190, 886], [450, 922], [660, 894], [1010, 930], [1010, 1010], [-10, 1010]], '#b9c3e0');
  p.spill(492, 806, 150);
  stool(p, 404, 798, '#c8433c');
  stool(p, 560, 800, '#3c6fb0');
  for (let i = 0; i < 6; i++) p.print(520 - i * 8 + (i % 2) * 34 + between(-4, 4), 826 + i * 24 + rnd() * 6, 1 + i * 0.13);
  bicycle(p, 244, 818);
}
