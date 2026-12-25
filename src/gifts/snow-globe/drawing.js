// A drawing is a list of strokes on a 256 x 256 grid. In a link it is one byte for the number of
// points in a stroke, then an x byte and a y byte for each, stroke after stroke, in base64url.
export const MAX_BYTES = 900; // Keeps the longest message plus a full drawing inside one QR code.
export const MAX_POINTS = 255;
const TOLERANCE = 1.2;
const SMOOTH_UP_TO = 18;
const INK = '#fdf3dc';

export const byteSize = (strokes) => strokes.reduce((sum, stroke) => sum + 1 + stroke.length * 2, 0);

export function encodeDrawing(strokes) {
  const bytes = strokes.flatMap((stroke) => [stroke.length, ...stroke.flat()]);
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

// Comes from a link, so nothing is taken on trust: null unless every byte is accounted for.
export function decodeDrawing(text) {
  if (typeof text !== 'string' || text.length > Math.ceil((MAX_BYTES * 4) / 3) || !/^[A-Za-z0-9_-]+$/.test(text)) return null;
  let bytes;
  try {
    bytes = Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
  if (bytes.length > MAX_BYTES) return null;
  const strokes = [];
  for (let at = 0; at < bytes.length; ) {
    const count = bytes[at++];
    if (!count || at + count * 2 > bytes.length) return null;
    strokes.push(Array.from({ length: count }, (_, i) => [bytes[at + i * 2], bytes[at + i * 2 + 1]]));
    at += count * 2;
  }
  return strokes.length ? strokes : null;
}

const fromSegment = ([x, y], [ax, ay], [bx, by]) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};

// Drops the points a straight line already covers (Ramer-Douglas-Peucker).
export function simplify(points) {
  if (points.length < 3) return points;
  const first = points[0];
  const last = points.at(-1);
  let far = 0;
  let worst = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const distance = fromSegment(points[i], first, last);
    if (distance > worst) [far, worst] = [i, distance];
  }
  if (worst <= TOLERANCE) return [first, last];
  return [...simplify(points.slice(0, far + 1)).slice(0, -1), ...simplify(points.slice(far))];
}

const length = (stroke) => stroke.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - stroke[i - 1][0], y - stroke[i - 1][1]) : 0), 0);

// Short steps are rounded into curves; long ones stay straight, so corners survive.
function path(stroke) {
  let d = `M${stroke[0].join(' ')}`;
  for (let i = 1; i < stroke.length - 1; i++) {
    const [px, py] = stroke[i - 1];
    const [x, y] = stroke[i];
    const [nx, ny] = stroke[i + 1];
    const short = Math.hypot(x - px, y - py) < SMOOTH_UP_TO && Math.hypot(nx - x, ny - y) < SMOOTH_UP_TO;
    d += short ? `Q${x} ${y} ${(x + nx) / 2} ${(y + ny) / 2}` : `L${x} ${y}`;
  }
  return stroke.length > 1 ? `${d}L${stroke.at(-1).join(' ')}` : `${d}h0`;
}

// The one renderer for the pad, the card and the saved picture, so all three look alike.
// Only numbers ever reach the markup. Each stroke carries its turn for the drawing-in animation.
export function drawingSvg(strokes) {
  const total = strokes.reduce((sum, stroke) => sum + length(stroke) + 12, 0);
  const seconds = Math.min(6, Math.max(1.2, total / 320));
  let delay = 0;
  const lines = strokes.map((stroke) => {
    const time = ((length(stroke) + 12) / total) * seconds;
    const style = `--delay:${delay.toFixed(2)}s;--time:${time.toFixed(2)}s`;
    delay += time;
    return `<path d="${path(stroke)}" pathLength="1" style="${style}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 271 271" width="800" height="800" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${lines.join('')}</svg>`;
}
