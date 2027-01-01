// Flowers still in bud, in a porcelain pot. Carry the can over them and water falls for as long as it is
// held there: the plants under it grow first, and keep what they have grown when the can goes back. A
// press waters the whole pot in one go. Once all are out, the message comes up on the porcelain, and what
// will not fit there goes on a slip below.
import { POT, VIEWS } from '../../../art/flower-layout.js';
import { html, prefersReducedMotion, setOwnText } from '../../shared/dom.js';
import { drag } from '../../shared/drag.js';
import { setText } from '../../shared/i18n.js';
import { holdPictures } from '../../shared/loading.js';
import { art, bring, clamp, kindAt, nameFlowers, percent, placeIn, turnOf, view } from './bunch.js';
import { layWords } from './verse.js';

// How long a plant right under the water takes to grow, and what share of that water one far from it gets.
const GROW_MS = 1350;
const SPLASH = 0.35;
// How far either side of the spout the water does most, in stage units.
const REACH = 170;
// Where the can may be carried from where it waits: left and right, up and down.
const ROAM = { x: [-290, 20], y: [-300, 110] };
// How far it is tipped to pour, in radians, and how far it has risen, out of their way, once all are out.
const POUR = -0.42;
const RISE = 290;
// One pass over the pot and back, when it waters by itself.
const SWEEP_MS = 3000;
// Watered this far, letting go of the can lets it finish the rest itself.
const NEARLY = 0.7;

// One plant: its stem, and its flower both in bud and out. `out` is one that has already grown.
function plant(slot, kinds, out = false) {
  const { stage, stem, boxes } = POT;
  const kind = kindAt(slot, kinds);
  const on = placeIn([stem[0], slot.length]);
  const head = (name, role, above) => {
    const [, , width, height] = VIEWS[name].map((each) => each * slot.size);
    return `<span class="${role}" style="${on([(stem[0] - width) / 2, -height / 2 - above * slot.size, width, height])}">${view(kind, name)}</span>`;
  };
  return `<span class="plant" style="${placeIn(stage)([slot.x - stem[0] / 2, slot.y - slot.length, stem[0], slot.length])};--lean:${slot.lean}rad;--turn:${turnOf(kind, slot) - slot.lean}rad;--bloom:${out ? 1 : 0};--up:${out ? 1 : slot.young / slot.length}"><span class="shoot"><img class="pot-stem" src="${art('pot-stem')}" style="${on(boxes.stem)}" alt="" draggable="false" />${head('bud', 'bud', 30)}${head(slot.view, 'bloom', 0)}</span></span>`;
}

const layer = (name) => `<img class="pot-${name}" src="${art(`pot-${name}`)}" style="${placeIn(POT.stage)(POT.boxes[name])}" alt="" draggable="false" />`;

// The pot with everything in flower, as the sender sees it again in a thank-you.
export const givenPot = ({ kinds }) => ({
  ratio: POT.stage[0] / POT.stage[1],
  stands: 0.9,
  shape: 'pot',
  markup: `<div class="bouquet"><div class="picture-stack">${layer('body')}${POT.plants.map((slot) => plant(slot, kinds, true)).join('')}${layer('leaves')}</div></div>`,
});

// `locked` is the gift before its time: it can be played with, but holds no message and will not open.
export function mountPot(container, { kinds, n, m }, { sendBackUrl, onSendBack, locked = false, onPeek, onOpen }) {
  const reducedMotion = prefersReducedMotion();
  const { stage: STAGE, boxes, can: CAN, at, scale, tilt, spout, plants } = POT;
  const onStage = placeIn(STAGE);
  const drops = Array.from({ length: 15 }, (_, i) => `<i style="left:${18 + ((i * 37) % 72)}%;animation-delay:${-((i * 155) % 420)}ms"></i>`).join('');

  // Without a space between its parts, as the opened pot, and so all of this, stands among the words.
  const painting = [
    layer('body'),
    `<div class="water">${drops}</div>`,
    ...plants.map((slot) => plant(slot, kinds)),
    layer('leaves'),
    `<div class="can" style="${onStage([...at, CAN[0] * scale, CAN[1] * scale])}"><img src="${art('pot-can')}" style="${placeIn(CAN)(boxes.can)}" alt="" draggable="false" /></div>`,
  ].join('');

  container.append(
    html(`
      <div class="flower-stage" data-state="closed" data-way="pot">
        <h1><span data-i18n="flowers.for"></span> <bdi class="who"></bdi></h1>
        <div class="bouquet" data-gift="0.14" data-stands="0.9">
          <div class="picture-stack">${painting}</div>
          <button type="button" class="hit hit-body" data-i18n-attr="aria-label:flowers.inPotLabel"></button>
          <button type="button" class="hit hit-can" data-i18n-attr="aria-label:flowers.canLabel" hidden></button>
        </div>
        <p class="hint" role="status"></p>
        <article class="planted" hidden tabindex="-1">
          <div class="poem" id="text"><div class="pot-open"><div class="lying" role="img"></div><div class="verse"><p class="message"></p></div></div><p class="message verse-slip" hidden></p></div>
          <a class="button send-back" data-i18n="flowers.sendBack"></a>
        </article>
      </div>
    `),
  );

  const $ = (selector) => container.querySelector(selector);
  const stage = $('.flower-stage');
  const bouquet = $('.bouquet');
  const stack = $('.picture-stack');
  const can = $('.can');
  const water = $('.water');
  const opened = $('.planted');
  const text = $('#text');
  const inside = $('.pot-open');
  const verse = $('.verse');
  const slip = $('.verse-slip');
  const lying = $('.lying');
  const hint = $('.hint');
  const [bodyButton, canButton] = ['.hit-body', '.hit-can'].map($);
  setOwnText($('h1 .who'), n);
  const stopNaming = nameFlowers(lying, kinds);
  $('.send-back').href = sendBackUrl;
  $('.send-back').addEventListener('click', onSendBack);

  const waiting = holdPictures(bouquet, {
    art: [stack],
    shape: 'pot',
    after: bouquet,
    // Straight to the message, for when the pictures will not come.
    onSkip: () => finish(),
  });
  waiting.allowSkip(!locked);

  // ---------- the plants: each from 0, as it came, to 1, out ----------
  const grown = plants.map((slot, i) => ({ element: stack.querySelectorAll('.plant')[i], ...slot, middle: slot.x + Math.sin(slot.lean) * slot.length * 0.6, wet: 0 }));
  const all = () => grown.reduce((sum, { wet }) => sum + wet, 0) / grown.length;
  function show({ element, young, length, wet }) {
    const up = young / length;
    element.style.setProperty('--up', String(up + (1 - up) * (1 - (1 - clamp(wet / 0.85)) ** 2)));
    // It opens once it is most of the way up, a little too wide at first.
    const open = clamp((wet - 0.5) / 0.5);
    element.style.setProperty('--bloom', String(open + Math.sin(open * Math.PI) * 0.22));
  }

  // ---------- the can ----------
  let where = [0, 0];
  let tip = tilt;
  // Puts it that far from where it waits, and the water under its spout.
  function carry([x, y], angle) {
    where = [x, y];
    tip = angle;
    can.style.transform = `translate(${percent(x, CAN[0] * scale)}, ${percent(y, CAN[1] * scale)}) rotate(${angle}rad)`;
    const [left, top] = spoutAt();
    water.style.left = percent(left, STAGE[0]);
    water.style.top = percent(top, STAGE[1]);
    water.style.height = percent(plants[0].y - top, STAGE[1]);
  }
  function spoutAt() {
    const [x, y] = [0, 1].map((i) => (spout[i] - CAN[i] / 2) * scale);
    return [
      at[0] + (CAN[0] / 2) * scale + where[0] + x * Math.cos(tip) - y * Math.sin(tip),
      at[1] + (CAN[1] / 2) * scale + where[1] + x * Math.sin(tip) + y * Math.cos(tip),
    ];
  }
  carry([0, 0], tilt);

  const within = (value, [least, most]) => Math.min(Math.max(value, least), most);
  let frame = 0;
  // Calls `step` on every frame with the time since it began and since the last, until it says it is done.
  function run(step) {
    cancelAnimationFrame(frame);
    let began;
    let last;
    const next = (now) => {
      began ??= now;
      // A page that was asleep has not been watering all the while.
      const passed = Math.min(now - (last ?? now), 50);
      last = now;
      if (!step(now - began, passed)) frame = requestAnimationFrame(next);
    };
    frame = requestAnimationFrame(next);
  }
  // Waters for as long as it runs, with the can going towards where `aim` says. The can follows rather
  // than jumps, and pours once it is tipped.
  function pour(aim) {
    stack.classList.add('pouring');
    run((time, passed) => {
      const [x, y] = aim(time);
      const pull = 1 - Math.exp(-passed / 70);
      const to = [within(x, ROAM.x), within(y - RISE * all(), ROAM.y)];
      carry(where.map((from, i) => from + (to[i] - from) * pull), tip + (POUR - tip) * pull);
      const [under] = spoutAt();
      for (const each of grown) {
        if (each.wet >= 1) continue;
        each.wet = Math.min(1, each.wet + (passed / GROW_MS) * (SPLASH + (1 - SPLASH) * Math.exp(-(((each.middle - under) / REACH) ** 2))));
        show(each);
      }
      if (grown.some(({ wet }) => wet < 1)) return false;
      finish();
      return true;
    });
  }
  // The can goes back to where it waited; what has grown stays.
  function putBack() {
    stack.classList.remove('pouring');
    const [from, angle] = [where, tip];
    run((time) => {
      const left = (1 - clamp(time / 320)) ** 2;
      carry(from.map((each) => each * left), tilt + (angle - tilt) * left);
      return left === 0;
    });
  }
  // One press waters all of it, over the pot and back until the last has opened.
  function waterAll() {
    if (stage.dataset.state !== 'closed' || locked) return;
    stage.dataset.state = 'watering';
    if (reducedMotion) return finish();
    const [least, most] = ROAM.x;
    pour((time) => [(least + most) / 2 + ((most - least) / 2) * Math.cos((time / SWEEP_MS) * 2 * Math.PI), 0]);
  }

  const words = layWords(m, { inside, verse, slip });

  function finish() {
    if (stage.dataset.state === 'open') return;
    cancelAnimationFrame(frame);
    const from = bouquet.getBoundingClientRect();
    stage.dataset.state = 'open';
    waiting.allowSkip(false);
    for (const element of [bodyButton, canButton, hint]) element.hidden = true;
    // If the pictures never came, the words have the page to themselves.
    if (bouquet.dataset.art === 'failed' || bouquet.dataset.art === 'loading') lying.hidden = true;
    else {
      for (const each of grown) show(Object.assign(each, { wet: 1 }));
      stack.classList.remove('pouring');
      lying.append(stack);
    }
    bouquet.hidden = true;
    opened.hidden = false;
    words.write();
    // Set once the words are in: Chromium does not look again at text that arrives later.
    text.dir = 'auto';
    opened.focus({ preventScroll: true });
    // Before anything moves, as a page scrolls to where things are and not to where they will be.
    // Too tall for the screen, it is read from the top, with the heading over it. On a phone on its side
    // that would leave the words below the screen, so there the foot of the pot is what is in sight.
    const room = window.innerHeight - 96;
    const [target, block] = inside.offsetHeight > room ? [inside, 'end'] : opened.offsetHeight > room ? [$('h1'), 'start'] : [opened, 'nearest'];
    target.scrollIntoView({ block, behavior: reducedMotion ? 'auto' : 'smooth' });
    if (reducedMotion || lying.hidden) can.remove();
    else {
      bring(inside, from, { easing: 'ease-out' });
      const now = can.style.transform;
      can.animate([{ transform: now, opacity: 1 }, { transform: `translate(20%, -20%) ${now}`, opacity: 0 }], { duration: 450, easing: 'ease-in', fill: 'forwards' }).onfinish = () => can.remove();
      // The glaze takes the ink slowly.
      verse.animate([{ opacity: 0, filter: 'blur(4px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 900, delay: 250, fill: 'backwards' });
      if (!slip.hidden) slip.animate([{ opacity: 0, transform: 'translateY(-30%)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 700, easing: 'ease-out', fill: 'backwards' });
    }
    onOpen?.();
  }

  function wobble() {
    if (stage.dataset.state !== 'closed') return;
    if (locked) onPeek?.();
    else setText(hint, 'flowers.hintWater');
    if (!reducedMotion && !stack.getAnimations().length) {
      stack.animate(
        ['0deg', '-2deg', '1.6deg', '-0.8deg', '0deg'].map((angle) => ({ transform: `rotate(${angle})` })),
        { duration: 600, easing: 'ease-in-out' },
      );
    }
  }

  bodyButton.addEventListener('click', wobble);
  let moved = [0, 0];
  drag(canButton, {
    free: true,
    onPress: waterAll,
    canDrag: () => stage.dataset.state === 'closed' && !locked,
    onStart: () => {
      moved = [0, 0];
      if (reducedMotion) return;
      const unit = STAGE[0] / bouquet.clientWidth;
      pour(() => moved.map((far) => far * unit));
    },
    onMove: (far) => (moved = far),
    onEnd: ({ flicked, cancelled }) => {
      if (stage.dataset.state !== 'closed') return;
      if (!cancelled && (reducedMotion || flicked || all() > NEARLY)) waterAll();
      else {
        if (!reducedMotion) putBack();
        setText(hint, 'flowers.hintMore');
      }
    },
  });

  // Also what turns a waiting gift into the real one, where it stands.
  function unlock() {
    locked = false;
    waiting.allowSkip(true);
    canButton.hidden = false;
    hint.hidden = false;
    setText(hint, 'flowers.hintPot');
  }
  if (locked) hint.hidden = true;
  else unlock();

  const cleanup = () => {
    cancelAnimationFrame(frame);
    words.stop();
    waiting.stop();
    stopNaming();
  };
  cleanup.unlock = unlock;
  return cleanup;
}
