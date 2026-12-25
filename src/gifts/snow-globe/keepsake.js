// What the recipient finds under the message, and the picture they can save of it.
import { drawingSvg } from './drawing.js';
import { snowflakeSvg } from './snowflake.js';

export const presents = ['cocoa', 'mittens', 'house', 'musicbox', 'flowers'];
export const keepsakes = ['flake', ...presents, 'draw'];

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

// A picture to keep: the present on a night sky with the recipient's name under it.
export async function keepsakeImage(kind, { name, strokes, art }) {
  const painted = presents.includes(kind);
  const image = await load(painted ? art(`keep-${kind}`) : svgSource(kind === 'draw' ? drawingSvg(strokes) : snowflakeSvg(name)));
  await document.fonts.load('600 64px Lora', name);

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext('2d');
  const sky = context.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#0b1530');
  sky.addColorStop(1, '#27477a');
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
