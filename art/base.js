// The stand under the globe, in the same paint: four finishes.
import { between, seed } from './brush.js';
import { shade } from './paint.js';

export const BASE_SIZE = [720, 150];

export const finishes = {
  walnut: { wood: '#80482a', band: '#e3b765', grain: true },
  lacquer: { wood: '#a8262e', band: '#efc25a', grain: false },
  brass: { wood: '#bc9240', band: '#fbe9ad', grain: false },
  celadon: { wood: '#6fa494', band: '#f1ece0', grain: false },
};

export function base(p, { wood, band, grain }) {
  seed(57);
  const body = [[72, 8], [360, 3], [648, 8], [672, 56], [712, 130], [694, 144], [360, 148], [26, 144], [8, 130], [48, 56]];
  const edge = p.painted(body, wood, { rough: 3, size: 26, angle: 0.02, tone: grain ? 0.28 : 0.14, light: false });
  p.clip(edge, () => {
    // Round it off: dark at the sides, a soft shine left of centre.
    for (const [x, w, c, a] of [[0, 120, shade(wood, -0.55), 0.7], [600, 120, shade(wood, -0.6), 0.75], [180, 110, shade(wood, 0.45), 0.4]]) {
      for (let i = 0; i < 26; i++) p.dab(x + between(0, w), between(0, 150), between(60, 120), between(14, 26), 1.57 + between(-0.12, 0.12), c, a * 0.5);
    }
    if (grain) for (let i = 0; i < 26; i++) p.dab(between(40, 680), between(16, 140), between(60, 170), between(2, 4), between(-0.06, 0.06), shade(wood, -0.45), 0.75);
  });
  p.stroke([[52, 76], [200, 82], [360, 84], [520, 82], [670, 76]], band, 15, { taper: 0.15, vary: 0.15 });
  p.stroke([[84, 15], [220, 12], [400, 13]], shade(wood, 0.5), 7);
  p.stroke([[30, 134], [360, 140], [692, 133]], shade(wood, -0.45), 9);
}
