import { setTheme } from '../shared/dom.js';

// The frame around any gift: the gift draws itself, this adds what comes after.
export function recipientPage(app, gift, data) {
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

  return gift.mount(stage, data, { sendBackUrl: import.meta.env.BASE_URL, onSendBack });
}
