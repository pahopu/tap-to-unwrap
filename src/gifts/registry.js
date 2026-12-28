// Every folder here with an index.js is a gift.
const modules = import.meta.glob('./*/index.js', { eager: true, import: 'default' });

const gifts = new Map(Object.values(modules).map((gift) => [gift.id, gift]));

export const getGift = (id) => gifts.get(id);
export const defaultGift = gifts.get('snow-globe');

// Around Tết 2027 a blank form starts with the lucky envelope instead. Both ends are Vietnam time.
const TET_SEASON = [Date.parse('2027-01-15T00:00:00+07:00'), Date.parse('2027-02-16T00:00:00+07:00')];
export const startGift = (now = Date.now()) => (now >= TET_SEASON[0] && now < TET_SEASON[1] ? gifts.get('lucky-envelope') : defaultGift);

// For the sender's picker: the default first.
export const allGifts = [defaultGift, ...[...gifts.values()].filter((gift) => gift !== defaultGift)];
