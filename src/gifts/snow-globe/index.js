import './style.css';
import { html, prefersReducedMotion, setOwnText } from '../../shared/dom.js';
import { GIFT_PAGES } from '../../shared/gift-pages.js';
import { setText } from '../../shared/i18n.js';
import { holdPictures } from '../../shared/loading.js';
import { createParticles } from '../../shared/particles.js';
import { decodeDrawing } from './drawing.js';
import { createDrawPad } from './drawpad.js';
import { bindKeepsake, keepsakeCard, presents, winterKeepsakes as keepsakes } from './keepsake.js';
import { unfoldLetter } from './letter.js';
import { idleLife, styleLife } from './life.js';
import { watchShake } from './shake.js';
import { snowflakeSvg } from './snowflake.js';

// Painted by `npm run art`; only the pictures a page shows are downloaded.
const files = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' });
const art = (name) => files[`./art/${name}.webp`];

const scenes = ['village', 'hanoi', 'cat'];
const bases = ['walnut', 'lacquer', 'brass', 'celadon'];
const limits = { name: 40, message: 300 };
const pencil =
  '<svg viewBox="0 0 64 64" fill="none" stroke="#fdf3dc" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 48l3-11 22-22 8 8-22 22zM36 20l8 8"/><path d="M14 56c8-6 14 3 22-1s9-4 14-2"/></svg>';

const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;

// Link data is untrusted: accept only the exact shape this gift writes.
function parse(data, extra) {
  // Links made before there was a choice of base or keepsake have none: walnut and the snowflake.
  const { s, b = 'walnut', k = 'flake', n, m } = data ?? {};
  if (!scenes.includes(s) || !bases.includes(b) || !keepsakes.includes(k) || !isText(n, limits.name) || !isText(m, limits.message)) return null;
  // A drawing travels beside the data, and only a drawing keepsake has one.
  const strokes = k === 'draw' ? decodeDrawing(extra) : null;
  if (k === 'draw' ? !strokes : extra !== undefined) return null;
  // One Unicode form for display: the font has whole Vietnamese letters, not every separate mark.
  return { s, b, k, n: n.normalize('NFC'), m: m.normalize('NFC'), strokes };
}

// The globe itself with its snow settled, as the sender sees it again in a thank-you.
function given({ s, b }) {
  return {
    ratio: 0.86,
    stands: 0.91,
    shape: 'globe',
    markup: `<div class="globe-wrap"><span class="globe"><span class="scene"><img src="${art(s)}" alt="" draggable="false" /></span>${idleLife(s, art)}<span class="glass"></span></span>${stand(b)}</div>`,
    dress: styleLife,
  };
}
const stand = (b) => `<img class="stand" src="${art(`base-${b}`)}" width="720" height="150" alt="" draggable="false" />`;

// `locked` is the gift before its time: it can be played with, but holds no message and will not open.
function mount(container, { s, b, k, n, m, strokes }, { sendBackUrl, onSendBack, locked = false, onPeek, onOpen }) {
  const reducedMotion = prefersReducedMotion();
  container.append(
    html(`
      <div class="globe-stage" data-state="closed">
        <h1 class="for"><span data-i18n="snow-globe.for"></span> <bdi id="who"></bdi></h1>
        <div class="globe-wrap" data-gift="0" data-stands="0.91">
          <span class="halo" aria-hidden="true"></span>
          <button type="button" class="globe" data-i18n-attr="aria-label:snow-globe.globeLabel">
            <span class="scene"><img src="${art(s)}" alt="" draggable="false" /></span>
            ${idleLife(s, art)}
            <span class="warm" aria-hidden="true"></span>
            <canvas aria-hidden="true"></canvas>
            <span class="glint" aria-hidden="true"></span>
            <span class="glass" aria-hidden="true"></span>
          </button>
          ${stand(b)}
        </div>
        <p class="hint" id="hint" role="status"></p>
        <button type="button" class="button" id="motion" data-i18n="snow-globe.enableShake" hidden></button>
        <article class="card framed" id="card" hidden tabindex="-1">
          <div class="sheet"><p class="message" id="text"></p></div>
          ${keepsakeCard(k)}
          <a class="button primary" id="send-back" draggable="false" data-i18n="snow-globe.sendBack"></a>
        </article>
      </div>
    `),
  );

  const $ = (selector) => container.querySelector(selector);
  const stage = $('.globe-stage');
  const globe = $('.globe');
  styleLife(globe);
  const card = $('#card');
  const hint = $('#hint');
  setOwnText($('#who'), n);
  const keepsake = bindKeepsake(card, k, { name: n, strokes, art }, reducedMotion);
  // The globe and its stand come in together; until then a wrapped shape stands in for them.
  const waiting = holdPictures($('.globe-wrap'), {
    art: [globe, $('.stand')],
    shape: 'globe',
    after: $('.globe-wrap'),
    // Straight to the message, for when the pictures will not come.
    onSkip: () => {
      stage.dataset.state = 'stirring';
      open();
    },
  });
  waiting.allowSkip(!locked);
  // A tap or a key press shows the whole letter at once.
  let showAll = () => {};
  $('#send-back').href = sendBackUrl;
  $('#send-back').addEventListener('click', onSendBack);
  function open() {
    // Only a stirred globe opens: snow still settling from before the unlock does not count.
    if (stage.dataset.state !== 'stirring') return;
    stage.dataset.state = 'open';
    waiting.allowSkip(false);
    onOpen?.();
    // A drawing starts once the words are all there, so the two never compete.
    keepsake.reveal({ later: true });
    card.hidden = false;
    hint.hidden = true;
    $('#motion').hidden = true;
    card.focus({ preventScroll: true });
    if (reducedMotion) keepsake.draw();
    else showAll = unfoldLetter(card, $('#text'), keepsake.draw);
    // Only as far as the message, so the scene stays on screen with it.
    $('#text').scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  const particles = createParticles($('canvas'), { reducedMotion, onSettle: open });
  const skip = () => showAll();
  stage.addEventListener('click', skip);
  stage.addEventListener('keydown', skip);

  // Nothing moves while the page is hidden, nor the globe once the reader has scrolled past it.
  let offScreen = false;
  const rest = () => {
    const resting = document.hidden || offScreen;
    stage.toggleAttribute('data-paused', resting);
    particles.pause(document.hidden || (offScreen && stage.dataset.state === 'open'));
  };
  const watcher = new IntersectionObserver(([entry]) => {
    offScreen = !entry.isIntersecting;
    rest();
  });
  watcher.observe(globe);
  document.addEventListener('visibilitychange', rest);
  rest();

  function stir(strength, pushX, pushY) {
    if (locked) {
      particles.stir(strength, pushX, pushY);
      if (!reducedMotion && !$('.globe-wrap').getAnimations().length) {
        $('.globe-wrap').animate(
          ['0deg', '-3deg', '2.5deg', '-1deg', '0deg'].map((angle) => ({ transform: `rotate(${angle})` })),
          { duration: 700, easing: 'ease-in-out' },
        );
      }
      onPeek?.();
      return;
    }
    keepsake.fetch();
    if (stage.dataset.state === 'closed') {
      stage.dataset.state = 'stirring';
      setText(hint, 'snow-globe.settling');
    }
    particles.stir(strength, pushX, pushY);
  }

  // Taps and Enter/Space arrive as clicks; dragging is followed separately.
  globe.addEventListener('click', () => stir(1));
  // A mouse drag that starts on the gift must not sweep up the text around it.
  $('.globe-wrap').addEventListener('mousedown', (event) => event.preventDefault());
  let last = null;
  globe.addEventListener('pointerdown', (event) => {
    last = { x: event.clientX, y: event.clientY };
  });
  globe.addEventListener('pointermove', (event) => {
    if (!last) return;
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 12) return;
    last = { x: event.clientX, y: event.clientY };
    stir(Math.min(distance / 120, 0.5), dx / 120, dy / 120);
  });
  const endDrag = () => {
    last = null;
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  let stopShake = () => {};
  // Also what turns a waiting gift into the real one, where it stands.
  function unlock() {
    locked = false;
    waiting.allowSkip(true);
    setOwnText($('#text'), m);
    hint.hidden = false;
    // Only promise shaking once the device has shown it can.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const setHint = (key) => {
      if (stage.dataset.state === 'closed') setText(hint, key);
    };
    setHint('snow-globe.hint');
    stopShake = watchShake({
      button: $('#motion'),
      touch,
      onShake: () => stir(0.6),
      onReady: () => setHint(touch ? 'snow-globe.hintShake' : 'snow-globe.hint'),
      onDenied: () => setHint('snow-globe.shakeDenied'),
    });
  }
  if (locked) hint.hidden = true;
  else unlock();

  const cleanup = () => {
    watcher.disconnect();
    waiting.stop();
    document.removeEventListener('visibilitychange', rest);
    keepsake.stop();
    stopShake();
    particles.destroy();
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
  };
  cleanup.unlock = unlock;
  return cleanup;
}

export default {
  id: 'snow-globe',
  title: 'create.title',
  lead: 'create.lead',
  // Its picture in the gift picker.
  icon: () => `<img src="${art('village-thumb')}" alt="" draggable="false" />`,
  choices: [
    { key: 's', name: 'scene', label: 'create.scene', values: scenes },
    { key: 'b', name: 'base', label: 'snow-globe.base', values: bases, fallback: 'walnut' },
    { key: 'k', name: 'keepsake', label: 'create.keepsake', values: keepsakes, fallback: 'flake', columns: 4, after: true },
  ],
  picture(field, value, { n = '' } = {}) {
    if (value === 'flake') return snowflakeSvg(n);
    if (value === 'draw') return pencil;
    const file = field === 'base' ? `base-${value}` : presents.includes(value) ? `keep-${value}-thumb` : `${value}-thumb`;
    return `<img src="${art(file)}" alt="" draggable="false" />`;
  },
  // The one choice with something of its own to fill in, sent in the link beside the data.
  editor: { field: 'keepsake', value: 'draw', create: createDrawPad },
  theme: GIFT_PAGES['snow-globe'].theme,
  // What falls across the page behind it.
  falling: { kind: 'snow', size: [6, 13], seconds: [18, 32] },
  limits,
  parse,
  mount,
  looks: ['s', 'b'],
  given,
};
