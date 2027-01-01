import { inPreview, setTheme } from '../shared/dom.js';
import { createFalling } from '../shared/falling.js';
import { translate } from '../shared/i18n.js';
import { countdown } from './countdown.js';
import { setRoom } from '../shared/room/room.js';
import { placeGift } from './place.js';

// The frame around any gift: it waits for the gift's time, the gift draws itself, this adds what comes after.
export function recipientPage(app, gift, data, opensAt = 0) {
  const stage = document.createElement('div');
  stage.className = 'recipient';
  app.append(stage);

  setTheme(gift.theme(data));
  const embedded = window.parent !== window;
  const onSendBack = (event) => {
    // Inside the preview, "send one back" returns to the sender's form.
    if (embedded) {
      event.preventDefault();
      window.parent.postMessage('close-preview', location.origin);
    }
  };

  // Before its time the gift is already there, shut, with the countdown under it.
  const early = opensAt > Date.now();
  let stopCountdown;
  let peek;
  const falling = gift.falling && createFalling(gift.falling);
  const cleanup = gift.mount(stage, data, {
    sendBackUrl: `#new/${gift.id}`,
    onSendBack,
    locked: early,
    onPeek: () => peek?.(),
    onOpen: () => falling?.calm(),
  });
  translate(stage);
  if (early) {
    ({ stop: stopCountdown, peek } = countdown(stage.querySelector('.hint'), {
      opensAt,
      preview: inPreview(),
      onDue: () => cleanup.unlock(),
    }));
  }

  // Last, once everything under the gift is there.
  const unplace = placeGift(stage);
  const standing = stage.querySelector('[data-stands]');
  const state = standing.closest('[data-state]');
  const room = setRoom(() => ({ element: standing, foot: Number(standing.dataset.stands) }), [standing, state, stage.querySelector('h1')], state);

  return () => {
    room.leave();
    unplace();
    stopCountdown?.();
    falling?.destroy();
    cleanup();
  };
}
