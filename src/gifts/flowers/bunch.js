// What every way of giving the flowers shares: their pictures, and the bunch made up from them.
import { PAPER, STRIP, VIEWS } from '../../../art/flower-layout.js';
import { onLanguageChange, t } from '../../shared/i18n.js';

// Painted by `npm run art`; only the pictures of the chosen flowers and way are downloaded.
const files = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' });
export const art = (name) => files[`./art/${name}.webp`];

export const percent = (value, whole) => `${(value / whole) * 100}%`;
export const placeIn = ([across, down]) => ([x, y, width, height]) =>
  `left:${percent(x, across)};top:${percent(y, down)};width:${percent(width, across)};height:${percent(height, down)}`;
export const clamp = (value) => Math.min(Math.max(value, 0), 1);

// One flower of the bunch: a window onto its kind's strip, showing one of the three views. `held` is how
// its wrapping holds it, for the stylesheet.
function flower(slot, kinds, i, held) {
  const kind = kinds[[0, slot.two, slot.three][kinds.length - 1]];
  const [x, y, width, height] = VIEWS[slot.view];
  const [wide, high] = [width * slot.size, height * slot.size];
  const box = placeIn(PAPER.bunch)([slot.x - wide / 2, slot.y - high / 2, wide, high]);
  // Flowers on a stalk stay upright; round ones may turn any way.
  const turn = kind === 'rose' || kind === 'sunflower' || Math.abs(slot.turn) < 0.6 ? slot.turn : 0;
  return `<span class="flower ${slot.x < PAPER.bunch[0] / 2 ? 'on-left' : 'on-right'}" style="${box};--turn:${turn}rad;${held};--wait:${(i * 37) % 160}ms">
    <img src="${art(kind)}" style="left:${percent(-x, width)};top:${percent(-y, height)};width:${percent(STRIP[0], width)};height:${percent(STRIP[1], height)}" alt="" draggable="false" /></span>`;
}

// A length on the bunch's own 800 across.
export const onBunch = (length) => `${length / (PAPER.bunch[0] / 100)}cqw`;

// The stems and the flowers on them.
export const bunch = (kinds, held) => `
  <img class="stems" src="${art('paper-stems')}" style="${placeIn(PAPER.bunch)(PAPER.boxes.stems)}" alt="" draggable="false" />
  ${PAPER.slots.map((slot, i) => flower(slot, kinds, i, held(slot, i))).join('')}`;

// The flowers by name, for whoever cannot see them, once they are out.
export function nameFlowers(element, kinds) {
  const name = () => element.setAttribute('aria-label', t('flowers.bunchLabel').replace('{flowers}', kinds.map((kind) => t(`flowers.flower.${kind}`)).join(', ')));
  name();
  return onLanguageChange(name);
}

// Lets go of the flowers: each springs up, one after another.
export function spring(flowers) {
  for (const each of flowers.querySelectorAll('.flower')) {
    const turn = `rotate(${each.style.getPropertyValue('--turn')})`;
    each.animate(
      [{ transform: `${turn} scale(0.45)` }, { transform: `${turn} scale(1.16)`, offset: 0.6 }, { transform: `${turn} scale(1)` }],
      { duration: 620, delay: 120 + parseFloat(each.style.getPropertyValue('--wait')), easing: 'ease-out', fill: 'backwards' },
    );
  }
}
