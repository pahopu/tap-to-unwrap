// What the recipient finds under the message, and the picture they can save of it.
import { canvasBlob, downloadBlob } from '../../shared/dom.js';
import { drawingSvg } from './drawing.js';
import { snowflakeSvg } from './snowflake.js';

export const presents = ['cocoa', 'mittens', 'house', 'musicbox', 'flowers', 'blossom'];
// What each gift offers, its default first.
export const winterKeepsakes = ['flake', 'cocoa', 'mittens', 'house', 'musicbox', 'flowers', 'draw'];
export const tetKeepsakes = ['blossom', 'flowers', 'draw'];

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
  await document.fonts.load('600 64px Lora', name);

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
  context.font = '600 64px Lora, serif';
  context.fillText(name, 540, 1180, 960);
  return canvas;
}

// What goes in a gift's message card: the keepsake, its caption and the button that saves it.
export const keepsakeCard = (kind) => `
  <figure class="keepsake" data-kind="${kind}">
    <div id="keepsake" role="img" data-i18n-attr="aria-label:snow-globe.caption.${kind}"></div>
    <figcaption data-i18n="snow-globe.caption.${kind}"></figcaption>
  </figure>
  <button type="button" class="button" id="download" data-i18n="snow-globe.save.${kind}"></button>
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
  card.querySelector('#download').addEventListener('click', async () => {
    const file = { flake: 'snowflake', draw: 'drawing' }[kind] ?? kind;
    downloadBlob(await canvasBlob(await keepsakeImage(kind, extras)), `${file}.png`);
  });
  return {
    reveal() {
      holder.innerHTML = keepsakeMarkup(kind, extras);
      if (kind === 'draw') stop = animateDrawing(holder, reducedMotion);
    },
    stop: () => stop(),
  };
}
