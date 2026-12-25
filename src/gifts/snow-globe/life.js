// Small life in the scene: lamps and windows that flicker, and a cat that swishes and blinks.
// Positions are in the scenes' 1000 x 1000 units: x, y, width, seconds, delay, colour.
const lamps = {
  village: [[308, 700, 300, 5.3, 0], [614, 646, 150, 3.7, -1]],
  hanoi: [[500, 466, 340, 5.9, 0], [306, 668, 150, 3.1, -0.4, '255 120 70'], [718, 640, 130, 3.9, -2, '255 120 70'], [864, 624, 120, 4.4, -1.1, '255 120 70']],
};

// The cat's body and the red parcel, cut out of the area the tail may show in.
const behindCat = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 1000' preserveAspectRatio='none'><path fill-rule='evenodd' d='M0 0H1000V1000H0ZM348 850L322 726L366 610L436 548L566 546L640 606L684 724L658 850L502 872ZM697 812L737 806L728 782L750 772L757 796L778 774L796 790L780 808L814 808L806 905L704 905Z'/></svg>",
)}")`;

// Markup from fixed numbers and our own pictures only; nothing here comes from a link.
export function idleLife(scene, art) {
  if (scene === 'cat') {
    return `<span class="tail-mask" aria-hidden="true"><img class="tail" src="${art('cat-tail')}" alt="" draggable="false" /></span>
      <img class="blink" src="${art('cat-blink')}" alt="" draggable="false" />`;
  }
  return lamps[scene]
    .map(([x, y, width, time, wait, rgb]) => {
      const place = `left:${x / 10}%;top:${y / 10}%;width:${width / 10}%;height:${width / 10}%`;
      return `<span class="lamp" aria-hidden="true" style="${place};--time:${time}s;--wait:${wait}s${rgb ? `;--rgb:${rgb}` : ''}"></span>`;
    })
    .join('');
}

export const styleLife = (globe) => globe.querySelector('.tail-mask')?.style.setProperty('--mask', behindCat);
