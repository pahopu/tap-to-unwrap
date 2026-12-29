// Where a shut gift sits, the same for every gift: what is painted, with what is under it, is centred in
// the room below the heading. All that is set is a space after the heading, so nothing moves when the
// gift opens or its time comes. A gift marks what to place with `data-gift`: the part of its stage, from
// the top, that stays blank while it is shut.
import './place.css';
import { html } from '../shared/dom.js';

// Under the gift: its hint, the button that asks to be shaken, or the wait.
const UNDER = '.hint, #motion, .motion, .countdown';
// A phone on its side, as in the stylesheets.
const ON_ITS_SIDE = '(orientation: landscape) and (max-height: 32rem)';
const EDGE = 8;

export function placeGift(container) {
  // The screen with the browser's bars showing, so that bars coming and going move nothing.
  const screen = html('<div class="small-screen" aria-hidden="true"></div>').firstElementChild;
  container.append(screen);
  const heading = container.querySelector('h1');
  const gift = container.querySelector('[data-gift]');
  const stage = gift.closest('[data-state]');
  const size = () => `${window.innerWidth}x${screen.offsetHeight}`;
  let seen;
  let drop = 0;
  let headHeight;

  const set = (value) => {
    drop = value;
    container.style.setProperty('--drop', `${value}px`);
  };

  function place() {
    seen = size();
    headHeight = heading.offsetHeight;
    const head = heading.getBoundingClientRect().bottom;
    const box = gift.getBoundingClientRect();
    const blank = box.height * Number(gift.dataset.gift);
    const under = [...container.querySelectorAll(UNDER)].filter((element) => element.getClientRects().length);
    const painted = Math.max(box.bottom, ...under.map((element) => element.getBoundingClientRect().bottom)) - box.top - blank;
    // From the heading to the top of the painting, before any space was added.
    const above = box.top - head - drop + blank;
    const room = screen.offsetHeight - head - window.scrollY;
    set(Math.max(0, Math.floor((room - painted) / 2 - above)));
    reveal(blank, painted);
  }

  // A phone on its side may be too short for the gift under its heading: scroll just as far as it
  // takes to have the whole painting on screen, and never past its top.
  function reveal(blank, painted) {
    if (!window.matchMedia(ON_ITS_SIDE).matches) return;
    const top = gift.getBoundingClientRect().top + blank + window.scrollY;
    const further = Math.min(top + painted - window.innerHeight, top - EDGE);
    if (further > window.scrollY) window.scrollTo(0, further);
  }

  const shut = () => stage.dataset.state !== 'open';
  // A turned phone or a resized window. An opened gift is being read, so it only gives its space back.
  const resized = () => {
    if (size() === seen) return;
    if (shut()) place();
    else {
      seen = size();
      set(0);
    }
  };
  // The heading may wrap differently once its lettering is in, or in another language.
  // Only a change of height counts: the observer also reports once by itself, however late, and the
  // countdown may be over by then.
  const settle = () => shut() && heading.offsetHeight !== headHeight && place();
  const watcher = new ResizeObserver(settle);
  // WebKit does not always report the change the lettering brings, so its arrival is watched too.
  const lettering = new MutationObserver(settle);

  place();
  watcher.observe(heading);
  lettering.observe(document.documentElement, { attributeFilter: ['data-fonts'] });
  window.addEventListener('resize', resized);
  return () => {
    watcher.disconnect();
    lettering.disconnect();
    window.removeEventListener('resize', resized);
  };
}
