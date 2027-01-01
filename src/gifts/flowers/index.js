// Flowers, in the sender's own mix of one to three kinds. They come wrapped in paper: fold back one side,
// then the other, and the bunch springs open on the sheet it came in, which is the letter.
// Other ways of giving them (a pot to water, a hat to lift) will be further values of `w`, each with
// its own page colours; the flowers and the rest of the link stay the same for all.
import './style.css';
import { FLOWERS, PAPER, STRIP, VIEWS } from '../../../art/flower-layout.js';
import { html, prefersReducedMotion, setOwnText } from '../../shared/dom.js';
import { drag } from '../../shared/drag.js';
import { GIFT_PAGES } from '../../shared/gift-pages.js';
import { onLanguageChange, setText, t } from '../../shared/i18n.js';
import { holdPictures } from '../../shared/loading.js';

// Painted by `npm run art`; only the chosen flowers' pictures are downloaded.
const files = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' });
const art = (name) => files[`./art/${name}.webp`];

// How they are given, the default first. A sent link names it unless it is the default, so only ever
// add, at the end.
const ways = ['paper'];
const MOST = 3;
const BUNCH = 'rose.daisy';
const limits = { name: 40, message: 300 };
// How far the finger travels, in stage units, to fold one side of the paper back.
const PULL = 420;
const FOLD_MS = 620;
// A message this short is written larger.
const SHORT = 40;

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

const percent = (value, whole) => `${(value / whole) * 100}%`;
const placeIn = ([across, down]) => ([x, y, width, height]) =>
  `left:${percent(x, across)};top:${percent(y, down)};width:${percent(width, across)};height:${percent(height, down)}`;
const clamp = (value) => Math.min(Math.max(value, 0), 1);

// One flower of the bunch: a window onto its kind's strip, showing one of the three views.
function flower(slot, kinds, i) {
  const kind = kinds[[0, slot.two, slot.three][kinds.length - 1]];
  const [x, y, width, height] = VIEWS[slot.view];
  const [wide, high] = [width * slot.size, height * slot.size];
  const box = placeIn(PAPER.bunch)([slot.x - wide / 2, slot.y - high / 2, wide, high]);
  // Flowers on a stalk stay upright; round ones may turn any way.
  const turn = kind === 'rose' || kind === 'sunflower' || Math.abs(slot.turn) < 0.6 ? slot.turn : 0;
  return `<span class="flower ${slot.x < PAPER.bunch[0] / 2 ? 'on-left' : 'on-right'}" style="${box};--turn:${turn}rad;--drawn:${-slot.drawn / (PAPER.bunch[0] / 100)}cqw;--wait:${(i * 37) % 160}ms">
    <img src="${art(kind)}" style="left:${percent(-x, width)};top:${percent(-y, height)};width:${percent(STRIP[0], width)};height:${percent(STRIP[1], height)}" alt="" draggable="false" /></span>`;
}

// `locked` is the gift before its time: it can be played with, but holds no message and will not open.
function mount(container, { kinds, n, m }, { sendBackUrl, onSendBack, locked = false, onPeek, onOpen }) {
  const reducedMotion = prefersReducedMotion();
  const { stage: STAGE, boxes, bunch, inPaper } = PAPER;
  const onStage = placeIn(STAGE);
  const layer = (name) => `<img class="paper-${name}" src="${art(`paper-${name}`)}" style="${onStage(boxes[name])}" alt="" draggable="false" />`;
  const bunchAt = [inPaper.knot[0] - (bunch[0] / 2) * inPaper.scale, inPaper.knot[1] - 700 * inPaper.scale, bunch[0] * inPaper.scale, bunch[1] * inPaper.scale];

  container.append(
    html(`
      <div class="flower-stage" data-state="closed" data-way="${ways[0]}">
        <h1><span data-i18n="flowers.for"></span> <bdi class="who"></bdi></h1>
        <div class="bouquet" data-gift="0.12" data-stands="0.86">
          <div class="picture-stack">
            ${layer('back')}
            <span class="side left">${layer('folded')}</span>
            <span class="side right">${layer('folded')}</span>
            <div class="bunch" style="${onStage(bunchAt)}">
              <img class="stems" src="${art('paper-stems')}" style="${placeIn(bunch)(boxes.stems)}" alt="" draggable="false" />
              ${PAPER.slots.map((slot, i) => flower(slot, kinds, i)).join('')}
            </div>
            <span class="side right">${layer('side')}</span>
            <span class="side left">${layer('side')}</span>
            ${layer('tie')}
          </div>
          <button type="button" class="hit hit-body" data-i18n-attr="aria-label:flowers.bouquetLabel"></button>
          <button type="button" class="hit hit-left" data-i18n-attr="aria-label:flowers.leftLabel" hidden></button>
          <button type="button" class="hit hit-right" data-i18n-attr="aria-label:flowers.rightLabel" hidden></button>
        </div>
        <p class="hint" role="status"></p>
        <article class="laid-sheet" hidden tabindex="-1">
          <!-- Fetches the sheet's border while the sheet is still hidden. -->
          <img class="sheet-art" src="${art('paper-sheet')}" alt="" draggable="false" />
          <div class="lying" role="img"></div>
          <div class="words">
            <p class="message" id="text"></p>
            <a class="button send-back" data-i18n="flowers.sendBack"></a>
          </div>
        </article>
      </div>
    `),
  );

  const $ = (selector) => container.querySelector(selector);
  const stage = $('.flower-stage');
  const bouquet = $('.bouquet');
  const stack = $('.picture-stack');
  const flowers = $('.bunch');
  const sheet = $('.laid-sheet');
  const text = $('#text');
  const hint = $('.hint');
  const [bodyButton, leftButton, rightButton] = ['.hit-body', '.hit-left', '.hit-right'].map($);
  setOwnText($('h1 .who'), n);
  // The flowers by name, for whoever cannot see them, once they are out.
  const lying = $('.lying');
  const name = () => lying.setAttribute('aria-label', t('flowers.bunchLabel').replace('{flowers}', kinds.map((kind) => t(`flowers.flower.${kind}`)).join(', ')));
  const stopNaming = onLanguageChange(name);
  name();
  sheet.style.borderImageSource = `url("${art('paper-sheet')}")`;
  $('.send-back').href = sendBackUrl;
  $('.send-back').addEventListener('click', onSendBack);

  // The layers come in together; until then a wrapped shape stands in for them.
  const waiting = holdPictures(bouquet, {
    art: [stack],
    shape: 'bouquet',
    after: bouquet,
    // Straight to the message, for when the pictures will not come.
    onSkip: () => finish(),
  });
  waiting.allowSkip(!locked);

  // ---------- the paper: each side goes from 0, shut, to 1, folded back along its crease ----------
  // The right side is the left one in a mirror, so both move by the same numbers.
  const [[ax, ay], [bx, by]] = PAPER.crease;
  const lean = Math.atan2(bx - ax, by - ay);
  const parts = Object.fromEntries(['left', 'right'].map((side) => [side, ['side', 'folded'].map((name) => $(`.side.${side} .paper-${name}`))]));
  for (const images of Object.values(parts)) {
    for (const image of images) {
      const [x, y, width, height] = boxes[image.className.replace('paper-', '')];
      image.style.transformOrigin = `${percent(ax - x, width)} ${percent(ay - y, height)}`;
    }
  }
  const folded = { left: 0, right: 0 };
  function fold(side, progress) {
    folded[side] = progress;
    // Up to its edge in the first half, then down the other side, where the inside of the sheet shows.
    const [outer, inner] = parts[side];
    const across = (amount) => `rotate(${-lean}rad) scaleX(${amount}) rotate(${lean}rad)`;
    outer.style.transform = across(clamp(1 - progress * 2));
    inner.style.transform = across(clamp(progress * 2 - 1));
    outer.style.visibility = progress < 0.5 ? '' : 'hidden';
    inner.style.visibility = progress > 0.5 ? '' : 'hidden';
    // The flowers rise, and those on each side spread, as the paper lets go of them.
    flowers.style.setProperty('--held', String(1 - folded.left * 0.55 - folded.right * 0.45));
    flowers.style.setProperty(`--held-${side}`, String(1 - progress));
  }
  fold('left', 0);
  fold('right', 0);

  let frame = 0;
  // Takes a side from where it is to `end`; with Reduce motion it simply arrives.
  function glide(side, end, then, duration = 320) {
    cancelAnimationFrame(frame);
    const start = folded[side];
    if (reducedMotion) {
      fold(side, end);
      then?.();
      return;
    }
    let began;
    const step = (now) => {
      began ??= now;
      const x = clamp((now - began) / duration);
      fold(side, start + (end - start) * (1 - (1 - x) ** 2));
      if (x < 1) frame = requestAnimationFrame(step);
      else then?.();
    };
    frame = requestAnimationFrame(step);
  }

  // Reduce motion: the old picture fades away over the new one.
  function crossFade(change) {
    if (!reducedMotion) return change();
    const before = stack.cloneNode(true);
    before.classList.add('before');
    change();
    bouquet.append(before);
    before.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => before.remove();
  }

  // A keyboard user's focus follows to the next thing to press.
  const holdsFocus = () => [bodyButton, leftButton, rightButton].includes(document.activeElement);

  function foldLeft() {
    if (stage.dataset.state !== 'closed' || locked) return;
    stage.dataset.state = 'folding';
    const follow = holdsFocus();
    const done = () => {
      stage.dataset.state = 'half';
      bodyButton.hidden = true;
      leftButton.hidden = true;
      rightButton.hidden = false;
      setText(hint, 'flowers.hintRight');
      if (follow) rightButton.focus({ preventScroll: true });
    };
    crossFade(() => glide('left', 1, done, FOLD_MS * (1 - folded.left)));
  }
  function foldRight() {
    if (stage.dataset.state !== 'half') return;
    stage.dataset.state = 'unfolding';
    glide('right', 1, finish, FOLD_MS * (1 - folded.right));
  }

  function finish() {
    if (stage.dataset.state === 'open') return;
    cancelAnimationFrame(frame);
    const from = bouquet.getBoundingClientRect();
    const heldAt = flowers.getBoundingClientRect();
    stage.dataset.state = 'open';
    waiting.allowSkip(false);
    for (const element of [bodyButton, leftButton, rightButton, hint]) element.hidden = true;
    text.textContent = m;
    // Set once the words are in: Chromium does not look again at text that arrives later.
    text.dir = 'auto';
    text.classList.toggle('short', m.length <= SHORT && !m.includes('\n'));
    // The bunch itself is laid on the sheet. If its pictures never came, the words have it to themselves.
    if (bouquet.dataset.art === 'failed' || bouquet.dataset.art === 'loading') lying.hidden = true;
    else {
      flowers.removeAttribute('style');
      for (const held of ['--held', '--held-left', '--held-right']) flowers.style.setProperty(held, '0');
      const tie = $('.paper-tie');
      const [x, y, width, height] = boxes.tie;
      // From the stage to the bunch: the same knot, at the bunch's own size.
      tie.style.cssText = placeIn(bunch)([400 + (x - inPaper.knot[0]) / 1.16, 712 + (y - 752) / 1.16, width / 1.16, height / 1.16]);
      flowers.append(tie);
      lying.append(flowers);
    }
    bouquet.hidden = true;
    sheet.hidden = false;
    sheet.focus({ preventScroll: true });
    if (!reducedMotion) spread(from, heldAt);
    // A sheet too tall for the screen is read from its flowers down, with the heading over them.
    const tall = sheet.offsetHeight > window.innerHeight - 96;
    (tall ? $('h1') : sheet).scrollIntoView({ block: tall ? 'start' : 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
    onOpen?.();
  }

  // The paper opens out flat from where it stood, and the flowers, let go at last, spring apart on it.
  function spread(from, heldAt) {
    const to = sheet.getBoundingClientRect();
    const middle = ({ x, y, width, height }) => [x + width / 2, y + height / 2];
    const [fromX, fromY] = middle(from);
    const centre = `${fromX - to.x}px ${fromY - to.y}px`;
    sheet.animate(
      [{ clipPath: `ellipse(${from.width * 0.42}px ${from.height * 0.42}px at ${centre})` }, { clipPath: `ellipse(${to.width * 1.2}px ${to.height * 1.2}px at ${centre})` }],
      { duration: 650, easing: 'ease-in' },
    );
    if (lying.hidden) return;
    const laid = flowers.getBoundingClientRect();
    const [heldX, heldY] = middle(heldAt);
    const [laidX, laidY] = middle(laid);
    flowers.animate(
      [{ transform: `translate(${heldX - laidX}px, ${heldY - laidY}px) scale(${heldAt.width / laid.width})` }, { transform: 'none' }],
      { duration: 700, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' },
    );
    for (const each of flowers.querySelectorAll('.flower')) {
      const turn = `rotate(${each.style.getPropertyValue('--turn')})`;
      each.animate(
        [{ transform: `${turn} scale(0.45)` }, { transform: `${turn} scale(1.16)`, offset: 0.6 }, { transform: `${turn} scale(1)` }],
        { duration: 620, delay: 120 + parseFloat(each.style.getPropertyValue('--wait')), easing: 'ease-out', fill: 'backwards' },
      );
    }
  }

  function wobble() {
    if (stage.dataset.state !== 'closed') return;
    if (locked) onPeek?.();
    else setText(hint, 'flowers.hintLeft');
    if (!reducedMotion && !stack.getAnimations().length) {
      stack.animate(
        ['0deg', '-3deg', '2.5deg', '-1deg', '0deg'].map((angle) => ({ transform: `rotate(${angle})` })),
        { duration: 600, easing: 'ease-in-out' },
      );
    }
  }

  bodyButton.addEventListener('click', wobble);
  const stageUnits = () => STAGE[0] / bouquet.clientWidth;
  for (const [button, side, state, towards, open] of [[leftButton, 'left', 'closed', 1, foldLeft], [rightButton, 'right', 'half', -1, foldRight]]) {
    drag(button, {
      across: true,
      towards,
      onPress: open,
      canDrag: () => stage.dataset.state === state,
      onStart: () => cancelAnimationFrame(frame),
      onMove: (far) => fold(side, clamp((far * stageUnits()) / PULL) * 0.9),
      onEnd: ({ flicked, cancelled }) => {
        if (!cancelled && (folded[side] > 0.35 || (flicked && folded[side] > 0.1))) open();
        else glide(side, 0);
      },
    });
  }

  // Also what turns a waiting gift into the real one, where it stands.
  function unlock() {
    locked = false;
    waiting.allowSkip(true);
    leftButton.hidden = false;
    hint.hidden = false;
    setText(hint, 'flowers.hint');
  }
  if (locked) hint.hidden = true;
  else unlock();

  const cleanup = () => {
    cancelAnimationFrame(frame);
    waiting.stop();
    stopNaming();
  };
  cleanup.unlock = unlock;
  return cleanup;
}

export default {
  id: 'flowers',
  title: 'flowers.title',
  lead: 'flowers.lead',
  icon: () => `<img class="boxed" src="${art('paper-thumb')}" alt="" draggable="false" />`,
  // `w` joins these, first, once there is a second way to choose.
  choices: [{ key: 'f', name: 'flower', label: 'flowers.flower', values: FLOWERS, fallback: BUNCH, most: MOST, columns: 3 }],
  picture: (field, value) => `<img class="boxed" src="${art(`${value}-thumb`)}" alt="" draggable="false" />`,
  // The page takes its colours from the way they are given, not from the flowers.
  theme: GIFT_PAGES.flowers.theme,
  // What falls across the page behind it.
  falling: { kind: 'petals', size: [8, 14], seconds: [18, 30] },
  limits,
  parse,
  mount,
};
