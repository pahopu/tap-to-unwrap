import '@fontsource/lora/400.css';
import '@fontsource/lora/600.css';
import './style.css';
import { initI18n, translate } from './shared/i18n.js';
import { decodeLink } from './shared/link.js';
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
  if (hash === '' || hash === '#') {
    cleanup = createPage(app);
  } else {
    const link = decodeLink(hash);
    const gift = link && getGift(link.giftId);
    const data = gift?.parse(link.data);
    cleanup = data ? recipientPage(app, gift, data) : brokenPage(app);
  }
  translate(document);
}

document.getElementById('brand').href = import.meta.env.BASE_URL;
initI18n(document.getElementById('lang'));
window.addEventListener('hashchange', route);
route();
