import { html } from '../../shared/dom.js';
import { setText } from '../../shared/i18n.js';
import { byteSize, decodeDrawing, drawingSvg, encodeDrawing, MAX_BYTES, MAX_POINTS, simplify } from './drawing.js';

// Where the sender draws. What is on the pad is exactly what goes into the link.
export function createDrawPad(onChange) {
  const element = html(`
    <div class="draw">
      <p class="draw-label" id="draw-label" data-i18n="snow-globe.draw.label"></p>
      <div class="pad" id="pad" role="img" tabindex="-1" aria-labelledby="draw-label"></div>
      <div class="meter">
        <span data-i18n="snow-globe.draw.room"></span>
        <progress id="room" max="100" data-i18n-attr="aria-label:snow-globe.draw.room"></progress>
        <span class="counter" id="percent"></span>
      </div>
      <p class="draw-status" id="draw-status" role="status"></p>
      <div class="row">
        <button type="button" class="button" id="undo" data-i18n="snow-globe.draw.undo"></button>
        <button type="button" class="button" id="clear" data-i18n="snow-globe.draw.clear"></button>
      </div>
    </div>
  `).firstElementChild;
  const $ = (id) => element.querySelector(`#${id}`);
  const pad = $('pad');

  let strokes = [];
  const history = [];
  let raw = null; // points of the stroke under the finger
  let pointer = null;
  let full = false;

  const shown = () => (raw ? [...strokes, simplify(raw)] : strokes);

  function render() {
    pad.innerHTML = drawingSvg(shown());
    const used = byteSize(shown()) / MAX_BYTES;
    const left = full ? 0 : Math.max(0, Math.round((1 - used) * 100));
    $('room').value = left;
    $('percent').textContent = `${left}%`;
    const state = full ? 'full' : used > 0.85 ? 'almost' : '';
    const status = $('draw-status');
    if (status.dataset.state !== state) {
      status.dataset.state = state;
      if (state) setText(status, `snow-globe.draw.${state}`);
      else {
        status.textContent = '';
        delete status.dataset.i18n;
      }
    }
    $('undo').setAttribute('aria-disabled', String(!history.length));
    $('clear').setAttribute('aria-disabled', String(!strokes.length));
  }

  // A new stroke needs room for its count byte and one point.
  const roomFor = (stroke) => byteSize(strokes) + 1 + stroke.length * 2 <= MAX_BYTES;

  const point = (event) => {
    const box = pad.firstElementChild.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top].map((v) => Math.max(0, Math.min(255, Math.round((v / box.width) * 271 - 8))));
  };

  function commit() {
    if (!raw) return;
    history.push(strokes);
    strokes = [...strokes, simplify(raw)];
    raw = null;
  }

  function extend(next) {
    const previous = raw.at(-1);
    if (next[0] === previous[0] && next[1] === previous[1]) return;
    const candidate = simplify([...raw, next]);
    if (candidate.length > MAX_POINTS) {
      // Too long for one stroke: carry on in a second one.
      commit();
      raw = [previous];
      extend(next);
    } else if (roomFor(candidate)) {
      raw.push(next);
    } else {
      full = true;
    }
  }

  pad.addEventListener('pointerdown', (event) => {
    // A second finger means a pinch, not a line: drop what the first one started.
    if (pointer !== null && event.pointerType === 'touch' && event.pointerId !== pointer) {
      pointer = null;
      raw = null;
      render();
      return;
    }
    if (pointer !== null || event.button > 0) return;
    event.preventDefault();
    const start = point(event);
    if (!roomFor([start])) {
      full = true;
      render();
      return;
    }
    pointer = event.pointerId;
    pad.setPointerCapture(pointer);
    raw = [start];
    render();
  });
  pad.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer || full) return;
    const events = event.getCoalescedEvents?.() ?? [];
    for (const each of events.length ? events : [event]) {
      if (raw && !full) extend(point(each));
    }
    render();
  });
  const end = (event) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    commit();
    render();
    onChange();
  };
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);

  $('undo').addEventListener('click', () => {
    if (!history.length) return;
    strokes = history.pop();
    full = false;
    render();
    onChange();
  });
  // Clearing can be undone like any stroke.
  $('clear').addEventListener('click', () => {
    if (!strokes.length) return;
    history.push(strokes);
    strokes = [];
    full = false;
    render();
    onChange();
  });

  render();
  return {
    element,
    // Puts a kept drawing back on the pad, or empties it.
    load(text) {
      strokes = decodeDrawing(text) ?? [];
      history.length = 0;
      raw = null;
      full = false;
      render();
    },
    focus: () => pad.focus(),
    encode: () => (strokes.length ? encodeDrawing(strokes) : ''),
    missing: 'create.needDrawing',
  };
}
