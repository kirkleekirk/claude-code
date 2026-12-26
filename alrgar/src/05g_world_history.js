
// =====================================================================================
// WORLD — history: ghost signs, cornerstones, the historical marker, the Loggers' Memorial,
// the bandstand, the dead Ashgrove mill and its wigwam burner, rusting cars, abandoned houses
// Tithe years: 1885 founding, 1922 mill fire, 1959 the ferry Constance, 1996 now.
// =====================================================================================
const GHOSTA = { c: null, g: null, n: 0, W: 2048, H: 1024, cw: 512, ch: 256, quads: [] };
function ghostUV(lines, color = 'rgba(236,228,206,1)', accent = 'rgba(170,52,38,1)') {
  if (!GHOSTA.c) { GHOSTA.c = mkCanvas(GHOSTA.W, GHOSTA.H); GHOSTA.g = GHOSTA.c.getContext('2d'); }
  const i = GHOSTA.n++, cols = GHOSTA.W / GHOSTA.cw, x0 = (i % cols) * GHOSTA.cw, y0 = Math.floor(i / cols) * GHOSTA.ch, g = GHOSTA.g, cw = GHOSTA.cw, ch = GHOSTA.ch;
  g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); g.clearRect(0, 0, cw, ch);
  // painted panel, then the lettering, then a century of weather taking it back
  g.fillStyle = 'rgba(40,38,34,0.55)'; g.fillRect(8, 8, cw - 16, ch - 16);
  const n = lines.length; let y = 18;
  lines.forEach((ln, k) => { const big = k === 0, hh = big ? (ch - 36) * (n > 2 ? 0.42 : 0.55) : (ch - 36) * (n > 2 ? 0.26 : 0.32);
    const fam = big ? FONT_WEST : FONT_BLOCK, size = fitFont(g, ln, fam, 400, cw - 40, hh); g.font = `400 ${size}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillStyle = big ? color : (k % 2 ? accent : color); g.fillText(ln, cw / 2, y); y += size * 1.05; });
  g.globalCompositeOperation = 'destination-out';
  const r = mulberry32(900 + i * 31);
  for (let k = 0; k < 1600; k++) { g.globalAlpha = 0.2 + r() * 0.6; g.fillRect(r() * cw, r() * ch, 2 + r() * 16, 1 + r() * 5); }
  for (let k = 0; k < 40; k++) { g.globalAlpha = 0.25; g.fillRect(0, r() * ch, cw, 1 + r() * 3); }
  for (let k = 0; k < 7; k++) { g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * cw, r() * ch, 20 + r() * 60, 8 + r() * 24, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 0.35; g.drawImage(NZ.fine, 0, 0, cw, ch);
  g.restore();
  return [x0 / GHOSTA.W, 1 - (y0 + ch) / GHOSTA.H, (x0 + cw) / GHOSTA.W, 1 - y0 / GHOSTA.H];
}
function addGhost(pos, normal, w, h, uv) { // a quad laid flat on a wall
  const g = quadGeo(w, h, 1, uv[0], uv[1], uv[2], uv[3]); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  g.applyMatrix4(new THREE.Matrix4().compose(pos, q, ONE)); GHOSTA.quads.push(g);
}
const GHOST_TEXTS = [
  ['Ashgrove Timber Co.', 'LUMBER · SHINGLES · LATH', 'EST. 1885'],
  ['Hotel Alrgar', 'ROOMS 75¢ · HOT BATHS'],
  ['Pelletier Bros.', 'FEED · SEED · HARDWARE'],
  ['Hollow Sound Creamery', 'ICE CREAM 5¢'],
  ['Buy War Bonds', 'KEEP EM SAILING'],
  ['Fresh Salmon', 'OYSTERS · CRAB · CLAMS'],
  ['Rebuilt 1923', 'ALRGAR WILL NOT BURN TWICE'],
  ['Ferry to Mainland', 'THE CONSTANCE · DAILY 7 AM'],
];
function buildGhostSigns() {
  const bySide = { E: [], W: [] }; for (const sh of SHOPS) bySide[sh.side].push(sh);
  let gi = 0; const r = mulberry32(1922), DRESS = [];
  for (const side of ['E', 'W']) {
    const L = bySide[side].sort((a, b) => a.z0 - b.z0);
    L.forEach((sh, i) => {
      // the wall towards the shop before this one (smaller z) is local -x on the east side, +x on the west. Exposed when the neighbour is lower or missing.
      const lo = side === 'E' ? -1 : 1; for (const [lx, nb] of [[lo, L[i - 1]], [-lo, L[i + 1]]]) {
        const touching = nb && (lx === lo ? Math.abs(nb.z0 + nb.s.w - sh.z0) < 0.6 : Math.abs(sh.z0 + sh.s.w - nb.z0) < 0.6);
        const low = touching ? nb.H : 0, exposed = sh.H - low;
        // corner buildings at the cross streets get a cornerstone
        if (!touching && sh.brick) { const yrs = ['1889', '1904', '1911', '1923', '1923', '1926', '1931']; const yr = yrs[Math.floor(r() * yrs.length)];
          sh.F.box('concreteV', lx * (sh.s.w / 2 - 0.35), 0.45, 0.03, 0.62, 0.5, 0.08, C(0xb0a898), 1);
          sh.F.sign(lx * (sh.s.w / 2 - 0.35), 0.45, 0.08, 0.56, 0.42, signUV(yr, 'serif', 1.33, '#b0a898', '#4a463e')); }
        let dress = null;   // the draws from r and pick stay in the order they always had
        if (!touching) { const wins = []; if (sh.H > 6) for (let z = -2.4; z > -sh.d + 1.8; z -= 3.3) { const v = r() < 0.5 ? 5 : 3, lit = r() < 0.6 ? 5 : 2; wins.push([-z, v, lit]); }
          dress = { wins, door: C(pick([0x3a2a1e, 0x2a3a2a, 0x5a2a22])), escape: sh.H > 6 && r() < 0.5, ghost: false, q: mulberry32(Math.round(sh.z0 * 10) * 3 + lx + (side === 'E' ? 5000 : 9000)) }; DRESS.push([sh, lx, dress]); }
        if (exposed < 3.2 || (!sh.brick && r() < 0.6) || gi >= GHOST_TEXTS.length * 2) continue;
        if (r() < 0.35) continue;
        const w = Math.min(sh.d - 2.4, 13), h = Math.min(exposed - 1.2, 5.5); if (w < 5 || h < 2.2) continue;
        const uv = ghostUV(GHOST_TEXTS[gi % GHOST_TEXTS.length]); gi++; if (dress) dress.ghost = true;
        const y = low + 0.5 + (exposed - 0.9) / 2;
        addGhost(sh.F.P(lx * (sh.s.w / 2 + 0.015), y, -sh.d / 2), sh.F.D(lx, 0, 0), w, h, uv);
      }
    });
  }
  for (const [sh, lx, o] of DRESS) sideDress(sh, lx, o);
}
function finishGhosts() {
  if (PARKS.sheet) PARKS.sheet.build(PARKS.mat, { shadow: false });
  if (CHAIN.length) { const m = new THREE.Mesh(BGU.mergeGeometries(CHAIN, false), chainMat()); scene.add(m); }
  if (!GHOSTA.quads.length) return;
  const tex = toTex(GHOSTA.c, { srgb: true, repeat: false });
  const m = new THREE.Mesh(BGU.mergeGeometries(GHOSTA.quads, false), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: 0.58 }));
  m.renderOrder = 2; m.receiveShadow = true; scene.add(m);
}
// ---------- the historical marker at the north edge of downtown ----------
function markerTex() {
  const c = mkCanvas(1024, 640), g = c.getContext('2d');
  g.fillStyle = '#4a2e1a'; g.fillRect(0, 0, 1024, 640);
  const q = mulberry32(1889); for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${30 + q() * 30},${18 + q() * 14},10,0.35)`; g.fillRect(0, q() * 640, 1024, 1 + q() * 3); }
  g.strokeStyle = '#d8b25a'; g.lineWidth = 6; g.strokeRect(18, 18, 988, 604);
  g.fillStyle = '#e2bd62'; g.textAlign = 'center'; g.font = `400 86px ${FONT_WEST}`; g.fillText('ALRGAR', 512, 112);
  g.font = `400 30px ${FONT_BLOCK}`; g.fillText('OREGON HISTORICAL MARKER', 512, 152);
  const body = ['Josiah Ashgrove built his mill on the shore of Hollow Sound in', '1885, and the town that grew around it and the cannery was', 'incorporated as Alrgar in 1889. In 1922 fire took the mill and the', 'waterfront; the town rebuilt within the year. In 1959 the ferry', 'Constance went down within sight of the harbor with thirty-one', 'aboard. Every one of them is remembered on Main Street.', '', '"We do not leave. We are not left."  — town motto'];
  g.font = `400 33px ${FONT_SERIF}`; body.forEach((ln, i) => g.fillText(ln, 512, 214 + i * 46));
  g.font = `400 24px ${FONT_BLOCK}`; g.fillText('ERECTED 1985 · CENTENNIAL COMMITTEE · OREGON TRAVEL INFORMATION COUNCIL', 512, 600);
  return toTex(c, { srgb: true, repeat: false });
}
function buildMarker() {
  const x = 10.6, z = -214, y = drawnHeight(x, z), F = new Frame(x, y, z, -Math.PI / 2 + 0.5); PARK.sign = F;
  for (const sx of [-1.5, 1.5]) F.box('wood', sx, 1.22, 0, 0.18, 3.1, 0.18, C(0x5a3a22), 1);
  F.box('wood', 0, 1.62, -0.06, 3.35, 2.12, 0.12, C(0x4a2e1a), 1);
  F.box('roof', 0, 2.82, -0.05, 3.7, 0.08, 0.7, C(0x3a2a1e), 2, 0, 0.32);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshStandardMaterial({ map: markerTex(), roughness: 0.75 }));
  m.position.copy(F.P(0, 1.62, 0.005)); m.quaternion.setFromAxisAngle(UP, -Math.PI / 2 + 0.5); m.receiveShadow = true; scene.add(m);
  COLLIDERS.push({ x0: x - 1.6, x1: x + 1.6, z0: z - 1.6, z1: z + 1.6 });
}
// ---------- the Loggers' Memorial and the bandstand stand in 05u_park.js ----------
const PARK = { lamps: [], benches: [] };
// ---------- chain-link (the mill's own story is in 05r_mill.js) ----------
const CHAIN = [];
function addChain(a, b, h) { // a run of chain-link between two ground points, h tall
  const len = Math.hypot(b.x - a.x, b.z - a.z), g = new THREE.BufferGeometry(), u = len / 0.32, v = h / 0.32;
  g.setAttribute('position', new THREE.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, b.x, b.y + h, b.z, a.x, a.y + h, a.z], 3));
  const n = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize(); g.setAttribute('normal', new THREE.Float32BufferAttribute([n.x, 0, n.z, n.x, 0, n.z, n.x, 0, n.z, n.x, 0, n.z], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, v], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); CHAIN.push(g.toNonIndexed());
}
function chainTex() {   // galvanised wire, woven: every strand goes over one and under the next. One tile is 0.32 m, five diamonds
  const S = 256, n = 5, c = mkCanvas(S), g = c.getContext('2d'), p = S / n, seg = (x0, y0, x1, y1) => { for (const [w, col, o] of [[4.4, '#4e5250', 0], [3.0, '#878c8a', -0.3], [1.1, '#c2c7c4', -0.8]]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.beginPath(); g.moveTo(x0 + dx + o, y0 + dy + o); g.lineTo(x1 + dx + o, y1 + dy + o); g.stroke(); } } };
  g.clearRect(0, 0, S, S); for (const pass of [0, 1]) for (let i = 0; i < n * 2; i++) for (let j = 0; j < n * 2; j++) { if ((i + j) % 2) continue; const x = i * p / 2, y = j * p / 2, up = (i % 2) ^ pass; if (up) seg(x, y, x + p / 2, y + p / 2); else seg(x + p / 2, y, x, y + p / 2); }
  const t = toTex(c, { srgb: true, repeat: true }); return t;
}
function chainMat() {   // close up it is wire; further off the diamonds melt into a thin grey haze, as they do to the eye (cut-out wire breaks up into a tangle there)
  const m = new THREE.MeshStandardMaterial({ map: chainTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, metalness: 0.45, roughness: 0.55 });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = min( diffuseColor.rgb / max( diffuseColor.a, 0.02 ), vec3( 0.42 ) ); if ( diffuseColor.a < 0.01 ) discard;'); };
  m.customProgramCacheKey = () => 'chain'; return m;
}
function buildHistory() { buildGhostSigns(); buildMarker(); buildMemorialPark(); buildMill(); buildRuin(); }
