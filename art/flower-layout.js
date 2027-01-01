// Written by art/build-flowers.mjs: the flowers, where the three views of each lie on its strip, and
// where each layer of the paper and each flower of the bunch goes.
export const FLOWERS = ['rose','lotus','sunflower','daisy','lily','hydrangea'];
export const STRIP = [660,270];
export const VIEWS = {open:[0,0,270,270],aside:[270,0,270,270],bud:[540,0,120,160]};
export const PAPER = {
  stage: [800,980],
  middle: 402,
  crease: [[118,236],[330,742]],
  boxes: {back:[119,130,565,842],side:[119,233,449,523],folded:[7,240,322,622],tie:[327,712,155,115],stems:[24,74,762,826]},
  bunch: [800,960],
  inPaper: {scale:0.84,knot:[402,668],sunk:92},
  slots: [
    {x:310,y:92,size:0.95,turn:-0.25,view:'bud',two:1,three:2,drawn:0},
    {x:668,y:236,size:0.92,turn:0.5,view:'bud',two:0,three:0,drawn:52},
    {x:92,y:292,size:0.86,turn:-0.6,view:'bud',two:0,three:1,drawn:-112},
    {x:414,y:176,size:0.9,turn:0.08,view:'open',two:0,three:0,drawn:0},
    {x:226,y:214,size:0.9,turn:-0.3,view:'aside',two:0,three:1,drawn:-6},
    {x:566,y:214,size:1,turn:0.3,view:'open',two:1,three:2,drawn:11},
    {x:126,y:392,size:0.94,turn:-0.5,view:'open',two:1,three:2,drawn:-186},
    {x:686,y:386,size:0.88,turn:0.55,view:'aside',two:0,three:1,drawn:188},
    {x:314,y:336,size:1.06,turn:-0.2,view:'open',two:1,three:2,drawn:0},
    {x:502,y:344,size:0.9,turn:0.16,view:'aside',two:0,three:1,drawn:0},
    {x:226,y:496,size:0.9,turn:-0.42,view:'aside',two:0,three:0,drawn:-125},
    {x:590,y:478,size:1.04,turn:0.35,view:'open',two:1,three:1,drawn:151},
    {x:404,y:498,size:1.14,turn:0.9,view:'open',two:0,three:0,drawn:0},
  ],
};
