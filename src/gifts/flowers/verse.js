// Words written on the thing itself, inside the hat or on the pot, with a slip below for what has no room.
import { cut } from './cut.js';

// The sizes the words are tried at, in rem, and the last is the one they have when some go on the slip.
const SIZES = [2.4, 1.9, 1.6, 1.4, 1.25];

// `verse` is the room for the words on `inside`, and `slip` comes right after `inside`.
export function layWords(message, { inside, verse, slip }) {
  const words = verse.querySelector('.message');
  // As large as the whole message can be; if it is too long for that, its first part is here and the
  // rest on the slip. Everything is in the page in order, whichever it is.
  function lay() {
    const fits = (part, size) => {
      words.style.fontSize = `${size}rem`;
      words.textContent = part;
      return words.offsetHeight <= verse.clientHeight;
    };
    const whole = SIZES.some((size) => fits(message, size));
    const [first, gap, rest] = whole ? [message, '', ''] : cut(message, (part) => fits(part, SIZES.at(-1)));
    words.textContent = first;
    slip.hidden = !rest;
    slip.textContent = rest;
    // The space or line break between them, which shows nowhere but is part of the message.
    if (inside.nextSibling !== slip) inside.nextSibling.remove();
    if (gap) inside.after(gap);
  }
  // Again whenever it changes size or the lettering comes in, both of which change what fits.
  let wide = 0;
  const sizes = new ResizeObserver(() => {
    if (!inside.clientWidth || inside.clientWidth === wide) return;
    wide = inside.clientWidth;
    lay();
  });
  const lettering = new MutationObserver(lay);

  return {
    write() {
      wide = inside.clientWidth;
      lay();
      sizes.observe(inside);
      lettering.observe(document.documentElement, { attributeFilter: ['data-fonts'] });
    },
    stop() {
      sizes.disconnect();
      lettering.disconnect();
    },
  };
}
