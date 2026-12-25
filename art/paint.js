// The one hand behind every picture: opaque gouache strokes, dry edges and lamplight on canvas.
import { between, bezier, oval, ribbon, rnd, seed, wobble } from './brush.js';

export const shade = (hex, amount) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(amount > 0 ? v + (255 - v) * amount : v * (1 + amount)))));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

export const INK = '#2b2344';
const SNOW = '#eef0fb';

const bounds = (pts) => [Math.min(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[1]))];

export function createPainter(canvas, width = 1000, height = 1000) {
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  g.lineCap = g.lineJoin = 'round';

  // Curves through the midpoints, so nothing has a ruler edge.
  const path = (pts) => {
    const n = pts.length;
    const mid = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
    g.beginPath();
    g.moveTo(...mid(n - 1));
    pts.forEach(([x, y], i) => g.quadraticCurveTo(x, y, ...mid(i)));
    g.closePath();
  };
  const fill = (pts, color, alpha = 1) => {
    g.globalAlpha = alpha;
    g.fillStyle = color;
    path(pts);
    g.fill();
    g.globalAlpha = 1;
  };
  const clip = (pts, draw) => {
    g.save();
    path(pts);
    g.clip();
    draw();
    g.restore();
  };

  // One loaded brush: a few bristles dragged together, slightly curved.
  function dab(x, y, len, w, angle, color, alpha = 0.6) {
    g.strokeStyle = color;
    const bend = between(-0.16, 0.16) * len;
    for (let b = 0; b < 5; b++) {
      const off = (b / 4 - 0.5) * w;
      const ox = -Math.sin(angle) * off, oy = Math.cos(angle) * off;
      const l = len * between(0.6, 1.1);
      g.globalAlpha = alpha * between(0.5, 1);
      g.lineWidth = (w / 5) * between(0.9, 1.7);
      g.beginPath();
      g.moveTo(x + ox - (Math.cos(angle) * l) / 2, y + oy - (Math.sin(angle) * l) / 2);
      g.quadraticCurveTo(x + ox - Math.sin(angle) * bend, y + oy + Math.cos(angle) * bend, x + ox + (Math.cos(angle) * l) / 2, y + oy + (Math.sin(angle) * l) / 2);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  // A painted shape: flat coat, strokes inside it, then loose light and shadow along its sides.
  function painted(points, color, { rough = 5, angle = Math.PI / 2, size = 40, tone = 0.2, light = true, edges = light } = {}) {
    const edge = wobble(points, rough);
    fill(edge, color);
    for (let i = 0; i < 2; i++) fill(wobble(points, rough * 1.8), color, 0.35);
    const [x0, y0, x1, y1] = bounds(edge);
    clip(edge, () => {
      const count = Math.ceil(((x1 - x0) * (y1 - y0)) / (size * size * 0.14));
      for (let i = 0; i < count; i++) {
        const x = between(x0, x1), y = between(y0, y1);
        const bias = light ? (0.5 - (y - y0) / (y1 - y0 || 1)) * 0.22 - ((x - x0) / (x1 - x0 || 1) - 0.5) * 0.12 : 0;
        dab(x, y, size * between(0.7, 1.9), size * between(0.22, 0.5), angle + between(-0.3, 0.3), shade(color, bias + between(-tone, tone)), 0.62);
      }
      for (let i = 0; light && i < count / 12; i++) dab(between(x0, x1), between(y0, y1), size * between(0.5, 1.1), size * 0.16, angle + between(-0.1, 0.1), shade(color, rnd() > 0.5 ? 0.26 : -0.24), 0.45);
    });
    if (edges && x1 - x0 > 60 && y1 - y0 > 60) {
      const along = (ax, ay, bx, by, tint) => {
        for (let t = 0; t < 0.9; t += between(0.18, 0.34)) {
          const to = Math.min(1, t + between(0.2, 0.4)), j = between(-5, 5);
          dab(ax + ((bx - ax) * (t + to)) / 2 + j, ay + ((by - ay) * (t + to)) / 2 + between(-3, 3), Math.hypot(bx - ax, by - ay) * (to - t), between(6, 11), Math.atan2(by - ay, bx - ax), tint, 0.7);
        }
      };
      points.forEach(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length];
        if (by < ay - 70 && ax < (x0 + x1) / 2) along(ax + 6, ay, bx + 6, by, shade(color, 0.36));
        else if (by > ay + 70 && ax > (x0 + x1) / 2) along(ax - 6, ay, bx - 6, by, shade(color, -0.38));
      });
    }
    return edge;
  }

  function glow(x, y, r, rgb = '255,184,92', strength = 0.6) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${strength})`);
    gr.addColorStop(0.45, `rgba(${rgb},${strength * 0.35})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.globalCompositeOperation = 'screen';
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    g.globalCompositeOperation = 'source-over';
  }

  const stroke = (points, color, w, opt) => fill(ribbon(wobble(points, w * 0.25, false, 18), w, opt), color);

  const snow = (points) => {
    const e = painted(points, SNOW, { rough: 6, size: 24, tone: 0.07, angle: 0.1, edges: false });
    const [, , , y1] = bounds(e);
    clip(e, () => fill([[0, y1 - 14], [width, y1 - 22], [width, y1 + 10], [0, y1 + 10]], '#a9b1d8', 0.45));
  };
  // A cushion of snow resting on a ledge.
  const ledge = (x, y, w, depth = 16) => snow([[x - 6, y], [x + w * 0.22, y - depth * 0.8], [x + w * 0.6, y - depth * 0.55], [x + w + 6, y - 2], [x + w * 0.7, y + depth * 0.45], [x + w * 0.3, y + depth * 0.3], [x, y + depth * 0.55]]);

  // The same night in every globe.
  function sky() {
    const gr = g.createLinearGradient(0, 0, 0, height * 0.76);
    gr.addColorStop(0, '#171c4a');
    gr.addColorStop(0.55, '#46397a');
    gr.addColorStop(1, '#b8688c');
    g.fillStyle = gr;
    g.fillRect(0, 0, width, height);
    for (let i = 0; i < 850; i++) {
      const x = between(-40, width + 40), y = between(-20, 700);
      const c = y < 250 ? ['#20275a', '#2b2f6b', '#161a44'] : y < 470 ? ['#43377a', '#383679', '#574284'] : ['#825188', '#a86287', '#c87f8c'];
      dab(x, y, between(70, 140), between(20, 42), -0.18 + Math.sin(x / 190 + y / 90) * 0.35, c[Math.floor(rnd() * 3)], 0.3);
    }
  }
  function moon(x, y, r) {
    glow(x, y, r * 4, '255,226,170', 0.45);
    painted(oval(x, y, r, r * 0.96, 20, 0.04), '#ffe9b8', { rough: 2, size: 22, tone: 0.1, angle: 0.6 });
  }
  const ground = (points, color = '#e8ecf6') => painted(points, color, { rough: 8, angle: 0.05, size: 70, tone: 0.08, light: false });
  const shadow = (x, y, rx, ry = 15) => fill(oval(x, y, rx, ry, 16, 0.15), '#5d68a0', 0.45);
  const spill = (x, y, r) => {
    for (let i = 0; i < 24; i++) dab(x + between(-r, r) * 0.6, y + between(-10, 26), between(20, 60), between(6, 12), between(-0.1, 0.1), '#ffc979', 0.3);
    glow(x, y, r, '255,170,90', 0.3);
  };
  const print = (x, y, k = 1) => {
    fill(oval(x, y, 11 * k, 7 * k, 9, 0.2), '#7580b4', 0.7);
    fill(oval(x + 1, y + 2 * k, 8 * k, 4 * k, 8, 0.2), '#aab3da', 0.8);
  };
  const falling = (n, floor = 930) => {
    for (let i = 0; i < n; i++) fill(oval(between(0, width), between(0, floor), between(2, 6), between(2, 5), 8, 0.35), '#f6f4ff', between(0.35, 0.95));
  };

  // A window lit from inside: the single warm focal point of a scene. `inside` paints who is there.
  function litWindow(x, y, w, h, inside, curtain = '#b8473a') {
    glow(x + w / 2, y + h / 2, w * 1.5, '255,160,70', 0.72);
    painted([[x - 16, y - 14], [x + w + 14, y - 20], [x + w + 18, y + h + 8], [x - 18, y + h + 12]], '#4a2233', { rough: 3, size: 20 });
    const pane = wobble([[x, y], [x + w, y - 5], [x + w + 3, y + h], [x - 3, y + h + 2]], 3);
    fill(pane, '#ffb23f');
    clip(pane, () => {
      const gr = g.createRadialGradient(x + w * 0.45, y + h * 0.45, 10, x + w * 0.5, y + h * 0.5, w * 0.72);
      gr.addColorStop(0, '#fff3c4');
      gr.addColorStop(0.55, '#ffcb5c');
      gr.addColorStop(1, '#ef8a32');
      g.fillStyle = gr;
      g.fillRect(x - 10, y - 10, w + 20, h + 20);
      for (let i = 0; i < 70; i++) dab(x + between(0, w), y + between(0, h), between(24, 60), between(8, 18), 1.4 + between(-0.3, 0.3), ['#ffd978', '#fff0b4', '#f6a640'][i % 3], 0.45);
      painted([[x, y - 6], [x + w * 0.3, y - 6], [x + w * 0.17, y + h * 0.42], [x + w * 0.04, y + h * 0.62], [x + w * 0.1, y + h + 4], [x - 6, y + h + 4]], curtain, { rough: 5, size: 20, angle: 1.7 });
      inside?.();
    });
    stroke([[x - 2, y + h * 0.2], [x + w * 0.5, y + h * 0.17], [x + w + 2, y + h * 0.18]], '#4a2233', 7);
    ledge(x - 24, y + h + 16, w + 48, 24);
  }

  // Cold glass window with shutters, arched or square.
  function window(x, y, w, h, { arch, shutters, open, shut, lit } = {}) {
    const top = arch ? bezier([x, y + h * 0.3], [x, y - h * 0.12], [x + w, y - h * 0.12], [x + w, y + h * 0.3], 9) : [[x, y], [x + w, y + between(-4, 4)]];
    const pane = wobble([...top, [x + w + between(-4, 3), y + h], [x + between(-3, 4), y + h + between(-3, 3)]], 3);
    if (lit) glow(x + w / 2, y + h / 2, h * 1.1, '255,170,80', 0.3);
    painted(pane.map(([a, b]) => [x + w / 2 + (a - x - w / 2) * 1.22, y + h / 2 + (b - y - h / 2) * 1.14]), INK, { rough: 2, size: 16 });
    painted(pane, lit ? '#d8964a' : '#3c5583', { rough: 1.5, size: 18, angle: 0.9 });
    const slats = (a, b, c) => {
      painted([[a, y + 2], [b, y - 1], [b + 2, y + h], [a - 2, y + h - 3]], c, { rough: 2, size: 18 });
      for (let yy = y + 14; yy < y + h - 6; yy += between(13, 18)) stroke([[a + 4, yy], [b - 4, yy + between(-4, 4)]], shade(c, 0.3), 3.5);
    };
    if (shut) {
      slats(x, x + w * 0.47, shutters);
      slats(x + w * 0.53, x + w, shutters);
      return;
    }
    if (!lit) stroke([[x + w * 0.18, y + h * 0.62], [x + w * 0.56, y + h * 0.16]], '#8fa6d8', 8);
    stroke([[x + w / 2 + between(-3, 3), y + 4], [x + w / 2 + between(-3, 3), y + h - 2]], INK, 5);
    if (!shutters) return;
    const sw = w * (open ? 0.42 : 0.3);
    slats(x - 4 - sw, x - 4, shutters);
    slats(x + w + 4, x + w + 4 + sw, shutters);
  }

  function door(x, y, w, h, color, { arch = false, knob = true } = {}) {
    const top = arch ? bezier([x, y + w * 0.5], [x, y - w * 0.18], [x + w, y - w * 0.18], [x + w, y + w * 0.5], 9) : [[x, y], [x + w, y - 4]];
    const pts = [...top, [x + w + 3, y + h], [x - 3, y + h]];
    painted(pts.map(([a, b]) => [x + w / 2 + (a - x - w / 2) * 1.2, Math.min(y + h, y + h / 2 + (b - y - h / 2) * 1.08)]), INK, { rough: 3, size: 18 });
    painted(pts, color, { rough: 2, size: 24 });
    stroke([[x + w / 2, y + 6], [x + w / 2 + 3, y + h]], INK, 5);
    for (const k of [0.45, 0.72]) stroke([[x + 8, y + h * k], [x + w - 8, y + h * k - 4]], INK, 4);
    if (knob) fill(oval(x + w * 0.63, y + h * 0.58, 5, 5, 8), '#d9a75a');
  }

  function lantern(x, y, r, drop = 14) {
    glow(x, y, r * 2.8, '255,120,70', 0.34);
    stroke([[x, y - r - drop], [x + 1, y - r]], INK, 3);
    painted(oval(x, y, r, r * between(0.84, 0.98), 16, 0.05), '#d8362f', { rough: 1.5, size: 13 });
    fill(oval(x - r * 0.1, y, r * 0.55, r * 0.66, 12), '#ff8a48', 0.7);
    fill(oval(x - r * 0.2, y - r * 0.05, r * 0.22, r * 0.36, 9), '#ffe09a', 0.85);
    stroke([[x - r * 0.45, y - r * 0.93], [x + r * 0.45, y - r * 0.95]], '#e9b552', 6);
    stroke([[x - r * 0.4, y + r * 0.93], [x + r * 0.42, y + r * 0.9]], '#e9b552', 6);
    for (let i = -1; i < 2; i++) stroke([[x + i * 4, y + r], [x + i * 7, y + r + between(12, 20)]], '#e9b552', 2.5);
  }

  // Cold vignette and paper tooth, the last coat on every picture.
  function finish({ vignette = true, grain = 11 } = {}) {
    if (vignette) {
      const v = g.createRadialGradient(width / 2, height * 0.48, width * 0.26, width / 2, height / 2, width * 0.54);
      v.addColorStop(0, 'rgba(20,18,60,0)');
      v.addColorStop(1, 'rgba(20,18,60,0.45)');
      g.fillStyle = v;
      g.fillRect(0, 0, width, height);
    }
    seed(3);
    const img = g.getImageData(0, 0, width, height);
    for (let y = 0; y < height - 1; y += 2) {
      for (let x = 0; x < width - 1; x += 2) {
        const n = (rnd() - 0.5) * grain;
        for (const at of [0, 4, width * 4, width * 4 + 4]) {
          const i = (y * width + x) * 4 + at;
          img.data[i] += n;
          img.data[i + 1] += n;
          img.data[i + 2] += n;
        }
      }
    }
    g.putImageData(img, 0, 0);
  }

  return { g, fill, clip, dab, painted, glow, stroke, snow, ledge, sky, moon, ground, shadow, spill, print, falling, litWindow, window, door, lantern, finish };
}
