import { canvasBlob, downloadBlob, html, setOwnText, setTheme } from '../shared/dom.js';
import { momentText } from '../shared/moment.js';
import { clearDraft, readDraft, writeDraft } from '../shared/draft.js';
import { onLanguageChange, setText, suggestions, t, translate } from '../shared/i18n.js';
import { shareUrl } from '../shared/link.js';
import { glide, glideDetails, moveMs } from '../shared/motion.js';
import { MAX_OPENING, TET_2027 } from '../shared/opening.js';
import { drawQr } from '../shared/qr.js';
import { setRoom } from '../shared/room/room.js';
import { allGifts, getGift, startGift } from '../gifts/registry.js';

// `sendingBack` is the gift the person has just received and wants to return.
export function createPage(app, sendingBack) {
  let { gift } = startGift();
  app.append(
    html(`
      <section class="create">
        <div class="intro">
          <h1 id="title"></h1>
          <p class="lead" id="lead"></p>
          <div class="standing" id="standing" aria-hidden="true"></div>
        </div>
        <div class="work">
          <form id="form" novalidate>
            <fieldset class="gift-row">
              <legend data-i18n="create.gift"></legend>
              <div class="choices gifts" id="gifts"></div>
            </fieldset>
            <div class="panel">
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
        </div>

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
  let room;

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

  // What is chosen in one row. A choice with `most` takes several: their names in order, joined by dots.
  const ticked = (field) => [...form.querySelectorAll(`input[name=${field}]:checked`)].map(({ value }) => value);
  const valueOf = ({ name: field, most }) => (most ? ticked(field).join('.') : form.elements[field]?.value);

  // What the sender picked themselves for each gift, kept while they try another.
  let picked = {};
  const record = ({ name: field }) => {
    const choice = gift.choices.find((each) => each.name === field);
    if (choice) picked[gift.id] = { ...picked[gift.id], [field]: valueOf(choice) };
  };
  // At least one and at most `most`: a tick that would break that is taken back, and the row says why.
  function keepWithin(target) {
    const { name: field, most } = gift.choices.find((choice) => choice.name === target.name);
    const count = ticked(field).length;
    const broken = count > most ? 'most' : count < 1 ? 'least' : null;
    if (broken) target.checked = !target.checked;
    setText(form.querySelector(`[data-note=${field}]`), `${gift.id}.${field}.${broken ?? 'note'}`);
    return !broken;
  }

  // Some of a gift's words and choices follow other choices; these are either fixed or worked out.
  const of = (value, data) => (typeof value === 'function' ? value(data) : value);
  // The choices as they stand, by the names a link gives them.
  const chosen = () =>
    Object.fromEntries(gift.choices.flatMap((choice) => (valueOf(choice) ? [[choice.key, valueOf(choice)]] : [])));

  // Fills one row of choices and marks the right one: the sender's own pick while it is offered.
  function fillChoice(group, { name: field, strings, values, fallback, suggest, columns, words, most }) {
    const data = chosen();
    const offered = of(values, data);
    const holder = group.querySelector('.choices');
    if (holder.dataset.values !== String(offered)) {
      holder.dataset.values = String(offered);
      holder.style.setProperty('--columns', columns ?? offered.length);
      holder.replaceChildren(
        ...offered.map((value) =>
          html(`
            <label class="choice">
              <input type="${most ? 'checkbox' : 'radio'}" name="${field}" value="${value}" />
              ${words ? '' : `<span class="picture" aria-hidden="true">${gift.picture(field, value)}</span>`}
              <span data-i18n="${strings ?? `${gift.id}.${field}`}.${value}"></span>
            </label>
          `).firstElementChild,
        ),
      );
      translate(holder);
    }
    const saved = picked[gift.id]?.[field];
    if (most) {
      const kept = offered.filter((value) => String(saved).split('.').includes(value)).slice(0, most);
      const marked = kept.length ? kept : of(fallback, data).split('.');
      for (const input of holder.querySelectorAll('input')) input.checked = marked.includes(input.value);
      return;
    }
    form.elements[field].value = offered.includes(saved) ? saved : (suggest?.(data) ?? of(fallback, data) ?? offered[0]);
  }

  const followers = () => gift.choices.filter(({ values, suggest }) => typeof values === 'function' || suggest);

  // Whatever the gift lets the sender pick (scene, envelope…) becomes a row of pictures or words.
  function showGift() {
    for (const group of form.querySelectorAll('.pick')) group.remove();
    for (const choice of gift.choices) {
      const group = html(`
        <fieldset class="pick">
          <legend data-i18n="${choice.label}"></legend>
          <div class="choices${choice.words ? ' words' : ''}" data-choice="${choice.name}"></div>
          ${choice.most ? `<p class="pick-note" role="status" data-note="${choice.name}" data-i18n="${gift.id}.${choice.name}.note"></p>` : ''}
        </fieldset>
      `).firstElementChild;
      // Choices about what comes after the message sit after it in the form too.
      $(choice.after ? 'extras' : 'choices').append(group);
      fillChoice(group, choice);
    }
    if (gift.editor) {
      editor ??= gift.editor.create(() => invalidate());
      $('extras').append(editor.element);
    }
    showWords();
    translate(app);
  }

  // The heading and the line under it speak of what has been chosen.
  function showWords() {
    setText($('title'), of(gift.title, chosen()));
    setText($('lead'), of(gift.lead, chosen()));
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
    $('summary-picture').innerHTML = look();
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
    const data = { ...gift.stamp?.(chosen()) };
    for (const choice of gift.choices) {
      const value = valueOf(choice);
      if (value !== of(choice.fallback, chosen())) data[choice.key] = value;
    }
    const at = opening();
    return { ...data, n: clean(name.value), m: clean(message.value), ...(at && { o: at }) };
  };
  // The chosen gift in the style it has now: the first choice's picture, unless that is a keepsake's or
  // only one of several things in the gift.
  const look = () => {
    const [first] = gift.choices;
    return first.after || first.most ? gift.icon() : gift.picture(first.name, valueOf(first));
  };
  function paint() {
    setTheme(gift.theme(draft()));
    for (const holder of [$('standing'), form.querySelector(`input[name=gift][value=${gift.id}] + .picture`)]) {
      if (holder.dataset.look === look()) continue;
      holder.dataset.look = look();
      holder.innerHTML = look();
    }
    room?.place();
  }

  function updateCounter() {
    $('counter').textContent = `${message.value.length}/${gift.limits.message}`;
    // Screen readers only hear about the limit when it is close.
    const left = gift.limits.message - message.value.length;
    $('left').textContent = left <= 20 ? `${left} ${t('create.left')}` : '';
  }

  // Everything on the form, as it is kept between visits.
  function snapshot() {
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
    const start = startGift();
    gift = getGift(saved.gift) ?? start.gift;
    picked = saved.picked && typeof saved.picked === 'object' ? { ...saved.picked } : {};
    // Kept like a pick, so the draft still has the style once its days are over.
    if (!getGift(saved.gift)) picked[gift.id] ??= start.style;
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
      ...suggestions(gift.suggestions?.(chosen()) ?? gift.id).map((text) => {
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
    record(target);
    if (target.name === 'gift') {
      gift = getGift(target.value);
      showGift();
      renderSuggestions();
      // The new gift's choices fade in where the old ones were.
      for (const group of form.querySelectorAll('.pick')) group.animate([{ opacity: 0 }, { opacity: 1 }], moveMs());
    } else if (gift.choices.some((choice) => choice.name === target.name)) {
      for (const choice of followers()) {
        if (choice.name !== target.name) fillChoice(form.querySelector(`[data-choice=${choice.name}]`).parentElement, choice);
      }
      showWords();
      renderSuggestions();
    }
    showWhen();
    invalidate();
    paint();
    paintFlake();
    showEditor();
  }
  form.addEventListener('input', ({ target }) => {
    // Only a choice changes what is on the form; typing never needs anything measured.
    if (target.type === 'checkbox' && !keepWithin(target)) return;
    if (target.type !== 'radio') return onInput(target);
    glide([$('lead'), $('choices'), $('extras'), $('timed')], () => onInput(target));
  });
  // Pressing the choice already marked is picking it too, so another choice never moves it.
  form.addEventListener('click', ({ target }) => {
    if (target.type === 'radio') record(target);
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
    // Back to how a blank form starts today, but with the gift that is on it.
    fill(gift === startGift().gift ? {} : { gift: gift.id });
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
      const box = (target.closest('.choice, .when') ?? target).getBoundingClientRect();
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
  // The room is set about the gift beside the form, or the one picked from the row above it.
  const beside = $('standing');
  room = setRoom(
    () => ({ element: beside.offsetParent ? beside : ($('gifts').offsetParent ? form.querySelector('input[name=gift]:checked + .picture') : $('summary-picture')), foot: 0.84 }),
    [$('title'), $('lead'), $('gifts'), $('summary'), beside],
  );

  return () => {
    room.leave();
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
