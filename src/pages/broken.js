import { html } from '../shared/dom.js';

export function brokenPage(app) {
  app.append(
    html(`
      <section class="panel broken">
        <p class="broken-mark" aria-hidden="true">❄</p>
        <h1 data-i18n="broken.title"></h1>
        <p data-i18n="broken.body"></p>
        <a class="button primary" draggable="false" href="${import.meta.env.BASE_URL}" data-i18n="broken.action"></a>
      </section>
    `),
  );
}
