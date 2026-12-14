/* Rampart Rumble — the Muster: knight creator and player select (brief §6.1).
   Four tall gold-framed cards side by side, one per player, in the manner of the classic
   brawler select screen: a big portrait with up/down chevrons, the archetype lettered across
   it, a red X to leave, a level badge and a name plate. An empty card says how to join.
   Any keyboard scheme or pad joins by pressing its join, attack or jump button. On a card:
     up / down   flip through the four archetypes (each keeps its own look)
     confirm     ready up (the knight plays its taunt)
     forge       open the card's wardrobe: helmet, armour, shield, cape, plume, three dyes,
                 emblem, eyes, build, taunt, Randomize, Ready
     back        close the wardrobe / stand down / leave the card
   The portrait knight reacts to every change, looks at the row being edited and fidgets.
   When every joined card is ready a short countdown marches the party out.
   enter({ onDone(profiles), onBack }) — profiles = [{ slot, devId, arch, lo }] (lo carries
   lo.taunt). Without onDone the party marches into the hamlet. Looks persist per slot.
   Screenshot hooks: ?scene=creator&cards=N&forge=i&row=r&ready=i */
'use strict';

RR.CreatorScene = (function () {
  const D = RR.DATA.creator, INK = RR.INK, KA = RR.KnightArt, KN = RR.KnightAnims, I = RR.Input, Col = RR.Color;
  const TAU = Math.PI * 2;
  /* layout, logical px; card-relative unless named otherwise */
  const CW = 440, CH = 910, GAP = 24, CX0 = (RR.W - (4 * CW + 3 * GAP)) / 2, CY = 104;
  const FR = 18, PW = CW - 2 * FR;                // frame thickness, portrait width
  const PH_PICK = 520, PH_FORGE = 292;            // portrait height while picking / forging
  const INSET = 30, PANEL_GAP = 44;               // lower panel: side inset, gap under the portrait
  const PLATE_Y = CH - FR - 66, PLATE_H = 38;     // name plate
  const ROW_H = 42, VIS = 10;                     // wardrobe list
  const COUNT = 135, BEAT = 45;                   // march-out countdown
  const OPEN_T = 16;                              // wardrobe open / close, ticks
  const KEY = slot => 'rampartRumble.v1.knight' + slot;
  const DL = RR.Pen.List(160);
  const clone = o => JSON.parse(JSON.stringify(o));
  const pick = a => a[(Math.random() * a.length) | 0];
  const byId = (list, id) => list.find(x => x.id === id);
  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const helmetLocked = id => id === 'clucker' && !RR.Unlocks.has(D.secret.clucker.flag);
  /* palette: worn gold leaf, sooty leather panels, parchment text */
  const GOLD = { hi: '#f3d27a', base: '#d9a344', mid: '#c0852f', lo: '#986021', line: '#6b3f13' };
  const DIMG = { hi: '#a29a8d', base: '#857d71', mid: '#6e675e', lo: '#57514a', line: '#38332e' };
  const PANEL = '#2a1e17', CREAM = '#f3e6c8', TAN = '#d4b98a', DIM = '#9a8262', DUST = '#e8dcc4';
  const STAT_COL = { str: '#c9473a', def: '#4a72c4', agi: '#5c9a3a' };
  const ORB = { ember: '#d9792a', frost: '#6fb8d8', storm: '#d8c24a', thorn: '#6aa83a', umbra: '#7a5ab8' };
  const pcol = slot => Col.mix(RR.PCOL[slot], '#3a2a20', 0.12);

  /* ------------------------------------------------------------------ state */
  function makeCard(slot) {
    return {
      slot, state: 'empty', devId: null, dev: null, arch: slot % D.archetypes.length, looks: null, pup: null,
      queue: [], row: 0, scroll: 0, scrollY: 0, peek: null, bump: {}, idleT: 0, fidgetAt: 360,
      skip: 0, rep: { dir: null, t: 0 }, level: 1, openT: 0, flash: 0, stampT: 0, nameT: 0, nameDir: 0,
      bgFrom: '#7a6a58', bgTo: '#7a6a58', bgT: 1,
    };
  }
  const cards = [0, 1, 2, 3].map(makeCard);
  const M = { count: -1, leaving: false, onDone: null, onBack: null, t: 0, acts: [], mx: -1, my: -1, moved: false, dragY: null };
  const act = fn => M.acts.push(fn);   // mouse clicks found while drawing run at the next tick
  let firstEnter = true;

  /* --------------------------------------------------------------- geometry */
  const cardX = c => CX0 + c.slot * (CW + GAP);
  const panX = c => cardX(c) + CW / 2;
  function geo(c) {
    const k = RR.Ease.inOutCubic(clamp01(c.openT));
    const x = cardX(c), y = CY, ph = PH_PICK + (PH_FORGE - PH_PICK) * k, px = x + FR, py = y + FR;
    return { x, y, k, ph, px, py, pb: py + ph, top: py + ph + PANEL_GAP, bottom: y + PLATE_Y - 10 };
  }
  /** where the portrait knight stands: a big three-quarter crop while picking, full figure in the wardrobe */
  function stage(c, g) {
    return { x: g.px + PW / 2 - 22 - 24 * g.k, y: g.pb + 40 - 70 * g.k, z: 1.8 - g.k };
  }

  /* ------------------------------------------------------------------ looks */
  const lo = c => c.looks[c.arch];
  const arch = c => D.archetypes[c.arch];
  const cls = c => KA.SWORDS[lo(c).sword].cls;
  const defaultLook = a => Object.assign({ sword: a.sword }, clone(a.look));
  const isHex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  function validLook(l) {
    return !!l && typeof l === 'object' && D.helmets.includes(l.helmet) && !helmetLocked(l.helmet)
      && D.armors.includes(l.armor) && D.shields.includes(l.shield) && D.capes.includes(l.cape) && D.plumes.includes(l.plume)
      && !!l.dyes && isHex(l.dyes.primary) && isHex(l.dyes.secondary) && isHex(l.dyes.trim)
      && Object.prototype.hasOwnProperty.call(D.emblems, l.emblem) && !!byId(D.eyes, l.eyes)
      && !!byId(D.builds, l.build) && !!byId(KN.TAUNTS, l.taunt);
  }
  function loadLooks(c) {
    c.looks = D.archetypes.map(defaultLook);
    c.arch = c.slot % D.archetypes.length;
    const sv = RR.Store.get(KEY(c.slot), null);
    if (!sv || typeof sv !== 'object') return;
    if (Array.isArray(sv.looks)) {
      sv.looks.forEach((l, i) => { if (i < c.looks.length && validLook(l)) c.looks[i] = Object.assign(clone(l), { sword: D.archetypes[i].sword }); });
    }
    const i = D.archetypes.findIndex(a => a.id === sv.arch);
    if (i >= 0) c.arch = i;
  }
  function saveLooks(c) { RR.Store.set(KEY(c.slot), { arch: arch(c).id, looks: c.looks }); }

  /* ---------------------------------------------------------------- puppet */
  const sfx = (c, n, o) => RR.Audio.sfx(n, Object.assign({ x: c ? panX(c) : RR.W / 2 }, o));
  function pose(c, a = 0) { const st = stage(c, geo(c)); c.pup.evaluate(a); c.pup.solve(st.x, st.y, 1, st.z); }
  function nextClip(c) {
    if (c.queue.length) c.pup.play(c.queue.shift(), { blend: 3 });
    else c.pup.play('k_idle_' + cls(c), { blend: 8 });
  }
  const tauntClip = c => (byId(KN.TAUNTS, lo(c).taunt) || KN.TAUNTS[0]).clip;
  function onEvent(c) {
    return (type, arg) => {
      const g = geo(c), st = stage(c, g);
      if ((type === 'step' || type === 'dust') && st.y > g.pb - 4) { // feet below the frame: sound only
        if (type === 'step') sfx(c, c.pup.art.skin.ar.weight === 'heavy' ? 'stepMetal' : 'step', { gap: 0.05 });
        return;
      }
      RR.KnightFX.event(type, arg, { pup: c.pup, s: st.z, floor: st.y, pan: panX(c), cam: null });
    };
  }
  function restyle(c) { KA.reskin(c.pup, lo(c)); pose(c); }
  const bgCol = c => (c.bgT >= 1 ? c.bgTo : Col.mix(c.bgFrom, c.bgTo, RR.Ease.outCubic(c.bgT)));
  function setBg(c, instant) {
    const col = lo(c).dyes.primary;
    if (instant) { c.bgFrom = c.bgTo = col; c.bgT = 1; return; }
    c.bgFrom = bgCol(c); c.bgTo = col; c.bgT = 0;
  }

  /** the portrait knight's reaction to a change, by body part */
  function react(c, part, row) {
    const p = c.pup, R = p.R, pts = R.pts, s = stage(c, geo(c)).z, X = RR.FX.X;
    c.idleT = 0;
    switch (part) {
      case 'head': X.dust(pts.headX, pts.headY - 30 * s, 6, 34 * s, 22 * s, DUST); p.landed(8); p.look.y = -1; sfx(c, 'pop'); break;
      case 'torso':
        X.dust(pts.chestX, pts.chestY, 6, 36 * s, 24 * s, DUST); p.landed(10); sfx(c, 'pop', { pitch: 0.85 });
        if (KA.ARMORS[lo(c).armor].weight === 'heavy') sfx(c, 'stepMetal');
        break;
      case 'shield': { const m = R.M.shield; X.dust(m[4], m[5], 4, 20 * s, 20 * s, DUST); X.twinkle(m[4], m[5] - 20 * s); sfx(c, 'shield'); break; }
      case 'dye': {
        const col = row.get(c);
        X.spark(pts.chestX, pts.chestY, 10, col, 9 * s); X.dust(pts.chestX, pts.chestY, 4, 26 * s, 18 * s, col); sfx(c, 'pop', { pitch: 1.3 });
        break;
      }
      case 'eyes': {
        // a glint just above the near eye, wherever this helmet puts it
        const e = KA.HELMETS[lo(c).helmet].eyes, m = R.M.head;
        p.blinkF = 0; X.twinkle(RR.Mat.tx(m, e[0] + 12, e[1] - 16), RR.Mat.ty(m, e[0] + 12, e[1] - 16)); sfx(c, 'pop', { pitch: 1.6 });
        break;
      }
      case 'body': X.dust(pts.chestX, pts.chestY + 30 * s, 8, 50 * s, 26 * s, DUST); p.landed(16); sfx(c, 'pop', { pitch: 0.7 }); break;
      case 'taunt': c.queue = [tauntClip(c)]; nextClip(c); break;
      case 'peek': p.setExpr(9, 40); break;
    }
  }

  /* --------------------------------------------------------------- actions */
  function join(c, devId, quiet) {
    I.assign(c.slot, devId);
    Object.assign(c, { devId, dev: I.devices[devId], state: 'pick', skip: 2, row: 0, scroll: 0, scrollY: 0, peek: null, openT: 0, stampT: 0, idleT: 0, bump: {}, nameT: 0 });
    c.rep.dir = null; c.rep.t = 0;
    loadLooks(c);
    c.pup = KA.puppet(lo(c)); c.pup.anim.onEvent = onEvent(c);
    c.queue = ['k_entrance']; nextClip(c); pose(c);
    setBg(c, true);
    M.count = -1;
    if (quiet) return;
    c.flash = 1;
    sfx(c, 'confirm'); sfx(c, 'stepMetal', { pitch: 0.9 });
  }
  function leave(c) {
    const g = geo(c);
    RR.FX.X.dust(g.px + PW / 2, g.py + g.ph * 0.55, 9, 120, 40, '#5b5047');
    I.unassign(c.slot);
    Object.assign(c, { state: 'empty', devId: null, dev: null, pup: null, openT: 0, peek: null, flash: 0 });
    sfx(c, 'back');
  }
  function flip(c, dir) {
    c.arch = (c.arch + dir + D.archetypes.length) % D.archetypes.length;
    restyle(c); setBg(c);
    c.bump[dir < 0 ? 'up' : 'down'] = { t: 12, dir };
    c.nameT = 12; c.nameDir = dir;
    c.pup.turned(); c.pup.landed(10); c.idleT = 0;
    c.queue = ['k_light1_' + cls(c)]; nextClip(c);
    sfx(c, 'shing'); sfx(c, 'tick');
  }
  function openForge(c) { c.state = 'forge'; c.row = 0; c.scroll = 0; c.scrollY = 0; c.peek = null; sfx(c, 'confirm'); sfx(c, 'creak', { pitch: 1.4 }); }
  function closeForge(c) { c.state = 'pick'; c.peek = null; saveLooks(c); sfx(c, 'back'); }
  function ready(c) {
    c.state = 'ready'; c.peek = null; c.stampT = 0;
    c.queue = [tauntClip(c)]; nextClip(c);
    saveLooks(c); sfx(c, 'confirm');
  }
  function unready(c) { c.state = 'pick'; c.queue = []; nextClip(c); M.count = -1; sfx(c, 'back'); }

  /* ------------------------------------------------------------- the wardrobe */
  function listRow(key, label, ids, name, part, o) {
    return Object.assign({ key, label, part, kind: 'list', ids, get: c => lo(c)[key], put: (c, v) => { lo(c)[key] = v; }, name }, o);
  }
  function dyeRow(key, label) {
    const cols = D.dyes.map(d => d.col);
    return {
      key, label, part: 'dye', kind: 'dye', ids: () => cols, get: c => lo(c).dyes[key], put: (c, v) => { lo(c).dyes[key] = v; },
      name: col => (D.dyes.find(d => d.col === col) || { name: 'Custom' }).name,
    };
  }
  const ROWS = [
    listRow('helmet', 'Helmet', () => D.helmets, id => KA.HELMETS[id].name, 'head', { locked: helmetLocked, lockHint: D.secret.clucker.hint }),
    listRow('armor', 'Armour', () => D.armors, id => KA.ARMORS[id].name, 'torso', { sub: c => D.weights[KA.ARMORS[lo(c).armor].weight] }),
    listRow('shield', 'Shield', () => D.shields, id => KA.SHIELDS[id].name, 'shield'),
    listRow('cape', 'Cape', () => D.capes, id => (id === 'none' ? 'None' : KA.CAPES[id].name), 'torso'),
    listRow('plume', 'Plume', () => D.plumes, id => (id === 'none' ? 'None' : KA.PLUMES[id].name), 'head',
      { off: c => (KA.HELMETS[lo(c).helmet].plume ? '' : 'No socket') }),
    dyeRow('primary', 'Helm Dye'), dyeRow('secondary', 'Tunic Dye'), dyeRow('trim', 'Trim Dye'),
    listRow('emblem', 'Emblem', () => Object.keys(D.emblems), id => D.emblems[id], 'shield'),
    listRow('eyes', 'Eyes', () => D.eyes.map(e => e.id), id => byId(D.eyes, id).name, 'eyes'),
    listRow('build', 'Build', () => D.builds.map(b => b.id), id => byId(D.builds, id).name, 'body'),
    listRow('taunt', 'Taunt', () => KN.TAUNTS.map(t => t.id), id => byId(KN.TAUNTS, id).name, 'taunt'),
    { key: 'rand', label: 'Randomize', kind: 'act', icon: 'dice' },
    { key: 'done', label: 'Ready!', kind: 'act', icon: 'thumb' },
  ];
  const R_RAND = ROWS.length - 2, R_DONE = ROWS.length - 1;

  const bump = (c, key, dir) => { c.bump[key] = { t: 10, dir }; };
  function setValue(c, ri, id, dir) {
    const row = ROWS[ri];
    bump(c, 'r' + ri, dir);
    if (row.locked && row.locked(id)) { c.peek = { row: ri, id }; sfx(c, 'tick'); react(c, 'peek'); return; }
    c.peek = null;
    if (row.get(c) === id) return;
    row.put(c, id);
    if (row.part !== 'taunt') restyle(c);
    if (row.key === 'primary') setBg(c);
    react(c, row.part, row);
  }
  function change(c, dir) {
    const row = ROWS[c.row];
    if (row.kind === 'act') return;
    if (row.off && row.off(c)) { bump(c, 'r' + c.row, dir); sfx(c, 'back'); return; }
    const ids = row.ids(), cur = c.peek && c.peek.row === c.row ? c.peek.id : row.get(c);
    const i = (Math.max(0, ids.indexOf(cur)) + dir + ids.length) % ids.length;
    setValue(c, c.row, ids[i], dir);
  }
  function keepVisible(c) {
    const maxS = Math.max(0, ROWS.length - VIS);
    if (c.row < c.scroll + 1) c.scroll = Math.max(0, c.row - 1);
    else if (c.row > c.scroll + VIS - 2) c.scroll = Math.min(maxS, c.row - VIS + 2);
  }
  function scrollList(c, d) {
    const s = Math.max(0, Math.min(ROWS.length - VIS, c.scroll + d));
    if (s !== c.scroll) { c.scroll = s; sfx(c, 'tick'); }
  }
  function focusRow(c, r) { if (c.row !== r) { c.row = r; c.peek = null; keepVisible(c); } }
  function move(c, d) { focusRow(c, (c.row + d + ROWS.length) % ROWS.length); sfx(c, 'tick'); }
  function randomize(c) {
    const dy = shuffle(D.dyes.map(d => d.col));
    Object.assign(lo(c), {
      helmet: pick(D.helmets.filter(h => !helmetLocked(h))), armor: pick(D.armors), shield: pick(D.shields),
      cape: pick(D.capes), plume: pick(D.plumes), dyes: { primary: dy[0], secondary: dy[1], trim: dy[2] },
      emblem: pick(Object.keys(D.emblems)), eyes: pick(D.eyes).id, build: pick(D.builds).id,
    });
    c.peek = null; restyle(c); setBg(c);
    const g = geo(c), st = stage(c, g), X = RR.FX.X;
    for (const k of [0.2, 0.55, 0.9]) X.dust(st.x + RR.R(-16, 16), st.y - 220 * st.z * k, 5, 40 * st.z, 26 * st.z, DUST);
    for (let i = 0; i < 4; i++) X.twinkle(st.x + RR.R(-120, 120), g.py + RR.R(30, g.ph - 30));
    c.pup.turned(); c.pup.landed(14); c.idleT = 0;
    bump(c, 'r' + R_RAND, 0);
    sfx(c, 'pop', { pitch: 0.8 }); sfx(c, 'sparkle');
  }
  function activate(c) {
    if (c.row === R_RAND) randomize(c);
    else if (c.row === R_DONE) ready(c);
    else move(c, 1);
  }

  /* ------------------------------------------------------------------ input */
  const DIRS = ['up', 'down', 'left', 'right'];
  /** this card's device directions this tick, with menu key-repeat */
  function dirs(c) {
    const out = { up: false, down: false, left: false, right: false };
    let fresh = null, held = null;
    for (const d of DIRS) { if (I.devPressed(c.dev, d)) fresh = d; if (!held && I.devDown(c.dev, d)) held = d; }
    if (fresh) { out[fresh] = true; c.rep.dir = fresh; c.rep.t = 0; }
    else if (held && held === c.rep.dir) { if (++c.rep.t > 18 && (c.rep.t - 18) % 5 === 0) out[held] = true; }
    else { c.rep.dir = held; c.rep.t = 0; }
    return out;
  }
  const isPad = c => c.dev.type === 'pad';
  const P = (c, a) => I.devPressed(c.dev, a);
  const confirmP = c => P(c, 'light') || P(c, 'jump') || P(c, 'join');
  const backP = c => (isPad(c) ? P(c, 'magicA') : P(c, 'heavy') || P(c, 'pause'));
  const forgeP = c => (isPad(c) ? P(c, 'heavy') : P(c, 'use'));
  function handleInput(c) {
    const d = dirs(c);
    if (c.state === 'pick') {
      if (d.up) flip(c, -1); else if (d.down) flip(c, 1);
      if (confirmP(c)) ready(c);
      else if (forgeP(c)) openForge(c);
      else if (backP(c)) leave(c);
    } else if (c.state === 'forge') {
      if (d.up) move(c, -1); else if (d.down) move(c, 1);
      if (d.left) change(c, -1); else if (d.right) change(c, 1);
      if (confirmP(c)) activate(c);
      else if (backP(c) || forgeP(c)) closeForge(c);
    } else if (c.state === 'ready' && backP(c)) unready(c);
  }

  /** key names for on-card hints, read from the live bindings */
  const KEYN = {
    Space: 'SPACE', Enter: 'ENTER', Escape: 'ESC', Backspace: 'BKSP', ShiftRight: 'R-SHIFT', ControlRight: 'R-CTRL',
    Period: '.', Comma: ',', Slash: '/', Backslash: '\\', Semicolon: ';', Quote: "'", BracketRight: ']',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', NumpadEnter: 'NUM ENTER', NumpadAdd: 'NUM +',
  };
  function keyName(code) {
    if (KEYN[code]) return KEYN[code];
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code.startsWith('Numpad')) return 'NUM ' + code.slice(6);
    return code.toUpperCase();
  }
  const PADN = { confirm: 'A', back: 'B', forge: 'Y', up: '↑', down: '↓', left: '←', right: '→', join: 'START' };
  const ACTN = { confirm: 'light', back: 'heavy', forge: 'use' };
  function keyLabel(dev, a) {
    if (dev.type === 'touch') return ''; // fingers press the plaques and arrows themselves
    if (dev.type === 'pad') return PADN[a] || '?';
    const list = I.binds[dev.scheme][ACTN[a] || a] || [];
    // laptops have no numpad: prefer a scheme's second binding over a numpad key
    const code = list.length > 1 && list[0].startsWith('Numpad') && a !== 'join' ? list[1] : list[0];
    return code ? keyName(code) : '?';
  }
  const devName = dev => (dev.type === 'touch' ? 'TOUCH' : dev.type === 'pad' ? 'GAMEPAD ' + (dev.index + 1) : dev.scheme === 'A' ? 'WASD KEYS' : 'ARROW KEYS');

  /* ------------------------------------------------------------------ scene */
  const S = {};
  S.enter = function (arg = {}) {
    M.onDone = arg.onDone || null; M.onBack = arg.onBack || null; M.count = -1; M.leaving = false; M.t = 0; M.acts.length = 0;
    RR.FX.clear();
    for (const c of cards) Object.assign(c, makeCard(c.slot));
    // players who already hold a device keep their card
    for (let s = 0; s < 4; s++) { const p = I.players[s]; if (p) join(cards[s], p.devId, true); }
    const q = new URLSearchParams(location.search);
    if (firstEnter && q.get('scene') === 'creator') {
      const n = Math.min(4, +q.get('cards') || 0), devs = ['kbA', 'kbB', 'pad0', 'pad1'];
      for (let i = 0; i < n; i++) if (cards[i].state === 'empty' && I.slotOfDevice(devs[i]) < 0) join(cards[i], devs[i], true);
      const f = cards[+q.get('forge')], r = cards[+q.get('ready')];
      if (q.get('forge') !== null && f && f.state !== 'empty') { openForge(f); f.openT = 1; focusRow(f, (+q.get('row') || 0) % ROWS.length); }
      if (q.get('ready') !== null && r && r.state !== 'empty') ready(r);
    }
    firstEnter = false;
  };
  S.exit = function () { RR.FX.clear(); };
  S.update = function () {
    M.t++;
    while (M.acts.length) M.acts.shift()();
    const anyJoined = cards.some(c => c.state !== 'empty');
    if (!RR.Scenes.wiping && !M.leaving) {
      // hot-join: a free device's join, attack or jump button takes the lowest empty card
      for (const id in I.devices) {
        const d = I.devices[id];
        if (!I.live(d) || I.slotOfDevice(id) >= 0) continue;
        if (I.devPressed(d, 'join') || I.devPressed(d, 'light') || I.devPressed(d, 'jump')) {
          const c = cards.find(k => k.state === 'empty');
          if (c) join(c, id); else sfx(null, 'back');
        }
      }
      if (!anyJoined && I.menu.back && M.onBack) { sfx(null, 'back'); M.onBack(); return; }
    }
    // the mouse wheel scrolls the wardrobe under the pointer; so does a finger swiping over it, a row per notch
    const m = I.mouse;
    if (m.wheel && !M.leaving) for (const c of cards) if (c.state === 'forge' && m.x >= cardX(c) && m.x <= cardX(c) + CW) move(c, Math.sign(m.wheel));
    if (m.down && m.touch && !M.leaving) {
      if (M.dragY === null) M.dragY = m.y;
      const c = cards.find(k => k.state === 'forge' && m.x >= cardX(k) && m.x <= cardX(k) + CW), n = Math.trunc((M.dragY - m.y) / ROW_H);
      if (c && n) { scrollList(c, Math.sign(n)); M.dragY -= Math.sign(n) * ROW_H; }
    } else M.dragY = null;
    for (const c of cards) updateCard(c);
    // every joined card ready: count the party out
    const joined = cards.filter(c => c.state !== 'empty');
    if (!M.leaving) {
      if (joined.length && joined.every(c => c.state === 'ready')) {
        if (M.count < 0) { M.count = COUNT; sfx(null, 'tick', { pitch: 0.7 }); }
        else if (--M.count <= 0) march();
        else if (M.count % BEAT === 0) sfx(null, 'tick', { pitch: 0.7 });
      } else M.count = -1;
    }
    RR.FX.update();
  };
  function updateCard(c) {
    if (c.state === 'empty') return;
    if (c.skip > 0) c.skip--;
    else if (!RR.Scenes.wiping && !M.leaving) { handleInput(c); if (c.state === 'empty') return; }
    const want = c.state === 'forge' ? 1 : 0;
    c.openT += Math.sign(want - c.openT) * Math.min(Math.abs(want - c.openT), 1 / OPEN_T);
    if (c.bgT < 1) c.bgT = Math.min(1, c.bgT + 1 / 14);
    c.flash = Math.max(0, c.flash - 0.05);
    if (c.state === 'ready') c.stampT++;
    if (c.nameT > 0) c.nameT--;
    for (const k in c.bump) if (c.bump[k].t > 0) c.bump[k].t--;
    c.scrollY += (c.scroll * ROW_H - c.scrollY) * 0.3;
    // the portrait knight: looks out of the card, or down at the row being edited
    const p = c.pup, g = geo(c), st = stage(c, g);
    const lookY = c.state === 'forge' ? g.top + (c.row - c.scroll + 0.5) * ROW_H : st.y - 150 * st.z;
    if (p.update(1, { vx: 0, lookX: st.x + 400, lookY })) nextClip(c);
    pose(c); p.stepSoft();
    if (p.anim.name === 'k_idle_' + cls(c)) {
      if (++c.idleT > c.fidgetAt) {
        c.idleT = 0; c.fidgetAt = RR.R(320, 600) | 0;
        c.queue = [c.state === 'ready' && Math.random() < 0.5 ? tauntClip(c) : `k_fidget${1 + ((Math.random() * 3) | 0)}_${cls(c)}`];
        nextClip(c);
      }
    } else c.idleT = 0;
  }
  function march() {
    M.leaving = true;
    const party = cards.filter(c => c.state === 'ready');
    for (const c of party) saveLooks(c);
    const profiles = party.map(c => ({ slot: c.slot, devId: c.devId, arch: arch(c).id, lo: clone(lo(c)) }));
    sfx(null, 'cheer');
    if (M.onDone) M.onDone(profiles);
    else RR.Scenes.go(RR.PlayScene, { profiles }, { cx: RR.W / 2, cy: RR.H / 2 });
  }

  /* ----------------------------------------------------------------- render */
  S.render = function (ctx, alpha) {
    // the loop clears the input's moved flag before drawing, so hover tracking happens here
    const m = I.mouse; M.moved = m.x !== M.mx || m.y !== M.my; M.mx = m.x; M.my = m.y;
    ctx.drawImage(RR.BG.sprite('muster:tent', RR.W, RR.H, paintTent, 0, 0).cv, 0, 0);
    RR.Letter.draw(ctx, 'MUSTER YOUR KNIGHTS', RR.W / 2, 80, 56, { fill: '#efd27a' });
    for (const c of cards) drawCard(ctx, c, alpha);
    for (let l = 0; l < 4; l++) RR.FX.draw(ctx, l, null);
    for (const c of cards) {
      if (!c.peek || !c.pup) continue;
      const pts = c.pup.R.pts;
      RR.Icons.bubble(ctx, pts.headX + 60, pts.headY - 50, ['lock', 'question'], { size: 40, pop: 1 + 0.04 * Math.sin(RR.Time.real * 6) });
    }
    drawFooter(ctx);
  };
  S.onBlur = function () {};

  function drawCard(ctx, c, alpha) {
    const g = geo(c), empty = c.state === 'empty';
    ctx.save();
    if (c.flash > 0) { // the card thumps when a player joins
      const s = 1 + 0.03 * Math.sin(c.flash * Math.PI), cx = g.x + CW / 2, cy = g.y + CH / 2;
      ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
    }
    ctx.drawImage(frameSprite(empty).cv, g.x - 8, g.y - 8);
    if (empty) drawEmpty(ctx, c, g);
    else {
      drawPortrait(ctx, c, g, alpha);
      drawChevrons(ctx, c, g);
      drawName(ctx, c, g);
      if (c.state === 'ready') drawStamp(ctx, c, g);
      drawLower(ctx, c, g);
      drawBadges(ctx, c, g);
      drawPlate(ctx, c, g, `PLAYER ${c.slot + 1}  ·  ${devName(c.dev)}`, false);
    }
    ctx.restore();
  }

  /* the portrait: dye-coloured backdrop, the knight, the lettered name */
  function drawPortrait(ctx, c, g, alpha) {
    const { px, py, ph } = g;
    ctx.save();
    RR.UI.rrect(ctx, px, py, PW, ph, 12); ctx.clip();
    backdrop(ctx, px, py, PW, ph, bgCol(c));
    const st = stage(c, g);
    pose(c, alpha);
    RR.Art.groundShadow(ctx, st.x, st.y, 64 * st.z, 0.4);
    DL.reset(); c.pup.draw(DL, {}); DL.render(ctx, {});
    const k = 1 - g.k, sg = ctx.createLinearGradient(0, py + ph * 0.55, 0, py + ph);
    sg.addColorStop(0, 'rgba(18,12,9,0)'); sg.addColorStop(1, `rgba(18,12,9,${0.62 * k})`);
    ctx.fillStyle = sg; ctx.fillRect(px, py + ph * 0.55, PW, ph * 0.45 + 1);
    if (c.flash > 0) { ctx.fillStyle = `rgba(255,244,214,${0.45 * c.flash})`; ctx.fillRect(px, py, PW, ph); }
    ctx.restore();
    portraitLip(ctx, px, py, PW, ph, GOLD);
  }
  function portraitLip(ctx, x, y, w, h, G) {
    RR.UI.rrect(ctx, x, y, w, h, 12); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    RR.UI.rrect(ctx, x + 5, y + 5, w - 10, h - 10, 8); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,228,160,0.3)'; ctx.stroke();
    // gilt photo corners
    ctx.lineJoin = 'round';
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx - sx * 2, cy - sy * 2); ctx.lineTo(cx + sx * 24, cy - sy * 2); ctx.lineTo(cx - sx * 2, cy + sy * 24); ctx.closePath();
      ctx.fillStyle = G.hi; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + sx * 14, cy + sy * 1); ctx.lineTo(cx + sx * 1, cy + sy * 14); ctx.lineWidth = 2; ctx.strokeStyle = G.line; ctx.stroke();
    }
  }
  function backdrop(ctx, x, y, w, h, col) {
    const base = Col.mix(col, '#1c1410', 0.45), lit = Col.mix(col, '#f0dcb0', 0.2);
    ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
    const cx = x + w / 2, cy = y + Math.min(h * 0.46, 240), rot = M.t * 0.0015;
    // a slow sunburst behind the knight
    ctx.save(); ctx.globalAlpha = 0.13; ctx.fillStyle = lit; ctx.beginPath();
    for (let i = 0; i < 12; i++) { const a0 = rot + i * TAU / 12; ctx.moveTo(cx, cy); ctx.arc(cx, cy, 900, a0, a0 + TAU / 24); ctx.closePath(); }
    ctx.fill(); ctx.restore();
    const rg = ctx.createRadialGradient(cx, cy - 20, 10, cx, cy, 300);
    rg.addColorStop(0, Col.rgba(lit, 0.5)); rg.addColorStop(1, Col.rgba(lit, 0));
    ctx.fillStyle = rg; ctx.fillRect(x, y, w, h);
    // painted texture, then a sooty vignette
    ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.drawImage(clothTex().cv, x, y); ctx.restore();
    const vg = ctx.createRadialGradient(cx, y + h * 0.45, Math.min(w, h) * 0.32, cx, y + h * 0.45, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(14,9,7,0)'); vg.addColorStop(1, 'rgba(14,9,7,0.6)');
    ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
  }
  function chevron(ctx, x, y, dir, s, hot, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s * dir);
    ctx.lineJoin = 'miter'; ctx.lineCap = 'square'; ctx.miterLimit = 6;
    ctx.beginPath(); ctx.moveTo(-50, 14); ctx.lineTo(0, -14); ctx.lineTo(50, 14);
    ctx.lineWidth = 40; ctx.strokeStyle = 'rgba(255,236,190,0.16)'; ctx.stroke();
    ctx.lineWidth = 24; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 13; ctx.strokeStyle = hot ? '#fffbea' : '#efe2c2'; ctx.stroke();
    ctx.restore();
  }
  function drawChevrons(ctx, c, g) {
    const a = (1 - g.k) * (c.state === 'pick' ? 1 : 0);
    if (a <= 0.02) return;
    const cx = g.px + PW / 2;
    for (const [key, dir, y] of [['up', -1, g.py + 48], ['down', 1, g.pb - 52]]) {
      const b = c.bump[key], k = b && b.t > 0 ? Math.sin((b.t / 12) * Math.PI) : 0;
      const hov = !M.leaving && RR.UI.hit(cx - 80, y - 30, 160, 60);
      if (RR.UI.takeClick(hov)) act(() => c.state === 'pick' && flip(c, dir));
      chevron(ctx, cx, y + dir * 9 * k, -dir, 1.3 * (1 + 0.14 * k + (hov ? 0.05 : 0)), hov || k > 0, a);
      const kl = keyLabel(c.dev, key);
      if (kl) { ctx.save(); ctx.globalAlpha = a; chip(ctx, kl, cx + 84, y + (dir < 0 ? 4 : -4), { size: 14 }); ctx.restore(); }
    }
  }
  function drawName(ctx, c, g) {
    const a = 1 - g.k;
    if (a <= 0.02) return;
    const off = c.nameT > 0 ? c.nameDir * 26 * RR.Ease.inCubic(c.nameT / 12) : 0;
    RR.Letter.draw(ctx, arch(c).name.toUpperCase(), g.px + PW / 2, g.pb - 94 + off, 46, { fill: CREAM, alpha: a * (1 - c.nameT / 16) });
  }
  function drawStamp(ctx, c, g) {
    const t = Math.min(1, c.stampT / 14), s = 1.7 - 0.7 * RR.Ease.outBack(t), a = Math.min(1, c.stampT / 5);
    const cx = g.px + PW / 2, cy = g.pb - 196;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.13); ctx.scale(s * 0.9, s * 0.9);
    ctx.globalAlpha = a;
    ctx.beginPath(); ctx.moveTo(-168, -34); ctx.lineTo(168, -34); ctx.lineTo(148, 0); ctx.lineTo(168, 34); ctx.lineTo(-168, 34); ctx.lineTo(-148, 0); ctx.closePath();
    ctx.fillStyle = 'rgba(10,6,4,0.35)'; ctx.save(); ctx.translate(5, 8); ctx.fill(); ctx.restore();
    ctx.fillStyle = Col.mix(pcol(c.slot), '#2a1e17', 0.22); ctx.fill();
    ctx.lineJoin = 'miter'; ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-150, -24); ctx.lineTo(150, -24); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.stroke();
    RR.Letter.draw(ctx, 'READY!', 0, 17, 50, { fill: CREAM, alpha: a });
    ctx.restore();
  }

  /* the lower panel: archetype facts while picking, the wardrobe list while forging */
  function drawLower(ctx, c, g) {
    const x0 = g.x + INSET, w = CW - 2 * INSET, top = g.top, h = g.bottom - top;
    RR.UI.rrect(ctx, x0, top, w, h, 12); ctx.fillStyle = PANEL; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.save();
    RR.UI.rrect(ctx, x0, top, w, h, 12); ctx.clip();
    const sg = ctx.createLinearGradient(0, top, 0, top + 20); sg.addColorStop(0, 'rgba(0,0,0,0.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.fillRect(x0, top, w, 20);
    const infoA = clamp01(1 - g.k / 0.6), listA = clamp01((g.k - 0.4) / 0.6);
    if (infoA > 0) drawInfo(ctx, c, g, x0, w, infoA);
    if (listA > 0) drawList(ctx, c, g, x0, w, listA);
    ctx.restore();
  }
  function diamond(ctx, x, y, r, col) {
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
  }
  function orb(ctx, x, y, k) {
    ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fillStyle = ORB[k]; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - 2.5, y - 2.5, 2.4, 0, TAU); ctx.fillStyle = 'rgba(255,245,220,0.6)'; ctx.fill();
  }
  function drawInfo(ctx, c, g, x0, w, a) {
    const A = arch(c), sw = KA.SWORDS[A.sword], st = A.stats, cx = x0 + w / 2;
    ctx.save(); ctx.globalAlpha = a;
    let y = g.top + 30;
    RR.Text.draw(ctx, `${D.classes[sw.cls].toUpperCase()}  ·  ${sw.name.toUpperCase()}`, cx, y, 17, { align: 'center', fill: '#e2bd6a', ow: 0 });
    y += 30;
    const gw = w / 3;
    [['STR', st.str, STAT_COL.str], ['DEF', st.def, STAT_COL.def], ['AGI', st.agi, STAT_COL.agi]].forEach(([lab, v, col], i) => {
      const gx = x0 + gw * i + 12;
      RR.Text.draw(ctx, lab, gx, y + 5, 14, { fill: TAN, ow: 0 });
      for (let k = 0; k < 5; k++) diamond(ctx, gx + 46 + k * 13.5, y, 6, k < v ? col : '#4a3a2e');
    });
    y += 30;
    const schools = Object.keys(D.schools).filter(k => st[k] > 0);
    const items = schools.map(k => ({ k, t: `${D.schools[k].toUpperCase()} ${st[k]}`, w: 0 }));
    let tot = 0;
    for (const it of items) { it.w = 22 + RR.Text.measure(ctx, it.t, 14); tot += it.w; }
    tot += (items.length - 1) * 22;
    let mx = cx - tot / 2;
    for (const it of items) { orb(ctx, mx + 8, y, it.k); RR.Text.draw(ctx, it.t, mx + 22, y + 5, 14, { fill: TAN, ow: 0 }); mx += it.w + 22; }
    y += 30;
    RR.Text.wrap(ctx, A.blurb, cx, y, w - 40, 14, { align: 'center', fill: DIM, ow: 0, weight: 700, lh: 1.3 });
    // what this card can do now
    const by = g.bottom - 48, bh = 36;
    if (c.state === 'pick') {
      const bw = (w - 32) / 3;
      const btns = [['confirm', 'READY', () => ready(c)], ['forge', 'FORGE', () => openForge(c)], ['back', 'LEAVE', () => leave(c)]];
      btns.forEach(([k, label, fn], i) => {
        if (plaque(ctx, x0 + 8 + i * (bw + 8), by, bw, bh, keyLabel(c.dev, k), label, a > 0.9)) act(() => c.state === 'pick' && fn());
      });
    } else if (c.state === 'ready') {
      if (plaque(ctx, cx - 110, by, 220, bh, keyLabel(c.dev, 'back'), 'STAND DOWN', a > 0.9)) act(() => c.state === 'ready' && unready(c));
    }
    ctx.restore();
  }
  function drawList(ctx, c, g, x0, w, a) {
    const top = g.top + 6, view = VIS * ROW_H;
    ctx.save(); ctx.globalAlpha = a;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, top, w, view); ctx.clip();
    for (let i = 0; i < ROWS.length; i++) {
      const y = top + i * ROW_H - c.scrollY;
      if (y > top + view || y + ROW_H < top) continue;
      drawRow(ctx, c, i, x0, y, w, a > 0.9 && y >= top - 6 && y + ROW_H <= top + view + 6);
    }
    ctx.restore();
    // more above / below
    ctx.fillStyle = GOLD.base;
    if (c.scrollY > 4) { ctx.beginPath(); ctx.moveTo(x0 + w / 2 - 9, top + 9); ctx.lineTo(x0 + w / 2 + 9, top + 9); ctx.lineTo(x0 + w / 2, top + 1); ctx.closePath(); ctx.fill(); }
    if (c.scrollY < (ROWS.length - VIS) * ROW_H - 4) { const yb = top + view; ctx.beginPath(); ctx.moveTo(x0 + w / 2 - 9, yb - 9); ctx.lineTo(x0 + w / 2 + 9, yb - 9); ctx.lineTo(x0 + w / 2, yb - 1); ctx.closePath(); ctx.fill(); }
    // hints
    const hy = g.bottom - 22;
    ctx.strokeStyle = 'rgba(217,163,68,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + 16, hy - 22); ctx.lineTo(x0 + w - 16, hy - 22); ctx.stroke();
    const peekRow = c.peek ? ROWS[c.peek.row] : null;
    if (peekRow && peekRow.lockHint) RR.Text.draw(ctx, peekRow.lockHint.toUpperCase(), x0 + w / 2, hy + 5, 14, { align: 'center', fill: '#e2bd6a', ow: 0 });
    else {
      const d = c.dev;
      if (d.type === 'touch') RR.Text.draw(ctx, 'TAP THE ARROWS TO CHANGE  ·  SWIPE FOR MORE', x0 + w / 2, hy + 5, 13, { align: 'center', fill: TAN, ow: 0 });
      else hintRow(ctx, [[`${keyLabel(d, 'up')}/${keyLabel(d, 'down')}`, 'ROW'], [`${keyLabel(d, 'left')}/${keyLabel(d, 'right')}`, 'CHANGE'], [keyLabel(d, 'forge'), 'DONE']], x0 + w / 2, hy, 13);
    }
    ctx.restore();
  }
  function slide(c, key) { const b = c.bump[key]; if (!b || b.t <= 0) return 0; return (b.dir || 0) * 24 * (1 - RR.Ease.outBack(1 - b.t / 10)); }
  function fitText(ctx, text, x, y, size, maxW, o) {
    let s = size;
    while (s > 11 && RR.Text.measure(ctx, text, s) > maxW) s -= 1;
    RR.Text.draw(ctx, text, x, y, s, o);
    return s;
  }
  const EM_M = RR.Mat.make();
  function emblemChip(ctx, c, x, y, id) {
    ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fillStyle = lo(c).dyes.secondary; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    RR.Mat.set(EM_M, 1, 0, 0, 1, 0, 0);
    RR.Art.emblem(ctx, EM_M, id, x, y, 16, lo(c).dyes.trim, null);
  }
  function arrowBtn(ctx, x, y, dir, on, off, live) {
    const hov = live && !off && RR.UI.hit(x - 16, y - 17, 32, 34);
    const clicked = RR.UI.takeClick(hov);
    const r = on || hov ? 8.5 : 7, nud = on && !off ? Math.sin(RR.Time.real * 7) * 1.8 * dir : 0;
    ctx.save(); ctx.translate(x + nud, y);
    ctx.beginPath(); ctx.moveTo(dir * r, 0); ctx.lineTo(-dir * r * 0.75, -r); ctx.lineTo(-dir * r * 0.75, r); ctx.closePath();
    ctx.fillStyle = off ? '#5a4a3c' : hov ? '#ffe9a6' : on ? GOLD.hi : '#8c6d45'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
    return clicked;
  }
  function drawRow(ctx, c, i, x0, y, w, live) {
    const row = ROWS[i], on = c.row === i && c.state === 'forge', cy = y + ROW_H / 2;
    live = live && c.state === 'forge' && !M.leaving;
    if (live && M.moved && !I.mouse.touch && RR.UI.hit(x0, y, w, ROW_H)) act(() => c.state === 'forge' && focusRow(c, i)); // a finger focuses by tapping
    if (on) {
      RR.UI.rrect(ctx, x0 + 6, y + 3, w - 12, ROW_H - 6, 8); ctx.fillStyle = '#4b3727'; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = GOLD.base; ctx.stroke();
      const px = x0 + 13 + Math.sin(RR.Time.real * 8) * 2;
      ctx.beginPath(); ctx.moveTo(px + 9, cy); ctx.lineTo(px, cy - 7); ctx.lineTo(px, cy + 7); ctx.closePath();
      ctx.fillStyle = GOLD.hi; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    }
    if (row.kind === 'act') {
      const label = row.label.toUpperCase(), size = 18, tw = RR.Text.measure(ctx, label, size), sl = slide(c, 'r' + i);
      const lx = x0 + w / 2 + 16 + sl;
      RR.Icons.draw(ctx, row.icon, lx - tw / 2 - 20, cy, 26);
      RR.Text.draw(ctx, label, lx, cy + 6, size, { align: 'center', fill: row.key === 'done' ? '#a8d27a' : CREAM, ow: on ? 3 : 0 });
      if (live && RR.UI.takeClick(RR.UI.hit(x0, y, w, ROW_H))) act(() => { if (c.state === 'forge') { focusRow(c, i); activate(c); } });
      return;
    }
    const sub = row.sub ? row.sub(c) : '';
    RR.Text.draw(ctx, row.label.toUpperCase(), x0 + 28, cy + (sub ? 0 : 5), 14, { fill: on ? CREAM : TAN, ow: 0 });
    if (sub) RR.Text.draw(ctx, sub, x0 + 28, cy + 14, 11, { fill: DIM, ow: 0, weight: 700 });
    const ax0 = x0 + 140, ax1 = x0 + w - 18, vx = (ax0 + ax1) / 2, maxW = ax1 - ax0 - 34;
    const off = row.off ? row.off(c) : '';
    if (arrowBtn(ctx, ax0, cy, -1, on, !!off, live)) act(() => { if (c.state === 'forge') { focusRow(c, i); change(c, -1); } });
    if (arrowBtn(ctx, ax1, cy, 1, on, !!off, live)) act(() => { if (c.state === 'forge') { focusRow(c, i); change(c, 1); } });
    if (live && RR.UI.takeClick(RR.UI.hit(x0, y, w, ROW_H))) act(() => c.state === 'forge' && focusRow(c, i));
    if (off) { RR.Text.draw(ctx, off.toUpperCase(), vx, cy + 5, 13, { align: 'center', fill: '#6f5c48', ow: 0 }); return; }
    const id = c.peek && c.peek.row === i ? c.peek.id : row.get(c), x = vx + slide(c, 'r' + i);
    const style = { align: 'center', fill: on ? CREAM : '#d9c7a3', ow: on ? 3 : 0 };
    if (row.locked && row.locked(id)) { RR.Icons.draw(ctx, 'lock', x - 26, cy - 1, 24); RR.Text.draw(ctx, '???', x + 12, cy + 6, 17, style); return; }
    const name = row.name(id);
    if (row.kind === 'dye' || row.key === 'emblem') {
      const s = Math.min(16, 16 * (maxW - 30) / Math.max(1, RR.Text.measure(ctx, name, 16)));
      const tw = RR.Text.measure(ctx, name, s), left = x - (tw + 30) / 2;
      if (row.kind === 'dye') {
        ctx.beginPath(); ctx.arc(left + 10, cy, 10, 0, TAU); ctx.fillStyle = id; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
        ctx.beginPath(); ctx.arc(left + 7, cy - 3, 3, 0, TAU); ctx.fillStyle = 'rgba(255,250,235,0.45)'; ctx.fill();
      } else emblemChip(ctx, c, left + 10, cy, id);
      RR.Text.draw(ctx, name, left + 30, cy + 6, s, Object.assign({}, style, { align: 'left' }));
      return;
    }
    fitText(ctx, name, x, cy + 6, 16, maxW, style);
  }

  /* chips, plaques, hint rows */
  function chipW(ctx, label, size) { return Math.max(size + 10, RR.Text.measure(ctx, label, size) + 14); }
  function chip(ctx, label, x, y, o = {}) { // x = left edge, y = centre; returns the width
    const size = o.size || 14, h = size + 10, w = chipW(ctx, label, size);
    RR.UI.rrect(ctx, x, y - h / 2, w, h, 5); ctx.fillStyle = o.fill || '#e9dcc0'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = 'rgba(60,40,20,0.22)'; ctx.fillRect(x + 3, y + h / 2 - 5, w - 6, 3);
    RR.Text.draw(ctx, label, x + w / 2, y + size * 0.36, size, { align: 'center', fill: INK, ow: 0 });
    return w;
  }
  function hintRow(ctx, items, cx, y, size) {
    let total = 0;
    const parts = items.map(([k, t]) => { const kw = chipW(ctx, k, size), tw = RR.Text.measure(ctx, t, size); total += kw + 6 + tw; return { k, t, kw, tw }; });
    total += (items.length - 1) * 14;
    let x = cx - total / 2;
    for (const p of parts) {
      chip(ctx, p.k, x, y, { size }); x += p.kw + 6;
      RR.Text.draw(ctx, p.t, x, y + size * 0.36, size, { fill: TAN, ow: 0 }); x += p.tw + 14;
    }
  }
  function plaque(ctx, x, y, w, h, key, label, live) {
    const hov = live && !M.leaving && RR.UI.hit(x, y, w, h), clicked = RR.UI.takeClick(hov);
    RR.UI.rrect(ctx, x, y, w, h, 9);
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, hov ? '#ffe7a6' : GOLD.hi); gr.addColorStop(1, hov ? GOLD.base : GOLD.mid);
    ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
    const size = 15, kw = key ? chipW(ctx, key, 13) + 7 : 0, lw = RR.Text.measure(ctx, label, size), tot = kw + lw, lx = x + w / 2 - tot / 2;
    if (key) chip(ctx, key, lx, y + h / 2, { size: 13, fill: '#fff4dc' });
    RR.Text.draw(ctx, label, lx + kw, y + h / 2 + 5.5, size, { fill: INK, ow: 0 });
    return clicked;
  }

  /* badges on the strip under the portrait: device + player tag, the red X, the level */
  function deviceIcon(ctx, dev, x, y, dim) {
    ctx.save(); ctx.translate(x, y);
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.fillStyle = dim ? '#8a8379' : '#e9dcc0'; ctx.lineJoin = 'round';
    if (dev && dev.type === 'touch') { // a phone on its side
      RR.UI.rrect(ctx, -23, -14, 46, 28, 7); ctx.fill(); ctx.stroke();
      RR.UI.rrect(ctx, -16, -8.5, 30, 17, 2.5); ctx.fillStyle = INK; ctx.fill();
      ctx.fillStyle = 'rgba(233,220,192,0.55)'; ctx.fillRect(-12, -5, 7, 3);
      ctx.beginPath(); ctx.arc(18.5, 0, 2.4, 0, TAU); ctx.fillStyle = INK; ctx.fill();
    } else if (!dev || dev.type === 'kb') {
      RR.UI.rrect(ctx, -22, -13, 44, 26, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) ctx.fillRect(-17 + k * 7.4, -8 + r * 7, 4.5, 4);
      ctx.fillRect(-11, 6, 22, 3.5);
    } else {
      ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(14, -10); ctx.quadraticCurveTo(26, -10, 25, 6); ctx.quadraticCurveTo(24, 14, 16, 12);
      ctx.lineTo(9, 5); ctx.lineTo(-9, 5); ctx.lineTo(-16, 12); ctx.quadraticCurveTo(-24, 14, -25, 6); ctx.quadraticCurveTo(-26, -10, -14, -10); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.fillRect(-18, -2.5, 10, 3); ctx.fillRect(-14.5, -6, 3, 10);
      for (const [bx, by] of [[13, -5], [17, -1], [13, 3], [9, -1]]) { ctx.beginPath(); ctx.arc(bx, by, 1.9, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
  function redX(ctx, x, y, hov, dim) {
    ctx.save(); ctx.translate(x, y); if (hov) ctx.scale(1.08, 1.08);
    ctx.beginPath(); ctx.arc(0, 0, 31, 0, TAU); ctx.fillStyle = dim ? '#777066' : '#ece2cf'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 23, 0, TAU);
    const rg = ctx.createRadialGradient(-6, -8, 2, 0, 0, 24);
    rg.addColorStop(0, dim ? '#6a645b' : hov ? '#e2493c' : '#c9372f'); rg.addColorStop(1, dim ? '#4a4540' : '#7e1d17');
    ctx.fillStyle = rg; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    if (!dim) {
      ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, 9); ctx.moveTo(9, -9); ctx.lineTo(-9, 9);
      ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 5.5; ctx.strokeStyle = '#fbf3e2'; ctx.stroke();
    }
    ctx.restore();
  }
  function levelBadge(ctx, x, y, lv, col, dim) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, TAU); ctx.fillStyle = dim ? '#6e675e' : col; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fillStyle = dim ? '#3a3631' : PANEL; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    if (!dim) {
      RR.Text.draw(ctx, 'LV', 0, -5, 10, { align: 'center', fill: TAN, ow: 0 });
      RR.Letter.draw(ctx, String(lv), 0, 13, 19, { fill: CREAM, shadow: false });
    }
    ctx.restore();
  }
  function drawBadges(ctx, c, g) {
    const cx = g.x + CW / 2, y = g.pb + 2, by = g.pb + 22;
    deviceIcon(ctx, c.dev, g.x + 62, by);
    RR.Letter.draw(ctx, 'P' + (c.slot + 1), g.x + 122, by + 11, 30, { fill: pcol(c.slot) });
    const hov = !M.leaving && RR.UI.hit(cx - 31, y - 31, 62, 62);
    if (RR.UI.takeClick(hov)) act(() => c.state !== 'empty' && leave(c));
    redX(ctx, cx, y, hov, false);
    levelBadge(ctx, g.x + CW - 64, by, c.level, pcol(c.slot), false);
  }
  function drawPlate(ctx, c, g, text, dim) {
    const x = g.x + INSET, y = g.y + PLATE_Y, w = CW - 2 * INSET, G = dim ? DIMG : GOLD;
    RR.UI.rrect(ctx, x, y, w, PLATE_H, 8); ctx.fillStyle = G.lo; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
    RR.UI.rrect(ctx, x + 5, y + 5, w - 10, PLATE_H - 10, 5); ctx.lineWidth = 1.5; ctx.strokeStyle = Col.rgba(G.hi, 0.45); ctx.stroke();
    fitText(ctx, text, x + w / 2, y + PLATE_H / 2 + 6, 17, w - 30, { align: 'center', fill: dim ? '#c9c0b0' : CREAM, ow: 2.5 });
  }

  /* a fingertip with a ripple running out of it */
  function tapMark(ctx, x, y, a) {
    const u = (RR.Time.real * 0.9) % 1;
    ctx.save(); ctx.globalAlpha = a;
    ctx.beginPath(); ctx.arc(x, y, 20 + 30 * u, 0, TAU); ctx.lineWidth = 5; ctx.strokeStyle = `rgba(232,220,196,${(1 - u) * 0.8})`; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.fillStyle = '#e8dcc4'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }
  /* an empty card: a dark slot with a knight's silhouette and how to join */
  function drawEmpty(ctx, c, g) {
    const { px, py, ph } = g, first = cards.find(k => k.state === 'empty') === c;
    const hov = !M.leaving && RR.UI.hit(g.x, g.y, CW, CH);
    if (RR.UI.takeClick(hov)) {
      const byTouch = I.mouse.touch; // a finger joins as the touch device, a mouse as a free keyboard
      act(() => {
        if (c.state !== 'empty') return;
        const free = byTouch ? (I.slotOfDevice('touch') < 0 ? 'touch' : null) : ['kbA', 'kbB'].find(id => I.slotOfDevice(id) < 0);
        if (free) join(c, free); else sfx(c, 'back');
      });
    }
    ctx.save();
    RR.UI.rrect(ctx, px, py, PW, ph, 12); ctx.clip();
    ctx.fillStyle = hov ? '#3b3632' : '#322e2a'; ctx.fillRect(px, py, PW, ph);
    ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.drawImage(clothTex().cv, px, py); ctx.restore();
    ctx.globalAlpha = 0.5; ctx.drawImage(silSprite().cv, px, py); ctx.globalAlpha = 1;
    const vg = ctx.createRadialGradient(px + PW / 2, py + ph * 0.45, 120, px + PW / 2, py + ph * 0.45, 420);
    vg.addColorStop(0, 'rgba(10,8,6,0)'); vg.addColorStop(1, 'rgba(10,8,6,0.55)');
    ctx.fillStyle = vg; ctx.fillRect(px, py, PW, ph);
    ctx.restore();
    portraitLip(ctx, px, py, PW, ph, DIMG);
    // how to join
    const a = first ? 0.78 + 0.22 * Math.sin(RR.Time.real * 3.2) : 0.6, cx = px + PW / 2;
    const tapJoin = RR.Touch.coarse && I.slotOfDevice('touch') < 0; // a phone or tablet: the card itself is the button
    let y = py + 150;
    RR.Letter.draw(ctx, tapJoin ? 'TAP HERE' : 'PRESS', cx, y, 40, { fill: '#e8dcc4', alpha: a });
    y += 34;
    if (tapJoin) { tapMark(ctx, cx, y + 56, a); y += 64; }
    const rows = tapJoin ? [] : [['kbA', 'WASD KEYS'], ['kbB', 'ARROW KEYS'], ['pad', 'GAMEPAD']].filter(([id]) => id === 'pad' || I.slotOfDevice(id) < 0);
    ctx.save(); ctx.globalAlpha = a;
    for (const [id, name] of rows) {
      y += 40;
      const k = id === 'pad' ? 'START' : keyLabel(I.devices[id], 'join');
      const kw = chipW(ctx, k, 15), tw = RR.Text.measure(ctx, name, 15), x = cx - (kw + 10 + tw) / 2;
      chip(ctx, k, x, y, { size: 15 });
      RR.Text.draw(ctx, name, x + kw + 10, y + 5.5, 15, { fill: '#cfc4b0', ow: 2.5 });
    }
    ctx.restore();
    RR.Letter.draw(ctx, 'TO JOIN', cx, y + 76, 40, { fill: '#e8dcc4', alpha: a });
    // the dim lower half
    const x0 = g.x + INSET, w = CW - 2 * INSET;
    RR.UI.rrect(ctx, x0, g.top, w, g.bottom - g.top, 12); ctx.fillStyle = '#262220'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    const my = g.top + (g.bottom - g.top) / 2;
    wantedShield(ctx, x0 + w / 2, my - 18);
    RR.Text.draw(ctx, 'A KNIGHT IS WANTED', x0 + w / 2, my + 64, 16, { align: 'center', fill: '#6f675d', ow: 0 });
    deviceIcon(ctx, tapJoin ? I.devices.touch : null, g.x + 62, g.pb + 22, true);
    redX(ctx, g.x + CW / 2, g.pb + 2, false, true);
    levelBadge(ctx, g.x + CW - 64, g.pb + 22, 1, null, true);
    drawPlate(ctx, c, g, 'OPEN SLOT', true);
  }

  /** a faint heater shield with crossed swords: the empty card's watermark */
  function wantedShield(ctx, x, y) {
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const sgn of [-1, 1]) {
      ctx.save(); ctx.rotate(sgn * 0.7);
      ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(0, 44); ctx.lineWidth = 11; ctx.strokeStyle = '#1a1614'; ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = '#3d3732'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-16, 30); ctx.lineTo(16, 30); ctx.lineWidth = 10; ctx.strokeStyle = '#1a1614'; ctx.stroke();
      ctx.lineWidth = 4.5; ctx.strokeStyle = '#3d3732'; ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath(); ctx.moveTo(-34, -36); ctx.lineTo(34, -36); ctx.lineTo(32, 4); ctx.quadraticCurveTo(26, 30, 0, 44); ctx.quadraticCurveTo(-26, 30, -32, 4); ctx.closePath();
    ctx.fillStyle = '#332e2a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1a1614'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 36); ctx.moveTo(-28, -8); ctx.lineTo(28, -8); ctx.lineWidth = 3; ctx.strokeStyle = '#2a2522'; ctx.stroke();
    ctx.restore();
  }

  function drawFooter(ctx) {
    const y = CY + CH + 40;
    if (M.count > 0 || M.leaving) {
      const n = M.leaving ? 0 : Math.ceil(M.count / BEAT), k = M.leaving ? 1 : 1 - (M.count % BEAT) / BEAT;
      const txt = n > 0 ? `MARCHING OUT IN ${n}` : 'TO ARMS!';
      RR.Letter.draw(ctx, txt, RR.W / 2, y + 12, 44 * (1 + 0.12 * Math.max(0, 1 - k * 4)), { fill: '#efd27a' });
      return;
    }
    const joined = cards.filter(c => c.state !== 'empty').length, tap = RR.Touch.coarse;
    let txt = joined ? (tap ? 'TAP READY TO MARCH OUT  ·  FORGE CHANGES YOUR GEAR' : 'READY EVERY KNIGHT TO MARCH OUT  ·  MORE PLAYERS CAN JOIN AT ANY TIME')
      : (tap ? 'TAP A CARD TO JOIN THE MUSTER' : 'UP TO FOUR KNIGHTS  ·  EACH PLAYER PRESSES THEIR OWN JOIN BUTTON');
    let fill = '#bfae90';
    // inside a frame on another page, keys reach the game only once it has been clicked
    if (!tap && !document.hasFocus()) { txt = 'CLICK THE GAME FIRST SO IT CAN HEAR YOUR KEYS'; fill = '#efd27a'; }
    RR.Text.draw(ctx, txt, RR.W / 2, y + 4, 19, { align: 'center', fill, ow: 3 });
  }

  /* --------------------------------------------------------- cached art */
  function frameSprite(dim) {
    return RR.BG.sprite(dim ? 'muster:frameDim' : 'muster:frame', CW + 16, CH + 26, (c, w, h, rng) => paintFrame(c, rng, dim ? DIMG : GOLD), 0, 0);
  }
  function paintFrame(c, rng, G) {
    c.translate(8, 8);
    c.fillStyle = 'rgba(10,6,4,0.5)'; RR.UI.rrect(c, 5, 11, CW, CH, 20); c.fill();
    const grd = c.createLinearGradient(0, 0, 0, CH);
    grd.addColorStop(0, G.hi); grd.addColorStop(0.16, G.base); grd.addColorStop(0.72, G.mid); grd.addColorStop(1, G.lo);
    RR.UI.rrect(c, 0, 0, CW, CH, 20); c.fillStyle = grd; c.fill();
    // wear: tarnish blotches and scratches in the gilt
    c.save(); RR.UI.rrect(c, 0, 0, CW, CH, 20); c.clip();
    for (let i = 0; i < 12; i++) {
      const x = rng.range(0, CW), y = rng.range(0, CH), r = rng.range(24, 70), gg = c.createRadialGradient(x, y, 0, x, y, r);
      gg.addColorStop(0, Col.rgba(G.line, 0.2)); gg.addColorStop(1, Col.rgba(G.line, 0));
      c.fillStyle = gg; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      const x = rng.range(0, CW), y = rng.range(0, CH), l = rng.range(6, 24), a = rng.range(-0.7, 0.7);
      c.strokeStyle = Col.rgba(G.line, rng.range(0.2, 0.4)); c.lineWidth = rng.range(1, 2);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    c.restore();
    // bevel: lit top-left, shaded bottom-right
    c.lineWidth = 3; c.lineJoin = 'round';
    c.strokeStyle = Col.rgba(G.hi, 0.85);
    c.beginPath(); c.moveTo(8, CH - 30); c.lineTo(8, 28); c.quadraticCurveTo(8, 8, 28, 8); c.lineTo(CW - 30, 8); c.stroke();
    c.strokeStyle = Col.rgba(G.line, 0.6);
    c.beginPath(); c.moveTo(CW - 8, 30); c.lineTo(CW - 8, CH - 28); c.quadraticCurveTo(CW - 8, CH - 8, CW - 28, CH - 8); c.lineTo(30, CH - 8); c.stroke();
    // an engraved groove just inside the edge
    RR.UI.rrect(c, 10, 10, CW - 20, CH - 20, 14); c.lineWidth = 2.5; c.strokeStyle = Col.rgba(G.line, 0.6); c.stroke();
    RR.UI.rrect(c, 11.5, 11.5, CW - 20, CH - 20, 14); c.lineWidth = 1.2; c.strokeStyle = Col.rgba(G.hi, 0.55); c.stroke();
    RR.UI.rrect(c, 0, 0, CW, CH, 20); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
  }
  /** soft-light brush texture laid over the portrait colour */
  const clothTex = () => RR.BG.sprite('muster:cloth', PW, PH_PICK, (c, w, h, rng) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
    c.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const x = rng.range(-30, w), y = rng.range(0, h), l = rng.range(30, 130), a = rng.range(-0.4, 0.4) - 0.9;
      const v = rng.chance(0.5) ? rng.int(50, 100) : rng.int(150, 200);
      c.strokeStyle = `rgba(${v},${v},${v},${rng.range(0.25, 0.6).toFixed(2)})`; c.lineWidth = rng.range(4, 14);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
  }, 0, 0);
  /** a squire's silhouette for empty cards */
  const silSprite = () => RR.BG.sprite('muster:sil', PW, PH_PICK, (c, w, h) => {
    const pup = KA.puppet(defaultLook(D.archetypes[0]));
    pup.play('k_idle_broad', { blend: 0 }); pup.evaluate(0); pup.solve(w / 2 - 22, h + 72, 1, 2.05);
    DL.reset(); pup.draw(DL, {}); DL.render(c, {});
    c.globalCompositeOperation = 'source-in'; c.fillStyle = '#17110e'; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
  }, 0, 0);
  /** the muster tent: sooty canvas panels, patches, a dirt floor */
  function paintTent(c, W, H, rng) {
    const N = 9, sw = W / N;
    for (let i = 0; i < N; i++) {
      const x0 = i * sw, base = i % 2 ? '#3a2f27' : '#332921', t = RR.BG.tones(base);
      c.fillStyle = base; c.fillRect(x0, 0, sw + 1, H);
      c.fillStyle = t.shadow; c.globalAlpha = 0.55; c.beginPath(); c.moveTo(x0 + sw * 0.62, 0);
      c.bezierCurveTo(x0 + sw * 0.75, H * 0.35, x0 + sw * 0.55, H * 0.7, x0 + sw * 0.68, H); c.lineTo(x0 + sw, H); c.lineTo(x0 + sw, 0); c.closePath(); c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = '#1a130f'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0 + sw, 0); c.lineTo(x0 + sw, H); c.stroke();
      c.strokeStyle = 'rgba(200,170,120,0.16)'; c.lineWidth = 2; c.setLineDash([7, 9]);
      c.beginPath(); c.moveTo(x0 + sw - 8, 0); c.lineTo(x0 + sw - 8, H); c.stroke(); c.setLineDash([]);
    }
    for (let i = 0; i < 8; i++) { // patches
      const x = rng.range(0, W), y = rng.range(60, H - 120), w = rng.range(50, 110), h = rng.range(40, 90);
      c.save(); c.translate(x, y); c.rotate(rng.range(-0.15, 0.15));
      c.fillStyle = rng.chance(0.5) ? '#4a3b2e' : '#2c231c'; c.fillRect(-w / 2, -h / 2, w, h);
      c.strokeStyle = 'rgba(210,180,130,0.22)'; c.lineWidth = 2; c.setLineDash([5, 6]); c.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10); c.setLineDash([]);
      c.restore();
    }
    // dirt floor under the cards
    const fy = H - 70, fg = c.createLinearGradient(0, fy, 0, H);
    fg.addColorStop(0, '#2b211a'); fg.addColorStop(1, '#1d1611');
    c.fillStyle = fg; c.fillRect(0, fy, W, 70);
    c.strokeStyle = '#120d0a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, fy); c.lineTo(W, fy); c.stroke();
    // warm light from the lantern overhead, soot in the corners
    const lg = c.createRadialGradient(W / 2, -80, 60, W / 2, -80, 1100);
    lg.addColorStop(0, 'rgba(255,190,110,0.22)'); lg.addColorStop(1, 'rgba(255,190,110,0)');
    c.fillStyle = lg; c.fillRect(0, 0, W, H);
    const vg = c.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.45, W * 0.75);
    vg.addColorStop(0, 'rgba(8,5,4,0)'); vg.addColorStop(1, 'rgba(8,5,4,0.7)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
  }

  return S;
})();
