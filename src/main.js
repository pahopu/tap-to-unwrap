import './style.css';
import { loadFonts } from './shared/fonts.js';
import { initI18n, translate } from './shared/i18n.js';
import { decodeLink } from './shared/link.js';
import { parseOpening } from './shared/opening.js';
import { getGift } from './gifts/registry.js';
import { inPreview, setTheme } from './shared/dom.js';
import { createPage } from './pages/create.js';
import { recipientPage } from './pages/recipient.js';
import { brokenPage } from './pages/broken.js';
import { THANKS } from './shared/thanks-pages.js';
import { parseThanks, thanksPage } from './thanks/page.js';

const app = document.getElementById('app');
let cleanup;
// The address the page was last drawn for.
let shown;

function route() {
  const hash = location.hash;
  // `#new/<gift>` is the create page with that gift chosen, as "Send one back" asks for.
  const fresh = /^#new\/([a-z-]+)$/.exec(hash);
  const creating = hash === '' || hash === '#' || fresh !== null;
  const link = creating ? null : decodeLink(hash);
  cleanup?.();
  // If the wait was long enough to be seen, the gift's own placeholder takes over without a gap.
  const boot = app.querySelector('.boot');
  const seen = boot !== null && Number(getComputedStyle(boot).opacity) > 0.1;
  document.documentElement.toggleAttribute('data-waited', seen);
  app.replaceChildren();
  window.scrollTo(0, 0);
  setTheme();

  const root = document.documentElement;
  // The page is drawn at once. Only the hand lettering waits, briefly, so it never changes shape.
  root.dataset.fonts = 'waiting';
  loadFonts(JSON.stringify(link?.data ?? '')).then(() => delete root.dataset.fonts);
  if (creating) {
    root.dataset.page = 'create';
    cleanup = createPage(app, fresh && getGift(fresh[1]));
    // The form lives at the plain address, not under a received gift's path. And the request has been
    // met; a reload should show the draft as it now stands.
    if (fresh || location.pathname !== import.meta.env.BASE_URL) history.replaceState(null, '', import.meta.env.BASE_URL + location.search);
  } else {
    const thanks = link?.giftId === THANKS && parseThanks(link.data, link.extra);
    const gift = link && getGift(link.giftId);
    const data = gift?.parse(link.data, link.extra);
    const opensAt = data && parseOpening(link.data.o);
    const page = data && opensAt !== null;
    root.dataset.page = page || thanks ? 'gift' : 'broken';
    cleanup = thanks ? thanksPage(app, thanks) : page ? recipientPage(app, gift, data, opensAt, link.data) : brokenPage(app);
    // Or this page is older than the link: see index.html.
    if (!page && !thanks) window.renew();
  }
  shown = location.href;
  translate(document);
}

// Android opens a menu on a long press whatever the styles say. A mouse's right click is left alone.
document.addEventListener('contextmenu', (event) => {
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  if (event.target.closest('.topbar, button, .button, summary, .choice, .draw, .globe-wrap, .hint, .when, .envelope, .box, .cake, .bouquet, .countdown, .thanks, .thanks-give')) event.preventDefault();
});

const brand = document.getElementById('brand');
brand.href = import.meta.env.BASE_URL;
// Inside the sender's preview the logo leads back to their form, not to a second one in the frame.
if (inPreview()) {
  brand.addEventListener('click', (event) => {
    event.preventDefault();
    window.parent.postMessage('close-preview', location.origin);
  });
}
initI18n(document.getElementById('lang'));
// Going back or forward between a gift's own path and the form's gives a popstate and no hashchange;
// elsewhere one move gives both, and the page is drawn once.
const move = () => location.href !== shown && route();
window.addEventListener('hashchange', move);
window.addEventListener('popstate', move);

// WebKit can run this before the stylesheet is applied, and a page drawn then would fade and jump
// into its styles. (In development there is no such link, so nothing is waited for.)
const sheet = document.querySelector('link[rel=stylesheet]');
if (!sheet || sheet.sheet) route();
else {
  const events = [[sheet, 'load'], [sheet, 'error'], [window, 'load']];
  const start = () => {
    for (const [target, type] of events) target.removeEventListener(type, start);
    route();
  };
  for (const [target, type] of events) target.addEventListener(type, start);
}
