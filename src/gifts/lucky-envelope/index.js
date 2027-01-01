// A lucky envelope: shake it, swipe the seal up to lift the flap, draw the letter out.
import './style.css';
import { BOXES, HINGE, LETTER, SEAL_LIFT, SEAL_Y, STAGE, TUCK } from '../../../art/envelope-layout.js';
import { html, prefersReducedMotion, setOwnText } from '../../shared/dom.js';
import { GIFT_PAGES } from '../../shared/gift-pages.js';
import { onLanguageChange, setText, t } from '../../shared/i18n.js';
import { holdPictures } from '../../shared/loading.js';
import { drag } from '../../shared/drag.js';
import { decodeDrawing } from '../snow-globe/drawing.js';
import { createDrawPad } from '../snow-globe/drawpad.js';
import { anyDayKeepsakes, bindKeepsake, keepsakeCard, maiKeepsakes, tetKeepsakes } from '../snow-globe/keepsake.js';
import { watchShake } from '../snow-globe/shake.js';
import { tuckIn, tucks } from './tuck.js';

// Painted by `npm run art`; only the pictures a page shows are downloaded.
const files = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' });
const art = (name) => files[`./art/${name}.webp`];
// The presents are painted once, for this gift and the snow globe.
const gifts = import.meta.glob('../snow-globe/art/keep-*.webp', { eager: true, query: '?url', import: 'default' });
const present = (name) => gifts[`../snow-globe/art/${name}.webp`];
// The create page's picture for tucking in nothing: the empty place of a note.
const noNote =
  '<svg viewBox="0 0 64 64" fill="none" stroke="#fdf3dc" stroke-width="3" stroke-linecap="round"><rect x="17" y="10" width="30" height="44" rx="5" stroke-dasharray="5 6.5"/></svg>';
const pencil =
  '<svg viewBox="0 0 64 64" fill="none" stroke="#fdf3dc" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 48l3-11 22-22 8 8-22 22zM36 20l8 8"/><path d="M14 56c8-6 14 3 22-1s9-4 14-2"/></svg>';

// One seal per zodiac year. A link keeps the one it was sent with, so only ever add to this list.
const seals = ['goat'];
const newestSeal = seals.at(-1);
// The envelopes a sender can choose, the default first. A sent link names its envelope, so only ever
// add. `greeting` and the first of `keepsakes` are what the form suggests for it, `sky` what a saved
// keepsake is painted on. A link that names no keepsake means the first one, or `unnamed`.
const styles = {
  red: { greeting: 'newyear', keepsakes: tetKeepsakes, sky: ['#4a0f18', '#a92f36'] },
  lotus: { greeting: 'anyday', keepsakes: anyDayKeepsakes, sky: ['#123c34', '#2f7a69'] },
  // Links sent before the mai branch was painted name no keepsake and mean peach blossom: never change that.
  mai: { greeting: 'newyear', keepsakes: maiKeepsakes, unnamed: 'blossom', sky: ['#4a0f18', '#a92f36'] },
  blush: { greeting: 'wedding', keepsakes: anyDayKeepsakes, sky: ['#3d1b32', '#8a3d68'] },
};
const styleNames = Object.keys(styles);
// The words that head the letter. A link without one says New Year, as every link once did.
const greetings = ['newyear', 'birthday', 'wedding', 'thanks', 'anyday'];
const DEFAULT_GREETING = greetings[0];
const NO_TUCK = 'none';
// What the form holds, or a parsed link: the red envelope and New Year unless it says otherwise.
const styleOf = (data) => styles[data.e ?? styleNames[0]];
const unnamedKeepsake = (style) => style.unnamed ?? style.keepsakes[0];
const wordsFor = (key, data) => ((data.g ?? DEFAULT_GREETING) === DEFAULT_GREETING ? key : `${key}.${data.g}`);
// The red envelope's pictures have bare names and its seal is the year's; the others start with their own.
const picture = (style, part, z) => (style === 'red' ? art(part === 'seal' ? `seal-${z}` : part) : art(`${style}-${part}`));
const limits = { name: 40, message: 300 };

// How far up the seal travels, and the letter must be pulled, in stage units.
const SEAL_TRAVEL = SEAL_Y - (HINGE - SEAL_LIFT);
// The seal looks this large once the flap is open and further from the reader.
const OPEN_SEAL = 0.61;
const LETTER_REACH = 300;
const LETTER_ENOUGH = 130;
// How near the letter comes to the heading, in pixels.
const HEADING_GAP = 6;

const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;

// Link data is untrusted: accept only the exact shape this gift writes.
function parse(data, extra) {
  const { e = styleNames[0], z, g = DEFAULT_GREETING, n, m } = data ?? {};
  if (!styleNames.includes(e) || !greetings.includes(g) || !isText(n, limits.name) || !isText(m, limits.message)) return null;
  // Only the red envelope wears a zodiac seal.
  if (e === 'red' ? !seals.includes(z) : z !== undefined) return null;
  const { k = unnamedKeepsake(styles[e]) } = data;
  if (!styles[e].keepsakes.includes(k)) return null;
  // A drawing travels beside the data, and only a drawing keepsake has one.
  const strokes = k === 'draw' ? decodeDrawing(extra) : null;
  if (k === 'draw' ? !strokes : extra !== undefined) return null;
  // The note is an extra: one this page does not know is left out, and the letter still arrives.
  const w = tucks.includes(data.w) ? data.w : undefined;
  // One Unicode form for display: the font has whole Vietnamese letters, not every separate mark.
  return { e, z, g, k, w, n: n.normalize('NFC'), m: m.normalize('NFC'), strokes };
}

const percent = (value, whole) => `${(value / whole) * 100}%`;
const place = (x, y, width, height) =>
  `left:${percent(x, STAGE[0])};top:${percent(y, STAGE[1])};width:${percent(width, STAGE[0])};height:${percent(height, STAGE[1])}`;
const layer = (name, box, src) => `<img class="${name}" src="${src}" style="${place(...BOXES[box])}" alt="" draggable="false" />`;

// The open envelope, its letter taken out, as the sender sees it again in a thank-you.
function given({ e, z }) {
  const layers = [['base', 'base'], ['back', 'body'], ['lining', 'lining'], ['pocket', 'body']].map(([name, box]) => layer(name, box, picture(e, name))).join('');
  const [x, y, width, height] = BOXES.seal;
  const seal = `<img class="seal" src="${picture(e, 'seal', z)}" style="${place(x, y - SEAL_TRAVEL, width, height)};z-index:3;transform:scale(${OPEN_SEAL})" alt="" draggable="false" />`;
  return { ratio: STAGE[0] / STAGE[1], stands: 0.77, shape: 'envelope', markup: `<div class="envelope"><div class="picture-stack">${layers}${seal}</div></div>` };
}

// `locked` is the gift before its time: it can be played with, but holds no message and will not open.
function mount(container, { e, z, g, k, w, n, m, strokes }, { sendBackUrl, onSendBack, locked = false, onPeek, onOpen }) {
  const reducedMotion = prefersReducedMotion();
  const part = (name) => picture(e, name, z);
  const greeting = wordsFor('lucky-envelope.greeting', { g });
  // The Tet branches wish a happy new year, so under any other greeting they are simply for them.
  const caption = (k === 'blossom' || k === 'mai') && g !== DEFAULT_GREETING ? `snow-globe.caption.${k}.other` : undefined;
  container.append(
    html(`
      <div class="envelope-stage" data-state="closed">
        <h1><span data-i18n="lucky-envelope.for"></span> <bdi class="who"></bdi></h1>
        <div class="envelope" data-gift="0.24" data-stands="0.77">
          <div class="picture-stack">
            ${layer('base', 'base', part('base'))}${layer('back', 'body', part('back'))}${layer('lining', 'lining', part('lining'))}
            <div class="letter" style="${place(LETTER.x, LETTER.peeking, LETTER.width, LETTER.height)}" aria-hidden="true">
              <p class="greeting" data-i18n="${greeting}"></p>
              <p class="dear"></p>
            </div>
            ${layer('pocket', 'body', part('pocket'))}${layer('flap', 'flap', part('flap'))}${layer('seal', 'seal', part('seal'))}
          </div>
          <button type="button" class="hit hit-body" data-i18n-attr="aria-label:lucky-envelope.envelopeLabel"></button>
          <button type="button" class="hit hit-seal" data-i18n-attr="aria-label:lucky-envelope.sealLabel"></button>
          <button type="button" class="hit hit-letter" data-i18n-attr="aria-label:lucky-envelope.letterLabel" hidden></button>
          <div class="petals" aria-hidden="true"></div>
        </div>
        <p class="hint" role="status"></p>
        <button type="button" class="button motion" data-i18n="lucky-envelope.enableShake" hidden></button>
        <article class="note framed" hidden tabindex="-1">
          <h2 data-i18n="${greeting}"></h2>
          <p class="dear"></p>
          <p class="message" id="text"></p>
          ${keepsakeCard(k, caption)}
          <a class="button send-back" data-i18n="lucky-envelope.sendBack"></a>
        </article>
      </div>
    `),
  );

  const $ = (selector) => container.querySelector(selector);
  const stage = $('.envelope-stage');
  const envelope = $('.envelope');
  const stack = $('.picture-stack');
  const heading = $('h1');
  const [flap, lining, seal, letter] = ['.flap', '.lining', '.seal', '.letter'].map($);
  const [bodyButton, sealButton, letterButton] = ['.hit-body', '.hit-seal', '.hit-letter'].map($);
  const tuck = w && tuckIn({ stage, letter, hits: letterButton, kind: w, src: art(`tuck-${w}`), place });
  const hint = $('.hint');
  const note = $('.note');
  setOwnText($('h1 .who'), n);
  const keepsake = bindKeepsake(note, k, { name: n, strokes, art: present, sky: styles[e].sky }, reducedMotion);
  // The name sits where each language puts it.
  const greet = () => {
    const [before, after] = t('lucky-envelope.dear').split('{name}');
    for (const dear of container.querySelectorAll('.dear')) {
      // The name keeps its own writing direction inside the sentence.
      const name = document.createElement('bdi');
      setOwnText(name, n);
      dear.replaceChildren(before, name, after);
    }
  };
  const stopGreeting = onLanguageChange(greet);
  greet();
  $('.send-back').href = sendBackUrl;
  $('.send-back').addEventListener('click', onSendBack);
  // The painted layers come in together; until then a wrapped shape stands in for them.
  const waiting = holdPictures(envelope, {
    art: [stack],
    shape: 'envelope',
    after: envelope,
    // Straight to the message, for when the pictures will not come.
    onSkip: () => {
      cancelAnimationFrame(frame);
      stage.dataset.state = 'lifted';
      setFlap(1);
      sealButton.hidden = true;
      open();
    },
  });
  waiting.allowSkip(!locked);

  // 0 is shut, 1 is wide open. The seal moves with the finger and the flap's tip goes with it.
  let lifted = 0;
  function setFlap(progress) {
    lifted = progress;
    const y = SEAL_Y - progress * SEAL_TRAVEL;
    const facing = y >= HINGE ? (y - HINGE) / (SEAL_Y - HINGE) : (y - HINGE) / SEAL_LIFT;
    flap.style.transform = `scaleY(${Math.max(facing, 0)})`;
    lining.style.transform = `scaleY(${Math.max(-facing, 0)})`;
    seal.style.transform = `translateY(${percent(y - SEAL_Y, BOXES.seal[3])}) scale(${1 + Math.min(facing, 0) * (1 - OPEN_SEAL)})`;
    // Once over the top, the letter passes in front of the seal.
    seal.style.zIndex = facing >= 0 ? 7 : 3;
    letter.style.visibility = facing < 0 ? 'visible' : 'hidden';
    tuck?.show(facing < 0);
  }
  // The letter's top edge, in stage units below (or above) where it peeks out.
  let pulled = LETTER.tucked - LETTER.peeking;
  // A note is drawn out with the letter, a little further.
  const tuckTop = (offset) => TUCK.peeking + offset * (offset < 0 ? TUCK.pull : 1);
  // How far the letter can rise before it meets the heading. Once there it stays, and the envelope slides
  // down off it instead, with what is under it, so that the letter is still drawn out all the way.
  let room = LETTER_REACH;
  const sliding = [stack, letterButton, hint, $('.motion')];
  function measureRoom() {
    const space = envelope.offsetTop - heading.offsetTop - heading.offsetHeight - HEADING_GAP;
    room = Math.min(LETTER.peeking + space * stageUnits(), LETTER_REACH);
  }
  function setLetter(offset) {
    pulled = offset;
    const slid = Math.max(-offset - room, 0) / stageUnits();
    for (const element of sliding) element.style.translate = slid ? `0 ${slid}px` : '';
    letter.style.transform = `translateY(${percent(offset, LETTER.height)})`;
    tuck?.move(tuckTop(offset));
  }
  const stageUnits = () => STAGE[1] / envelope.clientHeight;
  setFlap(0);
  setLetter(pulled);

  let frame = 0;
  // Runs `set` from one value to another; with Reduce motion it simply arrives.
  function glide(set, from, to, then, duration = 450) {
    cancelAnimationFrame(frame);
    if (reducedMotion) {
      set(to);
      then?.();
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(Math.max((now - start) / duration, 0), 1);
      set(from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(step);
      else then?.();
    };
    frame = requestAnimationFrame(step);
  }

  // Reduce motion: the old picture fades away over the new one.
  function crossFade(change) {
    if (!reducedMotion) return change();
    const before = stack.cloneNode(true);
    before.classList.add('before');
    before.style.zIndex = 9;
    change();
    envelope.append(before);
    before.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => before.remove();
  }

  // A keyboard user's focus follows to the next thing to press.
  const holdsFocus = () => [bodyButton, sealButton, letterButton].includes(document.activeElement);

  function lift() {
    if (stage.dataset.state !== 'closed') return;
    stage.dataset.state = 'lifting';
    keepsake.fetch();
    const follow = holdsFocus();
    crossFade(() =>
      glide(setFlap, lifted, 1, () => {
        stage.dataset.state = 'lifted';
        sealButton.hidden = true;
        letterButton.hidden = false;
        setText(hint, 'lucky-envelope.hintLetter');
        if (follow) letterButton.focus({ preventScroll: true });
        glide(setLetter, pulled, 0);
      }),
    );
  }

  function open() {
    if (stage.dataset.state !== 'lifted') return;
    stage.dataset.state = 'opening';
    measureRoom();
    glide(setLetter, pulled, -LETTER_REACH, () => {
      crossFade(() => {
        stage.dataset.state = 'open';
        for (const element of [bodyButton, letterButton, hint, $('.motion')]) element.hidden = true;
        // The envelope comes back up while the letter fades where it is, and a note stands up in its place.
        const settle = (progress) => {
          const between = (from, to) => from * (1 - progress) + to * progress;
          setLetter(between(-LETTER_REACH, -room));
          tuck?.move(between(tuckTop(-LETTER_REACH), TUCK.standing));
        };
        glide(settle, 0, 1, undefined, 800);
        tuck?.offer();
      });
      waiting.allowSkip(false);
      onOpen?.();
      keepsake.reveal();
      note.hidden = false;
      note.focus({ preventScroll: true });
      // Only as far as the message, so the envelope stays on screen with it.
      $('.message').scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
    }, 350);
  }

  const petals = $('.petals');
  function shake() {
    if (stage.dataset.state !== 'closed' && stage.dataset.state !== 'lifted') return;
    if (locked) onPeek?.();
    else if (stage.dataset.state === 'closed') setText(hint, 'lucky-envelope.hintSeal');
    if (petals.childElementCount > 40) return;
    if (!reducedMotion) {
      stack.animate(
        ['0deg', '-4deg', '3.5deg', '-2deg', '0deg'].map((angle) => ({ transform: `rotate(${angle})` })),
        { duration: 600, easing: 'ease-in-out' },
      );
    }
    for (let i = 0; i < 14; i++) {
      const petal = document.createElement('img');
      petal.src = part('petal');
      petal.alt = '';
      petal.style.left = `${8 + Math.random() * 78}%`;
      petal.style.top = `${reducedMotion ? 8 + Math.random() * 80 : 4 + Math.random() * 30}%`;
      petals.append(petal);
      const turn = Math.random() * 360;
      const still = [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }];
      if (reducedMotion) petal.style.transform = `rotate(${turn}deg)`;
      const falling = [
        { opacity: 0, transform: `translate(0, 0) rotate(${turn}deg)` },
        { opacity: 1, offset: 0.15 },
        { opacity: 0, transform: `translate(${(Math.random() - 0.5) * 300}%, ${700 + Math.random() * 500}%) rotate(${turn + 200}deg)` },
      ];
      petal.animate(reducedMotion ? still : falling, {
        duration: 1400 + Math.random() * 900,
        delay: reducedMotion ? 0 : Math.random() * 250,
        fill: 'both',
      }).onfinish = () => petal.remove();
    }
  }

  bodyButton.addEventListener('click', shake);
  drag(sealButton, {
    onPress: lift,
    canDrag: () => stage.dataset.state === 'closed',
    onStart: () => cancelAnimationFrame(frame),
    onMove: (up) => setFlap(Math.min(Math.max((up * stageUnits()) / SEAL_TRAVEL, 0), 1)),
    onEnd: ({ flicked, cancelled }) => {
      if (!cancelled && (lifted > 0.45 || (flicked && lifted > 0.15))) lift();
      else glide(setFlap, lifted, 0);
    },
  });
  drag(letterButton, {
    onPress: open,
    canDrag: () => stage.dataset.state === 'lifted',
    onStart: () => {
      cancelAnimationFrame(frame);
      measureRoom();
    },
    onMove: (up) => setLetter(-Math.min(Math.max(up * stageUnits(), 0), LETTER_REACH)),
    onEnd: ({ flicked, cancelled }) => {
      if (!cancelled && (-pulled > LETTER_ENOUGH || (flicked && -pulled > 40))) open();
      else glide(setLetter, pulled, 0);
    },
  });

  let stopShake = () => {};
  // Also what turns a waiting gift into the real one, where it stands.
  function unlock() {
    locked = false;
    waiting.allowSkip(true);
    setOwnText($('.message'), m);
    sealButton.hidden = false;
    hint.hidden = false;
    // Only promise shaking once the device has shown it can.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const setHint = (key) => {
      if (stage.dataset.state === 'closed') setText(hint, key);
    };
    setHint('lucky-envelope.hint');
    stopShake = watchShake({
      button: $('.motion'),
      touch,
      onShake: shake,
      onReady: () => setHint(touch ? 'lucky-envelope.hintShake' : 'lucky-envelope.hint'),
      onDenied: () => setHint('lucky-envelope.shakeDenied'),
    });
  }
  if (locked) {
    sealButton.hidden = true;
    hint.hidden = true;
  } else unlock();

  const cleanup = () => {
    cancelAnimationFrame(frame);
    waiting.stop();
    stopShake();
    stopGreeting();
    tuck?.stop();
    keepsake.stop();
  };
  cleanup.unlock = unlock;
  return cleanup;
}

export default {
  id: 'lucky-envelope',
  title: (data) => ((data.g ?? DEFAULT_GREETING) === DEFAULT_GREETING ? 'lucky-envelope.title' : 'lucky-envelope.title.other'),
  lead: (data) => wordsFor('lucky-envelope.lead', data),
  suggestions: (data) => wordsFor('lucky-envelope', data),
  icon: () => `<img src="${picture('red', 'thumb')}" alt="" draggable="false" />`,
  choices: [
    { key: 'e', name: 'envelope', label: 'lucky-envelope.envelope', values: styleNames, fallback: styleNames[0] },
    // `suggest` fills the form until the sender picks for themselves; `fallback` is what a link leaves out.
    { key: 'g', name: 'greeting', label: 'lucky-envelope.occasion', strings: 'lucky-envelope.occasion', values: greetings, fallback: DEFAULT_GREETING, suggest: (data) => styleOf(data).greeting, words: true },
    // Something from the sender belongs in a New Year envelope, so a wish is suggested. Never a promise:
    // that is theirs to make. A link that names no note has none, as every link sent before notes did.
    { key: 'w', name: 'tuck', label: 'lucky-envelope.tuck', values: [NO_TUCK, ...tucks], fallback: NO_TUCK, suggest: (data) => ((data.g ?? DEFAULT_GREETING) === 'newyear' ? 'smiles' : NO_TUCK), columns: 4 },
    // `strings` names the labels, which the gifts share.
    { key: 'k', name: 'keepsake', label: 'create.keepsake', strings: 'snow-globe.keepsake', values: (data) => styleOf(data).keepsakes, fallback: (data) => unnamedKeepsake(styleOf(data)), suggest: (data) => styleOf(data).keepsakes[0], after: true },
  ],
  // What the link carries without the sender choosing it.
  stamp: (data) => (styleOf(data) === styles.red ? { z: newestSeal } : {}),
  picture: (field, value) => {
    if (field === 'envelope') return `<img class="boxed" src="${picture(value, 'thumb')}" alt="" draggable="false" />`;
    if (field === 'tuck') return value === NO_TUCK ? noNote : `<img class="boxed" src="${art(`tuck-${value}-thumb`)}" alt="" draggable="false" />`;
    return value === 'draw' ? pencil : `<img src="${present(`keep-${value}-thumb`)}" alt="" draggable="false" />`;
  },
  editor: { field: 'keepsake', value: 'draw', create: createDrawPad },
  theme: GIFT_PAGES['lucky-envelope'].theme,
  // What falls across the page behind it.
  falling: { kind: 'petals', size: [11, 18], seconds: [16, 28] },
  limits,
  parse,
  mount,
  looks: ['e', 'z'],
  given,
};
