import { seededRandom } from '../../shared/random.js';

const round = (value) => Math.round(value * 10) / 10;

// One arm pointing up, repeated six times. The same name always gives the same flake.
function arm(random) {
  const length = 70 + random() * 20;
  const paths = [`M0 0V${-round(length)}`];
  const branches = 2 + Math.floor(random() * 3);
  for (let i = 0; i < branches; i++) {
    const at = length * (0.22 + (i + random() * 0.7) * (0.68 / branches));
    const size = 8 + random() * 26 * (1 - at / length / 2);
    const angle = ((35 + random() * 30) * Math.PI) / 180;
    const x = round(Math.sin(angle) * size);
    const y = round(-at - Math.cos(angle) * size);
    paths.push(`M${-x} ${y}L0 ${-round(at)}L${x} ${y}`);
    if (random() > 0.55) {
      const midX = x / 2;
      const midY = (y - at) / 2;
      const tip = size * 0.3;
      paths.push(`M${round(midX)} ${round(midY)}v${-round(tip)}M${round(-midX)} ${round(midY)}v${-round(tip)}`);
    }
  }
  const end = -round(length);
  const tipSize = round(3 + random() * 5);
  const tips = [
    `<circle cy="${end}" r="${tipSize}"/>`,
    `<path d="M0 ${end - tipSize * 1.6}l${tipSize} ${tipSize * 1.6}l${-tipSize} ${tipSize * 1.6}l${-tipSize} ${-tipSize * 1.6}z"/>`,
    `<path d="M${-tipSize * 1.4} ${end - tipSize}L0 ${end}L${tipSize * 1.4} ${end - tipSize}"/>`,
  ];
  return `<path d="${paths.join('')}"/>${tips[Math.floor(random() * tips.length)]}`;
}

function core(random) {
  const radius = 8 + random() * 16;
  const offset = random() > 0.5 ? 0 : 30;
  const points = Array.from({ length: 6 }, (_, i) => {
    const angle = ((i * 60 + offset) * Math.PI) / 180;
    return `${round(Math.sin(angle) * radius)},${round(-Math.cos(angle) * radius)}`;
  });
  return `<polygon points="${points.join(' ')}"/>`;
}

export function snowflakeSvg(name) {
  const random = seededRandom(name.trim().normalize('NFC').toLocaleLowerCase('vi'));
  const shape = arm(random);
  const arms = [0, 60, 120, 180, 240, 300].map((turn) => `<g transform="rotate(${turn})">${shape}</g>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -110 220 220" width="800" height="800" aria-hidden="true" fill="none" stroke="#e8f4ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${arms.join('')}${core(random)}</svg>`;
}

// A picture to keep: the flake on a night sky with the name under it.
export async function snowflakeImage(name) {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(snowflakeSvg(name))}`;
  await image.decode();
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
  context.drawImage(image, 90, 120, 900, 900);
  context.fillStyle = '#fff';
  context.textAlign = 'center';
  context.font = '600 64px Lora, serif';
  context.fillText(name, 540, 1180, 960);
  return canvas;
}
