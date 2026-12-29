// Sketches only: the three cakes, lit, as trimmed canvases for the line-ups.
import { createPainter } from '../paint.js';
import { seed } from '../brush.js';
import { cakes, candle, flame, wickOf } from './cakes.js';
import { trim } from './lineup.js';

export async function cakeGifts() {
  return cakes.map((cake) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 1000 });
    const g = canvas.getContext('2d');
    const layer = (draw, grain) => {
      const one = document.createElement('canvas');
      const p = createPainter(one, 800, 1000);
      draw(p);
      p.finish({ vignette: false, grain });
      g.drawImage(one, 0, 0);
    };
    layer(cake.cake, 9);
    cake.candles.forEach((c, i) => layer((p) => { seed(700 + i); candle(p, c.x, c.y, c); }, 9));
    cake.candles.forEach((c, i) => layer((p) => { seed(800 + i); flame(p, c.x, c.y - wickOf(c.h), c.h < 100 ? 0.9 : 1); }, 9));
    return [cake.id, trim(canvas)];
  });
}
