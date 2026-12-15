/* Rampart Rumble — Animation Lab (Animation Bible §2.7 / brief §5.3).
   The main tool to judge animation: character + clip + gear selectors, play/pause,
   frame stepping, 0.1×–2× speed, loop, onion skin, bone/pivot/hitbox overlays, outline vs
   fill layers, weapon trails, timeline (keys / events / cancel windows), contact sheets.
   Keys: Space play · ←/→ step (Shift ×10) · ↑/↓ speed · Tab/PgDn next clip · O onion ·
   B bones · H boxes · P pivots · V layer mode · C contact sheet · G gear preset · K background ·
   L loop · R restart · Esc/F2 back to the fight (when opened from one). URL: ?scene=lab&char=knight&clip=…&sheet=10&t=12&speed=0.25 */
'use strict';

RR.LabScene = (function () {
  const INK = RR.INK;
  const CHARS = {};
  function register(id, def) { CHARS[id] = def; }
  register('knight', { name: 'Knight', prefix: 'k_', gear: true, make: lo => RR.KnightArt.puppet(lo) });
  register('grunt', { name: 'Mask Grunt', prefix: 'g_', make: () => RR.EnemyArt.puppet('grunt') });

  const GEAR_PRESETS = [
    { helmet: 'bucket', armor: 'squire', sword: 'reliable', shield: 'kite', cape: 'short', plume: 'tall', dyes: { primary: '#c9372f', secondary: '#e6dfcf', trim: '#e2b23a' }, emblem: 'chevron', eyes: 'determined', build: 'standard' },
    { helmet: 'sallet', armor: 'bulwark', sword: 'plank', shield: 'door', cape: 'tattered', plume: 'brush', dyes: { primary: '#2a9d8f', secondary: '#c4622d', trim: '#eeeae2' }, emblem: 'tower', eyes: 'grumpy', build: 'stocky' },
    { helmet: 'kettle', armor: 'rimecoat', sword: 'needlenose', shield: 'buckler', cape: 'scarf', plume: 'quills', dyes: { primary: '#7a4bbf', secondary: '#6f9fd0', trim: '#eeeae2' }, emblem: 'star', eyes: 'cheerful', build: 'lanky' },
    { helmet: 'hornet', armor: 'cinderhide', sword: 'hearthcleaver', shield: 'kite', cape: 'tattered', plume: 'none', dyes: { primary: '#d9792a', secondary: '#4a4652', trim: '#e2b23a' }, emblem: 'sun', eyes: 'determined', build: 'standard' },
    { helmet: 'snout', armor: 'thicket', sword: 'waspwhisker', shield: 'buckler', cape: 'scarf', plume: 'tall', dyes: { primary: '#4f9e3a', secondary: '#8c5530', trim: '#e2b23a' }, emblem: 'acorn', eyes: 'derpy', build: 'standard' },
    { helmet: 'crown', armor: 'squire', sword: 'glacierslab', shield: 'door', cape: 'short', plume: 'none', dyes: { primary: '#3d7fd0', secondary: '#3d7fd0', trim: '#e2b23a' }, emblem: 'crown', eyes: 'sleepy', build: 'standard' },
    { helmet: 'frog', armor: 'jerkin', sword: 'squall', shield: 'kite', cape: 'none', plume: 'tall', dyes: { primary: '#e08a2a', secondary: '#6b2f5c', trim: '#8fe0b0' }, emblem: 'fish', eyes: 'derpy', build: 'stocky' },
    { helmet: 'clucker', armor: 'jerkin', sword: 'nightpin', shield: 'buckler', cape: 'short', plume: 'none', dyes: { primary: '#c9372f', secondary: '#e6dfcf', trim: '#e2b23a' }, emblem: 'heart', eyes: 'cheerful', build: 'lanky' },
    { helmet: 'burgonet', armor: 'squire', sword: 'doorbuster', shield: 'door', cape: 'tattered', plume: 'brush', dyes: { primary: '#4a4652', secondary: '#c9372f', trim: '#e2b23a' }, emblem: 'moon', eyes: 'grumpy', build: 'stocky' },
  ];

  const L = {
    charId: 'knight', clip: '', clips: [], pup: null, ghost: null, playing: true, speed: 1, acc: 0, loop: true,
    onion: false, bones: false, boxes: false, pivots: false, layer: 0, bg: 0, zoom: 1.75, sheet: 0, gearI: 0,
    holdT: 0, trail: null, scroll: 0, scene: null, fromTitle: false, stageX: 1050, stageY: 840, rootX: 0,
  };
  const DL = RR.Pen.List(160);

  /* knight clips carry a sword-class suffix; list the equipped class's clips plus shared ones */
  const CLS_RE = /_(broad|great|rapier)$/;
  /* the loadout on show: the player's own knight when the Lab was opened from a fight, else a preset */
  const gear = () => L.lo || GEAR_PRESETS[L.gearI];
  function gearCls() { const sw = RR.KnightArt.SWORDS[gear().sword]; return sw ? sw.cls : 'broad'; }
  function clipsFor(id) {
    const p = CHARS[id].prefix;
    let list = Object.keys(RR.Anim.clips).filter(n => n.startsWith(p));
    if (CHARS[id].gear) { const c = gearCls(); list = list.filter(n => { const m = n.match(CLS_RE); return !m || m[1] === c; }); }
    return list.sort();
  }
  function nextGear() {
    if (L.lo) L.lo = null; else L.gearI = (L.gearI + 1) % GEAR_PRESETS.length;
    L.clips = clipsFor(L.charId);
    const swapped = L.clip.replace(CLS_RE, '_' + gearCls());
    if (RR.Anim.clips[swapped]) L.clip = swapped;
    reset(Math.round(L.pup.anim.t));
  }
  function make() {
    const def = CHARS[L.charId];
    const pup = def.make(gear());
    return pup;
  }
  function bladeLen(pup) { return pup.art.skin && pup.art.skin.sw ? pup.art.skin.sw.len : 70; }
  function env() { return { vx: 0, lookX: L.stageX + 600, lookY: L.stageY - 200 }; }
  const SX = () => L.stageX + L.rootX * L.zoom;

  function warm(p) {
    const sp = p.anim.speed; p.anim.speed = 0;
    for (let i = 0; i < 40; i++) { p.update(1, env()); p.evaluate(0); p.solve(L.stageX, L.stageY, 1, L.zoom); p.stepSoft(); }
    p.anim.speed = sp;
  }
  function reset(t = 0) {
    L.pup = make(); L.ghost = make();
    L.pup.play(L.clip, { blend: 0 });
    L.pup.lifeMul.breathe = 1;
    warm(L.pup);
    L.trail = RR.FX.Trail(48); L.trail.col = '#9fd8ff';
    L.acc = 0; L.holdT = 0; L.rootX = 0;
    for (let i = 0; i < t; i++) sim();
  }
  function sim() {
    const p = L.pup, c = p.anim.clip;
    const t0 = p.anim.t;
    p.update(1, env());
    if (!c.loop && p.anim.t >= c.len) {
      if (L.loop) { if (++L.holdT > 14) { p.play(L.clip, { blend: 0 }); L.holdT = 0; L.rootX = 0; L.trail.clear(); } }
      p.anim.t = Math.min(p.anim.t, c.len);
    }
    L.rootX += p.rootDX;
    p.evaluate(0); p.solve(SX(), L.stageY, 1, L.zoom); p.stepSoft();
    // sub-frame weapon trail samples
    L.trail.tick();
    if (c.trail && p.anim.t >= c.trail[0] && t0 <= c.trail[1] && CHARS[L.charId].gear) {
      const g = L.ghost, tmp = sampleTmp;
      for (let k = 1; k <= 6; k++) {
        const tt = t0 + (p.anim.t - t0) * k / 6;
        RR.Anim.sample(c, tt, tmp); tmp[RR.Rig.I.x] = 0;
        RR.Rig.solve(g.R, SX(), L.stageY, 1, L.zoom, tmp);
        const m = g.R.M.weapon, len = bladeLen(p);
        L.trail.add(m[4], m[5], RR.Mat.tx(m, len, 0), RR.Mat.ty(m, len, 0));
      }
    }
  }
  const sampleTmp = RR.Rig.newPose();
  function setClip(name) { L.clip = name; reset(0); }
  /* the Lab can be left when it sits over another scene (opened from a fight with F2) */
  const canLeave = () => L.back && RR.Scenes.stack.length > 1;
  function leave() { if (canLeave()) { RR.Audio && RR.Audio.sfx('wipe'); RR.Scenes.pop(); } }

  const S = {
    enter(arg) {
      arg = arg || {};
      const q = new URLSearchParams(location.search);
      L.charId = arg.char || q.get('char') || 'knight';
      if (!CHARS[L.charId]) L.charId = 'knight';
      L.gearI = +(q.get('gear') || 0) % GEAR_PRESETS.length;
      L.clips = clipsFor(L.charId);
      L.clip = arg.clip || q.get('clip') || L.clips.find(n => n.includes('idle')) || L.clips[0];
      L.speed = +(q.get('speed') || 1);
      L.sheet = +(q.get('sheet') || 0);
      L.onion = q.get('onion') === '1'; L.bones = q.get('bones') === '1'; L.boxes = q.get('boxes') === '1';
      L.bg = +(q.get('bg') || 0);
      L.fromTitle = !!arg.fromTitle;
      // opened over a fight (F2): show that knight's own gear, and Esc pops back to the fight
      L.back = !!arg.back; L.lo = arg.lo || null;
      if (L.bg && !L.scene) L.scene = RR.BG.build({ theme: 'hamlet', width: 4000, seed: 3 });
      L.cam = RR.Camera(); L.cam.snap();
      reset(+(q.get('t') || 0));
      if (q.get('t')) L.playing = false;
    },
    update() {
      const K = RR.Input.key, shift = K('ShiftLeft').down || K('ShiftRight').down;
      if (K('Space').pressed) L.playing = !L.playing;
      if (K('ArrowRight').pressed) { L.playing = false; for (let i = 0; i < (shift ? 10 : 1); i++) sim(); }
      if (K('ArrowLeft').pressed) { L.playing = false; const t = Math.max(0, Math.round(L.pup.anim.t) - (shift ? 10 : 1)); reset(t); }
      if (K('ArrowUp').pressed) L.speed = Math.min(2, +(L.speed + (L.speed < 0.5 ? 0.05 : 0.25)).toFixed(2));
      if (K('ArrowDown').pressed) L.speed = Math.max(0.1, +(L.speed - (L.speed <= 0.5 ? 0.05 : 0.25)).toFixed(2));
      if (K('Tab').pressed || K('PageDown').pressed) { const i = L.clips.indexOf(L.clip); setClip(L.clips[(i + 1) % L.clips.length]); }
      if (K('PageUp').pressed) { const i = L.clips.indexOf(L.clip); setClip(L.clips[(i - 1 + L.clips.length) % L.clips.length]); }
      if (K('KeyO').pressed) L.onion = !L.onion;
      if (K('KeyB').pressed) L.bones = !L.bones;
      if (K('KeyH').pressed) L.boxes = !L.boxes;
      if (K('KeyP').pressed) L.pivots = !L.pivots;
      if (K('KeyV').pressed) L.layer = (L.layer + 1) % 3;
      if (K('KeyC').pressed) L.sheet = L.sheet ? 0 : 10;
      if (K('KeyL').pressed) L.loop = !L.loop;
      if (K('KeyR').pressed) reset(0);
      if (K('KeyG').pressed && CHARS[L.charId].gear) nextGear();
      if (K('KeyK').pressed) { L.bg = L.bg ? 0 : 1; if (L.bg && !L.scene) L.scene = RR.BG.build({ theme: 'hamlet', width: 4000, seed: 3 }); }
      if (K('Escape').pressed || K('F2').pressed) leave();
      if (L.scene) RR.BG.update(L.scene);
      if (L.playing && !L.sheet) {
        L.acc += L.speed;
        while (L.acc >= 1) { sim(); L.acc -= 1; }
      }
      RR.FX.update();
    },
    render(ctx, alpha) {
      const a = L.playing && !L.sheet ? L.acc : 0;
      // backdrop
      if (L.bg && L.scene) { RR.BG.drawBack(ctx, L.scene, L.cam, 0); }
      else {
        const g = ctx.createLinearGradient(0, 0, 0, RR.H); g.addColorStop(0, '#f4e7c8'); g.addColorStop(1, '#e2cfa4');
        ctx.fillStyle = g; ctx.fillRect(0, 0, RR.W, RR.H);
        ctx.strokeStyle = 'rgba(122,90,58,0.18)'; ctx.lineWidth = 2;
        for (let x = 0; x < RR.W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, RR.H); ctx.stroke(); }
        for (let y = 0; y < RR.H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(RR.W, y); ctx.stroke(); }
      }
      if (L.sheet) { drawSheet(ctx); drawUI(ctx); return; }
      ctx.fillStyle = 'rgba(122,90,58,0.35)'; ctx.fillRect(420, L.stageY, RR.W - 420, 3);
      // onion skin
      if (L.onion) {
        for (const off of [-8, -4, 4, 8]) {
          const c = L.pup.anim.clip; let t = L.pup.anim.t + off;
          if (c.loop) t = ((t % c.len) + c.len) % c.len; else t = RR.M.clamp(t, 0, c.len);
          RR.Anim.sample(c, t, sampleTmp);
          if (c.src.rootMotion) sampleTmp[RR.Rig.I.x] -= RR.Anim.clips[L.clip].vals[RR.Rig.I.x];
          RR.Rig.solve(L.ghost.R, L.stageX, L.stageY, 1, L.zoom, sampleTmp);
          const lc = RR.Layer.begin();
          DL.reset(); L.ghost.final.set(sampleTmp); L.ghost.art.draw(DL, L.ghost.R, L.ghost.art.skin, L.pup.art.soft, L.ghost.drawOpts({}));
          DL.render(lc, {});
          lc.globalCompositeOperation = 'source-atop'; lc.fillStyle = off < 0 ? '#3d6fe0' : '#f08a24'; lc.globalAlpha = 0.55; lc.setTransform(1, 0, 0, 1, 0, 0); lc.fillRect(0, 0, RR.Render.pw, RR.Render.ph);
          RR.Layer.end(ctx, 0.22);
        }
      }
      // character
      const p = L.pup;
      p.evaluate(a); p.solve(SX(), L.stageY, 1, L.zoom);
      RR.Art.groundShadow(ctx, SX(), L.stageY, 56 * L.zoom, 0.22);
      ctx.save(); ctx.globalCompositeOperation = 'source-over';
      L.trail.draw(ctx);
      ctx.restore();
      DL.reset(); p.draw(DL, {});
      DL.render(ctx, { outline: L.layer !== 2, paint: L.layer !== 1 });
      if (L.bones || L.pivots) drawBones(ctx, p.R);
      if (L.boxes) drawBoxes(ctx, p);
      RR.FX.draw(ctx, 2, null);
      drawUI(ctx);
    },
    onBlur() { L.playing = false; },
  };

  function drawBones(ctx, R) {
    const M = R.M;
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = '#ff2f8a'; ctx.fillStyle = '#ff2f8a';
    const seg = (a, b) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
    const pt = m => [m[4], m[5]];
    if (L.bones) {
      seg(pt(M.root), pt(M.hip)); seg(pt(M.hip), pt(M.neck)); seg(pt(M.neck), [R.pts.headX, R.pts.headY]);
      for (const l of [R.armF, R.armB, R.legF, R.legB]) { seg([l.ax, l.ay], [l.jx, l.jy]); seg([l.jx, l.jy], [l.bx, l.by]); }
      for (const l of [R.armF, R.armB, R.legF, R.legB]) for (const q of [[l.ax, l.ay], [l.jx, l.jy], [l.bx, l.by]]) { ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, 6.283); ctx.fill(); }
    }
    if (L.pivots) {
      ctx.strokeStyle = '#2fd0ff';
      for (const k of ['root', 'hip', 'torso', 'neck', 'head', 'handF', 'handB', 'weapon', 'bootF', 'bootB']) {
        const m = M[k]; const x = m[4], y = m[5];
        ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y); ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + m[0] * 22 / L.zoom, y + m[1] * 22 / L.zoom); ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawBoxes(ctx, p) {
    const z = L.zoom, x = L.stageX + L.rootX * z, y = L.stageY;
    const hb = RR.DATA.hurt[L.charId] || { w: 32, h: 160 };
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = '#3ddc84'; ctx.setLineDash([10, 6]);
    ctx.strokeRect(x - hb.w * z, y - hb.h * z, hb.w * 2 * z, hb.h * z); ctx.setLineDash([]);
    // active hitbox from clip events
    const c = p.anim.clip, t = p.anim.t;
    let on = null;
    for (const e of c.ev) { if (e[0] > t) break; if (e[1] === 'hit') on = e[2]; if (e[1] === 'hitoff') on = null; }
    const box = on && RR.DATA.moves[on];
    if (box) {
      ctx.fillStyle = 'rgba(255,60,60,0.25)'; ctx.strokeStyle = '#ff3c3c';
      ctx.fillRect(x + box.x0 * z, y - box.h1 * z, (box.x1 - box.x0) * z, (box.h1 - box.h0) * z);
      ctx.strokeRect(x + box.x0 * z, y - box.h1 * z, (box.x1 - box.x0) * z, (box.h1 - box.h0) * z);
      RR.Text.draw(ctx, on, x + box.x0 * z, y - box.h1 * z - 8, 18, { fill: '#ff3c3c' });
    } else if (on) RR.Text.draw(ctx, 'hit: ' + on, x + 60, y - 260 * z, 18, { fill: '#ff3c3c' });
    ctx.restore();
  }

  /* contact sheet: N frames evenly spaced, each simulated from frame 0 for exact springs */
  function drawSheet(ctx) {
    const c = RR.Anim.clips[L.clip], N = L.sheet;
    const cols = N <= 6 ? N : Math.ceil(N / 2), rows = N <= 6 ? 1 : 2;
    const cw = (RR.W - 460) / cols, ch = (RR.H - 260) / rows;
    const zoom = Math.min(1.25, ch / 330);
    for (let i = 0; i < N; i++) {
      const t = c.loop ? (c.len * i) / N : (c.len * i) / (N - 1);
      const p = make(); p.play(L.clip, { blend: 0 }); p.blinkT = 1e9;
      const cx = 440 + cw * ((i % cols) + 0.5), cy = 150 + ch * (Math.floor(i / cols)) + ch * 0.86;
      const sp = p.anim.speed; p.anim.speed = 0;
      for (let k = 0; k < 40; k++) { p.update(1, {}); p.evaluate(0); p.solve(cx, cy, 1, zoom); p.stepSoft(); }
      p.anim.speed = sp;
      for (let k = 0; k < Math.floor(t); k++) { p.update(1, {}); p.evaluate(0); p.solve(cx, cy, 1, zoom); p.stepSoft(); }
      p.anim.t = t; p.evaluate(0); p.solve(cx, cy, 1, zoom);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(cx - cw / 2 + 6, cy - ch * 0.82, cw - 12, ch * 0.9);
      RR.Art.groundShadow(ctx, cx + p.final[0] * zoom, cy, 50 * zoom, 0.22);
      DL.reset(); p.draw(DL, {}); DL.render(ctx, { outline: L.layer !== 2, paint: L.layer !== 1 });
      const evs = c.ev.filter(e => Math.abs(e[0] - t) < c.len / N / 2).map(e => e[1]).join(' ');
      RR.Text.draw(ctx, 'f' + t.toFixed(1) + (evs ? '  ' + evs : ''), cx - cw / 2 + 14, cy - ch * 0.82 + 26, 20, { fill: evs.includes('hit') ? '#ff6a5a' : '#fff' });
    }
  }

  function drawUI(ctx) {
    const p = L.pup, c = p.anim.clip;
    // left panel: characters + clips
    RR.UI.panel(ctx, 16, 16, 392, RR.H - 32, 'ink', { r: 18 });
    RR.Letter.draw(ctx, 'ANIMATION LAB', 212, 70, 34, { fill: '#efd27a' });
    let y = 96, cx = 36;
    for (const id in CHARS) {
      if (RR.UI.chip(ctx, 'ch' + id, cx, y, 170, 36, CHARS[id].name, L.charId === id)) { L.charId = id; L.clips = clipsFor(id); setClip(L.clips.find(n => n.includes('idle')) || L.clips[0]); }
      cx += 182; if (cx > 300) { cx = 36; y += 44; }
    }
    if (cx !== 36) y += 44;
    y += 18;
    RR.Text.draw(ctx, 'CLIPS  (Tab / PgUp)', 36, y, 18, { fill: '#c9b8a6', ow: 0 }); y += 12;
    const vis = Math.floor((RR.H - y - 210) / 30);
    const ci = L.clips.indexOf(L.clip);
    L.scroll = RR.M.clamp(Math.min(L.scroll, ci), Math.max(0, ci - vis + 1), Math.max(0, L.clips.length - vis));
    if (RR.Input.mouse.wheel && RR.Input.mouse.x < 408) L.scroll = RR.M.clamp(L.scroll + RR.Input.mouse.wheel, 0, Math.max(0, L.clips.length - vis));
    for (let i = L.scroll; i < Math.min(L.clips.length, L.scroll + vis); i++) {
      if (RR.UI.chip(ctx, 'cl' + i, 36, y, 352, 26, L.clips[i], L.clips[i] === L.clip, { onCol: '#c99a1c' })) setClip(L.clips[i]);
      y += 30;
    }
    if (CHARS[L.charId].gear) {
      const gy = RR.H - 196;
      RR.Text.draw(ctx, L.lo ? 'YOUR KNIGHT (G: presets)' : 'GEAR PRESET (G): ' + (L.gearI + 1) + '/' + GEAR_PRESETS.length, 36, gy, 18, { fill: '#c9b8a6', ow: 0 });
      const gp = gear();
      RR.Text.draw(ctx, `${gp.helmet} · ${gp.armor} · ${gp.sword}`, 36, gy + 26, 16, { fill: '#fff3d6', ow: 0 });
      RR.Text.draw(ctx, `${gp.shield} · ${gp.cape} · ${gp.plume} · ${gp.build}`, 36, gy + 48, 16, { fill: '#fff3d6', ow: 0 });
      if (RR.UI.chip(ctx, 'gearN', 36, gy + 62, 170, 34, 'Next gear', false)) nextGear();
    }
    // toggles
    const tg = [['Play', L.playing, () => (L.playing = !L.playing)], ['Loop', L.loop, () => (L.loop = !L.loop)], ['Onion', L.onion, () => (L.onion = !L.onion)],
      ['Bones', L.bones, () => (L.bones = !L.bones)], ['Boxes', L.boxes, () => (L.boxes = !L.boxes)], ['Pivots', L.pivots, () => (L.pivots = !L.pivots)],
      [['All', 'Sil', 'Paint'][L.layer], L.layer > 0, () => (L.layer = (L.layer + 1) % 3)], ['Sheet', !!L.sheet, () => (L.sheet = L.sheet ? 0 : 10)], ['BG', !!L.bg, () => { L.bg = L.bg ? 0 : 1; if (L.bg && !L.scene) L.scene = RR.BG.build({ theme: 'hamlet', width: 4000, seed: 3 }); }]];
    let tx = 432;
    for (const [n, on, fn] of tg) { if (RR.UI.chip(ctx, 'tg' + n, tx, 24, 104, 38, n, on)) fn(); tx += 112; }
    if (canLeave() && RR.UI.chip(ctx, 'tgBack', RR.W - 150, 24, 126, 38, 'Back (Esc)', false)) leave();
    // title + frame info
    RR.Text.draw(ctx, `${L.clip}   f ${p.anim.t.toFixed(1)} / ${c.len}   ${L.speed.toFixed(2)}×   ${c.loop ? 'loop' : 'one-shot'}`, 436, 98, 26, { fill: '#fff' });
    // timeline
    const x0 = 436, x1 = RR.W - 40, ty = RR.H - 86;
    ctx.fillStyle = 'rgba(36,24,26,0.75)'; RR.UI.rrect(ctx, x0 - 10, ty - 44, x1 - x0 + 20, 96, 14); ctx.fill();
    const X = t => x0 + (t / c.len) * (x1 - x0);
    for (const w of c.cancel) { ctx.fillStyle = 'rgba(92,184,58,0.45)'; ctx.fillRect(X(w[0]), ty - 8, X(w[1]) - X(w[0]), 16); }
    if (c.trail) { ctx.fillStyle = 'rgba(127,216,255,0.45)'; ctx.fillRect(X(c.trail[0]), ty + 10, X(c.trail[1]) - X(c.trail[0]), 8); }
    ctx.fillStyle = '#5a4a52'; ctx.fillRect(x0, ty - 2, x1 - x0, 4);
    for (let i = 0; i < c.nk; i++) { if (c.src.gen && i % 4) continue; ctx.fillStyle = '#f5c531'; ctx.beginPath(); ctx.arc(X(c.times[i]), ty, 6, 0, 6.283); ctx.fill(); }
    for (const e of c.ev) {
      const col = { hit: '#ff3c3c', hitoff: '#ff9a9a', sfx: '#7fd8ff', step: '#c9b8a6', shake: '#ffb02e', stop: '#ffffff' }[e[1]] || '#d98aff';
      ctx.fillStyle = col; ctx.fillRect(X(e[0]) - 2, ty - 30, 4, 22);
    }
    ctx.fillStyle = '#fff'; ctx.fillRect(X(Math.min(p.anim.t, c.len)) - 2, ty - 38, 4, 60);
    RR.Text.draw(ctx, 'keys ●  events |  cancel ▬  trail ▬     Space play · ←/→ step · ↑/↓ speed · O onion · B bones · H boxes · V layers · C sheet · G gear · K bg', x0, ty + 40, 17, { fill: '#e9dcc6', ow: 0 });
    // click timeline to scrub
    const m = RR.Input.mouse;
    if (m.down && m.y > ty - 40 && m.y < ty + 24 && m.x > x0 && m.x < x1) { L.playing = false; reset(Math.round(((m.x - x0) / (x1 - x0)) * c.len)); }
  }

  return Object.assign(S, { register, CHARS, GEAR_PRESETS, L });
})();
