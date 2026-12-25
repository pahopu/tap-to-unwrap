import { canvasBlob, downloadBlob, html, setTheme } from '../shared/dom.js';
import { onLanguageChange, setText, suggestions, translate } from '../shared/i18n.js';
import { shareUrl } from '../shared/link.js';
import { drawQr } from '../shared/qr.js';
import { defaultGift as gift } from '../gifts/registry.js';

export function createPage(app) {
  app.append(
    html(`
      <section class="create">
        <h1 data-i18n="create.title"></h1>
        <p class="lead" data-i18n="create.lead"></p>
        <form id="form" class="panel" novalidate>
          <div id="choices"></div>
          <label for="name" data-i18n="create.name"></label>
          <input id="name" maxlength="${gift.limits.name}" autocomplete="off" data-i18n-attr="placeholder:create.namePlaceholder" />
          <label for="message" data-i18n="create.message"></label>
          <textarea id="message" rows="5" maxlength="${gift.limits.message}" data-i18n-attr="placeholder:create.messagePlaceholder" aria-describedby="privacy"></textarea>
          <p class="counter" id="counter" aria-hidden="true"></p>
          <p class="suggest-title" data-i18n="create.suggestions"></p>
          <div class="suggestions" id="suggestions"></div>
          <p class="notice" id="privacy" data-i18n="create.privacy"></p>
          <p class="error" id="error" role="alert"></p>
          <button class="button primary" type="submit" data-i18n="create.preview"></button>
        </form>

        <section class="panel share" id="share" hidden aria-labelledby="share-title">
          <h2 id="share-title" data-i18n="share.title" tabindex="-1"></h2>
          <p class="notice" data-i18n="create.privacy"></p>
          <label for="link" data-i18n="share.link"></label>
          <input id="link" readonly />
          <div class="row">
            <button type="button" class="button primary" id="copy" data-i18n="share.copy"></button>
            <button type="button" class="button" id="native" data-i18n="share.native" hidden></button>
          </div>
          <p class="status" id="status" role="status"></p>
          <canvas id="qr" role="img" data-i18n-attr="aria-label:share.qrLabel"></canvas>
          <button type="button" class="button" id="download-qr" data-i18n="share.downloadQr"></button>
        </section>

        <dialog id="preview" aria-labelledby="preview-title">
          <div class="preview-head">
            <h2 id="preview-title" data-i18n="preview.title"></h2>
          </div>
          <div class="preview-frame" id="frame-holder"></div>
          <div class="row">
            <button type="button" class="button" id="back" data-i18n="preview.back"></button>
            <button type="button" class="button primary" id="confirm" data-i18n="preview.confirm"></button>
          </div>
        </dialog>
      </section>
    `),
  );

  const $ = (id) => app.querySelector(`#${id}`);
  const form = $('form');
  const name = $('name');
  const message = $('message');
  const dialog = $('preview');
  const share = $('share');
  let url = '';

  // Whatever the gift lets the sender pick (scene, base…) becomes a row of pictures.
  for (const { name: field, label, values, fallback } of gift.choices) {
    const group = html(`
      <fieldset>
        <legend data-i18n="${label}"></legend>
        <div class="choices" style="--columns: ${values.length}"></div>
      </fieldset>
    `).firstElementChild;
    for (const value of values) {
      group.lastElementChild.append(
        html(`
          <label class="choice">
            <input type="radio" name="${field}" value="${value}" />
            <span class="picture" aria-hidden="true">${gift.picture(field, value)}</span>
            <span data-i18n="${gift.id}.${field}.${value}"></span>
          </label>
        `),
      );
    }
    $('choices').append(group);
    form.elements[field].value = fallback ?? values[0];
  }

  // Defaults are left out, so the link stays short and matches links made before the choice existed.
  const draft = () => {
    const data = {};
    for (const { key, name: field, fallback } of gift.choices) {
      const value = form.elements[field].value;
      if (value !== fallback) data[key] = value;
    }
    return { ...data, n: name.value.trim(), m: message.value.trim() };
  };
  const paint = () => setTheme(gift.theme(draft()));

  function updateCounter() {
    $('counter').textContent = `${message.value.length}/${gift.limits.message}`;
  }

  // Any edit makes the previewed link stale.
  function invalidate() {
    share.hidden = true;
    url = '';
    $('error').textContent = '';
    delete $('error').dataset.i18n;
    updateCounter();
  }

  // A suggestion replaces an empty box or another suggestion, but is added after the sender's own words.
  let suggested = '';
  function useSuggestion(text) {
    const own = message.value.trim() !== '' && message.value !== suggested;
    const next = own ? `${message.value.trimEnd()}\n${text}` : text;
    if (next.length > gift.limits.message) {
      setText($('error'), 'create.noRoom');
      return;
    }
    message.value = next;
    suggested = own ? '' : text;
    invalidate();
    message.focus();
  }

  function renderSuggestions() {
    const holder = $('suggestions');
    holder.replaceChildren(
      ...suggestions(gift.id).map((text) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chip';
        button.textContent = text;
        button.addEventListener('click', () => useSuggestion(text));
        return button;
      }),
    );
  }

  function closePreview() {
    dialog.close();
    $('frame-holder').replaceChildren();
  }

  form.addEventListener('input', () => {
    invalidate();
    paint();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = draft();
    const missing = !data.n ? name : !data.m ? message : null;
    if (missing) {
      setText($('error'), missing === name ? 'create.needName' : 'create.needMessage');
      missing.focus();
      return;
    }
    url = shareUrl(gift.id, data);
    const frame = document.createElement('iframe');
    frame.src = url;
    frame.allow = 'accelerometer; gyroscope';
    frame.dataset.i18nAttr = 'title:preview.title';
    $('frame-holder').replaceChildren(frame);
    translate($('frame-holder'));
    dialog.showModal();
  });

  $('back').addEventListener('click', closePreview);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closePreview();
  });
  $('confirm').addEventListener('click', () => {
    closePreview();
    $('link').value = url;
    drawQr($('qr'), url);
    $('status').textContent = '';
    delete $('status').dataset.i18n;
    share.hidden = false;
    $('share-title').focus();
  });

  $('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
      setText($('status'), 'share.copied');
    } catch {
      $('link').select();
      setText($('status'), 'share.copyFailed');
    }
  });
  $('native').hidden = !navigator.share;
  $('native').addEventListener('click', () => navigator.share({ url }).catch(() => {}));
  $('download-qr').addEventListener('click', async () => {
    downloadBlob(await canvasBlob($('qr')), 'tap-to-unwrap-qr.png');
  });

  const onMessage = (event) => {
    if (event.origin === location.origin && event.data === 'close-preview') closePreview();
  };
  window.addEventListener('message', onMessage);
  const stopListening = onLanguageChange(renderSuggestions);
  renderSuggestions();
  updateCounter();
  paint();

  return () => {
    window.removeEventListener('message', onMessage);
    stopListening();
  };
}
