// Falling particles on a canvas that can be stirred up and then settle.
const DECAY_SECONDS = 1.3;
const SETTLED = 0.22;

export function createParticles(canvas, { count = 170, color = '#fff', reducedMotion = false, onSettle } = {}) {
  const context = canvas.getContext('2d');
  const flakes = Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.0035 + Math.random() ** 2 * 0.009,
    fall: 0.025 + Math.random() * 0.05,
    phase: Math.random() * Math.PI * 2,
    vx: 0,
    vy: 0,
  }));
  let energy = 0;
  let waiting = false;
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
    context.fillStyle = color;
    for (const flake of flakes) {
      context.globalAlpha = 0.55 + flake.r * 40;
      context.beginPath();
      context.arc(flake.x * size, flake.y * size, flake.r * size, 0, Math.PI * 2);
      context.fill();
    }
  }

  function step(seconds, time) {
    energy *= Math.exp(-seconds / DECAY_SECONDS);
    const drag = Math.exp(-seconds * 1.6);
    for (const flake of flakes) {
      // Swirl around the centre while the globe is stirred.
      const dx = flake.x - 0.5;
      const dy = flake.y - 0.5;
      flake.vx += (-dy * 2.4 + (Math.random() - 0.5) * 3) * energy * seconds;
      flake.vy += (dx * 2.4 + (Math.random() - 0.5) * 3) * energy * seconds;
      flake.vx *= drag;
      flake.vy *= drag;
      flake.x += (flake.vx + Math.sin(time + flake.phase) * 0.012) * seconds;
      flake.y += (flake.vy + flake.fall) * seconds;
      flake.x = (flake.x + 1) % 1;
      flake.y = (flake.y + 1) % 1;
    }
    if (waiting && energy < SETTLED) {
      waiting = false;
      onSettle?.();
    }
  }

  function loop(now) {
    const seconds = Math.min((now - previous) / 1000, 0.1);
    previous = now;
    step(seconds, now / 1000);
    draw();
    frame = requestAnimationFrame(loop);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  if (!reducedMotion) {
    previous = performance.now();
    frame = requestAnimationFrame(loop);
  }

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
        flake.vy += pushY * Math.random() - strength * Math.random() * 0.5;
        flake.vx += (Math.random() - 0.5) * strength * 0.6;
      }
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
}
