// What the sender has typed, kept on this device only, so a reload or a wrong turn loses nothing.
// Storage can be blocked or full; the form then simply works without it.
const KEY = 'tap-to-unwrap:draft';

export function readDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(KEY));
    return draft && typeof draft === 'object' ? draft : null;
  } catch {
    return null;
  }
}

export function writeDraft(draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Nothing to do: there is nowhere else it may go.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // As above.
  }
}
