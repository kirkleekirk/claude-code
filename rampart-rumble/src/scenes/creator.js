/* Rampart Rumble — Knight Creator (brief §6.1).
   Forge a knight on a lantern-lit wardrobe-tent stage: archetype (sword class + starting
   stats), helmet, armour, shield, cape, plume, three dyes, emblem, eyes, build and taunt,
   plus Randomize and Done. The preview reacts to every change (gear poofs, paint splashes,
   a class combo, the chosen taunt), looks at the row you are on, and fidgets when idle.
   Keyboard / pad through RR.Input.menu; the mouse works on every control.
   enter({ slot, profile, onDone(profile), onBack }) — profile = { arch, lo }, where lo is a
   KnightArt loadout that also carries lo.taunt. Without onDone, Done starts the hamlet. */
'use strict';

RR.CreatorScene = (function () {
  const D = RR.DATA.creator, INK = RR.INK, KA = RR.KnightArt, KN = RR.KnightAnims;
  const STAGE = { x: 590, y: 950, zoom: 2 };
  const PX = 1044, PY = 28, PW = 846, PH = 1022;    // option panel
  const RX = PX + 34, RW = PW - 68;                  // row boxes
  const ARCH_Y = PY + 30, ARCH_H = 206;              // archetype block
  const ROW_Y0 = 312, ROW_H = 50;                    // first value row centre, pitch
  const VX0 = PX + 300, VX1 = PX + PW - 40;          // value column arrows
  const BTN_Y = 904, BTN_W = 360, BTN_H = 84;
  const FLOOR = 858, LANTERN = { x: 962, y: 206 };
  const DL = RR.Pen.List(160);
  const clone = o => JSON.parse(JSON.stringify(o));
  const pick = a => a[(Math.random() * a.length) | 0];
  const sfx = (n, o) => RR.Audio.sfx(n, Object.assign({ x: STAGE.x }, o));
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

  const C = {
    slot: 0, arch: 0, lo: null, pup: null, row: 0, touched: false, peek: null,
    queue: [], idleT: 0, fidgetAt: 420, done: 0, doneAt: 0, left: false,
    onDone: null, onBack: null, bump: {}, motes: [], t: 0, sign: RR.Spring.make(0),
  };
  const arch = () => D.archetypes[C.arch];
  const cls = () => KA.SWORDS[C.lo.sword].cls;
  const helmetLocked = id => id === 'clucker' && !RR.Unlocks.has(D.secret.clucker.flag);

  /* ------------------------------------------------------------------ rows */
  function listRow(key, label, ids, name, part, o) {
    return Object.assign({ key, label, part, kind: 'list', ids: () => ids, get: () => C.lo[key], put: v => { C.lo[key] = v; }, name }, o);
  }
  function dyeRow(key, label) {
    const cols = D.dyes.map(d => d.col);
    return {
      key, label, part: 'dye', kind: 'dye', ids: () => cols, get: () => C.lo.dyes[key], put: v => { C.lo.dyes[key] = v; },
      name: col => (D.dyes.find(d => d.col === col) || { name: 'Custom' }).name,
      sub: col => (D.dyes.find(d => d.col === col) || { name: 'Custom' }).name,
    };
  }
  const byId = (list, id) => list.find(x => x.id === id);
  const ROWS = [
    listRow('helmet', 'Helmet', D.helmets, id => KA.HELMETS[id].name, 'head',
      { locked: helmetLocked, lockHint: D.secret.clucker.hint }),
    listRow('armor', 'Armour', D.armors, id => KA.ARMORS[id].name, 'torso', { sub: id => D.weights[KA.ARMORS[id].weight] }),
    listRow('shield', 'Shield', D.shields, id => KA.SHIELDS[id].name, 'shield'),
    listRow('cape', 'Cape', D.capes, id => (id === 'none' ? 'No Cape' : KA.CAPES[id].name), 'torso'),
    listRow('plume', 'Plume', D.plumes, id => (id === 'none' ? 'No Plume' : KA.PLUMES[id].name), 'head',
      { off: () => (KA.HELMETS[C.lo.helmet].plume ? '' : 'This helmet has no plume socket') }),
    dyeRow('primary', 'Main Dye'), dyeRow('secondary', 'Second Dye'), dyeRow('trim', 'Trim Dye'),
    listRow('emblem', 'Emblem', Object.keys(D.emblems), id => D.emblems[id], 'shield'),
    listRow('eyes', 'Eyes', D.eyes.map(e => e.id), id => byId(D.eyes, id).name, 'eyes'),
    listRow('build', 'Build', D.builds.map(b => b.id), id => byId(D.builds, id).name, 'body'),
    listRow('taunt', 'Taunt', KN.TAUNTS.map(t => t.id), id => byId(KN.TAUNTS, id).name, 'taunt'),
  ];
  const NROW = ROWS.length, R_RAND = NROW + 1, R_DONE = NROW + 2, NAV = NROW + 3;
  const rowY = r => (r === 0 ? ARCH_Y + ARCH_H / 2 : r <= NROW ? ROW_Y0 + (r - 1) * ROW_H : BTN_Y + BTN_H / 2);

  /* ------------------------------------------------------------- preview */
  function pose(a = 0) { C.pup.evaluate(a); C.pup.solve(STAGE.x, STAGE.y, 1, STAGE.zoom); }
  function nextClip() {
    if (C.queue.length) C.pup.play(C.queue.shift(), { blend: 3 });
    else C.pup.play('k_idle_' + cls(), { blend: 8 });
  }
  function onEvent(type, arg) {
    RR.KnightFX.event(type, arg, { pup: C.pup, s: STAGE.zoom, floor: STAGE.y, pan: STAGE.x, cam: null });
  }
  function restyle() { KA.reskin(C.pup, C.lo); pose(); }

  /** the preview's reaction to a change, by body part */
  function react(part, row) {
    const p = C.pup, R = p.R, pts = R.pts, s = STAGE.zoom, X = RR.FX.X;
    C.idleT = 0;
    switch (part) {
      case 'head':
        X.puff(pts.headX, pts.headY - 10 * s, 62 * s, '#fffaf0', 9); p.landed(8); p.look.y = -1;
        sfx('pop'); break;
      case 'torso':
        X.puff(pts.chestX, pts.chestY, 70 * s, '#fffaf0', 10); p.landed(10); sfx('pop', { pitch: 0.85 });
        if (KA.ARMORS[C.lo.armor].weight === 'heavy') sfx('stepMetal');
        break;
      case 'shield': {
        const m = R.M.shield;
        X.puff(m[4], m[5], 52 * s, '#fffaf0', 8); X.twinkle(m[4], m[5] - 20 * s); sfx('pop', { pitch: 1.15 }); break;
      }
      case 'dye': {
        const col = row.get();
        X.spark(pts.chestX, pts.chestY, 16, col, 10 * s); X.puff(pts.chestX, pts.chestY, 44 * s, col, 6);
        sfx('pop', { pitch: 1.3 }); break;
      }
      case 'eyes': p.blinkF = 0; X.twinkle(pts.headX + 28 * s, pts.headY); sfx('pop', { pitch: 1.6 }); break;
      case 'body':
        X.puff(STAGE.x, STAGE.y - 90 * s, 100 * s, '#fffaf0', 12); p.landed(16); sfx('pop', { pitch: 0.7 }); break;
      case 'taunt': C.queue = [byId(KN.TAUNTS, C.lo.taunt).clip]; nextClip(); break;
      case 'peek': p.setExpr(9, 40); X.note(pts.headX + 40 * s, pts.headY - 80 * s, 'question', 50); break;
    }
  }

  /* --------------------------------------------------------------- actions */
  function bumpRow(r, dir) { C.bump[r] = { t: 10, dir }; }
  function setArch(i) {
    C.arch = i; const a = arch();
    C.lo.sword = a.sword;
    if (!C.touched) Object.assign(C.lo, clone(a.look)); // presets dress you until you dress yourself
    restyle();
    C.queue = ['k_light1_' + cls(), 'k_light2_' + cls()]; nextClip();
    RR.FX.X.twinkle(C.pup.R.pts.tipX, C.pup.R.pts.tipY); sfx('shing');
  }
  function setValue(row, r, id, dir) {
    bumpRow(r, dir);
    if (row.locked && row.locked(id)) { C.peek = { row: r, id }; sfx('tick'); react('peek'); return; }
    C.peek = null;
    if (row.get() === id) return;
    row.put(id); C.touched = true;
    if (row.part !== 'taunt') restyle();
    react(row.part, row);
  }
  function change(dir) {
    if (C.row === 0) { bumpRow(0, dir); setArch((C.arch + dir + D.archetypes.length) % D.archetypes.length); return; }
    if (C.row > NROW) { const r = dir < 0 ? R_RAND : R_DONE; if (r !== C.row) { C.row = r; sfx('tick'); } return; }
    const row = ROWS[C.row - 1];
    if (row.off && row.off()) { bumpRow(C.row, dir); sfx('back'); return; }
    const ids = row.ids();
    const cur = C.peek && C.peek.row === C.row ? C.peek.id : row.get();
    const i = (Math.max(0, ids.indexOf(cur)) + dir + ids.length) % ids.length;
    setValue(row, C.row, ids[i], dir);
  }
  function focus(r) { if (C.row !== r) { C.row = r; C.peek = null; } }
  function move(d) { focus((C.row + d + NAV) % NAV); sfx('tick'); }
  function randomize() {
    const dy = shuffle(D.dyes.map(d => d.col));
    Object.assign(C.lo, {
      helmet: pick(D.helmets.filter(h => !helmetLocked(h))), armor: pick(D.armors), shield: pick(D.shields),
      cape: pick(D.capes), plume: pick(D.plumes), dyes: { primary: dy[0], secondary: dy[1], trim: dy[2] },
      emblem: pick(Object.keys(D.emblems)), eyes: pick(D.eyes).id, build: pick(D.builds).id,
    });
    C.touched = true; C.peek = null;
    restyle();
    const s = STAGE.zoom, X = RR.FX.X;
    for (const k of [0.15, 0.5, 0.85]) X.puff(STAGE.x + RR.R(-20, 20), STAGE.y - 230 * s * k, 120 * s, '#fffaf0', 10);
    for (let i = 0; i < 5; i++) X.twinkle(STAGE.x + RR.R(-150, 150), STAGE.y - RR.R(60, 460));
    C.pup.turned(); C.pup.landed(14); C.idleT = 0;
    sfx('pop', { pitch: 0.8 }); sfx('sparkle');
  }
  function finish() {
    if (C.done) return;
    const t = byId(KN.TAUNTS, C.lo.taunt) || KN.TAUNTS[0];
    C.done = 1; C.doneAt = Math.min(RR.Anim.clips[t.clip].len, 100) + 8; C.peek = null;
    C.queue = [t.clip]; nextClip(); sfx('confirm');
  }
  function leave() {
    C.left = true;
    const prof = { arch: arch().id, lo: clone(C.lo) };
    if (C.onDone) C.onDone(prof);
    else RR.Scenes.go(RR.PlayScene, { profiles: [prof] }, { cx: STAGE.x, cy: STAGE.y - 260 });
  }
  function activate() {
    if (C.row === R_RAND) randomize();
    else if (C.row === R_DONE) finish();
    else move(1);
  }

  /* ------------------------------------------------------------------ scene */
  const S = {};
  S.enter = function (arg = {}) {
    C.slot = arg.slot || 0; C.onDone = arg.onDone || null; C.onBack = arg.onBack || null;
    const prof = arg.profile || null;
    C.arch = prof ? Math.max(0, D.archetypes.findIndex(a => a.id === prof.arch)) : 0;
    const a = arch();
    C.lo = prof ? clone(prof.lo) : Object.assign({ sword: a.sword, eyes: 'determined', build: 'standard', taunt: 'cheer' }, clone(a.look));
    C.touched = !!prof; C.peek = null; C.row = 0; C.queue = []; C.done = 0; C.left = false;
    C.idleT = 0; C.fidgetAt = 420; C.bump = {}; C.t = 0;
    C.sign.x = 0; C.sign.v = 0.006;
    C.pup = KA.puppet(C.lo);
    C.pup.anim.onEvent = onEvent;
    RR.FX.clear();
    C.queue = ['k_entrance']; nextClip(); pose();
    C.motes = [];
    for (let i = 0; i < 26; i++) C.motes.push({ u: Math.random(), v: Math.random(), ph: Math.random() * 6.3, sz: RR.R(1.4, 3.2) });
  };
  S.update = function () {
    C.t++;
    const p = C.pup, m = RR.Input.menu;
    if (!C.done && !RR.Scenes.wiping) {
      if (m.up) move(-1); else if (m.down) move(1);
      if (m.left) change(-1); else if (m.right) change(1);
      if (m.confirm) activate();
      else if (m.back && C.onBack) { sfx('back'); C.onBack(); }
    }
    const ly = rowY(C.row);
    if (p.update(1, { vx: 0, lookX: PX, lookY: ly })) nextClip();
    pose(); p.stepSoft();
    if (!C.done && p.anim.name === 'k_idle_' + cls()) {
      if (++C.idleT > C.fidgetAt) { C.idleT = 0; C.fidgetAt = RR.R(380, 640) | 0; C.queue = [`k_fidget${1 + ((Math.random() * 3) | 0)}_${cls()}`]; nextClip(); }
    } else C.idleT = 0;
    for (const k in C.bump) if (C.bump[k].t > 0) C.bump[k].t--;
    if (C.done && !C.left && ++C.done >= C.doneAt) leave();
    RR.Spring.step(C.sign, 0, 0.04, 0.97);
    for (const o of C.motes) { o.v -= 0.0009; o.u += Math.sin(C.t * 0.013 + o.ph) * 0.0007; if (o.v < 0) { o.v = 1; o.u = Math.random(); } }
    RR.FX.update();
  };

  S.render = function (ctx, alpha) {
    ctx.drawImage(RR.BG.sprite('creator:tent', RR.W, RR.H, paintTent, 0, 0).cv, 0, 0);
    drawShaft(ctx);
    // the knight
    const p = C.pup;
    pose(alpha);
    RR.Art.groundShadow(ctx, STAGE.x, STAGE.y, 66 * STAGE.zoom, 0.32);
    RR.FX.draw(ctx, 0, null);
    DL.reset(); p.draw(DL, {}); DL.render(ctx, {});
    RR.FX.draw(ctx, 1, null); RR.FX.draw(ctx, 2, null);
    drawLantern(ctx);
    drawSign(ctx);
    drawPanel(ctx);
    if (C.peek) {
      const pts = p.R.pts;
      RR.Icons.bubble(ctx, pts.headX + 70, pts.headY - 150, ['lock', 'question'], { size: 50, pop: 1 + 0.04 * Math.sin(RR.Time.real * 6) });
    }
    RR.FX.draw(ctx, 3, null);
  };
  S.onBlur = function () {};

  /* ------------------------------------------------------------------ panel */
  function focusBox(ctx, x, y, w, h, on) {
    if (!on) return;
    ctx.save();
    RR.UI.rrect(ctx, x, y, w, h, 14); ctx.fillStyle = '#ffe08a'; ctx.fill();
    ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(RR.Time.real * 5);
    RR.UI.rrect(ctx, x + 7, y + 5, w - 14, Math.min(16, h * 0.3), 8); ctx.fillStyle = '#fff7d4'; ctx.fill();
    ctx.restore();
    RR.Icons.draw(ctx, 'sword', x - 2 + Math.sin(RR.Time.real * 8) * 4, y + h / 2, 38);
  }
  function arrow(ctx, id, x, y, dir, on, off) {
    const r = on ? 18 : 15, hov = !off && !C.done && RR.UI.hit(x - 22, y - 22, 44, 44);
    const clicked = !off && !C.done && RR.UI.takeClick(hov);
    ctx.save();
    ctx.translate(x + (on && !off ? Math.sin(RR.Time.real * 7) * 2.2 * dir : 0), y);
    if (!on && !hov) ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = off ? '#d8c39c' : hov ? '#ffd23a' : on ? '#f5c531' : '#ecd5a4'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    const k = r / 18;
    ctx.beginPath(); ctx.moveTo(dir * 8 * k, 0); ctx.lineTo(-dir * 5.5 * k, -8.5 * k); ctx.lineTo(-dir * 5.5 * k, 8.5 * k); ctx.closePath();
    ctx.fillStyle = off ? '#b39d78' : INK; ctx.fill();
    ctx.restore();
    return clicked;
  }
  function slide(r) { const b = C.bump[r]; if (!b || b.t <= 0) return 0; return (b.dir || 0) * 46 * (1 - RR.Ease.outBack(1 - b.t / 10)); }
  function hoverFocus(r, x, y, w, h) { if (RR.Input.mouse.moved && !C.done && RR.UI.hit(x, y, w, h)) focus(r); }

  function drawArch(ctx) {
    const a = arch(), on = C.row === 0, y0 = ARCH_Y;
    hoverFocus(0, RX, y0, RW, ARCH_H);
    focusBox(ctx, RX, y0, RW, ARCH_H, on);
    RR.Text.draw(ctx, 'ARCHETYPE', RX + 34, y0 + 36, 21, { fill: '#7a5a3a', ow: 0 });
    const cx = RX + 236;
    if (arrow(ctx, 'arch-l', RX + 52, y0 + 92, -1, on)) { focus(0); change(-1); }
    if (arrow(ctx, 'arch-r', RX + 420, y0 + 92, 1, on)) { focus(0); change(1); }
    RR.Letter.draw(ctx, a.name.toUpperCase(), cx + slide(0), y0 + 110, 46, { fill: RR.PCOL[C.slot], wobble: on ? 0.03 : 0, time: RR.Time.real });
    const sw = KA.SWORDS[a.sword];
    RR.Text.draw(ctx, `${D.classes[sw.cls]}  ·  ${sw.name}`, cx, y0 + 140, 19, { align: 'center', fill: INK, ow: 0 });
    RR.Text.wrap(ctx, a.blurb, RX + 34, y0 + 170, 420, 17, { fill: '#6a4a32', ow: 0, weight: 700 });
    // starting stats
    const sx = RX + 500, st = a.stats;
    const bars = [['STR', st.str, '#e2413a'], ['DEF', st.def, '#3d7be0'], ['AGI', st.agi, '#5cb83a']];
    bars.forEach(([lab, v, col], i) => {
      const y = y0 + 44 + i * 36;
      RR.Text.draw(ctx, lab, sx, y + 7, 20, { fill: INK, ow: 0 });
      for (let k = 0; k < 5; k++) {
        ctx.beginPath(); ctx.arc(sx + 74 + k * 27, y, 10, 0, Math.PI * 2);
        ctx.fillStyle = k < v ? col : '#e6d2a8'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
        if (k < v) { ctx.beginPath(); ctx.arc(sx + 71 + k * 27, y - 3, 3.2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill(); }
      }
    });
    const schools = Object.keys(D.schools).filter(k => st[k] > 0);
    RR.Text.draw(ctx, 'MAGIC', sx, y0 + 163, 20, { fill: INK, ow: 0 });
    schools.forEach((k, i) => {
      const x = sx + 84 + i * 112, y = y0 + 156;
      orb(ctx, x, y, k);
      RR.Text.draw(ctx, `${D.schools[k]} ${st[k]}`, x + 16, y + 7, 18, { fill: INK, ow: 0 });
    });
  }
  const ORB = { ember: '#ff8a2a', frost: '#7fd8ff', storm: '#ffe27a', thorn: '#7bd14a', umbra: '#a77bff' };
  function orb(ctx, x, y, k) {
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fillStyle = ORB[k]; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - 3, y - 3, 3.2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
  }
  function divider(ctx, y) {
    ctx.save(); ctx.strokeStyle = '#b08a5a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(RX + 40, y); ctx.lineTo(PX + PW / 2 - 22, y); ctx.moveTo(PX + PW / 2 + 22, y); ctx.lineTo(RX + RW - 40, y); ctx.stroke();
    ctx.translate(PX + PW / 2, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#d6383a'; ctx.fillRect(-8, -8, 16, 16);
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeRect(-8, -8, 16, 16); ctx.restore();
  }
  function drawRow(ctx, r, row, cy) {
    const on = C.row === r, top = cy - 22, h = 44;
    hoverFocus(r, RX, top, RW, h);
    focusBox(ctx, RX, top, RW, h, on);
    const off = row.off ? row.off() : '';
    const id = C.peek && C.peek.row === r ? C.peek.id : row.get();
    const locked = !!(row.locked && row.locked(id));
    const sub = off ? '' : locked ? row.lockHint : row.sub ? row.sub(id) : '';
    RR.Text.draw(ctx, row.label.toUpperCase(), RX + 36, cy + (sub ? -2 : 8), 21, { fill: on ? INK : '#6a4a32', ow: 0 });
    if (sub) RR.Text.draw(ctx, sub, RX + 36, cy + 17, 14, { fill: '#8a6a4a', ow: 0, weight: 700 });
    if (arrow(ctx, 'l' + r, VX0, cy, -1, on, !!off)) { focus(r); change(-1); }
    if (arrow(ctx, 'r' + r, VX1, cy, 1, on, !!off)) { focus(r); change(1); }
    const mid = (VX0 + VX1) / 2;
    if (off) { RR.Text.draw(ctx, off, mid, cy + 7, 19, { align: 'center', fill: '#a08a6a', ow: 0, weight: 700 }); return; }
    if (row.kind === 'dye') { swatches(ctx, r, row, cy); return; }
    const x = mid + slide(r);
    const style = on ? { align: 'center', fill: '#ffffff', ow: 4 } : { align: 'center', fill: INK, ow: 0 };
    if (locked) {
      RR.Icons.draw(ctx, 'lock', x - 46, cy - 2, 34);
      RR.Text.draw(ctx, '???', x + 14, cy + 10, 28, style);
      return;
    }
    const name = row.name(id);
    if (row.key === 'emblem') {
      const w = RR.Text.measure(ctx, name, on ? 28 : 26);
      emblemChip(ctx, x - w / 2 - 30, cy - 1, id);
      RR.Text.draw(ctx, name, x + 16, cy + 9, on ? 28 : 26, style);
      return;
    }
    RR.Text.draw(ctx, name, x, cy + 9, on ? 28 : 26, style);
  }
  const EM_M = RR.Mat.make();
  function emblemChip(ctx, x, y, id) {
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fillStyle = C.lo.dyes.secondary; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
    RR.Mat.set ? RR.Mat.set(EM_M, 1, 0, 0, 1, 0, 0) : null;
    RR.Art.emblem(ctx, EM_M, id, x, y, 22, C.lo.dyes.trim, null);
  }
  function swatches(ctx, r, row, cy) {
    const cols = row.ids(), cur = row.get(), n = cols.length;
    const x0 = VX0 + 36, x1 = VX1 - 36, pitch = (x1 - x0) / (n - 1);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * pitch, sel = cols[i] === cur;
      const hov = !C.done && RR.UI.hit(x - pitch / 2, cy - 18, pitch, 36);
      if (!C.done && RR.UI.takeClick(hov)) { focus(r); setValue(row, r, cols[i], 0); }
      const rad = sel ? 15 : hov ? 12.5 : 10.5, y = cy - (sel ? 1 : 0);
      if (sel) { ctx.beginPath(); ctx.arc(x, y, rad + 5, 0, Math.PI * 2); ctx.fillStyle = '#fff6d6'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fillStyle = cols[i]; ctx.fill();
      ctx.lineWidth = sel ? 4 : 3; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(x - rad * 0.35, y - rad * 0.35, rad * 0.27, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
    }
  }
  function drawPanel(ctx) {
    RR.UI.panel(ctx, PX, PY, PW, PH, 'parchment', { r: 22 });
    drawArch(ctx);
    divider(ctx, ARCH_Y + ARCH_H + 17);
    for (let i = 0; i < NROW; i++) drawRow(ctx, i + 1, ROWS[i], ROW_Y0 + i * ROW_H);
    const xr = RX + 8, xd = RX + RW - BTN_W - 8;
    hoverFocus(R_RAND, xr, BTN_Y, BTN_W, BTN_H); hoverFocus(R_DONE, xd, BTN_Y, BTN_W, BTN_H);
    if (RR.UI.button(ctx, 'cr-rand', xr, BTN_Y, BTN_W, BTN_H, 'Randomize', { focus: C.row === R_RAND, icon: 'dice', size: 32, disabled: !!C.done }) && !C.done) { focus(R_RAND); randomize(); }
    if (RR.UI.button(ctx, 'cr-done', xd, BTN_Y, BTN_W, BTN_H, 'DONE!', { focus: C.row === R_DONE, style: 'green', letter: true, size: 42, icon: 'thumb', disabled: !!C.done && C.row !== R_DONE }) && !C.done) { focus(R_DONE); finish(); }
    const hint = '↑↓ choose    ←→ change    Enter next' + (C.onBack ? '    Esc back' : '');
    RR.Text.draw(ctx, hint, PX + PW / 2, PY + PH - 24, 18, { align: 'center', fill: '#8a6a4a', ow: 0, weight: 700 });
  }

  /* ------------------------------------------------------------- live layers */
  function drawShaft(ctx) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, 90, 0, FLOOR + 60);
    g.addColorStop(0, 'rgba(255,226,160,0.2)'); g.addColorStop(1, 'rgba(255,226,160,0.03)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(330, 90); ctx.lineTo(470, 90); ctx.lineTo(860, FLOOR + 70); ctx.lineTo(380, FLOOR + 70); ctx.closePath(); ctx.fill();
    for (const o of C.motes) {
      const y = 90 + o.v * (FLOOR - 60), k = (y - 90) / (FLOOR - 20);
      const x = 330 + k * 50 + o.u * (140 + k * 340);
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(C.t * 0.05 + o.ph);
      ctx.fillStyle = '#fff1c4'; ctx.beginPath(); ctx.arc(x, y, o.sz, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawLantern(ctx) {
    const t = C.t, fl = 0.85 + 0.1 * Math.sin(t * 0.21) + 0.05 * Math.sin(t * 0.53);
    RR.BG.glow(ctx, LANTERN.x, LANTERN.y, 260 * fl, '#ffb84a', 0.28);
    ctx.save();
    ctx.beginPath(); ctx.rect(LANTERN.x - 21, LANTERN.y - 30, 42, 62); ctx.clip();
    ctx.fillStyle = '#ffd77a'; ctx.fillRect(LANTERN.x - 21, LANTERN.y - 30, 42, 62);
    RR.BG.flame(ctx, LANTERN.x, LANTERN.y + 22, 17 * fl, t, 1.3);
    ctx.restore();
    // the frame bars over the glass
    ctx.save(); ctx.strokeStyle = '#2e2630'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(LANTERN.x, LANTERN.y - 30); ctx.lineTo(LANTERN.x, LANTERN.y + 32); ctx.stroke();
    ctx.strokeRect(LANTERN.x - 21, LANTERN.y - 30, 42, 62); ctx.restore();
  }
  function drawSign(ctx) {
    const x = 96, y = 34, w = 820, h = 116, ang = C.sign.x + Math.sin(C.t * 0.018) * 0.003;
    ctx.save(); ctx.translate(x + w / 2, -40); ctx.rotate(ang); ctx.translate(-(x + w / 2), 40);
    for (const rx of [x + 110, x + w - 110]) {
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(rx, -10); ctx.lineTo(rx, y + 16); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = 4.5; ctx.strokeStyle = '#d9b07a'; ctx.stroke();
    }
    RR.UI.panel(ctx, x, y, w, h, 'wood', { r: 18 });
    for (const rx of [x + 110, x + w - 110]) { ctx.beginPath(); ctx.arc(rx, y + 18, 6, 0, Math.PI * 2); ctx.fillStyle = '#c9ced9'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
    RR.Letter.draw(ctx, 'FORGE YOUR KNIGHT', x + w / 2, y + 84, 58, { fill: '#f5c531', wobble: 0.02, time: RR.Time.real });
    // player badge
    const bx = x + w - 10, by = y + h - 8;
    ctx.beginPath(); ctx.arc(bx, by, 34, 0, Math.PI * 2); ctx.fillStyle = RR.PCOL[C.slot]; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(bx - 9, by - 10, 9, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill();
    RR.Letter.draw(ctx, 'P' + (C.slot + 1), bx, by + 12, 30, { fill: '#ffffff' });
    ctx.restore();
  }

  /* -------------------------------------------------- the painted tent (cached) */
  function paintTent(c, W, H, rng) {
    const BG = RR.BG, LT = RR.LIGHT;
    // striped canvas wall with fold shading (light from the upper left)
    const N = 16, sw = W / (N - 2);
    for (let i = 0; i < N; i++) {
      const x0 = (i - 1) * sw, x1 = x0 + sw, base = i % 2 ? '#efdcb4' : '#c4453b', t = BG.tones(base);
      c.fillStyle = base; c.fillRect(x0, 0, sw + 1, FLOOR);
      c.fillStyle = t.shadow; c.beginPath(); c.moveTo(x0 + sw * 0.6, 0);
      c.bezierCurveTo(x0 + sw * 0.72, FLOOR * 0.35, x0 + sw * 0.5, FLOOR * 0.7, x0 + sw * 0.64, FLOOR);
      c.lineTo(x1, FLOOR); c.lineTo(x1, 0); c.closePath(); c.fill();
      c.fillStyle = t.light; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + sw * 0.13, 0);
      c.bezierCurveTo(x0 + sw * 0.2, FLOOR * 0.4, x0 + sw * 0.09, FLOOR * 0.7, x0 + sw * 0.15, FLOOR); c.lineTo(x0, FLOOR); c.closePath(); c.fill();
      c.globalAlpha = 1; c.strokeStyle = t.line; c.lineWidth = 3; c.beginPath(); c.moveTo(x1, 0); c.lineTo(x1, FLOOR); c.stroke();
    }
    // the tent is darker up high and at the edges
    let g = c.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(40,16,24,0.55)'); g.addColorStop(1, 'rgba(40,16,24,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, 560);
    g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(40,16,24,0.35)'); g.addColorStop(0.2, 'rgba(40,16,24,0)');
    g.addColorStop(0.8, 'rgba(40,16,24,0)'); g.addColorStop(1, 'rgba(40,16,24,0.35)'); c.fillStyle = g; c.fillRect(0, 0, W, FLOOR);
    // hem where the canvas meets the floor
    c.fillStyle = 'rgba(46,20,24,0.4)'; c.beginPath(); c.moveTo(0, FLOOR - 30);
    for (let x = 0; x <= W; x += sw / 2) c.quadraticCurveTo(x + sw / 4, FLOOR - 22 + (x / (sw / 2)) % 2 * 6, x + sw / 2, FLOOR - 30);
    c.lineTo(W, FLOOR); c.lineTo(0, FLOOR); c.closePath(); c.fill();

    // plank floor
    const rows = [FLOOR, 879, 904, 935, 974, 1022, H + 2];
    for (let r = 0; r < rows.length - 1; r++) {
      const y0 = rows[r], y1 = rows[r + 1], hh = y1 - y0;
      let x = -rng.range(0, 240);
      while (x < W) {
        const len = rng.range(260, 470), col = rng.next() < 0.5 ? '#a66f3e' : '#9a6537';
        c.fillStyle = col; c.fillRect(x, y0, len, hh);
        c.fillStyle = '#c08a52'; c.fillRect(x, y0, len, Math.max(2, hh * 0.14));
        c.fillStyle = '#7a4a26'; c.fillRect(x, y1 - Math.max(2, hh * 0.13), len, Math.max(2, hh * 0.13));
        c.strokeStyle = '#4e2e18'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
        c.fillStyle = '#4e2e18'; for (const nx of [x + 10, x + len - 10]) { c.beginPath(); c.arc(nx, y0 + hh * 0.5, Math.max(1.5, hh * 0.07), 0, Math.PI * 2); c.fill(); }
        c.strokeStyle = 'rgba(78,46,24,0.45)'; c.lineWidth = 2;
        for (let k = 0; k < 2; k++) { const gx = x + rng.range(40, len - 60), gy = y0 + hh * rng.range(0.35, 0.7); c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(gx + 30, gy - hh * 0.12, gx + 60, gy); c.stroke(); }
        x += len;
      }
      c.strokeStyle = '#4e2e18'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, y1); c.lineTo(W, y1); c.stroke();
    }
    g = c.createLinearGradient(0, FLOOR, 0, FLOOR + 40); g.addColorStop(0, 'rgba(40,18,16,0.5)'); g.addColorStop(1, 'rgba(40,18,16,0)');
    c.fillStyle = g; c.fillRect(0, FLOOR, W, 40);

    // woven rug under the knight
    const rx = 372, ry = 74, rcx = STAGE.x, rcy = STAGE.y + 12;
    const ell = (k, col, dy = 0) => { c.beginPath(); c.ellipse(rcx, rcy + dy, rx - k, ry - k * 0.2, 0, 0, Math.PI * 2); c.fillStyle = col; c.fill(); };
    ell(0, 'rgba(50,24,18,0.5)', 10);
    c.strokeStyle = '#e9c060'; c.lineWidth = 4; c.lineCap = 'round';
    for (const sgn of [-1, 1]) for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(rcx + sgn * (rx - 4), rcy + k * 9); c.lineTo(rcx + sgn * (rx + 16), rcy + k * 11); c.stroke(); }
    c.beginPath(); c.ellipse(rcx, rcy, rx, ry, 0, 0, Math.PI * 2); c.lineWidth = 8; c.strokeStyle = '#3a1a1a'; c.stroke();
    ell(0, '#2f4fa8'); ell(18, '#f0c040'); ell(30, '#b23a36'); ell(118, '#d9763a'); ell(132, '#f0c040'); ell(146, '#2f4fa8'); ell(236, '#f0c040'); ell(250, '#b23a36');
    c.fillStyle = '#f0c040';
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, px = rcx + Math.cos(a) * (rx - 74), py = rcy + Math.sin(a) * (ry - 15); c.beginPath(); c.moveTo(px, py - 5); c.lineTo(px + 9, py); c.lineTo(px, py + 5); c.lineTo(px - 9, py); c.closePath(); c.fill(); }
    // the rug's lit near edge
    c.save(); c.beginPath(); c.ellipse(rcx, rcy, rx, ry, 0, 0, Math.PI * 2); c.clip();
    c.beginPath(); c.rect(rcx - rx - 20, rcy - ry - 20, 2 * rx + 40, 2 * ry + 40); c.ellipse(rcx - LT.x * 10, rcy - LT.y * 6, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(40,20,30,0.3)'; c.fill('evenodd'); c.restore();

    paintPole(c, 50);
    paintBanner(c, 262, 188);
    paintRack(c, 128, rng);
    paintChest(c, 870, 800);
    paintLanternBody(c);
    paintValance(c, W);
  }
  function woodRect(c, x, y, w, h, col = '#8a5a32') {
    const t = RR.BG.tones(col);
    c.fillStyle = col; c.fillRect(x, y, w, h);
    c.fillStyle = t.shadow; if (w > h) c.fillRect(x, y + h * 0.62, w, h * 0.38); else c.fillRect(x + w * 0.6, y, w * 0.4, h);
    c.fillStyle = t.light; if (w > h) c.fillRect(x, y, w, Math.max(2, h * 0.16)); else c.fillRect(x, y, Math.max(2, w * 0.16), h);
    c.lineWidth = 4; c.strokeStyle = '#3e2414'; c.strokeRect(x, y, w, h);
  }
  function paintPole(c, x) {
    woodRect(c, x - 18, 0, 36, FLOOR + 8, '#7d5030');
    c.strokeStyle = '#d9b07a'; c.lineWidth = 6;
    for (const y of [300, 318, 336]) { c.beginPath(); c.moveTo(x - 19, y); c.lineTo(x + 19, y + 6); c.stroke(); }
    c.lineWidth = 3; c.strokeStyle = '#3e2414'; for (const y of [300, 318, 336]) { c.beginPath(); c.moveTo(x - 19, y - 3); c.lineTo(x + 19, y + 3); c.stroke(); }
  }
  function paintBanner(c, cx, top) {
    const w = 150, h = 250, x0 = cx - w / 2;
    const cloth = new Path2D(`M ${x0} ${top} L ${x0 + w} ${top} L ${x0 + w + 4} ${top + h} L ${cx} ${top + h - 46} L ${x0 - 4} ${top + h} Z`);
    c.lineWidth = 9; c.strokeStyle = '#2a1820'; c.stroke(cloth);
    c.fillStyle = '#2f4fa8'; c.fill(cloth);
    c.save(); c.clip(cloth);
    c.fillStyle = RR.BG.tones('#2f4fa8').shadow; c.beginPath(); c.moveTo(x0 + w * 0.62, top); c.bezierCurveTo(x0 + w * 0.74, top + h * 0.4, x0 + w * 0.56, top + h * 0.7, x0 + w * 0.66, top + h); c.lineTo(x0 + w + 10, top + h); c.lineTo(x0 + w + 10, top); c.fill();
    c.strokeStyle = '#f0c040'; c.lineWidth = 7; c.stroke(new Path2D(`M ${x0 + 12} ${top} L ${x0 + 12} ${top + h - 22} L ${cx} ${top + h - 62} L ${x0 + w - 12} ${top + h - 22} L ${x0 + w - 12} ${top}`));
    c.restore();
    // the Hearthmoor flame
    const fy = top + 116;
    const flame = new Path2D(`M ${cx} ${fy - 62} C ${cx + 34} ${fy - 30} ${cx + 44} ${fy} ${cx + 30} ${fy + 26} C ${cx + 18} ${fy + 44} ${cx - 18} ${fy + 44} ${cx - 30} ${fy + 26} C ${cx - 40} ${fy + 6} ${cx - 26} ${fy - 14} ${cx - 12} ${fy - 24} C ${cx - 14} ${fy - 8} ${cx - 6} ${fy} ${cx} ${fy - 2} C ${cx + 8} ${fy - 20} ${cx + 4} ${fy - 40} ${cx} ${fy - 62} Z`);
    c.lineWidth = 7; c.strokeStyle = '#2a1820'; c.stroke(flame); c.fillStyle = '#f5c531'; c.fill(flame);
    c.fillStyle = '#e2413a'; c.beginPath(); c.ellipse(cx, fy + 20, 13, 17, 0, 0, Math.PI * 2); c.fill();
    // rod
    c.lineCap = 'round'; c.lineWidth = 16; c.strokeStyle = '#2a1820'; c.beginPath(); c.moveTo(x0 - 30, top); c.lineTo(x0 + w + 30, top); c.stroke();
    c.lineWidth = 9; c.strokeStyle = '#a8703f'; c.stroke();
    for (const ex of [x0 - 34, x0 + w + 34]) { c.beginPath(); c.arc(ex, top, 11, 0, Math.PI * 2); c.fillStyle = '#f0c040'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#2a1820'; c.stroke(); }
    c.lineWidth = 4; c.strokeStyle = '#d9b07a'; c.beginPath(); c.moveTo(x0 - 20, top); c.lineTo(cx, top - 70); c.lineTo(x0 + w + 20, top); c.stroke();
  }
  function blade(c, x, y0, y1, w, col) {
    const t = RR.BG.tones(col);
    c.fillStyle = col; c.beginPath(); c.rect(x - w / 2, y0, w, y1 - y0); c.fill();
    c.fillStyle = t.shadow; c.fillRect(x + w * 0.08, y0, w * 0.42, y1 - y0);
    c.fillStyle = '#ffffff'; c.globalAlpha = 0.6; c.fillRect(x - w * 0.3, y0 + 8, Math.max(2, w * 0.14), y1 - y0 - 16); c.globalAlpha = 1;
    c.lineWidth = 4; c.strokeStyle = '#2e2630'; c.strokeRect(x - w / 2, y0, w, y1 - y0);
  }
  function hilt(c, x, y, gw, glen, gripCol, guardCol, swept) {
    c.lineWidth = 4; c.strokeStyle = '#2e2630';
    c.fillStyle = gripCol; c.fillRect(x - 7, y - glen, 14, glen); c.strokeRect(x - 7, y - glen, 14, glen);
    c.fillStyle = guardCol;
    if (swept) { c.beginPath(); c.arc(x, y - 6, 20, Math.PI * 0.05, Math.PI * 1.05, true); c.lineWidth = 9; c.strokeStyle = '#2e2630'; c.stroke(); c.lineWidth = 4.5; c.strokeStyle = guardCol; c.stroke(); }
    c.beginPath(); c.rect(x - gw / 2, y - 6, gw, 13); c.fill(); c.lineWidth = 4; c.strokeStyle = '#2e2630'; c.stroke();
    c.beginPath(); c.arc(x, y - glen - 7, 10, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  function paintRack(c, x0) {
    const xR = x0 + 236, top = 548;
    blade(c, x0 + 64, top - 30, FLOOR - 40, 22, '#c9d1df');
    blade(c, x0 + 120, top - 70, FLOOR - 40, 34, '#b98a52');
    blade(c, x0 + 176, top - 24, FLOOR - 40, 9, '#d8dfec');
    hilt(c, x0 + 64, top - 30, 66, 46, '#7d4f31', '#d99c52');
    hilt(c, x0 + 120, top - 70, 92, 70, '#5f3a25', '#8c90a6');
    hilt(c, x0 + 176, top - 24, 34, 44, '#5a2f5c', '#ecc350', true);
    woodRect(c, x0 + 6, top - 10, 22, FLOOR - top + 16);
    woodRect(c, xR - 6, top - 10, 22, FLOOR - top + 16);
    woodRect(c, x0 - 8, top, xR - x0 + 36, 22);
    woodRect(c, x0 - 8, FLOOR - 58, xR - x0 + 36, 50, '#7d5030');
    // a round shield hangs on the post
    const sx = x0 + 17, sy = top + 130;
    c.beginPath(); c.arc(sx, sy, 46, 0, Math.PI * 2); c.lineWidth = 8; c.strokeStyle = '#2a1820'; c.stroke();
    c.fillStyle = '#8c90a6'; c.fill(); c.beginPath(); c.arc(sx, sy, 36, 0, Math.PI * 2); c.fillStyle = '#c4453b'; c.fill();
    c.fillStyle = RR.BG.tones('#c4453b').shadow; c.beginPath(); c.arc(sx, sy, 36, -Math.PI * 0.2, Math.PI * 0.8); c.fill();
    c.beginPath(); c.arc(sx, sy, 11, 0, Math.PI * 2); c.fillStyle = '#ecc350'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#2a1820'; c.stroke();
  }
  function paintChest(c, x, y) {
    const w = 150, h = 72;
    // open lid behind
    c.fillStyle = '#7d5030'; c.beginPath(); c.moveTo(x + 4, y); c.lineTo(x + 18, y - 58); c.lineTo(x + w + 8, y - 64); c.lineTo(x + w - 4, y); c.closePath(); c.fill();
    c.lineWidth = 4; c.strokeStyle = '#3e2414'; c.stroke();
    c.fillStyle = '#3a2418'; c.beginPath(); c.moveTo(x + 14, y - 4); c.lineTo(x + 24, y - 46); c.lineTo(x + w, y - 52); c.lineTo(x + w - 10, y - 4); c.closePath(); c.fill();
    // cloth spilling over the front
    c.fillStyle = '#5cb83a'; c.beginPath(); c.moveTo(x + 10, y + 2); c.bezierCurveTo(x + 30, y - 20, x + 70, y - 14, x + 84, y + 2); c.bezierCurveTo(x + 80, y + 30, x + 64, y + 58, x + 50, y + 66); c.bezierCurveTo(x + 40, y + 40, x + 24, y + 26, x + 10, y + 2); c.closePath();
    woodRect(c, x, y, w, h, '#9a6232');
    c.lineWidth = 4; c.strokeStyle = '#3e2414'; c.fill(); c.stroke();
    c.fillStyle = '#5a5466'; for (const bx of [x + 22, x + w - 34]) { c.fillRect(bx, y, 12, h); c.strokeRect(bx, y, 12, h); }
    c.fillStyle = '#ecc350'; c.fillRect(x + w / 2 - 10, y + 14, 20, 24); c.strokeRect(x + w / 2 - 10, y + 14, 20, 24);
    for (const [cx, cy] of [[x + 168, y + 66], [x + 186, y + 70], [x + 176, y + 61]]) { c.beginPath(); c.ellipse(cx, cy, 10, 5, 0, 0, Math.PI * 2); c.fillStyle = '#f5c531'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#3e2414'; c.stroke(); }
  }
  function paintLanternBody(c) {
    const { x, y } = LANTERN;
    c.lineWidth = 4; c.strokeStyle = '#d9b07a'; c.beginPath(); c.moveTo(x, 70); c.lineTo(x, y - 52); c.stroke();
    c.lineWidth = 4; c.strokeStyle = '#2e2630'; c.beginPath(); c.arc(x, y - 52, 9, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#4a4452'; c.beginPath(); c.moveTo(x - 28, y - 30); c.lineTo(x - 12, y - 46); c.lineTo(x + 12, y - 46); c.lineTo(x + 28, y - 30); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#4a4452'; c.fillRect(x - 27, y + 32, 54, 12); c.strokeRect(x - 27, y + 32, 54, 12);
  }
  function paintValance(c, W) {
    const top = 86, rr = 46;
    c.fillStyle = '#7e2626'; c.fillRect(0, 0, W, top);
    c.fillStyle = 'rgba(30,10,14,0.35)'; c.fillRect(0, 0, W, 30);
    for (let i = 0, x = -24; x < W + 2 * rr; i++, x += 2 * rr) {
      const p = new Path2D(); p.moveTo(x, top); p.arc(x + rr, top, rr, Math.PI, 0, true); p.closePath();
      c.lineWidth = 9; c.strokeStyle = '#3a1616'; c.stroke(p);
      c.fillStyle = i % 2 ? '#c4453b' : '#efdcb4'; c.fill(p);
      c.save(); c.clip(p); c.fillStyle = RR.BG.tones(i % 2 ? '#c4453b' : '#efdcb4').shadow;
      c.beginPath(); c.arc(x + rr + 10, top + 12, rr, 0, Math.PI * 2); c.rect(x - 10, top - 10, 2 * rr + 20, 2 * rr + 20); c.fill('evenodd');
      c.restore();
      c.lineWidth = 4; c.strokeStyle = '#e0a83a'; c.beginPath(); c.arc(x + rr, top, rr - 9, Math.PI * 0.08, Math.PI * 0.92); c.stroke();
      // tassel
      c.fillStyle = '#e0a83a'; c.beginPath(); c.moveTo(x, top); c.lineTo(x - 7, top + 30); c.lineTo(x + 7, top + 30); c.closePath(); c.fill();
      c.lineWidth = 3; c.strokeStyle = '#3a1616'; c.stroke();
    }
    c.lineWidth = 12; c.strokeStyle = '#3a1616'; c.beginPath(); c.moveTo(0, top); c.lineTo(W, top); c.stroke();
    c.lineWidth = 7; c.strokeStyle = '#e0a83a'; c.stroke();
    c.lineWidth = 2.5; c.strokeStyle = '#9a6a1a';
    for (let x = 0; x < W; x += 14) { c.beginPath(); c.moveTo(x, top - 3); c.lineTo(x + 7, top + 3); c.stroke(); }
  }

  return S;
})();
