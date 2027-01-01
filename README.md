# tap-to-unwrap

Small interactive gifts you send as a link.

![Three painted snow globes after unwrapping: a snowy village, Hanoi's Old Quarter and a cat in a Santa hat, each with its own page colours and stand](docs/screenshot.png)

## Problem

A greeting sent in a chat is read in two seconds. This makes it something to open: pick a scene and a globe stand, write a few words, choose what they get to keep, share the link or a printed QR code. The recipient shakes, taps or drags a snow globe: the snow spins, the glass warms, and as it settles the message unfolds like a letter, word by word (a tap shows all of it). Lamps flicker and the cat swishes their tail. Under it is the keepsake, which they can save as a picture: a snowflake drawn from their name (the default), one of five painted presents, or a drawing the sender made by hand.

The second gift is a lucky envelope: swipe its seal up, draw the letter out and it unfolds into the message. The sender picks one of four: the Tết red one with the year's zodiac seal (the default), a lotus one, a yellow mai one and a blush one with flowers, and the greeting that heads the letter (new year, birthday, wedding, thanks or any day). An envelope suggests a greeting until the sender picks one. A note may be tucked in beside the letter: one of three wishes (9,999 smiles, suggested for the new year, 365 days of peace or 1,001 restful nights) or one of three promises (a coffee, a hug or a home meal). It is drawn out with the letter, stays standing in the envelope and can be enlarged. It is a toy: no count on it is the value of a real Vietnamese note, and it names no currency. The red envelope comes with a sprig of peach blossom (the default), a branch of yellow mai, a bouquet or the sender's drawing to keep; the yellow mai one offers the same, with the mai first; the other two with a bouquet (the default), cocoa, a music box or a drawing.

The third is a box of chocolates, for Valentine's Day, 8 March, an anniversary or any day: pull the ribbon, lift the lid, then take the chocolates one at a time while the message comes out bit by bit. *Read the whole message* is always there. The sender picks one of three boxes: blossom (the default), midnight or sunny.

The fourth is a birthday cake: tap the candles out one by one, and when the last one goes the wish appears in the cake's own way. The sender picks one of three: a strawberry cream sponge with the wish on a card topper (the default), a two-tier cake of midnight stars with the wish among the stars, or six cupcakes with bunting and a note. No age is ever shown or asked for.

The fifth is flowers, given in one of three ways. In paper (the default): fold it back to the left, then to the right, and the bouquet springs open on the sheet it came in, which is the letter. Under a conical hat (nón lá): lift the hat, and the flowers spring up while it turns over with the message inside, as in a poem hat from Huế. The words are as large as the hat has room for; of a message too long for it, the first part is in the hat, cut where a reader would pause, and the rest on a slip that hangs below. In a pot: the flowers come in bud in blue and white porcelain. Carry the watering can over them and water falls for as long as it is held there; the plants under it grow first and keep what they have grown, and a press waters the whole pot. When all are out the message comes up on the pot, with a slip below for what has no room. The sender picks one to three of six flowers: rose, lotus, sunflower, daisy, lily and hydrangea (rose and daisy unless they choose).

Whoever opens a gift can say thank you from under it: tap one of six stickers, change its line or the signature if they like, and send the link back in the same chat (or copy it, where there is no share sheet). The sender opens that and the sticker bursts out of the gift they gave.

Any gift can be set to open at a chosen moment, with Tết 2027 (midnight in Vietnam, 6 February) one tap away.

## Approach

- **Static site, no server.** The message lives in the URL fragment (after `#`), which browsers do not send to servers. It is encoded, not encrypted: **anyone with the link can read it.**
- **Timed opening.** A link may carry the moment its gift opens (`o`, in seconds since 1970). Until then the recipient sees the shut gift with a countdown in their own time zone, and it opens by itself. It is for fun, not a lock: the message is already in the link.
- **Draft on the device.** What the sender types is kept in `localStorage`, so a reload or a wrong turn loses nothing, and *Clear the form* removes it. It is never sent anywhere.
- **Link preview.** Chat apps never see what follows `#`, so each gift has its own address, `/globe/`, `/envelope/`, `/chocolates/`, `/cake/` and `/flowers/`, with a picture of that gift, still shut, and a line in Vietnamese and English. Flowers under a hat or in a pot look nothing like a bouquet in paper, so they have their own too, `/flowers-hat/` and `/flowers-pot/`. The address says which kind of gift it is and, for flowers, which of the three ways they are given, and nothing more: not the name, the message, which flowers, the style of any other gift or the time. The plain address shows all five. Each picture stands in the gift's own painted room, in its default style, photographed from the site's style sheets as `npm run art` paints it. Only the part after `#` decides what opens, so links sent before, or at another gift's address, open all the same; flowers under a hat or in a pot sent from `/flowers/` keep the picture of the bouquet. The build writes these pages from `index.html` and `src/shared/gift-pages.js`, all loading the same app, plus a `404.html` that opens a link whose path was mistyped; the dev server shows the plain page's tags at every address. Both files name the published address in full (`vite.config.js` too); change them if the site moves.
- **A thank-you** is a link of its own, `/thanks/<sticker>/#2…`, so that the chat shows the sticker beside it. In the fragment are the sticker (`t`), which gift it is for (`g`) and the choices that give it its looks (`d`), the signature (`n`) and the line (`m`), both of which may be left out; the words that came with the gift are not in it. The stickers (about 23 KB for the six) are fetched only once a gift is open, and the large one (10 to 15 KB) only by whoever is thanked. The sender's preview offers none, nor does a gift whose time has not come.
- **What the host can see.** GitHub Pages serves the site, and like any host it sees the address of each page asked for, up to the `#`, and which pictures a page loads. So it can tell which kind of gift a link is for, which sticker thanks for it, and from the pictures its style; the same goes for a chat app that fetches the preview, except that it loads only that one picture. Neither is sent the names, the message, the line, a drawing or the opening time. The site itself keeps no log, counts nothing and sets no cookie.
- **After a deploy.** A page from before it, still open in a tab or kept by the browser, names files that are gone and may not know a newer style. When its script or a picture is missing, or it cannot read a link, a small script in `index.html` asks the site for the page afresh and reloads it if it has changed. Each preview picture's address carries a hash of the file (`?v=…`), so a repainted one is fetched again by chat apps; previews already sent stay as they are.
- **The season.** From 15 January to 15 February 2027 (Vietnam time) a blank create page starts with the lucky envelope, except from 10 to 14 February, when it starts with the box of chocolates. From 6 to 8 March 2027 it starts with flowers under the conical hat; paper is still the default that links leave out. A saved draft, a gift already chosen and *Send one back* come first.
- **Untrusted links.** Link contents are validated and rendered as text; anything else shows a friendly "broken link" page. Punctuation, spaces and tracking parameters that chat apps add to a link are ignored.
- **Stable links.** Links come in two formats, and both open for ever. New ones are format 2, `#2…`: the gift id, the choices and the words as JSON, packed by `src/shared/packing.js` at one byte for each Vietnamese or English letter, with a checksum, so a link cut short or changed gets the "broken link" page and never wrong words. Anything outside its table travels as plain UTF-8, so a new field, gift or script needs no change there. **The table is frozen**: links already sent are read with it, so never add to it, reorder it or change it; a better one would be a format 3. Format 1, `#1/<gift id>/<JSON in base64url>`, is still read and no longer written. Choices left at their default are not written in either.
- **Drawings in the link.** A drawing is simplified to straight runs on a 256 × 256 grid and added after the words, two bytes a point. It is capped at 900 bytes, so the longest message plus a full drawing still fits one QR code.
- **Painted in code.** The scenes, stands, presents and envelope are drawn by the brush scripts in `art/` and saved as WebP (about 105 KB a scene, 55 KB a present, 135 to 150 KB an envelope, 25 to 35 KB a note tucked into one, 160 to 180 KB a box of chocolates, 65 to 75 KB a birthday cake and 125 to 160 KB a bouquet in paper, 145 to 180 KB one under a hat, 70 to 105 KB one in a pot; a gift loads only its own, and the stickers once it is open). Each envelope is painted in layers so it can open, with its seal as a layer of its own, and so is each box: its lid, lining and tray, plus one sheet of the ribbon's pieces and the chocolates. A cake comes as itself without candles, one sheet of candles, painted flame frames and smoke, and the art its wish arrives with. A bouquet is its stems and its paper, hat or pot, plus one strip for each chosen flower with three views of it, placed by hand so that one kind alone still looks picked rather than printed. Snow is canvas and the other effects are CSS, built with plain JavaScript and Vite; all of them have a still version for Reduce motion and rest while nobody can see them.
- **The room.** Every page is a painted room: a wall, a round on it behind the gift, and the table the gift stands on. The gift and its style choose the colours; the create page moves from one room to the next as the sender picks. The shapes are CSS, and one faint sheet of brush marks (16 KB) lies over any colours. A few lines written into the page by `vite.config.js` name the room from the link before the app arrives, so no other colours show first.
- **Fonts.** Headings, labels, buttons, the recipient's name and the message are in [Patrick Hand](public/patrick-hand-OFL.txt) (OFL), trimmed to about 17 KB by `art/fonts.sh` and served from the site, one copy for all the gifts; text is normalised to NFC so every Vietnamese mark is drawn. The rest of the interface uses the system font.
- **Placement.** Every shut gift is placed by one rule: what is painted, with the hint or countdown under it, is centred between the heading and the foot of the screen (as it is with the browser's bars showing, so they move nothing). Opening or the countdown ending does not move that space, except that the cake and the flowers give it back to make room for their words. On a phone on its side the hint stands beside the gift, and the page scrolls just far enough to show all of it.
- **Waiting.** On a slow connection a bow shows at once, then a wrapped shape of the gift until its pictures fade in; quick visits never see either. A picture that fails can be asked for again, or the gift opened without it.
- **Falling.** Snow, peach petals or confetti drift behind a gift: a few transform animations, faint enough that text stays readable over them, easing off once the message is open. They join only where the page runs about as well with them as without, so a device drawing in software may show none. The create page has none, to keep the form calm; the preview shows them as the recipient will.
- **Motion.** Choices, themes, folded sections, the floating bars and the preview ease on two shared timings (150 and 240 ms) without ever delaying a tap. Reduce motion turns them all off.
- **QR code.** `qrcode-generator` (MIT) draws it.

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

A test runs on all three profiles unless it is marked `once` (`@once`), which is for answers the device cannot change, such as reading a link or working out a date; when in doubt, leave it unmarked. GitHub runs the whole suite on every pull request.

The suite also saves screenshots to `screenshots/`. If port 4321 is taken, set `E2E_PORT`.

```sh
sh art/fonts.sh    # trim Patrick Hand again (needs uv)
npm run art        # repaint the room's brush marks, scenes, stands, presents, envelopes, boxes, cakes, flowers, stickers, logo, favicon and link previews after editing art/
```

## Extending

- **Language:** add `src/i18n/<code>.js` with the same keys as `en.js`.
- **Gift:** mark what `mount` draws with `data-gift="<part of it, from the top, that stays blank while shut>"` so it is placed like the others, and give it a room (below); add `src/gifts/<id>/index.js` exporting `{ id, title, lead, icon, choices, picture, editor, theme, falling, limits, looks, parse, mount, given }`, plus its strings in the language files. Add `title`, `lead`, `icon` and a `<id>.name` string and the create page's picker offers it. A choice with `most: n` takes one to `n` values, written joined by dots, and needs `.note`, `.most` and `.least` strings. For its thank-you, `looks` lists the link's keys that say how it looks, and `given(data)` returns it standing open as plain markup, with its `ratio` (width by height), its loading `shape` and how far down it the table begins (`stands`); `mount` calls `onOpen` once it is open. Add it to the list in `tests/e2e/thanks.spec.js`. For its own link preview, add it to `src/shared/gift-pages.js`, paint it in `art/preview.js`, say there where it stands (in the picture of all of them too) and run `npm run art`; its room comes from its `style.css`, so repaint after changing those colours. A style that looks like another gift altogether can have a page of its own: list it under the gift's `also` there, and paint it the same way. Never remove or rename a path: sent links use it.
- **A room for a gift:** its colours are one rule for each style at the top of `src/gifts/<id>/style.css`, and nothing else needs to know them:

  ```css
  :root[data-theme='<theme>'] {
    --wall: …;   /* the page behind the gift, the header bar, quiet buttons and the chosen tile */
    --round: …;  /* the same hue, a shade lighter */
    --table: …;  /* what it stands on: another hue, darker than the wall */
    --panel: …;  /* the table, darker: forms, the countdown and the preview */
    --night: …;  /* darker again: the fields */
    --line: …;   /* the table, much lighter: their edges */
    --muted: …;  /* nearly white: quiet text */
    --action: …; /* the button on the letter, under white text */
  }
  ```

  Then name the theme for a link's data with `theme` in `src/shared/gift-pages.js` (it must use nothing outside itself) and pass that on as the gift's own `theme`. On the element that stands in the room, say how far down it the table begins: `data-stands="0.8"`. Class `framed` puts words on paper in a gilt frame, and `boxed` on a picture tile keeps it from being cut round. Keep the wall dark enough for white text with something falling behind it, and for the gift to outshine it: `tests/e2e/room.spec.js` and `falling.spec.js` hold every room to both. Add the new gift or style to their lists.
- **Another envelope:** add its painter to the end of `styles` in `art/envelope-styles.js`, run `npm run art`, then give it an entry in `styles` and a room in `src/gifts/lucky-envelope/`, and a name in the language files. Never remove one: sent links name their envelope.
- **Another note to tuck in:** paint it in `wishes` or `promises` in `art/tuck.js`, without its words, run `npm run art`, then add its name to the same list in `src/gifts/lucky-envelope/tuck.js`, its colours to the `tuck.css` beside it and its words to the language files. A count must not be the value of a real note. Never remove one: sent links name their note.
- **Another box:** add it to the end of `boxes` in `art/chocolates.js`, run `npm run art`, give it a room in `src/gifts/chocolate-box/style.css` and a name in the language files. Never remove one: sent links name their box.
- **Another cake:** add it to the end of `cakes` in `art/cakes.js`, run `npm run art`, then say how it shows its wish in `src/gifts/birthday-cake/index.js`, give it a room in the `style.css` beside it and its names in the language files. Keep each candle's tap area at least 120 units wide and clear of the others. Never remove one: sent links name their cake.
- **Another flower:** add it to the end of `FLOWERS` in `art/flowers.js` with its three views (open, from the side, in bud), run `npm run art` and name it in the language files. Never remove one: sent links name their flowers (`f`, such as `rose.lily`).
- **Another way to give flowers:** add it to the end of `ways` in `src/gifts/flowers/index.js`, with a file beside it that mounts it (as `paper.js`, `hat.js` and `pot.js` do; `bunch.js` has the flowers they share and `verse.js` fits the words), a room called `flowers-<way>` in the `style.css` there, a picture `<way>-thumb` from `art/build-flowers.mjs`, its name and lead in the language files, and a preview page `flowers-<way>` (in `also` in `src/shared/gift-pages.js` and in `art/preview.js`). Paper is the default and is not written, so links sent before open unchanged. The flowers and the rest of the link are the same for every way.
- **Another sticker:** add it to the end of `STICKERS` in `art/stickers.js`, run `npm run art`, describe it in `src/shared/thanks-pages.js` and give it a name and a line in the language files. Six fill the row on a narrow phone, so a seventh needs a second row. Never remove or rename one: sent links and their addresses name it.
- **Next year's seal:** paint it in `art/seals/`, add it to `art/build-envelope.mjs`, and add its name to the end of `seals` in `src/gifts/lucky-envelope/index.js`. Never remove one: sent links name their seal.

## Deploy

`.github/workflows/pages.yml` publishes to GitHub Pages, only when started by hand (set Pages source to "GitHub Actions" first).
