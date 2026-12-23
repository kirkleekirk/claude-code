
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
  U.vend = mcell(256, 384, (g, w, h) => { g.fillStyle = '#26323a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8d8a8'; g.fillRect(14, 14, w - 28, 62); g.fillStyle = '#5a2a12'; g.textAlign = 'center'; g.font = `400 ${h * 0.085}px ${FONT_WEST}`; g.fillText('SASQUATCH JERKY', w / 2, 50);
    g.font = `400 ${h * 0.04}px ${FONT_BLOCK}`; g.fillStyle = '#7a1a1a'; g.fillText('NOW 40% LESS SASQUATCH', w / 2, 68); g.fillStyle = '#10181c'; g.fillRect(14, 88, w - 28, 188);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = 22 + c * 54, y = 96 + r * 46; g.fillStyle = ['#8a4a22', '#a02a22', '#2a6a4a', '#c8a030', '#5a3a6a'][(r * 3 + c) % 5]; g.fillRect(x, y, 40, 30); g.fillStyle = '#e8e0cc'; g.fillRect(x + 6, y + 6, 28, 10); g.fillStyle = '#f0d8a0'; g.font = `400 12px ${FONT_BLOCK}`; g.fillText('$1.25', x + 20, y + 42); }
    g.fillStyle = '#6a2a1a'; g.beginPath(); g.moveTo(w * 0.5, 100); g.lineTo(w * 0.5 + 6, 120); g.lineTo(w * 0.5 + 18, 160); g.lineTo(w * 0.5 + 8, 200); g.lineTo(w * 0.5 - 8, 200); g.lineTo(w * 0.5 - 18, 160); g.lineTo(w * 0.5 - 6, 120); g.fill();
    g.fillStyle = '#12181c'; g.fillRect(w - 62, 290, 44, 70); g.fillStyle = '#b0b4b4'; g.fillRect(20, 296, 120, 46); g.fillStyle = '#10181c'; g.fillRect(28, 304, 104, 12); g.fillStyle = '#c8a030'; g.font = `400 14px ${FONT_BLOCK}`; g.fillText('EXACT CHANGE', 80, 336); weatherCell(g, w, h, 0.4, 23); });
  U.ice = mcell(192, 256, (g, w, h) => { g.fillStyle = '#d8dee0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a6aa8'; g.fillRect(0, 0, w, h * 0.28); g.fillStyle = '#f2f6f8'; g.font = `400 ${h * 0.2}px ${FONT_BLOCK}`; g.textAlign = 'center'; g.fillText('ICE', w / 2, h * 0.21); g.fillStyle = '#3a4a52'; g.font = `400 ${h * 0.06}px ${FONT_BLOCK}`; g.fillText('50¢ A BAG · DROP COINS IN SLOT', w / 2, h * 0.4); g.fillStyle = '#8a959a'; g.fillRect(24, h * 0.5, w - 48, h * 0.4); weatherCell(g, w, h, 0.4, 25); });
  U.soda = mcell(192, 320, (g, w, h) => { g.fillStyle = '#9a1c1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2ead8'; g.font = `400 ${h * 0.11}px ${FONT_WEST}`; g.textAlign = 'center'; g.fillText('Cascade', w / 2, h * 0.13); g.fillText('Cola', w / 2, h * 0.24); g.fillStyle = '#10181c'; g.fillRect(14, h * 0.3, w - 28, h * 0.45);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { g.fillStyle = ['#c0262a', '#e8d8a0', '#2a6a4a', '#d89a28'][(r + c) % 4]; g.fillRect(24 + c * 50, h * 0.32 + r * 26, 36, 18); } g.fillStyle = '#c8a030'; g.font = `400 18px ${FONT_BLOCK}`; g.fillText('60¢', w / 2, h * 0.9); weatherCell(g, w, h, 0.4, 27); });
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
function motelCork(g, w, h) { // Gus's corkboard: three clippings, a sketch of Mount Kettle, KETTLE and 37 circled, red string between them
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
    g.fillStyle = '#c0242a'; g.beginPath(); g.arc(0, -ch / 2 + 7, 4.5, 0, 7); g.fill(); g.restore(); };
  clip(34, 34, 164, 128, -0.05, ['SETTLERS LOST', 'IN STORM'], 'ALRGAR SENTINEL · Nov. 3, 1885', 7);
  clip(w - 206, 28, 170, 132, 0.04, ['FOUR FISHERMEN', 'VANISH OFF', 'HESPER POINT'], 'HOLLOW SOUND HERALD · 1922', 6);
  clip(40, h - 172, 172, 134, 0.03, ['ASHGROVE GIRL, 9,', 'LOST FROM', 'WIDOW\'S SPAN'], 'ALRGAR HERALD · Nov. 1, 1959', 6);
  g.save(); g.translate(w * 0.5, h * 0.52); g.fillStyle = '#d8d0b8'; g.fillRect(-82, -66, 164, 132); g.strokeStyle = '#2a2a2a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-70, 48); g.lineTo(-34, -6); g.lineTo(-16, -30); g.lineTo(-8, -34); g.lineTo(10, -34); g.lineTo(18, -30); g.lineTo(36, -6); g.lineTo(70, 48); g.stroke();
  g.beginPath(); g.ellipse(1, -34, 10, 3, 0, 0, 7); g.stroke(); g.strokeStyle = '#b02020'; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, -50); g.lineTo(-2, -40); g.moveTo(4, -52); g.lineTo(2, -41); g.stroke();
  g.fillStyle = '#1c2a4a'; g.font = `400 18px ${FONT_SCRIPT}`; g.textAlign = 'center'; g.fillText('KETTLE', 0, 62); g.restore();
  g.fillStyle = '#e9e0c4'; g.fillRect(w - 118, h - 118, 92, 78); g.fillStyle = '#1c2a4a'; g.font = `400 52px ${FONT_SCRIPT}`; g.textAlign = 'center'; g.fillText('37', w - 72, h - 60); g.strokeStyle = '#b02020'; g.lineWidth = 3.5; g.beginPath(); g.ellipse(w - 72, h - 72, 40, 28, -0.2, 0, 7); g.stroke();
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
  RF.box('trim', 0, 0.12, 0.03, MOTEL.RW - 0.06, 0.24, 0.08, C(0x4a4a44), 1);
  if (!o.noDoor) {
    RF.box('trim', dx, 1.12, 0.035, 1.16, 2.26, 0.07, trim, 1); RF.box('dark', dx, 1.06, -0.02, 0.98, 2.1, 0.1, C(0x1b1a18), 1);
    RF.box('paintedMetal', dx, 1.06, 0.045, 0.94, 2.06, 0.05, doorC, 1); RF.box('trim', dx, 1.5, 0.075, 0.74, 0.04, 0.02, C(0x000000).lerp(doorC, 0.7), 1); RF.box('trim', dx, 0.62, 0.075, 0.74, 0.04, 0.02, C(0x000000).lerp(doorC, 0.7), 1);
    RF.box('metal', dx - sx * 0.34, 1.02, 0.1, 0.05, 0.14, 0.05, C(0xb8b8b0), 1); RF.add('metal', cylGeo(0.012, 0.012, 0.04, 6), dx, 1.5, 0.09, C(0x222222), 0, Math.PI / 2); RF.box('metal', dx, 0.1, 0.075, 0.9, 0.18, 0.02, C(0x8a8a80), 1);
  }
  // window with the drapes drawn most of the way (an interior-mapped room behind the glass)
  if (!o.noWindow) { RF.win(wx, 1.52, 0.014, 1.5, 1.12, 3.4, o.variant ?? 5, o.lit ?? 0); frameWin(RF, wx, 1.52, 0.0, 1.5, 1.12, trim); RF.box('trim', wx, 0.88, 0.1, 1.7, 0.06, 0.2, trim, 1);
    if (o.ac) { RF.box('paintedMetal', wx, 0.55, 0.16, 0.95, 0.42, 0.3, C(0xcfcabc), 1); for (let k = 0; k < 6; k++) RF.box('dark', wx - 0.3 + k * 0.12, 0.55, 0.32, 0.06, 0.3, 0.01, C(0x2a2a28), 1); } }
  // number plate, bug light in a cage over the door
  if (!o.noDoor) { mq(RF, dx, 2.34, 0.075, 0.27, 0.19, MOTEL.uv.num[n - 1]); RF.box('metal', dx, 2.62, 0.14, 0.2, 0.06, 0.2, C(0x3a3a38), 1); if (!o.bulb) RF.box('bulb', dx, 2.52, 0.14, 0.14, 0.2, 0.14, C(0xffffff), 1);
  }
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
  M.lotMat = wetMat({ tex: TEX.asphalt, color: 0xd4cfc6, fray: 0.35, puddles: 1.0, reflect: true, wetDark: 0.5, wetRough: 0.32, wetReflect: 0.52, normalScale: 0.95, polygonOffset: true });
  M.backMat = wetMat({ color: 0xccc4b8, tex: TEX.gravel, fray: 0.9, puddles: 1.0, reflect: true, wetDark: 0.55, wetRough: 0.3, wetReflect: 0.4, normalScale: 1.2, polygonOffset: true });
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
  F.box('concreteV', (ox0 - 0.2 + XB1 + 0.2) / 2, (FL - 0.3) / 2, FZ - WD / 2, XB1 - ox0 + 0.4, FL + 0.3, WD + 0.4, C(0x9a968c), 2);
  F.box('concreteV', (XB0 + XB1) / 2, (FL - 0.3) / 2, FZ + NB * RW / 2, WD + 0.4, FL + 0.3, NB * RW, C(0x9a968c), 2);
  F.box('concreteV', (XA0 + XB0 + 0.2) / 2, (FL - 0.3) / 2, FZ + 1.05, XB0 - XA0 + 0.2, FL + 0.3, 2.1, C(0xa9a59b), 2); platO(F, XA0, XB0 + 0.2, FZ, FZ + 2.1, y0 + FL);
  F.box('concreteV', XB0 - 1.05, (FL - 0.3) / 2, FZ + 1.05 + (NB * RW + 0.6) / 2 - 1.05, 2.1, FL + 0.3, NB * RW + 0.6, C(0xa9a59b), 2); platO(F, XB0 - 2.1, XB0, FZ, FZ + NB * RW + 0.6, y0 + FL);
  // ---------- the long wing and the short wing: weathered bodies, the rooms' fronts laid on them (Room 9 is hollowed out of the short wing in 05k)
  F.box('siding', (XA0 + XB1) / 2, FL + WH / 2, FZ - WD / 2, XB1 - XA0, WH, WD, bodyC, 2.4);
  F.box('siding', (XB0 + XB1) / 2, FL + WH / 2, FZ + (NB - 1) * RW / 2 + RW, WD, WH, (NB - 1) * RW, bodyC, 2.4);  // rooms 10 to 12
  dryBox(F, XA0, XB1, FZ - WD, FZ, FL + WH); dryBox(F, XA0, XB0 + 0.2, FZ, FZ + 2.3, FL + WH - 0.5); dryBox(F, XB0 - 2.3, XB1, FZ, FZ + NB * RW, FL + WH - 0.5);
  // ---------- roofs: a low gable over each wing (the short wing's valley runs into the long one), a lean-to over each walkway, fascia and ridge caps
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
    F.box('roof', (XA0 - 0.6 + XB0 + 0.1) / 2, yc + 0.07, FZ + run / 2, XB0 - XA0 + 0.7, 0.12, len, roofCol(), 3, 0, ang); F.box('trim', (XA0 - 0.6 + XB0 + 0.1) / 2, yHi - drop - 0.08, FZ + run, XB0 - XA0 + 0.7, 0.26, 0.1, fasc, 1);
    F.box('wood', (XA0 + XB0 + 0.2) / 2, FL + 2.4, FZ + run - 0.45, XB0 - XA0 + 0.4, 0.2, 0.24, C(0x4a3a2e), 1);
    for (let k = 0; k <= NA - 2; k += 2) { const x = XA0 + k * RW; F.add('wood', cylGeo(0.1, 0.13, 2.4, 8, 1), x, FL + 1.2, FZ + run - 0.45, postC); colO(F, x - 0.18, x + 0.18, FZ + run - 0.63, FZ + run - 0.27); }
    F.add('wood', cylGeo(0.1, 0.13, 2.4, 8, 1), XB0 - 2.0, FL + 1.2, FZ + run - 0.45, postC); colO(F, XB0 - 2.18, XB0 - 1.82, FZ + run - 0.63, FZ + run - 0.27);
    F.box('roof', XB0 - run / 2, yc + 0.07, FZ + (zB1 - FZ) / 2, len, 0.12, zB1 - FZ, roofCol(), 3, 0, 0, ang); F.box('trim', XB0 - run, yHi - drop - 0.08, FZ + (zB1 - FZ) / 2, 0.1, 0.26, zB1 - FZ, fasc, 1);
    F.box('wood', XB0 - 2.1, FL + 2.4, FZ + (zB1 - FZ) / 2, 0.24, 0.2, zB1 - FZ - 0.2, C(0x4a3a2e), 1);
    for (const z of [FZ + 2 * RW, FZ + 4 * RW]) { F.add('wood', cylGeo(0.1, 0.13, 2.4, 8, 1), XB0 - 2.1, FL + 1.2, z, postC); colO(F, XB0 - 2.28, XB0 - 1.92, z - 0.18, z + 0.18); } }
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
  M.signMat = wetMat({ tex: { map: M.sheetTex }, roughness: 0.7, wetScale: 0.4 });
  M.tubeMat = new THREE.MeshStandardMaterial({ map: M.sheetTex, roughness: 0.4, alphaTest: 0.5, envMapIntensity: 0.9 });
  M.bSign.build(M.signMat, { shadow: false }); M.bTube.build(M.tubeMat, { shadow: false });
  if (M.cassMat) { M.cassMat.map = M.sheetTex; M.cassMat.needsUpdate = true; }
  finishRoom9();
}

// ---------------------------------------------------------------- shared bits: a leaf on a hinge, interior materials
function motelTextures() {
  const mk = (size, fn) => { const c = mkCanvas(size), g = c.getContext('2d'); fn(g, size); const t = toTex(c, { srgb: true, repeat: true }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const M = MOTEL; if (M.carpetTex) return;
  M.carpetTex = mk(128, (g, S) => { g.fillStyle = '#6c5a46'; g.fillRect(0, 0, S, S); const r = mulberry32(5); for (let i = 0; i < 1100; i++) { g.fillStyle = ['#7c6852', '#574636', '#8a6a48', '#4a5a50'][i % 4]; g.fillRect(r() * S, r() * S, 2, 2); }
    g.strokeStyle = 'rgba(160,126,80,0.42)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(i * 32 + 16, j * 32); g.lineTo(i * 32 + 32, j * 32 + 16); g.lineTo(i * 32 + 16, j * 32 + 32); g.lineTo(i * 32, j * 32 + 16); g.closePath(); g.stroke(); } });
  M.tileTex = mk(256, (g, S) => { const N = 12, t = S / N, r = mulberry32(61);   // 4-inch glazed tile in a pale sage, every tile a hair different, a little soap scum down the grout
    g.fillStyle = '#b9bcae'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const v = 0.93 + r() * 0.1, x = i * t, y = j * t; g.fillStyle = `rgb(${176 * v | 0},${203 * v | 0},${191 * v | 0})`; g.fillRect(x + 1, y + 1, t - 2, t - 2);
      g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(x + 1, y + 1, t - 2, 1.3); g.fillRect(x + 1, y + 1, 1.3, t - 2); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 1, y + t - 2.3, t - 2, 1.3); g.fillRect(x + t - 2.3, y + 1, 1.3, t - 2); }
    for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(86,82,56,${0.02 + r() * 0.045})`; g.fillRect(r() * S, 0, 1 + r() * 2, S * (0.25 + r() * 0.75)); } });
  M.paperTex = mk(128, (g, S) => { g.fillStyle = '#cfc4a0'; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(128,104,60,0.22)'; for (let x = 0; x < S; x += 32) g.fillRect(x, 0, 14, S); g.fillStyle = 'rgba(150,120,70,0.28)'; for (let y = 8; y < S; y += 32) for (let x = 8; x < S; x += 32) { g.beginPath(); g.arc(x + 7, y, 3, 0, 7); g.fill(); } g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.14; g.drawImage(NZ.mid, 0, 0, S, S); });
  M.paneTex = mk(128, (g, S) => { g.fillStyle = '#5a4430'; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(20,10,4,0.55)'; g.lineWidth = 2; for (let x = 0; x < S; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); } g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.5; g.drawImage(NZ.mid, 0, 0, S, S); });
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, envMapIntensity: 0.5 }, o));
  const rep = (t, a, b) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(a, b); return c; };
  M.mat = { carpet: std({ map: M.carpetTex, emissive: 0x3a2a1a, emissiveMap: M.carpetTex, emissiveIntensity: 0.0 }), tile: std({ map: M.tileTex, roughness: 0.35, emissive: 0x6a685a, emissiveMap: M.tileTex, emissiveIntensity: 0.0 }),
    wall: std({ map: M.paperTex, emissive: 0x6a5a38, emissiveMap: M.paperTex, emissiveIntensity: 0.0 }), pane: std({ map: M.paneTex, emissive: 0x4a3420, emissiveMap: M.paneTex, emissiveIntensity: 0.0 }), ceil: std({ color: 0xd8d2bc, emissive: 0x6a5a44, emissiveIntensity: 0.0 }) };
  M.glassMat = new THREE.MeshPhysicalMaterial({ color: 0x9fb4b0, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.13, envMapIntensity: 1.6, depthWrite: false, emissive: 0xffc890, emissiveIntensity: 0 });
  M.glowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.4 });
  M.bGlow = new Bucket('motelGlow');
}
function tiledQuad(w, h, tw, th) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tw, uv.getY(i) * h / th); return g; }
function motelFloor(F, x0, x1, z0, z1, y, mat, tile = 1.4) { const g = tiledQuad(x1 - x0, z1 - z0, tile, tile); g.rotateX(-Math.PI / 2); return dinerMesh(g, mat, F, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, false); }
function motelWall(F, x, y, z, sx, sy, sz, mat, tw = 1.6) { const g = boxGeo(sx, sy, sz), uv = g.attributes.uv; /* keep boxGeo's own uv scale */ return dinerMesh(g, mat, F, x, y, z, 0, false); }
function hingedDoor(F, hx, hy, hz, w, h, build, ang0 = 0) { // hinge at local (hx, hy, hz); the leaf spans +x from the hinge; positive angle swings it inward (toward -z)
  const db = new Bucket('motelDoorLeaf'); build(db, w, h); const mesh = db.build(MATS.paintedMetal, { loose: true }), pv = new THREE.Group(); pv.position.copy(F.P(hx, hy, hz)); pv.rotation.y = F.ry + ang0; pv.add(mesh); scene.add(pv); return pv;
}

// ---------------------------------------------------------------- Lorraine's office: stone, cedar, a lobby behind real glass, a counter with a bulletproof partition
function buildMotelOffice(F, y0, B, roofCol) {
  const M = MOTEL, { WD, WH, FZ, XA0 } = M, FL = M.FL, ox0 = M.ox0; motelTextures(); const MM = M.mat;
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
  F.box('trim', -19.2, FL + 1.1, zF + 0.02, 1.34, 2.3, 0.06, trim, 1); F.box('trim', -19.2, FL + 2.32, zF + 0.05, 1.5, 0.12, 0.12, trim, 1);
  // cedar shake gable above, stone chimney at the west end, a big roof that makes it look like a lodge
  const pitchO = 0.42, halfO = (XA0 + 0.1 - ox0) / 2 + 0.4, riseO = halfO * Math.tan(pitchO), eaveO = FL + WH - 0.02, xcO = (ox0 + XA0 + 0.1) / 2 - 0.0;
  for (const sg of [-1, 1]) F.box('roof', xcO + sg * halfO / 2, eaveO + riseO / 2 + 0.07, zB + (D + 1.6) / 2 - 0.6, halfO / Math.cos(pitchO), 0.14, D + 1.6, roofCol(), 3, 0, 0, -sg * pitchO);
  F.box('metal', xcO, eaveO + riseO + 0.16, zB + (D + 1.6) / 2 - 0.6, 0.22, 0.1, D + 1.6, C(0x2f342f), 1);
  for (const sg of [-1, 1]) F.box('trim', xcO + sg * halfO, eaveO + 0.07, zB + (D + 1.6) / 2 - 0.6, 0.1, 0.22, D + 1.6, C(MC.fascia), 1);
  for (const zz of [zF - 0.0, zB + 0.1]) F.add('siding', triPrism(2 * halfO, riseO + 0.02, 0.2, 2.4), xcO, eaveO, zz, cedar);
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
    F.box('concreteV', (x0 + x1) / 2, (FL - 0.3) / 2, (zc0 + zc1) / 2, x1 - x0, FL + 0.3, zc1 - zc0, C(0xa9a59b), 2); platO(F, x0, x1, zc0, zc1, y0 + FL); dryBox(F, x0, x1, zc0, zc1, FL + 3.0);
    F.box('roof', (x0 + x1) / 2, FL + 3.1, (zc0 + zc1) / 2, x1 - x0 + 0.4, 0.14, zc1 - zc0 + 0.4, C(0x3c3f3a), 3, 0, 0.03); F.box('trim', (x0 + x1) / 2, FL + 3.0, zc1 + 0.2, x1 - x0 + 0.4, 0.4, 0.12, C(MC.fascia), 1);
    F.box('wood', (x0 + x1) / 2, FL + 2.76, zc1 - 0.4, x1 - x0, 0.26, 0.26, C(0x4a3a2e), 1);
    for (const px of [-26.6, -21.2, -15.6]) { F.add('wood', cylGeo(0.11, 0.14, 2.7, 8, 1), px, FL + 1.35, zc1 - 0.4, C(MC.post)); colO(F, px - 0.2, px + 0.2, zc1 - 0.6, zc1 - 0.2); }
    for (const px of [-24.6, -17.6]) { F.box('fluor', px, FL + 2.96, zF + 2.6, 1.5, 0.05, 0.3, C(0xffffff)); addAnchor({ pos: F.P(px, FL + 2.9, zF + 2.6), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(0.8, 0.95, 1.0), power: 115, angle: 1.2, penumbra: 0.85, distance: 14, glow: 0.07, kind: 'fluor', group: 'street' }); }
    F.box('trim', -19.2, FL + 2.56, zF + 0.5, 2.2, 0.5, 0.06, C(0x1a2c2c), 1); F.neon(-19.2, FL + 2.56, zF + 0.55, 2.0, 0.48, neonUV('OFFICE', '#ff5a4a', 'block', 4.2, '#ffe0d8'), 4.2, [16.4, 31.6], 0xff5a4a, 0, 0);
    mq(F, -18.45, FL + 1.52, zF + 0.1, 0.46, 0.2, M.uv.bell, 0, 'bSign'); } // (the bell card by the door)
  // machines under the canopy, front faces lit from within
  [[-26.5, M.uv.ice, 0xd8dee0, 1.7, 'ice'], [-25.5, M.uv.soda, 0x9a1c1c, 1.85, 'soda'], [-24.45, M.uv.vend, 0x26323a, 1.9, 'jerky']].forEach(([x, uv, col, h, id]) => {
    const z = zF + 0.46; F.box('paintedMetal', x, FL + h / 2, z, 0.92, h, 0.8, C(col), 1); F.box('metal', x, FL + h + 0.02, z, 0.96, 0.05, 0.84, C(0x8a8e90), 1);
    const m = F.m.clone().multiply(new THREE.Matrix4().makeTranslation(x, FL + h / 2 + 0.02, z + 0.41)); M.bGlow.addMatrix(quadGeo(0.8, h * 0.94, 1, uv[0], uv[1], uv[2], uv[3]), m, _white); colO(F, x - 0.47, x + 0.47, z - 0.41, z + 0.41); M.pos[id] = F.P(x, FL + 1.0, z + 0.9); });
  addAnchor({ pos: F.P(-25.5, FL + 1.8, zF + 1.2), color: new THREE.Color(0.9, 0.95, 1.0), power: 18, distance: 6, glow: 0.03, kind: 'fluor', group: 'street' });
  // ---- inside: carpet, paper on the walls, a ceiling that holds the light, the counter and its partition, what Lorraine keeps behind it
  motelFloor(F, lx0, lx1, zL1 - 4.8, zL0, FL + 0.012, MM.carpet, 1.2);
  { const W = (x, y, z, sx, sy, sz) => motelWall(F, x, FL + y, z, sx, sy, sz, MM.wall); const zm = (zL0 + zB + 0.2) / 2, dz = zL0 - (zB + 0.2);
    W((lx0 + lx1) / 2, 1.4, zB + 0.206, lx1 - lx0, 2.8, 0.01); W(lx0 + 0.006, 1.4, zm, 0.01, 2.8, dz); W(lx1 - 0.006, 1.4, zm, 0.01, 2.8, dz);
    for (const [a, b] of [[lx0, -23.0], [-20.4, -19.7], [-18.7, -17.8], [-15.2, lx1]]) W((a + b) / 2, 1.4, zL0 - 0.006, b - a, 2.8, 0.01);
    for (const [a, b] of [[-23.0, -20.4], [-17.8, -15.2]]) { W((a + b) / 2, 0.42, zL0 - 0.006, b - a, 0.85, 0.01); W((a + b) / 2, 2.52, zL0 - 0.006, b - a, 0.56, 0.01); }
    W(-19.2, 2.5, zL0 - 0.006, 1.0, 0.6, 0.01);
    motelWall(F, (lx0 + lx1) / 2, FL + 0.55, zB + 0.215, lx1 - lx0, 1.1, 0.012, MM.pane); motelWall(F, (lx0 + lx1) / 2, FL + 0.55, zL0 - 0.016, lx1 - lx0, 1.1, 0.012, MM.pane); }
  { const g = tiledQuad(lx1 - lx0, zL0 - zB - 0.2, 1.2, 1.2); g.rotateX(Math.PI / 2); dinerMesh(g, MM.ceil, F, (lx0 + lx1) / 2, FL + 2.78, (zL0 + zB + 0.2) / 2, 0, false); }
  { const zc = zL1 + 0.3; // the counter with the partition: laminate top, wood front, thick glass to the ceiling, a tray, a speak-hole
    F.box('wood', (lx0 + lx1) / 2, FL + 0.52, zc, lx1 - lx0 - 0.1, 1.04, 0.62, C(0x5a4636), 1); F.box('wood', (lx0 + lx1) / 2, FL + 1.06, zc + 0.04, lx1 - lx0 - 0.04, 0.06, 0.74, C(0xb8a888), 1);
    F.box('metal', (lx0 + lx1) / 2, FL + 2.05, zc - 0.08, lx1 - lx0 - 0.1, 0.06, 0.1, C(0x6a6e70), 1); F.box('metal', (lx0 + lx1) / 2, FL + 1.12, zc - 0.08, lx1 - lx0 - 0.1, 0.05, 0.1, C(0x6a6e70), 1);
    for (const x of [lx0 + 0.1, -21.6, -19.2, -16.8, lx1 - 0.1]) F.box('metal', x, FL + 1.6, zc - 0.08, 0.07, 1.0, 0.1, C(0x6a6e70), 1);
    dinerMesh(new THREE.PlaneGeometry(lx1 - lx0 - 0.1, 0.95), M.glassMat, F, (lx0 + lx1) / 2, FL + 1.6, zc - 0.08, 0, false).renderOrder = 3;
    F.box('metal', -19.2, FL + 1.12, zc + 0.1, 0.6, 0.06, 0.34, C(0x9a9ea0), 1); F.box('metal', -19.2, FL + 1.38, zc - 0.07, 0.07, 0.26, 0.03, C(0x2a2c2c), 1); F.box('dark', -19.2, FL + 1.43, zc - 0.07, 0.3, 0.05, 0.03, C(0x2a2c2c), 1);
    for (let k = 0; k < 4; k++) F.box('dark', -19.2 + (k - 1.5) * 0.045, FL + 1.43, zc - 0.095, 0.02, 0.025, 0.01, C(0x111111), 1);
    F.add('metal', (() => { const g = cylGeo(0.07, 0.07, 0.05, 12); return g; })(), -17.0, FL + 1.12, zc + 0.12, C(0xd0b060)); F.box('metal', -17.0, FL + 1.18, zc + 0.12, 0.02, 0.1, 0.02, C(0xd0b060), 1);   // the bell
    colO(F, lx0, lx1, zc - 0.38, zc + 0.36); M.pos.counter = F.P(-19.2, FL, zc + 0.9); }
  { const zb = zB + 0.35; // behind the glass: key rack, TV on a shelf, the desk, Lorraine's chair, a heater, the clock
    F.box('wood', -19.2, FL + 1.55, zb, 4.2, 1.1, 0.06, C(0x6a5238), 1); for (let k = 0; k < 24; k++) { const kx = -20.9 + (k % 12) * 0.31, ky = FL + 1.28 + Math.floor(k / 12) * 0.5; F.box('metal', kx, ky, zb + 0.06, 0.04, 0.04, 0.04, C(0xc8b060), 1); if (!(k === 8 || k === 17)) F.box('paintedMetal', kx, ky - 0.1, zb + 0.07, 0.07, 0.1, 0.02, C(k % 3 ? 0xa83a22 : 0xe8e0c8), 1); }
    F.box('wood', -21.8, FL + 0.55, zb + 0.9, 2.2, 0.06, 0.8, C(0x5a4636), 1); F.box('wood', -21.8, FL + 0.28, zb + 0.9, 2.1, 0.5, 0.7, C(0x4a382a), 1);
    F.box('dark', -22.8, FL + 1.28, zb + 0.55, 0.62, 0.52, 0.5, C(0x2a2a28), 1); const tv = new THREE.Mesh(boxGeo(0.46, 0.36, 0.02), M.tvMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x5a9ac8, emissiveIntensity: 0 })); tv.applyMatrix4(F.m.clone().multiply(new THREE.Matrix4().makeTranslation(-22.8, FL + 1.28, zb + 0.82))); scene.add(tv);
    F.box('wood', -22.8, FL + 0.97, zb + 0.55, 0.9, 0.04, 0.6, C(0x5a4636), 1); F.box('metal', -22.8, FL + 0.5, zb + 0.55, 0.06, 1.0, 0.06, C(0x3a3a38), 1);
    M.tvAnchor = addAnchor({ pos: F.P(-22.8, FL + 1.2, zb + 1.5), color: new THREE.Color(0.5, 0.72, 1.0), power: 9, distance: 5, glow: 0.0, kind: 'tv', group: 'blink' });
    F.box('wood', -17.4, FL + 0.55, zb + 1.0, 2.2, 0.06, 1.0, C(0x5a4636), 1); F.box('wood', -17.4, FL + 0.28, zb + 1.0, 2.1, 0.5, 0.9, C(0x4a382a), 1); F.box('metal', -17.9, FL + 0.8, zb + 1.1, 0.3, 0.5, 0.3, C(0x2a2a28), 1);
    F.box('paintedMetal', -16.5, FL + 0.7, zb + 0.2, 0.5, 1.4, 0.4, C(0x7a7c72), 1); // the heater
    F.add('paintedMetal', (() => { const g = cylGeo(0.2, 0.2, 0.04, 20); g.rotateX(Math.PI / 2); return g; })(), -19.2, FL + 2.2, zB + 0.24, C(0xf0ece0));
    mq(F, -16.2, FL + 1.75, zB + 0.24, 0.9, 0.56, M.uv.rates, 0);
    M.pos.lorraine = F.P(-20.3, FL, zb + 1.5); M.lorraineYaw = F.ry; colO(F, -23.5, -20.9, zb + 0.4, zb + 1.5); colO(F, -18.6, -16.2, zb + 0.4, zb + 1.5); }
  // lobby: a bench, the brochure rack, a rubber plant, on the wall the fishing report, the rates, the calendar
  F.box('wood', -22.6, FL + 0.28, zL0 - 0.55, 1.4, 0.06, 0.4, C(0x6a4a32), 1); for (const sx of [-0.55, 0.55]) F.box('metal', -22.6 + sx, FL + 0.14, zL0 - 0.55, 0.05, 0.28, 0.34, C(0x1a1c1c), 1); colO(F, -23.35, -21.85, zL0 - 0.8, zL0 - 0.3);
  F.box('wood', -14.95, FL + 1.0, zL0 - 1.4, 0.3, 2.0, 0.5, C(0x5a4636), 1); for (let k = 0; k < 4; k++) F.box('paintedMetal', -14.95, FL + 0.7 + k * 0.4, zL0 - 1.25, 0.04, 0.3, 0.3, C([0xe8d8a8, 0x7aa8b8, 0xc8782a, 0x7a9a5a][k]), 1);
  F.add('paintedMetal', cylGeo(0.2, 0.15, 0.4, 10), -14.95, FL + 0.2, zL0 - 3.0, C(0x7a4a2a)); for (let k = 0; k < 8; k++) F.add('awning', (() => { const g = new THREE.SphereGeometry(0.2, 7, 5); g.scale(1.6, 0.3, 0.7); return g; })(), -14.95 + Math.cos(k) * 0.12, FL + 0.55 + k * 0.1, zL0 - 3.0 + Math.sin(k) * 0.12, C(0x3a5a34), k * 0.8);
  mq(F, -22.0, FL + 1.75, zL0 - 0.03, 0.8, 0.5, M.uv.fishing, Math.PI); mq(F, -16.6, FL + 1.8, zL0 - 0.03, 0.6, 0.38, M.uv.rates, Math.PI);
  mq(F, lx1 - 0.02, FL + 1.65, zL0 - 2.3, 0.5, 0.66, M.uv.calendar, -Math.PI / 2);
  // light inside: a tube and a warm bulb over the counter (the 'blink' group, driven by the office hours)
  M.lobbyTubeMat = new THREE.MeshStandardMaterial({ roughness: 0.4, color: 0xc9cecc, emissive: 0xd8f0ff, emissiveIntensity: 0 });
  for (const z of [zL0 - 1.8, zB + 2.4]) dinerMesh(boxGeo(1.6, 0.04, 0.3), M.lobbyTubeMat, F, -19.2, FL + 2.74, z, 0, false);
  M.lobbyLights = [addAnchor({ pos: F.P(-19.2, FL + 2.7, zL0 - 1.7), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(0.85, 0.96, 1.0), power: 55, angle: 1.3, penumbra: 0.9, distance: 10, glow: 0.0, kind: 'fluor', group: 'blink' }),
    addAnchor({ pos: F.P(-19.2, FL + 2.7, zB + 2.4), dir: new THREE.Vector3(0, -1, 0), color: new THREE.Color(1.0, 0.86, 0.62), power: 30, angle: 1.3, penumbra: 0.9, distance: 8, glow: 0.0, kind: 'diner', group: 'blink' })];
  // real glass in the two windows, the door: a leaf on a hinge, with a bell
  dinerMesh(new THREE.PlaneGeometry(2.6, 1.4), M.glassMat, F, -21.7, FL + 1.55, zF - 0.06, 0, false).renderOrder = 3; dinerMesh(new THREE.PlaneGeometry(2.6, 1.4), M.glassMat, F, -16.5, FL + 1.55, zF - 0.06, 0, false).renderOrder = 3;
  { const pv = hingedDoor(F, -19.7, FL, zF - 0.1, 1.0, 2.2, (db, w, h) => { const t = C(MC.trim), g = C(0x2a2018); db.add(boxGeo(0.1, h, 0.05), 0.05, h / 2, 0, 0, t); db.add(boxGeo(0.1, h, 0.05), w - 0.05, h / 2, 0, 0, t); db.add(boxGeo(w, 0.12, 0.05), w / 2, h - 0.06, 0, 0, t); db.add(boxGeo(w, 0.1, 0.05), w / 2, 0.05, 0, 0, t); db.add(boxGeo(w, 0.5, 0.05), w / 2, 0.35, 0, 0, C(MC.teal)); db.add(boxGeo(0.04, 0.2, 0.05), w - 0.14, 1.0, 0.04, 0, C(0xc0c0b8)); });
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
  SN.add('concreteV', cylGeo(0.42, 0.46, 0.5, 12), 0, 0.2, 0, C(0x8a867c)); for (const sx of [-1.45, 1.45]) { SN.add('metal', cylGeo(0.12, 0.14, 8.9, 10), sx, 4.45, 0, steel); const p = SN.P(sx, 0, 0); COLLIDERS.push({ x0: p.x - 0.3, x1: p.x + 0.3, z0: p.z - 0.3, z1: p.z + 0.3 }); }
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
  M.vac = [];
  for (const S of [SN, SS]) {
    [...letters].forEach((ch, i) => { const x = lx0 + i * step, dead = i === 3; S.neon(x, 4.7, 0.2, 0.38, 0.54, uvs[ch], 5, hrs, 0xff3b28, 0, 0); const n = NEONS[NEONS.length - 1]; n.manual = true; n.mat.uniforms.uOn.value = 0; M.vac.push({ n, i, dead }); mq(S, x, 4.7, 0.19, 0.38, 0.54, M.uv.tubeAny[ch], 0, 'bTube'); });
    ['N', 'O'].forEach((ch, i) => { const x = -1.76 + i * 0.4; S.neon(x, 4.7, 0.2, 0.38, 0.54, uvs[ch], 5, hrs, 0xff3b28, 0, 0); const n = NEONS[NEONS.length - 1]; n.manual = true; n.mat.uniforms.uOn.value = 0; M.vac.push({ n, i: 9 + i, dead: true, no: true }); mq(S, x, 4.7, 0.19, 0.38, 0.54, ch === 'N' ? M.uv.tubeN : M.uv.tubeO, 0, 'bTube'); });
  }
  M.vacLight = addAnchor({ pos: SN.P(0.6, 4.2, 1.4), dir: SN.D(0, -1, 0.6).normalize(), color: new THREE.Color(1.0, 0.2, 0.12), power: 70, angle: 1.25, penumbra: 0.85, distance: 18, glow: 0.04, kind: 'neon', group: 'blink' });
  M.driftLight = addAnchor({ pos: SN.P(0, 7.2, 1.8), dir: SN.D(0, -1, 0.55).normalize(), color: new THREE.Color(0.32, 0.94, 0.88), power: 60, angle: 1.3, penumbra: 0.9, distance: 24, glow: 0.03, kind: 'neon', group: 'blink' });
  // a log of driftwood at the foot of the sign, rope and all
  { const lf = new Frame(...F.P(7.0, 0, -7.2).toArray(), F.ry + 0.3), g = cylGeo(0.3, 0.42, 3.6, 8, 1); lf.add('wood', g, 0, 0.42, 0, C(0xb8b0a0), 0, 0, Math.PI / 2 - 0.08); lf.add('wood', cylGeo(0.12, 0.2, 1.4, 6, 1), -0.9, 0.62, 0.3, C(0xa8a090), 0, 0.5, 1.2); lf.add('wood', cylGeo(0.1, 0.16, 1.1, 6, 1), 0.9, 0.62, -0.2, C(0xa8a090), 0, -0.4, 1.0); colO(lf, -1.9, 1.9, -0.5, 0.5); }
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
    B.wood.add(cylGeo(0.12, 0.17, 8.6, 8), p.x, y + 4.3, p.z, 0, C(0x5a4a3a)); B.metal.add(boxGeo(1.2, 0.08, 0.08), p.x + d.x * 0.6, y + 8.55, p.z + d.z * 0.6, Math.atan2(-d.z, d.x), C(0x5a5a58));
    B.metal.add(boxGeo(0.7, 0.2, 0.36), p.x + d.x * 1.1, y + 8.5, p.z + d.z * 1.1, Math.atan2(-d.z, d.x), C(0x8d9094));
    if (!M.lampMat) M.lampMat = new THREE.MeshStandardMaterial({ roughness: 0.3, color: 0xc4c8c6, emissive: 0xc8fff0, emissiveIntensity: 0 }); const hm = new THREE.Mesh(boxGeo(0.52, 0.05, 0.28), M.lampMat); hm.position.set(p.x + d.x * 1.1, y + 8.38, p.z + d.z * 1.1); hm.rotation.y = Math.atan2(-d.z, d.x); scene.add(hm);
    addAnchor({ pos: new THREE.Vector3(p.x + d.x * 1.1, y + 8.3, p.z + d.z * 1.1), dir: new THREE.Vector3(0.1, -1, 0).normalize(), color: new THREE.Color(0.62, 0.92, 0.86), power: 400, angle: 1.05, penumbra: 0.65, distance: 30, glow: 0.45, kind: 'mercury', group: 'street' });
    COLLIDERS.push({ x0: p.x - 0.25, x1: p.x + 0.25, z0: p.z - 0.25, z1: p.z + 0.25 }); }
  // wheel stops, a puddle of old oil, the leaf litter that gathers against the curb
  for (let k = 0; k < NA(); k++) F.box('concreteV', XA0 + (k + 0.5) * RW, 0.12, FZ + 2.1 + 0.5, 1.2, 0.14, 0.2, C(0x8a867c), 1);
}
function NA() { return MOTEL.NA; }

// ---------------------------------------------------------------- out the back: the dumpster, the laundry door, the gravel, and Gus Fairweather's truck under a blue tarp
function buildMotelBack(F, y0) {
  const M = MOTEL, { WD, FZ, XA0, XB1 } = M, B = TOWN.b, zb = FZ - WD, gy = y0 + 0.05;
  // laundry door and a caged bulb on the back wall, a dumpster, pallets, a propane cage, a rusting ice chest
  F.box('dark', -2.0, 1.1, zb - 0.04, 1.0, 2.1, 0.06, C(0x3a3a38), 1); F.box('bulb', -2.0, 2.55, zb - 0.16, 0.12, 0.16, 0.12, C(0xffffff), 1); F.box('metal', -2.0, 2.7, zb - 0.16, 0.2, 0.05, 0.2, C(0x3a3a38), 1);
  addAnchor({ pos: F.P(-2.0, 2.4, zb - 0.7), color: new THREE.Color(1.0, 0.75, 0.45), power: 14, distance: 10, glow: 0.03, kind: 'porch', group: 'always' });
  F.box('paintedMetal', 9.0, 0.6, zb - 2.0, 2.4, 1.2, 1.3, C(0x2f4a36), 1); F.box('paintedMetal', 9.0, 1.27, zb - 2.0, 2.5, 0.08, 1.4, C(0x1e3024), 1, 0, -0.1); colO(F, 7.7, 10.3, zb - 2.8, zb - 1.2);
  for (let k = 0; k < 3; k++) F.box('wood', 14.0, 0.07 + k * 0.15, zb - 2.0, 1.2, 0.1, 1.0, C(0x6a5a46), 1, 0.1 * k); colO(F, 13.3, 14.8, zb - 2.6, zb - 1.4);
  { const t = cylGeo(0.3, 0.3, 1.2, 12, 1); F.add('paintedMetal', t, 18.5, 0.7, zb - 1.0, C(0xd8d8d0)); F.box('metal', 18.5, 0.7, zb - 1.0, 0.9, 1.4, 0.9, C(0x4a4a48), 1, 0, 0, 0); colO(F, 18.0, 19.0, zb - 1.5, zb - 0.5); }
  // Gus's 1978 pickup: faded green, nose to the south, tailgate toward the corner where somebody walking round the building would find it
  const tl = F.P(-4.0, 0, zb - 7.2), yaw = F.ry - Math.PI / 2 + 0.06, ty = y0 + 0.07;
  placeCar('truck', tl.x, tl.z, yaw, 0x4c5a40, { y: ty, kind: 'pickup', plain: true, age: 0.9 });
  const mtx = new THREE.Matrix4().compose(new THREE.Vector3(tl.x, ty, tl.z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), ONE);
  M.truck = { x: tl.x, z: tl.z, yaw, y: ty, m: mtx, tail: new THREE.Vector3(0, 0.9, -2.62).applyMatrix4(mtx) };
  // four scratches in the tailgate: a tally, bare metal showing through the paint
  for (let k = 0; k < 4; k++) { const sx = -0.3 + k * 0.17 + [0, 0.02, -0.015, 0.01][k], rot = [0.07, -0.03, 0.1, 0.02][k], len = [0.3, 0.33, 0.27, 0.31][k], at = (z, w, h, m, c) => m.addMatrix(boxGeo(w, h, 0.004), mtx.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(sx, 0.9, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rot)), ONE)), c);
    at(-2.6015, 0.022, len + 0.03, B.dark, C(0x3a2416)); at(-2.6035, 0.009, len, B.metal, C(0xb8b2a6)); }
  // the tarp: thrown over the bed (the cab stays bare), sagging between whatever is under it, pulled over the rails and tied down; the tailgate is left showing
  { const nz = 60, nx = 40, pos = [], idx = [], z0 = -0.40, z1 = -2.5, hw = 0.925, rail = 1.115, load = [[-0.75, -0.3, 0.3, 0.26, 0.34], [-1.25, 0.25, 0.42, 0.34, 0.38], [-1.85, -0.2, 0.46, 0.42, 0.24], [-2.2, 0.45, 0.24, 0.24, 0.2]];
    const hump = (x, z) => { let h = 0; for (const [cz, cx, wx, wz, hh] of load) h = Math.max(h, hh * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((x - cx) / (wx * 1.7)), 2.4) - Math.pow(Math.abs((z - cz) / (wz * 1.7)), 2.4)), 0.55)); return h; };
    const soft = (x, z) => { let s = 0; for (const [dx, dz] of [[0, 0], [0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]) s += hump(x + dx, z + dz); return s / 5; };                     // cloth bridges the gaps
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const z = lerp(z0, z1, i / nz), u = (j / nx) * 2 - 1, au = Math.abs(u), sg = Math.sign(u), over = Math.max(0, au - 0.8) / 0.2;               // the last fifth hangs over the rail
      const x = sg * Math.min(au / 0.8, 1) * (hw + 0.012) + sg * (over > 0 ? 0.045 + 0.03 * Math.sin(z * 7.1 + sg) * over : 0), inn = Math.min(au / 0.8, 1), taut = 1 - Math.pow(inn, 5);
      const y = rail + 0.012 + (soft(x, z) - 0.05 * Math.sin(Math.min(1, inn) * Math.PI)) * taut + (fbm(z * 4.3 + 4, x * 4.1, 3, 9) - 0.5) * 0.035 * taut + 0.012 * Math.sin((z * 1.4 + x * 2.6) * 6) * taut - over * (0.24 + 0.05 * Math.sin(z * 5.3 + sg));
      pos.push(x, y, z); }
    for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = i * (nx + 1) + j, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const n = g.attributes.normal; let up = 0; for (let i = 0; i < n.count; i++) up += n.getY(i); if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); } }
    const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] * 0.8, pos[i + 2] * 0.8); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    M.tarpMat = new THREE.MeshStandardMaterial({ color: 0x1f3d50, roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.8 });
    const m = new THREE.Mesh(g, M.tarpMat); m.applyMatrix4(mtx); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // rope over it, from cleat to cleat
    { const rg = []; for (const [za, zb] of [[-0.7, -1.15], [-1.15, -0.7], [-1.6, -2.1], [-2.1, -1.6]]) { const pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16 * 2 - 1, x = u * (hw + 0.05), z = lerp(za, zb, k / 16), inn = Math.min(1, Math.abs(x) / hw), taut = 1 - Math.pow(inn, 5); pts.push(new THREE.Vector3(x, rail + 0.012 + soft(x, z) * taut - (Math.abs(u) === 1 ? 0.3 : 0), z)); } rg.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.007, 5)); }
      const rm = new THREE.Mesh(BGU.mergeGeometries(rg, false), new THREE.MeshStandardMaterial({ color: 0x8a7a58, roughness: 0.95 })); rm.applyMatrix4(mtx); rm.castShadow = true; scene.add(rm); }
  }
  M.lorraineCar = null;
}
