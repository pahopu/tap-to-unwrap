// The wait under a shut gift. It ends by itself; nothing needs pressing.
import './countdown.css';
import { html } from '../shared/dom.js';
import { onLanguageChange, setText, t, translate } from '../shared/i18n.js';
import { fill, momentText } from '../shared/moment.js';

const UNITS = [['days', 86400, 'day'], ['hours', 3600, 'hour'], ['minutes', 60], ['seconds', 1]];

export function countdown(anchor, { opensAt, preview, onDue }) {
  // The slot marks where the wait sits under the gift, even when the panel stands beside it.
  const slot = html(`
    <div class="countdown-slot"><section class="countdown">
      <div class="clock" role="timer" data-i18n-attr="aria-label:countdown.label">
        ${UNITS.map(([unit]) => `<span class="unit" data-unit="${unit}"><b></b><span></span></span>`).join('')}
      </div>
      <p class="due"><time></time></p>
      <p class="note-line" role="status" data-i18n="countdown.byItself"></p>
      <button type="button" class="button" data-i18n="countdown.skip" hidden></button>
    </section></div>
  `).firstElementChild;
  anchor.before(slot);
  const panel = slot.firstElementChild;
  const $ = (selector) => panel.querySelector(selector);
  const time = $('time');
  time.dateTime = new Date(opensAt).toISOString();

  let timer = 0;
  let calm = 0;
  let done = false;

  function stop() {
    done = true;
    clearTimeout(timer);
    clearTimeout(calm);
    document.removeEventListener('visibilitychange', tick);
    stopListening();
  }
  function finish() {
    stop();
    const held = panel.contains(document.activeElement);
    const stage = slot.parentElement;
    slot.remove();
    onDue();
    if (held) stage.querySelector('button:not([hidden])')?.focus({ preventScroll: true });
  }
  // Always measured against the clock, so a sleeping phone or a background tab cannot drift.
  function tick() {
    if (done) return;
    clearTimeout(timer);
    const left = opensAt - Date.now();
    if (left <= 0) return finish();
    let rest = Math.ceil(left / 1000);
    let shown = false;
    for (const [unit, size, single] of UNITS) {
      const count = Math.floor(rest / size);
      rest %= size;
      // No "0 days": the clock starts at the largest unit that still counts.
      const first = !shown && (count > 0 || unit === 'seconds');
      shown ||= first;
      const box = $(`[data-unit="${unit}"]`);
      box.hidden = !shown;
      box.firstElementChild.textContent = first ? String(count) : String(count).padStart(2, '0');
      box.lastElementChild.textContent = t(`countdown.${count === 1 && single ? single : unit}`);
    }
    // Wake just after the next whole second.
    timer = setTimeout(tick, (left % 1000) + 10);
  }

  // The answer to someone trying the shut gift.
  function peek() {
    if (done) return;
    const line = $('.note-line');
    setText(line, 'countdown.notYet');
    clearTimeout(calm);
    calm = setTimeout(() => setText(line, 'countdown.byItself'), 3000);
  }

  // The sender previewing their own gift need not wait for it.
  if (preview) {
    const skip = $('button');
    skip.hidden = false;
    skip.addEventListener('click', finish);
  }

  const redraw = () => {
    // "Opens at 00:00, Saturday 6 February 2027 (your time)"
    time.textContent = fill(t('countdown.due'), { moment: momentText(opensAt) });
    tick();
  };
  const stopListening = onLanguageChange(redraw);
  document.addEventListener('visibilitychange', tick);
  translate(panel);
  redraw();
  return { stop, peek };
}
