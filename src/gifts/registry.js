// Every folder here with an index.js is a gift.
const modules = import.meta.glob('./*/index.js', { eager: true, import: 'default' });

const gifts = new Map(Object.values(modules).map((gift) => [gift.id, gift]));

export const getGift = (id) => gifts.get(id);
export const defaultGift = gifts.get('snow-globe');

// Some days a blank form starts with another gift. The first season that holds now wins, and each
// ends at the start of its second day. All in Vietnam time.
const SEASONS = [
  // Valentine's Day 2027, inside the weeks of Tết.
  ['chocolate-box', '2027-02-10', '2027-02-15'],
  ['lucky-envelope', '2027-01-15', '2027-02-16'],
].map(([id, ...days]) => [id, ...days.map((day) => Date.parse(`${day}T00:00:00+07:00`))]);
export const startGift = (now = Date.now()) => gifts.get(SEASONS.find(([, from, to]) => now >= from && now < to)?.[0]) ?? defaultGift;

// For the sender's picker: the default first, then in the order they arrived.
export const allGifts = ['snow-globe', 'lucky-envelope', 'chocolate-box', 'birthday-cake', 'flowers'].map(getGift);
