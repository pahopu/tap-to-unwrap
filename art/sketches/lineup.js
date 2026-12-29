// Sketches only: every gift as one trimmed canvas, so they can be laid side by side at one size.
// The present gifts come from the pictures they ship (read, never written); the cakes are painted here.
const image = async (path) => {
  const img = new Image();
  img.src = `http://art.test/${path}`;
  await img.decode();
  return img;
};
const make = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });

export function trim(canvas, floor = 40) {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  let x0 = canvas.width, y0 = canvas.height, x1 = 0, y1 = 0;
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    if (data[(y * canvas.width + x) * 4 + 3] > floor) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  const copy = make(x1 - x0 + 1, y1 - y0 + 1);
  copy.getContext('2d').drawImage(canvas, -x0, -y0);
  return copy;
}

export async function globe(scene = 'village', stand = 'walnut') {
  const picture = await image(`src/gifts/snow-globe/art/${scene}.webp`);
  const foot = await image(`src/gifts/snow-globe/art/base-${stand}.webp`);
  const canvas = make(1000, 1150);
  const g = canvas.getContext('2d');
  g.save();
  g.beginPath();
  g.arc(500, 500, 500, 0, 7);
  g.clip();
  g.drawImage(picture, 0, 0, 1000, 1000);
  g.restore();
  g.strokeStyle = 'rgba(207,224,255,0.45)';
  g.lineWidth = 8;
  g.beginPath();
  g.arc(500, 500, 495, 0, 7);
  g.stroke();
  g.drawImage(foot, 100, 955, 800, (800 * foot.height) / foot.width);
  return trim(canvas);
}

export async function envelope(style = '') {
  const { BOXES } = await import('http://art.test/art/envelope-layout.js');
  const canvas = make(800, 1000);
  const g = canvas.getContext('2d');
  for (const [name, box] of [['base', 'base'], ['pocket', 'body'], ['flap', 'flap'], [style ? 'seal' : 'seal-goat', 'seal']]) {
    const [x, y] = BOXES[box];
    g.drawImage(await image(`src/gifts/lucky-envelope/art/${style}${name}.webp`), x, y);
  }
  return trim(canvas);
}

export async function chocolates(id = 'blossom') {
  const { BOXES } = await import('http://art.test/art/chocolate-layout.js');
  const layout = BOXES[id];
  const canvas = make(800, 1000);
  const g = canvas.getContext('2d');
  for (const name of ['tray', 'lid']) g.drawImage(await image(`src/gifts/chocolate-box/art/${id}-${name}.webp`), layout[name][0], layout[name][1]);
  const sheet = await image(`src/gifts/chocolate-box/art/${id}-pieces.webp`);
  for (const name of layout.ribbon) {
    const [x, y, w, h, sx, sy] = layout.pieces[name];
    g.drawImage(sheet, sx, sy, w, h, x, y, w, h);
  }
  return trim(canvas);
}

// Draws a gift so that the painted area is about the same whatever its shape.
export function place(g, gift, cx, bottom, side) {
  const k = Math.min(side / Math.sqrt(gift.width * gift.height), (side * 1.12) / gift.width, (side * 1.22) / gift.height);
  g.drawImage(gift, cx - (gift.width * k) / 2, bottom - gift.height * k, gift.width * k, gift.height * k);
}
