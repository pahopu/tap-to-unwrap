// Every file in ../i18n is a language; the file name is its code.
const files = import.meta.glob('../i18n/*.js', { eager: true, import: 'default' });

export const languages = Object.fromEntries(
  Object.entries(files).map(([path, dictionary]) => [path.match(/([^/]+)\.js$/)[1], dictionary]),
);

const FALLBACK = 'en';
const STORAGE_KEY = 'tap-to-unwrap:lang';
const listeners = new Set();
let current = FALLBACK;

export function pickLanguage(stored, preferred, available) {
  if (available.includes(stored)) return stored;
  for (const tag of preferred) {
    const code = tag.toLowerCase().split('-')[0];
    if (available.includes(code)) return code;
  }
  return FALLBACK;
}

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export const t = (key) => languages[current].strings[key] ?? languages[FALLBACK].strings[key] ?? key;

export const suggestions = (giftId) => languages[current].suggestions[giftId] ?? [];

// Elements declare their text with data-i18n, so switching language never rebuilds inputs.
export function translate(root) {
  for (const element of root.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of root.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of element.dataset.i18nAttr.split(';')) {
      const [attribute, key] = pair.split(':');
      element.setAttribute(attribute, t(key));
    }
  }
}

export function setText(element, key) {
  element.dataset.i18n = key;
  element.textContent = t(key);
}

export function onLanguageChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function apply(code, switcher) {
  current = code;
  document.documentElement.lang = code;
  document.title = t('common.title');
  for (const button of switcher.children) {
    button.setAttribute('aria-pressed', String(button.lang === code));
  }
  translate(document);
  listeners.forEach((listener) => listener());
}

export function initI18n(switcher) {
  const codes = Object.keys(languages).sort();
  for (const code of codes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.lang = code;
    button.textContent = code.toUpperCase();
    button.title = languages[code].name;
    button.setAttribute('aria-label', languages[code].name);
    button.addEventListener('click', () => {
      try {
        localStorage.setItem(STORAGE_KEY, code);
      } catch {
        // Storage can be blocked; the choice then lasts until reload.
      }
      apply(code, switcher);
    });
    switcher.append(button);
  }
  // Keeps the preview frame and the page around it in the same language.
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY && codes.includes(event.newValue)) apply(event.newValue, switcher);
  });
  apply(pickLanguage(readStored(), navigator.languages ?? [navigator.language], codes), switcher);
}
