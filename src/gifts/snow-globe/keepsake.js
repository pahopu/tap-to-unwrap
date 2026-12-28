// What the recipient finds under the message, and the picture they can save of it.
import { canvasBlob, downloadBlob } from '../../shared/dom.js';
import { holdPictures } from '../../shared/loading.js';
import { setText } from '../../shared/i18n.js';
import { drawingSvg } from './drawing.js';
import { snowflakeSvg } from './snowflake.js';

export const presents = ['cocoa', 'mittens', 'house', 'musicbox', 'flowers', 'blossom', 'mai'];
// What each gift offers, its default first.
export const winterKeepsakes = ['flake', 'cocoa', 'mittens', 'house', 'musicbox', 'flowers', 'draw'];
export const tetKeepsakes = ['blossom', 'mai', 'flowers', 'draw'];
// The southern Tet's own flower first.
export const maiKeepsakes = ['mai', 'blossom', 'flowers', 'draw'];
// For an envelope that may be sent any day of the year.
export const anyDayKeepsakes = ['flowers', 'cocoa', 'musicbox', 'draw'];

export function keepsakeMarkup(kind, { name, strokes, art }) {
  if (kind === 'flake') return snowflakeSvg(name);
  if (kind === 'draw') return drawingSvg(strokes);
  return `<img src="${art(`keep-${kind}`)}" alt="" />`;
}

async function load(source) {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
}

const svgSource = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

// A picture to keep: the present on a sky with the recipient's name under it.
export async function keepsakeImage(kind, { name, strokes, art, sky: [top, bottom] = ['#0b1530', '#27477a'] }) {
  const painted = presents.includes(kind);
  const image = await load(painted ? art(`keep-${kind}`) : svgSource(kind === 'draw' ? drawingSvg(strokes) : snowflakeSvg(name)));
  await document.fonts.load('72px "Patrick Hand"', name);

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext('2d');
  const sky = context.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, top);
  sky.addColorStop(1, bottom);
  context.fillStyle = sky;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.save();
  if (painted) {
    context.beginPath();
    context.arc(540, 570, 450, 0, Math.PI * 2);
    context.clip();
  }
  context.drawImage(image, 90, 120, 900, 900);
  context.restore();
  context.fillStyle = '#fff';
  context.textAlign = 'center';
  context.font = '72px "Patrick Hand", system-ui, sans-serif';
  context.fillText(name, 540, 1180, 960);
  return canvas;
}

// What goes in a gift's message card: the keepsake, its caption and the button that saves it.
export const keepsakeCard = (kind, caption = `snow-globe.caption.${kind}`) => `
  <figure class="keepsake" data-kind="${kind}">
    <div id="keepsake" role="img" data-i18n-attr="aria-label:${caption}"></div>
    <figcaption data-i18n="${caption}"></figcaption>
  </figure>
  <button type="button" class="button" id="download" data-i18n="snow-globe.save.${kind}"></button>
  <p class="save-status" role="status"></p>
`;

// A drawing draws itself once it is on screen. With Reduce motion it is simply there.
function animateDrawing(holder, reducedMotion) {
  if (reducedMotion) return () => {};
  holder.classList.add('waiting');
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      holder.classList.replace('waiting', 'drawing-in');
    },
    { threshold: 0.6 },
  );
  observer.observe(holder);
  return () => observer.disconnect();
}

// Brings the card to life. A painting is only fetched once `reveal` is called, as the gift opens.
export function bindKeepsake(card, kind, extras, reducedMotion) {
  const holder = card.querySelector('#keepsake');
  let stop = () => {};
  const status = card.querySelector('.save-status');
  let waiting;
  card.querySelector('#download').addEventListener('click', async () => {
    const file = { flake: 'snowflake', draw: 'drawing' }[kind] ?? kind;
    try {
      downloadBlob(await canvasBlob(await keepsakeImage(kind, extras)), `${file}.png`);
      status.textContent = '';
      delete status.dataset.i18n;
    } catch {
      setText(status, 'snow-globe.saveFailed');
    }
  });
  // A painting that failed to arrive is asked for again once the network is back.
  const retry = () => {
    const image = holder.querySelector('img');
    if (image?.complete && !image.naturalWidth) waiting?.retry();
  };
  window.addEventListener('online', retry);
  let ahead;
  const draw = () => {
    if (kind === 'draw') stop = animateDrawing(holder, reducedMotion);
  };
  return {
    // Called at the first touch, so a signal lost while the gift opens does not cost the present.
    fetch() {
      if (ahead || !presents.includes(kind)) return;
      ahead = new Image();
      ahead.src = extras.art(`keep-${kind}`);
    },
    // With `later`, a drawing waits unseen until `draw` is called.
    reveal({ later = false } = {}) {
      holder.innerHTML = keepsakeMarkup(kind, extras);
      // Only a painting has to be fetched.
      if (presents.includes(kind)) {
        waiting = holdPictures(holder, { art: [holder.firstElementChild], shape: 'keepsake', after: holder.nextElementSibling });
      }
      if (!later) draw();
      else if (kind === 'draw' && !reducedMotion) holder.classList.add('waiting');
    },
    draw,
    stop: () => {
      stop();
      waiting?.stop();
      window.removeEventListener('online', retry);
    },
  };
}
