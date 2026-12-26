
// =====================================================================================
// WORLD — Checkpoint 5: the Driftwood Motor Lodge, on the west side of Highway 9 at the south end of town.
// A 12-room L: eight rooms in the long wing (doors facing the lot and the road) and four in the short wing
// at its north end, with Lorraine's office and a porte-cochère at the south end. The vacancy sign is stuck on
// "VAC NCY". Room 9 (Gus's) is dressed and can be walked into: see 05k_world_motel_rooms.js.
// The whole lodge is turned to follow the highway (about 15 degrees off the grid), so its colliders and floors are
// oriented boxes (colO / platO), and everything is laid out in the local frame M of the site:
//   local +z faces the road (east-southeast), local +x points north along the road, y = 0 is the lot.
// =====================================================================================
const SITES = []; // oriented building sites {cx, cz, hx, hz, ry}: the audit makes sure nothing else grows or stands on them
const MOTEL = {
  F: null, ry: 0, y0: 0, FL: 0.2,
  RW: 4.3, WD: 6.6, WH: 2.8, FZ: -29, XA0: -14.2, NA: 8, NB: 4, XB0: 0, XB1: 0,
  sc: null, sg: null, sx: 0, sy: 0, srow: 0, sheetTex: null, signMat: null, tubeMat: null, bSign: null, bTube: null, uv: {},
  neons: [], vac: [], lot: null, lampMats: [], pos: {}, open: true, doors: [], clues: [], tv: null,
  shower: { on: 0, force: null, steam: 0 }, inside: null,
};
MOTEL.XB0 = MOTEL.XA0 + MOTEL.NA * MOTEL.RW; MOTEL.XB1 = MOTEL.XB0 + MOTEL.WD;

// ---- oriented colliders and floors (the site follows the road, so the building is not on the grid)
function obbOf(F, lx0, lx1, lz0, lz1) {
  const cs = [[lx0, lz0], [lx1, lz0], [lx1, lz1], [lx0, lz1]].map(([x, z]) => F.P(x, 0, z)), c = F.P((lx0 + lx1) / 2, 0, (lz0 + lz1) / 2);
  return { x0: Math.min(...cs.map((p) => p.x)), x1: Math.max(...cs.map((p) => p.x)), z0: Math.min(...cs.map((p) => p.z)), z1: Math.max(...cs.map((p) => p.z)), cx: c.x, cz: c.z, hx: Math.abs(lx1 - lx0) / 2, hz: Math.abs(lz1 - lz0) / 2, ry: F.ry };
}
function colO(F, lx0, lx1, lz0, lz1, on) { const o = obbOf(F, lx0, lx1, lz0, lz1); if (on) o.on = on; COLLIDERS.push(o); return o; }
function colLow(F, lx0, lx1, lz0, lz1, h) { const o = colO(F, lx0, lx1, lz0, lz1); o.high = F.P(0, h, 0).y; return o; }   // furniture h metres high: measured from outside it would count the wall and the lamp above it too
function platO(F, lx0, lx1, lz0, lz1, y) { const o = obbOf(F, lx0, lx1, lz0, lz1); o.y = y; PLATFORMS.push(o); return o; }

// ---- the motel's own little sheet of painted things (room numbers, signs, the corkboard, the vending machine), so the town's sign atlas keeps its room
function mcell(w, h, draw) {
  const W = MOTEL.sc.width, H = MOTEL.sc.height; if (MOTEL.sx + w > W) { MOTEL.sx = 0; MOTEL.sy += MOTEL.srow; MOTEL.srow = 0; }
  if (MOTEL.sy + h > H) console.warn('motel sheet full');
  const x0 = MOTEL.sx, y0 = MOTEL.sy; MOTEL.sx += w; MOTEL.srow = Math.max(MOTEL.srow, h);
  const g = MOTEL.sg; g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
  return [x0 / W, 1 - (y0 + h) / H, (x0 + w) / W, 1 - y0 / H];
}
function weatherCell(g, w, h, a = 0.3, seed = 1) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.drawImage(NZ.mid, -seed * 37 % 200, -seed * 23 % 200, 512, 512); g.globalAlpha = a * 0.8; g.drawImage(NZ.streak, 0, 0, w, h * 2); g.restore(); }
function plate(g, w, h, bg, fg, text, font = FONT_BLOCK, size = 0.62, spacing = 0.04, edge = null) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); if (edge) { g.strokeStyle = edge; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); }
  g.font = `400 ${Math.round(h * size)}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  const chars = [...text], tot = chars.reduce((s, c) => s + g.measureText(c).width + spacing * h, 0); let x = w / 2 - tot / 2;
  for (const c of chars) { const cw = g.measureText(c).width; g.fillText(c, x + cw / 2, h * 0.54); x += cw + spacing * h; }
}
function buildMotelSheet() {
  MOTEL.sc = mkCanvas(2048, 1280); MOTEL.sg = MOTEL.sc.getContext('2d'); MOTEL.sg.fillStyle = '#7b7568'; MOTEL.sg.fillRect(0, 0, 2048, 1280);
  const U = MOTEL.uv;
  U.num = []; for (let n = 1; n <= 12; n++) U.num.push(mcell(80, 56, (g, w, h) => { plate(g, w, h, '#2c2218', '#d8c690', String(n), FONT_BLOCK, 0.78, 0.02, '#8a7648'); weatherCell(g, w, h, 0.28, n); }));
  U.officeDoor = mcell(256, 64, (g, w, h) => { plate(g, w, h, '#efe9d8', '#3a2a20', 'OFFICE', FONT_BLOCK, 0.7, 0.12); weatherCell(g, w, h, 0.3, 3); });
  U.bell = mcell(192, 64, (g, w, h) => { g.fillStyle = '#efe6c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d2a3a'; g.font = `400 ${h * 0.44}px ${FONT_SCRIPT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ring bell for service', w / 2, h * 0.34); g.fillText('(I MEAN ONCE)  — L.', w / 2, h * 0.74); weatherCell(g, w, h, 0.25, 5); });
  U.rates = mcell(256, 160, (g, w, h) => { g.fillStyle = '#e9e2cc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a1a1a'; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#7a1a1a'; g.textAlign = 'center'; g.font = `400 ${h * 0.2}px ${FONT_BLOCK}`; g.fillText('RATES', w / 2, h * 0.2); g.fillStyle = '#2a2018'; g.font = `400 ${h * 0.13}px ${FONT_BLOCK}`;
    g.fillText('SINGLE  $34.95   DOUBLE  $39.95', w / 2, h * 0.4); g.fillText('WEEKLY  $189   FISHERMEN  $29.95', w / 2, h * 0.56); g.fillText('NO PETS · NO REFUNDS · NO COOKING FISH', w / 2, h * 0.72); g.fillStyle = '#7a1a1a'; g.font = `400 ${h * 0.11}px ${FONT_SERIF}`; g.fillText('NO CHECKS. LORRAINE MEANS IT.', w / 2, h * 0.9); weatherCell(g, w, h, 0.3, 7); });
  U.fishing = mcell(256, 160, (g, w, h) => { g.fillStyle = '#d8d2bc'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c2a38'; g.textAlign = 'left'; g.font = `400 ${h * 0.15}px ${FONT_BLOCK}`; g.fillText('HOLLOW SOUND FISHING REPORT', 12, h * 0.17);
    g.font = `400 ${h * 0.13}px ${FONT_SCRIPT}`; ['Chinook: slow. Coho: GOOD off Hesper Pt.', 'Crab pots up at Saltmarrow by Friday.', 'Fog most mornings. Wear your boots.', 'Somebody left a tackle box in #4.  — L.'].forEach((t, i) => g.fillText(t, 12, h * (0.34 + i * 0.17))); weatherCell(g, w, h, 0.3, 11); });
  U.calendar = mcell(192, 256, (g, w, h) => { g.fillStyle = '#efeadc'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a4a58'; g.fillRect(0, 0, w, h * 0.42); g.fillStyle = '#c8d6d8'; g.fillRect(8, 8, w - 16, h * 0.42 - 16);
    g.fillStyle = '#e8785a'; g.beginPath(); g.ellipse(w * 0.5, h * 0.22, 46, 14, -0.3, 0, 7); g.fill(); g.fillStyle = '#7a1a1a'; g.font = `400 ${h * 0.075}px ${FONT_BLOCK}`; g.textAlign = 'center'; g.fillText('OCTOBER 1996', w / 2, h * 0.5);
    g.fillStyle = '#2a2018'; g.font = `400 ${h * 0.05}px ${FONT_BLOCK}`; for (let d = 0; d < 7; d++) g.fillText('SMTWTFS'[d], 18 + d * 26, h * 0.57); for (let i = 0; i < 31; i++) { const c = (i + 2) % 7, rr = Math.floor((i + 2) / 7); g.fillText(String(i + 1), 18 + c * 26, h * 0.65 + rr * h * 0.075); if (i + 1 === 12 || i + 1 === 9) { g.strokeStyle = '#a01818'; g.lineWidth = 2; g.beginPath(); g.arc(18 + c * 26, h * 0.65 + rr * h * 0.075 - 5, 10, 0, 7); g.stroke(); } } weatherCell(g, w, h, 0.25, 13); });
  U.poleMotor = mcell(512, 128, (g, w, h) => { g.fillStyle = '#e6dfc8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f4a48'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); plate(g, w, h, 'rgba(0,0,0,0)', '#1f4a48', 'MOTOR LODGE', FONT_BLOCK, 0.62, 0.12); g.fillStyle = '#e6dfc8'; g.clearRect(0, 0, 0, 0); weatherCell(g, w, h, 0.4, 17); });
  U.poleAmen = mcell(512, 64, (g, w, h) => { g.fillStyle = '#1b3a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e6dfc8'; g.font = `400 ${h * 0.5}px ${FONT_BLOCK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COLOR TV · FREE HBO · FREEZER SPACE FOR YOUR CATCH', w / 2, h * 0.54); weatherCell(g, w, h, 0.35, 19); });
  // the three machines, each drawn in its true proportions and stretched to fill its cell
  const mach = (cw, ch, W, draw, seed) => mcell(cw, ch, (g, w, h) => { const q = mulberry32(seed); g.save(); g.scale(w / W, 1); g.textBaseline = 'alphabetic'; const T = (t, x, y, px, fam, col, max, al = 'center', edge = null) => { g.textAlign = al; const z = max ? fitFont(g, t, fam, '400', max, px) : px; g.font = `400 ${z}px ${fam}`; if (edge) { g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = z * 0.16; g.strokeText(t, x, y); } g.fillStyle = col; g.fillText(t, x, y); }, box = (x, y, bw, bh, c, c2 = null, r = 0) => { let f = c; if (c2) { f = g.createLinearGradient(0, y, 0, y + bh); f.addColorStop(0, c); f.addColorStop(1, c2); } g.fillStyle = f; if (r) { g.beginPath(); g.roundRect(x, y, bw, bh, r); g.fill(); } else g.fillRect(x, y, bw, bh); }; draw(g, W, h, T, box, q); g.restore(); weatherCell(g, w, h, 0.28, seed); });
  const slot = (box, T, x, y, price) => { box(x, y, 22, 34, '#a8acac', '#7c8080', 2); box(x + 9.5, y + 5, 3, 13, '#15181a'); box(x + 4, y + 22, 14, 8, '#2a2e30', null, 1); T(price, x + 11, y + 45, 9, FONT_BLOCK, '#f2ead0'); };
  U.vend = mach(256, 384, 172, (g, W, h, T, box, q) => {
    box(0, 0, W, h, '#2f3b43', '#1f282e'); box(7, 8, W - 14, 60, '#f3e3b0', '#dcb86c', 3); T('SASQUATCH', W / 2, 35, 27, FONT_WEST, '#5a2412', W - 26); T('JERKY', W / 2, 55, 21, FONT_WEST, '#8a1f1a', 70); T('NOW 40% LESS SASQUATCH', W / 2, 65.5, 8, FONT_BLOCK, '#4a2a18', W - 30);
    for (const s of [-1, 1]) { g.save(); g.translate(W / 2 + s * 60, 51); g.scale(s * 0.62, 0.62); g.fillStyle = '#4a2010'; g.beginPath(); g.ellipse(1, -11, 4, 5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-6, -6); g.quadraticCurveTo(1, -10, 7, -5); g.lineTo(12, 5); g.lineTo(9, 7); g.lineTo(5, 1); g.lineTo(5, 6); g.lineTo(12, 17); g.lineTo(7, 18); g.lineTo(0, 9); g.lineTo(-6, 18); g.lineTo(-11, 17); g.lineTo(-5, 5); g.lineTo(-7, 1); g.lineTo(-12, 7); g.lineTo(-14, 4); g.fill(); g.restore(); }   // the gentleman himself, twice
    box(8, 76, 118, 218, '#1c1a16', '#0c0c0c'); const gl = g.createLinearGradient(0, 76, 0, 150); gl.addColorStop(0, 'rgba(255,240,205,0.55)'); gl.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = gl; g.fillRect(8, 76, 118, 74);
    const K = [['#9a4a1e', 'ORIG'], ['#a3241c', 'HOT'], ['#2c6a48', 'ELK'], ['#c79a2a', 'HONEY'], ['#5b3a70', 'BERRY'], ['#2c5480', 'SALMON']]; for (let r = 0; r < 5; r++) { const y = 80 + r * 43; for (let c = 0; c < 4; c++) { const x = 11.5 + c * 28.4, k = K[(r * 2 + c) % 6], out = (r * 4 + c) % 11 === 6; if (!out) { const G = g.createLinearGradient(x, 0, x + 25, 0); G.addColorStop(0, '#120c08'); G.addColorStop(0.25, k[0]); G.addColorStop(0.55, '#f0d8b0'); G.addColorStop(0.62, k[0]); G.addColorStop(1, '#120c08'); g.fillStyle = G; const j = (q() - 0.5) * 2; g.beginPath(); g.moveTo(x + 1, y + 3 + j); g.lineTo(x + 24, y + 2 + j); g.quadraticCurveTo(x + 22.5, y + 16, x + 24.5, y + 31); g.lineTo(x + 0.5, y + 31); g.quadraticCurveTo(x + 2.5, y + 16, x + 1, y + 3 + j); g.fill(); g.fillStyle = 'rgba(240,226,190,0.92)'; g.beginPath(); g.ellipse(x + 12.5, y + 15, 9.5, 6.5, 0, 0, 7); g.fill(); T(k[1], x + 12.5, y + 17.5, k[1].length > 4 ? 5 : 6.5, FONT_BLOCK, '#3a1a10'); }
      g.strokeStyle = out ? '#8a8e90' : 'rgba(150,155,158,0.8)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 4; i++) g.ellipse(x + 12.5, y + 27 - i * (out ? 3 : 0.8), 10, 3.4, 0, 0, 7); g.stroke(); } box(8, y + 32, 118, 7, '#8f9496', '#5a5e60'); for (let c = 0; c < 4; c++) { box(13 + c * 28.4, y + 32.5, 22, 6, '#ece4c8'); T('ABCDE'[r] + (c + 1) + ' 1.25', 24 + c * 28.4, y + 37.6, 5.4, FONT_BLOCK, '#1a1a1a'); } }
    g.fillStyle = 'rgba(210,225,235,0.09)'; g.beginPath(); g.moveTo(30, 76); g.lineTo(64, 76); g.lineTo(20, 294); g.lineTo(8, 294); g.lineTo(8, 190); g.fill(); g.strokeStyle = '#8a9092'; g.lineWidth = 2; g.strokeRect(8, 76, 118, 218);
    box(131, 76, 34, 218, '#454f55', '#2c3438', 2); box(134, 82, 28, 13, '#0c1a10', null, 1); T('READY', 148, 92, 9, FONT_BLOCK, '#7af08a'); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { box(134.5 + c * 9.5, 102 + r * 12, 8, 10, '#d4d0c2', '#a8a498', 1); T('ABCDE1234560'[r * 3 + c], 138.5 + c * 9.5, 110 + r * 12, 7, FONT_BLOCK, '#1a1a1a'); } box(135, 158, 26, 26, '#a8acac', '#777b7b', 2); box(138, 168, 20, 3, '#111'); T('$1 $5', 148, 181, 7, FONT_BLOCK, '#1f4a2a'); slot(box, T, 137, 194, '1.25'); T('EXACT', 148, 262, 8, FONT_BLOCK, '#f0b030'); T('CHANGE', 148, 271, 8, FONT_BLOCK, '#f0b030');
    box(12, 306, 110, 42, '#151a1d', '#090b0c', 3); box(18, 312, 98, 26, '#343c40', '#1c2224', 2); T('PUSH', 67, 330, 13, FONT_BLOCK, '#b8bcb8'); T('IF IT EATS YOUR MONEY SEE LORRAINE', W / 2, 364, 8, FONT_BLOCK, '#d8d0b8', W - 20); }, 23);
  U.ice = mach(192, 256, 128, (g, W, h, T, box) => {
    box(0, 0, W, h, '#eef2f2', '#c9d2d4'); box(0, 0, W, 84, '#2f78b8', '#184f86'); T('ICE', W / 2, 66, 62, FONT_BLOCK, '#f6fbff', 96, 'center', '#123a66'); g.fillStyle = '#ffffff'; for (const [x, y, w2] of [[32, 23, 11], [62, 22, 20], [96, 22, 17]]) { g.beginPath(); g.ellipse(x, y, w2, 5, 0, Math.PI, 0); g.lineTo(x + w2 * 0.6, y + 7); g.lineTo(x + w2 * 0.4, y + 2); g.lineTo(x, y + 9); g.lineTo(x - w2 * 0.35, y + 2); g.lineTo(x - w2 * 0.7, y + 5); g.fill(); }
    T('CRYSTAL COLD', W / 2, 79, 10, FONT_BLOCK, '#cfe4f4'); T('50¢ A BAG', 46, 104, 15, FONT_BLOCK, '#1c4a78', 72); T('DROP COINS, THEN LIFT', 46, 115, 7.5, FONT_BLOCK, '#3a4a52', 76); slot(box, T, 98, 92, ''); box(10, 128, W - 20, 92, '#b4bcbe', '#8b9496', 4); g.strokeStyle = '#6c7476'; g.lineWidth = 2; g.strokeRect(12, 130, W - 24, 88); box(38, 140, 52, 9, '#5a6264', '#d0d6d8', 3); for (let i = 0; i < 6; i++) box(20, 162 + i * 8, W - 40, 2, '#79827f'); T('NOT FOR FISH', W / 2, 236, 11, FONT_BLOCK, '#a3241c'); T('— L.', W / 2 + 40, 247, 9, FONT_SCRIPT, '#a3241c'); }, 25);
  U.soda = mach(192, 320, 147, (g, W, h, T, box) => {
    box(0, 0, W, h, '#b0201c', '#7a1412'); g.fillStyle = '#e9dcc0'; g.beginPath(); g.moveTo(0, 116); g.bezierCurveTo(40, 92, 70, 140, W, 98); g.lineTo(W, 108); g.bezierCurveTo(74, 152, 40, 106, 0, 130); g.fill(); g.fillStyle = '#f4ecd8'; g.beginPath(); g.moveTo(24, 34); g.lineTo(46, 10); g.lineTo(56, 21); g.lineTo(72, 5); g.lineTo(92, 26); g.lineTo(100, 19); g.lineTo(122, 34); g.fill(); g.fillStyle = '#b0201c'; for (const [x, y] of [[46, 20], [72, 16], [100, 27]]) { g.beginPath(); g.moveTo(x - 14, y + 16); g.lineTo(x - 3, y); g.lineTo(x + 1, y + 6); g.lineTo(x + 5, y + 1); g.lineTo(x + 15, y + 16); g.fill(); }
    T('Cascade', W / 2, 66, 40, FONT_SCRIPT, '#fbf4e2', W - 20, 'center', '#5c0e0c'); T('COLA', W / 2, 89, 21, FONT_WEST, '#fbf4e2', 60); T('SNOWMELT & CANE SUGAR', W / 2, 151, 8, FONT_BLOCK, '#f0d8a8', W - 30);
    const L = [['CASCADE COLA', '#c0262a', '#fff2dc'], ['CASCADE COLA', '#c0262a', '#fff2dc'], ['DIET CASCADE', '#e4e0d4', '#b0201c'], ['MARIONBERRY', '#5c2a62', '#f0dcf0'], ['ROOT BEER', '#5a3018', '#f0d8a0'], ['LEMON-LIME', '#2f7a44', '#f2f0a8'], ['CREAM SODA', '#d8a848', '#4a2410'], ['COLD COFFEE', '#2c2018', '#e8c890']]; L.forEach(([t, c, f], i) => { const y = 160 + i * 13.4; box(9, y, 88, 12, '#1a0c0a', null, 1); box(10, y + 0.7, 74, 10.6, c, null, 1); T(t, 47, y + 9, 8.5, FONT_BLOCK, f, 68); box(86, y + 1.5, 9.5, 9, '#d8d8d0', '#8e9290', 1); }); box(93.5, 160 + 5 * 13.4 + 3, 2, 2, '#ff3a20');
    slot(box, T, 110, 164, '60¢'); box(108, 220, 27, 42, '#1a1010', null, 2); T('COIN', 121.5, 236, 9, FONT_BLOCK, '#e0b040'); T('RETURN', 121.5, 247, 7.5, FONT_BLOCK, '#e0b040', 24); box(14, 276, W - 28, 32, '#160808', '#070404', 4); box(20, 280, W - 40, 9, '#3c1a18', '#200c0c', 2); }, 27);
  // the tube glass of the sign, unlit: the letters that are still there when the neon is dead
  const tube = (text, fam, aspect, fg = '#a9867e', edge = '#5a3a36', cw = 192) => mcell(cw, 96, (g, w, h) => { g.clearRect(0, 0, w, h); const sx = (w / h) / aspect; g.translate(w / 2, h / 2); g.scale(sx, 1); const size = fitFont(g, text, fam, '400', (w * 0.84) / sx, h * 0.62, fam === FONT_BLOCK ? 0.05 : 0);
    g.font = `400 ${size}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = Math.max(2.5, size * 0.07) * 1.15; g.strokeText(text, 0, 4); g.fillStyle = fg; g.fillText(text, 0, 4); });
  U.tubeA = tube('A', FONT_BLOCK, 0.7); U.tubeO = tube('O', FONT_BLOCK, 0.7); U.tubeN = tube('N', FONT_BLOCK, 0.7); U.tubeAny = {};
  for (const ch of 'VACNY') U.tubeAny[ch] = tube(ch, FONT_BLOCK, 0.7);
  U.tubeDrift = tube('Driftwood', FONT_SCRIPT, 3.3, '#cfe6e2', '#3a7a74', 384);
  // the signs inside Room 9 and the lot behind
  U.dnd = mcell(96, 128, (g, w, h) => { g.fillStyle = '#c8321e'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0e8d4'; g.fillRect(6, 40, w - 12, 48); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `400 26px ${FONT_BLOCK}`; g.fillText('DO NOT', w / 2, 66); g.fillText('DISTURB', w / 2, 86); weatherCell(g, w, h, 0.3, 29); });
  U.hotwater = mcell(160, 80, (g, w, h) => { g.fillStyle = '#efe8d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = `400 18px ${FONT_BLOCK}`; g.fillText('HOT WATER IS NOT FREE', w / 2, 24); g.font = `400 14px ${FONT_SCRIPT}`; g.fillText('Turn it off when you leave. — MGMT', w / 2, 52); weatherCell(g, w, h, 0.3, 31); });
}
function motelCork(g, w, h, bare = false) { // Gus's corkboard: three clippings, a sketch of Mount Kettle, KETTLE and 37 circled, red string between them
  g.fillStyle = '#9a7448'; g.fillRect(0, 0, w, h); const r = mulberry32(37);
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,36,16,0.35)' : 'rgba(210,170,110,0.28)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  g.strokeStyle = '#3a2814'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  // a clipping: the headline's lines share one size, fitted to the paper so nothing runs past its edge
  const clip = (x, y, cw, ch, rot, head, sub, lines) => { g.save(); g.translate(x + cw / 2, y + ch / 2); g.rotate(rot); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-cw / 2 + 4, -ch / 2 + 5, cw, ch); g.fillStyle = '#e2d8b8'; g.fillRect(-cw / 2, -ch / 2, cw, ch);
    g.fillStyle = 'rgba(120,96,56,0.10)'; g.fillRect(-cw / 2, -ch / 2, cw, 5); g.fillRect(-cw / 2, ch / 2 - 5, cw, 5);
    const avail = cw - 20, fitPx = (t, maxPx, minPx) => { let s = maxPx; for (; s > minPx; s -= 0.5) { g.font = `400 ${s}px ${FONT_SERIF}`; if (g.measureText(t).width <= avail) break; } return s; };
    let hs = ch * 0.15; for (const t of head) hs = Math.min(hs, fitPx(t, hs, 7)); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#1a1612'; g.font = `400 ${hs}px ${FONT_SERIF}`;
    let yy = -ch / 2 + 17; for (const t of head) { yy += hs * 0.95; g.fillText(t, 0, yy); yy += hs * 0.14; }
    const ss = fitPx(sub, ch * 0.07, 5.5); g.font = `400 ${ss}px ${FONT_SERIF}`; g.fillStyle = '#4a4034'; yy += ss * 1.25; g.fillText(sub, 0, yy);
    g.fillStyle = 'rgba(40,34,28,0.55)'; yy += ch * 0.055; for (let i = 0; i < lines && yy + i * ch * 0.07 < ch / 2 - 7; i++) g.fillRect(-cw / 2 + 10, yy + i * ch * 0.07, avail - (i % 3) * 16, 3);
    if (!bare) { g.fillStyle = '#c0242a'; g.beginPath(); g.arc(0, -ch / 2 + 7, 4.5, 0, 7); g.fill(); } g.restore(); };
  clip(34, 34, 164, 128, -0.05, ['SETTLERS LOST', 'IN STORM'], 'ALRGAR SENTINEL · Nov. 3, 1885', 7);
  clip(w - 206, 28, 170, 132, 0.04, ['FOUR FISHERMEN', 'VANISH OFF', 'HESPER POINT'], 'HOLLOW SOUND HERALD · 1922', 6);
  clip(40, h - 172, 172, 134, 0.03, ['ASHGROVE GIRL, 9,', 'LOST FROM', 'WIDOW\'S SPAN'], 'ALRGAR HERALD · Nov. 1, 1959', 6);
  g.save(); g.translate(w * 0.5, h * 0.52); g.fillStyle = '#d8d0b8'; g.fillRect(-82, -66, 164, 132); g.strokeStyle = '#2a2a2a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-70, 48); g.lineTo(-34, -6); g.lineTo(-16, -30); g.lineTo(-8, -34); g.lineTo(10, -34); g.lineTo(18, -30); g.lineTo(36, -6); g.lineTo(70, 48); g.stroke();
  g.beginPath(); g.ellipse(1, -34, 10, 3, 0, 0, 7); g.stroke(); g.strokeStyle = '#b02020'; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, -50); g.lineTo(-2, -40); g.moveTo(4, -52); g.lineTo(2, -41); g.stroke();
  g.fillStyle = '#1c2a4a'; g.font = `400 18px ${FONT_SCRIPT}`; g.textAlign = 'center'; g.fillText('KETTLE', 0, 62); g.restore();
  g.fillStyle = '#e9e0c4'; g.fillRect(w - 118, h - 118, 92, 78); g.fillStyle = '#1c2a4a'; g.font = `400 52px ${FONT_SCRIPT}`; g.textAlign = 'center'; g.fillText('37', w - 72, h - 60); g.strokeStyle = '#b02020'; g.lineWidth = 3.5; g.beginPath(); g.ellipse(w - 72, h - 72, 40, 28, -0.2, 0, 7); g.stroke();
  if (bare) return;   // in Room 9 the pins and the string are real
  g.strokeStyle = '#a81818'; g.lineWidth = 2.6; const pin = (x, y) => { g.fillStyle = '#c0242a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); };
  const link = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 5); g.lineTo(b[0], b[1]); g.stroke(); };
  const P1 = [110, 46], P2 = [w - 110, 38], P3 = [126, h - 164], PK = [w * 0.5, h * 0.52 - 64], P37 = [w - 72, h - 98];
  link(P1, PK); link(P2, PK); link(P3, PK); link(PK, P37); for (const p of [P1, P2, P3, PK, P37]) pin(p[0], p[1]);
}
function buildMotelExtraSheet() { // the bigger painted things, in the same sheet
  const U = MOTEL.uv;
  U.cork = mcell(640, 400, motelCork);
  U.page = mcell(128, 168, (g, w, h) => { g.fillStyle = '#ece6d2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,120,170,0.55)'; g.lineWidth = 1; for (let y = 22; y < h; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = 'rgba(180,60,60,0.5)'; g.beginPath(); g.moveTo(18, 0); g.lineTo(18, h); g.stroke();
    g.fillStyle = '#1c2a4a'; g.font = `400 14px ${FONT_SCRIPT}`; g.textAlign = 'left'; ['If I\'m gone,', 'check the cabin.', 'Salt the door,', 'kid.', '', '        — G.'].forEach((t, i) => g.fillText(t, 22, 36 + i * 14)); g.fillStyle = '#ece6d2'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 15, 0); g.lineTo(i * 15 + 7, 5 + (i % 3) * 2); g.lineTo(i * 15 + 14, 0); g.fill(); } weatherCell(g, w, h, 0.25, 33); });
  U.tag = mcell(96, 48, (g, w, h) => { g.fillStyle = '#e4d6a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1c10'; g.font = `400 15px ${FONT_BLOCK}`; g.textAlign = 'center'; g.fillText('LOOP RD', w / 2, 20); g.fillText('SPUR 4', w / 2, 38); g.fillStyle = '#8a7a5a'; g.beginPath(); g.arc(10, h / 2, 4, 0, 7); g.fill(); weatherCell(g, w, h, 0.3, 35); });
  U.cass = mcell(128, 80, (g, w, h) => { g.fillStyle = '#d8d0b8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; g.fillRect(8, 8, w - 16, 14); g.fillStyle = '#a82a22'; g.font = `400 13px ${FONT_BLOCK}`; g.textAlign = 'center'; g.fillText('DON\'T PLAY', w / 2, 42); g.fillText('AFTER DARK', w / 2, 58); g.fillStyle = '#1c1c1c'; g.fillRect(w * 0.25, 62, w * 0.5, 12); g.fillStyle = '#e8e0c8'; for (const x of [w * 0.34, w * 0.66]) { g.beginPath(); g.arc(x, 68, 4, 0, 7); g.fill(); } weatherCell(g, w, h, 0.2, 37); });
  U.bedspread = mcell(256, 192, (g, w, h) => { g.fillStyle = '#2a5654'; g.fillRect(0, 0, w, h); const s = 32, r = mulberry32(96);   // a tufted motel spread: a tone-on-tone diamond lattice, one rust flower in every other diamond
    g.fillStyle = 'rgba(0,0,0,0.10)'; for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1);
    g.strokeStyle = '#3b706b'; g.lineWidth = 2.4; for (let k = -h; k < w + h; k += s) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke(); g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
    for (let a = 0; a * s / 2 <= w; a++) for (let b = 0; b * s / 2 <= h; b++) { if ((a + b) % 2 === 0) continue; const x = a * s / 2, y = b * s / 2; if ((a + (b >> 1)) % 2) continue;
      g.fillStyle = '#9a5230'; for (let q = 0; q < 5; q++) { const an = q * 1.2566 + 0.3; g.beginPath(); g.ellipse(x + Math.cos(an) * 4.2, y + Math.sin(an) * 4.2, 3.2, 2.2, an, 0, 7); g.fill(); } g.fillStyle = '#d4bb82'; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.20)'; for (let k = 0; k < 4; k++) { g.save(); g.translate(w * 0.62, h * 0.42); g.rotate(k * 0.7); g.fillRect(-1, 8, 2, 38 + r() * 20); g.restore(); }
    const gr = g.createRadialGradient(w * 0.62, h * 0.42, 6, w * 0.62, h * 0.42, 62); gr.addColorStop(0, 'rgba(0,0,0,0.30)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);   // where somebody sat
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); });
}
// a quad (facing the frame's +z) into the motel's sign bucket, or the tube-glass bucket
function mq(F, x, y, z, w, h, uv, ry = 0, bucket = 'bSign') {
  const m = F.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), ONE));
  MOTEL[bucket].addMatrix(quadGeo(w, h, 1, uv[0], uv[1], uv[2], uv[3]), m, _white);
}
function mqr(F, x, y, z, w, h, uv, rx, ry = 0, bucket = 'bSign') { // a quad lying on a surface (rx = -PI/2 faces up), yawed by ry
  const m = F.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), ONE));
  MOTEL[bucket].addMatrix(quadGeo(w, h, 1, uv[0], uv[1], uv[2], uv[3]), m, _white);
}
function tileUV(uv, du, dv) { return [uv[0], uv[1], uv[0] + (uv[2] - uv[0]) * du, uv[1] + (uv[3] - uv[1]) * dv]; }

// an irregular paved apron in the frame's local coordinates (a grid clipped to a rounded rectangle with a noisy edge)
function motelApron(F, x0, x1, z0, z1, rad, mat, yOff, noise = 1.3, seed = 5, notches = []) {
  { const c = F.P((x0 + x1) / 2, 0, (z0 + z1) / 2); surface('asphalt', c.x, c.z, (x1 - x0) / 2, (z1 - z0) / 2, F.ry); }
  const cell = 1.0, w = x1 - x0, d = z1 - z0, cxl = (x0 + x1) / 2, czl = (z0 + z1) / 2, nx = Math.ceil(w / cell) + 4, nz = Math.ceil(d / cell) + 4, lx0 = cxl - (nx * cell) / 2, lz0 = czl - (nz * cell) / 2;
  const sdf = (x, z) => { const qx = Math.abs(x - cxl) - (w / 2 - rad), qz = Math.abs(z - czl) - (d / 2 - rad); let v = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rad + (fbm(x * 0.21 + seed, z * 0.21 + seed * 3, 2, 77) - 0.5) * noise * 2;
    for (const [a, b, c, e] of notches) if (x > a && x < b && z > c && z < e) v = Math.min(v, -0.5); return v; };
  // the grid runs along the lot, so its straight edges stay straight
  const pos = [], uv = [], ed = [], V = (i, j) => { const lx = lx0 + i * cell, lz = lz0 + j * cell, p = F.P(lx, 0, lz); return [p.x, drawnHeight(p.x, p.z) + yOff, p.z, -sdf(lx, lz) + 0.3]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)]; if (Math.max(p[0][3], p[1][3], p[2][3], p[3][3]) < 0) continue; for (const k of [0, 2, 1, 0, 3, 2]) { const v = p[k]; pos.push(v[0], v[1], v[2]); uv.push(v[0] / 4, v[2] / 4); ed.push(v[3]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(ed, 1)); g.computeVertexNormals(); addStatic(g, mat);
}
const mrand = mulberry32(1996);
const MC = { siding: 0x7d8b85, sidingB: 0x7a8780, trim: 0xe4ddc8, post: 0x5a4636, roof: 0x363c37, rust: 0x9a4628, teal: 0x2f6866, door2: 0x6a3a28, fascia: 0xd9d0b4 };

// ---------------------------------------------------------------- a room's front: door, window, number, bug light
function roomFront(RF, n, o = {}) {
  const sx = n % 2 ? 1 : -1, dx = sx * 1.15, wx = -sx * 0.78, trim = C(MC.trim), doorC = C(n % 3 === 0 ? MC.teal : n % 3 === 1 ? MC.rust : MC.door2);
  const B = TOWN.b;
  // skirt board, door frame and leaf, a peephole, the handle and a kick plate
  { const h = MOTEL.RW / 2 - 0.0, e = [dx - 0.58, dx + 0.58]; for (const [a, b] of [[-h, e[0]], [e[1], h]]) RF.box('trim', (a + b) / 2, 0.12, 0.03, b - a, 0.24, 0.08, C(0x4a4a44), 1); }
  if (!o.noDoor) motelDoor(RF, dx, sx, n, trim, doorC);
  if (!o.noWindow) { sliderWin(RF, wx, 1.52, 1.5, 1.12, { trim, room: n % 3 ? 'bed1' : 'bed2', variant: 5, lit: o.lit ?? 0, seed: fractOf(n * 0.377), cover: o.lit > 4 ? (n % 4 === 1 ? [4, 1] : [1, 0.36]) : n % 3 === 1 ? [1, 0.42] : n % 3 ? [4, 1] : [3, 1] });
    if (o.ac) { const A = new MeshBits(), L = new MeshBits(), y = 0.55; RF.add('paintedMetal', roundBox(0.95, 0.42, 0.34, 0.03, 1), wx, y - 0.21, 0.16, C(0xc4bfb0)); A.ring(wx - 0.43, wx + 0.43, y - 0.17, y + 0.17, 0.03, 0.328, 0.346); for (let k = 0; k < 9; k++) A.bar(wx - 0.4, wx + 0.2, y - 0.13 + k * 0.032, y - 0.118 + k * 0.032, 0.335, 0.345, 'ftb'); A.put(RF, 'paintedMetal', C(0x9c988a)); L.bar(wx - 0.4, wx + 0.4, y - 0.14, y + 0.14, 0.33, 0.336, 'f'); L.put(RF, 'dark', C(0x222321)); RF.box('metal', wx, 0.3, 0.12, 0.9, 0.04, 0.24, C(0x6e6a60), 1); }
    else if (n % 4 !== 3) { const x = wx - sx * 0.12, z = 0.66, t = (fractOf(n * 0.61) - 0.5) * 0.9; shellChair(RF, x, 0, z, t, [0x3d6a66, 0x8a3428, 0xb0a888, 0x4a6a44][n % 4]); colO(RF, x - 0.3, x + 0.3, z - 0.34, z + 0.34); } }
  // number plate, bug light in its cage over the door
  if (!o.noDoor) { roomPlate(RF, dx + sx * 0.79, n); bugLight(RF, dx, 2.62, !o.bulb); }
}
function roomPlate(G, x, n) { G.box('paintedMetal', x, 1.62, 0.012, 0.29, 0.21, 0.02, C(0x8a8678), 1); mq(G, x, 1.62, 0.0235, 0.27, 0.19, MOTEL.uv.num[n - 1]); for (const e of [-0.125, 0.125]) G.box('metal', x + e, 1.62, 0.025, 0.012, 0.012, 0.006, C(0x6a665a), 1); }   // beside the door, where a tired driver can read it
function motelDoor(G, x, sx, n, trim, col) {   // a painted slab with planted mouldings; knob, deadbolt, peephole, a kick plate somebody's boots have polished
  const T = new MeshBits(), D = new MeshBits(), P = new MeshBits(), M = new MeshBits(), k = x - sx * 0.39, brass = C(0xa08a56);
  T.ring(x - 0.58, x + 0.58, 0, 2.25, [0.1, 0.1, 0, 0.1], 0, 0.09); T.put(G, 'trim', trim); D.bar(x - 0.48, x + 0.48, 0.03, 2.15, 0.0, 0.05, 'f'); D.put(G, 'paintedMetal', col); G.box('dark', x, 0.02, 0.05, 0.96, 0.03, 0.1, C(0x1b1a18), 1); M.bar(x - 0.5, x + 0.5, 0.0, 0.022, 0.02, 0.13, 'ft');
  for (const [a, b] of [[1.24, 1.98], [0.36, 1.08]]) { P.ring(x - 0.34, x + 0.34, a, b, 0.032, 0.05, 0.064); P.ring(x - 0.27, x + 0.27, a + 0.07, b - 0.07, 0.012, 0.05, 0.056); } P.put(G, 'paintedMetal', col.clone().multiplyScalar(0.86)); M.bar(x - 0.45, x + 0.45, 0.05, 0.25, 0.05, 0.054, 'flrt'); M.bar(k - 0.035, k + 0.035, 0.9, 1.12, 0.05, 0.056); M.put(G, 'metal', C(0x9a978c));
  G.add('metal', lathe([[0.012, 0], [0.014, 0.03], [0.03, 0.045], [0.034, 0.062], [0.024, 0.078], [0, 0.082]], 14).rotateX(Math.PI / 2), k, 0.98, 0.055, brass); G.add('metal', lathe([[0.03, 0], [0.028, 0.014], [0.012, 0.018], [0, 0.018]], 14).rotateX(Math.PI / 2), k, 1.2, 0.05, brass); G.add('metal', lathe([[0.016, 0], [0.014, 0.008], [0.007, 0.008], [0.006, 0.003], [0, 0.003]], 10).rotateX(Math.PI / 2), x, 1.52, 0.05, brass); for (const y of [0.28, 1.1, 1.92]) G.add('metal', cylGeo(0.011, 0.011, 0.09, 8), x + sx * 0.485, y, 0.062, brass);
  if (n % 5 === 2) { G.box('trim', k, 0.86, 0.066, 0.09, 0.2, 0.004, C(0xb84a3a), 1); G.sign(k, 0.84, 0.0685, 0.084, 0.13, signUV('DO NOT DISTURB', 'block', 0.65, '#b84a3a', '#f0e8d8')); }
}
function sliderWin(G, x, y, w, h, o) {   // an aluminium slider in a painted casing: one light fixed, the other running in front of it
  const T = new MeshBits(), M = new MeshBits(), c = 0.1, x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2; T.ring(x0 - c, x1 + c, y0 - 0.02, y1 + c, [c, c, 0.02, c], 0, 0.05); T.bar(x0 - c - 0.04, x1 + c + 0.04, y1 + c, y1 + c + 0.04, 0, 0.09, 'flrt'); T.bar(x0 - c - 0.05, x1 + c + 0.05, y0 - 0.075, y0 - 0.02, 0, 0.14); T.bar(x0 - c, x1 + c, y0 - 0.15, y0 - 0.075, 0, 0.04, 'flrb'); T.put(G, 'trim', o.trim);
  M.ring(x0, x1, y0, y1, 0.03, 0, 0.044, false); M.bar(x0 + 0.03, x1 - 0.03, y0 + 0.03, y0 + 0.036, 0.0, 0.044, 't'); M.ring(x - 0.028, x1 - 0.03, y0 + 0.03, y1 - 0.03, 0.036, 0.018, 0.034); M.bar(x - 0.03, x + 0.006, y0 + 0.03, y1 - 0.03, 0.0, 0.016, 'fl'); M.bar(x - 0.018, x - 0.002, y - 0.06, y + 0.06, 0.034, 0.046); M.put(G, 'metal', C(0xa6a8a4));
  if (o.open) return; const W = [x, y, w, h]; for (const [a, b, z] of [[x0 + 0.03, x - 0.028, 0.008], [x + 0.008, x1 - 0.066, 0.024]]) G.glass((a + b) / 2, y, z, b - a, h - (z > 0.01 ? 0.13 : 0.06), o, W);
}
function bugLight(G, x, y, on) {   // a jelly jar in a cast cage
  const I = C(0x3a3a36), z = 0.17, M = new MeshBits(); G.add('paintedMetal', lathe([[0.055, 0], [0.055, 0.012], [0.03, 0.03]], 14).rotateX(Math.PI / 2), x, y, 0, I); G.add('paintedMetal', tubeAlong([[x, y, 0.02], [x, y + 0.03, 0.1], [x, y + 0.02, z], [x, y - 0.02, z]], 0.012, 10, 6), 0, 0, 0, I); G.add('paintedMetal', lathe([[0, 0.035], [0.035, 0.03], [0.06, 0], [0.056, -0.012], [0, -0.012]], 14), x, y - 0.03, z, I);
  G.add(on ? 'bulb' : 'trim', lathe([[0, -0.165], [0.03, -0.155], [0.045, -0.12], [0.047, -0.03], [0.04, 0]], 12), x, y - 0.035, z, on ? C(0xf2cf74) : C(0xb8a878)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; M.taper(x + Math.cos(a) * 0.056, z + Math.sin(a) * 0.056, y - 0.2, y - 0.03, 0.004, 0.004); } M.put(G, 'paintedMetal', I); for (const v of [-0.09, -0.195]) G.add('paintedMetal', new THREE.TorusGeometry(0.056, 0.0045, 5, 16).rotateX(Math.PI / 2), x, y + v, z, I);
}
const bentSheet = (fn, nu, nv) => { const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = fn(p.getX(i) * 2, p.getY(i) + 0.5); p.setXYZ(i, q[0], q[1], q[2]); } g.computeVertexNormals(); const b = g.clone(), ix = b.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } const n = b.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return BGU.mergeGeometries([g, b], false); };
function shellChair(F, x, y, z, ry, col) {   // the pressed-steel lawn chair, 1949 to for ever: a scallop back, a pan seat, two bent tubes to rock on
  const S = subFrame(F, x, y, z, ry), c = C(col), w = C(0xc8c4b6);
  S.add('paintedMetal', bentSheet((u, v) => { const e = 1 - 0.34 * Math.pow(Math.abs(u), 2.6) * v, hw = 0.225 + 0.05 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.62); return [u * hw, 0.41 + v * 0.47 * e, -0.2 - v * 0.17 + 0.055 * u * u + 0.007 * Math.cos(u * 14) * v]; }, 16, 8), 0, 0, 0, c);
  S.add('paintedMetal', bentSheet((u, v) => { const k = v; return [u * (0.235 + 0.012 * k), 0.405 + 0.03 * u * u - 0.03 * Math.sin(k * Math.PI) - (k > 0.88 ? (k - 0.88) * 0.3 : 0) + (k < 0.1 ? (0.1 - k) * 0.25 : 0), -0.215 + k * 0.45]; }, 10, 9), 0, 0, 0, c);
  for (const s of [-1, 1]) { S.add('paintedMetal', tubeAlong([[s * 0.27, 0.6, -0.27], [s * 0.285, 0.625, -0.05], [s * 0.285, 0.62, 0.17], [s * 0.275, 0.53, 0.265], [s * 0.26, 0.3, 0.27], [s * 0.25, 0.07, 0.25], [s * 0.245, 0.016, 0.17], [s * 0.24, 0.014, -0.12], [s * 0.225, 0.014, -0.29]], 0.0135, 30, 7), 0, 0, 0, w); S.add('paintedMetal', bentSheet((u, v) => [s * 0.285 + u * 0.03, 0.646 - 0.008 * u * u, -0.1 + v * 0.26], 4, 3), 0, 0, 0, c); rod(S, 'paintedMetal', [s * 0.262, 0.385, 0.17], [s * 0.27, 0.6, -0.27], 0.011, w, 6); rod(S, 'paintedMetal', [s * 0.262, 0.385, 0.26], [s * 0.2, 0.385, 0.2], 0.011, w, 6); }
  rod(S, 'paintedMetal', [-0.226, 0.014, -0.29], [0.226, 0.014, -0.29], 0.0135, w, 7); rod(S, 'paintedMetal', [-0.27, 0.6, -0.27], [0.27, 0.6, -0.27], 0.0135, w, 7);
}

function buildMotel() {
  const B = TOWN.b, M = MOTEL, { RW, WD, WH, FZ, XA0, XB0, XB1, NA, NB } = M, FL = M.FL;
  // ---------- the site: turned to follow the highway, graded flat at the road's level
  const road = northRoad('hwyS'), q = road.S.reduce((a, b) => (Math.abs(b.z - 356) < Math.abs(a.z - 356) ? b : a));
  const ry = Math.atan2(q.tz, -q.tx), y0 = q.y - 0.02, F = new Frame(q.x, y0, q.z, ry); M.F = F; M.ry = ry; M.y0 = y0;
  { const cs = [[-37, -54], [33, -54], [33, -5.5], [-37, -5.5]].map(([x, z]) => F.P(x, 0, z)), bx0 = Math.min(...cs.map((p) => p.x)), bx1 = Math.max(...cs.map((p) => p.x)), bz0 = Math.min(...cs.map((p) => p.z)), bz1 = Math.max(...cs.map((p) => p.z));
    FLATS.push({ cx: (bx0 + bx1) / 2, cz: (bz0 + bz1) / 2, w: bx1 - bx0, d: bz1 - bz0, m: 8, y: y0 }); }
  M.signMat = null; M.bSign = new Bucket('motelSigns'); M.bTube = new Bucket('motelTubes');
  buildMotelSheet(); buildMotelExtraSheet();
  const site = obbOf(F, -37, 33, -54, -5.5); SITES.push({ cx: site.cx, cz: site.cz, hx: site.hx, hz: site.hz, ry, name: 'motel' });
  occRect(site.cx, site.cz, 70, 48.5, ry, 2); openMark(site.cx, site.cz, 44, 1);
  const lotY = 0.05;
  // ---------- the paved lot with its entry and exit, the gravel behind, the painted stalls
  M.lotMat = wetMat({ tex: TEX.asphalt, color: 0xd4cfc6, fray: 0.35, film: true, puddles: 1.5, reflect: true, wetDark: 0.29, wetRough: 0.32, wetReflect: 0.52, normalScale: 0.95, polygonOffset: true });
  M.backMat = wetMat({ color: 0xccc4b8, tex: TEX.gravel, fray: 0.9, puddles: 1.0, reflect: true, wetDark: 0.4, wetRough: 0.62, wetReflect: 0.3, normalScale: 1.1, polygonOffset: true });
  motelApron(F, -35, 20.4, -30.4, -6.8, 3.5, M.lotMat, lotY, 1.2, 7, [[-21.5, -13, -8, -4.0], [7.0, 14.6, -8, -4.0]]);
  motelApron(F, -21.5, -12.8, -9.2, -3.9, 0.8, M.lotMat, lotY + 0.002, 0.2, 9); motelApron(F, 7.2, 14.4, -9.2, -3.9, 0.8, M.lotMat, lotY + 0.002, 0.2, 11);
  motelApron(F, -28, 30, -49, -33.2, 5, M.backMat, 0.045, 1.8, 13);
  { const P = new Bucket('motelPaint'), pc = C(0xcfc8b2);
    for (let k = 0; k <= NA; k++) { const x = XA0 + k * RW; P.addMatrix(boxGeo(0.12, 0.02, 4.4), F.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, lotY + 0.012, FZ + RW * 0 + 2.1 + 2.6)), pc); }
    for (let k = 0; k <= NB; k++) { const z = FZ + k * RW; P.addMatrix(boxGeo(4.4, 0.02, 0.12), F.m.clone().multiply(new THREE.Matrix4().makeTranslation(XB0 - 2.1 - 2.6, lotY + 0.012, z)), pc); }
    P.addMatrix(boxGeo(0.12, 0.02, 3.0), F.m.clone().multiply(new THREE.Matrix4().makeTranslation(-26.6, lotY + 0.012, -26.6)), C(0xd8c040)); // the one yellow line: OFFICE PARKING ONLY
    M.paint = P; M.paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); }
  const bodyC = C(MC.siding), trim = C(MC.trim), postC = C(MC.post);
  const roofCol = () => C(0x2f342f).lerp(C(0x4a4a40), mrand());
  // ---------- foundations and the covered walkways
  const ox0 = -27.2; M.ox0 = ox0;
  F.box('concreteV', (ox0 - 0.2 + XB1 + 0.2) / 2, (FL - 0.3) / 2 - 0.008, FZ - WD / 2, XB1 - ox0 + 0.4, FL + 0.284, WD + 0.4, C(0x9a968c), 2);
  F.box('concreteV', (XB0 + XB1) / 2, (FL - 0.3) / 2, FZ + NB * RW / 2, WD + 0.4, FL + 0.3, NB * RW, C(0x9a968c), 2);
  F.box('slab', (XA0 + XB0 + 0.2) / 2, (FL - 0.3) / 2, FZ + 1.05, XB0 - XA0 + 0.2, FL + 0.3, 2.1, C(0xa9a59b), 2.1); platO(F, XA0, XB0 + 0.2, FZ, FZ + 2.1, y0 + FL);
  F.box('slab', XB0 - 1.05, (FL - 0.3) / 2 - 0.002, FZ + 1.05 + (NB * RW + 0.6) / 2 - 1.05, 2.1, FL + 0.292, NB * RW + 0.6, C(0xa9a59b), 2.1); platO(F, XB0 - 2.1, XB0, FZ, FZ + NB * RW + 0.6, y0 + FL);
  // ---------- the long wing and the short wing: weathered bodies, the rooms' fronts laid on them (Room 9 is hollowed out of the short wing in 05k)
  F.box('siding', (XA0 + XB1) / 2, FL + WH / 2, FZ - WD / 2, XB1 - XA0, WH, WD, bodyC, 2.4);
  F.box('siding', (XB0 + XB1) / 2, FL + WH / 2, FZ + (NB - 1) * RW / 2 + RW, WD, WH, (NB - 1) * RW, bodyC, 2.4);  // rooms 10 to 12
  dryBox(F, XA0, XB1, FZ - WD, FZ, FL + WH); dryBox(F, XA0, XB0 + 0.2, FZ, FZ + 2.3, FL + WH - 0.5); dryBox(F, XB0 - 2.3, XB1, FZ, FZ + NB * RW, FL + WH - 0.5);
  // ---------- roofs: a low gable over each wing (the short wing's valley runs into the long one), a lean-to over each walkway, fascia and ridge caps
  const eave = (x, y, z, len, turn) => {   // the board along the edge of a porch roof: painted wood in lengths, a narrower one along its top, a tin drip edge; every length a little differently worn
    const E = subFrame(F, x, y, z, turn), q = mulberry32(977 + Math.round(len * 10)); let a = -len / 2; for (let i = 0; a < len / 2 - 0.02; i++) { const l = Math.min(len / 2 - a, 3.1 + q() * 1.3), k = 0.9 + q() * 0.16; E.box('wood', a + l / 2, -0.012, 0, l - 0.006, 0.236, 0.084, C(MC.fascia).multiplyScalar(k), 1.4); a += l; }
    E.box('wood', 0, 0.082, 0.026, len, 0.092, 0.07, C(MC.fascia).multiplyScalar(0.95), 1.4); E.box('metal', 0, 0.136, 0.034, len + 0.02, 0.018, 0.1, C(0x4a4f4a), 1); E.box('metal', 0, 0.121, 0.081, len + 0.02, 0.034, 0.005, C(0x4a4f4a), 1);
  };
  const pitch = 0.38, half = WD / 2 + 0.55, rise = half * Math.tan(pitch), eaveY = FL + WH - 0.02, fasc = C(MC.fascia), capC = C(0x2f342f);
  for (const sg of [-1, 1]) F.box('roof', (XA0 + XB1 + 0.4) / 2, eaveY + rise / 2 + 0.07, FZ - WD / 2 + sg * half / 2, XB1 - XA0 + 0.6, 0.14, half / Math.cos(pitch), roofCol(), 3, 0, sg * pitch);
  F.box('trim', (XA0 + XB1 + 0.4) / 2, eaveY + 0.07, FZ + 0.55, XB1 - XA0 + 0.6, 0.22, 0.1, fasc, 1); F.box('trim', (XA0 + XB1 + 0.4) / 2, eaveY + 0.07, FZ - WD - 0.55, XB1 - XA0 + 0.6, 0.22, 0.1, fasc, 1);
  F.box('metal', (XA0 + XB1 + 0.4) / 2, eaveY + rise + 0.16, FZ - WD / 2, XB1 - XA0 + 0.7, 0.1, 0.22, capC, 1);
  F.add('siding', triPrism(2 * half, rise + 0.02, 0.18, 2.4), XB1 + 0.1, eaveY, FZ - WD / 2, bodyC, Math.PI / 2);
  { const xc = (XB0 + XB1) / 2, zS = FZ - WD / 2, zE = FZ + NB * RW + 0.55, lenB = zE - zS, zc = (zS + zE) / 2;
    for (const sg of [-1, 1]) { F.box('roof', xc + sg * half / 2, eaveY + rise / 2 + 0.07, zc, half / Math.cos(pitch), 0.14, lenB, roofCol(), 3, 0, 0, -sg * pitch); F.box('trim', xc + sg * half, eaveY + 0.07, zc + 0.3, 0.1, 0.22, lenB - 0.6, fasc, 1); }
    F.box('metal', xc, eaveY + rise + 0.16, zc, 0.22, 0.1, lenB, capC, 1);
    F.add('siding', triPrism(2 * half, rise + 0.02, 0.16, 2.4), xc, eaveY, FZ + NB * RW - 0.08, bodyC); F.box('trim', xc, eaveY + 0.07, zE, 2 * half, 0.22, 0.1, fasc, 1); }
  { const run = 2.55, drop = 0.34, ang = Math.atan2(drop, run), len = Math.hypot(run, drop), yHi = FL + WH - 0.3, yc = yHi - drop / 2, zB1 = FZ + NB * RW + 0.6;
    F.box('roof', (XA0 - 0.1 + XB0 + 0.1) / 2, yc + 0.07, FZ + run / 2, XB0 - XA0 + 0.2, 0.12, len, roofCol(), 3, 0, ang); F.box('trim', (XA0 + XB0) / 2, yc, FZ + run / 2, XB0 - XA0 + 0.16, 0.03, len - 0.04, C(0xb9b19c), 1, 0, ang); { const M = new MeshBits(), P = subFrame(F, 0, yc - 0.016, FZ + run / 2, 0), t = Math.tan(ang); for (let x = XA0; x < XB0; x += 0.61) M.face([x, -t * -run / 2, -run / 2], [x + 0.012, -t * -run / 2, -run / 2], [x + 0.012, -t * run / 2, run / 2], [x, -t * run / 2, run / 2], [0, -1, 0]); M.put(P, 'dark', C(0x6a6456)); } eave((XA0 - 0.6 + XB0 + 0.1) / 2, yHi - drop - 0.08, FZ + run, XB0 - XA0 + 0.7, 0);
    F.box('wood', (XA0 + XB0 + 0.2) / 2, FL + 2.4, FZ + run - 0.45, XB0 - XA0 + 0.4, 0.2, 0.24, C(0x4a3a2e), 1);
    for (let k = 0; k <= NA - 2; k += 2) { const x = XA0 + k * RW; F.add('wood', poleGeo(0.1, 0.13, 2.4, 8, 1), x, FL + 1.2, FZ + run - 0.45, postC); colO(F, x - 0.18, x + 0.18, FZ + run - 0.63, FZ + run - 0.27); }
    F.add('wood', poleGeo(0.1, 0.13, 2.4, 8, 1), XB0 - 2.0, FL + 1.2, FZ + run - 0.45, postC); colO(F, XB0 - 2.18, XB0 - 1.82, FZ + run - 0.63, FZ + run - 0.27);
    F.box('roof', XB0 - run / 2, yc + 0.07, FZ + (zB1 - FZ) / 2, len, 0.12, zB1 - FZ, roofCol(), 3, 0, 0, ang); F.box('trim', XB0 - run / 2, yc, FZ + (zB1 - FZ) / 2, len - 0.04, 0.03, zB1 - FZ - 0.04, C(0xb9b19c), 1, 0, 0, ang); eave(XB0 - run, yHi - drop - 0.08, FZ + (zB1 - FZ) / 2, zB1 - FZ, -Math.PI / 2);
    F.box('wood', XB0 - 2.1, FL + 2.4, FZ + (zB1 - FZ) / 2, 0.24, 0.2, zB1 - FZ - 0.2, C(0x4a3a2e), 1);
    for (const z of [FZ + 2 * RW, FZ + 4 * RW]) { F.add('wood', poleGeo(0.1, 0.13, 2.4, 8, 1), XB0 - 2.1, FL + 1.2, z, postC); colO(F, XB0 - 2.28, XB0 - 1.92, z - 0.18, z + 0.18); } }
  // ---------- the rooms
  const lampAnchors = [];
  for (let k = 1; k <= NA; k++) { const x = XA0 + (k - 0.5) * RW, RF = new Frame(...F.P(x, FL, FZ).toArray(), ry); M.pos['r' + k] = F.P(x, FL, FZ + 2.4);
    roomFront(RF, k, { lit: [0, 5, 0, 3, 5, 0, 5, 0][k - 1], ac: k % 3 === 2 }); if (k % 2) lampAnchors.push(RF.P(1.15 * (k % 2 ? 1 : -1), 2.4, 0.5)); }
  for (let j = 1; j <= NB; j++) { const z = FZ + (j - 0.5) * RW, n = NA + j, RF = new Frame(...F.P(XB0, FL, z).toArray(), ry - Math.PI / 2); M.pos['r' + n] = F.P(XB0 - 2.4, FL, z);
    roomFront(RF, n, { lit: [0, 0, 5, 0][j - 1], ac: j === 3, noDoor: n === 9, noWindow: n === 9, bulb: n === 9 }); if (n !== 9 && j % 2 === 0) lampAnchors.push(RF.P(-1.15, 2.4, 0.5)); }
  for (const p of lampAnchors) addAnchor({ pos: p, color: new THREE.Color(1.0, 0.82, 0.44), power: 8, distance: 9.5, glow: 0.035, kind: 'porch', group: 'porch', onRange: [17.4, 30.9] });
  // the stone and cedar of the office, the sign, the cars, the truck out the back: built below
  buildMotelOffice(F, y0, B, roofCol);
  buildMotelSign(F, y0);
  buildMotelLot(F, y0);
  buildMotelBack(F, y0);
  buildRoom9(F, y0);                 // 05k_world_motel_rooms.js
  M.paint.build(M.paintMat, { shadow: false });
  occRect(site.cx, site.cz, 70, 48.5, ry, 2);
}
function finishMotel() {
  const M = MOTEL; M.sheetTex = toTex(M.sc, { srgb: true, repeat: false });
  M.signMat = decal(wetMat({ tex: { map: M.sheetTex }, roughness: 0.7, wetScale: 0.4 }));
  M.tubeMat = letterMat({ map: M.sheetTex, roughness: 0.4, envMapIntensity: 0.9 });
  M.bSign.build(M.signMat, { shadow: false }); M.bTube.build(M.tubeMat, { shadow: false });
  finishRoom9();
}

// ---------------------------------------------------------------- shared bits: a leaf on a hinge, interior materials
function motelTextures() {
  const M = MOTEL; if (M.glassMat) return;
  M.glassMat = new THREE.MeshPhysicalMaterial({ color: 0x9fb4b0, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.13, envMapIntensity: 1.6, depthWrite: false, emissive: 0xffc890, emissiveIntensity: 0 });
  M.glowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.4 });
  M.bGlow = new Bucket('motelGlow');
}
function hingedDoor(F, hx, hy, hz, w, h, build, ang0 = 0, mat = null) { // hinge at local (hx, hy, hz); the leaf spans +x from the hinge; positive angle swings it inward (toward -z)
  const db = new Bucket('motelDoorLeaf'); build(db, w, h); const mesh = db.build(mat || MATS.paintedMetal, { loose: true }), pv = new THREE.Group(); pv.position.copy(F.P(hx, hy, hz)); pv.rotation.y = F.ry + ang0; pv.add(mesh); scene.add(pv); return pv;
}

// ---------------------------------------------------------------- Lorraine's office: stone, cedar, a lobby behind real glass, a counter with a bulletproof partition
function buildMotelOffice(F, y0, B, roofCol) {
  const M = MOTEL, { WD, WH, FZ, XA0 } = M, FL = M.FL, ox0 = M.ox0; motelTextures();
  const bodyC = C(MC.siding), trim = C(MC.trim), cedar = C(0x86684a), stone = (k) => C(0x6e6a64).lerp(C(0xa49a8c), (k * 0.37) % 1);
  const xc = (ox0 + XA0) / 2, zF = FZ + 2.0, zB = FZ - WD, D = zF - zB, lx0 = -23.6, lx1 = -14.6, zL0 = zF - 0.2, zL1 = zF - 3.6;
  M.office = { F, lx0, lx1, zL0, zL1 };
  // walls: the west end is solid (storage, the chimney), the front wall is cut for the door and two windows, the lobby is hollow
  const wb = (x0, x1, y0, y1) => F.box('siding', (x0 + x1) / 2, FL + (y0 + y1) / 2, zF - 0.1, x1 - x0, y1 - y0, 0.2, bodyC, 2.4);
  F.box('siding', (ox0 + lx0) / 2, FL + WH / 2, zB + D / 2, lx0 - ox0, WH, D, bodyC, 2.4);                                 // west solid block
  wb(lx0, -23.0, 0, WH); wb(-20.4, -19.7, 0, WH); wb(-18.7, -17.8, 0, WH); wb(-15.2, XA0, 0, WH);
  for (const [a, b] of [[-23.0, -20.4], [-17.8, -15.2]]) { wb(a, b, 0, 0.85); wb(a, b, 2.25, WH); }
  wb(-19.7, -18.7, 2.2, WH);
  F.box('siding', XA0 - 0.2, FL + WH / 2, zB + (zL0 - zB) / 2 + 0.0, 0.4, WH, zF - zB - 0.2, bodyC, 2.4);                    // east wall
  F.box('siding', (lx0 + XA0) / 2, FL + WH / 2, zB + 0.1, XA0 - lx0, WH, 0.2, bodyC, 2.4);                                  // back wall
  for (const [a, b] of [[-23.0, -20.4], [-17.8, -15.2]]) { frameWin(F, (a + b) / 2, FL + 1.55, zF, b - a, 1.4, trim); F.box('trim', (a + b) / 2, FL + 0.82, zF + 0.1, b - a + 0.3, 0.06, 0.22, trim, 1); }
  for (const s of [-1, 1]) F.box('trim', -19.2 + s * 0.585, FL + 1.1, zF + 0.02, 0.17, 2.3, 0.06, trim, 1); F.box('trim', -19.2, FL + 2.32, zF + 0.05, 1.5, 0.12, 0.12, trim, 1);
  // cedar shake gable above, stone chimney at the west end, a big roof that makes it look like a lodge
  const pitchO = 0.42, halfO = (XA0 + 0.1 - ox0) / 2 + 0.4, riseO = halfO * Math.tan(pitchO), eaveO = FL + WH - 0.02, xcO = (ox0 + XA0 + 0.1) / 2 - 0.0;
  for (const sg of [-1, 1]) F.box('roof', xcO + sg * halfO / 2, eaveO + riseO / 2 + 0.07, zB + (D + 1.6) / 2 - 0.6, halfO / Math.cos(pitchO), 0.14, D + 1.6, roofCol(), 3, 0, 0, -sg * pitchO);
  F.box('metal', xcO, eaveO + riseO + 0.16, zB + (D + 1.6) / 2 - 0.6, 0.22, 0.1, D + 1.6, C(0x2f342f), 1);
  for (const sg of [-1, 1]) F.box('trim', xcO + sg * halfO, eaveO + 0.07, zB + (D + 1.6) / 2 - 0.6, 0.1, 0.22, D + 1.6, C(MC.fascia), 1);
  for (const zz of [zF - 0.0, zB + 0.1]) F.add('siding', triPrism(2 * halfO, riseO, 0.2, 2.4), xcO, eaveO + 0.02, zz, cedar);
  mq(F, xcO, eaveO + riseO * 0.42, zF + 0.12, 4.6, 1.15, M.uv.poleMotor); F.box('trim', xcO, eaveO + riseO * 0.42, zF + 0.07, 4.9, 1.4, 0.06, C(0x3a2a20), 1);
  {   // a river-rock chimney up the west wall: a broad hearth, shoulders, two clay pots under a rain hood, lead where the roof meets it
    const cx = ox0 - 0.52, zc = zB + D * 0.55, hx = 0.58, wide = 1.02, thin = 0.56, ya = FL + 2.0, yb = FL + 2.72, top = FL + 5.35, q = mulberry32(1955), hz = (y) => lerp(wide, thin, smooth(ya, yb, y) * 0.35 + clamp((y - ya) / (yb - ya), 0, 1) * 0.65), gy = Math.min(...[-1.2, 0, 1.2].map((d) => { const p = F.P(cx - hx, 0, zc + d); return drawnHeight(p.x, p.z) - F.m.elements[13]; })) - 0.12, roofY = (x) => eaveO + (x - (xcO - halfO)) * Math.tan(pitchO) + 0.07 + 0.07 / Math.cos(pitchO);
    riverRock(F, cx, zc, hx, hz, gy, top, q, { soot: true, ys: [gy, ya, lerp(ya, yb, 0.25), lerp(ya, yb, 0.5), lerp(ya, yb, 0.75), yb, top], skip: (u, y, U, p) => Math.abs(u - 0.3) < 0.25 && Math.abs(y - gy - 0.46) < 0.2 || p[0] > ox0 + 0.04 && y < eaveO - 0.1 || p[0] > ox0 - 0.38 && y < roofY(p[0]) - 0.12 && y > eaveO - 0.1 });
    const K = new MeshBits(), L = new MeshBits(), I = new MeshBits(), a = hx + 0.09, b = thin + 0.09; K.bar(cx - a, cx + a, top, top + 0.09, zc - b, zc + b, 'flrkb', 2); for (const [p, r2, n] of [[[[-a, b], [a, b]], [[-a + 0.24, b - 0.2], [a - 0.24, b - 0.2]], [0, 0.95, 0.3]], [[[a, -b], [-a, -b]], [[a - 0.24, -b + 0.2], [-a + 0.24, -b + 0.2]], [0, 0.95, -0.3]], [[[-a, -b], [-a, b]], [[-a + 0.24, -b + 0.2], [-a + 0.24, b - 0.2]], [-0.3, 0.95, 0]], [[[a, b], [a, -b]], [[a - 0.24, b - 0.2], [a - 0.24, -b + 0.2]], [0.3, 0.95, 0]]]) K.face([cx + p[0][0], top + 0.09, zc + p[0][1]], [cx + p[1][0], top + 0.09, zc + p[1][1]], [cx + r2[1][0], top + 0.16, zc + r2[1][1]], [cx + r2[0][0], top + 0.16, zc + r2[0][1]], n, null, 2);
    K.bar(cx - a + 0.24, cx + a - 0.24, top + 0.15, top + 0.16, zc - b + 0.2, zc + b - 0.2, 't', 2); K.put(F, 'concreteV', C(0x86827a));
    for (const s of [-1, 1]) F.add('trim', lathe([[0.125, 0], [0.13, 0.26], [0.15, 0.28], [0.15, 0.33], [0.115, 0.33], [0.1, 0.05]], 14), cx, top + 0.15, zc + s * 0.19, C(0x7c4e38));
    for (const x of [-0.24, 0.24]) for (const z of [-0.37, 0.37]) I.strut([cx + x, top + 0.13, zc + z], [cx + x, top + 0.68, zc + z], 0.022, 0.022); I.bar(cx - 0.33, cx + 0.33, top + 0.66, top + 0.68, zc - 0.47, zc + 0.47, 'flrktb'); I.put(F, 'rust', C(0xd8c8bc));
    // lead: a sheet up the back where the slope runs into it, and steps down each side
    const x1 = cx + hx, xe = xcO - halfO - 0.04, h1 = roofY(x1); L.bar(x1 + 0.03, x1 + 0.066, h1 - 0.1, h1 + 0.2, zc - thin - 0.1, zc + thin + 0.1, 'flrkt'); L.face([x1 + 0.07, h1 + 0.05, zc - thin - 0.1], [x1 + 0.07, h1 + 0.05, zc + thin + 0.1], [x1 + 0.34, roofY(x1 + 0.34) + 0.012, zc + thin + 0.1], [x1 + 0.34, roofY(x1 + 0.34) + 0.012, zc - thin - 0.1], [0, 1, 0]); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const p = lerp(xe, x1, k / 3), r = lerp(xe, x1, (k + 1) / 3) + 0.03, y = roofY(r); L.bar(p, r, roofY(p) - 0.12, y + 0.11, zc + s * (thin + 0.05) - 0.012, zc + s * (thin + 0.05) + 0.012, 'flrkt'); }
    L.put(F, 'paintedMetal', C(0x74756f), 1);
    // the ash door, a hearth's worth of split fir by the wall
    const E = new MeshBits(); E.ring(-0.19, 0.19, gy + 0.32, gy + 0.6, 0.04, 0, 0.045); E.bar(-0.15, 0.15, gy + 0.36, gy + 0.56, 0, 0.028, 'f'); E.bar(-0.03, 0.03, gy + 0.44, gy + 0.47, 0.028, 0.06, 'flrtb'); const EF = subFrame(F, cx - hx, 0, zc + 0.3, -Math.PI / 2); E.put(EF, 'rust', C(0xb0a090)); EF.box('concreteV', 0, gy + 0.46, 0, 0.46, 0.36, 0.05, C(0x8a857a), 2);
    { const wz = zB + 1.55, p = F.P(ox0 - 0.42, 0, wz); woodPile(F, ox0 - 0.42, drawnHeight(p.x, p.z) - F.m.elements[13], wz, C(0x3a5a78)); colO(F, ox0 - 0.75, ox0, wz - 1.35, wz + 1.35); }
    SMOKE_SOURCES.push(F.P(cx, top + 0.75, zc)); colO(F, cx - hx, cx + hx, zc - wide, zc + wide);
  }
  // the porte-cochère: a flat roof on peeled posts, fluorescent tubes under it, the machines against the wall
  { const zc0 = zF, zc1 = zF + 5.5, x0 = ox0 - 0.2, x1 = XA0 - 0.1;
    F.box('slab', (x0 + x1) / 2, (FL - 0.3) / 2, (zc0 + zc1) / 2, x1 - x0, FL + 0.3, zc1 - zc0, C(0xa9a59b), 2.1); platO(F, x0, x1, zc0, zc1, y0 + FL); dryBox(F, x0, x1, zc0, zc1, FL + 3.0);
    F.box('roof', (x0 + x1) / 2, FL + 3.1, (zc0 + zc1) / 2, x1 - x0 + 0.4, 0.14, zc1 - zc0 + 0.4, C(0x3c3f3a), 3, 0, 0.03); { const w = x1 - x0 + 0.36, l = zc1 - zc0 + 0.36, M3 = new MeshBits(), Q = subFrame(F, (x0 + x1) / 2, FL + 3.012, (zc0 + zc1) / 2, 0), t = Math.tan(0.03); F.box('trim', (x0 + x1) / 2, FL + 3.026, (zc0 + zc1) / 2, w, 0.02, l, C(0xb9b19c), 1, 0, 0.03); for (let u = -w / 2 + 0.2; u < w / 2; u += 0.4) M3.face([u, t * l / 2, -l / 2], [u + 0.012, t * l / 2, -l / 2], [u + 0.012, -t * l / 2, l / 2], [u, -t * l / 2, l / 2], [0, -1, 0]); M3.put(Q, 'dark', C(0x6a6456)); } F.box('trim', (x0 + x1) / 2, FL + 3.0, zc1 + 0.2, x1 - x0 + 0.4, 0.4, 0.12, C(MC.fascia), 1);
    F.box('wood', (x0 + x1) / 2, FL + 2.76, zc1 - 0.4, x1 - x0, 0.26, 0.26, C(0x4a3a2e), 1);
    for (const px of [-26.6, -21.2, -15.6]) { F.add('wood', poleGeo(0.11, 0.14, 2.7, 8, 1), px, FL + 1.35, zc1 - 0.4, C(MC.post)); colO(F, px - 0.2, px + 0.2, zc1 - 0.6, zc1 - 0.2); }
    for (const px of [-24.6, -17.6]) { F.box('fluor', px, FL + 2.96, zF + 2.6, 1.5, 0.05, 0.3, C(0xffffff)); F.box('paintedMetal', px, FL + 3.01, zF + 2.6, 1.56, 0.07, 0.36, C(0xb8b8b0)); addAnchor({ pos: F.P(px, FL + 2.9, zF + 2.6), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(0.8, 0.95, 1.0), power: 115, angle: 1.2, penumbra: 0.85, distance: 14, glow: 0.07, kind: 'fluor', group: 'street' }); }
    F.box('trim', -19.2, FL + 2.56, zF + 0.5, 2.2, 0.5, 0.06, C(0x1a2c2c), 1); for (const s of [-0.85, 0.85]) F.box('metal', -19.2 + s, FL + 2.94, zF + 0.5, 0.02, 0.3, 0.02, C(0x2a2c2c)); F.neon(-19.2, FL + 2.56, zF + 0.55, 2.0, 0.48, neonUV('OFFICE', '#ff5a4a', 'block', 4.2, '#ffe0d8'), 4.2, [16.4, 31.6], 0xff5a4a, 0, 0);
    mq(F, -18.45, FL + 1.52, zF + 0.054, 0.46, 0.2, M.uv.bell, 0, 'bSign'); } // (the bell card by the door)
  // machines under the canopy, front faces lit from within
  [[-26.5, M.uv.ice, 0xd8dee0, 1.7, 'ice'], [-25.5, M.uv.soda, 0x9a1c1c, 1.85, 'soda'], [-24.45, M.uv.vend, 0x26323a, 1.9, 'jerky']].forEach(([x, uv, col, h, id]) => {
    const z = zF + 0.46; F.box('paintedMetal', x, FL + h / 2, z, 0.92, h, 0.8, C(col), 1); F.box('metal', x, FL + h + 0.02, z, 0.96, 0.05, 0.84, C(0x8a8e90), 1);
    { const G = subFrame(F, x, FL, z + 0.4, 0), M2 = new MeshBits(), K = new MeshBits(); M2.ring(-0.46, 0.46, 0.07, h, [0.055, 0.055, 0.03, 0.045], 0.0, 0.03); M2.put(G, 'paintedMetal', C(col).multiplyScalar(0.8)); K.bar(-0.45, 0.45, 0.0, 0.07, -0.02, 0.0, 'f'); K.put(G, 'dark', C(0x16181a)); if (id === 'soda') { K.bar(-0.36, 0.36, 0.17, 0.33, 0.0, 0.012, 'flrtb'); } if (id === 'ice') { const H = new MeshBits(); H.bar(-0.17, 0.17, h * 0.415, h * 0.44, 0.035, 0.06, 'flrtbk'); for (const e of [-0.15, 0.15]) H.bar(e - 0.012, e + 0.012, h * 0.42, h * 0.435, 0.0, 0.04, 'lrtb'); H.put(G, 'metal', C(0xb0b4b4)); } const V = sideFrame(F, 1, x + 0.46), N = new MeshBits(); for (let k = 0; k < 7; k++) N.bar(-z - 0.28, -z + 0.28, 0.2 + FL + k * 0.045, 0.215 + FL + k * 0.045, 0, 0.006, 'ftb'); N.put(V, 'dark', C(0x1a1c1e)); }
    const m = F.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, FL + h / 2 + 0.02, z + 0.41)); M.bGlow.addMatrix(quadGeo(0.8, h * 0.94, 1, uv[0], uv[1], uv[2], uv[3]), m, _white); colO(F, x - 0.47, x + 0.47, z - 0.41, z + 0.41); M.pos[id] = F.P(x, FL + 1.0, z + 0.9); });
  addAnchor({ pos: F.P(-25.5, FL + 1.8, zF + 1.2), color: new THREE.Color(0.9, 0.95, 1.0), power: 18, distance: 6, glow: 0.03, kind: 'fluor', group: 'street' });
  officeInside(F, FL);   // see 05x_motel_inside.js
  { const zc = zL1 + 0.3; colO(F, lx0, lx1, zc - 0.38, zc + 0.36); M.pos.counter = F.P(-19.2, FL, zc + 0.9); M.pos.lorraine = F.P(M.lorraineAt[0], FL, M.lorraineAt[1]); M.lorraineYaw = F.ry;
    dinerMesh(new THREE.PlaneGeometry(lx1 - lx0, 1.08), M.glassMat, F, (lx0 + lx1) / 2, FL + 1.64, zc - 0.09, 0, false).renderOrder = 3; }
  M.lobbyLights = [addAnchor({ pos: F.P(-19.2, FL + 2.6, -28.6), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(1.0, 0.82, 0.58), power: 26, angle: 1.3, penumbra: 0.95, distance: 7, glow: 0.0, kind: 'diner', group: 'blink' }), addAnchor({ pos: F.P(-19.0, FL + 2.6, -32.0), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(0.92, 1.0, 0.88), power: 18, angle: 1.3, penumbra: 0.95, distance: 6, glow: 0.0, kind: 'fluor', group: 'blink' })];
  // real glass in the two windows, the door: a leaf on a hinge, with a bell
  dinerMesh(new THREE.PlaneGeometry(2.6, 1.4), M.glassMat, F, -21.7, FL + 1.55, zF - 0.06, 0, false).renderOrder = 3; dinerMesh(new THREE.PlaneGeometry(2.6, 1.4), M.glassMat, F, -16.5, FL + 1.55, zF - 0.06, 0, false).renderOrder = 3;
  { const pv = hingedDoor(F, -19.7, FL, zF - 0.1, 1.0, 2.2, (db, w, h) => { const t = C(0x7d8f88), k = C(MC.teal), br = C(0x9a7a3c), b = (sx, sy, sz, x, y, z, c) => db.add(boxGeo(sx, sy, sz), x, y, z, 0, c);
      b(0.12, h - 0.02, 0.045, 0.06, h / 2, 0, t); b(0.12, h - 0.02, 0.045, w - 0.06, h / 2, 0, t); b(w - 0.24, 0.14, 0.045, w / 2, h - 0.08, 0, t); b(w - 0.24, 0.16, 0.045, w / 2, 0.09, 0, t); b(w - 0.24, 0.1, 0.045, w / 2, 0.74, 0, t); b(w - 0.24, 0.52, 0.02, w / 2, 0.43, 0, k);   // stiles, rails, a teal panel
      for (const s of [-1, 1]) { b(w - 0.1, 0.12, 0.004, w / 2, 0.09, s * 0.0245, br); b(0.07, 0.26, 0.005, w - 0.06, 1.05, s * 0.025, br); b(0.022, 0.2, 0.022, w - 0.06, 1.05, s * 0.062, br); for (const y of [0.96, 1.14]) b(0.018, 0.018, 0.045, w - 0.06, y, s * 0.042, br); }   // kick plates, push plates, pulls
      for (const y of [0.25, 1.1, 1.95]) b(0.03, 0.1, 0.012, 0.004, y, -0.027, br); }, 0, roomFill(wetMat({ vcol: true, wetScale: 0, roughness: 0.5 })));
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.3), M.glassMat); gl.position.set(0.5, 1.4, 0); gl.renderOrder = 3; pv.add(gl); M.door = pv; M.doorAng = 0; M.doorPos = F.P(-19.2, FL + 1.0, zF); M.bell = 0;
    colO(F, -19.75, -18.65, zF - 0.2, zF, () => !M.open); }
  colO(F, ox0, lx0, zB, zF); colO(F, lx0, -23.0, zF - 0.22, zF + 0.02); colO(F, -20.4, -19.75, zF - 0.22, zF + 0.02); colO(F, -18.65, -17.8, zF - 0.22, zF + 0.02); colO(F, -15.2, XA0, zF - 0.22, zF + 0.02);
  colO(F, -23.0, -20.4, zF - 0.22, zF - 0.1); colO(F, -17.8, -15.2, zF - 0.22, zF - 0.1); colO(F, lx0 - 0.2, lx0, zB, zF); colO(F, lx1, XA0, zB, zF - 0.1); colO(F, lx0, lx1, zB, zB + 0.25);
  dryBox(F, lx0, lx1, zB, zF, FL + 3.0); platO(F, lx0, lx1, zB, zF, y0 + FL); M.inside = { lx0, lx1, zL0, zB, floor: y0 + FL };
  M.pos.door = F.P(-19.2, 0, zF + 1.2); M.officeFront = F.P(-19.2, 0, zF);
}

// ---------------------------------------------------------------- the pole sign: Driftwood in aqua neon, and below it VACANCY with one dead letter
function buildMotelSign(F, y0) {
  const M = MOTEL, sp = F.P(3.5, 0, -6.4), sy = drawnHeight(sp.x, sp.z), SN = new Frame(sp.x, sy, sp.z, F.ry + Math.PI / 2), SS = new Frame(sp.x, sy, sp.z, F.ry - Math.PI / 2);
  const steel = C(0x4a4d4d), cab = C(0x1b3d3b), cream = C(0xe6dfc8);
  for (const sx of [-1.45, 1.45]) { SN.add('metal', cylGeo(0.12, 0.14, 8.9, 16), sx, 4.45, 0, steel); const p = SN.P(sx, 0, 0), gy = drawnHeight(p.x, p.z) - sy; SN.add('concreteV', cylGeo(0.3, 0.33, 0.6, 16), sx, gy - 0.12, 0, C(0x8a867c)); SN.box('metal', sx, gy + 0.19, 0, 0.42, 0.025, 0.42, steel, 1); for (const u of [-1, 1]) for (const v of [-1, 1]) SN.add('metal', cylGeo(0.018, 0.018, 0.05, 6), sx + u * 0.16, gy + 0.22, v * 0.16, C(0x5a4a3c)); COLLIDERS.push({ x0: p.x - 0.3, x1: p.x + 0.3, z0: p.z - 0.3, z1: p.z + 0.3 }); }
  SN.box('paintedMetal', 0, 8.0, 0, 4.7, 1.75, 0.5, cab, 1); SN.box('metal', 0, 8.92, 0, 4.8, 0.1, 0.58, C(0xc9cdd1), 1); SN.box('metal', 0, 7.1, 0, 4.8, 0.1, 0.58, C(0xc9cdd1), 1);
  SN.box('paintedMetal', 0, 6.6, 0, 4.7, 0.9, 0.5, C(0x30302c), 1); SN.box('paintedMetal', 0, 5.98, 0, 4.7, 0.46, 0.5, C(0x30302c), 1);
  SN.box('metal', -1.2, 5.28, 0, 0.05, 0.4, 0.05, steel, 1); SN.box('metal', 1.2, 5.28, 0, 0.05, 0.4, 0.05, steel, 1);
  SN.box('paintedMetal', 0, 4.7, 0, 4.4, 1.0, 0.36, C(0x3a1812), 1); SN.box('metal', 0, 5.24, 0, 4.5, 0.06, 0.42, steel, 1); SN.box('metal', 0, 4.18, 0, 4.5, 0.06, 0.42, steel, 1);
  // the daylight faces (painted), both sides
  for (const S of [SN, SS]) { mq(S, 0, 6.6, 0.26, 4.4, 0.8, M.uv.poleMotor, 0, 'bSign'); mq(S, 0, 5.98, 0.26, 4.4, 0.42, M.uv.poleAmen, 0, 'bSign'); }
  // neon: the script, aqua, on both faces; a spot on the lot from the front one
  const aq = '#52f0e0', aqCore = '#e8fffb', red = '#ff3b28', redCore = '#ffd8cc', hrs = [16.4, 31.6];
  const driftUV = neonUV('Driftwood', aq, 'script', 3.3, aqCore);
  for (const S of [SN, SS]) { S.neon(0, 8.0, 0.27, 4.3, 1.3, driftUV, 6, hrs, 0x52f0e0, 0, 0); const n = NEONS[NEONS.length - 1]; n.manual = true; mq(S, 0, 8.0, 0.255, 4.3, 1.3, M.uv.tubeDrift, 0, 'bTube'); M.neons.push(n); }
  // VACANCY: seven letters, each its own tube; the fourth (the second A) is dead. NO above it is dark as well.
  const letters = 'VACANCY', lx0 = -0.67, step = 0.4, uvs = {};
  for (const ch of new Set([...letters, 'N', 'O'])) uvs[ch] = neonUV(ch, red, 'block', 0.7, redCore);
  M.vac = []; WETGLOW.skip = true;
  for (const S of [SN, SS]) {
    [...letters].forEach((ch, i) => { const x = lx0 + i * step, dead = i === 3; S.neon(x, 4.7, 0.2, 0.38, 0.54, uvs[ch], 5, hrs, 0xff3b28, 0, 0); const n = NEONS[NEONS.length - 1]; n.manual = true; n.mat.uniforms.uOn.value = 0; M.vac.push({ n, i, dead }); mq(S, x, 4.7, 0.19, 0.38, 0.54, M.uv.tubeAny[ch], 0, 'bTube'); });
    ['N', 'O'].forEach((ch, i) => { const x = -1.76 + i * 0.4; S.neon(x, 4.7, 0.2, 0.38, 0.54, uvs[ch], 5, hrs, 0xff3b28, 0, 0); const n = NEONS[NEONS.length - 1]; n.manual = true; n.mat.uniforms.uOn.value = 0; M.vac.push({ n, i: 9 + i, dead: true, no: true }); mq(S, x, 4.7, 0.19, 0.38, 0.54, ch === 'N' ? M.uv.tubeN : M.uv.tubeO, 0, 'bTube'); });
  }
  WETGLOW.skip = false; for (const S of [SN, SS]) addGlint(S, 0.53, 4.7, 0.2, 2.7, 0.4, new THREE.Color(1.0, 0.07, 0.04).multiplyScalar(1.5), () => (M.vac[0].n.mat.uniforms.uOn.value + M.vac[2].n.mat.uniforms.uOn.value) / 2);
  M.vacLight = addAnchor({ pos: SN.P(0.6, 4.2, 1.4), dir: SN.D(0, -1, 0.6).normalize(), color: new THREE.Color(1.0, 0.2, 0.12), power: 70, angle: 1.25, penumbra: 0.85, distance: 18, glow: 0.04, kind: 'neon', group: 'blink' });
  M.driftLight = addAnchor({ pos: SN.P(0, 7.2, 1.8), dir: SN.D(0, -1, 0.55).normalize(), color: new THREE.Color(0.32, 0.94, 0.88), power: 60, angle: 1.3, penumbra: 0.9, distance: 24, glow: 0.03, kind: 'neon', group: 'blink' });
  // a log of driftwood on the grass at the foot of the sign, resting on its roots
  { const c = F.P(-0.9, 0, -5.75), lf = new Frame(c.x, 0, c.z, F.ry + Math.PI - 0.07), n = 4.6, k = 1.75, g = makeDriftGeo(0, 1949, false, true).scale(n, n * k, n * k), P = g.attributes.position, w = V3(0, 0, 0); let ya = -9, yb = -9; const put = (y, s) => lf.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0)).multiply(new THREE.Matrix4().makeRotationZ(s)); let best = null;
    for (let s = -0.16; s <= 0.001; s += 0.02) { const M4 = put(0, s); let a = -9, b = -9; for (let i = 0; i < P.count; i++) { w.fromBufferAttribute(P, i); const tail = w.x > 0.6; w.applyMatrix4(M4); const d = drawnHeight(w.x, w.z) - w.y; if (tail) b = Math.max(b, d); else a = Math.max(a, d); } if (!best || Math.abs(a - b) < best[0]) best = [Math.abs(a - b), Math.max(a, b), s]; }
    addStatic(g, driftMat(), put(best[1] - 0.07, best[2])); colO(lf, -2.3, 2.2, -0.55, 0.55); }
}

// ---------------------------------------------------------------- the lot: parked cars, two lamps on poles, a curb at the front, the old Marlowe parked where the sheriff's car sat
function buildMotelLot(F, y0) {
  const M = MOTEL, { RW, XA0, XB0, FZ } = M, py = y0 + 0.07;
  const nose = F.ry + Math.PI, nose2 = F.ry + Math.PI / 2;
  const carAt = (lx, lz, yaw, type, col) => { const p = F.P(lx, 0, lz); placeCar(type, p.x, p.z, yaw, col, { y: py }); };
  carAt(XA0 + 1.5 * RW + 0.2, -23.6, nose + 0.03, 'sedan', 0x3c4a5a); carAt(XA0 + 3.5 * RW, -23.5, nose - 0.04, 'truck', 0x6a3a28); carAt(XA0 + 5.5 * RW + 0.3, -23.7, nose + 0.02, 'sedan', 0xb8ae96);
  carAt(XB0 - 2.3 - 2.9, FZ + 2.5 * RW, nose2 + 0.03, 'truck', 0x4a5a3a);
  carAt(-24.0, -17.2, F.ry + Math.PI / 2 + 0.3, 'sedan', 0x5a5048);
  // two lamps on wooden poles, mercury-vapour, one at the front of the lot and one in the crook of the L
  for (const [lx, lz, ar] of [[-5.5, -13.5, 0.6], [11.5, -21.0, -2.2]]) { const p = F.P(lx, 0, lz), y = drawnHeight(p.x, p.z), B = TOWN.b, d = F.D(1, 0, 0).applyAxisAngle(UP, ar);
    B.wood.add(poleGeo(0.12, 0.17, 8.6, 8), p.x, y + 4.3, p.z, 0, C(0x5a4a3a)); B.metal.add(boxGeo(1.2, 0.08, 0.08), p.x + d.x * 0.6, y + 8.55, p.z + d.z * 0.6, Math.atan2(-d.z, d.x), C(0x5a5a58));
    B.metal.add(boxGeo(0.7, 0.2, 0.36), p.x + d.x * 1.1, y + 8.5, p.z + d.z * 1.1, Math.atan2(-d.z, d.x), C(0x8d9094));
    if (!M.lampMat) M.lampMat = new THREE.MeshStandardMaterial({ roughness: 0.3, color: 0xc4c8c6, emissive: 0xc8fff0, emissiveIntensity: 0 }); const hm = new THREE.Mesh(boxGeo(0.52, 0.05, 0.28), M.lampMat); hm.position.set(p.x + d.x * 1.1, y + 8.38, p.z + d.z * 1.1); hm.rotation.y = Math.atan2(-d.z, d.x); scene.add(hm);
    addAnchor({ pos: new THREE.Vector3(p.x + d.x * 1.1, y + 8.3, p.z + d.z * 1.1), dir: new THREE.Vector3(0.1, -1, 0).normalize(), color: new THREE.Color(0.62, 0.92, 0.86), power: 270, angle: 1.05, penumbra: 0.95, distance: 30, glow: 0.45, kind: 'mercury', group: 'street' });
    COLLIDERS.push({ x0: p.x - 0.25, x1: p.x + 0.25, z0: p.z - 0.25, z1: p.z + 0.25 }); }
  // wheel stops, a puddle of old oil, the leaf litter that gathers against the curb
  for (let k = 0; k < NA(); k++) F.box('concreteV', XA0 + (k + 0.5) * RW, 0.12, FZ + 2.1 + 0.5, 1.2, 0.14, 0.2, C(0x8a867c), 1);
}
function NA() { return MOTEL.NA; }

function tarpTex() { // blue poly sheet: the weave, the square creases from years folded up in a shed, wrinkles, grime, and what the firs drop
  const W = P().tex < 1024 ? 512 : 1024, H = W * 0.75, r = mulberry32(1978), c = mkCanvas(W, H), g = c.getContext('2d'), b = mkCanvas(W, H), h = b.getContext('2d'), k = W / 1024; g.fillStyle = '#27506f'; g.fillRect(0, 0, W, H); h.fillStyle = '#808080'; h.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, q = (40 + r() * 150) * k, l = r() < 0.5, m = g.createRadialGradient(x, y, 0, x, y, q); m.addColorStop(0, l ? `rgba(120,150,170,${0.05 + r() * 0.1})` : `rgba(24,30,34,${0.1 + r() * 0.2})`); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(x - q, y - q, q * 2, q * 2); }
  const line = (x0, y0, x1, y1, w, a, col = true) => { const dx = y1 - y0, dy = x0 - x1, l = Math.hypot(dx, dy) || 1, ox = dx / l * w, oy = dy / l * w; for (const [e, v] of [[-0.5, 255], [0.5, 0]]) { h.strokeStyle = `rgba(${v},${v},${v},${a})`; h.lineWidth = w; h.beginPath(); h.moveTo(x0 + ox * e, y0 + oy * e); h.lineTo(x1 + ox * e, y1 + oy * e); h.stroke(); } if (col) { g.strokeStyle = `rgba(170,196,214,${a * 0.3})`; g.lineWidth = Math.max(1, w * 0.6); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } };
  for (let i = 1; i < 6; i++) line(W * i / 6, 0, W * i / 6 + (r() - 0.5) * 6, H, 3 * k, 0.55); for (let i = 1; i < 5; i++) line(0, H * i / 5, W, H * i / 5 + (r() - 0.5) * 6, 3 * k, 0.55);
  for (let i = 0; i < 150; i++) { const x = r() * W, y = r() * H, a = r() * 6.28, l = (20 + r() * 120) * k, kx = (r() - 0.5) * 30 * k, ky = (r() - 0.5) * 30 * k, mx = x + Math.cos(a) * l * 0.5 + kx, my = y + Math.sin(a) * l * 0.5 + ky, w = (1.5 + r() * 4) * k, q = 0.12 + r() * 0.28; line(x, y, mx, my, w, q, i % 3 === 0); line(mx, my, x + Math.cos(a) * l, y + Math.sin(a) * l, w, q, i % 3 === 0); }
for (let i = 0; i < W * 5; i++) { const v = r() < 0.5 ? 0 : 255; h.fillStyle = `rgba(${v},${v},${v},0.09)`; h.fillRect(r() * W, r() * H, 1 + r() * 4 * k, 1); g.fillStyle = `rgba(${v},${v},${v},0.025)`; g.fillRect(r() * W, r() * H, 1 + r() * 5 * k, 1); }
  for (let i = 0; i < 260; i++) { const x = W * (0.12 + 0.76 * r()), y = r() * H, a = r() * 6.28, l = (6 + r() * 9) * k; g.strokeStyle = ['#5a3c22', '#6b4a28', '#3b2a1a', '#4a5a2c'][Math.floor(r() * 4)]; g.lineWidth = 1.4 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (const e of [0, 1]) { g.fillStyle = 'rgba(16,34,52,0.4)'; g.fillRect(e ? W - 14 * k : 0, 0, 14 * k, H); g.fillRect(0, e ? H - 12 * k : 0, W, 12 * k); line(e ? W - 15 * k : 15 * k, 0, e ? W - 15 * k : 15 * k, H, 2 * k, 0.6); const m = g.createLinearGradient(e ? W : 0, 0, e ? W * 0.86 : W * 0.14, 0); m.addColorStop(0, 'rgba(70,60,46,0.45)'); m.addColorStop(1, 'rgba(70,60,46,0)'); g.fillStyle = m; g.fillRect(e ? W * 0.86 : 0, 0, W * 0.14, H); }   // hemmed, and splashed from the road
  return { map: toTex(c, { srgb: true, repeat: false }), bump: toTex(b, { repeat: false }) };
}
// ---------------------------------------------------------------- out the back: the dumpster, the laundry door, the gravel, and Gus Fairweather's truck under a blue tarp
function motelBackWall(F, zb) {   // a small high bathroom window for every room, its fan, the pipes; the meters at the end
  const { RW, FL, WH, XA0, XB1, NA, NB, FZ } = MOTEL, q = mulberry32(612), tr = C(0xb9b19c), galv = C(0x8d918f), pipe = C(0x70695f), top = FL + WH - 0.18;
  const bay = (S, u, o = {}) => { const y = FL + 1.98; if (!o.blind) { sashWin(S, u, y, 0.72, 0.52, { trim: tr, fixed: true, variant: 3, lit: q() < 0.35 ? 5 : 1, cover: [9, 1], casing: 0.075 }); if (q() < 0.3) S.box('metal', u, y - 0.02, 0.05, 0.76, 0.05, 0.02, galv, 1); } else q(); louvre(S, u + 0.78, FL + 2.28, 0.3, 0.26, C(0x8a8a80));
    rod(S, 'paintedMetal', [u - 0.8, -0.1, 0.07], [u - 0.8, top + 0.1, 0.07], 0.04, pipe, 9); S.add('paintedMetal', cylGeo(0.06, 0.06, 0.1, 10), u - 0.8, 0.55, 0.07, pipe); for (const v of [0.95, 2.1]) S.box('paintedMetal', u - 0.8, v, 0.035, 0.13, 0.035, 0.07, pipe, 1); if (o.tap) { rod(S, 'metal', [u + 0.3, 0.5, 0.0], [u + 0.3, 0.5, 0.1], 0.012, C(0x9a7a4a), 6); S.add('metal', lathe([[0, 0], [0.035, 0.004], [0.035, 0.014], [0, 0.018]], 8), u + 0.3, 0.535, 0.09, C(0x7a2a22)); } };
  const K = subFrame(F, 0, 0, zb, Math.PI), E = sideFrame(F, 1, XB1); for (let k = 0; k < NA; k++) { const c = XA0 + (k + 0.5) * RW; if (k !== 2) bay(K, -c - 0.4, { tap: k % 3 === 1 }); } for (let j = 0; j < NB; j++) bay(E, -(FZ + (j + 0.5) * RW), { blind: j === 0, tap: j === 2 });
  rod(K, 'metal', [-XB1 + 0.9, top - 0.05, 0.03], [-XA0 - 0.7, top - 0.05, 0.03], 0.016, galv, 6); for (let k = 0; k < NA; k += 2) K.box('paintedMetal', -(XA0 + (k + 0.5) * RW) + 1.4, top - 0.05, 0.035, 0.11, 0.11, 0.07, C(0x8c908c), 1); wallMeter(K, -XB1 + 1.6, -0.1, top - 0.1);
}
function buildMotelBack(F, y0) {
  const M = MOTEL, { WD, FZ, XA0, XB1 } = M, B = TOWN.b, zb = FZ - WD, gy = y0 + 0.05;
  // laundry door and a caged bulb on the back wall, a dumpster, pallets, a propane cage, a rusting ice chest
  { const K = subFrame(F, 0, 0, zb, Math.PI), sc = C(0x5c6660); steelDoor(K, 2.0, 0.95, 2.08, 0.02, { color: sc, trim: sc.clone().multiplyScalar(0.7), hand: 1, view: true }); K.box('concreteV', 2.0, -0.06, 0.5, 1.5, 0.2, 1.0, C(0x8f8a7f), 3); shadeLamp(K, 2.0, 2.44, true, false); louvre(K, 3.4, 2.0, 0.5, 0.4, C(0x8a8a80)); }
  addAnchor({ pos: F.P(-2.0, 2.4, zb - 0.7), color: new THREE.Color(1.0, 0.75, 0.45), power: 14, distance: 10, glow: 0.03, kind: 'porch', group: 'always' });
  motelBackWall(F, zb); dumpster(F, 9.0, 0.05, zb - 2.0, Math.PI + 0.05, 0x2f4a36, 1); colO(F, 7.7, 10.3, zb - 2.8, zb - 1.2);
  for (let k = 0; k < 3; k++) pallet(F, 14.0 + [0, 0.02, -0.015][k], k * 0.13, zb - 2.0, 0.06 * k); colO(F, 13.3, 14.8, zb - 2.6, zb - 1.4);
  { const G = subFrame(F, 18.5, 0, zb - 1.0, Math.PI), I = new MeshBits(), a = 0.46, h = 1.5, bot = (x, z, r, t) => G.add('paintedMetal', lathe([[0, 0.06], [r * 0.92, 0.06], [r, 0.12], [r, t], [r * 0.8, t + 0.08], [r * 0.3, t + 0.12], [r * 0.3, t + 0.18], [0, t + 0.18]], 16), x, 0, z, C(0xd2d0c4));   // the propane cage
    bot(-0.24, 0, 0.19, 1.05); bot(0.2, -0.18, 0.15, 0.4); bot(0.24, 0.2, 0.15, 0.4); I.bar(-a, a, 0.02, 0.06, -a, a, 'flrt'); I.bar(-a - 0.03, a + 0.03, h, h + 0.03, -a - 0.03, a + 0.03, 'flrtbk'); for (const x of [-a, a]) for (const z of [-a, a]) I.taper(x, z, 0, h, 0.02, 0.02); for (const y of [0.4, 0.8, 1.15]) for (const s of [-1, 1]) { I.strut([-a, y, s * a], [a, y, s * a], 0.014, 0.014); I.strut([s * a, y, -a], [s * a, y, a], 0.014, 0.014); } for (let i = 1; i < 9; i++) { const u = lerp(-a, a, i / 9); for (const s of [-1, 1]) { I.taper(u, s * a, 0.04, h, 0.006, 0.006); I.taper(s * a, u, 0.04, h, 0.006, 0.006); } } I.put(G, 'paintedMetal', C(0x55625c)); G.sign(0, 1.3, a + 0.012, 0.5, 0.17, signUV('PROPANE', 'block', 3.0, '#d8d4c4', '#8a241c', 'NO SMOKING')); colO(F, 18.0, 19.0, zb - 1.5, zb - 0.5); }
  // Gus's 1978 pickup: faded green, nose to the south, tailgate toward the corner where somebody walking round the building would find it
  const tl = F.P(-4.0, 0, zb - 7.2), yaw = F.ry - Math.PI / 2 + 0.06, ty = y0 + 0.07;
  placeCar('truck', tl.x, tl.z, yaw, 0x4c5a40, { y: ty, kind: 'pickup', plain: true, age: 0.9 });
  const mtx = new THREE.Matrix4().compose(new THREE.Vector3(tl.x, ty, tl.z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), ONE);
  M.truck = { x: tl.x, z: tl.z, yaw, y: ty, m: mtx, tail: new THREE.Vector3(0, 0.9, -2.62).applyMatrix4(mtx) };
  // four scratches in the tailgate: a tally, bare metal showing through the paint
  { const q = mulberry32(37), gone = new MeshBits(), rust = new MeshBits(), bare = new MeshBits(), glow = new MeshBits(), line = (G, x0, y0, x1, y1, w, z, n, rag) => { let pr = null; const bow = (q() - 0.5) * 0.012; for (let i = 0; i <= n; i++) { const t = i / n, e = w * Math.min(1, t * 7 + 0.25, (1 - t) * 4 + 0.08) * (1 + (q() - 0.5) * rag), x = lerp(x0, x1, t) + bow * Math.sin(Math.PI * t) + (q() - 0.5) * w * 0.35 * rag, y = lerp(y0, y1, t), c = [[x - e, y, z], [x + e, y, z]]; if (pr) G.face(pr[0], pr[1], c[1], c[0], [0, 0, -1]); pr = c; } };
    for (let k = 0; k < 4; k++) { const x = -0.3 + k * 0.17 + [0, 0.02, -0.015, 0.01][k], lean = [0.022, -0.01, 0.03, 0.006][k], top = 0.9 + [0.15, 0.165, 0.135, 0.155][k], foot = 0.9 - [0.15, 0.165, 0.135, 0.155][k], at = (t) => x + lean * (1 - 2 * t);   // cut with something held in a fist: two or three passes, the deepest down to bright steel, the paint chipped along it, rust running from the foot
      line(gone, at(0), top + 0.006, at(1), foot - 0.008, 0.0068, -2.6012, 26, 0.75); for (let i = 0; i < 9; i++) { const t = q(), y = lerp(top, foot, t), d = (q() < 0.5 ? -1 : 1) * (0.006 + q() * 0.004), h = 0.004 + q() * 0.008; line(gone, at(t) + d, y + h, at(t) + d * 0.7, y - h, 0.002 + q() * 0.003, -2.6013, 3, 0.8); }
      line(bare, at(0) - 0.001, top, at(1), foot, 0.0028, -2.6026, 22, 0.55); line(bare, at(0) + 0.006, top - 0.02 - q() * 0.03, at(1) + 0.002, foot + 0.05 + q() * 0.05, 0.0013, -2.6022, 14, 0.7); if (k % 2 === 0) line(bare, at(0) - 0.0055, top - 0.05, at(1) - 0.004, foot + 0.02, 0.001, -2.6021, 12, 0.7); line(glow, at(0.1), top - 0.03, at(0.8), foot + 0.05, 0.0009, -2.6032, 12, 0.6);
      for (let i = 0; i < 4; i++) { const u = (q() - 0.5) * 0.011; line(rust, at(1) + u, foot + 0.012, at(1) + u * 1.3, foot - 0.03 - q() * 0.075, 0.0012 + q() * 0.0016, -2.6016, 6, 0.5); } }
    const lay = (G, bucket, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.t, 2)); bucket.addMatrix(g, mtx, c); }; lay(gone, B.dark, C(0x3a2618)); lay(rust, B.dark, C(0x5a3018)); lay(bare, B.metal, C(0x8f8a80)); lay(glow, B.metal, C(0xd2cdc2)); }
  // the tarp: thrown over the bed (the cab stays bare), sagging between whatever is under it, pulled over the rails and tied down; the tailgate is left showing
  { const nz = 60, nx = 40, pos = [], idx = [], z0 = -0.40, z1 = -2.5, hw = 0.925, rail = 1.115, load = [[-0.75, -0.3, 0.3, 0.26, 0.34], [-1.25, 0.25, 0.42, 0.34, 0.38], [-1.85, -0.2, 0.46, 0.42, 0.24], [-2.2, 0.45, 0.24, 0.24, 0.2]];
    const hump = (x, z) => { let h = 0; for (const [cz, cx, wx, wz, hh] of load) h = Math.max(h, hh * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((x - cx) / (wx * 1.7)), 2.4) - Math.pow(Math.abs((z - cz) / (wz * 1.7)), 2.4)), 0.55)); return h; };
    const soft = (x, z) => { let s = 0; for (const [dx, dz] of [[0, 0], [0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]) s += hump(x + dx, z + dz); return s / 5; };                     // cloth bridges the gaps
    const side = (y) => y > 1 ? lerp(0.964, 0.947, (y - 1) / 0.08) : lerp(0.981, 0.964, clamp((y - 0.84) / 0.16, 0, 1)), hem = (z, sg) => 0.27 + 0.035 * Math.abs(Math.sin((z + 0.4) / 0.42 * Math.PI)) + 0.03 * Math.sin(z * 2.1 + sg), ridge = (v) => Math.pow(1 - Math.abs(2 * v - 1), 4);   // the truck's flank; the hem, hanging a little between its eyelets
    const crease = (x, z) => 0.03 * ridge(fbm(x * 1.7 + z * 2.9 + 3, z * 0.8 - x * 0.5, 2, 14)) + 0.024 * ridge(fbm(x * 0.9 - 7, z * 3.4 + x * 2.2, 2, 15));
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const z = lerp(z0, z1, i / nz), u = (j / nx) * 2 - 1, au = Math.abs(u), sg = Math.sign(u) || 1, over = Math.max(0, au - 0.8) / 0.2, inn = Math.min(au / 0.8, 1), taut = 1 - Math.pow(inn, 5), x0 = sg * inn * (hw + 0.022);   // the last fifth hangs over the rail
      const y = rail + 0.014 + (soft(x0, z) - 0.05 * Math.sin(inn * Math.PI)) * taut + (crease(x0, z) - 0.012) * smooth(0, 0.3, taut) - over * hem(z, sg) - 0.012 * (1 - smooth(0, 0.25, over)) * (over > 0 ? 1 : 0), fold = 0.5 + 0.5 * Math.sin(z * 15 + sg * 2 + 1.6 * Math.sin(z * 5.3 + sg));
      const x = over > 0 ? sg * Math.max(hw + 0.022, side(Math.min(y, 1.08)) + 0.012 + (0.034 * fold + 0.012) * smooth(0.1, 1, over)) : x0; pos.push(x, y, z); }
    for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = i * (nx + 1) + j, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const n = g.attributes.normal; let up = 0; for (let i = 0; i < n.count; i++) up += n.getY(i); if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); } }
    const uv = []; for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) uv.push(j / nx, i / nz); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const tt = tarpTex(); M.tarpMat = new THREE.MeshStandardMaterial({ map: tt.map, bumpMap: tt.bump, bumpScale: 1.6, roughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.8 });
    { const G = []; for (const sg of [-1, 1]) for (let k = 0; k <= 5; k++) { const z = -0.4 - 0.42 * k, i = clamp(Math.round((z - z0) / (z1 - z0) * nz), 0, nz), at = (i * (nx + 1) + (sg > 0 ? nx : 0)) * 3, rg = new THREE.TorusGeometry(0.012, 0.0045, 5, 12); rg.rotateY(Math.PI / 2); rg.translate(pos[at] + sg * 0.004, pos[at + 1] + 0.022, pos[at + 2] + (k === 0 ? -0.03 : k === 5 ? 0.03 : 0)); G.push(rg); }   // brass eyelets
      const em = new THREE.Mesh(BGU.mergeGeometries(G, false), new THREE.MeshStandardMaterial({ color: 0x8a7440, roughness: 0.45, metalness: 0.7 })); em.applyMatrix4(mtx); scene.add(em); }
    const m = new THREE.Mesh(g, M.tarpMat); m.applyMatrix4(mtx); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // rope over it, from cleat to cleat
    { const rg = []; for (const [za, zb] of [[-0.7, -1.15], [-1.15, -0.7], [-1.6, -2.1], [-2.1, -1.6]]) { const pts = []; for (let k = -2; k <= 18; k++) { const u = clamp(k / 16, 0, 1) * 2 - 1, sg = Math.sign(u) || 1, dn = k < 0 ? -k : k > 16 ? k - 16 : 0, z = lerp(za, zb, k / 16), inn = Math.abs(u), taut = 1 - Math.pow(inn, 5), y = rail + 0.03 + soft(u * hw, z) * taut - dn * 0.15; pts.push(new THREE.Vector3(dn ? sg * (side(Math.min(y, 1.08)) + 0.055) : u * (hw + 0.035), y, z)); } rg.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.007, 5)); }
      const rm = new THREE.Mesh(BGU.mergeGeometries(rg, false), new THREE.MeshStandardMaterial({ color: 0x8a7a58, roughness: 0.95 })); rm.applyMatrix4(mtx); rm.castShadow = true; scene.add(rm); }
  }
  M.lorraineCar = null;
}
