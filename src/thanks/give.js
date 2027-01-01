// Saying thank you, from under the gift one has just opened: pick a sticker, change its line or the name
// if need be, and send the link back in the same chat.
import './give.css';
import { html, prefersReducedMotion } from '../shared/dom.js';
import { onLanguageChange, setText, t, translate } from '../shared/i18n.js';
import { shareUrl } from '../shared/link.js';
import { STICKERS, THANKS, thanksPath } from '../shared/thanks-pages.js';
import { art, limits } from './stickers.js';

// What the way down to the stickers needs at the foot of the screen, so that it never lies over the message.
const NEAR = 84;
const MARGIN = 12;

async function copied(text, field) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, and some apps' own, copy only what is selected on the page.
    field.hidden = false;
    field.value = text;
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }
}

// `page` is the opened gift's. `sent` is the data its link had: its name signs the thank-you, and its
// looks are what the sender will see again. Returns what takes it all away.
export function offerThanks(page, gift, sent) {
  const near = html(`
    <button type="button" class="button primary thanks-near" hidden><img src="${art('heart-small')}" alt="" draggable="false" /><span data-i18n="thanks.near"></span></button>
  `).firstElementChild;
  const form = html(`
    <form class="thanks-give" novalidate>
      <fieldset class="thanks-pick">
        <legend data-i18n="thanks.ask"></legend>
        <div class="thanks-six">
          ${STICKERS.map((name) => `<label class="thanks-sticker"><input type="radio" name="sticker" value="${name}" /><img src="${art(`${name}-small`)}" width="144" height="144" data-i18n-attr="alt:thanks.sticker.${name}" draggable="false" /></label>`).join('')}
        </div>
      </fieldset>
      <div class="thanks-words" hidden>
        <div class="thanks-line">
          <input type="text" id="thanks-line" maxlength="${limits.line}" autocomplete="off" enterkeyhint="send" data-i18n-attr="aria-label:thanks.line;placeholder:thanks.lineHint" />
          <button class="button primary"></button>
        </div>
        <label class="thanks-sign"><span data-i18n="thanks.sign"></span><input type="text" id="thanks-sign" maxlength="${limits.name}" autocomplete="off" enterkeyhint="send" data-i18n-attr="placeholder:thanks.signHint" /></label>
        <p class="thanks-note" data-i18n="create.privacy"></p>
      </div>
      <p class="thanks-status" role="status"></p>
      <input type="text" class="thanks-link" readonly data-i18n-attr="aria-label:thanks.link" hidden />
    </form>
  `).firstElementChild;
  page.append(near, form);
  translate(near);
  translate(form);

  const $ = (selector) => form.querySelector(selector);
  const radios = [...form.querySelectorAll('[name=sticker]')];
  const [words, line, sign, status, link, send] = ['.thanks-words', '#thanks-line', '#thanks-sign', '.thanks-status', '.thanks-link', '.thanks-line button'].map($);
  const message = page.querySelector('#text');
  const sendBack = page.querySelector('.send-back, #send-back');
  const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
  const chosen = () => radios.find((radio) => radio.checked)?.value;
  setText(send, navigator.share ? 'thanks.send' : 'thanks.copy');
  sign.value = sent.n.normalize('NFC');
  for (const field of [line, sign]) field.dir = 'auto';

  // Each sticker has a line of its own, in the page's language, until the reader writes theirs.
  let own = false;
  const suggest = () => {
    if (!own && chosen()) line.value = t(`thanks.line.${chosen()}`);
  };
  const stopSuggesting = onLanguageChange(suggest);
  // What was sent or copied is no longer what the form says.
  const changed = () => {
    status.textContent = '';
    delete status.dataset.i18n;
    link.hidden = true;
  };
  line.addEventListener('input', () => {
    own = true;
    changed();
  });
  sign.addEventListener('input', changed);
  form.addEventListener('change', ({ target }) => {
    if (target.name !== 'sticker') return;
    changed();
    words.hidden = false;
    suggest();
    form.scrollIntoView({ block: 'nearest', behavior });
  });

  function address() {
    const looks = Object.fromEntries(gift.looks.filter((key) => sent[key] !== undefined).map((key) => [key, sent[key]]));
    const [n, m] = [sign, line].map(({ value }) => value.trim().normalize('NFC'));
    const data = { t: chosen(), g: gift.id, ...(Object.keys(looks).length && { d: looks }), ...(n && { n }), ...(m && { m }) };
    return shareUrl(THANKS, data, undefined, thanksPath(data.t));
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!chosen()) return;
    const url = address();
    changed();
    if (navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch (error) {
        // Changing one's mind is not a failure. Anything else leaves the link to be copied.
        if (error.name === 'AbortError') return;
      }
    }
    const done = await copied(url, link);
    link.hidden = done;
    if (done) send.focus({ preventScroll: true });
    else link.select();
    setText(status, done ? 'thanks.copied' : 'share.copyFailed');
    // A quick tap may have stopped the page on its way down here.
    form.scrollIntoView({ block: 'nearest', behavior });
  });

  // ---------- the way down to the stickers, where a long letter hides them ----------
  // It waits until the end of the message has come into sight above it, and goes once the stickers have.
  const over = (one, other) => {
    const [a, b] = [one, other].map((element) => element.getBoundingClientRect());
    return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  };
  let frame = 0;
  const look = () => {
    frame = 0;
    const read = message.getBoundingClientRect().bottom <= window.innerHeight - NEAR;
    near.hidden = !read || form.getBoundingClientRect().top < window.innerHeight - NEAR;
    near.classList.remove('aside');
    if (near.hidden || !over(near, sendBack)) return;
    // Never over "Send one back": only its heart, beside it, or nothing where that has no room either.
    near.classList.add('aside');
    near.hidden = over(near, sendBack);
  };
  const later = () => (frame ||= requestAnimationFrame(look));
  const sizes = new ResizeObserver(later);
  sizes.observe(page);
  window.addEventListener('scroll', later, { passive: true });
  window.addEventListener('resize', later);
  near.addEventListener('click', () => {
    form.scrollIntoView({ block: 'end', behavior });
    (radios.find((radio) => radio.checked) ?? radios[0]).focus({ preventScroll: true });
  });

  // ---------- the keyboard ----------
  // It covers the foot of the page, which is where the line is. While it is up the page gets that much
  // longer, so that the line and its button can be brought above it.
  const view = window.visualViewport;
  const typing = () => {
    const covered = Math.max(0, window.innerHeight - view.height * view.scale);
    const field = [line, sign].find((each) => each === document.activeElement);
    form.style.paddingBottom = field && covered > 100 ? `${covered}px` : '';
    if (!field) return;
    const below = (field === line ? send : sign).getBoundingClientRect().bottom + MARGIN - (view.offsetTop + view.height);
    if (below > 0) window.scrollBy(0, below);
  };
  view?.addEventListener('resize', typing);
  form.addEventListener('focusin', () => view && typing());

  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    stopSuggesting();
    window.removeEventListener('scroll', later);
    window.removeEventListener('resize', later);
    view?.removeEventListener('resize', typing);
  };
}
