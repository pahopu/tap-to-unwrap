// The small presents under the message: one table, one lamp, six things to be given.
import { between, bezier, oval, rnd, seed } from './brush.js';
import { INK, shade } from './paint.js';

const CREAM = '#f6ead2';
const GOLD = '#e9b552';
const RED = '#c4403a';
const GREEN = '#3f7a5c';

// The night outside, a warm wall of lamplight and a table to set the present on.
function table(p, cloth = '#7b4a63') {
  p.sky();
  for (let i = 0; i < 80; i++) {
    const x = between(0, 1000), y = between(0, 640);
    p.fill(oval(x, y, between(2, 5), between(2, 5), 8, 0.35), '#f6f4ff', between(0.25, 0.8));
  }
  p.glow(500, 470, 520, '255,184,110', 0.55);
  p.painted([[-20, 722], [300, 704], [700, 708], [1020, 724], [1020, 1020], [-20, 1020]], cloth, { rough: 6, size: 60, angle: 0.04, tone: 0.12, light: false });
  p.stroke([[-10, 728], [300, 710], [700, 714], [1010, 730]], shade(cloth, 0.35), 12);
}

function cocoa(p) {
  seed(11);
  table(p);
  p.shadow(500, 862, 300, 36);
  // Saucer, mug and handle.
  p.painted(oval(490, 850, 290, 52, 24), '#e9dcc4', { rough: 3, size: 30, angle: 0.1 });
  p.stroke(bezier([668, 520], [860, 490], [860, 770], [660, 752], 20), '#b23b36', 58, { taper: 0.1, vary: 0.06 });
  p.painted([[300, 468], [690, 468], [672, 700], [636, 822], [500, 856], [362, 826], [322, 704]], '#c4453c', { rough: 4, size: 34 });
  p.stroke([[322, 628], [420, 650], [500, 654], [590, 648], [672, 626]], CREAM, 30);
  for (const x of [376, 436, 496, 556, 616]) p.fill(oval(x, 696 + (x === 496 ? 6 : 0), 13, 13, 9, 0.2), CREAM);
  // Cocoa, cream and two marshmallows.
  p.painted(oval(495, 468, 198, 52, 24, 0.03), '#e9dcc4', { rough: 2, size: 20, angle: 0.1 });
  p.painted(oval(495, 472, 172, 38, 22, 0.03), '#6b3b2a', { rough: 2, size: 20, angle: 0.1 });
  for (const [x, y, r] of [[452, 462, 52], [536, 470, 44]]) p.painted([[x - r, y - 26], [x + r * 0.7, y - 34], [x + r, y + 14], [x - r * 0.75, y + 22]], '#fbeee4', { rough: 4, size: 14 });
  // Steam rising in two lazy curls.
  for (const [x, lean] of [[440, -1], [548, 1]]) {
    p.stroke(bezier([x, 396], [x + 70 * lean, 330], [x - 70 * lean, 262], [x + 18 * lean, 176], 26), '#fdf3e2', 22, { taper: 0.95, vary: 0.2 });
  }
  // A cinnamon stick leaning on the saucer.
  p.stroke([[190, 800], [318, 862]], '#9c5a2e', 30, { taper: 0.1 });
  p.stroke([[196, 798], [312, 854]], '#c9854a', 8);
}

// One mitten: the thumb points to `side`, then the whole thing is tipped by `turn`.
function mitten(p, x, y, side, turn, color) {
  const at = (points) =>
    points.map(([a, b]) => [x + a * side * Math.cos(turn) - b * Math.sin(turn), y + a * side * Math.sin(turn) + b * Math.cos(turn)]);
  p.painted(at([[78, 6], [150, -74], [192, -64], [188, -14], [132, 66], [84, 96]]), color, { rough: 4, size: 24 });
  p.painted(at([[-104, 150], [-118, -20], [-96, -128], [-24, -184], [62, -166], [108, -82], [106, 40], [96, 150]]), color, { rough: 5, size: 30 });
  for (const [dy, tint] of [[-58, CREAM], [-18, GOLD], [22, CREAM]]) {
    p.stroke(at([[-104, dy], [-52, dy - 20], [0, dy], [52, dy - 20], [100, dy]]), tint, 17, { taper: 0.1 });
  }
  p.painted(at([[-112, 140], [104, 140], [108, 224], [-116, 224]]), CREAM, { rough: 4, size: 22 });
  for (let i = -90; i <= 90; i += 30) p.stroke(at([[i, 148], [i + 2, 216]]), '#cdbb9a', 8);
}

function mittens(p) {
  seed(23);
  table(p, '#2f5b66');
  p.shadow(505, 846, 390, 32);
  // The cord that keeps the pair together.
  p.stroke(bezier([352, 726], [230, 930], [800, 930], [660, 712], 30), RED, 14, { taper: 0.1 });
  mitten(p, 325, 520, 1, -0.17, '#b73f46');
  mitten(p, 680, 512, -1, 0.17, '#b73f46');
}

function house(p) {
  seed(37);
  table(p, '#4d5590');
  p.ground([[90, 790], [300, 752], [520, 776], [760, 748], [920, 792], [900, 866], [500, 892], [110, 866]], '#dfe5f7');
  p.shadow(505, 832, 300, 30);
  const ginger = '#b5672f';
  // Chimney, walls and roof.
  p.painted([[636, 300], [710, 296], [712, 440], [640, 420]], shade(ginger, -0.15), { rough: 3, size: 18 });
  p.painted([[266, 500], [500, 318], [736, 500], [728, 826], [274, 828]], ginger, { rough: 4, size: 34 });
  p.painted([[196, 512], [500, 250], [806, 508], [766, 556], [500, 336], [238, 560]], '#7c3f24', { rough: 3, size: 28 });
  // Icing along the roof.
  p.stroke([[196, 508], [350, 374], [500, 250], [652, 378], [806, 506]], '#fbf6ee', 30, { taper: 0.1, vary: 0.2 });
  const scallops = [[232, 560], [284, 516], [338, 472], [392, 428], [446, 384], [500, 342], [554, 384], [608, 428], [662, 472], [716, 516], [768, 558]];
  for (const [x, y] of scallops) p.fill(oval(x, y, 24, 22, 10, 0.12), '#fbf6ee');
  p.snow([[624, 302], [660, 274], [700, 286], [724, 302], [690, 312], [650, 312]]);
  // Windows, door and sweets.
  p.litWindow(322, 590, 100, 96);
  p.litWindow(580, 590, 100, 96);
  p.door(450, 650, 100, 176, '#8c2f2c', { arch: true });
  p.fill(oval(500, 462, 46, 46, 16), '#fbf6ee');
  p.fill(oval(500, 462, 33, 33, 14), '#ffc44f');
  p.stroke([[500, 432], [500, 492]], '#7c3f24', 8);
  p.stroke([[470, 462], [530, 462]], '#7c3f24', 8);
  for (const [x, color] of [[310, RED], [366, GREEN], [634, GOLD], [692, RED]]) p.painted(oval(x, 764, 19, 19, 11), color, { rough: 1.5, size: 10 });
  // Two candy canes by the path.
  for (const [x, side] of [[212, -1], [792, 1]]) {
    const cane = bezier([x, 834], [x, 660], [x + side * 8, 610], [x - side * 62, 660], 22);
    p.stroke(cane, '#fbf6ee', 30, { taper: 0.1, vary: 0.04 });
    for (let i = 3; i < cane.length - 2; i += 4) p.stroke([[cane[i][0] - 13, cane[i][1] + 8], [cane[i][0] + 13, cane[i][1] - 8]], RED, 13);
  }
}

function musicbox(p) {
  seed(53);
  table(p, '#6d3f5c');
  p.shadow(505, 850, 320, 36);
  const wood = '#7e3f2b';
  // The open lid, lined with night blue and one star.
  p.painted([[262, 330], [720, 318], [748, 600], [240, 606]], wood, { rough: 4, size: 32 });
  p.painted([[296, 366], [688, 356], [712, 570], [276, 576]], '#2c3470', { rough: 3, size: 26 });
  p.glow(492, 460, 190, '255,214,140', 0.6);
  for (const [x, y, r] of [[360, 420, 9], [628, 408, 11], [650, 520, 7], [330, 520, 7]]) p.fill(oval(x, y, r, r, 8, 0.3), '#fdeeb8');
  // Body.
  p.painted([[232, 660], [760, 652], [740, 850], [256, 856]], wood, { rough: 4, size: 34 });
  p.painted([[232, 660], [310, 590], [690, 584], [760, 652]], '#4c1f2b', { rough: 3, size: 24 });
  p.stroke([[246, 686], [500, 690], [748, 680]], GOLD, 16, { taper: 0.1 });
  p.stroke([[262, 830], [500, 834], [736, 824]], GOLD, 16, { taper: 0.1 });
  p.painted(oval(496, 758, 34, 40, 14), GOLD, { rough: 1.5, size: 12 });
  p.fill(oval(496, 752, 9, 9, 8), '#4c1f2b');
  // The dancer: a little bird on a brass stand.
  p.stroke([[496, 640], [498, 562]], GOLD, 14, { taper: 0.1 });
  p.painted([[420, 500], [456, 468], [512, 470], [560, 440], [604, 436], [576, 480], [566, 530], [526, 566], [466, 562], [430, 536]], '#f1e6cf', { rough: 2, size: 16 });
  p.painted([[462, 506], [540, 488], [582, 532], [506, 540]], '#d98a5c', { rough: 2, size: 12 });
  p.painted([[424, 498], [386, 512], [428, 524]], GOLD, { rough: 1, size: 8, light: false });
  p.fill(oval(456, 500, 7, 7, 8), INK);
  // The tune, drifting up.
  for (const [x, y, k] of [[178, 388, 1], [830, 300, 1.15], [800, 500, 0.8], [190, 214, 0.75]]) {
    p.painted(oval(x, y, 25 * k, 19 * k, 12), '#ffe3a0', { rough: 1, size: 10, light: false });
    p.stroke([[x + 21 * k, y - 4], [x + 24 * k, y - 82 * k]], '#ffe3a0', 9 * k, { taper: 0.1 });
    p.stroke(bezier([x + 24 * k, y - 82 * k], [x + 44 * k, y - 60 * k], [x + 62 * k, y - 58 * k], [x + 56 * k, y - 30 * k], 10), '#ffe3a0', 10 * k);
  }
  // Winding key.
  p.stroke([[752, 750], [812, 750]], GOLD, 18);
  p.stroke(oval(842, 750, 30, 44, 14), GOLD, 15, { taper: 0.05 });
}

function bloom(p, x, y, r, color, heart = GOLD) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + between(-0.2, 0.2);
    p.painted(oval(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.46, r * 0.44, 10, 0.1), shade(color, between(-0.08, 0.16)), { rough: 2, size: 14 });
  }
  p.painted(oval(x, y, r * 0.34, r * 0.34, 10), heart, { rough: 1.5, size: 9 });
}

function flowers(p) {
  seed(71);
  table(p, '#355f55');
  p.shadow(505, 874, 230, 30);
  const heads = [
    [330, 330, 92, '#f2a1a8'], [500, 236, 104, '#f6ead2', '#e9a23b'], [672, 320, 94, '#e8763f'],
    [412, 448, 84, '#c4403a'], [586, 444, 88, '#b9a0e0'], [268, 478, 66, '#f6ead2', '#e9a23b'], [736, 468, 66, '#f2a1a8'],
  ];
  for (const [x, y] of heads) p.stroke(bezier([500, 790], [500, 640], [x, y + 190], [x, y], 18), '#4f8a5a', 16, { taper: 0.2 });
  // Leaves tucked between the heads.
  for (const [x, y, a] of [[244, 380, -2.6], [330, 560, 2.9], [760, 372, -0.6], [672, 570, 0.3], [410, 218, -2.1], [610, 204, -1.1]]) {
    const tip = [x + Math.cos(a) * 92, y + Math.sin(a) * 92];
    const side = [-Math.sin(a) * 34, Math.cos(a) * 34];
    p.painted([[x, y], [(x + tip[0]) / 2 + side[0], (y + tip[1]) / 2 + side[1]], tip, [(x + tip[0]) / 2 - side[0], (y + tip[1]) / 2 - side[1]]], '#5e9a62', { rough: 3, size: 16, angle: a });
  }
  for (const [x, y, r, color, heart] of heads) bloom(p, x, y, r, color, heart);
  // Paper wrap and ribbon.
  p.painted([[286, 548], [444, 640], [528, 888], [488, 892]], '#d9b787', { rough: 5, size: 30, angle: 1.1 });
  p.painted([[720, 540], [560, 640], [474, 890], [516, 892]], '#cfa873', { rough: 5, size: 30, angle: 2 });
  p.painted([[356, 632], [500, 604], [646, 628], [528, 884], [476, 886]], '#e6c99c', { rough: 5, size: 30, angle: 1.6 });
  p.stroke([[420, 748], [500, 762], [582, 744]], RED, 34, { taper: 0.05 });
  for (const side of [-1, 1]) {
    p.stroke(bezier([500, 758], [500 + side * 130, 660], [500 + side * 150, 820], [500, 766], 20), RED, 24, { taper: 0.25 });
    p.stroke([[500, 768], [500 + side * 46, 830], [500 + side * between(60, 80), 882]], RED, 22);
  }
  p.painted(oval(500, 760, 24, 22, 10), shade(RED, -0.1), { rough: 1, size: 10 });
  for (let i = 0; i < 18; i++) p.fill(oval(between(230, 770), between(190, 520), 6, 6, 8, 0.3), '#fdf6e6', rnd() * 0.4 + 0.6);
}

// The Tet present: a branch of peach blossom in a green-glazed vase, on a red cloth.
function peach(p, x, y, r) {
  const turn = between(0, 6);
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2;
    p.painted(oval(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, r * 0.52, 12, 0.08), i % 2 ? '#f7a8ba' : '#f28ba4', { rough: 1, size: 10, tone: 0.1, light: false });
  }
  p.fill(oval(x, y, r * 0.3, r * 0.3, 9), '#c9486a', 0.85);
  for (let i = 0; i < 6; i++) {
    const a = turn + i * 1.05;
    p.fill(oval(x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.36, r * 0.09, r * 0.09, 8), '#ffe09a');
  }
}

function blossom(p) {
  seed(97);
  table(p, '#8c2632');
  p.shadow(505, 872, 220, 30);
  const branch = (pts, w) => p.stroke(pts, '#6b3d34', w, { taper: 0.7, vary: 0.25 });
  branch(bezier([500, 690], [470, 520], [560, 420], [470, 170], 28), 30);
  branch(bezier([498, 560], [420, 470], [300, 480], [228, 352], 20), 18);
  branch(bezier([512, 468], [610, 420], [650, 330], [760, 292], 18), 16);
  branch(bezier([500, 640], [600, 590], [690, 600], [770, 500], 18), 14);
  branch(bezier([498, 310], [430, 270], [400, 230], [336, 204], 14), 11);
  for (const [x, y, r] of [[470, 190, 46], [236, 356, 52], [754, 296, 50], [344, 212, 40], [766, 500, 42], [520, 330, 48], [356, 462, 40], [632, 370, 34], [660, 586, 36], [452, 456, 34]]) peach(p, x, y, r);
  for (const [x, y, r] of [[446, 122, 17], [184, 318, 15], [812, 262, 14], [296, 180, 13], [816, 458, 14], [566, 250, 13]]) {
    p.painted(oval(x, y, r, r * 1.15, 10), '#e96f8f', { rough: 1, size: 7, light: false });
    p.stroke([[x - r, y + r * 0.6], [x, y + r * 1.15], [x + r, y + r * 0.5]], '#5d7a45', 6);
  }
  // The vase.
  p.painted([[444, 680], [556, 680], [546, 718], [610, 770], [600, 846], [556, 880], [444, 880], [400, 846], [390, 770], [454, 718]], '#5f9c8a', { rough: 3, size: 30 });
  p.stroke([[438, 680], [500, 686], [562, 678]], '#8fc3b0', 22, { taper: 0.05 });
  p.stroke([[408, 788], [500, 804], [594, 784]], GOLD, 16, { taper: 0.1 });
  for (const x of [438, 500, 562]) p.fill(oval(x, 838, 12, 12, 9, 0.2), GOLD);
  // Fallen petals.
  for (const [x, y] of [[268, 846], [318, 900], [700, 866], [748, 912], [640, 924]]) p.painted(oval(x, y, 22, 13, 9, 0.15), '#f7a8ba', { rough: 1, size: 8, light: false });
}

// The southern Tet: a branch of yellow mai in a blue-and-white jar. Five round petals to a flower and
// glossy leaves between them, where the peach has neither.
function yellow(p, x, y, r) {
  const turn = between(0, 6);
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2;
    p.painted(oval(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, r * 0.5, 12, 0.1), i % 2 ? '#ffd93d' : '#ffc919', { rough: 1, size: 10, tone: 0.1, light: false });
  }
  p.fill(oval(x, y, r * 0.24, r * 0.24, 9), '#e8811a');
  for (let i = 0; i < 7; i++) {
    const a = turn + i * 0.9;
    const tip = [x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46];
    p.stroke([[x, y], tip], '#a5560f', Math.max(2.5, r * 0.06));
    p.fill(oval(...tip, r * 0.08, r * 0.08, 8), '#a5560f');
  }
}
function leaf(p, x, y, len, angle) {
  const tip = [x + Math.cos(angle) * len, y + Math.sin(angle) * len];
  const side = [-Math.sin(angle) * len * 0.28, Math.cos(angle) * len * 0.28];
  const mid = (t, k) => [x + (tip[0] - x) * t + side[0] * k, y + (tip[1] - y) * t + side[1] * k];
  p.painted([[x, y], mid(0.3, 0.9), mid(0.65, 0.8), tip, mid(0.65, -0.8), mid(0.3, -0.9)], GREEN, { rough: 1.5, size: 12, angle, light: false });
  p.stroke([[x, y], mid(0.8, 0)], '#b7d98f', 4);
}

function mai(p) {
  seed(103);
  table(p, '#8c2632');
  p.shadow(505, 872, 220, 30);
  const branch = (pts, w) => p.stroke(pts, '#7a5132', w, { taper: 0.7, vary: 0.3 });
  // Crooked, as a mai is trained to grow.
  branch(bezier([500, 700], [420, 560], [600, 460], [520, 160], 28), 32);
  branch(bezier([494, 590], [400, 540], [320, 470], [222, 396], 20), 18);
  branch(bezier([524, 484], [640, 470], [650, 340], [770, 300], 18), 17);
  branch(bezier([478, 636], [610, 624], [660, 540], [772, 530], 18), 14);
  branch(bezier([534, 330], [450, 320], [400, 250], [316, 244], 14), 12);
  for (const [x, y, a] of [[528, 196, -0.5], [252, 420, 2.3], [306, 250, -2.4], [742, 312, 0.7], [748, 528, -0.5], [404, 500, -1.9], [612, 420, -2.2], [486, 300, 2.8], [590, 604, 1.2], [410, 270, 1.6]]) leaf(p, x, y, 76, a);
  for (const [x, y, r] of [[522, 164, 54], [228, 390, 58], [766, 298, 56], [322, 240, 48], [762, 528, 50], [494, 374, 52], [358, 470, 42], [636, 392, 42], [644, 574, 40], [446, 564, 36], [570, 262, 32]]) yellow(p, x, y, r);
  // Round buds on their short green stalks.
  for (const [x, y] of [[460, 122], [178, 356], [826, 270], [272, 214], [824, 556], [604, 196]]) {
    p.stroke([[x, y + 14], [x + 10, y + 34]], GREEN, 7);
    p.painted(oval(x, y, 15, 16, 10), '#d9c13a', { rough: 1, size: 7, light: false });
  }
  // The jar: white porcelain banded in blue.
  p.painted([[436, 686], [564, 686], [558, 722], [622, 770], [612, 846], [560, 882], [440, 882], [388, 846], [378, 770], [442, 722]], '#e9eef0', { rough: 3, size: 30, tone: 0.08 });
  p.stroke([[430, 688], [500, 694], [570, 686]], '#2f5796', 22, { taper: 0.05 });
  p.stroke([[392, 776], [500, 792], [610, 772]], '#2f5796', 14, { taper: 0.1 });
  p.stroke([[402, 848], [500, 862], [600, 846]], '#2f5796', 14, { taper: 0.1 });
  for (const x of [436, 500, 564]) yellow(p, x, 824, 17);
  // Fallen petals.
  for (const [x, y] of [[268, 846], [318, 900], [700, 866], [748, 912], [640, 924]]) p.painted(oval(x, y, 22, 14, 9, 0.15), '#ffd42e', { rough: 1, size: 8, light: false });
}

export const presents = { cocoa, mittens, house, musicbox, flowers, blossom, mai };
