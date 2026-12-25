import './style.css';
import { canvasBlob, downloadBlob, html, prefersReducedMotion } from '../../shared/dom.js';
import { setText } from '../../shared/i18n.js';
import { createParticles } from '../../shared/particles.js';
import { snowflakeImage, snowflakeSvg } from './snowflake.js';
import { watchShake } from './shake.js';

// Painted by `npm run art`; only the pictures a page shows are downloaded.
const files = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' });
const art = (name) => files[`./art/${name}.webp`];

const scenes = ['village', 'hanoi', 'cat'];
const bases = ['walnut', 'lacquer', 'brass', 'celadon'];
const limits = { name: 40, message: 300 };

const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;

// Link data is untrusted: accept only the exact shape this gift writes.
function parse(data) {
  // Links made before there was a choice of base have none: they keep the walnut one.
  const { s, b = 'walnut', n, m } = data ?? {};
  if (!scenes.includes(s) || !bases.includes(b) || !isText(n, limits.name) || !isText(m, limits.message)) return null;
  return { s, b, n, m };
}

function mount(container, { s, b, n, m }, { sendBackUrl, onSendBack }) {
  const reducedMotion = prefersReducedMotion();
  container.append(
    html(`
      <div class="globe-stage" data-state="closed">
        <h1 class="for"><span data-i18n="snow-globe.for"></span> <span id="who"></span></h1>
        <div class="globe-wrap">
          <button type="button" class="globe" data-i18n-attr="aria-label:snow-globe.globeLabel">
            <span class="scene"><img src="${art(s)}" alt="" /></span>
            <canvas aria-hidden="true"></canvas>
            <span class="glass" aria-hidden="true"></span>
          </button>
          <img class="stand" src="${art(`base-${b}`)}" alt="" />
        </div>
        <p class="hint" id="hint" role="status"></p>
        <button type="button" class="button" id="motion" data-i18n="snow-globe.enableShake" hidden></button>
        <article class="card" id="card" hidden tabindex="-1">
          <p class="message" id="text"></p>
          <figure class="flake">
            <div id="flake"></div>
            <figcaption data-i18n="snow-globe.flakeCaption"></figcaption>
          </figure>
          <button type="button" class="button" id="download" data-i18n="snow-globe.downloadFlake"></button>
          <a class="button primary" id="send-back" data-i18n="snow-globe.sendBack"></a>
        </article>
      </div>
    `),
  );

  const $ = (selector) => container.querySelector(selector);
  const stage = $('.globe-stage');
  const globe = $('.globe');
  const card = $('#card');
  const hint = $('#hint');
  $('#who').textContent = n;
  $('#text').textContent = m;
  $('#flake').innerHTML = snowflakeSvg(n);
  $('#send-back').href = sendBackUrl;
  $('#send-back').addEventListener('click', onSendBack);
  $('#download').addEventListener('click', async () => {
    downloadBlob(await canvasBlob(await snowflakeImage(n)), 'snowflake.png');
  });

  function open() {
    if (stage.dataset.state === 'open') return;
    stage.dataset.state = 'open';
    card.hidden = false;
    hint.hidden = true;
    $('#motion').hidden = true;
    card.focus({ preventScroll: true });
    // Only as far as the message, so the scene stays on screen with it.
    $('#text').scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  const particles = createParticles($('canvas'), { reducedMotion, onSettle: open });

  function stir(strength, pushX, pushY) {
    if (stage.dataset.state === 'closed') {
      stage.dataset.state = 'stirring';
      setText(hint, 'snow-globe.settling');
    }
    particles.stir(strength, pushX, pushY);
  }

  // Taps and Enter/Space arrive as clicks; dragging is followed separately.
  globe.addEventListener('click', () => stir(1));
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

  // Only promise shaking once the device has shown it can.
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const setHint = (key) => {
    if (stage.dataset.state === 'closed') setText(hint, key);
  };
  setHint('snow-globe.hint');
  const stopShake = watchShake({
    button: $('#motion'),
    touch,
    onShake: () => stir(0.6),
    onReady: () => setHint(touch ? 'snow-globe.hintShake' : 'snow-globe.hint'),
    onDenied: () => setHint('snow-globe.shakeDenied'),
  });

  return () => {
    stopShake();
    particles.destroy();
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
  };
}

export default {
  id: 'snow-globe',
  choices: [
    { key: 's', name: 'scene', label: 'create.scene', values: scenes },
    { key: 'b', name: 'base', label: 'snow-globe.base', values: bases, fallback: 'walnut' },
  ],
  picture: (field, value) => `<img src="${art(field === 'base' ? `base-${value}` : `${value}-thumb`)}" alt="" />`,
  theme: (data) => data.s,
  limits,
  parse,
  mount,
};
