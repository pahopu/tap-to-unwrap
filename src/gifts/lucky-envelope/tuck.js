// The note a sender may tuck in beside the letter: a wish or a promise, painted without its words, which
// are written over it in the reader's language. Once the letter is open it can be looked at close up.
import './tuck.css';
import { TUCK } from '../../../art/envelope-layout.js';
import { html } from '../../shared/dom.js';
import { onLanguageChange, t, translate } from '../../shared/i18n.js';

const wishes = ['smiles', 'peace', 'sleep'];
const promises = ['coffee', 'hug', 'meal'];
// A sent link names its note, so only ever add.
export const tucks = [...wishes, ...promises];

// Before the picture, so that the plain colours under the words lie beneath the paint.
const line = (key) => `<p data-i18n="lucky-envelope.${key}"></p>`;
const markup = (kind, src, style = '') => `
  <div class="tuck ${promises.includes(kind) ? 'promise' : 'wish'}" data-tuck="${kind}" style="${style}">
    <div class="tuck-sheet">
      ${promises.includes(kind) ? `<div class="tuck-stub">${line(`tuck.${kind}.close`)}</div>` : ''}
      <img src="${src}" alt="" draggable="false" />
      ${line(promises.includes(kind) ? 'tuck.promise' : `tuck.${kind}.count`)}
      ${line(`tuck.${kind}.what`)}
    </div>
  </div>
`;

// Lays the note in the envelope, between the letter and the pocket, and returns what moves it.
export function tuckIn({ stage, letter, hits, kind, src, place }) {
  const note = html(markup(kind, src, place(TUCK.x, TUCK.peeking, TUCK.width, TUCK.height))).firstElementChild;
  // Read out when it is looked at close up, like the letter when it is open.
  const slot = html('<div class="tuck-slot" aria-hidden="true"></div>').firstElementChild;
  slot.append(note);
  letter.after(slot);
  const opener = html(`
    <button type="button" class="hit hit-tuck" style="${place(TUCK.x, TUCK.standing, TUCK.width, TUCK.height)}" hidden>
      <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5M10.5 8v5"/></svg></span>
    </button>
  `).firstElementChild;
  hits.after(opener);
  const view = html(`
    <dialog class="tuck-view" data-i18n-attr="aria-label:lucky-envelope.tuck.${kind}">
      ${markup(kind, src)}
      <button type="button" class="button" data-i18n="lucky-envelope.tuckBack"></button>
    </dialog>
  `).firstElementChild;
  stage.append(view);
  translate(stage);
  const name = () => opener.setAttribute('aria-label', t('lucky-envelope.tuckLabel').replace('{note}', t(`lucky-envelope.tuck.${kind}`)));
  name();
  opener.addEventListener('click', () => view.showModal());
  // Anywhere at all puts it back: the button, the note itself or the dark around it.
  view.addEventListener('click', () => view.close());

  return {
    show: (visible) => {
      note.style.visibility = visible ? 'visible' : 'hidden';
    },
    // The note's top edge, in stage units.
    move: (top) => {
      note.style.transform = `translateY(${((top - TUCK.peeking) / TUCK.height) * 100}%)`;
    },
    offer: () => {
      opener.hidden = false;
    },
    stop: onLanguageChange(name),
  };
}
