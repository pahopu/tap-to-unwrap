// Flowers under a conical hat (nón lá): lift it off, and the bunch springs up while the hat turns over to
// show what is written inside, as in a poem hat from Huế. What will not fit there goes on a slip below.
import { HAT } from '../../../art/flower-layout.js';
import { html, prefersReducedMotion, setOwnText } from '../../shared/dom.js';
import { drag } from '../../shared/drag.js';
import { setText } from '../../shared/i18n.js';
import { holdPictures } from '../../shared/loading.js';
import { art, bunch, clamp, nameFlowers, onBunch, percent, placeIn, spring } from './bunch.js';
import { cut } from './cut.js';

// How far the finger travels, in stage units, to lift the hat right off, and how far the hat goes.
const PULL = 340;
const RISE = [26, -250];
const LIFT_MS = 560;
// The sizes the words are tried at inside the hat, in rem, and the one they have when some go below.
const SIZES = [2.4, 1.9, 1.6, 1.4, 1.25];

// `locked` is the gift before its time: it can be played with, but holds no message and will not open.
export function mountHat(container, { kinds, n, m }, { sendBackUrl, onSendBack, locked = false, onPeek, onOpen }) {
  const reducedMotion = prefersReducedMotion();
  const { stage: STAGE, boxes, bunch: BUNCH, scale, knot, at, tilt, hat: SIZE } = HAT;
  const onStage = placeIn(STAGE);
  const picture = (name, place, size) => `<img class="hat-${name}" src="${art(`hat-${name}`)}" style="${placeIn(size)(place)}" alt="" draggable="false" />`;
  const turned = [STAGE[0], 800];

  container.append(
    html(`
      <div class="flower-stage" data-state="closed" data-way="hat">
        <h1><span data-i18n="flowers.for"></span> <bdi class="who"></bdi></h1>
        <div class="bouquet" data-gift="0.05" data-stands="0.88">
          <div class="picture-stack">
            <div class="bunch" style="${onStage([knot[0] - 400 * scale, knot[1] - 700 * scale, BUNCH[0] * scale, BUNCH[1] * scale])}">
              ${bunch(kinds, (slot, i) => `--across:${onBunch(HAT.pressed[i][0])};--down:${onBunch(HAT.pressed[i][1])}`)}
              ${picture('tie', boxes.tie, BUNCH)}
            </div>
            <div class="hat" style="${onStage([...at, ...SIZE])}">${picture('cone', boxes.cone, SIZE)}${picture('under', boxes.under, SIZE)}</div>
          </div>
          <button type="button" class="hit hit-body" data-i18n-attr="aria-label:flowers.underHatLabel"></button>
          <button type="button" class="hit hit-hat" data-i18n-attr="aria-label:flowers.hatLabel" hidden></button>
        </div>
        <p class="hint" role="status"></p>
        <article class="poem-hat" hidden tabindex="-1">
          <div class="poem" id="text"><div class="hat-open">${picture('strap', boxes.strap, turned)}${picture('inside', boxes.inside, turned)}<div class="verse"><p class="message"></p></div></div><p class="message hat-slip" hidden></p></div>
          <div class="lying" role="img"></div>
          <a class="button send-back" data-i18n="flowers.sendBack"></a>
        </article>
      </div>
    `),
  );

  const $ = (selector) => container.querySelector(selector);
  const stage = $('.flower-stage');
  const bouquet = $('.bouquet');
  const stack = $('.picture-stack');
  const flowers = $('.bunch');
  const hat = $('.hat');
  const under = $('.hat-under');
  const opened = $('.poem-hat');
  const text = $('#text');
  const inside = $('.hat-open');
  const verse = $('.verse');
  const inHat = $('.verse .message');
  const slip = $('.hat-slip');
  const lying = $('.lying');
  const hint = $('.hint');
  const [bodyButton, hatButton] = ['.hit-body', '.hit-hat'].map($);
  setOwnText($('h1 .who'), n);
  const stopNaming = nameFlowers(lying, kinds);
  $('.send-back').href = sendBackUrl;
  $('.send-back').addEventListener('click', onSendBack);

  // All of it comes in together, the inside of the hat too; until then a wrapped shape stands in.
  const waiting = holdPictures(bouquet, {
    art: [stack, ...inside.querySelectorAll('img')],
    shape: 'hat',
    after: bouquet,
    // Straight to the message, for when the pictures will not come.
    onSkip: () => finish(),
  });
  waiting.allowSkip(!locked);

  // ---------- the hat: from 0, down over the flowers, to 1, right off them ----------
  let lifted = 0;
  function lift(progress) {
    lifted = progress;
    const [x, y] = RISE.map((far, i) => (far / SIZE[i]) * 100 * progress);
    hat.style.transform = `translate(${x}%, ${y}%) rotate(${tilt * (1 - progress * 2)}rad)`;
    // Its dark inside comes into sight as it goes up.
    under.style.opacity = clamp((progress - 0.06) * 6);
    flowers.style.setProperty('--pressed', String(1 - clamp(progress * 1.5)));
  }
  lift(0);

  let frame = 0;
  // Takes the hat from where it is to `end`; with Reduce motion it simply arrives.
  function glide(end, then, duration = 320) {
    cancelAnimationFrame(frame);
    const start = lifted;
    if (reducedMotion) {
      lift(end);
      then?.();
      return;
    }
    let began;
    const step = (now) => {
      began ??= now;
      const x = clamp((now - began) / duration);
      lift(start + (end - start) * (1 - (1 - x) ** 2));
      if (x < 1) frame = requestAnimationFrame(step);
      else then?.();
    };
    frame = requestAnimationFrame(step);
  }

  function takeOff() {
    if (stage.dataset.state !== 'closed' || locked) return;
    stage.dataset.state = 'lifting';
    glide(1, finish, LIFT_MS * (1 - lifted));
  }

  // ---------- the words ----------
  // As large as the whole message can be inside the hat; if it is too long for that, its first part is
  // there and the rest on the slip. Everything is in the page in order, whichever it is.
  function write() {
    const fits = (words, size) => {
      inHat.style.fontSize = `${size}rem`;
      inHat.textContent = words;
      return inHat.offsetHeight <= verse.clientHeight;
    };
    const whole = SIZES.some((size) => fits(m, size));
    const [first, gap, rest] = whole ? [m, '', ''] : cut(m, (words) => fits(words, SIZES.at(-1)));
    inHat.textContent = first;
    slip.hidden = !rest;
    slip.textContent = rest;
    // The space or line break between them, which shows nowhere but is part of the message.
    if (inside.nextSibling !== slip) inside.nextSibling.remove();
    if (gap) inside.after(gap);
  }
  // Again whenever the hat changes size or the lettering comes in, both of which change what fits.
  let wide = 0;
  const sizes = new ResizeObserver(() => {
    if (!inside.clientWidth || inside.clientWidth === wide) return;
    wide = inside.clientWidth;
    write();
  });
  const lettering = new MutationObserver(write);

  function finish() {
    if (stage.dataset.state === 'open') return;
    cancelAnimationFrame(frame);
    const hatAt = hat.getBoundingClientRect();
    const heldAt = flowers.getBoundingClientRect();
    stage.dataset.state = 'open';
    waiting.allowSkip(false);
    for (const element of [bodyButton, hatButton, hint]) element.hidden = true;
    // If the pictures never came, the words have the page to themselves.
    if (bouquet.dataset.art === 'failed' || bouquet.dataset.art === 'loading') lying.hidden = true;
    else {
      flowers.removeAttribute('style');
      flowers.style.setProperty('--pressed', '0');
      lying.append(flowers);
    }
    bouquet.hidden = true;
    opened.hidden = false;
    wide = inside.clientWidth;
    write();
    // Set once the words are in: Chromium does not look again at text that arrives later.
    text.dir = 'auto';
    sizes.observe(inside);
    lettering.observe(document.documentElement, { attributeFilter: ['data-fonts'] });
    opened.focus({ preventScroll: true });
    if (!reducedMotion) turnOver(hatAt, heldAt);
    // Too tall for the screen, it is read from the hat down, with the heading over it.
    const tall = opened.offsetHeight > window.innerHeight - 96;
    (tall ? $('h1') : opened).scrollIntoView({ block: tall ? 'start' : 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
    onOpen?.();
  }

  // Brings an element from `from`, a place on the screen, to where it now is. `as` is how it starts out.
  function bring(element, from, as = '') {
    const to = element.getBoundingClientRect();
    const [x, y] = [from.x + from.width / 2 - to.x - to.width / 2, from.y + from.height / 2 - to.y - to.height / 2];
    const start = `translate(${x}px, ${y}px) scale(${from.width / to.width}) ${as}`;
    element.animate([{ transform: start }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' });
  }
  // The lifted hat tips back towards the reader until its opening is round, while the bunch goes to its
  // place below and springs up.
  function turnOver(hatAt, heldAt) {
    bring(inside, hatAt, 'rotate(7deg) scaleY(0.62)');
    // Stretched until its point and its brim lie on those of the hat as it will be.
    hat.style.cssText = placeIn(turned)([8, -24, SIZE[0] * 1.12, SIZE[1] * 1.4]);
    inside.append(hat);
    hat.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).onfinish = () => hat.remove();
    verse.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 400, fill: 'backwards' });
    if (!slip.hidden) slip.animate([{ opacity: 0, transform: 'translateY(-40%)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 500, easing: 'ease-out', fill: 'backwards' });
    if (lying.hidden) return;
    bring(flowers, heldAt);
    spring(flowers);
  }

  function wobble() {
    if (stage.dataset.state !== 'closed') return;
    if (locked) onPeek?.();
    else setText(hint, 'flowers.hintLift');
    if (!reducedMotion && !stack.getAnimations().length) {
      stack.animate(
        ['0deg', '-3deg', '2.5deg', '-1deg', '0deg'].map((angle) => ({ transform: `rotate(${angle})` })),
        { duration: 600, easing: 'ease-in-out' },
      );
    }
  }

  bodyButton.addEventListener('click', wobble);
  drag(hatButton, {
    onPress: takeOff,
    canDrag: () => stage.dataset.state === 'closed' && !locked,
    onStart: () => cancelAnimationFrame(frame),
    onMove: (far) => lift(clamp((far * (STAGE[0] / bouquet.clientWidth)) / PULL) * 0.9),
    onEnd: ({ flicked, cancelled }) => {
      if (!cancelled && (lifted > 0.35 || (flicked && lifted > 0.1))) takeOff();
      else glide(0);
    },
  });

  // Also what turns a waiting gift into the real one, where it stands.
  function unlock() {
    locked = false;
    waiting.allowSkip(true);
    hatButton.hidden = false;
    hint.hidden = false;
    setText(hint, 'flowers.hintHat');
  }
  if (locked) hint.hidden = true;
  else unlock();

  const cleanup = () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    lettering.disconnect();
    waiting.stop();
    stopNaming();
  };
  cleanup.unlock = unlock;
  return cleanup;
}
