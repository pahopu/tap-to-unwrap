// Cuts a message in two where a reader would pause: what there is room for, the space or line break
// between, and the rest. `fits` says whether that much of it has room.

// A rest shorter than this looks like a mistake.
const LEAST = 16;
// Where to cut, the best first: after a line, a sentence, a phrase, a word. Each is the end of what stays
// and the gap after it, and how much of the room that must fill at least.
const PAUSES = [[/()(\n\s*)/g, 0.45], [/([.!?…。！？]["'”’)]*)(\s+)/g, 0.45], [/([,;:–—])(\s+)/g, 0.6], [/()(\s+)/g, 0]];

// What a reader sees as one letter, which is never cut: an emoji may be many characters.
const letters = (text) => (Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment) : Array.from(text));

export function cut(message, fits) {
  const whole = letters(message);
  let [low, high] = [1, whole.length];
  // The most letters that fit, by halves.
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(whole.slice(0, middle).join(''))) low = middle;
    else high = middle - 1;
  }
  const most = whole.slice(0, low).join('').length;
  for (const [pause, least] of PAUSES) {
    const places = [...message.matchAll(pause)]
      .map(({ index, 1: end, 2: gap }) => [index + end.length, index + end.length + gap.length])
      .filter(([end, next]) => end > 0 && end <= most && end >= most * least && message.length - next >= LEAST);
    const last = places.at(-1);
    if (last) return [message.slice(0, last[0]), message.slice(...last), message.slice(last[1])];
  }
  return [message.slice(0, most), '', message.slice(most)];
}
