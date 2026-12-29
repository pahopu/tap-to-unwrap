// Shared hand: seeded wobble, so every run draws the same picture.
let state = 7;
export const seed = (n) => (state = n);
export const rnd = () => {
  state = (state + 0x6d2b79f5) | 0;
  let v = Math.imul(state ^ (state >>> 15), 1 | state);
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
};
// Draws something extra without moving what comes after it: the next shapes wobble as they did before.
export const aside = (draw) => {
  const kept = state;
  draw();
  state = kept;
};
export const between = (a, b) => a + rnd() * (b - a);

// Break straight edges into slightly wandering ones.
export function wobble(points, amount = 4, closed = true, step = 28) {
  const out = [];
  const last = closed ? points.length : points.length - 1;
  for (let i = 0; i < last; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % points.length];
    const length = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.round(length / step));
    const bow = between(-amount, amount);
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const off = Math.sin(t * Math.PI) * bow + (j ? between(-amount, amount) * 0.45 : 0);
      out.push([ax + (bx - ax) * t - ((by - ay) / length) * off, ay + (by - ay) * t + ((bx - ax) / length) * off]);
    }
  }
  if (!closed) out.push(points.at(-1));
  return out;
}

export function bezier(p0, p1, p2, p3, n = 14) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
  });
}

export const oval = (x, y, rx, ry, n = 18, jitter = 0.06) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + between(-jitter, jitter);
    return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
  });

// A stroke whose width swells and thins, returned as an outline to fill.
export function ribbon(points, width, { taper = 0.6, vary = 0.35 } = {}) {
  const left = [], right = [];
  const phase = between(0, 6);
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = points[Math.max(0, i - 1)];
    const [bx, by] = points[Math.min(n - 1, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const t = i / (n - 1 || 1);
    const w = (width / 2) * (1 - taper * Math.pow(Math.abs(2 * t - 1), 3)) * (1 + vary * Math.sin(phase + i * 0.9) + between(-vary, vary) * 0.4);
    const [x, y] = points[i];
    left.push([x - ((by - ay) / len) * w, y + ((bx - ax) / len) * w]);
    right.push([x + ((by - ay) / len) * w, y - ((bx - ax) / len) * w]);
  }
  return left.concat(right.reverse());
}

// A sitting cat seen from behind the glass, tail hanging over the sill.
export function catShape(x, y, s) {
  const at = (pts) => pts.map(([a, b]) => [x + a * s, y + b * s]);
  return {
    body: at([[-40, 0], [-44, -30], [-30, -56], [-16, -66], [-30, -80], [-30, -104], [-28, -128], [-10, -112], [10, -112], [28, -130], [32, -102], [30, -82], [18, -68], [36, -52], [46, -24], [42, 0]]),
    tail: at([[34, -10], [58, -8], [66, 12], [56, 30], [62, 44]]),
  };
}
