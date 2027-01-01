// The pictures a chat app shows beside a link, gifts still shut: one of each gift for its own
// address and one of all of them for the plain one. Chats often cut a picture to its middle square and
// draw it very small, so everything that matters stands close together there, and a gift on its own
// fills it. A gift is shown in its default style, never in the one the sender chose.
import { base as stand, finishes, BASE_SIZE } from './base.js';
import { between, bezier, oval, seed } from './brush.js';
import { cakes, candle, flame, wickOf } from './cakes.js';
import { boxes } from './chocolates.js';
import { STAGE as BOX_STAGE } from './chocolate-layout.js';
import * as envelope from './envelope.js';
import { STAGE } from './envelope-layout.js';
import { createPainter, shade } from './paint.js';
import { goat } from './seals/goat.js';
import { wrapped } from './wrapped.js';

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

// The first box of chocolates, shut and tied, from the layers the gift itself opens.
function chocolates() {
  const { tray, lid, ribbon, scale } = boxes[0];
  return [tray, lid, ...Object.values(ribbon())].map((draw) =>
    layer(
      (p) => {
        p.g.translate((BOX_STAGE[0] / 2) * (1 - scale), 0);
        p.g.scale(scale, scale);
        draw(p);
        p.g.resetTransform();
      },
      ...BOX_STAGE,
    ),
  );
}

// The first cake with every candle lit, as it is before anybody has touched it.
const cake = () =>
  layer(
    (p) => {
      const { cake, candles } = cakes[0];
      cake(p);
      candles.forEach((c, i) => {
        seed(700 + i);
        candle(p, c.x, c.y, c);
        seed(800 + i);
        flame(p, c.x, c.y - wickOf(c.h), i % 4);
      });
    },
    800,
    1000,
  );

// Each gift standing on the point (x, y), `size` times as large as its own drawing.
const gifts = {
  globe(p, x, y, size) {
    // The wrapped globe on its walnut stand.
    const walnut = layer((q) => stand(q, finishes.walnut), ...BASE_SIZE);
    p.shadow(x, y - 8 * size, 184 * size, 21 * size);
    p.g.save();
    p.g.translate(x, y - 197 * size);
    p.g.scale(size, size);
    parcel(p, 0, 0, 148);
    p.g.drawImage(walnut, -160, 132, 320, (320 * BASE_SIZE[1]) / BASE_SIZE[0]);
    p.g.restore();
  },
  // The lucky envelope. It has its own peach branch.
  envelope(p, x, y, size) {
    const layers = [envelope.base, envelope.pocket, envelope.flap, (q) => envelope.seal(q, goat)].map((draw) => layer(draw, ...STAGE));
    place(p, layers, STAGE, [400, 905], [x, y], size);
  },
  chocolates(p, x, y, size) {
    p.shadow(x, y - 12 * size, 350 * size, 45 * size);
    place(p, chocolates(), BOX_STAGE, [400, 920], [x, y], size);
  },
  cake(p, x, y, size) {
    for (const c of cakes[0].candles) p.glow(x + (c.x - 400) * size, y - (985 - c.y + wickOf(c.h) + 40) * size, 110 * size, '255,190,100', 0.55);
    place(p, [cake()], [800, 1000], [400, 956], [x, y], size);
  },
  // The bouquet in its paper. It brings its own shadow.
  flowers(p, x, y, size) {
    place(p, [wrapped()], [800, 980], [402, 940], [x, y], size);
  },
};

// Draws layers of a stage so that the point (atX, atY) of it lands on (x, y).
function place(p, layers, stage, [atX, atY], [x, y], scale) {
  for (const each of layers) p.g.drawImage(each, x - atX * scale, y - atY * scale, stage[0] * scale, stage[1] * scale);
}

// The night and the snow behind every picture, lit where the gifts stand.
function scene(canvas, lights, horizon) {
  const [width, height] = SIZE;
  const p = createPainter(canvas, width, height);
  seed(12);
  p.sky();
  for (const [x, y, r] of lights) p.glow(x, y, r, '255,200,130', 0.4);
  seed(13);
  p.ground([[-30, horizon + 16], [240, horizon - 16], [600, horizon], [920, horizon - 22], [1230, horizon + 6], [1230, 660], [-30, 660]]);
  seed(14);
  p.falling(90, horizon - 6);
  return p;
}

// Where a gift on its own stands, and how large it is painted to fill the middle square.
const ALONE = {
  globe: [600, 590, 1.3],
  envelope: [615, 602, 0.82],
  chocolates: [600, 596, 0.74],
  cake: [600, 604, 0.76],
  flowers: [600, 606, 0.7],
};

// `which` is a gift's path, or nothing for all together: three at the back, two in front.
export function preview(canvas, which) {
  let p;
  if (which) {
    p = scene(canvas, [[600, 330, 420]], 440);
    gifts[which](p, ...ALONE[which]);
  } else {
    p = scene(canvas, [[440, 470, 270], [760, 470, 270], [470, 190, 230], [735, 190, 230]], 330);
    gifts.globe(p, 412, 350, 0.66);
    gifts.cake(p, 790, 366, 0.37);
    gifts.flowers(p, 600, 372, 0.42);
    gifts.envelope(p, 462, 604, 0.43);
    gifts.chocolates(p, 738, 606, 0.37);
  }
  p.finish({ grain: 6 });
}
