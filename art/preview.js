// The pictures a chat app shows beside a link, gifts still shut: one of each gift for its own
// address and one of all of them for the plain one. Chats often cut a picture to its middle square and
// draw it very small, so everything that matters stands close together there, and a gift on its own
// fills it. A gift is shown in its default style, whatever the sender chose, unless that style has a
// page of its own (src/shared/gift-pages.js), and stands in that style's own room, which
// build-preview.mjs takes from the site itself.
import { base as stand, finishes, BASE_SIZE } from './base.js';
import { between, bezier, oval, seed } from './brush.js';
import { cakes, candle, flame, wickOf } from './cakes.js';
import { boxes } from './chocolates.js';
import { STAGE as BOX_STAGE } from './chocolate-layout.js';
import * as envelope from './envelope.js';
import { STAGE } from './envelope-layout.js';
import { createPainter, shade } from './paint.js';
import { goat } from './seals/goat.js';
import { STAGE as HAT_STAGE } from './hat.js';
import { STAGE as POT_STAGE } from './pot.js';
import { SIDE, STICKERS, sticker } from './stickers.js';
import { hatted, potted, wrapped } from './wrapped.js';

export const SIZE = [1200, 630];
const PAPER = '#efb23e', PAPER_SHADE = '#c47a1e', RIBBON = '#c8342f';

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
      for (let col = -4; col <= 4; col++) p.fill(oval(x + col * 62 + (row % 2) * 31, y + row * 54, 8, 8, 9, 0.15), '#fff1c9', 0.9);
    }
    // Rounder towards the right, a little darker each time.
    for (const [from, tint] of [[0.3, 0], [0.52, -0.12], [0.74, -0.24]]) {
      for (let i = 0; i < 26; i++) {
        const down = between(-1, 1);
        p.dab(x + r * (Math.sqrt(1 - down * down * 0.8) * between(from, 1)), y + down * r, between(50, 100), between(14, 26), 1.57 + down * 0.7, shade(PAPER_SHADE, tint), 0.3);
      }
    }
  });
  // Ribbon round the middle and down the front.
  p.stroke(bezier([x - r + 4, y - 4], [x - r * 0.4, y + 40], [x + r * 0.4, y + 40], [x + r - 4, y - 4], 24), RIBBON, 34, { taper: 0.1, vary: 0.08 });
  p.stroke(bezier([x, y - r + 8], [x - 22, y - r * 0.4], [x - 22, y + r * 0.4], [x, y + r - 6], 24), RIBBON, 34, { taper: 0.1, vary: 0.08 });
  // Light along one side of each, as on the other gifts' ribbons.
  p.stroke(bezier([x - r + 12, y - 12], [x - r * 0.4, y + 30], [x + r * 0.4, y + 30], [x + r - 12, y - 12], 24), shade(RIBBON, 0.28), 6);
  p.stroke(bezier([x - 8, y - r + 20], [x - 31, y - r * 0.4], [x - 31, y + r * 0.4], [x - 9, y + r - 14], 24), shade(RIBBON, 0.28), 6);
  // The gathered paper and the bow.
  const top = y - r;
  p.painted([[x - 44, top - 46], [x - 12, top - 30], [x + 8, top - 52], [x + 26, top - 30], [x + 50, top - 42], [x + 20, top + 12], [x - 22, top + 12]], shade(PAPER, 0.18), { rough: 3, size: 16 });
  for (const d of [-1, 1]) {
    p.stroke(bezier([x, top + 6], [x + d * 60, top - 74], [x + d * 128, top - 22], [x + d * 6, top + 12], 26), RIBBON, 24, { taper: 0.15, vary: 0.1 });
    p.stroke(bezier([x + d * 18, top - 12], [x + d * 58, top - 62], [x + d * 92, top - 50], [x + d * 84, top - 26], 20), shade(RIBBON, 0.28), 5);
    p.stroke(bezier([x + d * 20, top + 8], [x + d * 50, top + 4], [x + d * 70, top - 10], [x + d * 82, top - 22], 16), shade(RIBBON, -0.35), 6);
    p.stroke(bezier([x, top + 10], [x + d * 34, top + 34], [x + d * 42, top + 62], [x + d * 70, top + 80], 14), RIBBON, 20, { taper: 0.5 });
  }
  p.painted(oval(x, top + 8, 21, 19, 12), shade(RIBBON, 0.1), { rough: 1.5, size: 10 });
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

// What a gift throws on its table: the same dark as under the ones that bring their own.
const shadow = (p, x, y, rx, ry) => p.fill(oval(x, y, rx, ry, 22, 0.08), '#14060c', 0.32);

// Each gift standing on the point (x, y), `size` times as large as its own drawing.
const gifts = {
  globe(p, x, y, size) {
    // The wrapped globe on its walnut stand.
    const walnut = layer((q) => stand(q, finishes.walnut), ...BASE_SIZE);
    shadow(p, x, y - 8 * size, 184 * size, 21 * size);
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
    shadow(p, x, y - 12 * size, 350 * size, 45 * size);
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
  'flowers-hat'(p, x, y, size) {
    shadow(p, x, y - 12 * size, 130 * size, 20 * size);
    place(p, [hatted()], HAT_STAGE, [404, 960], [x, y], size);
  },
  'flowers-pot'(p, x, y, size) {
    place(p, [potted()], POT_STAGE, [400, 1160], [x, y], size);
  },
  // A thank-you: its sticker, large, over a shadow of its own shape.
  ...Object.fromEntries(STICKERS.map((name) => [`thanks-${name}`, (p, x, y, size) => {
    const cut = sticker(name, size);
    p.g.save();
    p.g.filter = 'brightness(0)';
    p.g.globalAlpha = 0.3;
    p.g.drawImage(cut, x - (SIDE * size) / 2 + 7, y - SIDE * size + 11);
    p.g.restore();
    p.g.drawImage(cut, x - (SIDE * size) / 2, y - SIDE * size);
  }])),
};

// Draws layers of a stage so that the point (atX, atY) of it lands on (x, y).
function place(p, layers, stage, [atX, atY], [x, y], scale) {
  for (const each of layers) p.g.drawImage(each, x - atX * scale, y - atY * scale, stage[0] * scale, stage[1] * scale);
}

// Where each picture's gifts stand, [x, y, size], drawn from the back, and the room about them: how far
// down the table begins, and the round on the wall as [x, y, across]. A gift on its own fills the middle
// square. All together, the bouquet stands between two at the back and two in front.
export const PICTURES = {
  globe: { table: 520, round: [600, 300, 580], gifts: { globe: [600, 590, 1.3] } },
  envelope: { table: 470, round: [600, 300, 580], gifts: { envelope: [596, 598, 0.78] } },
  chocolates: { table: 380, round: [600, 290, 580], gifts: { chocolates: [600, 596, 0.74] } },
  cake: { table: 510, round: [600, 300, 580], gifts: { cake: [600, 604, 0.76] } },
  flowers: { table: 510, round: [600, 300, 580], gifts: { flowers: [600, 606, 0.66] } },
  'flowers-hat': { table: 510, round: [600, 300, 580], gifts: { 'flowers-hat': [600, 606, 0.66] } },
  'flowers-pot': { table: 510, round: [600, 300, 580], gifts: { 'flowers-pot': [600, 606, 0.6] } },
  ...Object.fromEntries(STICKERS.map((name) => [`thanks-${name}`, { table: 440, round: [600, 304, 580], gifts: { [`thanks-${name}`]: [600, 568, 1.7] } }])),
  all: {
    table: 270,
    round: [600, 300, 580],
    gifts: {
      globe: [388, 314, 0.6],
      cake: [804, 318, 0.32],
      flowers: [598, 428, 0.38],
      envelope: [420, 606, 0.37],
      chocolates: [772, 608, 0.35],
    },
  },
};

// `room` is a picture of the empty room, as large as this one.
export function preview(canvas, name, room) {
  const p = createPainter(canvas, ...SIZE);
  p.g.drawImage(room, 0, 0, ...SIZE);
  for (const [gift, at] of Object.entries(PICTURES[name].gifts)) gifts[gift](p, ...at);
  p.finish({ vignette: false, grain: 6 });
}
