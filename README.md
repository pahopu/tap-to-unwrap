# tap-to-unwrap

Small interactive gifts you send as a link.

![Three painted snow globes after unwrapping: a snowy village, Hanoi's Old Quarter and a cat in a Santa hat, each with its own page colours and stand](docs/screenshot.png)

## Problem

A greeting sent in a chat is read in two seconds. This makes it something to open: pick a scene and a globe stand, write a few words, choose what they get to keep, share the link or a printed QR code. The recipient shakes, taps or drags a snow globe, and the message appears as the snow settles. Under it is the keepsake, which they can save as a picture: a snowflake drawn from their name (the default), one of five painted presents, or a drawing the sender made by hand.

## Approach

- **Static site, no server.** The message lives in the URL fragment (after `#`), which browsers do not send to servers. It is encoded, not encrypted: **anyone with the link can read it.**
- **Untrusted links.** Link contents are validated and rendered as text; anything else shows a friendly "broken link" page.
- **Stable links.** `#1/snow-globe/…` carries a format version and a gift id. Choices left at their default are not written, so older links open unchanged.
- **Drawings in the link.** A drawing is simplified to straight runs on a 256 × 256 grid and added as a further `/…` part, two bytes a point. It is capped at 900 bytes, so the longest message plus a full drawing (about 2,700 characters) still fits one QR code.
- **Painted in code.** The scenes, stands and presents are drawn by the brush scripts in `art/` and saved as WebP (about 105 KB a scene and 55 KB a present; a gift loads only its own). Snow is canvas, built with plain JavaScript and Vite. The Lora font (OFL) is bundled; `qrcode-generator` (MIT) draws the QR code.

## Run

Needs Node 22.12 or newer.

```sh
npm install
npm run dev        # http://localhost:5173/tap-to-unwrap/
```

```sh
npx playwright install chromium webkit   # once
npm run test:e2e   # builds, then tests desktop, Android and iPhone profiles
```

The suite also saves screenshots to `screenshots/`. If port 4321 is taken, set `E2E_PORT`.

```sh
npm run art        # repaint the scenes, stands, presents, logo and favicon after editing art/
```

## Extending

- **Language:** add `src/i18n/<code>.js` with the same keys as `en.js`.
- **Gift:** add `src/gifts/<id>/index.js` exporting `{ id, choices, picture, editor, theme, limits, parse, mount }`, plus its strings in the language files. The create page currently offers `snow-globe` only; a second gift needs a picker there.

## Deploy

`.github/workflows/pages.yml` publishes to GitHub Pages, only when started by hand (set Pages source to "GitHub Actions" first).
