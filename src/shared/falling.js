// Something falling across the page behind a gift: snow, petals, one day confetti. Each gift says
// what (`falling` in its index.js) and styles it (`.falling[data-kind=…]` in its style.css).
// Only transforms and opacity move, so the browser animates it without running any script.
import './falling.css';
import { prefersReducedMotion } from './dom.js';

const between = (min, max) => min + Math.random() * (max - min);
// Once the message is open it all eases off.
const CALM_PACE = 0.6;

export function createFalling({ kind, size: [small, large], seconds: [quick, slow] }) {
  if (prefersReducedMotion()) return null;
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
  document.body.append(layer);
  document.documentElement.setAttribute('data-falling', '');

  const rest = () => layer.toggleAttribute('data-paused', document.hidden);
  document.addEventListener('visibilitychange', rest);
  rest();

  return {
    calm() {
      layer.toggleAttribute('data-calm', true);
      // Changing the pace this way slows each one where it is, without a jump.
      for (const animation of layer.getAnimations({ subtree: true })) {
        if (animation.animationName === 'fall' || animation.animationName === 'sway') animation.updatePlaybackRate(CALM_PACE);
      }
    },
    destroy() {
      document.removeEventListener('visibilitychange', rest);
      layer.remove();
      document.documentElement.removeAttribute('data-falling');
    },
  };
}
