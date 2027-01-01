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

// Which of the chosen flowers goes in a place, by how many were chosen.
export const kindAt = ({ two, three }, kinds) => kinds[[0, two, three][kinds.length - 1]];
// A flower's strip, placed in a window the size of one of its three views so that only that one shows.
export function view(kind, name) {
  const [x, y, width, height] = VIEWS[name];
  return `<img src="${art(kind)}" style="left:${percent(-x, width)};top:${percent(-y, height)};width:${percent(STRIP[0], width)};height:${percent(STRIP[1], height)}" alt="" draggable="false" />`;
}

// One flower of the bunch. `held` is how its wrapping holds it, for the stylesheet.
function flower(slot, kinds, i, held) {
  const kind = kindAt(slot, kinds);
  const [, , width, height] = VIEWS[slot.view];
  const [wide, high] = [width * slot.size, height * slot.size];
  const box = placeIn(PAPER.bunch)([slot.x - wide / 2, slot.y - high / 2, wide, high]);
  return `<span class="flower ${slot.x < PAPER.bunch[0] / 2 ? 'on-left' : 'on-right'}" style="${box};--turn:${turnOf(kind, slot)}rad;${held};--wait:${(i * 37) % 160}ms">${view(kind, slot.view)}</span>`;
}
// Flowers on a stalk stay upright; round ones may turn any way.
export const turnOf = (kind, { turn }) => (kind === 'rose' || kind === 'sunflower' || Math.abs(turn) < 0.6 ? turn : 0);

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

// Brings an element from `from`, a place on the screen, to where it now is. `as` is how it starts out.
export function bring(element, from, { as = '', easing = 'cubic-bezier(0.3, 1.2, 0.5, 1)' } = {}) {
  const to = element.getBoundingClientRect();
  const [x, y] = [from.x + from.width / 2 - to.x - to.width / 2, from.y + from.height / 2 - to.y - to.height / 2];
  const start = `translate(${x}px, ${y}px) scale(${from.width / to.width}) ${as}`;
  element.animate([{ transform: start }, { transform: 'none' }], { duration: 700, easing });
}
