const THRESHOLD = 14;

// Listen straight away: most phones just send readings. iOS sends none until permission is
// granted from a tap, so touch devices that offer the permission API also get a button.
// (Chrome has that API too, which is why its presence alone does not mean "blocked".)
export function watchShake({ button, touch, onShake, onReady, onDenied }) {
  const Motion = window.DeviceMotionEvent;
  if (!Motion) return () => {};

  let previous = null;
  let lastShake = 0;

  function onMotion({ accelerationIncludingGravity: a }) {
    if (a?.x == null) return;
    if (!previous) {
      button.hidden = true;
      onReady();
    } else {
      const change = Math.hypot(a.x - previous.x, a.y - previous.y, a.z - previous.z);
      const now = performance.now();
      if (change > THRESHOLD && now - lastShake > 200) {
        lastShake = now;
        onShake();
      }
    }
    previous = { x: a.x, y: a.y, z: a.z };
  }

  window.addEventListener('devicemotion', onMotion);

  if (touch && typeof Motion.requestPermission === 'function') {
    button.hidden = false;
    button.addEventListener('click', async () => {
      let answer;
      try {
        answer = await Motion.requestPermission();
      } catch {
        answer = 'denied';
      }
      button.hidden = true;
      if (answer === 'granted') onReady();
      else onDenied();
    });
  }

  return () => window.removeEventListener('devicemotion', onMotion);
}
