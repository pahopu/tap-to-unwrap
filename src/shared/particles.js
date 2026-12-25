// Falling snow on a canvas, in three depths, that can be stirred into a vortex and then settles.
const DECAY_SECONDS = 1.5;
const SETTLED = 0.22;

// One soft flake drawn once, then stamped: cheaper than a path each and no blur filter.
function softFlake(color) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const context = sprite.getContext('2d');
  const soft = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  soft.addColorStop(0, color);
  soft.addColorStop(0.45, `${color}e6`);
  soft.addColorStop(1, `${color}00`);
  context.fillStyle = soft;
  context.fillRect(0, 0, 32, 32);
  return sprite;
}

export function createParticles(canvas, { count = 170, color = '#ffffff', reducedMotion = false, onSettle } = {}) {
  const context = canvas.getContext('2d');
  const sprite = softFlake(color);
  const flakes = Array.from({ length: count }, (_, i) => {
    const depth = i < count * 0.55 ? 0 : i < count * 0.93 ? 1 : 2; // far, middle, near
    return {
      x: Math.random(),
      y: Math.random(),
      r: [0.006, 0.01, 0.022][depth] * (0.7 + Math.random() * 0.6),
      alpha: [0.55, 0.9, 0.55][depth],
      fall: [0.022, 0.042, 0.075][depth] * (0.7 + Math.random() * 0.6),
      pull: [0.6, 1, 1.5][depth],
      phase: Math.random() * Math.PI * 2,
      vx: 0,
      vy: 0,
    };
  });
  let energy = 0;
  let waiting = false;
  let paused = false;
  let frame = 0;
  let previous = 0;

  function resize() {
    const size = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
    if (size && canvas.width !== size) {
      canvas.width = canvas.height = size;
      draw();
    }
  }

  function draw() {
    const size = canvas.width;
    context.clearRect(0, 0, size, size);
    for (const flake of flakes) {
      const across = flake.r * 2 * size;
      context.globalAlpha = flake.alpha;
      context.drawImage(sprite, flake.x * size - across / 2, flake.y * size - across / 2, across, across);
    }
  }

  // `seconds` moves the flakes; `elapsed` is what really passed, and is what the stir wears off by.
  function step(seconds, elapsed, time) {
    energy *= Math.exp(-elapsed / DECAY_SECONDS);
    const drag = Math.exp(-seconds * 1.5);
    for (const flake of flakes) {
      // A sideways push for the swirl and a little pull inwards, so it reads as a vortex.
      const dx = flake.x - 0.5;
      const dy = flake.y - 0.5;
      const turn = 4.2 * energy * flake.pull;
      flake.vx += (-dy * turn - dx * 1.6 * energy + (Math.random() - 0.5) * 1.6 * energy) * seconds;
      flake.vy += (dx * turn - dy * 1.6 * energy + (Math.random() - 0.5) * 1.6 * energy) * seconds;
      flake.vx *= drag;
      flake.vy *= drag;
      flake.x = (flake.x + (flake.vx + Math.sin(time + flake.phase) * 0.012) * seconds + 1) % 1;
      flake.y = (flake.y + (flake.vy + flake.fall) * seconds + 1) % 1;
    }
    if (waiting && energy < SETTLED) {
      waiting = false;
      onSettle?.();
    }
  }

  function loop(now) {
    frame = requestAnimationFrame(loop);
    // Flakes never leap after a long gap, but a slow device must not make the message wait longer.
    const elapsed = Math.max(0, Math.min((now - previous) / 1000, 0.5));
    previous = now;
    step(Math.min(elapsed, 0.1), elapsed, now / 1000);
    draw();
  }

  const run = () => {
    previous = performance.now();
    frame = requestAnimationFrame(loop);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  if (!reducedMotion) run();

  return {
    stir(strength = 1, pushX = 0, pushY = 0) {
      // Reduce motion: nothing flies around, so the result follows at once.
      if (reducedMotion) {
        onSettle?.();
        return;
      }
      energy = Math.min(1.2, energy + strength);
      waiting = true;
      for (const flake of flakes) {
        flake.vx += pushX * Math.random();
        flake.vy += pushY * Math.random() - strength * Math.random() * 0.35;
      }
    },
    // Holds the snow where it is while nobody can see it.
    pause(hold) {
      if (reducedMotion || hold === paused) return;
      paused = hold;
      if (hold) cancelAnimationFrame(frame);
      else run();
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
}
