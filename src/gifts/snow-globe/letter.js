// The message arrives as a letter that unfolds, its words appearing in turn. The real message stays
// whole in the page all along (see-through while the ink arrives), so screen readers meet it once and
// copying gives the exact text. The words on show are a copy that nothing else can see or select.
const START = 0.45;
const PER_WORD = 0.09;
const ALL_WORDS = 2.2; // However long the message, its last word starts within this.

export function unfoldLetter(card, message, onDone) {
  const ink = document.createElement('p');
  ink.className = 'message ink';
  ink.setAttribute('aria-hidden', 'true');
  const parts = message.textContent.split(/(\s+)/);
  const step = Math.min(PER_WORD, ALL_WORDS / parts.filter((part) => part.trim()).length);
  let count = 0;
  for (const part of parts) {
    if (!part.trim()) ink.append(part);
    else {
      const word = document.createElement('span');
      word.className = 'word';
      word.style.setProperty('--delay', `${(START + count++ * step).toFixed(2)}s`);
      word.textContent = part;
      ink.append(word);
    }
  }
  // Whatever follows the message waits for its last word.
  card.style.setProperty('--after', `${(START + count * step + 0.25).toFixed(2)}s`);
  // Set once the words are in: Chromium does not look again at text that arrives later.
  ink.dir = 'auto';
  message.after(ink);
  card.classList.add('inking');

  let done = false;
  function finish() {
    if (done) return;
    done = true;
    for (const animation of card.getAnimations({ subtree: true })) animation.finish();
    ink.remove();
    card.classList.remove('inking');
    onDone();
  }
  // A cancelled animation counts as over too, so the copy can never be left in place.
  Promise.allSettled(card.getAnimations({ subtree: true }).map((animation) => animation.finished)).then(finish);
  return finish;
}
