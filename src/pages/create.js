import { canvasBlob, downloadBlob, html, setOwnText, setTheme } from '../shared/dom.js';
import { momentText } from '../shared/moment.js';
import { clearDraft, readDraft, writeDraft } from '../shared/draft.js';
import { onLanguageChange, setText, suggestions, t, translate } from '../shared/i18n.js';
import { shareUrl } from '../shared/link.js';
import { glide, glideDetails, moveMs } from '../shared/motion.js';
import { MAX_OPENING, TET_2027 } from '../shared/opening.js';
import { drawQr } from '../shared/qr.js';
import { allGifts, defaultGift, getGift } from '../gifts/registry.js';

// `sendingBack` is the gift the person has just received and wants to return.
export function createPage(app, sendingBack) {
  let gift = defaultGift;
  app.append(
    html(`
      <section class="create">
        <h1 id="title"></h1>
        <p class="lead" id="lead"></p>
        <form id="form" class="panel" novalidate>
          <fieldset>
            <legend data-i18n="create.gift"></legend>
            <div class="choices gifts" id="gifts"></div>
          </fieldset>
          <div id="choices"></div>
          <label for="name" data-i18n="create.name"></label>
          <input id="name" dir="auto" maxlength="${gift.limits.name}" autocomplete="off" enterkeyhint="next" data-i18n-attr="placeholder:create.namePlaceholder" />
          <label for="message" data-i18n="create.message"></label>
          <textarea id="message" dir="auto" rows="5" maxlength="${gift.limits.message}" data-i18n-attr="placeholder:create.messagePlaceholder" aria-describedby="privacy"></textarea>
          <p class="counter" id="counter" aria-hidden="true"></p>
          <p class="sr-only" id="left" role="status"></p>
          <details class="suggest">
            <summary data-i18n="create.suggestions"></summary>
            <div class="suggestions" id="suggestions"></div>
          </details>
          <div id="extras"></div>
          <details class="timed" id="timed">
            <summary><span data-i18n="create.when"></span> <span id="when-now"></span></summary>
            <fieldset>
              <legend class="sr-only" data-i18n="create.when"></legend>
              <label class="when"><input type="radio" name="when" value="now" checked /><span data-i18n="create.whenNow"></span></label>
              <label class="when" id="tet"><input type="radio" name="when" value="tet" /><span data-i18n="create.whenTet"></span></label>
              <label class="when"><input type="radio" name="when" value="custom" /><span data-i18n="create.whenCustom"></span></label>
            </fieldset>
            <div class="custom" id="custom" hidden>
              <label for="at" data-i18n="create.at"></label>
              <input id="at" type="datetime-local" />
            </div>
            <p class="notice" data-i18n="create.honest"></p>
          </details>
          <p class="notice" id="privacy" data-i18n="create.privacy"></p>
          <div class="draft" id="draft" hidden>
            <span role="status" id="draft-note"></span>
            <button type="button" class="chip" id="clear-draft" data-i18n="create.clear"></button>
            <button type="button" class="chip" id="undo-clear" data-i18n="create.undoClear" hidden></button>
          </div>
          <div class="submit-bar">
            <p class="error" id="error" role="alert"></p>
            <button class="button primary" type="submit" data-i18n="create.preview"></button>
          </div>
        </form>

        <section class="panel summary" id="summary" hidden>
          <span class="picture" id="summary-picture" aria-hidden="true"></span>
          <div class="summary-text">
            <p><strong id="summary-gift"></strong></p>
            <p class="summary-name"><span data-i18n="create.summaryFor"></span> <bdi id="summary-name"></bdi></p>
            <p class="summary-message" id="summary-message"></p>
            <p><span data-i18n="create.when"></span> <span id="summary-when"></span></p>
          </div>
          <button type="button" class="button" id="edit" data-i18n="create.edit"></button>
        </section>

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
          <p class="notice" id="dense" data-i18n="share.dense" hidden></p>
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

  // A picture tile keeps a quiet mark in its place until the picture is in.
  const onLoad = ({ target }) => target.setAttribute('data-loaded', '');
  app.addEventListener('load', onLoad, true);

  const $ = (id) => app.querySelector(`#${id}`);
  const form = $('form');
  const name = $('name');
  const message = $('message');
  const dialog = $('preview');
  const share = $('share');
  let url = '';

  for (const each of allGifts) {
    $('gifts').append(
      html(`
        <label class="choice">
          <input type="radio" name="gift" value="${each.id}" />
          <span class="picture" aria-hidden="true">${each.icon()}</span>
          <span data-i18n="${each.id}.name"></span>
        </label>
      `),
    );
  }
  form.elements.gift.value = gift.id;

  // One pad for every gift, so a drawing survives a change of mind.
  let editor;
  const editing = () => gift.editor && form.elements[gift.editor.field].value === gift.editor.value;
  const showEditor = () => {
    if (editor) editor.element.hidden = !editing();
  };

  // The snowflake's picture is made from the name, so it follows what is typed.
  const paintFlake = () => {
    const flake = form.querySelector('input[value=flake] + .picture');
    if (flake) flake.innerHTML = gift.picture('keepsake', 'flake', { n: name.value });
  };

  // What was picked for each gift, kept while the sender tries the other.
  let picked = {};
  const remember = () => {
    picked[gift.id] = Object.fromEntries(gift.choices.map(({ name: field }) => [field, form.elements[field].value]));
  };

  // Whatever the gift lets the sender pick (scene, base…) becomes a row of pictures.
  function showGift() {
    for (const group of form.querySelectorAll('.pick')) group.remove();
    for (const { name: field, label, strings, values, fallback, columns, after } of gift.choices) {
      const group = html(`
        <fieldset class="pick">
          <legend data-i18n="${label}"></legend>
          <div class="choices" style="--columns: ${columns ?? values.length}"></div>
        </fieldset>
      `).firstElementChild;
      for (const value of values) {
        group.lastElementChild.append(
          html(`
            <label class="choice">
              <input type="radio" name="${field}" value="${value}" />
              <span class="picture" aria-hidden="true">${gift.picture(field, value)}</span>
              <span data-i18n="${strings ?? `${gift.id}.${field}`}.${value}"></span>
            </label>
          `),
        );
      }
      // Choices about what comes after the message sit after it in the form too.
      $(after ? 'extras' : 'choices').append(group);
      const saved = picked[gift.id]?.[field];
      form.elements[field].value = values.includes(saved) ? saved : (fallback ?? values[0]);
    }
    if (gift.editor) {
      editor ??= gift.editor.create(() => invalidate());
      $('extras').append(editor.element);
    }
    $('title').dataset.i18n = gift.title;
    $('lead').dataset.i18n = gift.lead;
    translate(app);
  }

  // Stray control characters from a paste would bloat the link; line breaks and tabs stay.
  const clean = (text) => text.replace(/[\u0000-\u0008\u000b-\u001f\u007f]|\p{Surrogate}/gu, '').trim();

  // The moment the gift opens, in seconds: 0 for right away, NaN while the date is unfinished.
  function opening() {
    const when = form.elements.when.value;
    if (when === 'tet') return TET_2027;
    return when === 'custom' ? Math.floor(new Date($('at').value).getTime() / 1000) : 0;
  }
  // The chosen moment in words, in the reader's language.
  function whenText() {
    const when = form.elements.when.value;
    if (when === 'now') return t('create.whenNow');
    const at = opening();
    if (!(at <= MAX_OPENING)) return t('create.whenCustomShort');
    const moment = momentText(at * 1000);
    return when === 'tet' ? t('create.whenTetShort').replace('{moment}', moment) : moment;
  }
  function showWhen() {
    $('custom').hidden = form.elements.when.value !== 'custom';
    $('when-now').textContent = whenText();
  }

  // Once its link is made the form folds away into these few lines.
  function fold(folded) {
    form.hidden = folded;
    $('summary').hidden = !folded;
  }
  function showSummary() {
    const [first] = gift.choices;
    // The chosen scene where the gift has one; its own picture otherwise.
    $('summary-picture').innerHTML = first.after ? gift.icon() : gift.picture(first.name, form.elements[first.name].value);
    setText($('summary-gift'), `${gift.id}.name`);
    setOwnText($('summary-name'), clean(name.value));
    setOwnText($('summary-message'), clean(message.value));
    $('summary-when').textContent = whenText();
  }
  // Why the chosen time cannot be used, if it cannot.
  function timeProblem() {
    if (form.elements.when.value === 'now') return null;
    const at = opening();
    if (!(at <= MAX_OPENING)) return 'create.needTime';
    return at * 1000 <= Date.now() ? 'create.pastTime' : null;
  }

  // Defaults are left out, so the link stays short and matches links made before the choice existed.
  const draft = () => {
    const data = { ...gift.stamp?.() };
    for (const { key, name: field, fallback } of gift.choices) {
      const value = form.elements[field].value;
      if (value !== fallback) data[key] = value;
    }
    const at = opening();
    return { ...data, n: clean(name.value), m: clean(message.value), ...(at && { o: at }) };
  };
  const paint = () => setTheme(gift.theme(draft()));

  function updateCounter() {
    $('counter').textContent = `${message.value.length}/${gift.limits.message}`;
    // Screen readers only hear about the limit when it is close.
    const left = gift.limits.message - message.value.length;
    $('left').textContent = left <= 20 ? `${left} ${t('create.left')}` : '';
  }

  // Everything on the form, as it is kept between visits.
  function snapshot() {
    remember();
    return {
      gift: gift.id,
      name: name.value,
      message: message.value,
      picked,
      when: form.elements.when.value,
      at: $('at').value,
      drawing: editor?.encode() ?? '',
    };
  }

  // Fills the form from a kept draft. Storage is not trusted: anything odd falls back to blank.
  function fill(saved) {
    const text = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');
    gift = getGift(saved.gift) ?? defaultGift;
    picked = saved.picked && typeof saved.picked === 'object' ? { ...saved.picked } : {};
    form.elements.gift.value = gift.id;
    name.value = text(saved.name, gift.limits.name);
    message.value = text(saved.message, gift.limits.message);
    showGift();
    const when = saved.when === 'custom' || (saved.when === 'tet' && !$('tet').hidden) ? saved.when : 'now';
    form.elements.when.value = when;
    $('at').value = text(saved.at, 32);
    $('timed').open = when !== 'now';
    editor?.load(saved.drawing);
    suggested = '';
    showWhen();
    renderSuggestions();
    updateCounter();
    paint();
    paintFlake();
    showEditor();
  }

  // The line under the form: what is kept, with a way to clear it and to take that back.
  let cleared = null;
  function showDraft() {
    const typed = Boolean(name.value || message.value || editor?.encode());
    $('draft').hidden = !typed && !cleared;
    $('clear-draft').hidden = Boolean(cleared);
    $('undo-clear').hidden = !cleared;
    // Only when it changes, so a screen reader is not told again at every keystroke.
    const note = cleared ? 'create.cleared' : 'create.kept';
    if ($('draft-note').dataset.i18n !== note) setText($('draft-note'), note);
  }
  function save() {
    cleared = null;
    writeDraft(snapshot());
    showDraft();
  }

  function reset() {
    fold(false);
    share.hidden = true;
    url = '';
    $('error').textContent = '';
    delete $('error').dataset.i18n;
    markInvalid();
  }

  // Any edit makes the previewed link stale.
  function invalidate() {
    reset();
    updateCounter();
    save();
  }

  function markInvalid(field) {
    for (const input of [name, message, $('at')]) {
      input.toggleAttribute('aria-invalid', input === field);
      const described = [input === message && 'privacy', input === field && 'error'].filter(Boolean).join(' ');
      if (described) input.setAttribute('aria-describedby', described);
      else input.removeAttribute('aria-describedby');
    }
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
    message.scrollIntoView({ block: 'nearest' });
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
    // The gift stays in view while the window fades. A newer preview replaces it anyway.
    const frame = $('frame-holder').firstElementChild;
    setTimeout(() => frame?.remove(), moveMs());
  }

  function onInput(target) {
    if (target.name === 'gift') {
      remember();
      gift = getGift(target.value);
      showGift();
      renderSuggestions();
      // The new gift's choices fade in where the old ones were.
      for (const group of form.querySelectorAll('.pick')) group.animate([{ opacity: 0 }, { opacity: 1 }], moveMs());
    }
    showWhen();
    invalidate();
    paint();
    paintFlake();
    showEditor();
  }
  form.addEventListener('input', ({ target }) => {
    // Only a choice changes what is on the form; typing never needs anything measured.
    if (target.type !== 'radio') return onInput(target);
    glide([$('lead'), $('choices'), $('extras'), $('timed')], () => onInput(target));
  });
  form.querySelectorAll('details').forEach(glideDetails);
  // Return on the name moves on to the message instead of trying to send.
  name.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    message.focus();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = draft();
    const missing = !data.n ? name : !data.m ? message : null;
    if (missing) {
      setText($('error'), missing === name ? 'create.needName' : 'create.needMessage');
      markInvalid(missing);
      missing.focus();
      return;
    }
    const late = timeProblem();
    if (late) {
      setText($('error'), late);
      $('timed').open = true;
      const field = form.elements.when.value === 'custom' ? $('at') : null;
      if (field) markInvalid(field);
      (field ?? form.elements.when[0]).focus();
      return;
    }
    const extra = editing() ? editor.encode() : undefined;
    if (extra === '') {
      setText($('error'), editor.missing);
      editor.element.scrollIntoView({ block: 'center' });
      editor.focus();
      return;
    }
    url = shareUrl(gift.id, data, extra);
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
    // Beyond this a phone camera struggles to read the code off a screen.
    $('dense').hidden = drawQr($('qr'), url) <= 125;
    $('status').textContent = '';
    delete $('status').dataset.i18n;
    share.hidden = false;
    showSummary();
    fold(true);
    // Its link exists now, so "Send one back" need not bring this one up again.
    writeDraft({ ...snapshot(), sent: true });
    $('summary').scrollIntoView({ block: 'start' });
    $('share-title').focus({ preventScroll: true });
  });
  $('clear-draft').addEventListener('click', () => {
    const before = snapshot();
    reset();
    fill({ gift: gift.id });
    clearDraft();
    cleared = before;
    showDraft();
    $('undo-clear').focus({ preventScroll: true });
  });
  $('undo-clear').addEventListener('click', () => {
    reset();
    fill(cleared);
    save();
    $('clear-draft').focus({ preventScroll: true });
  });
  // The link stays below until something is actually changed.
  $('edit').addEventListener('click', () => {
    fold(false);
    window.scrollTo(0, 0);
    form.querySelector('input[name=gift]:checked').focus({ preventScroll: true });
  });
  $('link').addEventListener('focus', () => $('link').select());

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

  // The header stays with the sender down the long form; it gets a backdrop once it floats.
  const topbar = document.querySelector('.topbar');
  const bar = form.querySelector('.submit-bar');
  // Each bar comes a few pixels later than it goes, so resting on the edge never flickers.
  const past = (element, name, distance) => element.classList.toggle(name, distance > (element.classList.contains(name) ? 1 : 6));
  const onScroll = () => {
    past(topbar, 'stuck', window.scrollY);
    past(bar, 'floating', form.getBoundingClientRect().bottom - window.innerHeight);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  // The form also grows and shrinks without any scrolling.
  const grown = new ResizeObserver(onScroll);
  grown.observe(form);
  onScroll();
  // The logo would reload this page and throw the gift away, so here it only goes to the top.
  const brand = document.getElementById('brand');
  const toTop = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    window.scrollTo(0, 0);
  };
  brand.addEventListener('click', toTop);

  // Safari ignores scroll-padding when the keyboard moves the focus, so clear the two bars by hand.
  let tabbing = false;
  const onKey = (event) => {
    tabbing ||= event.key === 'Tab';
  };
  const onPointer = () => {
    tabbing = false;
  };
  const onFocus = ({ target }) => {
    if (!tabbing || bar.contains(target)) return;
    requestAnimationFrame(() => {
      const box = (target.type === 'radio' ? target.closest('label') : target).getBoundingClientRect();
      const top = topbar.getBoundingClientRect().bottom + 8;
      const floating = getComputedStyle(bar).position === 'sticky';
      const bottom = (floating ? bar.getBoundingClientRect().top : window.innerHeight) - 8;
      if (box.top < top) window.scrollBy(0, box.top - top);
      else if (box.bottom > bottom) window.scrollBy(0, Math.min(box.bottom - bottom, box.top - top));
    });
  };
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', onPointer);
  form.addEventListener('focusin', onFocus);

  const onMessage = (event) => {
    if (event.origin === location.origin && event.data === 'close-preview') closePreview();
  };
  window.addEventListener('message', onMessage);
  const stopListening = onLanguageChange(() => {
    showWhen();
    if (url && form.hidden) showSummary();
    renderSuggestions();
    updateCounter();
  });
  // Once New Year has come, the one-tap choice for it has nothing left to wait for.
  $('tet').hidden = TET_2027 * 1000 <= Date.now();
  const kept = readDraft();
  // Sending one back: an unfinished draft stays, one already turned into a link makes way.
  if (sendingBack) fill({ ...(kept?.sent ? {} : kept), gift: sendingBack.id });
  else fill(kept ?? {});
  if (sendingBack) writeDraft(snapshot());
  showDraft();

  return () => {
    app.removeEventListener('load', onLoad, true);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    grown.disconnect();
    brand.removeEventListener('click', toTop);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('pointerdown', onPointer);
    topbar.classList.remove('stuck');
    window.removeEventListener('message', onMessage);
    stopListening();
  };
}
