// Flowers, in the sender's own mix of one to three kinds. They come wrapped in paper (paper.js), under a
// conical hat (hat.js) or in bud in a pot to water (pot.js). Each way has its own page colours; the
// flowers and the rest of the link are the same for all.
import './style.css';
import { FLOWERS } from '../../../art/flower-layout.js';
import { GIFT_PAGES } from '../../shared/gift-pages.js';
import { art } from './bunch.js';
import { givenHat, mountHat } from './hat.js';
import { givenPaper, mountPaper } from './paper.js';
import { givenPot, mountPot } from './pot.js';

// How they are given, the default first. A sent link names it unless it is the default, so only ever
// add, at the end.
const ways = ['paper', 'hat', 'pot'];
const mounts = { paper: mountPaper, hat: mountHat, pot: mountPot };
const givens = { paper: givenPaper, hat: givenHat, pot: givenPot };
const MOST = 3;
const BUNCH = 'rose.daisy';
const limits = { name: 40, message: 300 };

const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;

// The names in a link, such as "rose.daisy": one to three different flowers, in whatever order.
function parseFlowers(value) {
  const kinds = typeof value === 'string' ? value.split('.') : [];
  const good = kinds.length >= 1 && kinds.length <= MOST && new Set(kinds).size === kinds.length && kinds.every((kind) => FLOWERS.includes(kind));
  return good ? kinds : null;
}

// Link data is untrusted: accept only the exact shape this gift writes.
function parse(data, extra) {
  const { w = ways[0], f = BUNCH, n, m } = data ?? {};
  const kinds = parseFlowers(f);
  if (!ways.includes(w) || !kinds || extra !== undefined || !isText(n, limits.name) || !isText(m, limits.message)) return null;
  // One Unicode form for display: the font has whole Vietnamese letters, not every separate mark.
  return { w, kinds, n: n.normalize('NFC'), m: m.normalize('NFC') };
}

export default {
  id: 'flowers',
  title: 'flowers.title',
  lead: ({ w = ways[0] }) => `flowers.lead.${w}`,
  icon: () => `<img class="boxed" src="${art('paper-thumb')}" alt="" draggable="false" />`,
  choices: [
    { key: 'w', name: 'way', label: 'flowers.way', values: ways, fallback: ways[0] },
    { key: 'f', name: 'flower', label: 'flowers.flower', values: FLOWERS, fallback: BUNCH, most: MOST, columns: 3 },
  ],
  picture: (field, value) => `<img class="boxed" src="${art(`${value}-thumb`)}" alt="" draggable="false" />`,
  // The page takes its colours from the way they are given, not from the flowers.
  theme: GIFT_PAGES.flowers.theme,
  // What falls across the page behind it.
  falling: { kind: 'petals', size: [8, 14], seconds: [18, 30] },
  limits,
  parse,
  mount: (container, data, options) => mounts[data.w](container, data, options),
  looks: ['w', 'f'],
  given: (data) => {
    const { markup, ...rest } = givens[data.w](data);
    return { ...rest, markup: `<div class="flower-stage" data-way="${data.w}">${markup}</div>` };
  },
};
