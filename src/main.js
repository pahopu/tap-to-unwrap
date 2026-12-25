import '@fontsource/lora/400.css';
import '@fontsource/lora/600.css';
import './style.css';
import { initI18n, translate } from './shared/i18n.js';
import { decodeLink } from './shared/link.js';
import { parseOpening } from './shared/opening.js';
import { getGift } from './gifts/registry.js';
import { setTheme } from './shared/dom.js';
import { createPage } from './pages/create.js';
import { recipientPage } from './pages/recipient.js';
import { brokenPage } from './pages/broken.js';

const app = document.getElementById('app');
let cleanup;

function route() {
  cleanup?.();
  app.replaceChildren();
  window.scrollTo(0, 0);
  setTheme();

  const hash = location.hash;
  const root = document.documentElement;
  if (hash === '' || hash === '#') {
    root.dataset.page = 'create';
    cleanup = createPage(app);
  } else {
    const link = decodeLink(hash);
    const gift = link && getGift(link.giftId);
    const data = gift?.parse(link.data, link.extra);
    const opensAt = data && parseOpening(link.data.o);
    const page = data && opensAt !== null;
    root.dataset.page = page ? 'gift' : 'broken';
    cleanup = page ? recipientPage(app, gift, data, opensAt) : brokenPage(app);
  }
  translate(document);
}

// Android opens a menu on a long press whatever the styles say. A mouse's right click is left alone.
document.addEventListener('contextmenu', (event) => {
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  if (event.target.closest('.topbar, button, .button, summary, .choice, .draw, .globe-wrap, .hint, .when, .envelope, .countdown')) event.preventDefault();
});

document.getElementById('brand').href = import.meta.env.BASE_URL;
initI18n(document.getElementById('lang'));
window.addEventListener('hashchange', route);
route();
