// A drag up that follows the finger; a press without movement (tap, Enter, Space) is a press. With
// `across` it goes left instead, and `towards: -1` turns either round, to down or right.
// onMove is told how far the finger has gone that way. With `free` any way will do, and it is told how
// far across and how far down.
// onEnd says whether the finger flicked, or the drag was taken away (a call, a system gesture).
const SLOP = 8;
const FLICK = 0.5; // pixels per millisecond

export function drag(element, { canDrag, onPress, onStart, onMove, onEnd, towards = 1, across = false, free = false }) {
  const at = ({ clientX, clientY }) => [clientX, clientY];
  // How far it is from one place to another, in the direction that counts.
  const between = ([ax, ay], [bx, by]) => (free ? Math.hypot(bx - ax, by - ay) : (across ? ax - bx : ay - by) * towards);
  let from = null;
  let dragged = false;
  let last = null;
  let speed = 0;

  element.addEventListener('pointerdown', (event) => {
    dragged = false;
    if (!event.isPrimary || event.button !== 0 || !canDrag()) return;
    from = at(event);
    last = { at: from, time: event.timeStamp };
    speed = 0;
    element.setPointerCapture(event.pointerId);
  });
  element.addEventListener('pointermove', (event) => {
    if (from === null) return;
    const here = at(event);
    const far = between(from, here);
    if (!dragged) {
      if (Math.abs(far) < SLOP) return;
      dragged = true;
      onStart?.();
    }
    speed = between(last.at, here) / Math.max(event.timeStamp - last.time, 1);
    last = { at: here, time: event.timeStamp };
    onMove(free ? here.map((each, i) => each - from[i]) : far);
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
