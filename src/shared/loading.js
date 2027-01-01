// The wait for a gift's pictures: a wrapped shape with a bow holds their place, then they fade in.
// The shape only shows after a moment (see loading.css), so quick pictures never flash it.
import './loading.css';
import { html } from './dom.js';
import { translate } from './i18n.js';

// Pictures that are in this soon simply appear.
const AT_ONCE_MS = 200;
// Pictures still out after this long get the same way out as ones that failed.
const STALLED_MS = 15000;

// The bow in index.html, which is what shows before any script has run.
const bow = document.querySelector('.boot .bow')?.outerHTML ?? '';

// An image just asked for again may still say it is complete (WebKit), so only its events count.
const arrived = (image, again) =>
  new Promise((resolve, reject) => {
    const settle = () => (image.naturalWidth ? resolve() : reject(new Error('picture failed')));
    if (image.complete && !again) return settle();
    image.addEventListener('load', settle, { once: true });
    image.addEventListener('error', settle, { once: true });
  });

// `holder` is what waits, `art` the parts of it that stay unseen until every picture in them is in.
// `after` is where the way out appears if they never come. `onSkip`, when given, offers to go on
// without them. `onReady` is called once they are all there to be seen.
export function holdPictures(holder, { art, shape, after, onSkip, onReady }) {
  const images = art.flatMap((part) => (part.matches('img') ? [part] : [...part.querySelectorAll('img')]));
  const wrapping = html(`
    <span class="wrapping" data-shape="${shape}">
      <span class="parcel" aria-hidden="true">${bow}</span>
      <span class="on-its-way" data-i18n="common.onItsWay"></span>
    </span>
  `).firstElementChild;
  const notice = html(`
    <div class="art-notice" hidden>
      <p role="status" data-i18n="common.pictureFailed"></p>
      <div class="row">
        <button type="button" class="button retry" data-i18n="common.retry"></button>
        <button type="button" class="button skip" data-i18n="common.openAnyway" hidden></button>
      </div>
    </div>
  `).firstElementChild;
  holder.append(wrapping);
  after.after(notice);
  translate(holder.parentElement);
  const skip = notice.querySelector('.skip');
  for (const part of art) part.classList.add('art');

  let stalled = 0;
  let attempt = 0;
  let maySkip = Boolean(onSkip);
  const showSkip = () => {
    skip.hidden = !maySkip;
  };
  const done = () => {
    delete holder.dataset.art;
    wrapping.remove();
    onReady?.();
  };

  function wait(again = []) {
    const mine = ++attempt;
    const start = performance.now();
    holder.dataset.art = 'loading';
    notice.hidden = true;
    clearTimeout(stalled);
    stalled = setTimeout(() => {
      showSkip();
      notice.hidden = false;
    }, STALLED_MS);
    Promise.all(images.map((image) => arrived(image, again.includes(image)))).then(
      // Decoded before they are shown, so they arrive whole.
      () =>
        Promise.all(images.map((image) => image.decode().catch(() => {}))).then(() => {
          if (mine !== attempt) return;
          clearTimeout(stalled);
          notice.hidden = true;
          if (performance.now() - start < AT_ONCE_MS && !('waited' in document.documentElement.dataset)) return done();
          holder.dataset.art = 'in';
          art[0].addEventListener('animationend', function faded(event) {
            if (event.animationName !== 'art-in') return;
            art[0].removeEventListener('animationend', faded);
            done();
          });
        }),
      () => {
        if (mine !== attempt) return;
        clearTimeout(stalled);
        holder.dataset.art = 'failed';
        showSkip();
        notice.hidden = false;
      },
    );
  }

  function retry() {
    // A deploy may have removed the picture since this page was made: see index.html.
    window.renew();
    const missing = images.filter((image) => !image.complete || !image.naturalWidth);
    wait(missing);
    // Taking the address away and giving it back a moment later asks for the picture afresh.
    // WebKit ignores the same address set straight over itself.
    for (const image of missing) {
      const address = image.getAttribute('src');
      image.removeAttribute('src');
      setTimeout(() => image.setAttribute('src', address), 50);
    }
  }
  notice.querySelector('.retry').addEventListener('click', retry);
  skip.addEventListener('click', () => {
    maySkip = false;
    showSkip();
    onSkip();
  });
  wait();

  return {
    retry,
    // A gift still shut until its time has nothing to skip to, and an opened one no longer needs it.
    allowSkip(allowed) {
      maySkip = allowed && Boolean(onSkip);
      showSkip();
    },
    stop() {
      attempt++;
      clearTimeout(stalled);
    },
  };
}
