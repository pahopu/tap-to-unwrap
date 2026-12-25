// Original artwork, drawn in code. Each scene is a 400×400 SVG shown through a round glass.

const sky = (id, top, bottom) => `
  <defs>
    <linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
    <radialGradient id="${id}-glow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="400" height="400" fill="url(#${id}-sky)"/>`;

const glow = (id, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}-glow)"/>`;

const stars = (points) => points.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".8"/>`).join('');

const lit = (x, y, w = 16, h = 18) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#ffd479"/>
  <path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#7a4a20" stroke-width="2"/>`;

const pine = (x, y, s) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-4" y="-8" width="8" height="12" fill="#4a2c1a"/>
    <path d="M0-92L22-60H12L32-32H20L40-6H-40L-20-32H-32L-12-60H-22Z" fill="#1f5c48"/>
    <path d="M0-92L22-60Q10-66 2-60Q-8-67-22-60ZM-12-60L-4-52L4-58L12-60L20-48Q8-50 0-44Q-12-54-24-45ZM-20-32Q-8-28 2-33Q12-27 24-31L32-20Q18-24 8-18Q-8-26-30-18Z" fill="#eef6ff"/>
  </g>`;

const cottage = (x, y, w, h, wall, roof) => `
  <g transform="translate(${x} ${y})">
    <rect x="${w * 0.68}" y="${-h - 34}" width="14" height="30" fill="#7d4034"/>
    <rect x="${w * 0.68 - 3}" y="${-h - 38}" width="20" height="7" rx="3" fill="#fff"/>
    <rect y="${-h}" width="${w}" height="${h}" fill="${wall}"/>
    <path d="M-12 ${-h}L${w / 2} ${-h - 42}L${w + 12} ${-h}Z" fill="${roof}"/>
    <path d="M-12 ${-h}L${w / 2} ${-h - 42}L${w + 12} ${-h}Q${w - 4} ${-h - 10} ${w - 12} ${-h - 12}Q${w * 0.75} ${-h - 14} ${w / 2} ${-h - 28}Q${w * 0.25} ${-h - 14} 12 ${-h - 12}Q4 ${-h - 10} -12 ${-h}Z" fill="#fff"/>
    ${lit(10, -h + 14)}${lit(w - 26, -h + 14)}
    <path d="M${w / 2 - 9} 0v-24a9 9 0 0 1 18 0V0Z" fill="#5b3220"/>
  </g>`;

const village = `
<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  ${sky('village', '#0e1d4a', '#4a6fae')}
  ${stars([[80, 90, 2], [130, 55, 1.5], [180, 100, 1.2], [240, 50, 2], [330, 150, 1.5], [60, 170, 1.3], [210, 130, 1]])}
  <circle cx="298" cy="92" r="30" fill="#fff3c9"/><circle cx="311" cy="83" r="27" fill="#1d3166"/>
  <path d="M0 260Q90 190 190 250T400 225V400H0Z" fill="#9db9e2"/>
  <g transform="translate(176 262)">
    <rect y="-56" width="48" height="60" fill="#8b7aa8"/>
    <path d="M-8-56L24-118L56-56Z" fill="#3d3568"/><path d="M24-118L40-87Q30-92 24-84Q16-93 8-87Z" fill="#fff"/>
    <path d="M24-134v18M18-128h12" stroke="#ffd479" stroke-width="3"/>
    <circle cx="24" cy="-36" r="9" fill="#ffd479"/>
  </g>
  <path d="M0 290Q110 245 210 285T400 270V400H0Z" fill="#cfe0f7"/>
  ${pine(44, 290, 0.9)}${pine(358, 285, 1)}${pine(160, 280, 0.55)}${pine(248, 278, 0.45)}
  ${glow('village', 111, 280, 75)}${glow('village', 291, 275, 70)}
  ${cottage(76, 312, 70, 52, '#c4574a', '#5a2f3d')}
  ${cottage(258, 306, 66, 48, '#d99a4e', '#4a3b63')}
  <path d="M0 318Q100 292 200 320T400 306V400H0Z" fill="#f3f8ff"/>
  <path d="M188 318Q215 345 170 400H250Q245 350 204 318Z" fill="#d7e5fa"/>
  <g transform="translate(116 356)">
    <circle r="19" fill="#fff" stroke="#c3d6f2"/><circle cy="-27" r="12" fill="#fff" stroke="#c3d6f2"/>
    <circle cx="-4" cy="-30" r="1.8" fill="#222"/><circle cx="4" cy="-30" r="1.8" fill="#222"/>
    <path d="M0-26l13 3l-13 2z" fill="#f08a2c"/><path d="M-11-17q11 6 22 0l2 6q-13 6-26 0zM6-13l5 17h-8z" fill="#c8323c"/>
  </g>
</svg>`;

// A narrow Hanoi tube house: painted front, shutters, balcony and a tiled roof under snow.
const tube = (x, w, top, wall, shutter, sign) => {
  const floors = [];
  for (let y = top + 18; y < 258; y += 46) {
    floors.push(`
      <rect x="${x + w * 0.22}" y="${y}" width="${w * 0.56}" height="28" fill="#ffd479"/>
      <path d="M${x + w * 0.22} ${y}h${w * 0.14}v28h-${w * 0.14}zM${x + w * 0.64} ${y}h${w * 0.14}v28h-${w * 0.14}z" fill="${shutter}"/>
      <path d="M${x + w * 0.5} ${y}v28" stroke="#7a4a20" stroke-width="2"/>
      <path d="M${x + 5} ${y + 24}h${w - 10}M${x + 5} ${y + 34}h${w - 10}${Array.from({ length: 6 }, (_, i) => `M${x + 8 + (i * (w - 16)) / 5} ${y + 24}v10`).join('')}" stroke="#33251f" stroke-width="2" fill="none"/>
      <path d="M${x + 4} ${y + 24}q${w / 4}-6 ${w / 2}-1t${w / 2 - 8}-1" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`);
  }
  return `
    <rect x="${x}" y="${top}" width="${w}" height="${310 - top}" fill="${wall}"/>
    ${floors.join('')}
    <path d="M${x - 6} ${top + 4}L${x + 8} ${top - 22}H${x + w - 8}L${x + w + 6} ${top + 4}Z" fill="#8e3b2b"/>
    <path d="M${x - 6} ${top + 4}L${x + 8} ${top - 22}H${x + w - 8}L${x + w + 6} ${top + 4}q-9-9-18-8q-${w / 4}-10-${w / 2} 0q-12-6-${w / 2 - 6} 8z" fill="#fff" opacity=".95"/>
    <rect x="${x + 6}" y="264" width="${w - 12}" height="46" fill="#4b2a1c"/>
    <rect x="${x + 12}" y="276" width="${w - 24}" height="34" fill="#ffca6b"/>
    <rect x="${x + 4}" y="256" width="${w - 8}" height="15" fill="${sign}"/>
    <path d="M${x + 4} 271${Array.from({ length: 5 }, () => `q${(w - 8) / 10} 9 ${(w - 8) / 5} 0`).join('')}z" fill="${sign}"/>`;
};

const lantern = (x, y) => `
  <path d="M${x} ${y - 16}v6" stroke="#2a1b14" stroke-width="2"/>
  <ellipse cx="${x}" cy="${y}" rx="11" ry="10" fill="#e0392f"/>
  <path d="M${x - 5} ${y - 10}h10M${x - 5} ${y + 10}h10M${x} ${y + 10}v9" stroke="#f5c451" stroke-width="3"/>`;

const hanoi = `
<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  ${sky('hanoi', '#231a4f', '#a76a80')}
  ${stars([[90, 70, 1.6], [160, 48, 1.2], [250, 80, 1.8], [320, 110, 1.2], [200, 95, 1]])}
  <circle cx="104" cy="86" r="24" fill="#ffeecb"/>
  ${tube(20, 80, 160, '#e4a93f', '#2f6b5e', '#2f6b5e')}
  ${tube(100, 70, 118, '#d97a62', '#35577d', '#a9342f')}
  ${tube(170, 66, 182, '#79a89a', '#8a4a3a', '#d8913a')}
  ${tube(236, 74, 136, '#efd28a', '#46706f', '#35577d')}
  ${tube(310, 74, 172, '#c9877f', '#3e5c46', '#a9342f')}
  <path d="M0 132Q120 180 236 142T400 150M0 148Q150 192 262 164T400 172" stroke="#241a2c" stroke-width="1.6" fill="none"/>
  <path d="M14 228Q200 268 386 222" stroke="#2a1b14" stroke-width="2" fill="none"/>
  ${[[60, 252], [130, 263], [202, 266], [272, 259], [340, 249]].map(([x, y]) => glow('hanoi', x, y, 30) + lantern(x, y)).join('')}
  <path d="M0 308Q100 296 200 310T400 302V400H0Z" fill="#f1f5ff"/>
  <path d="M0 356Q200 334 400 352V400H0Z" fill="#d3dcf2"/>
  <g transform="translate(150 338)" fill="none" stroke="#2b2433" stroke-width="4" stroke-linecap="round">
    <circle cx="-34" r="21"/><circle cx="44" r="21"/>
    <path d="M-34 0L-10-32H28L44 0M-10-32L4 0H-34M4 0L28-32L24-44h10M-14-40h12"/>
    <path d="M30-34h30l-4 18H36Z" fill="#a8743f" stroke="#7b5129" stroke-width="3"/>
    <g stroke="none">
      <circle cx="36" cy="-42" r="9" fill="#ff8fa8"/><circle cx="49" cy="-47" r="10" fill="#fff"/><circle cx="60" cy="-40" r="8" fill="#ffd25e"/><circle cx="48" cy="-37" r="8" fill="#e85b6d"/>
      <circle cx="36" cy="-42" r="3" fill="#ffd25e"/><circle cx="49" cy="-47" r="3" fill="#ffc23d"/>
    </g>
  </g>
  <g transform="translate(286 345)">
    <path d="M-20-2h40L14 26h-28Z" fill="#9b4f32"/><path d="M0 0q-4-26 2-46" stroke="#5b3a28" stroke-width="5" fill="none"/>
    <path d="M0-20l-20-18M2-32l20-20M-12-31l-2-18M13-43l14 2" stroke="#5b3a28" stroke-width="3" fill="none"/>
    ${[[-20, -40], [-14, -50], [-9, -30], [2, -48], [12, -42], [23, -53], [28, -41], [-3, -18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ff9db4"/><circle cx="${x}" cy="${y}" r="1.5" fill="#fff1a8"/>`).join('')}
  </g>
</svg>`;

const cat = `
<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  ${sky('cat', '#14305a', '#3f7f91')}
  ${stars([[70, 140, 1.8], [110, 70, 1.3], [300, 70, 2], [340, 160, 1.4], [200, 40, 1.2]])}
  ${glow('cat', 200, 220, 170)}
  <path d="M0 290Q100 250 200 285T400 270V400H0Z" fill="#cfe4f4"/>
  ${pine(62, 300, 1.15)}${pine(344, 296, 0.9)}
  <path d="M0 325Q120 300 220 328T400 318V400H0Z" fill="#f5faff"/>
  <path d="M262 318q72 8 62-52q-6-22-24-14q-12 8 2 18q8 22-42 16z" fill="#e8973f"/>
  <path d="M306 253q-14 7-4 17q10-4 18-2q-3-17-14-15z" fill="#fff3e2"/>
  <path d="M130 340C112 262 140 218 200 218S288 262 270 340Z" fill="#f0a24a"/>
  <path d="M168 340C158 285 172 250 200 250S242 285 232 340Z" fill="#fff3e2"/>
  <ellipse cx="172" cy="338" rx="22" ry="14" fill="#fff3e2"/><ellipse cx="228" cy="338" rx="22" ry="14" fill="#fff3e2"/>
  <path d="M167 340v8M177 340v8M223 340v8M233 340v8" stroke="#d9a873" stroke-width="2"/>
  <path d="M132 160L134 88L184 128ZM268 160L266 88L216 128Z" fill="#f0a24a"/>
  <path d="M142 140L143 106L168 127ZM258 140L257 106L232 127Z" fill="#f7b7ad"/>
  <ellipse cx="200" cy="178" rx="82" ry="66" fill="#f0a24a"/>
  <path d="M121 170l24 4M120 188l24-2M279 170l-24 4M280 188l-24-2" stroke="#c9732a" stroke-width="7" stroke-linecap="round"/>
  <ellipse cx="200" cy="207" rx="42" ry="28" fill="#fff3e2"/>
  <ellipse cx="170" cy="178" rx="13" ry="16" fill="#2c2233"/><ellipse cx="230" cy="178" rx="13" ry="16" fill="#2c2233"/>
  <circle cx="175" cy="171" r="5" fill="#fff"/><circle cx="235" cy="171" r="5" fill="#fff"/>
  <path d="M192 196h16l-8 9Z" fill="#e8736f"/>
  <path d="M200 205q-2 12-15 10M200 205q2 12 15 10" stroke="#8a4a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse cx="146" cy="204" rx="12" ry="7" fill="#f7827a" opacity=".55"/><ellipse cx="254" cy="204" rx="12" ry="7" fill="#f7827a" opacity=".55"/>
  <path d="M160 206l-52-6M160 214l-50 8M240 206l52-6M240 214l50 8" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
  <path d="M136 136C150 82 205 56 250 76C285 92 296 120 298 150C280 128 268 122 254 122L264 138Z" fill="#cc2f3b"/>
  <path d="M128 146Q196 96 270 136Q278 152 262 156Q198 122 140 164Q124 162 128 146Z" fill="#fff"/>
  <circle cx="298" cy="156" r="17" fill="#fff"/>
  <path d="M136 232Q200 266 264 232L268 250Q200 288 132 250Z" fill="#2f7d5b"/>
  <path d="M230 258l22 52l-26 8l-14-54Z" fill="#2f7d5b"/><path d="M231 301l18-6M228 310l18-5" stroke="#eef6ff" stroke-width="3"/>
  <circle cx="200" cy="262" r="9" fill="#ffd25e"/><path d="M194 264h12" stroke="#8a5a14" stroke-width="2"/>
  <g transform="translate(86 318)">
    <rect width="50" height="40" rx="3" fill="#c93a47"/><rect x="21" width="8" height="40" fill="#ffd25e"/><rect x="-3" y="-8" width="56" height="11" rx="2" fill="#de4c58"/>
    <path d="M25-8q-22-18-14-2zM25-8q22-18 14-2z" fill="#ffd25e" stroke="#ffd25e" stroke-width="3"/>
  </g>
  <g transform="translate(276 330)">
    <rect width="38" height="30" rx="3" fill="#3f8fa8"/><rect x="16" width="6" height="30" fill="#fff"/><path d="M19 0q-16-14-10-1zM19 0q16-14 10-1z" fill="#fff" stroke="#fff" stroke-width="3"/>
  </g>
</svg>`;

export const scenes = { village, hanoi, cat };
