// Generates the original SVG artwork for the "Starlight Café" tutorial.
// Deterministic (seeded) so the output is reproducible.
import fs from 'node:fs';
import path from 'node:path';

const OUT = new URL('../templates/demo/images/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });

function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => Math.round(n * 10) / 10;
function starPath(cx, cy, R, r) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r : R;
    d += (i ? 'L' : 'M') + f(cx + Math.cos(a) * rad) + ' ' + f(cy + Math.sin(a) * rad);
  }
  return d + 'Z';
}
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n${body}\n</svg>\n`;

function stars(r, n, { x0 = 0, x1 = 1920, y0 = 0, y1 = 700, rMin = 0.8, rMax = 2.6, bright = 0.12 } = {}) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0);
    // more stars toward the top
    const y = y0 + Math.pow(r(), 1.4) * (y1 - y0);
    const rad = rMin + Math.pow(r(), 3) * (rMax - rMin);
    const op = 0.35 + r() * 0.65;
    out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rad)}" fill="#fff" opacity="${f(op * 100) / 100}"/>`;
    if (r() < bright) {
      // a sparkle: 4-point glint
      const s = 6 + r() * 10;
      out += `<path d="M${f(x)} ${f(y - s)}L${f(x + s * 0.18)} ${f(y - s * 0.18)}L${f(x + s)} ${f(y)}L${f(x + s * 0.18)} ${f(y + s * 0.18)}L${f(x)} ${f(y + s)}L${f(x - s * 0.18)} ${f(y + s * 0.18)}L${f(x - s)} ${f(y)}L${f(x - s * 0.18)} ${f(y - s * 0.18)}Z" fill="#fff6d8" opacity=".85"/>`;
    }
  }
  return `<g>${out}</g>`;
}

function bokeh(r, n, { x0, x1, y0, y1, colors, rMin = 10, rMax = 46, op = 0.18 }) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const c = colors[Math.floor(r() * colors.length)];
    out += `<circle cx="${f(x0 + r() * (x1 - x0))}" cy="${f(y0 + r() * (y1 - y0))}" r="${f(rMin + r() * (rMax - rMin))}" fill="${c}" opacity="${f((op * (0.4 + r() * 0.8)) * 100) / 100}"/>`;
  }
  return `<g filter="url(#soft)">${out}</g>`;
}

// window grid of a building
function windows(r, x, y, w, h, cols, rows, lit = 0.45) {
  let out = '';
  const cw = w / cols;
  const rh = h / rows;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      if (r() > lit) continue;
      const warm = r() < 0.7;
      out += `<rect x="${f(x + i * cw + cw * 0.22)}" y="${f(y + j * rh + rh * 0.2)}" width="${f(cw * 0.56)}" height="${f(rh * 0.5)}" rx="2" fill="${warm ? '#ffcf7a' : '#a9d8ff'}" opacity="${f((0.45 + r() * 0.5) * 100) / 100}"/>`;
    }
  return out;
}

const SOFT = '<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>';
const GLOW = '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>';

// ---------------------------------------------------------------- street at night
function street() {
  const r = rng(11);
  const skyline = [];
  // far skyline
  let x = -20;
  while (x < 1940) {
    const w = 70 + r() * 130;
    const h = 120 + r() * 240;
    skyline.push(`<rect x="${f(x)}" y="${f(760 - h)}" width="${f(w)}" height="${f(h + 10)}" fill="#22184a"/>` + windows(r, x, 760 - h, w, h, Math.max(2, Math.round(w / 34)), Math.max(3, Math.round(h / 40)), 0.32));
    x += w + 6 + r() * 14;
  }
  // nearer buildings on the left
  const near = [];
  x = -30;
  while (x < 980) {
    const w = 150 + r() * 160;
    const h = 260 + r() * 260;
    near.push(`<rect x="${f(x)}" y="${f(860 - h)}" width="${f(w)}" height="${f(h + 20)}" fill="#160f34"/>` + windows(r, x, 860 - h, w, h - 40, Math.round(w / 52), Math.round(h / 62), 0.38));
    x += w + 8;
  }
  const body = `
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#060a22"/><stop offset=".42" stop-color="#17134a"/><stop offset=".72" stop-color="#3e2668"/><stop offset="1" stop-color="#8c4a7c"/>
  </linearGradient>
  <radialGradient id="moonGlow"><stop offset="0" stop-color="#fff2cf" stop-opacity=".6"/><stop offset=".35" stop-color="#ffe2b0" stop-opacity=".18"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient>
  <radialGradient id="warm"><stop offset="0" stop-color="#ffcf80" stop-opacity=".9"/><stop offset=".5" stop-color="#ffab5c" stop-opacity=".35"/><stop offset="1" stop-color="#ff8a4a" stop-opacity="0"/></radialGradient>
  <linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0a3"/><stop offset="1" stop-color="#ff9e57"/></linearGradient>
  <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f1740"/><stop offset="1" stop-color="#0d0a1f"/></linearGradient>
  <mask id="crescent"><rect width="1920" height="1080" fill="#fff"/><circle cx="1512" cy="186" r="58" fill="#000"/></mask>
  ${SOFT}${GLOW}
</defs>
<rect width="1920" height="1080" fill="url(#sky)"/>
${stars(r, 220, { y1: 640 })}
<circle cx="1480" cy="210" r="230" fill="url(#moonGlow)"/>
<circle cx="1480" cy="210" r="70" fill="#fff4d6" mask="url(#crescent)"/>
<g opacity=".95">${skyline.join('')}</g>
<rect y="740" width="1920" height="60" fill="#8c4a7c" opacity=".18"/>
<g>${near.join('')}</g>
<!-- the café -->
<g>
  <rect x="1060" y="300" width="860" height="600" fill="#3b2242"/>
  <rect x="1060" y="300" width="860" height="22" fill="#2a1730"/>
  <rect x="1040" y="282" width="900" height="26" rx="6" fill="#52304f"/>
  <!-- sign -->
  <rect x="1250" y="338" width="480" height="96" rx="48" fill="#26142b" stroke="#ff8fb1" stroke-width="6"/>
  <path d="${starPath(1314, 388, 30, 13)}" fill="#ffd65c" filter="url(#soft)" opacity=".8"/>
  <path d="${starPath(1314, 388, 30, 13)}" fill="#ffd65c"/>
  <text x="1530" y="404" font-family="Georgia, 'Times New Roman', serif" font-size="52" font-style="italic" fill="#ffe3ec" text-anchor="middle">Starlight Café</text>
  <!-- awning -->
  <path d="M1080 470 L1900 470 L1930 560 L1050 560 Z" fill="#fff1e0"/>
  ${Array.from({ length: 11 }, (_, i) => `<path d="M${1080 + i * 74.5} 470 L${1117 + i * 74.5} 470 L${1117 + i * 77.6 - 34} 560 L${1050 + i * 80} 560 Z" fill="#ff8fb1"/>`).join('')}
  <path d="${Array.from({ length: 12 }, (_, i) => `M${1050 + i * 80} 560 q40 34 80 0`).join(' ')}" fill="none" stroke="#e46f95" stroke-width="6"/>
  <!-- big window -->
  <rect x="1110" y="600" width="520" height="250" rx="10" fill="url(#win)"/>
  <ellipse cx="1370" cy="740" rx="300" ry="160" fill="url(#warm)" opacity=".7"/>
  <rect x="1110" y="600" width="520" height="250" rx="10" fill="none" stroke="#f5e1c8" stroke-width="12"/>
  <path d="M1370 600 V850 M1110 720 H1630" stroke="#f5e1c8" stroke-width="8"/>
  <!-- silhouettes of cups on the sill -->
  <path d="M1170 850 h40 v-26 h-40 z M1250 850 h30 v-40 h-30 z M1520 850 h46 v-22 h-46z" fill="#6b3a3a" opacity=".55"/>
  <!-- door -->
  <rect x="1690" y="600" width="170" height="300" rx="80" fill="#ffcf8a"/>
  <rect x="1690" y="600" width="170" height="300" rx="80" fill="none" stroke="#2a1730" stroke-width="12"/>
  <rect x="1702" y="612" width="146" height="280" rx="70" fill="url(#win)" opacity=".85"/>
  <circle cx="1830" cy="760" r="8" fill="#2a1730"/>
  <ellipse cx="1600" cy="950" rx="430" ry="70" fill="url(#warm)" opacity=".55"/>
</g>
<!-- street lamp -->
<g>
  <circle cx="820" cy="430" r="160" fill="url(#warm)" opacity=".55"/>
  <rect x="812" y="440" width="16" height="470" fill="#120c26"/>
  <path d="M790 440 h60 l-12 -40 h-36 z" fill="#120c26"/>
  <circle cx="820" cy="425" r="18" fill="#fff0c8"/>
  <path d="M780 912 h80 v-14 h-80z" fill="#120c26"/>
</g>
<!-- ground -->
<rect y="880" width="1920" height="200" fill="url(#road)"/>
<rect y="880" width="1920" height="14" fill="#2b2050"/>
<path d="M0 990 H1920" stroke="#3a2c66" stroke-width="4" stroke-dasharray="70 60" opacity=".7"/>
<ellipse cx="820" cy="930" rx="200" ry="30" fill="url(#warm)" opacity=".5"/>
`;
  return svg(1920, 1080, body);
}

// ---------------------------------------------------------------- café interior
function cafe() {
  const r = rng(23);
  const winStars = stars(r, 60, { x0: 150, x1: 600, y0: 170, y1: 600, rMax: 2.2, bright: 0.08 });
  const lamps = [640, 960, 1280]
    .map(
      (x, i) => `
  <line x1="${x}" y1="0" x2="${x}" y2="${150 + i % 2 * 40}" stroke="#1d1220" stroke-width="5"/>
  <circle cx="${x}" cy="${215 + i % 2 * 40}" r="230" fill="url(#lamp)" opacity=".55"/>
  <path d="M${x - 70} ${190 + i % 2 * 40} q70 -80 140 0 z" fill="#2a1a2e"/>
  <path d="M${x - 70} ${190 + i % 2 * 40} h140" stroke="#ffcf80" stroke-width="5"/>
  <ellipse cx="${x}" cy="${196 + i % 2 * 40}" rx="40" ry="12" fill="#fff0c4"/>`
    )
    .join('');
  // shelf items
  let shelf = '';
  const sx = 1300;
  for (let row = 0; row < 2; row++) {
    const y = 330 + row * 150;
    shelf += `<rect x="${sx - 20}" y="${y}" width="560" height="16" rx="4" fill="#7a4a36"/>`;
    let x = sx;
    while (x < sx + 500) {
      const kind = Math.floor(r() * 3);
      const c = ['#ff8fb1', '#ffd28a', '#9ad1c7', '#c5a3ff', '#fff1e0'][Math.floor(r() * 5)];
      if (kind === 0) {
        // cup
        shelf += `<path d="M${x} ${y - 46} h48 l-6 46 h-36z" fill="${c}"/><path d="M${x + 48} ${y - 36} q20 6 0 22" fill="none" stroke="${c}" stroke-width="6"/>`;
        x += 76;
      } else if (kind === 1) {
        // jar
        shelf += `<rect x="${x}" y="${y - 78}" width="54" height="78" rx="12" fill="#ffffff" opacity=".18"/><rect x="${x + 6}" y="${y - 50}" width="42" height="46" rx="8" fill="${c}" opacity=".8"/><rect x="${x - 2}" y="${y - 86}" width="58" height="14" rx="4" fill="#7a4a36"/>`;
        x += 80;
      } else {
        // books
        for (let b = 0; b < 3; b++) shelf += `<rect x="${x + b * 18}" y="${y - 70 + b * 6}" width="16" height="${70 - b * 6}" rx="2" fill="${['#e46f95', '#6c8ae4', '#e0b25c'][b]}"/>`;
        x += 74;
      }
    }
  }
  const body = `
<defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1b33"/><stop offset=".6" stop-color="#4a2c44"/><stop offset="1" stop-color="#5b3546"/></linearGradient>
  <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0f2e"/><stop offset=".7" stop-color="#2a1d5a"/><stop offset="1" stop-color="#6b3a74"/></linearGradient>
  <radialGradient id="lamp"><stop offset="0" stop-color="#ffd890" stop-opacity=".95"/><stop offset=".4" stop-color="#ffb066" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a55" stop-opacity="0"/></radialGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2c26"/><stop offset="1" stop-color="#2a1814"/></linearGradient>
  <linearGradient id="counter" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5640"/><stop offset="1" stop-color="#5a3428"/></linearGradient>
  <pattern id="stripes" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="24" height="48" fill="#ffffff" opacity=".025"/></pattern>
  <clipPath id="arch"><path d="M150 720 V330 a225 225 0 0 1 450 0 V720 Z"/></clipPath>
  ${SOFT}${GLOW}
</defs>
<rect width="1920" height="1080" fill="url(#wall)"/>
<rect width="1920" height="780" fill="url(#stripes)"/>
<!-- window with the night sky -->
<g clip-path="url(#arch)">
  <rect x="150" y="100" width="450" height="620" fill="url(#night)"/>
  ${winStars}
  <circle cx="470" cy="260" r="46" fill="#fff4d6"/>
  <circle cx="490" cy="248" r="44" fill="#16123c"/>
  <path d="M150 640 q60 -40 120 -10 t140 -20 t190 30 V720 H150Z" fill="#1a1238"/>
</g>
<path d="M150 720 V330 a225 225 0 0 1 450 0 V720 Z" fill="none" stroke="#f3e2cc" stroke-width="18"/>
<path d="M375 105 V720 M150 470 H600" stroke="#f3e2cc" stroke-width="10"/>
<rect x="120" y="712" width="510" height="26" rx="8" fill="#f3e2cc"/>
<!-- little plant on the sill -->
<g>
  <path d="M240 712 h70 l-10 -56 h-50z" fill="#d9825b"/>
  <ellipse cx="262" cy="640" rx="16" ry="38" transform="rotate(-25 262 640)" fill="#4f9a6e"/>
  <ellipse cx="290" cy="632" rx="16" ry="42" transform="rotate(18 290 632)" fill="#3f8a63"/>
  <ellipse cx="276" cy="622" rx="13" ry="40" fill="#5fb07f"/>
</g>
${lamps}
<!-- chalkboard menu -->
<g>
  <rect x="760" y="300" width="400" height="300" rx="16" fill="#1f2a28" stroke="#7a4a36" stroke-width="14"/>
  <text x="960" y="370" font-family="'Comic Sans MS', 'Segoe Print', cursive" font-size="44" fill="#f4efe6" text-anchor="middle" opacity=".9">Today</text>
  <path d="M810 410 h300 M810 460 h240 M810 510 h270 M810 560 h200" stroke="#f4efe6" stroke-width="5" stroke-linecap="round" opacity=".45" stroke-dasharray="1 14 60 10"/>
  <path d="M1090 520 l8 -22 8 22 23 0 -19 14 8 22 -20 -14 -20 14 8 -22 -19 -14z" fill="#ffd65c" opacity=".9"/>
</g>
<!-- shelves -->
${shelf}
<!-- lower wall -->
<rect y="780" width="1920" height="130" fill="#2c1b2c"/>
${Array.from({ length: 12 }, (_, i) => `<rect x="${30 + i * 160}" y="800" width="130" height="90" rx="8" fill="none" stroke="#3d2639" stroke-width="5"/>`).join('')}
<!-- counter (right) -->
<g>
  <rect x="1180" y="640" width="760" height="40" rx="10" fill="#a8704f"/>
  <rect x="1200" y="680" width="740" height="240" fill="url(#counter)"/>
  <path d="${Array.from({ length: 7 }, (_, i) => `M${1240 + i * 100} 700 v200`).join(' ')}" stroke="#4a2a20" stroke-width="4" opacity=".5"/>
  <!-- espresso machine -->
  <rect x="1560" y="520" width="200" height="120" rx="18" fill="#c9ced8"/>
  <rect x="1580" y="540" width="160" height="40" rx="8" fill="#8e95a3"/>
  <circle cx="1610" cy="610" r="12" fill="#ff8fb1"/><circle cx="1650" cy="610" r="12" fill="#ffd65c"/>
  <rect x="1690" y="600" width="40" height="40" rx="6" fill="#5b6270"/>
  <path d="M1708 520 q-12 -30 6 -50 q14 -18 0 -40" fill="none" stroke="#ffffff" stroke-width="6" opacity=".35" stroke-linecap="round"/>
  <!-- cake stand -->
  <path d="M1300 640 h140 l-20 -12 h-100z" fill="#f3e2cc"/>
  <path d="M1320 628 q50 -70 100 0z" fill="#ffffff" opacity=".25"/>
  <path d="M1336 628 h68 v-30 q-34 -16 -68 0z" fill="#ffb7cb"/>
  <path d="M1336 598 q34 -16 68 0" fill="none" stroke="#fff" stroke-width="5"/>
</g>
<!-- floor -->
<rect y="910" width="1920" height="170" fill="url(#floor)"/>
<path d="${Array.from({ length: 16 }, (_, i) => `M${i * 128 - 40} 910 L${i * 150 - 200} 1080`).join(' ')}" stroke="#2a1612" stroke-width="3" opacity=".6"/>
<!-- big plant (left corner) -->
<g>
  <path d="M40 1080 l20 -150 h120 l20 150z" fill="#c8704e"/>
  <rect x="50" y="920" width="140" height="24" rx="6" fill="#a95a3e"/>
  ${[[-50, 120, 90], [-20, 150, 110], [10, 140, 100], [40, 120, 90], [-35, 95, 70], [28, 100, 75]].map(([rot, len, w], i) => `<ellipse cx="120" cy="${920 - len * 0.55}" rx="${w * 0.42}" ry="${len * 0.55}" transform="rotate(${rot} 120 920)" fill="${['#2f6b4f', '#3f8a63', '#4f9a6e', '#3a7d59', '#5fb07f', '#2f6b4f'][i]}"/>`).join('')}
</g>
${bokeh(r, 26, { x0: 0, x1: 1920, y0: 60, y1: 760, colors: ['#ffcf80', '#ff8fb1', '#fff1c4'], op: 0.16 })}
`;
  return svg(1920, 1080, body);
}

// ---------------------------------------------------------------- rooftop at night
function rooftop(withCg = false) {
  const r = rng(withCg ? 77 : 41);
  const lights = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const x = 40 + t * 1840;
    const y = 520 + Math.sin(t * Math.PI * 2) * 30 + Math.sin(t * Math.PI) * 70;
    const c = ['#ffd65c', '#ff8fb1', '#9ad1ff', '#fff1c4'][i % 4];
    lights.push(`<circle cx="${f(x)}" cy="${f(y)}" r="22" fill="${c}" opacity=".35" filter="url(#soft)"/><circle cx="${f(x)}" cy="${f(y)}" r="8" fill="${c}"/>`);
  }
  const wire = Array.from({ length: 27 }, (_, i) => {
    const t = i / 26;
    return `${i ? 'L' : 'M'}${f(40 + t * 1840)} ${f(514 + Math.sin(t * Math.PI * 2) * 30 + Math.sin(t * Math.PI) * 70)}`;
  }).join(' ');
  let meteors = '';
  if (withCg) {
    for (let i = 0; i < 26; i++) {
      const x = 200 + r() * 1700;
      const y = 40 + r() * 420;
      const len = 120 + r() * 260;
      const ang = (200 + r() * 18) * (Math.PI / 180);
      const x2 = x + Math.cos(ang) * len;
      const y2 = y - Math.sin(ang) * len * -1;
      meteors += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x2)}" y2="${f(y2)}" stroke="url(#meteor)" stroke-width="${f(2 + r() * 3)}" stroke-linecap="round" opacity="${f((0.5 + r() * 0.5) * 100) / 100}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(2.5 + r() * 2)}" fill="#fffbe8"/>`;
    }
  }
  const figures = withCg
    ? `
<!-- two friends and a little star, watching -->
<g>
  <ellipse cx="960" cy="760" rx="120" ry="70" fill="#ffd65c" opacity=".25" filter="url(#glow)"/>
  <path d="M842 820 q-6 -70 30 -92 q-8 -40 22 -50 q34 -8 42 26 q6 30 -18 44 q34 26 30 72z" fill="#0d0a22"/>
  <path d="M1040 820 q-4 -62 30 -86 q-12 -46 22 -56 q36 -6 40 30 q2 30 -22 42 q30 24 28 70z" fill="#0d0a22"/>
  <path d="M960 742 l9 -24 9 24 25 1 -20 15 7 24 -21 -14 -21 14 7 -24 -20 -15z" fill="#ffe680"/>
</g>`
    : '';
  const body = `
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050820"/><stop offset=".55" stop-color="#14124a"/><stop offset=".85" stop-color="#3c2470"/><stop offset="1" stop-color="#7d3f7e"/></linearGradient>
  <radialGradient id="milky" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d9c9ff" stop-opacity=".32"/><stop offset=".6" stop-color="#8f7ad9" stop-opacity=".1"/><stop offset="1" stop-color="#8f7ad9" stop-opacity="0"/></radialGradient>
  <linearGradient id="meteor" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffbe8" stop-opacity="0"/><stop offset="1" stop-color="#fffbe8"/></linearGradient>
  <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1336"/><stop offset="1" stop-color="#0a0718"/></linearGradient>
  ${SOFT}${GLOW}
</defs>
<rect width="1920" height="1080" fill="url(#sky)"/>
<ellipse cx="980" cy="330" rx="1100" ry="150" transform="rotate(-18 980 330)" fill="url(#milky)"/>
<ellipse cx="900" cy="300" rx="700" ry="70" transform="rotate(-18 900 300)" fill="#efe6ff" opacity=".07" filter="url(#glow)"/>
${stars(r, 420, { y1: 760, rMax: 2.4, bright: 0.06 })}
${meteors}
<!-- city glow + far skyline -->
<rect y="700" width="1920" height="160" fill="#c46a8e" opacity=".12"/>
<path d="M0 820 ${Array.from({ length: 40 }, (_, i) => `H${i * 50} V${f(820 - (40 + r() * 110))} `).join('')}H1920 V880 H0Z" fill="#160f33"/>
<!-- string lights -->
<path d="${wire}" fill="none" stroke="#0d0a1f" stroke-width="3"/>
${lights.join('')}
<!-- railing + roof -->
<rect y="840" width="1920" height="240" fill="url(#roof)"/>
<rect y="830" width="1920" height="16" fill="#2a2050"/>
<path d="${Array.from({ length: 33 }, (_, i) => `M${i * 60 + 10} 846 V790`).join(' ')}" stroke="#2a2050" stroke-width="8"/>
<rect y="780" width="1920" height="14" rx="6" fill="#33285e"/>
${figures}
<!-- potted plants silhouettes -->
<path d="M120 1080 l14 -110 h90 l14 110z M1700 1080 l16 -130 h100 l16 130z" fill="#0b0819"/>
<path d="M170 980 q-60 -90 -20 -170 q20 80 30 150 q20 -100 70 -130 q-20 80 -50 150z M1765 960 q-50 -100 0 -190 q10 90 10 160 q30 -110 80 -130 q-30 90 -70 160z" fill="#0b0819"/>
`;
  return svg(1920, 1080, body);
}

// ---------------------------------------------------------------- Mika (barista)
function mika(expr) {
  // canvas 760 x 1040, anchored bottom-center by the engine
  const SK = '#ffe3d3', SKS = '#f3c4b0', HAIR = '#4a3560', HAIRD = '#33244a', HAIRL = '#7c5c98';
  const OUT = '#3a2440';
  const eyes = {
    neutral: () => eyePair(1, 0),
    happy: () => `<path d="M298 322 q28 -30 56 0" fill="none" stroke="${OUT}" stroke-width="9" stroke-linecap="round"/><path d="M408 322 q28 -30 56 0" fill="none" stroke="${OUT}" stroke-width="9" stroke-linecap="round"/>`,
    surprised: () => eyePair(1.18, -6, true),
    sad: () => eyePair(0.9, 8, false, true),
  }[expr]();
  const brows = {
    neutral: `<path d="M292 262 q34 -16 66 -2" fill="none" stroke="${HAIRD}" stroke-width="8" stroke-linecap="round"/><path d="M404 260 q32 -14 66 2" fill="none" stroke="${HAIRD}" stroke-width="8" stroke-linecap="round"/>`,
    happy: `<path d="M292 256 q34 -20 66 -4" fill="none" stroke="${HAIRD}" stroke-width="8" stroke-linecap="round"/><path d="M404 252 q32 -16 66 4" fill="none" stroke="${HAIRD}" stroke-width="8" stroke-linecap="round"/>`,
    surprised: `<path d="M292 238 q34 -24 66 -6" fill="none" stroke="${HAIRD}" stroke-width="8" stroke-linecap="round"/><path d="M404 232 q32 -18 66 6" fill="none" stroke="${HAIRD}" stroke-width="8" stroke-linecap="round"/>`,
    sad: `<path d="M294 254 q34 2 64 -18" fill="none" stroke="${HAIRD}" stroke-width="8" stroke-linecap="round"/><path d="M404 236 q30 20 64 18" fill="none" stroke="${HAIRD}" stroke-width="8" stroke-linecap="round"/>`,
  }[expr];
  const mouth = {
    neutral: `<path d="M356 398 q24 18 48 0" fill="none" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>`,
    happy: `<path d="M346 390 q34 0 68 0 q-4 44 -34 44 q-30 0 -34 -44z" fill="#8a2e45"/><path d="M356 418 q24 -12 48 0 q-8 16 -24 16 q-16 0 -24 -16z" fill="#ff7a92"/><path d="M346 390 h68" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>`,
    surprised: `<ellipse cx="380" cy="410" rx="17" ry="22" fill="#8a2e45"/><ellipse cx="380" cy="418" rx="10" ry="10" fill="#ff7a92"/>`,
    sad: `<path d="M358 414 q22 -16 44 0" fill="none" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>`,
  }[expr];
  const extra = expr === 'sad' ? `<path d="M468 352 q10 22 0 34 q-12 -12 0 -34z" fill="#9fd8ff" opacity=".9"/>` : expr === 'happy' ? `<path d="${starPath(214, 236, 20, 8)}" fill="#ffd65c"/><path d="${starPath(186, 290, 11, 4.5)}" fill="#fff1a6"/>` : '';

  function eyePair(scale, dy, small = false, droop = false) {
    const one = (cx) => {
      const ry = 38 * scale, rx = 30 * scale;
      const cy = 326 + dy;
      const pupil = small ? 9 : 15;
      return `
      <ellipse cx="${cx}" cy="${cy}" rx="${f(rx + 6)}" ry="${f(ry + 6)}" fill="#ffffff"/>
      <ellipse cx="${cx}" cy="${cy + 2}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#iris)"/>
      <ellipse cx="${cx}" cy="${cy + 6}" rx="${pupil}" ry="${pupil + 4}" fill="#22163f"/>
      <ellipse cx="${cx - 10}" cy="${cy - 12}" rx="10" ry="12" fill="#fff"/>
      <circle cx="${cx + 12}" cy="${cy + 16}" r="5" fill="#fff" opacity=".85"/>
      <path d="M${cx - rx - 10} ${cy - ry + (droop ? 14 : 2)} q${rx + 10} ${droop ? -18 : -26} ${2 * rx + 20} ${droop ? 6 : 0}" fill="none" stroke="${OUT}" stroke-width="9" stroke-linecap="round"/>`;
    };
    return one(326) + one(436);
  }

  const body = `
<defs>
  <linearGradient id="iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e2a78"/><stop offset=".6" stop-color="#7b5cc4"/><stop offset="1" stop-color="#b79cf0"/></linearGradient>
  <linearGradient id="hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${HAIRL}"/><stop offset=".35" stop-color="${HAIR}"/><stop offset="1" stop-color="${HAIRD}"/></linearGradient>
  <linearGradient id="apron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9dbc"/><stop offset="1" stop-color="#ef7aa0"/></linearGradient>
  <linearGradient id="shirt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#efe2d3"/><stop offset=".5" stop-color="#fff6ea"/><stop offset="1" stop-color="#efe2d3"/></linearGradient>
</defs>
<!-- back hair -->
<path d="M190 300 q-10 -220 190 -230 q200 10 190 230 q14 180 40 330 q-90 40 -150 -10 l-80 0 l-80 0 q-60 50 -150 10 q26 -150 40 -330z" fill="url(#hair)" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
<!-- body -->
<path d="M180 1040 q-10 -330 60 -440 q60 -70 140 -76 q80 6 140 76 q70 110 60 440z" fill="url(#shirt)" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
<!-- sleeves/arms -->
<path d="M240 600 q-80 120 -70 300 q10 60 60 70 q20 -150 60 -260z" fill="url(#shirt)" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
<path d="M520 600 q80 120 70 300 q-10 60 -60 70 q-20 -150 -60 -260z" fill="url(#shirt)" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
<!-- apron -->
<path d="M250 640 q130 -40 260 0 l30 400 h-320z" fill="url(#apron)" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
<path d="M268 640 l-30 -110 M492 640 l30 -110" stroke="#ef7aa0" stroke-width="22" stroke-linecap="round"/>
<rect x="300" y="820" width="160" height="110" rx="22" fill="#ff8fb1" stroke="#e0648d" stroke-width="5"/>
<path d="M380 846 l9 -24 9 24 25 1 -20 15 7 24 -21 -14 -21 14 7 -24 -20 -15z" fill="#ffd65c"/>
<!-- collar -->
<path d="M320 540 l60 50 l60 -50 l-14 -26 l-46 38 l-46 -38z" fill="#ffffff" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
<path d="M366 586 l14 -10 14 10 -14 22z" fill="#ff6fa8"/>
<!-- hands holding a mug -->
<g>
  <rect x="318" y="700" width="124" height="110" rx="20" fill="#fffaf2" stroke="${OUT}" stroke-width="4" stroke-opacity=".6"/>
  <path d="M442 724 q40 6 30 40 q-8 26 -30 22" fill="none" stroke="#fffaf2" stroke-width="16"/>
  <path d="M442 724 q40 6 30 40 q-8 26 -30 22" fill="none" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
  <path d="M380 768 c-14 -16 -34 -2 -20 14 l20 18 l20 -18 c14 -16 -6 -30 -20 -14z" fill="#ff8fb1"/>
  <ellipse cx="300" cy="760" rx="38" ry="30" fill="${SK}" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
  <ellipse cx="462" cy="792" rx="34" ry="28" fill="${SK}" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
  <path d="M356 690 q-14 -30 4 -50 q16 -18 2 -44 M404 690 q-14 -30 4 -50 q16 -18 2 -44" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity=".55"/>
</g>
<!-- neck -->
<path d="M350 440 h60 v90 q-30 24 -60 0z" fill="${SKS}"/>
<!-- head -->
<ellipse cx="380" cy="310" rx="150" ry="168" fill="${SK}" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
<ellipse cx="300" cy="380" rx="34" ry="18" fill="#ff9fb0" opacity=".55"/>
<ellipse cx="460" cy="380" rx="34" ry="18" fill="#ff9fb0" opacity=".55"/>
${eyes}
${brows}
<path d="M378 352 q6 10 -2 14" fill="none" stroke="${SKS}" stroke-width="5" stroke-linecap="round"/>
${mouth}
<!-- bangs -->
<path d="M226 300 q-10 -170 154 -176 q170 4 156 176 q-30 -60 -40 -110 q-20 50 -70 70 q10 -40 0 -70 q-40 60 -110 70 q24 -30 26 -64 q-40 40 -116 104z" fill="url(#hair)" stroke="${OUT}" stroke-width="4" stroke-opacity=".5"/>
<path d="M300 170 q40 -26 100 -20" fill="none" stroke="#a88cc4" stroke-width="10" stroke-linecap="round" opacity=".7"/>
<!-- hair clip (a star) -->
<path d="M512 196 l11 -30 11 30 31 1 -25 19 9 30 -26 -18 -26 18 9 -30 -25 -19z" fill="#ffd65c" stroke="${OUT}" stroke-width="3" stroke-opacity=".6"/>
${extra}
`;
  return svg(760, 1040, body);
}

// ---------------------------------------------------------------- Pip (a fallen star)
function pip() {
  const star = starPath;
  const body = `
<defs>
  <radialGradient id="halo"><stop offset="0" stop-color="#fff3a6" stop-opacity=".8"/><stop offset=".55" stop-color="#ffd65c" stop-opacity=".25"/><stop offset="1" stop-color="#ffd65c" stop-opacity="0"/></radialGradient>
  <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6b8"/><stop offset="1" stop-color="#ffc63c"/></linearGradient>
</defs>
<circle cx="160" cy="160" r="158" fill="url(#halo)"/>
<path d="${star(160, 168, 118, 56)}" fill="url(#body)" stroke="#e8a826" stroke-width="10" stroke-linejoin="round"/>
<ellipse cx="136" cy="168" rx="11" ry="15" fill="#3a2440"/>
<ellipse cx="184" cy="168" rx="11" ry="15" fill="#3a2440"/>
<circle cx="132" cy="162" r="4" fill="#fff"/><circle cx="180" cy="162" r="4" fill="#fff"/>
<path d="M148 192 q12 12 24 0" fill="none" stroke="#3a2440" stroke-width="6" stroke-linecap="round"/>
<ellipse cx="114" cy="190" rx="13" ry="7" fill="#ff9fb0" opacity=".7"/>
<ellipse cx="206" cy="190" rx="13" ry="7" fill="#ff9fb0" opacity=".7"/>
<path d="M120 96 q20 -14 40 -10" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity=".7"/>
`;
  return svg(320, 320, body);
}

// ---------------------------------------------------------------- star cookie (an item to find)
function cookie() {
  const body = `
<defs><radialGradient id="g"><stop offset="0" stop-color="#e7a95e"/><stop offset="1" stop-color="#b8743a"/></radialGradient></defs>
<path d="M100 14 L124 70 L186 74 L138 114 L154 176 L100 142 L46 176 L62 114 L14 74 L76 70 Z" fill="url(#g)" stroke="#8a4f22" stroke-width="7" stroke-linejoin="round"/>
<path d="M100 40 L116 78 L156 81 L125 106 L135 146 L100 124 L65 146 L75 106 L44 81 L84 78 Z" fill="#fff4f8" opacity=".9"/>
<circle cx="88" cy="96" r="6" fill="#ff8fb1"/><circle cx="114" cy="110" r="6" fill="#9ad1ff"/><circle cx="100" cy="76" r="5" fill="#ffd65c"/><circle cx="96" cy="124" r="5" fill="#c5a3ff"/>
`;
  return svg(200, 190, body);
}

const files = {
  'street_night.svg': street(),
  'cafe.svg': cafe(),
  'rooftop.svg': rooftop(false),
  'cg_starlight.svg': rooftop(true),
  'mika_neutral.svg': mika('neutral'),
  'mika_happy.svg': mika('happy'),
  'mika_surprised.svg': mika('surprised'),
  'mika_sad.svg': mika('sad'),
  'pip.svg': pip(),
  'star_cookie.svg': cookie(),
};
for (const [name, text] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, name), text);
  console.log(name.padEnd(20), (text.length / 1024).toFixed(1) + ' KB');
}
