// Chat apps read a page without running it, and never see what follows #. So that a link can show
// which gift it carries, each gift has its own address, /<path>/, and the build writes a page there
// with these words and its own picture, public/preview-<path>.jpg. They say which gift it is and
// nothing more. Sent links use these paths, so only ever add.
//
// `theme` names the room a link's gift stands in, whose colours are in that gift's style.css. It is
// here because the build also writes these into the page, to have the room right before the script
// arrives (vite.config.js). So each must stand alone: it can use nothing but what it is given.
export const GIFT_PAGES = {
  'snow-globe': {
    path: 'globe',
    title: 'Có quả cầu tuyết đang đợi bạn · A snow globe is waiting',
    description: 'Chạm để mở quà nhé. Tap to unwrap your gift.',
    alt: 'Quả cầu tuyết còn gói kín. A snow globe, still wrapped.',
    theme: (data) => data.s,
  },
  'lucky-envelope': {
    path: 'envelope',
    title: 'Có bao lì xì đang đợi bạn · A lucky envelope is waiting',
    description: 'Chạm để mở bao nhé. Tap to open your envelope.',
    alt: 'Bao lì xì còn dán kín. A lucky envelope, still sealed.',
    theme: ({ e = 'red' }) => (e === 'red' ? 'tet' : `envelope-${e}`),
  },
  'chocolate-box': {
    path: 'chocolates',
    title: 'Có hộp sô-cô-la đang đợi bạn · A box of chocolates is waiting',
    description: 'Chạm để mở hộp nhé. Tap to open your box.',
    alt: 'Hộp sô-cô-la còn buộc nơ. A box of chocolates, still tied.',
    theme: ({ b = 'blossom' }) => `box-${b}`,
  },
  'birthday-cake': {
    path: 'cake',
    title: 'Có bánh sinh nhật đang đợi bạn · A birthday cake is waiting',
    description: 'Chạm để thổi nến nhé. Tap to blow out the candles.',
    alt: 'Bánh sinh nhật nến còn cháy. A birthday cake, its candles still lit.',
    theme: ({ c = 'strawberry' }) => `cake-${c}`,
  },
  // All the ways of giving flowers share this page, so it names no wrapping.
  flowers: {
    path: 'flowers',
    title: 'Có hoa đang đợi bạn · Flowers are waiting',
    description: 'Chạm để nhận hoa nhé. Tap to open your flowers.',
    alt: 'Hoa còn gói kín. Flowers, still wrapped.',
    theme: ({ w = 'paper' }) => `flowers-${w}`,
  },
};
