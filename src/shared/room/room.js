// Sets the painted room (room.css) about a gift: the table's far edge behind its foot, the round on
// the wall behind it. The room is in index.html, so it is there, in the right colours, from the start.
import './room.css';

// Opening rearranges a gift for a while, by transforms too, which no observer reports.
const OPENING_MS = 1500;

// `find` gives what stands in the room and how far down it the table begins, as a share of its height.
// The round on the wall goes behind that too, unless it names something else as `before`.
// `around` are the elements whose size says that it may have moved.
export function setRoom(find, around, stage) {
  const room = document.querySelector('.room');
  let until = 0;
  let frame = 0;

  function place() {
    const { element, foot, before = element } = find();
    const box = element.getBoundingClientRect();
    if (!box.width) return;
    const top = box.top + window.scrollY;
    const round = before.getBoundingClientRect();
    const across = Math.max(round.width, round.height * 0.8) * 1.08;
    const set = (name, value) => room.style.setProperty(name, `${value.toFixed(1)}px`);
    set('--stands', top + box.height * foot);
    set('--across', across);
    set('--x', round.left + window.scrollX + (round.width - across) / 2);
    set('--y', round.top + window.scrollY + round.height * 0.44 - across / 2);
  }
  const follow = (now) => {
    place();
    frame = now < until ? requestAnimationFrame(follow) : 0;
  };

  place();
  // Only from now on does it move to where it is going, rather than appear there.
  const settled = requestAnimationFrame(() => room.setAttribute('data-placed', ''));
  const sizes = new ResizeObserver(place);
  for (const element of around) sizes.observe(element);
  const states = new MutationObserver(() => {
    until = performance.now() + OPENING_MS;
    frame ||= requestAnimationFrame(follow);
  });
  if (stage) states.observe(stage, { attributeFilter: ['data-state'] });
  window.addEventListener('resize', place);

  const leave = () => {
    cancelAnimationFrame(settled);
    cancelAnimationFrame(frame);
    sizes.disconnect();
    states.disconnect();
    window.removeEventListener('resize', place);
    room.removeAttribute('data-placed');
    room.removeAttribute('style');
  };
  return { place, leave };
}
