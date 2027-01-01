// The bouquet still shut in its paper, as one picture: for the create page and the link previews.
import { BUNCH, IN_PAPER, MIDDLE, SLOTS, STAGE, drawnIn, layers, stems } from './bouquet.js';
import { STRIP, VIEWS, strip } from './flowers.js';
import { createPainter } from './paint.js';

const layer = (draw, [width, height]) => {
  const canvas = document.createElement('canvas');
  const painter = createPainter(canvas, width, height);
  draw(painter);
  painter.finish({ vignette: false, grain: 6 });
  return canvas;
};

export function wrapped(kinds = ['rose', 'daisy']) {
  const canvas = Object.assign(document.createElement('canvas'), { width: STAGE[0], height: STAGE[1] });
  const g = canvas.getContext('2d');
  const strips = kinds.map((name) => layer((p) => strip(p, name), STRIP));
  const side = layer(layers.side, STAGE);
  g.drawImage(layer(layers.back, STAGE), 0, 0);
  g.save();
  // Nothing of the bunch shows under the raffia.
  g.beginPath();
  g.rect(0, 0, STAGE[0], 740);
  g.clip();
  g.translate(IN_PAPER.knot[0], IN_PAPER.knot[1] + IN_PAPER.sunk);
  g.scale(IN_PAPER.scale, IN_PAPER.scale);
  g.save();
  g.scale(0.36, 1);
  g.drawImage(layer(stems, BUNCH), -400, -700);
  g.restore();
  for (const slot of SLOTS) {
    const [x, y, size, turn, view, two] = slot;
    const [sx, sy, w, h] = VIEWS[view];
    g.save();
    g.translate(x - drawnIn(slot) - 400, y - 700);
    g.rotate(turn);
    g.scale(size, size);
    g.drawImage(strips[two % kinds.length], sx, sy, w, h, -w / 2, -h / 2, w, h);
    g.restore();
  }
  g.restore();
  g.save();
  g.translate(2 * MIDDLE, 0);
  g.scale(-1, 1);
  g.filter = 'brightness(0.92)';
  g.drawImage(side, 0, 0);
  g.restore();
  g.drawImage(side, 0, 0);
  g.drawImage(layer(layers.tie, STAGE), 0, 0);
  return canvas;
}
