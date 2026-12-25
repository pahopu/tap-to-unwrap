// Every folder here with an index.js is a gift.
const modules = import.meta.glob('./*/index.js', { eager: true, import: 'default' });

const gifts = new Map(Object.values(modules).map((gift) => [gift.id, gift]));

export const getGift = (id) => gifts.get(id);
export const defaultGift = gifts.get('snow-globe');
