// Something falling across the page behind a gift: snow, petals, one day confetti. Each gift says
// what (`falling` in its index.js) and styles it (`.falling[data-kind=…]` in its style.css).
// Only transforms and opacity move, so the browser animates it without running any script.
import './falling.css';
import { prefersReducedMotion } from './dom.js';

const between = (min, max) => min + Math.random() * (max - min);
// Once the message is open it all eases off.
const CALM_PACE = 0.6;
// Frames timed on each side of the question: what does the falling cost on this device?
// A slow device gets its answer by the clock instead, once there are enough to go by.
const SAMPLE = 30;
const ENOUGH = 5;
const PATIENCE_MS = 1000;

// The usual time between two frames. The middle one, so that a hiccup or a hidden tab counts for little.
const frameTime = () =>
  new Promise((resolve) => {
    const gaps = [];
    let first = null;
    let last = null;
    const step = (now) => {
      if (last === null) first = now;
      else gaps.push(now - last);
      last = now;
      if (gaps.length < ENOUGH || (gaps.length < SAMPLE && now - first < PATIENCE_MS)) requestAnimationFrame(step);
      else resolve(gaps.sort((a, b) => a - b)[gaps.length >> 1]);
    };
    requestAnimationFrame(step);
  });
const loaded = () =>
  new Promise((resolve) => (document.readyState === 'complete' ? resolve() : window.addEventListener('load', resolve, { once: true })));

function draw({ kind, size: [small, large], seconds: [quick, slow] }) {
  const layer = document.createElement('div');
  layer.className = 'falling';
  layer.dataset.kind = kind;
  layer.setAttribute('aria-hidden', 'true');
  // Sparse: about one to every 30 px of width.
  const count = Math.round(Math.min(Math.max(window.innerWidth / 30, 12), 26));
  for (let i = 0; i < count; i++) {
    const drop = document.createElement('span');
    const flake = document.createElement('b');
    const time = between(quick, slow);
    const across = between(small, large);
    // One to each column, so they never bunch up. A negative delay starts it already on its way.
    drop.style.cssText = `left:${((i + between(0.1, 0.9)) / count) * 100}%;animation-duration:${time.toFixed(1)}s;animation-delay:-${between(0, time).toFixed(1)}s`;
    flake.style.cssText = `width:${across.toFixed(1)}px;height:${across.toFixed(1)}px;animation-duration:${between(4, 8).toFixed(1)}s;animation-delay:-${between(0, 8).toFixed(1)}s`;
    drop.append(flake);
    layer.append(drop);
  }
  return layer;
}

// It is only decoration, so it joins only if the page runs as well with it as without. A browser
// drawing without a graphics processor can lose half its frames repainting behind the snow globe.
export function createFalling(options) {
  if (prefersReducedMotion()) return null;
  let layer = null;
  let calm = false;
  let gone = false;

  const rest = () => layer?.toggleAttribute('data-paused', document.hidden);
  document.addEventListener('visibilitychange', rest);
  const ease = () => {
    if (!layer || !calm) return;
    layer.toggleAttribute('data-calm', true);
    // Changing the pace this way slows each one where it is, without a jump.
    for (const animation of layer.getAnimations({ subtree: true })) {
      if (animation.animationName === 'fall' || animation.animationName === 'sway') animation.updatePlaybackRate(CALM_PACE);
    }
  };
  const remove = () => {
    layer?.remove();
    layer = null;
    document.documentElement.removeAttribute('data-falling');
  };

  (async () => {
    await loaded();
    const without = await frameTime();
    if (gone) return;
    layer = draw(options);
    document.body.append(layer);
    document.documentElement.setAttribute('data-falling', '');
    rest();
    ease();
    const within = await frameTime();
    if (gone) return;
    const tolerance = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--falling-tolerance'));
    if (within > without * tolerance) remove();
    else layer.setAttribute('data-kept', '');
  })();

  return {
    calm() {
      calm = true;
      ease();
    },
    destroy() {
      gone = true;
      document.removeEventListener('visibilitychange', rest);
      remove();
    },
  };
}
