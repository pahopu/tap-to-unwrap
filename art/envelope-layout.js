// Where each layer of the lucky envelope sits on its 800 × 1000 stage, as [x, y, width, height].
// The painter crops to these boxes and the gift places the pictures back with them.
export const STAGE = [800, 1000];

export const BOXES = {
  base: [0, 0, 800, 1000],
  body: [140, 230, 520, 700],
  flap: [140, 230, 520, 310],
  lining: [140, 0, 520, 270],
  seal: [275, 362, 250, 250],
};

// The flap turns on the top edge of the envelope.
export const HINGE = 249.5;
// Centre of the seal when the flap is shut, and how far above the hinge it ends up when open.
export const SEAL_Y = 487;
export const SEAL_LIFT = 127;

// The letter: left, width, height, and its top edge while tucked in and while peeking out.
export const LETTER = { x: 211, width: 378, height: 490, tucked: 352, peeking: 181 };
