// A drag up (or, with `towards: -1`, down) that follows the finger; a press without movement (tap,
// Enter, Space) is a press. onMove is told how far the finger has gone that way.
// onEnd says whether the finger flicked, or the drag was taken away (a call, a system gesture).
const SLOP = 8;
const FLICK = 0.5; // pixels per millisecond

export function drag(element, { canDrag, onPress, onStart, onMove, onEnd, towards = 1 }) {
  let from = null;
  let dragged = false;
  let last = null;
  let speed = 0;

  element.addEventListener('pointerdown', (event) => {
    dragged = false;
    if (!event.isPrimary || event.button !== 0 || !canDrag()) return;
    from = event.clientY;
    last = { y: event.clientY, time: event.timeStamp };
    speed = 0;
    element.setPointerCapture(event.pointerId);
  });
  element.addEventListener('pointermove', (event) => {
    if (from === null) return;
    const up = (from - event.clientY) * towards;
    if (!dragged) {
      if (Math.abs(up) < SLOP) return;
      dragged = true;
      onStart?.();
    }
    speed = ((last.y - event.clientY) * towards) / Math.max(event.timeStamp - last.time, 1);
    last = { y: event.clientY, time: event.timeStamp };
    onMove(up);
  });
  const release = (event) => {
    if (from === null) return;
    from = null;
    if (!dragged) return;
    const cancelled = event.type !== 'pointerup';
    onEnd({ cancelled, flicked: !cancelled && speed > FLICK && event.timeStamp - last.time < 100 });
  };
  element.addEventListener('pointerup', release);
  element.addEventListener('pointercancel', release);
  element.addEventListener('click', (event) => {
    // The click that ends a drag is not a press. A keyboard click has no click count.
    if (dragged && event.detail !== 0) return;
    onPress();
  });
}
