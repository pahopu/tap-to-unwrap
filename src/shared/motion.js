// The little movements of the interface. Their timings live in style.css (--quick and --move),
// where Reduce motion sets them to nothing.
export const moveMs = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--move')) || 0;

const settle = (element) => {
  for (const animation of element.getAnimations()) if (animation.id === 'glide') animation.cancel();
};

// Takes `element` from the height it had to the height it has now.
export function glideFrom(element, from) {
  const duration = moveMs();
  const to = element.offsetHeight;
  if (!duration || from === to) return;
  element.animate(
    [from, to].map((height) => ({ height: `${height}px`, overflow: 'hidden' })),
    { duration, easing: 'ease', id: 'glide' },
  );
}

// Makes a change at once, and lets the heights it alters catch up, so nothing below jumps.
export function glide(elements, change) {
  const from = elements.map((element) => element.offsetHeight);
  elements.forEach(settle);
  change();
  elements.forEach((element, i) => glideFrom(element, from[i]));
}

// A folded section opens and shuts as the browser does it; only the space it takes eases.
export function glideDetails(details) {
  let from = null;
  details.querySelector('summary').addEventListener('click', () => {
    from = details.offsetHeight;
    settle(details);
  });
  details.addEventListener('toggle', () => {
    if (from !== null) glideFrom(details, from);
    from = null;
  });
}
