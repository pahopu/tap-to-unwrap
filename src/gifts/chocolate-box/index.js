// A box of chocolates: pull the ribbon, lift the lid, then take the chocolates one at a time and the
// message comes out bit by bit.
import './style.css';
import { BOXES, STAGE } from '../../../art/chocolate-layout.js';
import { html, prefersReducedMotion, setOwnText } from '../../shared/dom.js';
import { GIFT_PAGES } from '../../shared/gift-pages.js';
import { drag } from '../../shared/drag.js';
import { onLanguageChange, setText, t } from '../../shared/i18n.js';
import { holdPictures } from '../../shared/loading.js';

// Painted by `npm run art`; only the chosen box's pictures are downloaded.
const files = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' });
const art = (name) => files[`./art/${name}.webp`];

// The boxes a sender can choose, the default first. A sent link names its box, so only ever add.
const boxes = Object.keys(BOXES);
// How much of the stage above each shut box is blank: the room its lid opens into.
const blank = { blossom: 0.27, midnight: 0.32, sunny: 0.26 };
const limits = { name: 40, message: 300 };
// How far the finger travels, in stage units, to untie the ribbon and to lift the lid.
const PULL = 260;
const LIFT = 260;
// Untying takes this long when the ribbon is pressed rather than pulled.
const UNTIE_MS = 1100;

const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;

// Link data is untrusted: accept only the exact shape this gift writes.
function parse(data, extra) {
  const { b = boxes[0], n, m } = data ?? {};
  if (!boxes.includes(b) || extra !== undefined || !isText(n, limits.name) || !isText(m, limits.message)) return null;
  // One Unicode form for display: the font has whole Vietnamese letters, not every separate mark.
  return { b, n: n.normalize('NFC'), m: m.normalize('NFC') };
}

const percent = (value, whole) => `${(value / whole) * 100}%`;
const place = (x, y, width, height) =>
  `left:${percent(x, STAGE[0])};top:${percent(y, STAGE[1])};width:${percent(width, STAGE[0])};height:${percent(height, STAGE[1])}`;
const clamp = (value) => Math.min(Math.max(value, 0), 1);
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);

function paintings(b) {
  const layout = BOXES[b];
  const whole = (name) => `<img class="box-${name}" src="${art(`${b}-${name}`)}" style="${place(...layout[name])}" alt="" draggable="false" />`;
  // One piece cut from the box's sheet, laid where it was painted (or moved by `dx`, `dy`).
  const piece = (name, className, dx = 0, dy = 0) => {
    const [x, y, width, height, atX, atY] = layout.pieces[name];
    const [across, down] = layout.sheet;
    return `<span class="piece ${className}" data-piece="${name}" style="${place(x + dx, y + dy, width, height)}">
      <img src="${art(`${b}-pieces`)}" style="left:${percent(-atX, width)};top:${percent(-atY, height)};width:${percent(across, width)};height:${percent(down, height)}" alt="" draggable="false" /></span>`;
  };
  return { layout, whole, piece };
}

// The open box with everything in it, as the sender sees it again in a thank-you.
function given({ b }) {
  const { layout, whole, piece } = paintings(b);
  const treats = layout.spots.map((_, i) => piece(`treat-${i}`, 'treat')).join('');
  return { ratio: STAGE[0] / STAGE[1], stands: 0.6, shape: 'box', markup: `<div class="box"><div class="picture-stack">${whole('lining')}${whole('tray')}${treats}</div></div>` };
}

// `locked` is the gift before its time: it can be played with, but holds no message and will not open.
function mount(container, { b, n, m }, { sendBackUrl, onSendBack, locked = false, onPeek, onOpen }) {
  const reducedMotion = prefersReducedMotion();
  const { layout, whole, piece } = paintings(b);
  // A hit area centred on a point of the stage.
  const around = ([x, y], [width, height]) => place(x - width / 2, y - height / 2, width, height);
  const bow = ['tail-left', 'tail-right', 'loop-left', 'loop-right', 'knot'].map((name) => layout.pieces[name]);
  const left = Math.min(...bow.map(([x]) => x));
  const top = Math.min(...bow.map(([, y]) => y));
  const bowArea = [left, top, Math.max(...bow.map(([x, , w]) => x + w)) - left, Math.max(...bow.map(([, y, , h]) => y + h)) - top];
  const [crumbX, crumbY, crumbWidth, crumbHeight] = layout.pieces.crumbs;

  container.append(
    html(`
      <div class="box-stage" data-state="closed" data-box="${b}">
        <h1><span data-i18n="chocolate-box.for"></span> <bdi class="who"></bdi></h1>
        <div class="box" data-gift="${blank[b]}" data-stands="0.6">
          <div class="picture-stack">
            ${whole('lining')}${whole('tray')}
            ${layout.spots.map(([x, y], i) => piece('crumbs', 'crumbs', x - crumbX - crumbWidth / 2, y - crumbY - crumbHeight / 2).replace('data-piece="crumbs"', `data-piece="crumbs-${i}"`)).join('')}
            ${layout.spots.map((_, i) => piece(`treat-${i}`, 'treat')).join('')}
            ${whole('lid')}
            ${layout.ribbon.map((name) => piece(name, 'ribbon')).join('')}
          </div>
          <button type="button" class="hit hit-body" data-i18n-attr="aria-label:chocolate-box.boxLabel"></button>
          <button type="button" class="hit hit-ribbon" style="${place(...bowArea)}" data-i18n-attr="aria-label:chocolate-box.ribbonLabel"></button>
          <button type="button" class="hit hit-lid" style="${place(...layout.lid)}" data-i18n-attr="aria-label:chocolate-box.lidLabel" hidden></button>
          ${layout.spots.map((spot) => `<button type="button" class="hit hit-treat" style="${around(spot, layout.hit)}" hidden></button>`).join('')}
        </div>
        <p class="hint" role="status"></p>
        <article class="slip framed" hidden tabindex="-1">
          <p class="message" id="text"></p>
          <a class="button send-back" data-i18n="chocolate-box.sendBack" hidden></a>
        </article>
        <button type="button" class="button read-all" data-i18n="chocolate-box.readAll" hidden></button>
        <p class="sr-only tasted" role="status"></p>
      </div>
    `),
  );

  const $ = (selector) => container.querySelector(selector);
  const $$ = (selector) => [...container.querySelectorAll(selector)];
  const stage = $('.box-stage');
  const box = $('.box');
  const stack = $('.picture-stack');
  const [lid, lining] = ['.box-lid', '.box-lining'].map($);
  const [bodyButton, ribbonButton, lidButton] = ['.hit-body', '.hit-ribbon', '.hit-lid'].map($);
  const treatButtons = $$('.hit-treat');
  const treats = $$('.piece.treat');
  const crumbs = $$('.piece.crumbs');
  const hint = $('.hint');
  const readAll = $('.read-all');
  const slip = $('.slip');
  const text = $('#text');
  setOwnText($('h1 .who'), n);
  $('.send-back').href = sendBackUrl;
  $('.send-back').addEventListener('click', onSendBack);

  const name = () =>
    treatButtons.forEach((button, i) => {
      const key = button.disabled ? 'chocolate-box.takenLabel' : 'chocolate-box.treatLabel';
      button.setAttribute('aria-label', fill(t(key), { n: i + 1, count: treatButtons.length }));
    });
  const stopNaming = onLanguageChange(name);
  name();

  // The layers come in together; until then a wrapped shape stands in for them.
  const waiting = holdPictures(box, {
    art: [stack],
    shape: 'box',
    after: box,
    // Straight to the message, for when the pictures will not come.
    onSkip: () => finish(),
  });
  waiting.allowSkip(!locked);

  // ---------- the ribbon: 0 is tied, 1 has slid off the box ----------
  const [knotX, knotY] = layout.knot;
  const ribbon = $$('.piece.ribbon').map((element) => {
    const part = element.dataset.piece;
    const [x, y, width, height] = layout.pieces[part];
    // The bow turns about its knot; each length of ribbon slides towards its own edge of the lid.
    const edges = { 'band-top': '50% 0%', 'band-bottom': '50% 100%', 'band-left': '0% 50%', 'band-right': '100% 50%' };
    element.style.transformOrigin = edges[part] ?? `${percent(knotX - x, width)} ${percent(knotY - y, height)}`;
    return [part, element];
  });
  let pulled = 0;
  function setRibbon(progress) {
    pulled = progress;
    // The right tail is pulled: it lengthens as the loops are drawn in through the knot.
    const drawn = clamp(progress / 0.5);
    const loosed = clamp((progress - 0.42) / 0.18);
    const slid = clamp((progress - 0.55) / 0.45);
    const fall = slid * slid;
    const move = {
      'tail-right': `translate(${fall * 30}%, ${drawn * 10 + fall * 70}%) rotate(${-drawn * 7 - fall * 30}deg) scale(${1 + drawn * 0.18}, ${1 + drawn * 0.36})`,
      'tail-left': `translate(${-fall * 30}%, ${fall * 70}%) rotate(${drawn * 4 + fall * 34}deg) scale(1, ${1 + drawn * 0.14})`,
      'loop-right': `rotate(${drawn * 18}deg) scale(${(1 - drawn * 0.85) * (1 - loosed)})`,
      'loop-left': `rotate(${-drawn * 10}deg) scale(${(1 - drawn * 0.6) * (1 - loosed)})`,
      knot: `scale(${1 - loosed})`,
      'band-top': `translateY(${-slid * 12}%) scaleY(${1 - slid})`,
      'band-bottom': `translateY(${slid * 12}%) scaleY(${1 - slid})`,
      'band-left': `translate(${-slid * 10}%, ${fall * 60}%) scaleX(${1 - slid})`,
      'band-right': `translate(${slid * 10}%, ${fall * 60}%) scaleX(${1 - slid})`,
      flowers: `translate(${-fall * 20}%, ${fall * 90}%) rotate(${-fall * 35}deg)`,
      tag: `translate(${fall * 20}%, ${fall * 90}%) rotate(${fall * 40}deg)`,
    };
    for (const [part, element] of ribbon) {
      element.style.transform = move[part];
      element.style.opacity = String(1 - (part.startsWith('tail') || part === 'tag' || part === 'flowers' ? slid : slid ** 3));
    }
  }

  // ---------- the lid: 0 is shut, 1 stands open behind the box ----------
  const [from, to] = layout.hinge;
  lid.style.transformOrigin = `50% ${percent(from - layout.lid[1], layout.lid[3])}`;
  lining.style.transformOrigin = `50% ${percent(layout.liningBase - layout.lining[1], layout.lining[3])}`;
  let lifted = 0;
  function setLid(progress) {
    lifted = progress;
    // Up to its edge in the first half, then down the other side, where its lining shows.
    const shut = clamp(progress * 2);
    lid.style.transform = `translateY(${percent((to - from) * shut, layout.lid[3])}) scaleY(${1 - shut})`;
    lining.style.transform = `scaleY(${clamp(progress * 2 - 1)})`;
  }
  setRibbon(0);
  setLid(0);

  let frame = 0;
  // Runs `set` from one value to another; with Reduce motion it simply arrives.
  function glide(set, start, end, then, duration = 450, ease = (x) => 1 - (1 - x) ** 3) {
    cancelAnimationFrame(frame);
    if (reducedMotion) {
      set(end);
      then?.();
      return;
    }
    let began;
    const step = (now) => {
      began ??= now;
      const x = clamp((now - began) / duration);
      set(start + (end - start) * ease(x));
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
    box.append(before);
    before.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => before.remove();
  }

  // A keyboard user's focus follows to the next thing to press.
  const holdsFocus = () => [bodyButton, ribbonButton, lidButton, ...treatButtons].includes(document.activeElement);

  function untie() {
    if (stage.dataset.state !== 'closed') return;
    stage.dataset.state = 'untying';
    const follow = holdsFocus();
    const done = () => {
      stage.dataset.state = 'untied';
      for (const [, element] of ribbon) element.hidden = true;
      ribbonButton.hidden = true;
      bodyButton.hidden = true;
      lidButton.hidden = false;
      setText(hint, 'chocolate-box.hintLid');
      if (follow) lidButton.focus({ preventScroll: true });
    };
    // At an even pace, so each stage of the knot coming undone can be seen.
    crossFade(() => glide(setRibbon, pulled, 1, done, UNTIE_MS * (1 - pulled), (x) => x));
  }

  function lift() {
    if (stage.dataset.state !== 'untied') return;
    stage.dataset.state = 'lifting';
    const follow = holdsFocus();
    crossFade(() =>
      glide(setLid, lifted, 1, () => {
        stage.dataset.state = 'tasting';
        lid.hidden = true;
        lidButton.hidden = true;
        for (const button of treatButtons) button.hidden = false;
        readAll.hidden = false;
        setText(hint, 'chocolate-box.hintTaste');
        if (follow) treatButtons[0].focus({ preventScroll: true });
      }, 650),
    );
  }

  // ---------- the message, a part for each chocolate ----------
  // Where each word ends, so a part never stops inside one.
  const ends = [...m.matchAll(/\S+/g)].map((match) => match.index + match[0].length);
  const parts = Math.min(treatButtons.length, ends.length);
  let taken = 0;
  let shown = 0;
  // Shows the message up to `cut`, the part that is new set apart so that it can fade in.
  function write(cut) {
    const fresh = document.createElement('span');
    fresh.className = 'new';
    fresh.textContent = m.slice(shown, cut);
    text.replaceChildren(m.slice(0, shown), fresh);
    // Set once the words are in: Chromium does not look again at text that arrives later.
    text.dir = 'auto';
    shown = cut;
    return fresh;
  }

  function finish() {
    if (stage.dataset.state === 'open') return;
    cancelAnimationFrame(frame);
    stage.dataset.state = 'open';
    for (const element of [bodyButton, ribbonButton, lidButton, ...treatButtons, hint, readAll]) element.hidden = true;
    write(m.length);
    waiting.allowSkip(false);
    $('.send-back').hidden = false;
    slip.hidden = false;
    slip.scrollTop = 0;
    slip.focus({ preventScroll: true });
    // Only as far as the message, so the box stays on screen with it.
    text.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
    onOpen?.();
  }

  function take(i) {
    const button = treatButtons[i];
    if (stage.dataset.state !== 'tasting' || button.disabled) return;
    const follow = document.activeElement === button;
    button.disabled = true;
    treats[i].classList.add('taken');
    crumbs[i].classList.add('shown');
    name();
    taken++;
    if (taken >= parts) return finish();
    const fresh = write(ends[Math.ceil((ends.length * taken) / parts) - 1]);
    // The hint has done its work, and the words want its room.
    hint.hidden = true;
    slip.hidden = false;
    // The new words come into view inside the slip. The page moves only as far as it must to keep the
    // way to the whole message on the screen under them.
    slip.scrollTop = fresh.offsetTop - 16;
    readAll.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
    $('.tasted').textContent = fresh.textContent.trim();
    if (follow) (treatButtons.slice(i + 1).find((next) => !next.disabled) ?? treatButtons.find((next) => !next.disabled))?.focus({ preventScroll: true });
  }

  function wobble() {
    if (stage.dataset.state !== 'closed') return;
    if (locked) onPeek?.();
    else setText(hint, 'chocolate-box.hintRibbon');
    if (!reducedMotion && !stack.getAnimations().length) {
      stack.animate(
        ['0deg', '-3deg', '2.5deg', '-1deg', '0deg'].map((angle) => ({ transform: `rotate(${angle})` })),
        { duration: 600, easing: 'ease-in-out' },
      );
    }
  }

  const stageUnits = () => STAGE[1] / box.clientHeight;
  bodyButton.addEventListener('click', wobble);
  // The tail is pulled down; the knot gives way once it has been pulled far enough.
  drag(ribbonButton, {
    towards: -1,
    onPress: untie,
    canDrag: () => stage.dataset.state === 'closed',
    onStart: () => cancelAnimationFrame(frame),
    onMove: (down) => setRibbon(clamp((down * stageUnits()) / PULL) * 0.5),
    onEnd: ({ flicked, cancelled }) => {
      if (!cancelled && (pulled > 0.22 || (flicked && pulled > 0.08))) untie();
      else glide(setRibbon, pulled, 0);
    },
  });
  drag(lidButton, {
    onPress: lift,
    canDrag: () => stage.dataset.state === 'untied',
    onStart: () => cancelAnimationFrame(frame),
    onMove: (up) => setLid(clamp((up * stageUnits()) / LIFT)),
    onEnd: ({ flicked, cancelled }) => {
      if (!cancelled && (lifted > 0.4 || (flicked && lifted > 0.12))) lift();
      else glide(setLid, lifted, 0);
    },
  });
  treatButtons.forEach((button, i) => button.addEventListener('click', () => take(i)));
  readAll.addEventListener('click', finish);

  // Also what turns a waiting gift into the real one, where it stands.
  function unlock() {
    locked = false;
    waiting.allowSkip(true);
    ribbonButton.hidden = false;
    hint.hidden = false;
    setText(hint, 'chocolate-box.hint');
  }
  if (locked) {
    ribbonButton.hidden = true;
    hint.hidden = true;
  } else unlock();

  const cleanup = () => {
    cancelAnimationFrame(frame);
    waiting.stop();
    stopNaming();
  };
  cleanup.unlock = unlock;
  return cleanup;
}

export default {
  id: 'chocolate-box',
  title: 'chocolate-box.title',
  lead: 'chocolate-box.lead',
  icon: () => `<img src="${art(`${boxes[0]}-thumb`)}" alt="" draggable="false" />`,
  choices: [{ key: 'b', name: 'box', label: 'chocolate-box.box', values: boxes, fallback: boxes[0] }],
  picture: (field, value) => `<img class="boxed" src="${art(`${value}-thumb`)}" alt="" draggable="false" />`,
  // The page takes its colours from the box.
  theme: GIFT_PAGES['chocolate-box'].theme,
  // What falls across the page behind it.
  falling: { kind: 'confetti', size: [6, 11], seconds: [18, 30] },
  limits,
  parse,
  mount,
  looks: ['b'],
  given,
};
