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

  let cleanup;
  const unwrap = () => {
    stage.replaceChildren();
    cleanup = gift.mount(stage, data, { sendBackUrl: import.meta.env.BASE_URL, onSendBack });
    translate(stage);
  };
  if (opensAt > Date.now()) cleanup = countdown(stage, { name: data.n, opensAt, preview: inPreview(), onDue: unwrap });
  else unwrap();

  return () => cleanup?.();
}
