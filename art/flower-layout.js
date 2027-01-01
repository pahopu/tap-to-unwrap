// Written by art/build-flowers.mjs: the flowers, where the three views of each lie on its strip, and
// where each layer of the paper, the hat and the pot and each flower goes.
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
export const HAT = {
  stage: [800,1000],
  hat: [700,480],
  opening: [400,474,370,288],
  boxes: {cone:[16,29,667,417],under:[20,260,660,194],strap:[51,535,703,419],inside:[20,19,755,771],tie:[338,681,133,115],stems:[24,74,762,826]},
  bunch: [800,960],
  scale: 0.9,
  knot: [404,796],
  at: [44,74],
  tilt: -0.13,
  pressed: [[0,198],[-25,89],[48,46],[0,134],[0,105],[0,105],[0,0],[0,0],[0,13],[0,7],[0,0],[0,0],[0,0]],
};
export const POT = {
  stage: [800,1200],
  can: [470,400],
  stem: [220,560],
  boxes: {body:[60,543,681,654],leaves:[43,516,713,97],stem:[15,4,186,552],can:[43,19,368,363]},
  at: [418,176],
  scale: 0.8,
  tilt: -0.16,
  spout: [70,112],
  plants: [
    {x:403,y:594,length:490,lean:0.002,young:150,size:1,turn:0,view:'open',two:0,three:0},
    {x:286,y:595,length:440,lean:-0.123,young:155,size:0.94,turn:-0.2,view:'aside',two:1,three:1},
    {x:518,y:596,length:450,lean:0.125,young:171,size:0.98,turn:0.2,view:'open',two:1,three:2},
    {x:199,y:597,length:321,lean:-0.3,young:120,size:0.92,turn:-0.35,view:'open',two:0,three:2},
    {x:603,y:598,length:322,lean:0.299,young:134,size:0.92,turn:0.35,view:'aside',two:0,three:1},
    {x:340,y:599,length:294,lean:-0.095,young:143,size:1.02,turn:-0.1,view:'open',two:1,three:2},
    {x:468,y:600,length:296,lean:0.108,young:115,size:1,turn:0.1,view:'aside',two:0,three:0},
    {x:261,y:601,length:174,lean:-0.384,young:107,size:0.94,turn:-0.2,view:'aside',two:1,three:0},
    {x:540,y:602,length:177,lean:0.383,young:122,size:0.96,turn:0.2,view:'open',two:1,three:1},
    {x:401,y:603,length:141,lean:0.007,young:87,size:1.02,turn:0,view:'open',two:0,three:1},
  ],
};
