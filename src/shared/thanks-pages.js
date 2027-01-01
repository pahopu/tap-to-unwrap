// A thank-you travels as a link of its own, in the same format as a gift's, with the id `thanks`. Each
// sticker has its own address, /thanks/<sticker>/, so that a chat can show that sticker beside the link.
// The host of the site can therefore see which sticker it was, and nothing else of it. Sent links name
// their sticker, so only ever add, at the end; each needs its picture from `npm run art`.
const ALT = {
  heart: 'Hình dán trái tim. A heart sticker.',
  sun: 'Hình dán mặt trời đang cười. A smiling sun sticker.',
  cat: 'Hình dán chú mèo ôm trái tim. A sticker of a cat hugging a heart.',
  tea: 'Hình dán tách trà nóng. A sticker of a hot cup of tea.',
  blossom: 'Hình dán bông hoa đào. A blossom sticker.',
  popper: 'Hình dán pháo giấy. A party popper sticker.',
};
export const STICKERS = Object.keys(ALT);
export const THANKS = 'thanks';
export const thanksPath = (sticker) => `thanks/${sticker}`;

// What the build writes in each page for chat apps to read, as in gift-pages.js.
export const THANKS_PAGES = STICKERS.map((sticker) => ({
  path: thanksPath(sticker),
  title: 'Có lời cảm ơn gửi bạn · A thank-you for you',
  description: 'Chạm để xem nhé. Tap to see it.',
  alt: ALT[sticker],
}));

// A thank-you stands in the room of the gift it is for. Like the gifts' own, this is written into the
// page, so it can use nothing but what it is given: the data, and every gift's `theme` by its id.
export const thanksTheme = ({ g, d }, themes) => themes[g](d ?? {});
