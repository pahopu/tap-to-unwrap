import { setTheme } from '../shared/dom.js';
import { translate } from '../shared/i18n.js';
import { countdown } from './countdown.js';

// Is this the sender's own preview: framed by a page of this very site?
function inPreview() {
  try {
    return window.parent !== window && window.parent.location.origin === location.origin;
  } catch {
    return false;
  }
}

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
  const cleanup = gift.mount(stage, data, { sendBackUrl: import.meta.env.BASE_URL, onSendBack, locked: early, onPeek: () => peek?.() });
  translate(stage);
  if (early) {
    ({ stop: stopCountdown, peek } = countdown(stage.querySelector('.hint'), {
      opensAt,
      preview: inPreview(),
      onDue: () => cleanup.unlock(),
    }));
  }

  return () => {
    stopCountdown?.();
    cleanup();
  };
}
