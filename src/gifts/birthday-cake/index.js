// A birthday cake: tap its candles out one by one. When the last is out, the wish appears in the
// cake's own way: on a topper, among the stars, or under a string of bunting.
import './style.css';
import { CAKES } from '../../../art/cake-layout.js';
import { html, prefersReducedMotion, setOwnText } from '../../shared/dom.js';
import { GIFT_PAGES } from '../../shared/gift-pages.js';
import { onLanguageChange, setText, t } from '../../shared/i18n.js';
import { holdPictures } from '../../shared/loading.js';

// Painted by `npm run art`; only the chosen cake's pictures are downloaded.
const files = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' });
const art = (name) => files[`./art/${name}.webp`];

// The cakes a sender can choose, the default first. A sent link names its cake, so only ever add.
const cakes = Object.keys(CAKES);
// How each shows the wish.
const wishes = { strawberry: 'card', midnight: 'stars', cupcakes: 'bunting' };
const limits = { name: 40, message: 300 };
// A moment to watch the last wisp of smoke before the wish comes.
const LAST_SMOKE_MS = 900;
const FLAME_FRAMES = 4;
// A message this short is written larger.
const SHORT = 40;

const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;

// Link data is untrusted: accept only the exact shape this gift writes.
function parse(data, extra) {
  const { c = cakes[0], n, m } = data ?? {};
  if (!cakes.includes(c) || extra !== undefined || !isText(n, limits.name) || !isText(m, limits.message)) return null;
  // One Unicode form for display: the font has whole Vietnamese letters, not every separate mark.
  return { c, n: n.normalize('NFC'), m: m.normalize('NFC') };
}

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);

function paintings(c) {
  const layout = CAKES[c];
  const [, viewTop, width, height] = layout.view;
  const place = ([x, y, w, h]) => `left:${(x / width) * 100}%;top:${((y - viewTop) / height) * 100}%;width:${(w / width) * 100}%;height:${(h / height) * 100}%`;
  // A window onto the cake's sheet of pieces, showing `across` units of one of them.
  const cut = (name, across) => {
    const [x, y, w, h] = layout.pieces[name];
    const [sheetWide, sheetHigh] = layout.sheet;
    const shown = across ?? w;
    return `<span class="window"><img src="${art(`${c}-pieces`)}" style="left:${(-x / shown) * 100}%;top:${(-y / h) * 100}%;width:${(sheetWide / shown) * 100}%;height:${(sheetHigh / h) * 100}%" alt="" draggable="false" /></span>`;
  };
  const body = `<img class="body" src="${art(`${c}-cake`)}" style="${place(layout.cake)}" alt="" draggable="false" />`;
  return { layout, viewTop, width, height, place, cut, body };
}

// The cake with its candles blown out, as the sender sees it again in a thank-you.
function given({ c }) {
  const { layout, width, height, place, cut, body } = paintings(c);
  const candles = layout.candles.map(({ kind, candle, smoke }) => `<span class="candle" style="${place(candle)}">${cut(kind)}</span><span class="smoke out" style="${place(smoke)}">${cut('smoke')}</span>`).join('');
  return { ratio: width / height, stands: 0.84, shape: 'cake', markup: `<div class="cake" style="--lit:0"><div class="picture-stack">${body}${candles}</div></div>` };
}

// `locked` is the gift before its time: it can be played with, but holds no message and will not open.
function mount(container, { c, n, m }, { sendBackUrl, onSendBack, locked = false, onPeek, onOpen }) {
  const reducedMotion = prefersReducedMotion();
  const wish = wishes[c];
  const { layout, viewTop, width, height, place, cut, body } = paintings(c);
  const flameWide = layout.pieces.flames[2] / FLAME_FRAMES;
  const candles = layout.candles
    .map(({ kind, candle, flame, smoke }, i) => {
      // A glow around the flame, about three times as wide.
      const aura = [flame[0] - flame[2], flame[1] - flame[3] * 0.1, flame[2] * 3, flame[3] * 1.3];
      // No two flames move together.
      const pace = `--beat:${0.48 + (i % 3) * 0.07}s;--sway:${1.7 + ((i * 5) % 7) * 0.23}s;--wait:${-i * 0.37}s`;
      return `<span class="candle" style="${place(candle)}">${cut(kind)}</span>
        <span class="aura" data-candle="${i}" style="${place(aura)};${pace}"></span>
        <span class="flame" data-candle="${i}" style="${place(flame)};${pace};--strip:${(-layout.pieces.flames[2] / layout.sheet[0]) * 100}%">${cut('flames', flameWide)}</span>
        <span class="smoke" data-candle="${i}" style="${place(smoke)}">${cut('smoke')}</span>`;
    })
    .join('');
  // The topper stands on two sticks, between the candles.
  const sticks = wish === 'card' ? [190, 580].map((x) => `<span class="stick" style="left:${(x / width) * 100}%;height:${((560 - viewTop) / height) * 100}%">${cut('stick')}</span>`).join('') : '';

  const words = `
    <article class="wish${wish === 'bunting' ? ' framed' : ''}" data-wish="${wish}" hidden tabindex="-1">
      <img class="wish-art" src="${art(`${c}-wish`)}" alt="" draggable="false" />
      <p class="message" id="text"></p>
      <a class="button send-back" data-i18n="birthday-cake.sendBack"></a>
    </article>`;

  container.append(
    html(`
      <div class="cake-stage" data-state="lit" data-cake="${c}">
        <h1><span class="greets" data-i18n="birthday-cake.for"></span> <bdi class="who"></bdi></h1>
        ${wish === 'bunting' ? `<img class="bunting" src="${art(`${c}-wish`)}" alt="" draggable="false" hidden />` : words}
        <div class="cake" data-gift="0" data-stands="0.84" style="--ratio:${width / height};aspect-ratio:${width}/${height}">
          <div class="picture-stack">
            ${body}
            ${sticks}${candles}
          </div>
          <button type="button" class="hit hit-body" data-i18n-attr="aria-label:birthday-cake.cakeLabel.${c}"></button>
          ${layout.candles.map(({ hit }, i) => `<button type="button" class="hit hit-candle" data-candle="${i}" style="${place(hit)}" hidden></button>`).join('')}
        </div>
        <p class="hint" role="status"></p>
        ${wish === 'bunting' ? words : ''}
        <p class="sr-only left" role="status"></p>
      </div>
    `),
  );

  const $ = (selector) => container.querySelector(selector);
  const $$ = (selector) => [...container.querySelectorAll(selector)];
  const stage = $('.cake-stage');
  const cake = $('.cake');
  const stack = $('.picture-stack');
  const article = $('.wish');
  const text = $('#text');
  const hint = $('.hint');
  const bodyButton = $('.hit-body');
  const buttons = $$('.hit-candle');
  setOwnText($('h1 .who'), n);
  // Written only when the wish is shown, so a gift that still waits does not hold it on the page.
  if (wish === 'card') article.style.borderImageSource = `url("${art(`${c}-wish`)}")`;
  $('.send-back').href = sendBackUrl;
  $('.send-back').addEventListener('click', onSendBack);

  const name = () =>
    buttons.forEach((button, i) => {
      const key = button.disabled ? 'birthday-cake.outLabel' : 'birthday-cake.candleLabel';
      button.setAttribute('aria-label', fill(t(key), { n: i + 1, count: buttons.length }));
    });
  const stopNaming = onLanguageChange(name);
  name();

  // The layers come in together; until then a wrapped shape stands in for them.
  const waiting = holdPictures(cake, {
    art: [stack],
    shape: 'cake',
    after: cake,
    // Straight to the wish, for when the pictures will not come.
    onSkip: () => finish(),
  });
  waiting.allowSkip(!locked);

  // The warm light in the room goes down with the candles.
  const light = () => stage.style.setProperty('--lit', String(buttons.filter((button) => !button.disabled).length / buttons.length));
  light();

  function extinguish(i) {
    buttons[i].disabled = true;
    for (const part of $$(`[data-candle="${i}"]:not(button)`)) part.classList.add('out');
    light();
  }

  let timer = 0;
  function blow(i) {
    const button = buttons[i];
    if (stage.dataset.state !== 'lit' || button.disabled) return;
    const follow = document.activeElement === button;
    extinguish(i);
    name();
    const lit = buttons.filter((each) => !each.disabled).length;
    $('.left').textContent = lit ? fill(t(lit === 1 ? 'birthday-cake.oneLeft' : 'birthday-cake.left'), { count: lit }) : t('birthday-cake.allOut');
    if (!lit) {
      stage.dataset.state = 'out';
      waiting.allowSkip(false);
      timer = setTimeout(finish, LAST_SMOKE_MS);
    } else if (follow) {
      (buttons.slice(i + 1).find((next) => !next.disabled) ?? buttons.find((next) => !next.disabled)).focus({ preventScroll: true });
    }
  }

  function finish() {
    if (stage.dataset.state === 'open') return;
    clearTimeout(timer);
    const before = cake.getBoundingClientRect();
    buttons.forEach((_, i) => extinguish(i));
    for (const element of [bodyButton, hint, ...buttons]) element.hidden = true;
    stage.dataset.state = 'open';
    waiting.allowSkip(false);
    setText($('.greets'), 'birthday-cake.happy');
    text.textContent = m;
    // Set once the words are in: Chromium does not look again at text that arrives later.
    text.dir = 'auto';
    text.classList.toggle('short', m.length <= SHORT && !m.includes('\n'));
    article.hidden = false;
    if (wish === 'bunting') $('.bunting').hidden = false;
    article.focus({ preventScroll: true });
    // The cake steps back to make room, gliding from where it stood.
    const after = cake.getBoundingClientRect();
    if (!reducedMotion && after.width) {
      cake.animate(
        [{ transform: `translate(${before.x + before.width / 2 - after.x - after.width / 2}px, ${before.y + before.height / 2 - after.y - after.height / 2}px) scale(${before.width / after.width})` }, { transform: 'none' }],
        { duration: 800, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
      );
    }
    // A wish too tall for the screen is read from its first line: under the heading where it stands
    // there, and from the top of the note under the cupcakes.
    const tall = article.offsetHeight > window.innerHeight - 96;
    const target = tall && wish !== 'bunting' ? $('h1') : article;
    target.scrollIntoView({ block: tall ? 'start' : 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
    onOpen?.();
  }

  function wobble() {
    if (stage.dataset.state !== 'lit') return;
    if (locked) onPeek?.();
    else setText(hint, `birthday-cake.hintCandle.${c}`);
    if (!reducedMotion && !stack.getAnimations().length) {
      stack.animate(
        ['0deg', '-1.5deg', '1.2deg', '-0.5deg', '0deg'].map((angle) => ({ transform: `rotate(${angle})` })),
        { duration: 600, easing: 'ease-in-out' },
      );
    }
  }

  bodyButton.addEventListener('click', wobble);
  buttons.forEach((button, i) => button.addEventListener('click', () => blow(i)));

  // Also what turns a waiting gift into the real one, where it stands.
  function unlock() {
    locked = false;
    waiting.allowSkip(true);
    for (const button of buttons) button.hidden = false;
    hint.hidden = false;
    setText(hint, `birthday-cake.hint.${c}`);
  }
  if (locked) hint.hidden = true;
  else unlock();

  const cleanup = () => {
    clearTimeout(timer);
    waiting.stop();
    stopNaming();
  };
  cleanup.unlock = unlock;
  return cleanup;
}

export default {
  id: 'birthday-cake',
  title: 'birthday-cake.title',
  lead: 'birthday-cake.lead',
  icon: () => `<img class="boxed" src="${art(`${cakes[0]}-thumb`)}" alt="" draggable="false" />`,
  choices: [{ key: 'c', name: 'cake', label: 'birthday-cake.cake', values: cakes, fallback: cakes[0] }],
  picture: (field, value) => `<img class="boxed" src="${art(`${value}-thumb`)}" alt="" draggable="false" />`,
  // The page takes its colours from the cake.
  theme: GIFT_PAGES['birthday-cake'].theme,
  // What falls across the page behind it.
  falling: { kind: 'confetti', size: [6, 11], seconds: [18, 30] },
  limits,
  parse,
  mount,
  looks: ['c'],
  given,
};
