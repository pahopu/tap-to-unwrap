// The stickers' pictures, painted by `npm run art`: a small one to choose by and a large one to open.
const files = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' });
export const art = (name) => files[`./art/${name}.webp`];
export const limits = { name: 40, line: 80 };
