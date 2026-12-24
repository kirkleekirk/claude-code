// =====================================================================================
// CARS — nine body styles of the sixties to the nineties, each built from its real proportions: a side curve, a plan curve and a section,
// with cut-out wheel arches, curved glass, seats, bumpers, lamps and Oregon plates. Drawn as instances in three levels of detail.
// Car space: +z is the nose, x across, y up, the tyres touch y = 0. "u" runs from the nose (0) to the tail (L).
// =====================================================================================
const CARK = {
  // the square full-size sedan of the eighties: flat hood, upright grille, chrome bumpers
  square: { L: 5.2, W: 1.92, sill: 0.27, uF: 0.93, uR: 3.86, wr: 0.338, ra: 0.405, aF: 1, aR: 0.9, maxY: 0.62, tuck: 0.05, lean: 0.04, rs: 0.04, top: [[0, 0.87], [0.3, 0.905], [1.0, 0.94], [1.75, 0.968], [3.9, 0.978], [4.6, 0.972], [5.0, 0.955], [5.2, 0.94]],
    lipF: 0.03, lipR: 0.04, crF: 0.055, crR: 0.07, pf: 0.035, af: 0.9, pr: 0.04, ar: 0.9, bowF: 0.04, bowR: 0.03, slF: 0.04, slR: 0.03, crown: 0.032, panel: 0.008, gb: 0.8, gr: 0.655, cA: 1.66, bA: [0.15, 0.08], rA: 2.27, rC: 3.5, cC: 3.92, bC: [0.12, 0.05],
    roof: [[2.2, 1.372], [2.6, 1.392], [3.2, 1.392], [3.6, 1.37]], drop: 0.045, pA: 0.05, win: [[null, null, 2.8, 2.79], [2.885, 2.875, 3.47, 3.4]], doors: [1.93, 2.842, 3.66], yT: 0.56, face: 'square', bump: 'chrome', wheel: 1, seats: 2, trim: 'chrome', rowsDoor: 2 },
  // the rounded front-drive sedan of the early nineties
  round: { L: 4.72, W: 1.8, sill: 0.25, uF: 0.92, uR: 3.6, wr: 0.318, ra: 0.38, aF: 1, aR: 0.96, maxY: 0.6, tuck: 0.075, lean: 0.075, rs: 0.075, top: [[0, 0.7], [0.12, 0.75], [0.5, 0.815], [1.0, 0.885], [1.5, 0.945], [2.5, 0.955], [3.7, 0.97], [4.3, 0.965], [4.6, 0.945], [4.72, 0.92]],
    lipF: 0.07, lipR: 0.07, crF: 0.13, crR: 0.13, pf: 0.09, af: 1.0, pr: 0.07, ar: 1.0, bowF: 0.12, bowR: 0.07, slF: 0.16, slR: 0.06, crown: 0.045, panel: 0.004, gb: 0.755, gr: 0.6, cA: 1.3, bA: [0.2, 0.12], rA: 2.05, rC: 3.12, cC: 3.86, bC: [0.18, 0.09],
    roof: [[2.0, 1.335], [2.4, 1.365], [2.9, 1.36], [3.2, 1.325]], drop: 0.05, pA: 0.045, win: [[null, null, 2.52, 2.5], [2.595, 2.575, 3.19, 3.1], [3.235, 3.13, 3.5, 3.2]], doors: [1.68, 2.555, 3.32], yT: 0.52, face: 'round', bump: 'paint', wheel: 2, seats: 2, trim: 'black' },
  // the family wagon, some of them with the wood
  wagon: { L: 5.24, W: 1.92, sill: 0.27, uF: 0.93, uR: 3.86, wr: 0.338, ra: 0.405, aF: 1, aR: 0.92, maxY: 0.62, tuck: 0.05, lean: 0.04, rs: 0.04, top: [[0, 0.87], [0.3, 0.905], [1.0, 0.94], [1.75, 0.968], [3.9, 0.98], [5.24, 0.985]],
    lipF: 0.03, lipR: 0.02, crF: 0.055, crR: 0.06, pf: 0.035, af: 0.9, pr: 0.03, ar: 0.8, bowF: 0.04, bowR: 0.03, slF: 0.04, slR: 0.02, crown: 0.032, panel: 0.008, gb: 0.8, gr: 0.67, cA: 1.66, bA: [0.15, 0.08], rA: 2.27, rC: 4.88, cC: 5.13, bC: [0.05, 0.04],
    roof: [[2.2, 1.375], [2.6, 1.4], [4.2, 1.41], [4.9, 1.385]], drop: 0.045, pA: 0.05, win: [[null, null, 2.8, 2.79], [2.885, 2.875, 3.56, 3.55], [3.65, 3.64, 4.86, 4.76]], doors: [1.93, 2.842, 3.6], yT: 0.56, face: 'square', bump: 'chrome', wheel: 1, seats: 2, trim: 'chrome', rack: true, back: 'wagon' },
  // the small hatchback
  hatch: { L: 3.96, W: 1.66, sill: 0.24, uF: 0.78, uR: 3.2, wr: 0.295, ra: 0.35, aF: 1, aR: 0.98, maxY: 0.57, tuck: 0.06, lean: 0.06, rs: 0.05, top: [[0, 0.74], [0.1, 0.77], [0.5, 0.82], [1.0, 0.885], [1.3, 0.905], [2.5, 0.915], [3.4, 0.925], [3.8, 0.915], [3.96, 0.9]],
    lipF: 0.045, lipR: 0.04, crF: 0.08, crR: 0.08, pf: 0.06, af: 0.8, pr: 0.05, ar: 0.8, bowF: 0.06, bowR: 0.045, slF: 0.09, slR: 0.05, crown: 0.034, panel: 0.004, gb: 0.7, gr: 0.572, cA: 1.02, bA: [0.15, 0.08], rA: 1.66, rC: 3.04, cC: 3.7, bC: [0.12, 0.06],
    roof: [[1.6, 1.315], [2.0, 1.345], [2.6, 1.34], [3.1, 1.305]], drop: 0.045, pA: 0.045, win: [[null, null, 2.42, 2.38], [2.5, 2.46, 3.2, 2.98]], doors: [1.38, 2.46], yT: 0.5, face: 'hatch', bump: 'grey', wheel: 2, seats: 2, trim: 'black' },
  // the boxy four-by-four
  suv: { L: 4.14, W: 1.78, sill: 0.36, uF: 0.74, uR: 3.3, wr: 0.352, ra: 0.43, aF: 1, aR: 1, maxY: 0.7, tuck: 0.03, lean: 0.03, rs: 0.035, top: [[0, 0.99], [0.2, 1.01], [1.3, 1.035], [4.14, 1.045]],
    lipF: 0.03, lipR: 0.02, crF: 0.04, crR: 0.05, pf: 0.025, af: 0.7, pr: 0.02, ar: 0.6, bowF: 0.03, bowR: 0.02, slF: 0.02, slR: 0.02, crown: 0.026, panel: 0.008, gb: 0.785, gr: 0.69, cA: 1.2, bA: [0.1, 0.06], rA: 1.62, rC: 3.94, cC: 4.08, bC: [0.03, 0.03],
    roof: [[1.55, 1.572], [2.0, 1.602], [3.4, 1.605], [4.0, 1.58]], drop: 0.045, pA: 0.055, win: [[null, null, 2.2, 2.19], [2.285, 2.275, 2.98, 2.97], [3.07, 3.06, 3.86, 3.82]], doors: [1.42, 2.242, 3.0], yT: 0.6, face: 'suv', bump: 'black', wheel: 2, seats: 2, trim: 'black', rack: true, flare: true, back: 'suv' },
  // the minivan
  van: { L: 4.4, W: 1.82, sill: 0.28, uF: 0.84, uR: 3.66, wr: 0.318, ra: 0.385, aF: 1, aR: 0.94, maxY: 0.64, tuck: 0.045, lean: 0.045, rs: 0.045, top: [[0, 0.82], [0.2, 0.87], [0.95, 0.965], [2.0, 0.975], [4.4, 0.985]],
    lipF: 0.05, lipR: 0.02, crF: 0.07, crR: 0.07, pf: 0.05, af: 0.8, pr: 0.03, ar: 0.7, bowF: 0.06, bowR: 0.03, slF: 0.09, slR: 0.03, crown: 0.035, panel: 0.006, gb: 0.8, gr: 0.7, cA: 0.92, bA: [0.18, 0.1], rA: 1.66, rC: 4.13, cC: 4.32, bC: [0.05, 0.04],
    roof: [[1.6, 1.565], [2.1, 1.605], [3.6, 1.61], [4.2, 1.58]], drop: 0.05, pA: 0.055, win: [[null, null, 2.12, 2.1], [2.215, 2.195, 3.06, 3.05], [3.15, 3.14, 4.04, 3.98]], doors: [1.33, 2.165, 3.1], yT: 0.56, face: 'van', bump: 'paint', wheel: 1, seats: 3, trim: 'black', back: 'wagon' },
  // the working pickup
  pickup: { L: 5.2, W: 1.96, sill: 0.43, uF: 0.86, uR: 3.94, wr: 0.362, ra: 0.445, aF: 1, aR: 0.96, maxY: 0.78, tuck: 0.035, lean: 0.03, rs: 0.04, top: [[0, 1.035], [0.2, 1.055], [1.3, 1.095], [2.9, 1.1], [5.2, 1.1]],
    lipF: 0.03, lipR: 0.012, crF: 0.045, crR: 0.05, pf: 0.03, af: 0.7, pr: 0.01, ar: 0.5, bowF: 0.03, bowR: 0, slF: 0.02, slR: 0, crown: 0.03, panel: 0.01, gb: 0.83, gr: 0.725, cA: 1.2, bA: [0.12, 0.06], rA: 1.64, rC: 2.66, cC: 2.8, bC: [0.02, 0.02],
    roof: [[1.55, 1.69], [1.9, 1.725], [2.4, 1.725], [2.7, 1.7]], drop: 0.05, pA: 0.055, win: [[null, null, 2.58, 2.56]], doors: [1.4, 2.62], yT: 0.74, face: 'pickup', bump: 'chrome', wheel: 0, seats: 1, trim: 'chrome', bed: [2.96, 0.72], bgM: [0.8, 0.14, 0.88] },
  // the Deacon: a black four-door hardtop from 1967
  deacon: { L: 5.3, W: 2.0, sill: 0.25, uF: 0.96, uR: 3.96, wr: 0.345, ra: 0.41, aF: 0.98, aR: 0.86, maxY: 0.6, tuck: 0.075, lean: 0.05, rs: 0.045, top: [[0, 0.845], [0.15, 0.88], [0.9, 0.905], [1.8, 0.94], [2.7, 0.925], [3.3, 0.945], [3.9, 0.982], [4.6, 0.955], [5.15, 0.905], [5.3, 0.885]], hip: [[0, 0], [2.7, -0.012], [3.9, 0.018], [5.3, 0]],
    lipF: 0.03, lipR: 0.045, crF: 0.05, crR: 0.07, pf: 0.03, af: 0.9, pr: 0.06, ar: 1.2, bowF: 0.03, bowR: 0.05, slF: -0.06, slR: 0.02, crown: 0.038, panel: 0.01, gb: 0.8, gr: 0.625, cA: 1.78, bA: [0.21, 0.13], rA: 2.42, rC: 3.3, cC: 4.24, bC: [0.24, 0.12],
    roof: [[2.35, 1.315], [2.75, 1.34], [3.1, 1.33], [3.4, 1.29]], drop: 0.05, pA: 0.035, win: [[null, null, 2.92, 2.93], [2.932, 2.942, 3.6, 3.28]], doors: [2.06, 2.925, 3.72], yT: 0.55, face: 'deacon', bump: 'big', wheel: 3, seats: 2, trim: 'chrome' },
};
CARK.cruiser = Object.assign({}, CARK.square, { wheel: 0, cruiser: true });
// quality of each level: corner steps, arch steps, longest column gap, rows below/above the trim line, shoulder steps, columns across hood and roof
const CARQ = [
  { nc: 4, na: 14, gap: 0.24, lo: [0, 0.18, 0.5, 1], hi: [0.22, 0.45, 0.7, 0.9, 1], sh: 4, hs: [0, 0.2, 0.38, 0.44, 0.5, 0.56, 0.72, 0.86, 0.95, 1], hu: 8, rv: [0, 0.3, 0.58, 0.8, 0.9, 0.96, 1], ru: 6, wv: 5, ww: 5, det: 2 },
  { nc: 2, na: 8, gap: 0.6, lo: [0, 0.5, 1], hi: [0.5, 1], sh: 2, hs: [0, 0.45, 0.85, 1], hu: 3, rv: [0, 0.6, 0.9, 1], ru: 2, wv: 2, ww: 2, det: 1 },
  { nc: 1, na: 4, gap: 1.3, lo: [0, 1], hi: [1], sh: 1, hs: [0, 0.8, 1], hu: 1, rv: [0, 0.85, 1], ru: 1, wv: 1, ww: 1, det: 0 },
];
const arcDrop = (d, r) => (d >= r || r <= 0 ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - Math.max(0, d)) * (r - Math.max(0, d)))));
function crv(A) { // a smooth curve through points, with no overshoot
  const n = A.length, sl = (k) => { if (k <= 0) return (A[1][1] - A[0][1]) / (A[1][0] - A[0][0]); if (k >= n - 1) return (A[n - 1][1] - A[n - 2][1]) / (A[n - 1][0] - A[n - 2][0]); const a = (A[k][1] - A[k - 1][1]) / (A[k][0] - A[k - 1][0]), b = (A[k + 1][1] - A[k][1]) / (A[k + 1][0] - A[k][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, M = A.map((_, k) => sl(k));
  return (u) => { if (u <= A[0][0]) return A[0][1]; if (u >= A[n - 1][0]) return A[n - 1][1]; let i = 0; while (u > A[i + 1][0]) i++; const h = A[i + 1][0] - A[i][0], t = (u - A[i][0]) / h, t2 = t * t, t3 = t2 * t; return A[i][1] * (2 * t3 - 3 * t2 + 1) + M[i] * h * (t3 - 2 * t2 + t) + A[i + 1][1] * (3 * t2 - 2 * t3) + M[i + 1] * h * (t3 - t2); };
}
// ---------- the picture sheet: plates, lenses, wheel covers, grilles, wood, lettering ----------
const CARTEX = { tex: null, S: 1024 };
const cuv = (x, y, w, h) => [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024];
const CUV = { white: cuv(920, 920, 80, 80), plate: (k) => cuv(k * 128 + 1, 1, 126, 62), beam: cuv(2, 70, 124, 124), round: cuv(130, 70, 124, 124), comp: cuv(258, 70, 252, 124), tail: cuv(514, 70, 252, 124), amber: cuv(770, 70, 124, 124), clear: cuv(898, 70, 124, 124),
  wheel: (k) => cuv(k * 256 + 2, 202, 252, 252), egg: cuv(2, 462, 252, 124), bars: cuv(258, 462, 252, 124), fins: cuv(514, 462, 252, 124), wood: cuv(2, 592, 508, 156), name: cuv(514, 592, 508, 124), star: cuv(2, 754, 250, 250), sheriff: cuv(258, 754, 508, 120), gauges: cuv(258, 880, 252, 90) };
function buildCarSheet() {
  const c = mkCanvas(1024), g = c.getContext('2d'), r = mulberry32(1996); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 1024);
  // Oregon plates: a fir between two ridges, blue letters
  for (let k = 0; k < 8; k++) { const x = k * 128; const s = g.createLinearGradient(0, 0, 0, 64); s.addColorStop(0, '#c9d6dc'); s.addColorStop(0.55, '#e9e8df'); s.addColorStop(1, '#d8d3bd'); g.fillStyle = s; g.fillRect(x, 0, 128, 64);
    g.fillStyle = 'rgba(96,110,140,0.5)'; g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 24, 25); g.lineTo(x + 50, 38); g.lineTo(x + 84, 22); g.lineTo(x + 128, 40); g.lineTo(x + 128, 64); g.lineTo(x, 64); g.fill(); g.fillStyle = 'rgba(66,104,80,0.75)'; g.beginPath(); g.moveTo(x + 64, 12); g.lineTo(x + 74, 52); g.lineTo(x + 54, 52); g.fill();
    g.fillStyle = '#1f2a55'; g.textAlign = 'center'; g.font = 'bold 11px Arial, sans-serif'; g.fillText('OREGON', x + 64, 12); g.font = 'bold 31px "Arial Narrow", Arial, sans-serif'; const L3 = Array.from({ length: 3 }, () => 'ABCDEGHJKLMNPRSTUVWXYZ'[(r() * 22) | 0]).join(''); g.fillText(L3 + ' ' + (100 + (r() * 899 | 0)), x + 64, 49, 116);
    g.fillStyle = k % 2 ? '#c8402a' : '#d8a020'; g.fillRect(x + 5, 3, 13, 8); g.fillStyle = '#2a3a8a'; g.fillRect(x + 110, 3, 13, 8); g.strokeStyle = 'rgba(40,44,60,0.6)'; g.lineWidth = 2; g.strokeRect(x + 1.5, 1.5, 125, 61); g.fillStyle = 'rgba(70,60,45,' + (0.05 + r() * 0.16) + ')'; g.fillRect(x, 0, 128, 64); }
  // lenses: a bright bowl behind moulded flutes
  const lens = (x, y, w, h, stops, flute, round) => { g.save(); g.beginPath(); if (round) g.arc(x + w / 2, y + h / 2, w / 2, 0, 7); else g.rect(x, y, w, h); g.clip(); const q = g.createRadialGradient(x + w / 2, y + h * 0.52, 2, x + w / 2, y + h / 2, Math.max(w, h) * 0.6); stops.forEach((s, i) => q.addColorStop(i / (stops.length - 1), s)); g.fillStyle = q; g.fillRect(x, y, w, h);
    for (let i = 0; i < w; i += flute) { g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(x + i, y, flute * 0.4, h); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x + i + flute * 0.62, y, flute * 0.3, h); } for (let j = 0; j < h; j += h / 4) { g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(x, y + j, w, 2); } g.restore(); };
  g.fillStyle = '#4a4c4e'; g.fillRect(128, 68, 128, 128); lens(0, 68, 128, 128, ['#fbfaf2', '#d8d8d2', '#9a9c9c', '#5c5f60'], 9); lens(130, 70, 124, 124, ['#fbfaf2', '#d8d8d2', '#9a9c9c', '#4c4f50'], 9, true); lens(256, 68, 256, 128, ['#f4f4ee', '#d2d4d0', '#a2a6a6', '#6c7172'], 14);
  lens(512, 68, 256, 128, ['#ff8a78', '#f05a4a', '#d23c30', '#9a2420'], 8); g.fillStyle = '#ece8e0'; g.fillRect(592, 100, 62, 92); g.fillStyle = 'rgba(0,0,0,0.35)'; for (const x of [590, 652]) g.fillRect(x, 70, 4, 124); g.fillRect(512, 98, 256, 3);
  lens(768, 68, 128, 128, ['#ffd8a0', '#ffb860', '#f09a38', '#b86a1c'], 10); lens(896, 68, 128, 128, ['#ffffff', '#e8e8e4', '#c0c2c0', '#8a8c8c'], 10);
  // wheel covers, seen square on
  for (let k = 0; k < 4; k++) { const x = k * 256 + 128, y = 328, R = 126, dk = '#0b0b0c'; const rad = (r0, r1, a) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); a.forEach(([t, s]) => q.addColorStop(t, s)); return q; }, disc = (r1, st) => { g.fillStyle = st; g.beginPath(); g.arc(x, y, r1, 0, 7); g.fill(); };
    g.fillStyle = '#6a6c6e'; g.fillRect(k * 256, 200, 256, 256);
    if (k === 0) { disc(R, rad(0, R, [[0, '#8e9092'], [0.6, '#7c7e80'], [0.8, '#5e6062'], [0.86, '#8a8c8e'], [1, '#a4a6a8']])); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.fillStyle = dk; g.beginPath(); g.ellipse(x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.7, 13, 9, a, 0, 7); g.fill(); } disc(R * 0.42, rad(0, R * 0.42, [[0, '#e8eaec'], [0.5, '#c0c3c5'], [0.85, '#7c8082'], [1, '#d6d8da']])); disc(R * 0.14, '#7e8486'); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.3; g.fillStyle = '#2c2d2e'; g.beginPath(); g.arc(x + Math.cos(a) * R * 0.5, y + Math.sin(a) * R * 0.5, 4.5, 0, 7); g.fill(); } }
    if (k === 1) { disc(R, rad(0, R, [[0, '#d0d3d5'], [0.75, '#b2b5b8'], [0.8, '#6e7274'], [0.9, '#d8dadc'], [1, '#aeb1b4']])); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = dk; g.beginPath(); g.moveTo(R * 0.4, -2.2); g.lineTo(R * 0.77, -5.4); g.lineTo(R * 0.77, 2.2); g.lineTo(R * 0.4, 1.4); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(R * 0.4, 3, R * 0.37, 2.2); g.restore(); } disc(R * 0.36, rad(0, R * 0.36, [[0, '#f0f2f3'], [0.55, '#a8acae'], [0.8, '#6a6e70'], [1, '#dcdfe0']])); disc(R * 0.17, '#5a1c1c'); }
    if (k === 2) { disc(R, rad(0, R, [[0, '#a8abad'], [0.8, '#a0a3a6'], [0.88, '#7c8082'], [1, '#b4b7ba']])); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = dk; g.beginPath(); g.ellipse(R * 0.64, 0, 21, 12, 0, 0, 7); g.fill(); g.restore(); } disc(R * 0.24, rad(0, R * 0.24, [[0, '#c8cbcd'], [0.8, '#8c9092'], [1, '#6a6e70']])); }
    if (k === 3) { disc(R, rad(0, R, [[0, '#18191a'], [0.7, '#101112'], [0.84, '#1e2021'], [0.88, '#c8cbce'], [1, '#e4e6e8']])); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#c2c6c9'; g.beginPath(); g.moveTo(R * 0.16, -17); g.lineTo(R * 0.84, -26); g.lineTo(R * 0.84, 26); g.lineTo(R * 0.16, 17); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(R * 0.2, -5, R * 0.6, 5); g.restore(); } disc(R * 0.24, '#d4d8da'); disc(R * 0.15, '#33373a'); } }
  // grilles
  for (let k = 0; k < 3; k++) { const x = k * 256, y = 460; g.fillStyle = '#101112'; g.fillRect(x, y, 256, 128); const bar = (a, b, w, h) => { const q = g.createLinearGradient(a, b, w > h ? a : a + w, w > h ? b + h : b); q.addColorStop(0, '#f0f2f3'); q.addColorStop(0.5, '#a4a8ab'); q.addColorStop(1, '#3a3d3f'); g.fillStyle = q; g.fillRect(a, b, w, h); };
    if (k === 0) { for (let i = 0; i <= 24; i++) bar(x + i * 10.6, y, 3.4, 128); for (let i = 0; i <= 8; i++) bar(x, y + i * 15.6, 256, 3.4); } if (k === 1) for (let i = 0; i <= 6; i++) bar(x, y + i * 20, 256, 8); if (k === 2) for (let i = 0; i <= 30; i++) bar(x + i * 8.6, y, 4.4, 128); }
  // printed walnut
  g.fillStyle = '#6a4428'; g.fillRect(0, 590, 512, 160); for (let i = 0; i < 420; i++) { const y = 590 + r() * 160, d = r(); g.strokeStyle = d < 0.5 ? 'rgba(40,20,8,' + (0.06 + r() * 0.2) + ')' : 'rgba(170,112,64,' + (0.05 + r() * 0.16) + ')'; g.lineWidth = 0.5 + r() * 2; const x = r() * 380, w = 60 + r() * 260; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 0.3, y + (r() - 0.5) * 9, x + w * 0.7, y + (r() - 0.5) * 9, x + w, y); g.stroke(); }
  // the maker's name pressed into a tailgate, the county star, the word on the doors
  g.fillStyle = '#ffffff'; g.fillRect(512, 590, 512, 128); g.font = 'bold 96px Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillText('H A R L A N', 766, 692, 470); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillText('H A R L A N', 768.5, 689, 470); g.fillStyle = '#d2d2d2'; g.fillText('H A R L A N', 767, 690.5, 470);
  g.fillStyle = '#ffffff'; g.fillRect(0, 752, 256, 256); g.save(); g.translate(127, 879); g.fillStyle = '#b8892c'; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 - 1.571, q = i % 2 ? 62 : 116; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 - 1.571; g.beginPath(); g.arc(Math.cos(a) * 114, Math.sin(a) * 114, 9, 0, 7); g.fill(); } g.fillStyle = '#1d3a2a'; g.beginPath(); g.arc(0, 0, 52, 0, 7); g.fill(); g.strokeStyle = '#e8c468'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#e8c468'; g.font = 'bold 19px Arial, sans-serif'; g.fillText('HOLLOW', 0, -14); g.fillText('SOUND', 0, 8); g.font = 'bold 13px Arial, sans-serif'; g.fillText('COUNTY', 0, 28); g.restore();
  g.fillStyle = '#ffffff'; g.fillRect(256, 752, 512, 124); g.fillStyle = '#1d3a2a'; g.font = 'bold 104px "Arial Narrow", Arial, sans-serif'; g.fillText('SHERIFF', 512, 852, 480);
  g.fillStyle = '#141415'; g.fillRect(256, 878, 256, 94); for (const [x, q] of [[310, 32], [384, 32], [448, 22]]) { g.strokeStyle = '#c8c8c0'; g.lineWidth = 2; g.beginPath(); g.arc(x, 925, q, 0, 7); g.stroke(); g.strokeStyle = '#e07028'; g.beginPath(); g.moveTo(x, 925); g.lineTo(x - q * 0.6, 925 + q * 0.4); g.stroke(); }
  const t = toTex(c, { srgb: true, repeat: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; CARTEX.tex = t; return t;
}
// ---------- the body builder ----------
let _cmId = 0;
const cmat = (r, g, b, rough, metal = 0, reg = 0) => ({ c: [r, g, b], r: rough, m: metal, g: reg, id: _cmId++ });
// regions: 0 plain, 1 paint, 2 glass, 3 headlamp, 4 tail lamp, 5 turn signal, 6 second paint, 7 plate, 8 cabin (dim, dry)
const CM = { paint: cmat(1, 1, 1, 0.27, 0.12, 1), paint2: cmat(1, 1, 1, 0.27, 0.12, 6), chrome: cmat(0.74, 0.76, 0.78, 0.13, 1), black: cmat(0.022, 0.024, 0.026, 0.55), rubber: cmat(0.016, 0.017, 0.018, 0.8), grey: cmat(0.05, 0.053, 0.056, 0.6), seam: cmat(0.006, 0.006, 0.007, 0.9), under: cmat(0.007, 0.007, 0.007, 1), glass: cmat(0.012, 0.015, 0.016, 0.04, 0, 2),
  head: cmat(0.9, 0.92, 0.92, 0.09, 0.35, 3), tail: cmat(0.42, 0.02, 0.014, 0.12, 0, 4), amber: cmat(0.75, 0.24, 0.03, 0.14, 0, 5), clear: cmat(0.8, 0.8, 0.78, 0.12, 0.2, 0), plate: cmat(0.82, 0.82, 0.82, 0.45, 0, 7), wood: cmat(0.9, 0.85, 0.8, 0.42, 0, 0), decal: cmat(1, 1, 1, 0.27, 0.12, 1), stripe: cmat(0.03, 0.1, 0.055, 0.3, 0, 0),
  trim: cmat(0.075, 0.062, 0.052, 0.85, 0, 8), seat: cmat(0.11, 0.088, 0.072, 0.8, 0, 8), liner: cmat(0.16, 0.145, 0.125, 0.95, 0, 8), dash: cmat(0.03, 0.028, 0.027, 0.7, 0, 8), gauge: cmat(1, 1, 1, 0.5, 0, 8), steel: cmat(0.62, 0.63, 0.64, 0.4, 0.35), tyre: cmat(0.0125, 0.0128, 0.0132, 0.86), tyre2: cmat(0.02, 0.0205, 0.021, 0.9), white: cmat(0.55, 0.54, 0.5, 0.7), cover: cmat(0.95, 0.96, 0.97, 0.3, 0.4), bedfloor: cmat(0.035, 0.034, 0.033, 0.75) };
function carBuild(sp, q) {
  const { L, W } = sp, H2 = W / 2, Q = CARQ[q], det = Q.det, buf = () => ({ P: [], N: [], T: [], C: [], S: [], I: [] }), opaque = buf(), clear = buf(); let o = opaque;
  const top = crv(sp.top), roofY = crv(sp.roof), hip = sp.hip ? crv(sp.hip) : () => 0, wcy = sp.wr, zf = (u) => L / 2 - u, sgp = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
  const yB = (u) => top(u) - arcDrop(u, sp.lipF) - arcDrop(L - u, sp.lipR);
  const plan = (u) => H2 * (1 - sp.pf * Math.pow(Math.max(0, 1 - u / sp.af), 2.2) - sp.pr * Math.pow(Math.max(0, 1 - (L - u) / sp.ar), 2.2)) + hip(u) - arcDrop(u, sp.crF) - arcDrop(L - u, sp.crR);
  const S = (u, y) => { const yb = yB(u), m = sp.maxY, x = y < m ? 1 - sp.tuck * Math.pow((m - y) / (m - sp.sill), 2) : 1 - sp.lean * Math.pow(Math.max(0, (y - m) / (yb - m)), 1.7); let e = 0; if (q === 0) for (const w of [sp.uF, sp.uR]) { const d = (Math.hypot(u - w, y - wcy) - sp.ra) / 0.04; if (d < 3) e += 0.011 * Math.exp(-d * d); } return plan(u) * x + e - arcDrop(yb - y, sp.rs); };
  const xE = (u) => S(u, yB(u)), crownAt = (u) => sp.crown * smooth(0, 0.35, u) * smooth(0, 0.25, L - u) + 0.012;
  const topY = (u, x) => { const s = Math.min(1, Math.abs(x) / xE(u)); return yB(u) + crownAt(u) * (1 - Math.pow(s, 2.6)) + sp.panel * smooth(0.54, 0.46, s) * smooth(0.05, 0.3, u) * smooth(0.05, 0.2, L - u); };
  const D = (p) => { const fz = smooth(L / 2 - 0.9, L / 2, p[2]), rz = smooth(-L / 2 + 0.9, -L / 2, p[2]); if (fz <= 0 && rz <= 0) return p; const xx = Math.min(1.1, Math.abs(p[0]) / H2), k = 1 - xx * xx; return [p[0], p[1], p[2] + fz * (sp.bowF * k - sp.slF * (p[1] - 0.5)) - rz * (sp.bowR * k - sp.slR * (p[1] - 0.5))]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const wu = (CUV.white[0] + CUV.white[2]) / 2, wv = (CUV.white[1] + CUV.white[3]) / 2;
  const add = (p, n, m, t) => {
    let a = p, nn = nrm(n);
    if (Math.abs(p[2]) > L / 2 - 0.92) { const e = 1e-3; a = D(p); const f = (i) => { const w = p.slice(); w[i] += e; const b = D(w); return [(b[0] - a[0]) / e, (b[1] - a[1]) / e, (b[2] - a[2]) / e]; }, A = f(0), B = f(1), C2 = f(2), x = cross(B, C2), y = cross(C2, A), z = cross(A, B); nn = nrm([0, 1, 2].map((i) => nn[0] * x[i] + nn[1] * y[i] + nn[2] * z[i])); }
    o.P.push(a[0], a[1], a[2]); o.N.push(nn[0], nn[1], nn[2]); o.T.push(t ? t[0] : wu, t ? t[1] : wv); o.C.push(m.c[0], m.c[1], m.c[2]); o.S.push(m.r, m.m, m.g); return o.P.length / 3 - 1;
  };
  const tri = (a, b, c) => { const P = o.P, N = o.N, g = (i, k) => P[i * 3 + k], u = [g(b, 0) - g(a, 0), g(b, 1) - g(a, 1), g(b, 2) - g(a, 2)], v = [g(c, 0) - g(a, 0), g(c, 1) - g(a, 1), g(c, 2) - g(a, 2)], n = cross(u, v); if (Math.hypot(n[0], n[1], n[2]) < 1e-9) return; const s = n[0] * (N[a * 3] + N[b * 3] + N[c * 3]) + n[1] * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + n[2] * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]); if (s >= 0) o.I.push(a, b, c); else o.I.push(a, c, b); };
  const grid = (f, nu, nv, mat) => { const key = new Map(), vid = (i, j, m) => { const k = m.id * 1e6 + i * 1000 + j; let v = key.get(k); if (v === undefined) { const e = f(i, j, m); v = add(e[0], e[1], m, e[2]); key.set(k, v); } return v; };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const m = typeof mat === 'function' ? mat(i, j) : mat; if (!m) continue; const a = vid(i, j, m), b = vid(i + 1, j, m), c = vid(i + 1, j + 1, m), d = vid(i, j + 1, m); tri(a, b, c); tri(a, c, d); } };
  const nSide = (F, u, y) => { const e = 0.002; return [1, -(F(u, y + e) - F(u, y - e)) / (2 * e), (F(u + e, y) - F(u - e, y)) / (2 * e)]; };
  const nTop = (F, u, x) => { const e = 0.002; return [-(F(u, x + e) - F(u, x - e)) / (2 * e), 1, (F(u + e, x) - F(u - e, x)) / (2 * e)]; };
  const nPar = (f, a, b, ref) => { const e = 1e-3, p = (x, y) => f(x, y), A = p(a + e, b), A0 = p(a - e, b), B = p(a, b + e), B0 = p(a, b - e), n = cross([A[0] - A0[0], A[1] - A0[1], A[2] - A0[2]], [B[0] - B0[0], B[1] - B0[1], B[2] - B0[2]]); return n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2] < 0 ? [-n[0], -n[1], -n[2]] : n; };
  const both = (f) => { f(1); f(-1); };
  // simple parts
  const face = (x, y, z, w, h, dir, m, uv, nx = 1) => { if (w > 0.3) nx = Math.max(nx, Math.ceil(w / 0.25)); grid((i, j) => [[x + (i / nx - 0.5) * w, y + (j - 0.5) * h, z], [0, 0, dir], uv ? [dir > 0 ? uv[0] + (uv[2] - uv[0]) * i / nx : uv[2] + (uv[0] - uv[2]) * i / nx, uv[1] + (uv[3] - uv[1]) * j] : null], nx, 1, m); };
  const box = (x, y, z, w, h, d, m, mTop) => { const nx = w > 0.5 ? Math.ceil(w / 0.3) : 1; for (const s of [1, -1]) { grid((i, j) => [[x + (i / nx - 0.5) * w, y + (j - 0.5) * h, z + s * d / 2], [0, 0, s]], nx, 1, m); grid((i, j) => [[x + (i / nx - 0.5) * w, y + s * h / 2, z + (j - 0.5) * d], [0, s, 0]], nx, 1, s > 0 && mTop ? mTop : m); grid((i, j) => [[x + s * w / 2, y + (i - 0.5) * h, z + (j - 0.5) * d], [s, 0, 0]], 1, 1, m); } };
  const frame = (x, y, z, w, h, t, d, m) => { box(x, y + h / 2 + t / 2, z, w + 2 * t, t, d, m); box(x, y - h / 2 - t / 2, z, w + 2 * t, t, d, m); box(x - w / 2 - t / 2, y, z, t, h, d, m); box(x + w / 2 + t / 2, y, z, t, h, d, m); };
  const tubeZ = (x, y, z, r, d, dir, m, mCap, uv, n = 14) => { grid((i, j) => { const a = i / n * 6.2832; return [[x + Math.cos(a) * r, y + Math.sin(a) * r, z + (j ? d * dir : 0)], [Math.cos(a), Math.sin(a), 0]]; }, n, 1, m); grid((i, j) => { const a = i / n * 6.2832, q = j ? r : 0; return [[x + Math.cos(a) * q, y + Math.sin(a) * q, z + d * dir + (j ? 0 : dir * r * 0.14)], [Math.cos(a) * (j ? 0.35 : 0), Math.sin(a) * (j ? 0.35 : 0), dir], uv ? [uv[0] + (uv[2] - uv[0]) * (0.5 + Math.cos(a) * q / r / 2), uv[1] + (uv[3] - uv[1]) * (0.5 + Math.sin(a) * q / r / 2)] : null]; }, n, 1, mCap || m); };
  const rod = (A, B, r, m, n = 5) => { const d = nrm([B[0] - A[0], B[1] - A[1], B[2] - A[2]]), h = nrm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), k = cross(d, h); grid((i, j) => { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a), e = [h[0] * c + k[0] * s, h[1] * c + k[1] * s, h[2] * c + k[2] * s], p = j ? B : A; return [[p[0] + e[0] * r, p[1] + e[1] * r, p[2] + e[2] * r], e]; }, n, 1, m); };
  const pad = (x, y, z, a, b, c, m, tilt = 0, pw = 0.34, na = 10, nb = 6) => { const ct = Math.cos(tilt), st = Math.sin(tilt); grid((i, j) => { const f = i / na * 6.2832, t = (j / nb - 0.5) * 3.1416, cf = Math.cos(f), sf = Math.sin(f), cq = Math.cos(t), sq = Math.sin(t), px = a * sgp(cq, pw) * sgp(cf, pw), py = b * sgp(sq, pw), pz = c * sgp(cq, pw) * sgp(sf, pw), nx = sgp(cq, 2 - pw) * sgp(cf, 2 - pw) / a, ny = sgp(sq, 2 - pw) / b, nz = sgp(cq, 2 - pw) * sgp(sf, 2 - pw) / c; return [[x + px, y + py * ct - pz * st, z + py * st + pz * ct], [nx, ny * ct - nz * st, ny * st + nz * ct]]; }, na, nb, m); };
  // parts that lie on a side surface F(u, y)
  const patch = (F, sg, u0, u1, y0, y1, off, m, uv, nu = 3, nv = 1) => grid((i, j) => { const t = i / nu, u = lerp(u0, u1, u0 < 0.05 ? t * t : u1 > L - 0.05 ? 1 - (1 - t) * (1 - t) : t), y = lerp(y0, y1, j / nv), n = nrm(nSide(F, u, y)); return [[sg * (F(u, y) + n[0] * off), y + n[1] * off, zf(u) + n[2] * off], [sg * n[0], n[1], n[2]], uv ? [lerp(uv[0], uv[2], sg > 0 ? t : 1 - t), lerp(uv[1], uv[3], j / nv)] : null]; }, nu, nv, m);
  const ribbon = (F, sg, pts, w, off, m) => { const n = pts.length; grid((i, j) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], du = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(du, dy) || 1, s = (j - 0.5) * w, u = pts[i][0] - dy / l * s, y = pts[i][1] + du / l * s, N = nrm(nSide(F, u, y)); return [[sg * (F(u, y) + N[0] * off), y + N[1] * off, zf(u) + N[2] * off], [sg * N[0], N[1], N[2]]]; }, n - 1, 1, m); };
  const strip = (F, sg, u0, u1, yf, h, d, m, n = 6) => { const pr = [[0, -h / 2], [d, -h / 2 + 0.004], [d, h / 2 - 0.004], [0, h / 2]], pn = [[0.4, -1], [1, -0.3], [1, 0.3], [0.4, 1]]; grid((i, j) => { const u = lerp(u0, u1, i / n), y = typeof yf === 'number' ? yf : yf(u), N = nrm(nSide(F, u, y)); return [[sg * (F(u, y) + N[0] * pr[j][0]), y + pr[j][1], zf(u) + N[2] * pr[j][0]], [sg * N[0] * pn[j][0], pn[j][1], N[2] * pn[j][0]]]; }, n, 3, m); };
  const topRibbon = (pts, w, off, m) => { const n = pts.length; grid((i, j) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], du = b[0] - a[0], dx = b[1] - a[1], l = Math.hypot(du, dx) || 1, s = (j - 0.5) * w, u = pts[i][0] - dx / l * s, x = pts[i][1] + du / l * s, N = nrm(nTop(topY, u, x)); return [[x + N[0] * off, topY(u, x) + N[1] * off, zf(u) + N[2] * off], N]; }, n - 1, 1, m); };

  // ---- columns along the car
  const arch = [[sp.uF, sp.aF], [sp.uR, sp.aR]], ra = sp.ra, us = [];
  for (let k = 0; k <= Q.nc; k++) { const c = 1 - Math.cos(k / Q.nc * Math.PI / 2); us.push(sp.crF * c, L - sp.crR * c); }
  for (const [w] of arch) { for (let k = 0; k <= Q.na; k++) us.push(w - ra * Math.cos(Math.PI * k / Q.na)); us.push(w - ra - 0.004, w + ra + 0.004); }
  if (sp.bed) us.push(sp.bed[0] - 0.012, sp.bed[0] + 0.012);
  us.sort((a, b) => a - b); { const f = [us[0]]; for (let i = 1; i < us.length; i++) { const d = us[i] - f[f.length - 1]; if (d < 1e-5) continue; const n = Math.ceil(d / Q.gap), s = f[f.length - 1]; for (let k = 1; k <= n; k++) f.push(s + d * k / n); } us.length = 0; us.push(...f); }
  const sillY = (u) => sp.sill + 0.05 * (1 - smooth(0.05, 0.5, u)) + 0.06 * (1 - smooth(0.05, 0.6, L - u)), inArch = (u) => arch.find(([w]) => Math.abs(u - w) <= ra + 1e-4), yl = (u) => { const a = inArch(u); return a ? Math.max(sillY(u), wcy + ra * a[1] * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(u - a[0]) / ra), 2.3)), 1 / 2.3)) : sillY(u); };   // a truck stands high: its sill is above the wheel's centre, and there the arch ends
  const rows = [...Q.lo.map((t) => [0, t]), ...Q.hi.map((t) => [1, t]), ...Array.from({ length: Q.sh }, (_, k) => [2, (k + 1) / Q.sh])], nLo = Q.lo.length - 1, rowY = (u, j) => { const a = yl(u), b = yB(u) - sp.rs, m = clamp(sp.yT, a, b), [k, t] = rows[j]; return k === 0 ? lerp(a, m, t) : k === 1 ? lerp(m, b, t) : b + sp.rs * Math.sin(t * Math.PI / 2); };
  const wood = sp.wood, nWood0 = nLo, woodUV = (u, y) => [lerp(CUV.wood[0], CUV.wood[2], u / L), lerp(CUV.wood[1], CUV.wood[3], clamp((y - 0.3) / 0.7, 0, 1))];
  // ---- the lower body: sides with real wheel openings
  both((sg) => {
    grid((i, j, m) => { const u = us[i], y = rowY(u, j), n = nSide(S, u, y); return [[sg * S(u, y), y, zf(u)], [sg * n[0], n[1], n[2]], m === CM.wood ? woodUV(u, y) : null]; }, us.length - 1, rows.length - 1, (i, j) => { const u = (us[i] + us[i + 1]) / 2; return wood && j >= nWood0 && j < rows.length - 1 - Q.sh && u > 0.35 && u < L - 0.1 ? CM.wood : j < nLo ? CM.paint2 : CM.paint; });
    for (const [w, h] of arch) { // the lip of the opening, then a black well around the wheel
      const n = Q.na, pt = (k) => { const u = w - ra * Math.cos(Math.PI * k / n); return [u, yl(clamp(u, w - ra, w + ra))]; }, dep = Math.min(0.4, S(w, wcy) - 0.42);
      grid((i, j) => { const [u, y] = pt(i); return [[sg * (S(u, y) - (j ? 0.03 : 0)), y, zf(u)], [0, wcy - y - 0.02, -(w - u)]]; }, n, 1, CM.paint2);
      grid((i, j) => { const [u, y] = pt(i); return [[sg * (S(u, y) - (j ? dep : 0.03)), y + 0.004, zf(u)], [0, wcy - y - 0.02, -(w - u)]]; }, n, 1, CM.under);
      grid((i, j) => { const [u, y] = pt(i); return [[sg * (S(w, wcy) - dep), j ? y + 0.01 : 0.2, zf(u)], [sg, 0, 0]]; }, n, 1, CM.under); void h; }
  });
  grid((i, j) => { const u = us[i], a = inArch(u), x = a ? 0.42 : S(u, sillY(u)) - 0.01; return [[(j ? 1 : -1) * x, a ? 0.24 : sillY(u), zf(u)], [0, -1, 0]]; }, us.length - 1, 1, CM.under);
  // ---- nose and tail panels
  for (const e of [0, 1]) { const u = e ? L : 0, dir = e ? -1 : 1, ns = [-1, -0.8, -0.45, 0, 0.45, 0.8, 1], nr = [0, 0.4, 0.75, 1], y0 = sillY(u); grid((i, j, m) => { const s = ns[i], yt = yB(u) + 0.012 * (1 - Math.pow(Math.abs(s), 2.6)), y = lerp(y0, yt, nr[j]); return [[s * S(u, y), y, zf(u)], [0, 0, dir], m === CM.wood ? woodUV(2.5 + s, y) : null]; }, 6, 3, () => (wood && e ? CM.wood : CM.paint)); }
  // ---- hood, ledge beside the cabin, deck
  const gbU = (u) => sp.gb - 0.02 * smooth(sp.cA + 0.6, sp.cA, u) - 0.05 * smooth(sp.cC - 0.9, sp.cC + 0.1, u) * (sp.back || sp.bed ? 0.2 : 1), ucF = (x) => sp.cA + sp.bA[0] * Math.min(1, Math.pow(Math.abs(x) / sp.gb, 2)), ucR = (x) => sp.cC - sp.bC[0] * Math.min(1, Math.pow(Math.abs(x) / sp.gb, 2));
  const hs = [...Q.hs.slice(1).reverse().map((s) => -s), ...Q.hs], lipS = Math.max(1, Q.nc - 1);
  const slab = (uOf, nu) => grid((i, j) => { const s = hs[j], x0 = s * xE(sp.cA), u = uOf(i, x0), x = s * xE(u); return [[x, topY(u, x), zf(u)], nTop(topY, clamp(u, 0.002, L - 0.002), x)]; }, nu, hs.length - 1, CM.paint);
  slab((i, x) => (i <= lipS ? sp.lipF * (1 - Math.cos(i / lipS * Math.PI / 2)) : lerp(sp.lipF, ucF(x), (i - lipS) / Q.hu)), lipS + Q.hu);
  if (!sp.bed) slab((i, x) => (i <= lipS ? L - sp.lipR * (1 - Math.cos(i / lipS * Math.PI / 2)) : lerp(L - sp.lipR, ucR(x), (i - lipS) / Q.hu)), lipS + Q.hu);
  // ---- greenhouse surfaces
  const Rl = (u) => roofY(u) - sp.drop, G = (u, y) => { const a = yB(u), t = clamp((y - a) / Math.max(0.1, Rl(u) - a), -0.2, 1.1); return lerp(gbU(u), sp.gr - 0.012 * smooth(sp.rA + 0.3, sp.rA, u) - 0.03 * smooth(sp.rC - 0.5, sp.rC, u) * (sp.back || sp.bed ? 0.3 : 1), sgp(t, 1.12)); };
  const uL0 = ucF(9), uL1 = ucR(9), nl = Math.max(2, Math.ceil((uL1 - uL0) / (Q.gap * 1.6)));
  both((sg) => grid((i, j) => { const u = lerp(uL0, sp.bed ? sp.bed[0] : uL1, i / nl), x = j ? xE(u) : G(u, yB(u)) - 0.012; return [[sg * x, topY(u, x), zf(u)], [0.05 * sg, 1, 0]]; }, nl, 1, CM.paint));
  // screens: v across (-1..1), w from the base (0) to the roof (1)
  const screen = (front) => { const c = front ? sp.cA : sp.cC, r = front ? sp.rA : sp.rC, b = front ? sp.bA : sp.bC, k = front ? 1 : -1; const uy = (v, w) => { const v2 = v * v, u0 = c + k * b[0] * v2, u1 = r + k * b[1] * v2, y0 = topY(u0, v * gbU(u0)) - 0.004, y1 = roofY(u1) - sp.drop * Math.pow(Math.abs(v), 6), bul = 0.014 * 4 * w * (1 - w); return [lerp(u0, u1, w) - k * bul, lerp(y0, y1, w) + bul * 0.6]; }; return { uy, P: (v, w) => { const [u, y] = uy(v, w), [ue, ye] = uy(1, w); return [v * G(ue, ye), y, zf(u)]; } }; };
  const WS = screen(true), BS = screen(false);
  const glazed = (Z, front, mv, w0, w1) => { // painted edge, rubber, then glass
    const t = 0.022, vs = [], ws = []; { const a = [-1, -mv - t, -mv]; for (let k = 1; k < Q.wv * 2; k++) a.push(lerp(-mv, mv, k / (Q.wv * 2))); a.push(mv, mv + t, 1); vs.push(...a); const b = [0, w0 - t * 1.4, w0]; for (let k = 1; k < Q.ww; k++) b.push(lerp(w0, w1, k / Q.ww)); b.push(w1, w1 + t * 1.4, 1); ws.push(...b); }
    const nv = vs.length - 1, nw = ws.length - 1, ref = [0, 0.4, front ? 1 : -1], f = (i, j) => [Z.P(vs[i], ws[j]), nPar(Z.P, vs[i], ws[j], ref)], ring = (i, j) => Math.min(i, nv - 1 - i, j, nw - 1 - j);
    grid(f, nv, nw, (i, j) => { const r = ring(i, j); return r === 0 ? CM.paint : r === 1 ? (sp.trim === 'chrome' && q === 0 ? CM.chrome : CM.black) : q === 0 ? null : CM.glass; });
    if (q === 0) { o = clear; grid(f, nv, nw, (i, j) => (ring(i, j) >= 2 ? CM.glass : null)); o = opaque; } };
  glazed(WS, true, 0.935, 0.06, 0.94); const bm = sp.bgM || (sp.back ? [0.88, 0.1, 0.9] : [0.9, 0.08, 0.92]); glazed(BS, false, bm[0], bm[1], bm[2]);
  // ---- roof
  const rv = [...Q.rv.slice(1).reverse().map((s) => -s), ...Q.rv], roofP = (v, t) => { const v2 = v * v, u = lerp(sp.rA + sp.bA[1] * v2, sp.rC - sp.bC[1] * v2, t); return [v * G(u, Rl(u)), roofY(u) + 0.014 * (1 - v2) * smooth(0, 0.16, t) * smooth(1, 0.84, t) - sp.drop * Math.pow(Math.abs(v), 6), zf(u)]; };
  grid((i, j) => [roofP(rv[j], i / Q.ru), nPar(roofP, rv[j], clamp(i / Q.ru, 0.01, 0.99), [0, 1, 0])], Q.ru, rv.length - 1, CM.paint);
  if (q === 0) grid((i, j) => { const p = roofP(rv[j] * 0.985, 0.01 + 0.98 * i / Q.ru); return [[p[0], p[1] - 0.02, p[2]], [0, -1, 0]]; }, Q.ru, rv.length - 1, CM.liner);
  // ---- cabin sides: pillars cut out around the windows
  const nw = Q.ww + 1, edgeF = Array.from({ length: nw + 1 }, (_, k) => WS.uy(1, k / nw)), edgeR = Array.from({ length: nw + 1 }, (_, k) => BS.uy(1, k / nw)), utF = edgeF[nw][0], utR = edgeR[nw][0], nT = Q.det === 2 ? 8 : 3;
  const lineAt = (E, y) => { for (let k = 0; k < E.length - 1; k++) if (y <= E[k + 1][1] || k === E.length - 2) { const t = (y - E[k][1]) / (E[k + 1][1] - E[k][1]); return lerp(E[k][0], E[k + 1][0], t); } return E[0][0]; };
  const roundP = (pts, r) => { const O = []; pts.forEach((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ang = Math.abs(((a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1])) / (la * lb)); if (ang > 0.96 || q === 2) { O.push(p); return; } const ka = Math.min(0.45, r / la), kb = Math.min(0.45, r / lb), A = [lerp(p[0], a[0], ka), lerp(p[1], a[1], ka)], B = [lerp(p[0], b[0], kb), lerp(p[1], b[1], kb)]; O.push(A); if (q === 0) O.push([(A[0] + B[0] + 2 * p[0]) / 4, (A[1] + B[1] + 2 * p[1]) / 4]); O.push(B); }); return O; };
  const wins = sp.win.map(([a, b, c, d]) => { const yb = (u) => yB(u) + 0.028, yt = (u) => Rl(u) - 0.03; let ub = a, ut = b; if (a === null) { const y1 = yt(utF + 0.1); ut = lineAt(edgeF, y1) + sp.pA + 0.012; ub = lineAt(edgeF, yb(uL0 + 0.05)) + sp.pA + 0.03; } const P = []; P.push([ub, yb(ub)]); const n = Q.det === 2 ? 3 : 1; P.push([c, yb(c)]); for (let k = 0; k <= n; k++) { const u = lerp(d, ut, k / n); P.push([u, yt(u)]); } return roundP(P, 0.03); });
  const outline = []; for (let k = 0; k <= nw; k++) outline.push(edgeF[k]); for (let k = 1; k < nT; k++) { const u = lerp(utF, utR, k / nT); outline.push([u, Rl(u)]); } for (let k = nw; k >= 0; k--) outline.push(edgeR[k]); for (let k = nT - 1; k >= 1; k--) { const u = lerp(edgeF[0][0], edgeR[0][0], k / nT); outline.push([u, yB(u) - 0.004]); }
  const V2 = (a) => a.map(([x, y]) => new THREE.Vector2(x, y)), polyTris = (c, h) => { const C2 = V2(c), H = h.map(V2); if (THREE.ShapeUtils.isClockWise(C2)) { C2.reverse(); c = c.slice().reverse(); } h = h.map((w, i) => { if (!THREE.ShapeUtils.isClockWise(H[i])) { H[i].reverse(); return w.slice().reverse(); } return w; }); return { pts: [...c, ...h.flat()], f: THREE.ShapeUtils.triangulateShape(C2, H) }; };
  const inset = (w, d) => { const cx = w.reduce((s, p) => s + p[0], 0) / w.length, cy = w.reduce((s, p) => s + p[1], 0) / w.length; return w.map((p, i) => { const a = w[(i + w.length - 1) % w.length], b = w[(i + 1) % w.length], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; let nx = -ty / l, ny = tx / l; if (nx * (cx - p[0]) + ny * (cy - p[1]) < 0) { nx = -nx; ny = -ny; } return [p[0] + nx * d, p[1] + ny * d]; }); };
  const shell = polyTris(outline, wins), panes = wins.map((w) => inset(w, 0.013)), paneT = panes.map((w) => polyTris(w, []));
  both((sg) => {
    const put = (T, m, off, inv) => { const id = T.pts.map(([u, y]) => { const n = nrm(nSide(G, u, y)); return add([sg * (G(u, y) + off), y, zf(u)], inv ? [-sg * n[0], -n[1], -n[2]] : [sg * n[0], n[1], n[2]], m); }); for (const [a, b, c] of T.f) tri(id[a], id[b], id[c]); };
    put(shell, CM.paint, 0); if (q === 0) put(shell, CM.liner, -0.022, true);
    wins.forEach((w, k) => { const p = panes[k], n = w.length; if (det) grid((i, j) => { const e = (j ? p : w)[i % n], N = nrm(nSide(G, e[0], e[1])); return [[sg * (G(e[0], e[1]) + (j ? -0.009 : 0.003)), e[1], zf(e[0])], [sg * N[0], N[1], N[2]]]; }, n, 1, sp.trim === 'chrome' && q === 0 ? CM.chrome : CM.black); if (q === 0) o = clear; put(det ? paneT[k] : polyTris(w, []), CM.glass, det ? -0.009 : 0.002); o = opaque; });
    if (det) { strip(G, sg, uL0 + 0.03, uL1 - 0.03, (u) => yB(u) + 0.012, 0.016, 0.012, sp.trim === 'chrome' ? CM.chrome : CM.black, 8); }
  });

  // ---- pickup bed: rails, inner walls, floor, wheel tubs, tailgate
  if (sp.bed) { const [b0, fy] = sp.bed, b1 = L - 0.012, xi = (u) => xE(u) - 0.075, yr = yB(3.5), nb = Q.det ? 4 : 1; both((sg) => { grid((i, j) => { const u = lerp(b0, b1, i / nb); return [[sg * (j ? xE(u) : xi(u)), yr, zf(u)], [0, 1, 0]]; }, nb, 1, CM.paint); grid((i, j) => { const u = lerp(b0, b1, i / nb); return [[sg * xi(u), j ? yr : fy, zf(u)], [-sg, 0, 0]]; }, nb, 1, CM.paint); if (det) pad(sg * (xi(4) - 0.1), fy + 0.08, zf(sp.uR), 0.14, 0.17, 0.43, CM.paint, 0, 0.3); });
    grid((i, j) => [[(j * 2 - 1) * xi(3.5), fy, zf(lerp(b0, b1, i))], [0, 1, 0]], 1, 1, CM.bedfloor); if (det === 2) for (let k = -5; k <= 5; k++) box(k * 0.14, fy + 0.006, zf((b0 + b1) / 2), 0.05, 0.012, b1 - b0 - 0.1, CM.bedfloor);
    grid((i, j) => [[(i * 2 - 1) * xi(3.5), j ? yr : fy, zf(b0 + 0.02)], [0, 0, -1]], 1, 1, CM.paint); box(0, (yr + fy) / 2 + 0.04, zf(L - 0.035), xi(4) * 2, yr - fy + 0.06, 0.05, CM.paint); grid((i, j) => [[(i * 2 - 1) * xE(2.8), j ? yB(2.8) : sp.sill, zf(b0 - 0.012)], [0, 0, -1]], 1, 1, CM.under); }

  // ---- bumpers: a section swept around the corners
  const bumper = (e, y0, y1, d, m, ends) => { const ym = clamp((y0 + y1) / 2, sp.sill + 0.05, sp.maxY), ub = ends, U = (k) => (e ? L - k : k), cr = e ? sp.crR : sp.crF, path = [], push = (k) => { const u = U(k), n = nrm(nSide(S, clamp(u, 0.0005, L - 0.0005), ym)); path.push([S(u, ym) - 0.012, zf(u), n[0], n[2]]); }; for (let k = 0; k <= (det === 2 ? 2 : 1); k++) push(lerp(ub, cr, k / (det === 2 ? 2 : 1))); const na = Math.max(1, Q.nc); for (let k = 1; k <= na; k++) push(cr * (1 - Math.sin(k / na * Math.PI / 2)));
    const xf = S(U(0), ym) - 0.012, dir = e ? -1 : 1; path[path.length - 1][2] = 0.25; path[path.length - 1][3] = dir; const half = path.slice(); half.push([xf * 0.62, zf(U(0)), 0, dir], [xf * 0.22, zf(U(0)), 0, dir]); const full = [...half, ...half.slice().reverse().map(([x, z, nx, nz]) => [-x, z, -nx, nz])];
    const h = y1 - y0, pr = det === 2 ? [[0, 0], [d * 0.72, 0.004], [d * 0.96, h * 0.12], [d, h * 0.32], [d, h * 0.68], [d * 0.96, h * 0.88], [d * 0.7, h - 0.004], [0, h]] : [[0, 0], [d, h * 0.15], [d, h * 0.85], [0, h]], np = pr.length; const pn = pr.map((_, j) => { const a = pr[Math.max(0, j - 1)], b = pr[Math.min(np - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    grid((i, j) => { const [x, z, nx, nz] = full[i], [pd, py] = pr[j], [a, b] = pn[j], ed = i === 0 || i === full.length - 1 ? 0.25 : 1; return [[x + nx * pd * ed, y0 + py, z + nz * pd * ed], [nx * a, b, nz * a]]; }, full.length - 1, np - 1, m); return { d }; };
  const BP = { chrome: CM.chrome, big: CM.chrome, paint: CM.paint, grey: CM.grey, black: CM.black }[sp.bump], fEnd = Math.min(0.44, sp.uF - ra - 0.03), rEnd = Math.min(0.62, L - sp.uR - ra - 0.03), by = { square: [0.4, 0.55, 0.1], wagon: [0.4, 0.55, 0.1], round: [0.3, 0.57, 0.05], hatch: [0.34, 0.55, 0.06], suv: [0.5, 0.64, 0.1], van: [0.33, 0.58, 0.06], pickup: [0.5, 0.68, 0.11], deacon: [0.42, 0.59, 0.09] }[sp.face];
  const bd = by[2]; bumper(0, by[0], by[1], bd, BP, sp.bed ? 0.3 : fEnd); if (!sp.bed) bumper(1, by[0], by[1] + (sp.face === 'deacon' ? 0.02 : 0), bd, BP, rEnd); else { box(0, 0.56, zf(L) - 0.07, 1.72, 0.17, 0.14, CM.chrome, CM.black); }
  const F0 = L / 2, R0 = -L / 2, pl = (x, y, z, dir) => { face(x, y, z, 0.305, 0.152, dir, CM.plate, [0, 0, 1, 1]); if (det === 2) frame(x, y, z - dir * 0.006, 0.305, 0.152, 0.008, 0.012, CM.black); };
  if (det === 2 && ['square', 'pickup', 'van', 'round', 'hatch'].includes(sp.face)) { const ym = (by[0] + by[1]) / 2; for (const e of sp.bed ? [0] : [0, 1]) face(0, ym, (e ? R0 : F0) + (e ? -1 : 1) * (bd + 0.004 - 0.012 * 0), S(e ? L : 0, ym) * 1.72, 0.035, e ? -1 : 1, CM.black); }

  // ---- faces
  const lampBox = (x, y, z, w, h, dir, m, uv, fr) => { face(x, y, z, w, h, dir, m, uv); if (fr && det) frame(x, y, z - dir * 0.004, w, h, fr, 0.02, sp.trim === 'chrome' || sp.face === 'pickup' ? CM.chrome : CM.black); };
  const grille = (w, y, h, uv, bars, vert) => { if (det === 2) { face(0, y, F0 + 0.006, w, h, 1, CM.seam); for (let k = 0; k < bars; k++) { const t = (k + 0.5) / bars; vert ? box((t - 0.5) * w, y, F0 + 0.016, 0.008, h, 0.014, CM.chrome) : box(0, y + (t - 0.5) * h, F0 + 0.016, w, h / bars * 0.42, 0.014, CM.chrome); } frame(0, y, F0 + 0.01, w, h, 0.014, 0.03, CM.chrome); } else face(0, y, F0 + 0.008, w, h, 1, CM.cover, uv); };
  const f = sp.face;
  if (f === 'square') { grille(0.72, 0.725, 0.15, CUV.fins, 26, true); if (det === 2) { box(0, 0.725, F0 + 0.02, 0.72, 0.01, 0.014, CM.chrome); box(0, 0.842, F0 + 0.012, 0.03, 0.05, 0.02, CM.chrome); }
    both((s) => { for (const x of [0.475, 0.662]) lampBox(s * x, 0.725, F0 + 0.012, 0.166, 0.11, 1, CM.head, CUV.beam, 0.012); patch(S, s, 0.002, 0.2, 0.67, 0.785, 0.011, CM.amber, CUV.amber, 6); face(s * 0.45, 0.62, F0 + 0.008, 0.34, 0.05, 1, CM.amber, CUV.amber); }); face(0, 0.635, F0 + 0.004, 1.5, 0.07, 1, CM.black); }
  if (f === 'round') { both((s) => { lampBox(s * 0.485, 0.645, F0 + 0.006, 0.31, 0.105, 1, CM.head, CUV.comp, 0); patch(S, s, 0.004, 0.24, 0.593, 0.697, 0.012, CM.amber, CUV.amber, 8); }); face(0, 0.645, F0 + 0.004, 0.62, 0.05, 1, CM.seam); if (det === 2) { tubeZ(0, 0.645, F0 + 0.004, 0.045, 0.014, 1, CM.chrome, CM.chrome, null, 12); } face(0, 0.37, F0 + bd + 0.002, 0.7, 0.06, 1, CM.seam); }
  if (f === 'hatch') { both((s) => { lampBox(s * 0.525, 0.665, F0 + 0.008, 0.25, 0.125, 1, CM.head, CUV.comp, 0.006); patch(S, s, 0.003, 0.16, 0.605, 0.725, 0.011, CM.amber, CUV.amber, 6); }); face(0, 0.665, F0 + 0.005, 0.72, 0.11, 1, CM.black); if (det === 2) for (let k = 0; k < 4; k++) box(0, 0.628 + k * 0.025, F0 + 0.012, 0.72, 0.007, 0.014, CM.grey); }
  if (f === 'suv') { face(0, 0.845, F0 + 0.004, 1.56, 0.25, 1, CM.black); if (det === 2) for (let k = 0; k < 10; k++) box((k - 4.5) * 0.075, 0.855, F0 + 0.012, 0.036, 0.19, 0.02, CM.paint); else face(0, 0.855, F0 + 0.007, 0.74, 0.18, 1, CM.cover, CUV.fins); both((s) => { lampBox(s * 0.56, 0.875, F0 + 0.012, 0.2, 0.14, 1, CM.head, CUV.beam, 0.012); face(s * 0.56, 0.765, F0 + 0.01, 0.21, 0.05, 1, CM.amber, CUV.amber); patch(S, s, 0.02, 0.17, 0.78, 0.86, 0.011, CM.amber, CUV.amber, 6); }); }
  if (f === 'van') { grille(0.76, 0.705, 0.13, CUV.egg, 5, false); both((s) => { lampBox(s * 0.575, 0.705, F0 + 0.01, 0.3, 0.13, 1, CM.head, CUV.comp, 0.01); patch(S, s, 0.004, 0.18, 0.645, 0.765, 0.011, CM.amber, CUV.amber, 6); }); }
  if (f === 'pickup') { grille(1.0, 0.875, 0.2, CUV.bars, 6, false); both((s) => { lampBox(s * 0.665, 0.9, F0 + 0.014, 0.21, 0.145, 1, CM.head, CUV.beam, 0.018); face(s * 0.665, 0.785, F0 + 0.012, 0.24, 0.055, 1, CM.amber, CUV.amber); patch(S, s, 0.02, 0.15, 0.86, 0.94, 0.011, CM.amber, CUV.amber, 6); }); face(0, 0.725, F0 + 0.004, 1.6, 0.05, 1, CM.black); }
  if (f === 'deacon') { grille(1.62, 0.7, 0.17, CUV.bars, 7, false); both((s) => { for (const x of [0.52, 0.705]) { if (det) { tubeZ(s * x, 0.7, F0 + 0.004, 0.088, 0.03, 1, CM.chrome, CM.chrome, null, 16); tubeZ(s * x, 0.7, F0 + 0.02, 0.073, 0.022, 1, CM.chrome, CM.head, CUV.round, 16); } else face(s * x, 0.7, F0 + 0.02, 0.15, 0.15, 1, CM.head, CUV.round); } face(s * 0.5, 0.505, F0 + bd + 0.004, 0.2, 0.05, 1, CM.amber, CUV.amber); }); }
  // tails
  const back = sp.back || f;
  if (back === 'square') { both((s) => { lampBox(s * 0.565, 0.775, R0 - 0.01, 0.5, 0.13, -1, CM.tail, CUV.tail, 0.01); patch(S, s, L - 0.16, L - 0.003, 0.71, 0.84, 0.012, CM.tail, CUV.amber, 7); }); face(0, 0.775, R0 - 0.004, 0.6, 0.13, -1, CM.black); pl(0, 0.765, R0 - 0.014, -1); }
  if (back === 'round') { both((s) => { lampBox(s * 0.52, 0.79, R0 - 0.007, 0.36, 0.125, -1, CM.tail, CUV.tail, 0); patch(S, s, L - 0.26, L - 0.003, 0.73, 0.845, 0.012, CM.tail, CUV.amber, 7); }); face(0, 0.79, R0 - 0.004, 0.68, 0.115, -1, CM.tail); pl(0, 0.665, R0 - 0.012, -1); }
  if (back === 'hatch') { both((s) => { lampBox(s * 0.54, 0.72, R0 - 0.008, 0.26, 0.15, -1, CM.tail, CUV.tail, 0.006); patch(S, s, L - 0.12, L - 0.003, 0.65, 0.79, 0.012, CM.tail, CUV.amber, 7); }); pl(0, 0.71, R0 - 0.012, -1); }
  if (back === 'wagon') { both((s) => { lampBox(s * (H2 - 0.17), 0.76, R0 - 0.01, 0.12, 0.34, -1, CM.tail, CUV.tail, 0.008); patch(S, s, L - 0.09, L - 0.003, 0.6, 0.92, 0.012, CM.tail, CUV.amber, 7); }); pl(0, 0.7, R0 - 0.012, -1); if (det === 2) box(0, 0.83, R0 - 0.012, 0.34, 0.035, 0.03, CM.chrome); }
  if (back === 'suv') { both((s) => { lampBox(s * 0.735, 0.83, R0 - 0.01, 0.15, 0.26, -1, CM.tail, CUV.tail, 0.008); }); pl(0.32, 0.8, R0 - 0.012, -1); if (det === 2) box(0, 0.93, R0 - 0.014, 0.16, 0.035, 0.03, CM.black); }
  if (f === 'pickup') { both((s) => { lampBox(s * 0.88, 0.88, R0 - 0.008, 0.11, 0.32, -1, CM.tail, CUV.tail, 0.008); }); face(0, 0.9, R0 + 0.008, 1.5, 0.37, -1, CM.paint, CUV.name); if (det === 2) { box(0, 1.055, R0 - 0.004, 0.26, 0.05, 0.03, CM.black); both((s) => box(s * 0.795, 0.89, R0 + 0.012, 0.012, 0.38, 0.03, CM.seam)); } pl(0, 0.565, R0 - 0.145, -1); }
  if (f === 'deacon') { both((s) => { for (const x of [0.36, 0.53, 0.7]) lampBox(s * x, 0.51, R0 - bd - 0.004, 0.135, 0.075, -1, CM.tail, CUV.amber, 0.007); }); if (det) box(0, 0.8, R0 - 0.006, 1.5, 0.022, 0.02, CM.chrome); pl(0, 0.715, R0 - 0.012, -1); }
  if (f !== 'pickup' || det) pl(0, (by[0] + by[1]) / 2, F0 + bd + 0.012, 1);

  // ---- lines of the doors, hood and trunk, handles, mirrors, mouldings
  if (det) both((sg) => {
    const dd = sp.doors, w = det === 2 ? 0.008 : 0.014, off = det === 2 ? 0.0016 : 0.004, vl = (u, y0, y1, n = 6) => Array.from({ length: n + 1 }, (_, k) => [u, lerp(y0, y1, k / n)]), sy = sp.sill + 0.075;
    dd.forEach((u, k) => { const last = k === dd.length - 1 && !sp.bed, yb = yB(u) - 0.004; if (last && u + 0.05 > sp.uR - ra) { const r = ra + 0.045, P = []; const a1 = Math.acos(clamp((sp.uR - u) / r, -1, 1)); for (let i = 0; i <= 8; i++) { const a = lerp(0.12, a1, i / 8); P.push([sp.uR - r * Math.cos(a), wcy + r * Math.sin(a)]); } const y1 = P[8][1]; P.unshift([sp.uR - r, sy]); for (let i = 1; i <= 4; i++) P.push([u, lerp(y1, yb, i / 4)]); ribbon(S, sg, P, w, off, CM.seam); } else ribbon(S, sg, vl(u, sy, yb), w, off, CM.seam); });
    ribbon(S, sg, Array.from({ length: 7 }, (_, k) => [lerp(dd[0], Math.min(dd[dd.length - 1], sp.uR - ra - 0.045), k / 6), sy]), w, off, CM.seam);
    if (sp.bed) ribbon(S, sg, vl(sp.bed[0], sp.sill + 0.01, yB(3) - 0.002), 0.022, 0.003, CM.seam);
    dd.slice(1).forEach((u, k) => { const uh = u - (sp.face === 'van' && k ? -0.85 : 0.12), y = yB(uh) - (sp.rs + 0.055), m = sp.trim === 'chrome' ? CM.chrome : CM.black; if (det === 2) { patch(S, sg, uh - 0.07, uh + 0.07, y - 0.02, y + 0.02, 0.002, CM.seam); strip(S, sg, uh - 0.062, uh + 0.062, y, 0.024, 0.02, m, 2); } else patch(S, sg, uh - 0.065, uh + 0.065, y - 0.014, y + 0.014, 0.012, m, null, 1); });
    if (!wood && f !== 'deacon' && !sp.cruiser) { const y = sp.yT + 0.015, a = sp.uF + ra + 0.03, b = sp.uR - ra - 0.03; strip(S, sg, a, b, y, 0.042, 0.012, sp.trim === 'chrome' && !sp.bed ? CM.chrome : CM.black, 6); if (det === 2 && sp.trim === 'chrome' && !sp.bed) strip(S, sg, a + 0.01, b - 0.01, y, 0.018, 0.0145, CM.black, 6); if (!sp.bed) { strip(S, sg, 0.3, sp.uF - ra - 0.02, y, 0.042, 0.012, sp.trim === 'chrome' ? CM.chrome : CM.black, 3); strip(S, sg, sp.uR + ra + 0.02, L - 0.3, y, 0.042, 0.012, sp.trim === 'chrome' ? CM.chrome : CM.black, 3); } }
    if (wood) for (const y of [sp.yT, null]) { const N = 26, P = Array.from({ length: N + 1 }, (_, k) => { const u = lerp(0.36, L - 0.1, k / N); return [u, y === null ? yB(u) - sp.rs - 0.012 : Math.max(y, yl(u) + 0.012)]; }); ribbon(S, sg, P, 0.02, 0.006, CM.chrome); }
    if (f === 'deacon') { strip(S, sg, 0.12, L - 0.14, 0.77, 0.014, 0.01, CM.chrome, 14); strip(S, sg, sp.uF + ra + 0.02, sp.uR - ra - 0.02, sp.sill + 0.05, 0.035, 0.01, CM.chrome, 6); }
    if (sp.trim === 'chrome' && det === 2) for (const [aw, ah] of arch) { const P = []; for (let k = 0; k <= 16; k++) { const u = aw - (ra + 0.008) * Math.cos(Math.PI * k / 16); P.push([u, Math.max(sillY(u) + 0.002, wcy + (ra * ah + 0.008) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - aw) / (ra + 0.008), 2.3)), 1 / 2.3))]); } ribbon(S, sg, P, 0.014, 0.004, CM.chrome); }
    if (sp.flare) for (const [aw, ah] of arch) { const n = det === 2 ? 18 : 10; grid((i, j) => {   // a rubber lip that follows the arch: it grows out of the fender, turns over, and stops where the body stops
      const t = Math.PI * i / n, c = Math.cos(t), k = [0, 0.005, 0.04, 0.056][j], u = clamp(aw - (ra + k) * c, 0.02, L - 0.02), y = Math.max(sillY(u) + 0.004, wcy + (ra * ah + k) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(c), 2.3)), 1 / 2.3)), e = smooth(0, 0.16, i / n) * smooth(0, 0.16, 1 - i / n), w = [-0.95, -0.6, 0.5, 0.8][j];
      return [[sg * (S(u, clamp(y, sp.sill, yB(u))) + [0.001, 0.034, 0.032, 0.002][j] * (0.25 + 0.75 * e)), y, zf(u)], [sg * [0.3, 0.8, 0.85, 0.6][j], w * Math.sin(t), w * c]]; }, n, 3, CM.black); }
    // mirrors on their stalks
    { const u = lineAt(edgeF, yB(uL0) + 0.05) + 0.14, y = yB(u) + 0.075, x = G(u, y), m = sp.trim === 'chrome' ? CM.chrome : sp.face === 'round' ? CM.paint : CM.black, big = sp.bed || sp.face === 'suv' ? 1.25 : 1; pad(sg * (x + 0.125 * big), y + 0.01, zf(u), 0.085 * big, 0.055 * big, 0.04, m, 0, 0.4, det === 2 ? 10 : 6, det === 2 ? 6 : 4); if (det === 2) { rod([sg * (x - 0.01), y - 0.045, zf(u)], [sg * (x + 0.08), y - 0.02, zf(u)], 0.014, m); face(sg * (x + 0.125 * big), y + 0.01, zf(u) - 0.041, 0.145 * big, 0.085 * big, -1, CM.head); } }
    if (det === 2) { // hood and trunk lines, the filler flap
      const hx = (u) => sg * (xE(u) - 0.045); topRibbon(Array.from({ length: 11 }, (_, k) => { const u = lerp(sp.lipF + 0.005, ucF(xE(1)) - 0.03, k / 10); return [u, hx(u)]; }), 0.007, 0.0016, CM.seam); if (!sp.bed && !sp.back) topRibbon(Array.from({ length: 9 }, (_, k) => { const u = lerp(ucR(xE(4)) + 0.05, L - sp.lipR, k / 8); return [u, sg * (xE(u) - 0.06)]; }), 0.007, 0.0016, CM.seam);
      if (sg < 0) { const u0 = sp.uR + (sp.bed ? -0.62 : ra * 0.4), y0 = sp.bed ? 0.86 : yB(sp.uR) - 0.17; ribbon(S, sg, [[u0 - 0.075, y0 - 0.06], [u0 + 0.075, y0 - 0.06], [u0 + 0.075, y0 + 0.06], [u0 - 0.075, y0 + 0.06], [u0 - 0.075, y0 - 0.06]], 0.006, 0.0016, CM.seam); } }
  });
  if (det) { const e = 0.9; grid((i, j) => { const x = (i / 10 - 0.5) * 2 * sp.gb * e, u = ucF(x) - (j ? 0.004 : 0.085); return [[x, topY(u, x) + 0.005, zf(u)], [0, 1, 0.1]]; }, 10, 1, CM.black); }
  if (det === 2) {
    for (const x of [-0.42, 0.18]) { const A = WS.P(x, 0.05), B = WS.P(x + 0.42, 0.3); rod([A[0], A[1] + 0.012, A[2] + 0.016], [B[0], B[1] + 0.012, B[2] + 0.016], 0.006, CM.black, 4); }
    rod([H2 - 0.16, yB(1) + 0.01, zf(sp.cA - 0.35)], [H2 - 0.17, yB(1) + 0.78, zf(sp.cA - 0.18)], 0.0028, CM.chrome, 4);
    rod([-0.55, 0.3, R0 + 0.35], [-0.55, 0.28, R0 - 0.05], 0.026, CM.under, 7); if (sp.bed || sp.face === 'suv') both((s) => box(s * (H2 - 0.16), 0.36, zf(sp.uR + ra + 0.05), 0.26, 0.3, 0.012, CM.rubber)); // tailpipe, mud flaps
    if (sp.rack) both((s) => { const x = sp.gr - 0.09, y = roofY(sp.rC - 0.5) + 0.05, a = zf(sp.rA + 0.55), b = zf(sp.rC - 0.2); rod([s * x, y, a], [s * x, y, b], 0.013, sp.trim === 'chrome' ? CM.chrome : CM.black, 6); for (let k = 0; k < 4; k++) { const z = lerp(a, b, k / 3); rod([s * x, y, z], [s * x, y - 0.06, z], 0.012, CM.black, 5); if (s > 0) rod([-x, y, z], [x, y, z], 0.01, sp.trim === 'chrome' ? CM.chrome : CM.black, 5); } });
  }
  if (sp.cruiser) { both((sg) => { strip(S, sg, 0.42, L - 0.2, sp.yT + 0.13, 0.05, 0.004, CM.stripe, 12); if (det) { const u = (sp.doors[0] + sp.doors[1]) / 2; patch(S, sg, u - 0.17, u + 0.17, 0.44, 0.78, 0.006, CM.decal, CUV.star, 3, 2); patch(S, sg, sp.uR - 0.5, sp.uR + 0.5, 0.83, 0.94, 0.005, CM.decal, CUV.sheriff, 6); } }); face(0, 0.885, R0 - 0.002, 0.6, 0.06, -1, CM.decal, CUV.sheriff);
    if (det === 2) { both((s) => { box(s * 0.3, 0.6, F0 + bd + 0.07, 0.05, 0.42, 0.05, CM.black); }); for (const y of [0.52, 0.76]) box(0, y, F0 + bd + 0.075, 0.7, 0.05, 0.05, CM.black); both((s) => { const p = WS.P(s, 0.2); tubeZ(p[0] + s * 0.09, p[1] + 0.06, p[2] - 0.02, 0.07, 0.07, 1, CM.black, CM.head, CUV.round, 12); }); } }

  // ---- the cabin: floor, door cards, dashboard, wheel, seats
  if (q === 0) {
    const a = sp.cA + 0.12, b = sp.bed ? sp.cC - 0.03 : sp.back ? L - 0.16 : sp.cC + 0.05, fl = sp.sill + 0.05, yb = yB((a + b) / 2), xw = sp.gb - 0.035, sh = sp.bed ? 0.18 : 0;
    grid((i, j) => [[(j * 2 - 1) * xw, fl, zf(lerp(a, b, i))], [0, 1, 0]], 1, 1, CM.trim); both((s) => { grid((i, j) => { const u = lerp(a, b, i / 4); return [[s * (j ? gbU(u) - 0.02 : xw), j ? yB(u) - 0.002 : fl, zf(u)], [-s, 0.1, 0]]; }, 4, 1, CM.trim); }); grid((i, j) => [[(i * 2 - 1) * xw, j ? yb : fl, zf(a)], [0, 0, -1]], 1, 1, CM.trim); grid((i, j) => [[(i * 2 - 1) * xw, j ? yb : fl, zf(b)], [0, 0, 1]], 1, 1, CM.trim);
    pad(0, yb - 0.1, zf(sp.cA + 0.28), xw - 0.01, 0.12, 0.24, CM.dash, 0, 0.25); face(0.37, yb - 0.06, zf(sp.cA + 0.54), 0.36, 0.12, -1, CM.gauge, CUV.gauges);
    { const wx = 0.36, wy = yb - 0.05, wz = zf(sp.cA + 0.66), R = 0.185, t = 0.45, n = 18; grid((i, j) => { const f2 = i / n * 6.2832, g2 = j / 5 * 6.2832, r = R + Math.cos(g2) * 0.014, d = Math.sin(g2) * 0.014, y = Math.sin(f2) * r, x = Math.cos(f2) * r; return [[wx + x, wy + y * Math.cos(t) - d * Math.sin(t) * -1, wz + y * Math.sin(t) - d * Math.cos(t)], [Math.cos(f2) * Math.cos(g2), Math.sin(f2) * Math.cos(g2) * Math.cos(t) + Math.sin(g2) * Math.sin(t), Math.sin(f2) * Math.cos(g2) * Math.sin(t) - Math.sin(g2) * Math.cos(t)]]; }, n, 5, CM.dash); rod([wx - R, wy, wz], [wx + R, wy, wz], 0.014, CM.dash); rod([wx, wy, wz], [wx, wy - 0.12, wz + 0.26], 0.025, CM.dash, 6); }
    const seat = (u, xs, w2) => { for (const x of xs) { pad(x, fl + 0.2 + sh, zf(u), w2, 0.1, 0.25, CM.seat); pad(x, fl + 0.5 + sh, zf(u + 0.27), w2, 0.3, 0.075, CM.seat, -0.22); pad(x, fl + 0.88 + sh, zf(u + 0.36), Math.min(0.13, w2), 0.075, 0.045, CM.seat, -0.15); } }, u1 = sp.cA + (sp.bed ? 0.98 : 1.0);
    if (sp.bed) seat(u1, [0], xw - 0.06); else seat(u1, [-0.37, 0.37], 0.25); if (!sp.bed) { const u2 = Math.min(u1 + 0.98, sp.back ? 9 : sp.cC - 0.6); if (sp.back) seat(u2, [0], xw - 0.08); else { pad(0, fl + 0.19, zf(u2), xw - 0.08, 0.1, 0.26, CM.seat); pad(0, fl + 0.41, zf(u2 + 0.24), xw - 0.08, 0.25, 0.07, CM.seat, -0.22); } if (sp.seats > 2) seat(u2 + 0.92, [0], xw - 0.08); if (!sp.back) grid((i, j) => [[(j * 2 - 1) * xw, yB(sp.cC - 0.3) - 0.03, zf(lerp(u2 + 0.28, sp.cC + 0.06, i))], [0, 1, 0]], 1, 1, CM.trim); }
  }
  // ---- far away the wheels are part of the body
  if (q === 2) for (const w of [sp.uF, sp.uR]) both((s) => { const n = 10, x0 = S(w, wcy) - 0.035; grid((i, j) => { const f2 = i / n * 6.2832; return [[s * (x0 - j * 0.2), wcy + Math.sin(f2) * sp.wr, zf(w) + Math.cos(f2) * sp.wr], [0, Math.sin(f2), Math.cos(f2)]]; }, n, 1, CM.tyre); grid((i, j) => { const f2 = i / n * 6.2832, r = [0, sp.wr * 0.6, sp.wr][j]; return [[s * x0, wcy + Math.sin(f2) * r, zf(w) + Math.cos(f2) * r], [s, 0, 0]]; }, n, 2, (i, j) => (j ? CM.tyre : CM.steel)); });
  const geo = (B) => { const g = new THREE.BufferGeometry(), n = B.P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(B.P, 3)); const N = new Int8Array(n * 4), C2 = new Uint8Array(n * 4), S2 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(B.N[i * 3 + k] * 127); C2[i * 4 + k] = Math.round(Math.sqrt(B.C[i * 3 + k]) * 255); } S2[i * 4] = B.S[i * 3] * 255; S2[i * 4 + 1] = B.S[i * 3 + 1] * 255; S2[i * 4 + 2] = B.S[i * 3 + 2];
    S2[i * 4 + 3] = 255 * clamp((Math.min(...[sp.uF, sp.uR].map((w) => Math.hypot(B.P[i * 3 + 1] - wcy, B.P[i * 3 + 2] - zf(w)))) - sp.ra) / 0.5, 0, 1); }   // how far from the lip of a wheel arch: that is where the salt sits and the rust starts
    g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.T, 2)); g.setAttribute('aCol', new THREE.BufferAttribute(C2, 4, true)); g.setAttribute('aSurf', new THREE.BufferAttribute(S2, 4)); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(B.I, 1) : new THREE.Uint16BufferAttribute(B.I, 1)); return g; };
  return { geo: geo(opaque), glass: q === 0 ? geo(clear) : null, wheels: [sp.uF, sp.uR].map((w) => ({ z: zf(w), x: S(w, wcy) - 0.035 })), tris: opaque.I.length / 3 };
}
// one wheel, its outer face toward +x
function wheelBuild(kind, hi) {
  const P = [], N = [], T = [], C2 = [], S2 = [], I = [], n = hi ? 26 : 12, wu = (CUV.white[0] + CUV.white[2]) / 2, wv = (CUV.white[1] + CUV.white[3]) / 2, uvw = CUV.wheel(kind), rim = kind === 0 ? 0.6 : 0.62;
  const ring = (r, x, nr, nx, m, tex) => { const s = P.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, c = Math.cos(a), q = Math.sin(a); P.push(x, q * r, c * r); const l = Math.hypot(nr, nx); N.push(nx / l, q * nr / l, c * nr / l); if (tex) T.push(lerp(uvw[0], uvw[2], 0.5 + c * r / rim / 2), lerp(uvw[1], uvw[3], 0.5 + q * r / rim / 2)); else T.push(wu, wv); C2.push(...m.c.map((v) => Math.round(Math.sqrt(v) * 255)), 255); S2.push(m.r * 255, m.m * 255, m.g, 0); } return s; };
  const link = (a, b) => { for (let i = 0; i < n; i++) { const t = [a + i, b + i, b + i + 1, a + i, b + i + 1, a + i + 1]; for (let k = 0; k < 6; k += 3) { const g = (v, c) => P[v * 3 + c], [x, y, z] = [t[k], t[k + 1], t[k + 2]], u = [g(y, 0) - g(x, 0), g(y, 1) - g(x, 1), g(y, 2) - g(x, 2)], v = [g(z, 0) - g(x, 0), g(z, 1) - g(x, 1), g(z, 2) - g(x, 2)], c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], d = c[0] * N[x * 3] + c[1] * N[x * 3 + 1] + c[2] * N[x * 3 + 2]; if (Math.hypot(...c) < 1e-9) continue; d >= 0 ? I.push(x, y, z) : I.push(x, z, y); } } };
  const run = (pts, m, tex) => { let p = -1; for (const [r, x, nr, nx] of pts) { const s = ring(r, x, nr, nx, m, tex); if (p >= 0) link(p, s); p = s; } };   // radii as a share of the tyre's radius
  run([[0.62, 0.0, -0.3, 1], [0.66, 0.012, -0.1, 1], [0.8, 0.02, 0.1, 1], [0.92, 0.012, 0.5, 1], [0.975, -0.004, 1, 0.8], [1, -0.03, 1, 0.12]], CM.tyre); run([[1, -0.03, 1, 0], [1, -0.17, 1, 0], [0.96, -0.2, 0.7, -0.7], [0.7, -0.205, 0, -1]], CM.tyre2);
  if (kind === 1 || kind === 3) { if (hi) run([[0.735, 0.0195, 0, 1], [0.79, 0.0225, 0, 1]], CM.white); }
  if (hi) for (const g of [-0.07, -0.13]) run([[1.002, g + 0.006, 1, 0], [1.002, g - 0.006, 1, 0]], CM.seam);
  run(kind === 0 ? [[0.62, -0.004, -0.6, 0.8], [0.58, 0.004, 0, 1], [0.54, -0.03, -0.7, 0.7], [0.4, -0.036, 0, 1], [0.27, -0.02, 0.4, 1], [0.24, 0.004, 0.8, 0.6], [0.12, 0.016, 0.2, 1], [0, 0.02, 0, 1]] : [[0.63, 0.0, -0.6, 0.8], [0.6, 0.01, 0, 1], [0.54, 0.0, -0.35, 1], [0.24, 0.004, 0.1, 1], [0.2, 0.014, 0.5, 1], [0, 0.024, 0, 1]], kind === 0 ? CM.steel : CM.cover, true);
  const g = new THREE.BufferGeometry(), c = P.length / 3, N8 = new Int8Array(c * 4); for (let i = 0; i < c; i++) for (let k = 0; k < 3; k++) N8[i * 4 + k] = Math.round(N[i * 3 + k] * 127);
  for (let i = 0; i < c; i++) P[i * 3] *= 1;   // the width is in metres already; the radius is scaled per car
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N8, 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('aCol', new THREE.BufferAttribute(Uint8Array.from(C2), 4, true)); g.setAttribute('aSurf', new THREE.BufferAttribute(Uint8Array.from(S2), 4)); g.setIndex(I); return g;
}
// ---------- the one material they all share ----------
// What a car or a window mirrors is mostly the town: a dark, ragged skyline of roofs and firs under a bright sky. The sky map has no buildings in it, so they are cut out here.
const SKYLINE_GLSL = `
  float skylineCut( vec3 r, float rough ) { float e = r.y / max( length( r.xz ), 1e-3 ), az = atan( r.z, r.x ) * 0.318; float h = 0.05 + 0.34 * texture2D( uNoise, vec2( az * 0.9, 0.37 ), 2.5 ).b + 0.1 * texture2D( uNoise, vec2( az * 5.0, 0.71 ), 2.0 ).g; float w = 0.02 + rough * 0.5; return mix( 0.3, 1.0, max( smoothstep( h - w, h + w, e ), 1.0 - smoothstep( - 0.06 - w, 0.0, e ) * 1.0 ) ); }`;
function carPatch(m, clear) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNoise = U.noise; sh.uniforms.uWetG = U.wet; sh.uniforms.uTimeC = U.time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aCol, aSurf, iPaint, iPaint2, iLamp; varying vec4 vSurfC, vColC, vLampC; varying vec3 vLP, vWN; varying float vReg;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
      vReg = aSurf.z; vSurfC = vec4( aSurf.xy / 255.0, iPaint.w, iPaint2.w ); vColC = vec4( aCol.rgb * aCol.rgb, aSurf.w / 255.0 ); vLP = position; vWN = normal; vLampC = iLamp;
      if ( aSurf.z > 0.5 && aSurf.z < 1.5 ) vColC.rgb *= iPaint.rgb; if ( aSurf.z > 5.5 && aSurf.z < 6.5 ) vColC.rgb *= iPaint2.rgb;
      if ( aSurf.z > 6.5 && aSurf.z < 7.5 ) vMapUv = vec2( ( floor( iLamp.w ) * 128.0 + 1.0 + uv.x * 126.0 ) / 1024.0, 1.0 - ( 63.0 - uv.y * 62.0 ) / 1024.0 );`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vSurfC, vColC, vLampC; varying vec3 vLP, vWN; varying float vReg; uniform sampler2D uNoise; uniform float uWetG, uTimeC; float cWet, cDirt, cPaint; ${SKYLINE_GLSL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      cPaint = ( ( vReg > 0.5 && vReg < 1.5 ) || ( vReg > 5.5 && vReg < 6.5 ) ) ? 1.0 : 0.0; diffuseColor.rgb *= vColC.rgb;
      { vec4 n1 = texture2D( uNoise, vLP.zy * vec2( 0.31, 0.43 ) + vSurfC.z ), n2 = texture2D( uNoise, ( abs( vWN.y ) > 0.6 ? vLP.xz : vLP.zy ) * 1.7 + vSurfC.z * 3.0 ); float age = vSurfC.w, out1 = vReg > 7.5 ? 0.0 : 1.0; cWet = uWetG * out1;
        cDirt = out1 * smoothstep( 0.78, 0.22, vLP.y + ( n1.b - 0.5 ) * 0.5 ) * ( 0.25 + 0.75 * age ) * ( 0.45 + 0.8 * n2.g ); if ( vReg > 1.5 && vReg < 2.5 ) cDirt = 0.1 * age * n2.g;
        if ( cPaint > 0.5 ) { float flat1 = smoothstep( 0.55, 0.95, vWN.y ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.18 + 0.02, flat1 * age * n1.g * 0.55 );
          /* rust: along the sills, the foot of the doors and the lips of the wheel arches, with the paint lifting and stained round it. Higher up only a scab here and there */
          float at = max( smoothstep( 0.6, 0.3, vLP.y ), 1.0 - smoothstep( 0.02, 0.34, vColC.w ) ) * ( 1.0 - flat1 ), rv = n2.b * 0.5 + n1.g * 0.35 + texture2D( uNoise, vLP.zy * 5.3 ).g * 0.15 - 0.34 * ( 1.0 - at ), rt = mix( 0.68, 0.53, smoothstep( 0.5, 1.0, age ) ), old = smoothstep( 0.42, 0.6, age );
          diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.78, 0.56, 0.4 ), smoothstep( rt - 0.07, rt + 0.01, rv ) * old * 0.75 );
          float ru = smoothstep( rt, rt + 0.035, rv ) * old; diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.17, 0.064, 0.022 ), vec3( 0.055, 0.026, 0.016 ), smoothstep( rt + 0.01, rt + 0.13, rv + ( n2.r - 0.5 ) * 0.1 ) ), ru ); cDirt = max( cDirt, ru * 0.8 ); }
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.105, 0.092, 0.074 ), clamp( cDirt, 0.0, 1.0 ) * 0.62 );
        diffuseColor.rgb *= mix( 0.62, 1.0, smoothstep( 0.2, 0.62, vLP.y ) ); }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = vSurfC.x; if ( cPaint > 0.5 ) roughnessFactor += 0.24 * vSurfC.w * smoothstep( 0.4, 0.95, vWN.y ); roughnessFactor = mix( roughnessFactor, 0.85, clamp( cDirt, 0.0, 1.0 ) * 0.75 ); roughnessFactor = mix( roughnessFactor, min( roughnessFactor, 0.2 + roughnessFactor * 0.25 ), cWet * 0.8 );`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurfC.y * ( 1.0 - clamp( cDirt, 0.0, 1.0 ) * 0.7 );')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if ( cWet > 0.05 && vReg < 7.5 ) { bool lid = abs( vWN.y ) > 0.5; vec2 q = lid ? vLP.xz * 7.0 : vLP.zy * vec2( 9.0, 1.3 ); vec3 b = texture2D( uNoise, q ).rgb - 0.5, b2 = texture2D( uNoise, vLP.zy * ( lid ? 0.0 : 5.0 ) + vLP.xz * ( lid ? 23.0 : 0.0 ) ).rgb - 0.5; float vd = length( vViewPosition );   // beads and thin trickles, a finger wide: wider or deeper and a low light breaks into scallops along the doors
        vec2 bn = b.xy * 0.085 * ( 1.0 - smoothstep( 5.0, 16.0, vd ) ) + b2.xy * 0.11 * ( 1.0 - smoothstep( 2.0, 7.0, vd ) ); normal = normalize( normal + vec3( bn, 0.0 ) * cWet ); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if ( vReg > 2.5 && vReg < 3.5 ) totalEmissiveRadiance += vec3( 1.0, 0.86, 0.64 ) * vLampC.x * ( 0.35 + diffuseColor.r ); if ( vReg > 3.5 && vReg < 4.5 ) totalEmissiveRadiance += vec3( 1.0, 0.022, 0.012 ) * vLampC.y * ( 0.25 + diffuseColor.r * 1.6 ); if ( vReg > 4.5 && vReg < 5.5 ) totalEmissiveRadiance += vec3( 1.0, 0.34, 0.03 ) * vLampC.z;`)
      .replace('#include <lights_fragment_maps>', `{ vec3 rv = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix ); float sk = vReg > 7.5 ? 0.2 : skylineCut( rv, material.roughness );
      #if defined( RE_IndirectSpecular ) && defined( USE_ENVMAP )
        radiance += getIBLRadiance( geometryViewDir, normal, material.roughness ) * sk;
      #endif
      #if defined( RE_IndirectDiffuse ) && defined( USE_ENVMAP ) && defined( STANDARD )
        iblIrradiance += getIBLIrradiance( normal ) * ( vReg > 7.5 ? 0.3 : mix( 0.55, 1.0, smoothstep( 0.1, 0.8, vLP.y ) ) );
      #endif
      }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if ( vReg > 7.5 ) { reflectedLight.directDiffuse *= 0.3; reflectedLight.directSpecular *= 0.1; }`);
    if (clear) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{ float s1 = max( totalSpecular.r, max( totalSpecular.g, totalSpecular.b ) ); float al = clamp( 0.42 + s1 * 0.9, 0.0, 0.96 ); gl_FragColor = vec4( totalSpecular + totalDiffuse * al, al ); }`).replace('#include <fog_fragment>', `#ifdef USE_FOG
      gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * gl_FragColor.a, alrgarFog( vFogWorldPos ) );
      #endif`);
  };
  m.customProgramCacheKey = () => 'car' + (clear ? 'G' : ''); return m;
}
// ---------- the fleet ----------
const CARSYS = { list: [], kinds: {}, wheels: {}, ready: false, N: 170, far: 330 };
// faded, ordinary paint: maroon, slate, champagne, forest green, faded red, brown, silver, navy, tan
const CAR_PAINTS = [0x4a1a1c, 0x3a4756, 0xa89c80, 0x26382c, 0x7a2420, 0x4a3626, 0x9aa0a4, 0x1c2840, 0x8a7a58];
const CAR_NEUTRAL = [0xb9bab4, 0x161719, 0x9aa0a4, 0x6a2028, 0x2c4a5c, 0x7c8890, 0x54402c, 0xc2bca8];
function carKind(type, r) { if (type === 'truck') return r() < 0.84 ? 'pickup' : 'suv'; if (type === 'deacon' || CARK[type]) return type; const t = r(); return t < 0.33 ? 'square' : t < 0.55 ? 'round' : t < 0.7 ? 'wagon' : t < 0.83 ? 'hatch' : t < 0.92 ? 'suv' : 'van'; }
function carRecord(type, paintHex, seed, opts = {}) {
  const r = mulberry32((seed * 2654435761) >>> 0), kind0 = opts.kind || carKind(type, r), plain = kind0 === 'deacon' || kind0 === 'cruiser' || opts.plain, kind = kind0 === 'wagon' && r() < 0.4 ? 'woody' : kind0;
  if (kind === 'woody' && !CARK.woody) CARK.woody = Object.assign({}, CARK.wagon, { wood: true });
  const hex = plain ? paintHex : r() < 0.3 ? CAR_NEUTRAL[(r() * CAR_NEUTRAL.length) | 0] : paintHex, col = new THREE.Color(hex), hsl = {}; if (!plain) { col.getHSL(hsl); col.setHSL(hsl.h + (r() - 0.5) * 0.015, hsl.s * (0.8 + r() * 0.3), clamp(hsl.l * (0.88 + r() * 0.26), 0.01, 0.8)); }
  const age = opts.age ?? (kind === 'deacon' ? 0.12 : kind === 'cruiser' ? 0.25 : clamp(0.2 + r() * 0.75 + (kind === 'pickup' ? 0.1 : 0) - (kind === 'round' ? 0.25 : 0), 0.05, 1)), two = kind === 'pickup' && !plain && r() < 0.45 ? new THREE.Color(r() < 0.6 ? 0xb8b09a : 0x2a2c2e) : col;
  return { kind, paint: col, paint2: two, age, seed: r(), plate: (r() * 8) | 0, steer: r() < 0.4 ? (r() - 0.5) * 0.9 : (r() - 0.5) * 0.08, wheel: kind === 'pickup' ? (r() < 0.75 ? 0 : 2) : CARK[kind].wheel, spin: r() * 6, lamp: [0, 0, 0], m: null, obj: null, on: null, x: 0, y: 0, z: 0 };
}
let _carSeed = 1;
function placeCar(type, x, z, ry, paintHex, opts = {}) {
  if (type === 'sedan' && !opts.prop) rr(4.9, 5.5);                    // the old generator drew its length here; the draw stays so that everything placed after it stays put
  let y = opts.y ?? 0.02; const q = new THREE.Quaternion().setFromAxisAngle(UP, ry);
  if (opts.slope) { // sit the wheels on the ground and tilt with it
    const fx = Math.sin(ry), fz = Math.cos(ry), lx = Math.cos(ry), lz = -Math.sin(ry), g = (a, b) => groundHeight(x + fx * a + lx * b, z + fz * a + lz * b);
    const hf = g(1.45, 0), hb = g(-1.45, 0), hp = g(0, 0.75), hn = g(0, -0.75);
    y = (hf + hb + hp + hn) / 4 + 0.02; opts.sa = (hf - hb) / 2.9; opts.sb = (hp - hn) / 1.5; q.setFromEuler(new THREE.Euler(-Math.atan2(hf - hb, 2.9), ry, Math.atan2(hp - hn, 1.5), 'YXZ'));
  }
  if (!opts.prop) PARKED.push({ x, z, ry, type, y, sa: opts.sa || 0, sb: opts.sb || 0 });   // prop: up on a hoist, under a tarp: not in the street's books
  const rec = carRecord(type, paintHex, opts.prop ? 9001 + PARKED.length : _carSeed++ * 7 + 3, opts); rec.m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, ONE); rec.x = x; rec.y = y; rec.z = z; rec.on = opts.on || null; CARSYS.list.push(rec); if (opts.prop) return rec;
  const hw = 1.1, hl = 2.8, s = Math.abs(Math.sin(ry)) > 0.5; COLLIDERS.push({ x0: x - (s ? hl : hw), x1: x + (s ? hl : hw), z0: z - (s ? hw : hl), z1: z + (s ? hw : hl) }); return rec;
}
function carMover(type, paintHex, i) { // a car that drives: an empty holder that the traffic code moves
  if (type === 'sedan') rr(4.9, 5.5);
  const obj = new THREE.Group(); obj.visible = false; scene.add(obj); const rec = carRecord(type, paintHex, 5000 + i * 13, i === 0 ? { kind: 'cruiser' } : {}); rec.obj = obj; rec.steer = 0; obj.userData.car = rec; CARSYS.list.push(rec); return obj;
}
function buildFleet() { // after every car has been placed: one instanced mesh per body style and level
  const S = CARSYS; buildCarSheet(); S.mat = carPatch(new THREE.MeshStandardMaterial({ map: CARTEX.tex, envMapIntensity: 1.25 })); S.glassMat = carPatch(new THREE.MeshStandardMaterial({ map: CARTEX.tex, envMapIntensity: 1.35, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }), true);
  const inst = (geo, mat, n, shadow) => { for (const k of ['iPaint', 'iPaint2', 'iLamp']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); } const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; };
  const cnt = {}; for (const c of S.list) cnt[c.kind] = (cnt[c.kind] || 0) + 1;
  for (const k of Object.keys(cnt)) { const sp = CARK[k], lods = [0, 1, 2].map((q) => carBuild(sp, q)); S.kinds[k] = { sp, wheels: lods[0].wheels, body: lods.map((l) => inst(l.geo, S.mat, cnt[k], true)), glass: inst(lods[0].glass, S.glassMat, Math.min(cnt[k], 24), false), tris: lods.map((l) => l.tris) }; S.kinds[k].glass.renderOrder = 2; }
  for (let k = 0; k < 4; k++) S.wheels[k] = [inst(wheelBuild(k, true), S.mat, 160, true), inst(wheelBuild(k, false), S.mat, 400, true)];
  { const c = mkCanvas(64, 128), g = c.getContext('2d'), im = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const u = Math.abs(x - 31.5) / 32, v = Math.abs(y - 63.5) / 64, a = Math.pow(1 - smooth(0.5, 1, u), 1.3) * Math.pow(1 - smooth(0.74, 1, v), 1.3); im.data[(y * 64 + x) * 4 + 3] = 255 * a; } g.putImageData(im, 0, 0);
    const t = toTex(c, { srgb: false, repeat: false }), q = new THREE.PlaneGeometry(1, 1, 4, 6); q.rotateX(-Math.PI / 2); const sm = new THREE.MeshBasicMaterial({ color: 0x000000, map: t, transparent: true, opacity: 0.86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
    for (const k of ['iHa', 'iHb', 'iHc']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(S.N * 3), 3); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute(k, a); }   // the ground under a parked car, three heights by three: the shade lies on it like a cloth
    sm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 iHa, iHb, iHc;`).replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec2 p = position.xz; vec3 lx = vec3( 2.0 * p.x * ( p.x - 0.5 ), 1.0 - 4.0 * p.x * p.x, 2.0 * p.x * ( p.x + 0.5 ) ), lz = vec3( 2.0 * p.y * ( p.y - 0.5 ), 1.0 - 4.0 * p.y * p.y, 2.0 * p.y * ( p.y + 0.5 ) ); transformed.y += dot( lz, vec3( dot( lx, iHa ), dot( lx, iHb ), dot( lx, iHc ) ) ); }`).replace('#include <project_vertex>', `#include <project_vertex>
      { float ey = cameraPosition.y - ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).y; mvPosition.xyz *= 1.0 - clamp( 0.065 / max( 0.4, ey ), 0.0, 0.12 ); gl_Position = projectionMatrix * mvPosition; }   /* straight toward the eye, so it does not move in the picture, yet lies on top of a layer of gravel */`); }; sm.customProgramCacheKey = () => 'carshade';
    S.shade = new THREE.InstancedMesh(q, sm, S.N); S.shade.count = 0; S.shade.frustumCulled = false; S.shade.renderOrder = 1; S.shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(S.shade); }
  S.meshes = [...Object.values(S.kinds).flatMap((k) => [...k.body, k.glass]), ...Object.values(S.wheels).flat()]; S.ready = true;
}
const NOHS = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
function underCar(m, K) {   // how far the ground lies above or below the plane the wheels stand on
  const v = new THREE.Vector3(), g = (x, z) => { v.set(x, 0, z).applyMatrix4(m); return Math.max(drawnHeight(v.x, v.z), groundHeight(v.x, v.z, v.y + 0.4)) - v.y; }; let o = 0; for (const w of K.wheels) for (const s of [-1, 1]) o += g(s * w.x, w.z) / 4;
  return [-0.5, 0, 0.5].map((z) => [-0.5, 0, 0.5].map((x) => clamp(g(x * (K.sp.W + 0.55), z * (K.sp.L + 0.75)) - o, -0.4, 0.12)));
}
const _kwA = new THREE.Matrix4(), _kwB = new THREE.Matrix4(), _kwQ = new THREE.Quaternion(), _kwE = new THREE.Euler(), _kwP = new THREE.Vector3(), _kwS = new THREE.Vector3(), _kwF = new THREE.Frustum(), _kwM = new THREE.Matrix4(), _kwC = new THREE.Sphere(new THREE.Vector3(), 3.2);
function updateFleet() {
  const S = CARSYS; if (!S.ready) return; const cam = camera.position, big = P().tex >= 1024, d0 = big ? 24 : 13, d1 = big ? 85 : 42; for (const m of S.meshes) m.count = 0;
  S.shade.count = 0;
  _kwF.setFromProjectionMatrix(_kwM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const put = (M, m, c) => { const i = M.count; if (i >= M.instanceMatrix.count) return; M.setMatrixAt(i, m); const a = M.geometry.attributes, p = a.iPaint.array, q = a.iPaint2.array, l = a.iLamp.array, o = i * 4; p[o] = c.paint.r; p[o + 1] = c.paint.g; p[o + 2] = c.paint.b; p[o + 3] = c.seed; q[o] = c.paint2.r; q[o + 1] = c.paint2.g; q[o + 2] = c.paint2.b; q[o + 3] = c.age; l[o] = c.lamp[0]; l[o + 1] = c.lamp[1]; l[o + 2] = c.lamp[2]; l[o + 3] = c.plate; M.count = i + 1; };
  for (const c of S.list) {
    let m = c.m; if (c.obj) { if (!c.obj.visible) continue; c.obj.updateMatrix(); m = c.obj.matrix; c.x = c.obj.position.x; c.y = c.obj.position.y; c.z = c.obj.position.z; } else if (c.on && !c.on()) continue;
    const dx = c.x - cam.x, dy = c.y - cam.y, dz = c.z - cam.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > S.far * S.far) continue; if (d2 > 8100) { _kwC.center.set(c.x, c.y + 0.7, c.z); if (!_kwF.intersectsSphere(_kwC)) continue; }   // the near ones always stay in: they cast shadows into view
    const K = S.kinds[c.kind], lod = d2 < d0 * d0 ? 0 : d2 < d1 * d1 ? 1 : 2; put(K.body[lod], m, c); if (lod === 0) put(K.glass, m, c);
    if (d2 < 19600 && S.shade.count < S.N) { _kwB.makeScale(K.sp.W + 0.55, 1, K.sp.L + 0.75); _kwB.setPosition(0, 0.006, 0); if (!c.obj && !c.hs) c.hs = underCar(m, K); const h = c.hs || NOHS, a = S.shade.geometry.attributes, o = S.shade.count * 3; a.iHa.array.set(h[0], o); a.iHb.array.set(h[1], o); a.iHc.array.set(h[2], o); S.shade.setMatrixAt(S.shade.count++, _kwA.multiplyMatrices(m, _kwB)); }
    if (lod < 2) for (let k = 0; k < 4; k++) { const w = K.wheels[k >> 1], s = k & 1 ? -1 : 1, R = K.sp.wr; _kwE.set(c.spin * s * -1, s > 0 ? (k < 2 ? c.steer : 0) : Math.PI + (k < 2 ? c.steer : 0), 0, 'YXZ'); _kwQ.setFromEuler(_kwE); _kwB.compose(_kwP.set(s * w.x, R, w.z), _kwQ, _kwS.set(1, R, R)); put(S.wheels[c.wheel][lod], _kwA.multiplyMatrices(m, _kwB), c); }
  }
  S.shade.instanceMatrix.needsUpdate = true; for (const k of ['iHa', 'iHb', 'iHc']) S.shade.geometry.attributes[k].needsUpdate = true;
  for (const M of S.meshes) { M.visible = M.count > 0; if (!M.count) continue; M.instanceMatrix.needsUpdate = true; for (const k of ['iPaint', 'iPaint2', 'iLamp']) M.geometry.attributes[k].needsUpdate = true; }
}
// somebody at the wheel of every car that drives past
function drawDrivers(t) {
  if (!FOLK.on || !CARSYS.ready) return; const cam = camera.position, who = ['vest', 'lady', 'elder', 'coat', 'logger', 'granny', 'clear', 'oldman', 'mia', 'overall', 'june', 'young'];
  TRAFFIC.cars.forEach((c, i) => { const o = c.mesh; if (!o.visible) return; const dx = o.position.x - cam.x, dz = o.position.z - cam.z, d2 = dx * dx + dz * dz; if (d2 > 900) return; const rec = o.userData.car, sp = CARK[rec.kind];
    if (!c.driver) { c.driver = person({ pos: new THREE.Vector3(), yaw: 0, hours: [0, 24], still: true, mode: 'sit', seatH: 0.24, desk: 0.55, reach: 0.38, kind: who[i % who.length], hat: null, scale: 0.93, drive: true }); castFolk(c.driver); if (c.sheriff) { c.driver.kind = 'vest'; c.driver.top = 0x6a5e42; } }
    const up = sp.bed ? 0.12 : 0, u = sp.cA + (sp.bed ? 1.08 : 1.11); _kwP.set(0.37, sp.sill + 0.03 + up, sp.L / 2 - u).applyQuaternion(o.quaternion).add(o.position); c.driver.pos.copy(_kwP); c.driver.yaw = Math.atan2(2 * (o.quaternion.x * o.quaternion.z + o.quaternion.w * o.quaternion.y), 1 - 2 * (o.quaternion.x * o.quaternion.x + o.quaternion.y * o.quaternion.y)); drawFolk(c.driver, t, d2); });
}
