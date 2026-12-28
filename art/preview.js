// The picture a chat app shows beside a link: both gifts, still shut. Chats often cut it to the
// middle square and draw it very small, so the two sit large and close there.
import { base as stand, finishes, BASE_SIZE } from './base.js';
import { between, bezier, oval, seed } from './brush.js';
import * as envelope from './envelope.js';
import { STAGE } from './envelope-layout.js';
import { createPainter, shade } from './paint.js';
import { goat } from './seals/goat.js';

export const SIZE = [1200, 630];
const GOLD = '#e9b552', CORAL = '#ff7a59', PAPER = '#2f8f86';

const layer = (draw, width, height) => {
  const canvas = document.createElement('canvas');
  const painter = createPainter(canvas, width, height);
  draw(painter);
  painter.finish({ vignette: false, grain: 6 });
  return canvas;
};

// The snow globe, wrapped up: round paper gathered at the top and tied.
function parcel(p, x, y, r) {
  seed(41);
  const paper = p.painted(oval(x, y, r, r, 30, 0.02), PAPER, { rough: 3, size: 34, angle: 1.1 });
  p.clip(paper, () => {
    for (let row = -4; row <= 4; row++) {
      for (let col = -4; col <= 4; col++) p.fill(oval(x + col * 62 + (row % 2) * 31, y + row * 54, 8, 8, 9, 0.15), '#f6e3b4', 0.85);
    }
    for (let i = 0; i < 50; i++) p.dab(x + between(r * 0.35, r), y + between(-r, r), between(60, 120), between(16, 30), 1.4, shade(PAPER, -0.45), 0.35);
  });
  // Ribbon round the middle and down the front.
  p.stroke(bezier([x - r + 4, y - 4], [x - r * 0.4, y + 40], [x + r * 0.4, y + 40], [x + r - 4, y - 4], 24), CORAL, 34, { taper: 0.1, vary: 0.08 });
  p.stroke(bezier([x, y - r + 8], [x - 22, y - r * 0.4], [x - 22, y + r * 0.4], [x, y + r - 6], 24), CORAL, 34, { taper: 0.1, vary: 0.08 });
  // The gathered paper and the bow.
  const top = y - r;
  p.painted([[x - 44, top - 46], [x - 12, top - 30], [x + 8, top - 52], [x + 26, top - 30], [x + 50, top - 42], [x + 20, top + 12], [x - 22, top + 12]], shade(PAPER, 0.18), { rough: 3, size: 16 });
  for (const d of [-1, 1]) {
    p.stroke(bezier([x, top + 6], [x + d * 60, top - 74], [x + d * 128, top - 22], [x + d * 6, top + 12], 26), CORAL, 24, { taper: 0.15, vary: 0.1 });
    p.stroke(bezier([x, top + 10], [x + d * 34, top + 34], [x + d * 42, top + 62], [x + d * 70, top + 80], 14), CORAL, 20, { taper: 0.5 });
  }
  p.painted(oval(x, top + 8, 21, 19, 12), shade(CORAL, 0.1), { rough: 1.5, size: 10 });
}

export function preview(canvas) {
  const [width, height] = SIZE;
  const p = createPainter(canvas, width, height);
  seed(12);
  p.sky();
  p.glow(445, 350, 330, '255,200,130', 0.42);
  p.glow(766, 350, 330, '255,200,130', 0.42);
  seed(13);
  p.ground([[-30, 530], [240, 500], [600, 522], [920, 498], [1230, 524], [1230, 660], [-30, 660]]);
  seed(14);
  p.falling(90, 520);

  // The wrapped globe on its walnut stand.
  p.shadow(766, 570, 180, 22);
  parcel(p, 766, 332, 148);
  const walnut = layer((q) => stand(q, finishes.walnut), ...BASE_SIZE);
  p.g.drawImage(walnut, 766 - 160, 464, 320, (320 * BASE_SIZE[1]) / BASE_SIZE[0]);

  // The lucky envelope, shut, from the same layers the gift itself opens. It has its own peach branch.
  const layers = [envelope.base, envelope.pocket, envelope.flap, (q) => envelope.seal(q, goat)].map((draw) => layer(draw, ...STAGE));
  const scale = 0.645;
  const middle = 450;
  for (const each of layers) p.g.drawImage(each, middle - 400 * scale, 578 - 905 * scale, STAGE[0] * scale, STAGE[1] * scale);
  p.finish({ grain: 6 });
}

