// What whoever gave a gift sees of a thank-you: the gift they gave stands there, opened, and the sticker
// bursts out of it with its line.
import './page.css';
import { getGift } from '../gifts/registry.js';
import { html, prefersReducedMotion, setOwnText, setTheme } from '../shared/dom.js';
import { GIFT_PAGES } from '../shared/gift-pages.js';
import { onLanguageChange, t, translate } from '../shared/i18n.js';
import { holdPictures } from '../shared/loading.js';
import { setRoom } from '../shared/room/room.js';
import { STICKERS } from '../shared/thanks-pages.js';
import { art, limits } from './stickers.js';

// What flies out with the chosen sticker, which is every `null` here: [which, across, down, size, turn],
// in percent of the scene and in degrees. The far ones are larger. The last figure says which of them
// lie about the sticker when nothing may move.
const FLYING = [
  [null, 12, 30, 23, -24], [null, 88, 31, 24, 22], ['heart', 10, 10, 17, -18, 1], ['popper', 90, 11, 18, 14, 1],
  ['sun', 11, 52, 17, -16, 1], [null, 89, 54, 17, 30], [null, 29, 50, 16, -12], ['heart', 72, 52, 14, 16, 1],
  ['blossom', 20, 68, 12, 10, 1], ['tea', 81, 69, 12, 18, 1], [null, 59, 60, 13, 10], ['blossom', 42, 62, 10, -8],
];
const WOBBLE_MS = 620;

const isText = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);

// Link data is untrusted: accept only the exact shape give.js writes, and a gift its own code accepts.
export function parseThanks(data, extra) {
  const { t: sticker, g, d = {}, n, m } = data ?? {};
  const gift = typeof g === 'string' && getGift(g);
  if (!STICKERS.includes(sticker) || !gift || extra !== undefined) return null;
  if ((n !== undefined && !isText(n, limits.name)) || (m !== undefined && !isText(m, limits.line))) return null;
  const looks = Object.fromEntries(gift.looks.filter((key) => d?.[key] !== undefined).map((key) => [key, d[key]]));
  // The gift reads its own looks. The words that came with it are not in a thank-you.
  const given = gift.parse({ ...looks, n: '-', m: '-' });
  return given && { sticker, gift, given, theme: GIFT_PAGES[gift.id].theme(looks), n: n?.normalize('NFC'), m: m?.normalize('NFC') };
}

export function thanksPage(app, { sticker, gift, given, theme, n, m }) {
  const still = prefersReducedMotion();
  const { ratio, stands, shape, markup, dress } = gift.given(given);
  setTheme(theme);
  const page = html(`
    <div class="thanks" data-burst="waiting" style="--ratio:${ratio}">
      <h1></h1>
      <div class="thanks-scene">
        <div class="thanks-said">
          <div class="thanks-place"><${still ? 'span role="img"' : 'button type="button" disabled'} class="thanks-big"><img src="${art(sticker)}" width="480" height="480" alt="" draggable="false" /></${still ? 'span' : 'button'}></div>
          <p class="thanks-slip" hidden></p>
        </div>
        <div class="thanks-given">
          <div class="thanks-gift" role="img">${markup}</div>
        </div>
        <div class="thanks-flying" aria-hidden="true">
          ${FLYING.map(([name, x, y, size, turn, lies]) => `<img${lies ? ' class="lies"' : ''} src="${art(`${name ?? sticker}-small`)}" style="left:${x - size / 2}%;top:${y}%;width:${size}%;--turn:${turn}deg" alt="" draggable="false" />`).join('')}
        </div>
      </div>
      <div class="thanks-after">
        <a class="button" href="#new/${gift.id}" data-i18n="thanks.more"></a>
        ${still ? '' : '<p class="thanks-again" data-i18n="thanks.again"></p>'}
      </div>
    </div>
  `).firstElementChild;
  app.append(page);
  const $ = (selector) => page.querySelector(selector);
  const [heading, big, slip, holder, picture, place] = ['h1', '.thanks-big', '.thanks-slip', '.thanks-given', '.thanks-gift', '.thanks-place'].map($);
  const flying = [...page.querySelectorAll('.thanks-flying img')];
  dress?.(picture);
  if (m) {
    setOwnText(slip, m);
    slip.hidden = false;
  }
  const name = () => {
    if (n) {
      // The name sits where each language puts it, and keeps its own writing direction there.
      const [before, after] = t('thanks.from').split('{name}');
      const who = document.createElement('bdi');
      who.className = 'who';
      setOwnText(who, n);
      heading.replaceChildren(before, who, after);
    } else heading.textContent = t('thanks.unsigned');
    const label = t(`thanks.sticker.${sticker}`);
    big.setAttribute('aria-label', still ? label : fill(t('thanks.replay'), { sticker: label }));
    picture.setAttribute('aria-label', fill(t('thanks.gift'), { gift: t(`${gift.id}.name`) }));
  };
  const stopNaming = onLanguageChange(name);
  name();
  translate(page);

  // ---------- the burst ----------
  let playing = [];
  let stopped = false;
  const play = (element, frames, options) => {
    const animation = element.animate(frames, { fill: 'both', ...options });
    playing.push(animation);
    return animation.finished;
  };
  // From the middle of the gift to where an element lies.
  function out(element) {
    const from = picture.getBoundingClientRect();
    const to = element.getBoundingClientRect();
    return `translate(${from.x + from.width / 2 - to.x - to.width / 2}px, ${from.y + from.height * 0.45 - to.y - to.height / 2}px)`;
  }
  async function burst() {
    page.dataset.burst = 'bursting';
    for (const animation of playing) animation.cancel();
    playing = [];
    // Measured while nothing has moved yet.
    const starts = new Map([big, ...flying].map((element) => [element, out(element)]));
    play(picture, ['0deg', '-4deg', '4deg', '-5deg', '5deg', '0deg'].map((angle, i) => ({ transform: `rotate(${angle}) scale(${1 - Math.min(i, 4) * 0.02})` })), { duration: WOBBLE_MS, easing: 'ease-in-out', fill: 'none' });
    play(picture, [{ transform: 'scale(0.92, 0.92)' }, { transform: 'scale(1.1, 1.06)', offset: 0.35 }, { transform: 'none' }], { duration: 500, delay: WOBBLE_MS, easing: 'ease-out', fill: 'none' });
    flying.forEach((element, i) => {
      const turn = element.style.getPropertyValue('--turn');
      play(
        element,
        [
          { opacity: 0, transform: `${starts.get(element)} scale(0.2)`, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)' },
          { opacity: 1, transform: `${starts.get(element)} scale(0.3)`, offset: 0.03, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)' },
          { opacity: 1, transform: `translateY(0) rotate(${turn})`, offset: 0.42, easing: 'ease-in' },
          { opacity: 1, transform: `translateY(35%) rotate(calc(${turn} * 1.3))`, offset: 0.7, easing: 'ease-in' },
          { opacity: 0, transform: `translateY(170%) rotate(calc(${turn} * 2))` },
        ],
        { duration: 2300, delay: WOBBLE_MS + (i % 5) * 45 },
      );
    });
    if (!slip.hidden) play(slip, [{ opacity: 0, transform: 'translateY(60%) scale(0.9)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: WOBBLE_MS + 750, easing: 'cubic-bezier(0.3, 1.3, 0.6, 1)' });
    await play(
      big,
      [
        { opacity: 0, transform: `${starts.get(big)} scale(0.12) rotate(-30deg)` },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, transform: 'scale(1.12) rotate(5deg)', offset: 0.62 },
        { opacity: 1, transform: 'rotate(-4deg)' },
      ],
      { duration: 950, delay: WOBBLE_MS, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
    ).catch(() => {});
    if (stopped) return;
    page.dataset.burst = 'done';
    big.disabled = false;
  }
  // Nobody sees a burst in a tab that is still in the background.
  const start = () => {
    if (stopped || document.hidden) return;
    document.removeEventListener('visibilitychange', start);
    if (still) page.dataset.burst = 'done';
    else burst();
  };
  const begin = () => {
    document.addEventListener('visibilitychange', start);
    start();
  };
  // Not switched off while it plays, which would take the keyboard away from it.
  if (!still) big.addEventListener('click', () => page.dataset.burst === 'done' && burst());

  // The gift and the sticker come in together. The small ones are only for show: nobody waits for them.
  const waiting = holdPictures(holder, {
    art: [picture, big],
    shape,
    after: holder,
    // The words without the pictures, for when those will not come.
    onSkip: () => {
      page.dataset.burst = 'done';
      waiting.allowSkip(false);
    },
    onReady: begin,
  });
  // It is smaller here than where it was opened, so the table has to come up it a little further.
  const room = setRoom(() => ({ element: holder, foot: stands - 0.08, before: place }), [holder, place, heading]);

  return () => {
    stopped = true;
    for (const animation of playing) animation.cancel();
    document.removeEventListener('visibilitychange', start);
    waiting.stop();
    room.leave();
    stopNaming();
  };
}
