// Shown instead of the gift until its time comes. It opens by itself; nothing needs pressing.
import './countdown.css';
import { html } from '../shared/dom.js';
import { onLanguageChange, translate } from '../shared/i18n.js';

const UNITS = [['days', 86400], ['hours', 3600], ['minutes', 60], ['seconds', 1]];

export function countdown(container, { name, opensAt, preview, onDue }) {
  container.append(
    html(`
      <section class="countdown">
        <h1><span data-i18n="countdown.for"></span> <span class="who"></span></h1>
        <p data-i18n="countdown.opensIn"></p>
        <div class="clock" role="timer">
          ${UNITS.map(([unit]) => `<span class="unit" data-unit="${unit}"><b></b><span data-i18n="countdown.${unit}"></span></span>`).join('')}
        </div>
        <p class="due"><span data-i18n="countdown.on"></span> <time></time></p>
        <p class="keep" data-i18n="countdown.keep"></p>
        <button type="button" class="button" data-i18n="countdown.skip" hidden></button>
      </section>
    `),
  );
  const $ = (selector) => container.querySelector(selector);
  $('.who').textContent = name;
  const time = $('time');
  time.dateTime = new Date(opensAt).toISOString();

  // In the recipient's own language and time zone, and saying which zone that is.
  const showDate = () => {
    time.textContent = new Intl.DateTimeFormat(document.documentElement.lang, {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
    }).format(opensAt);
  };

  let timer = 0;
  let done = false;
  function stop() {
    done = true;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', tick);
    stopListening();
  }
  function finish() {
    stop();
    onDue();
  }
  // Always measured against the clock, so a sleeping phone or a background tab cannot drift.
  function tick() {
    if (done) return;
    clearTimeout(timer);
    const left = opensAt - Date.now();
    if (left <= 0) return finish();
    let rest = Math.ceil(left / 1000);
    for (const [unit, size] of UNITS) {
      $(`[data-unit="${unit}"] b`).textContent = String(Math.floor(rest / size)).padStart(2, '0');
      rest %= size;
    }
    // Wake just after the next whole second.
    timer = setTimeout(tick, (left % 1000) + 10);
  }

  // The sender previewing their own gift need not wait for it.
  if (preview) {
    const skip = $('button');
    skip.hidden = false;
    skip.addEventListener('click', finish);
  }

  const stopListening = onLanguageChange(showDate);
  document.addEventListener('visibilitychange', tick);
  translate(container);
  showDate();
  tick();
  return stop;
}
