/* Rampart Rumble — UI toolkit: hand-made panels (parchment / wood / iron / ink), bouncy
   buttons with squash on press, focus rings, mouse hit-testing, icons. */
'use strict';

RR.UI = (function () {
  const INK = RR.INK;
  const STY = {
    parchment: { fill: '#f3dfb3', edge: '#d9b77e', text: INK, sub: '#7a5a3a' },
    wood: { fill: '#a8673a', edge: '#7d4a28', text: '#fff3d6', sub: '#f3dfb3' },
    iron: { fill: '#6f7787', edge: '#525a69', text: '#ffffff', sub: '#dfe6f2' },
    ink: { fill: '#2e2228', edge: '#1a1215', text: '#fff3d6', sub: '#c9b8a6' },
    red: { fill: '#d6383a', edge: '#a52a2c', text: '#ffffff', sub: '#ffe0d0' },
    gold: { fill: '#f5c531', edge: '#c99a1c', text: INK, sub: '#7a5a1a' },
    green: { fill: '#5cb83a', edge: '#3f8a28', text: '#ffffff', sub: '#e6ffd6' },
    blue: { fill: '#3d9be0', edge: '#2a75b0', text: '#ffffff', sub: '#d6efff' },
  };
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  /** wobbly hand-cut panel */
  function panel(ctx, x, y, w, h, style = 'parchment', o = {}) {
    const s = STY[style] || style;
    const r = o.r ?? 16;
    ctx.save();
    if (o.tilt) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(o.tilt); ctx.translate(-x - w / 2, -y - h / 2); }
    if (o.shadow !== false) { ctx.fillStyle = 'rgba(36,24,26,0.35)'; rrect(ctx, x + 6, y + 9, w, h, r); ctx.fill(); }
    rrect(ctx, x, y, w, h, r); ctx.lineWidth = o.lw ?? 10; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = s.edge; ctx.fill();
    rrect(ctx, x + 5, y + 4, w - 10, h - 12, Math.max(4, r - 4)); ctx.fillStyle = s.fill; ctx.fill();
    if (style === 'wood') {
      ctx.save(); rrect(ctx, x + 5, y + 4, w - 10, h - 12, r - 4); ctx.clip();
      ctx.strokeStyle = 'rgba(90,50,25,0.35)'; ctx.lineWidth = 3;
      for (let yy = y + 26; yy < y + h; yy += 34) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.bezierCurveTo(x + w * 0.3, yy - 4, x + w * 0.6, yy + 5, x + w, yy); ctx.stroke(); }
      ctx.restore();
    }
    if (style === 'parchment') {
      ctx.save(); rrect(ctx, x + 5, y + 4, w - 10, h - 12, r - 4); ctx.clip();
      const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.2, x + w / 2, y + h / 2, Math.max(w, h) * 0.7);
      g.addColorStop(0, 'rgba(255,250,235,0.35)'); g.addColorStop(1, 'rgba(180,130,70,0.25)');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.restore();
    }
    if (style === 'iron') {
      ctx.fillStyle = '#9aa3b5'; for (const [px, py] of [[x + 16, y + 14], [x + w - 16, y + 14], [x + 16, y + h - 22], [x + w - 16, y + h - 22]]) { ctx.beginPath(); ctx.arc(px, py, 5, 0, 6.283); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); }
    }
    ctx.restore();
  }
  const hit = (x, y, w, h) => { const m = RR.Input.mouse; return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h; };
  const pressAnim = new Map();
  /* widgets run in render, which can happen several times per sim tick on fast displays:
     a click is consumed once per tick so it never fires twice */
  let clickTick = -1;
  function takeClick(hov) {
    if (!hov || !RR.Input.mouse.pressed || clickTick === RR.Time.frame) return false;
    clickTick = RR.Time.frame; return true;
  }
  /** button; returns true when clicked this tick. o: { style, focusStyle, focus, size, icon, letter, disabled, sub, tilt } */
  function button(ctx, id, x, y, w, h, label, o = {}) {
    const hov = hit(x, y, w, h) && !o.disabled;
    const m = RR.Input.mouse;
    let p = pressAnim.get(id) || 0;
    const clicked = takeClick(hov);
    if (clicked) { p = 6; RR.Audio && RR.Audio.sfx('click'); }
    if (p > 0) pressAnim.set(id, p - 0.5); else pressAnim.delete(id);
    const foc = o.focus || hov;
    const sq = p > 0 ? 1 - 0.1 * Math.sin((p / 6) * Math.PI) : 1;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    const wob = foc ? Math.sin(RR.Time.real * 6) * 0.012 : 0;
    ctx.rotate(wob + (o.tilt || 0)); ctx.scale((foc ? 1.04 : 1) * (2 - sq), sq * (foc ? 1.04 : 1));
    const style = o.disabled ? 'ink' : (foc ? (o.focusStyle || 'gold') : (o.style || 'wood'));
    panel(ctx, -w / 2, -h / 2, w, h, style, { r: o.r ?? 14, lw: 8, shadow: !o.flat });
    const S = STY[style];
    const fs = o.size || Math.min(34, h * 0.44);
    let lx = 0;
    if (o.icon) { // pictogram on the left; the label centres in the space that remains
      const is = h * 0.56, ix = -w / 2 + h * 0.5;
      RR.Icons.draw(ctx, o.icon, ix, -3, is);
      lx = (ix + is * 0.5) / 2 + 6;
    }
    if (o.letter) RR.Letter.draw(ctx, label, lx, fs * 0.38, fs, { fill: S.text === INK ? '#fff' : S.text, weight: 0.17 });
    else RR.Text.draw(ctx, label, lx, fs * 0.34, fs, { align: 'center', fill: S.text, ow: S.text === INK ? 0 : 3.5, outline: INK });
    if (o.sub) RR.Text.draw(ctx, o.sub, 0, h / 2 - 12, 16, { align: 'center', fill: S.sub, ow: 0 });
    ctx.restore();
    return clicked && !o.disabled;
  }
  /** small checkbox-like toggle chip */
  function chip(ctx, id, x, y, w, h, label, on, o = {}) {
    const hov = hit(x, y, w, h);
    const clicked = takeClick(hov);
    ctx.save();
    rrect(ctx, x, y, w, h, 10); ctx.fillStyle = on ? (o.onCol || '#5cb83a') : (hov ? '#5a4a52' : '#3a2e34'); ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
    RR.Text.draw(ctx, label, x + w / 2, y + h * 0.68, Math.min(20, h * 0.55), { align: 'center', fill: '#fff', ow: 2.5 });
    ctx.restore();
    return clicked;
  }
  return { panel, button, chip, rrect, hit, takeClick, STY };
})();

/* Pictogram icons (speech bubbles, HUD, codex). Drawn as small outlined vector shapes. */
RR.Icons = (function () {
  const INK = RR.INK;
  function sw(ctx, w) { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
  const D = {
    heart(ctx, s) { ctx.beginPath(); ctx.moveTo(0, s * 0.35); ctx.bezierCurveTo(-s * 0.6, -s * 0.05, -s * 0.45, -s * 0.5, 0, -s * 0.2); ctx.bezierCurveTo(s * 0.45, -s * 0.5, s * 0.6, -s * 0.05, 0, s * 0.35); ctx.closePath(); sw(ctx, s * 0.12); ctx.stroke(); ctx.fillStyle = '#ec4a5a'; ctx.fill(); },
    sword(ctx, s) { ctx.save(); ctx.rotate(-0.7); sw(ctx, s * 0.1); ctx.fillStyle = '#d8e0ee'; ctx.beginPath(); ctx.moveTo(-s * 0.06, s * 0.15); ctx.lineTo(-s * 0.06, -s * 0.45); ctx.lineTo(0, -s * 0.55); ctx.lineTo(s * 0.06, -s * 0.45); ctx.lineTo(s * 0.06, s * 0.15); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#d99c52'; ctx.beginPath(); ctx.rect(-s * 0.2, s * 0.13, s * 0.4, s * 0.08); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#7d4f31'; ctx.beginPath(); ctx.rect(-s * 0.04, s * 0.21, s * 0.08, s * 0.22); ctx.stroke(); ctx.fill(); ctx.restore(); },
    exclaim(ctx, s) { ctx.fillStyle = '#ffd23a'; sw(ctx, s * 0.12); ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.45); ctx.lineTo(s * 0.1, -s * 0.45); ctx.lineTo(s * 0.05, s * 0.12); ctx.lineTo(-s * 0.05, s * 0.12); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.arc(0, s * 0.32, s * 0.09, 0, 6.283); ctx.stroke(); ctx.fill(); },
    question(ctx, s) { RR.Letter.draw(ctx, '?', 0, s * 0.36, s * 0.8, { fill: '#7fd8ff', shadow: false }); },
    crown(ctx, s) { ctx.fillStyle = '#f5c531'; sw(ctx, s * 0.1); ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.25); ctx.lineTo(-s * 0.42, -s * 0.2); ctx.lineTo(-s * 0.2, 0); ctx.lineTo(0, -s * 0.32); ctx.lineTo(s * 0.2, 0); ctx.lineTo(s * 0.42, -s * 0.2); ctx.lineTo(s * 0.4, s * 0.25); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#e2413a'; ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.06, 0, 6.283); ctx.fill(); },
    skull(ctx, s) { ctx.fillStyle = '#f4ecd8'; sw(ctx, s * 0.1); ctx.beginPath(); ctx.arc(0, -s * 0.08, s * 0.32, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(s * 0.18, s * 0.32); ctx.lineTo(-s * 0.18, s * 0.32); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.06, s * 0.08, 0, 6.283); ctx.arc(s * 0.12, -s * 0.06, s * 0.08, 0, 6.283); ctx.fill(); },
    sweat(ctx, s) { ctx.fillStyle = '#7fd8ff'; sw(ctx, s * 0.1); ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.quadraticCurveTo(s * 0.3, 0, s * 0.22, s * 0.2); ctx.arc(0, s * 0.18, s * 0.22, 0, Math.PI); ctx.quadraticCurveTo(-s * 0.3, 0, 0, -s * 0.4); ctx.closePath(); ctx.stroke(); ctx.fill(); },
    stone(ctx, s) { ctx.fillStyle = '#ff8a2a'; sw(ctx, s * 0.1); ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.lineTo(s * 0.3, -s * 0.1); ctx.lineTo(s * 0.2, s * 0.36); ctx.lineTo(-s * 0.2, s * 0.36); ctx.lineTo(-s * 0.3, -s * 0.1); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.moveTo(0, -s * 0.3); ctx.lineTo(s * 0.12, -s * 0.06); ctx.lineTo(0, s * 0.2); ctx.lineTo(-s * 0.1, -s * 0.06); ctx.closePath(); ctx.fill(); },
    anger(ctx, s) { ctx.strokeStyle = '#e2413a'; ctx.lineWidth = s * 0.1; for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2); ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 0.34); ctx.quadraticCurveTo(s * 0.1, -s * 0.1, s * 0.34, -s * 0.08); ctx.stroke(); ctx.restore(); } },
    note(ctx, s) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(-s * 0.1, s * 0.25, s * 0.14, s * 0.1, -0.4, 0, 6.283); ctx.fill(); ctx.fillRect(s * 0.02, -s * 0.38, s * 0.06, s * 0.62); ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 0.38); ctx.quadraticCurveTo(s * 0.35, -s * 0.2, s * 0.25, s * 0.02); ctx.lineWidth = s * 0.07; ctx.strokeStyle = INK; ctx.stroke(); },
    zzz(ctx, s) { RR.Letter.draw(ctx, 'Z', 0, s * 0.3, s * 0.6, { fill: '#c9d8ff', shadow: false }); },
    star(ctx, s) { RR.FX.starPath(ctx, 0, 0, s * 0.42, -Math.PI / 2, 5, 0.45); sw(ctx, s * 0.1); ctx.stroke(); ctx.fillStyle = '#ffd23a'; ctx.fill(); },
    coin(ctx, s) { sw(ctx, s * 0.1); ctx.fillStyle = '#f5c531'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.32, s * 0.36, 0, 0, 6.283); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.ellipse(-s * 0.06, -s * 0.06, s * 0.14, s * 0.2, 0, 0, 6.283); ctx.fill(); },
    cage(ctx, s) { sw(ctx, s * 0.09); ctx.strokeStyle = INK; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.14, -s * 0.36); ctx.lineTo(i * s * 0.14, s * 0.36); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.36); ctx.lineTo(s * 0.36, -s * 0.36); ctx.moveTo(-s * 0.36, s * 0.36); ctx.lineTo(s * 0.36, s * 0.36); ctx.stroke(); },
    fire(ctx, s) { RR.BG && RR.BG.flame(ctx, 0, s * 0.4, s * 0.55, RR.Time.real * 60, 0); },
    shield(ctx, s) { sw(ctx, s * 0.1); ctx.fillStyle = '#3a55c9'; ctx.beginPath(); ctx.moveTo(-s * 0.32, -s * 0.36); ctx.lineTo(s * 0.32, -s * 0.36); ctx.lineTo(s * 0.3, s * 0.05); ctx.quadraticCurveTo(0, s * 0.45, 0, s * 0.45); ctx.quadraticCurveTo(-s * 0.3, s * 0.05, -s * 0.3, s * 0.05); ctx.closePath(); ctx.stroke(); ctx.fill(); },
    horn(ctx, s) { sw(ctx, s * 0.1); ctx.fillStyle = '#d99c52'; ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.05); ctx.quadraticCurveTo(0, -s * 0.1, s * 0.4, -s * 0.35); ctx.lineTo(s * 0.4, s * 0.35); ctx.quadraticCurveTo(0, s * 0.1, -s * 0.4, s * 0.08); ctx.closePath(); ctx.stroke(); ctx.fill(); },
    stink(ctx, s) { ctx.strokeStyle = '#8fbf4a'; ctx.lineWidth = s * 0.09; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.2, s * 0.35); ctx.bezierCurveTo(i * s * 0.2 - s * 0.15, s * 0.1, i * s * 0.2 + s * 0.15, -s * 0.1, i * s * 0.2, -s * 0.38); ctx.stroke(); } },
    tome(ctx, s) { sw(ctx, s * 0.1); ctx.fillStyle = '#8a4fd1'; ctx.beginPath(); ctx.rect(-s * 0.3, -s * 0.38, s * 0.6, s * 0.76); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#f5c531'; ctx.fillRect(-s * 0.3, -s * 0.38, s * 0.08, s * 0.76); ctx.beginPath(); ctx.arc(s * 0.04, 0, s * 0.12, 0, 6.283); ctx.fill(); },
    chicken(ctx, s) { sw(ctx, s * 0.09); ctx.fillStyle = '#fbf6ec'; ctx.beginPath(); ctx.ellipse(0, s * 0.05, s * 0.3, s * 0.24, 0, 0, 6.283); ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.arc(s * 0.22, -s * 0.18, s * 0.14, 0, 6.283); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#e2413a'; ctx.beginPath(); ctx.arc(s * 0.22, -s * 0.34, s * 0.06, 0, 6.283); ctx.fill(); ctx.fillStyle = '#f5b52e'; ctx.beginPath(); ctx.moveTo(s * 0.34, -s * 0.2); ctx.lineTo(s * 0.46, -s * 0.15); ctx.lineTo(s * 0.34, -s * 0.1); ctx.fill(); },
    key(ctx, s) { sw(ctx, s * 0.1); ctx.fillStyle = '#f5c531'; ctx.beginPath(); ctx.arc(-s * 0.18, 0, s * 0.16, 0, 6.283); ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.rect(-s * 0.04, -s * 0.05, s * 0.42, s * 0.1); ctx.stroke(); ctx.fill(); },
    lock(ctx, s) {
      sw(ctx, s * 0.1); ctx.beginPath(); ctx.arc(0, -s * 0.12, s * 0.2, Math.PI, 0); ctx.lineTo(s * 0.2, s * 0.02); ctx.moveTo(-s * 0.2, s * 0.02); ctx.lineTo(-s * 0.2, -s * 0.12);
      ctx.lineWidth = s * 0.2; ctx.stroke(); ctx.lineWidth = s * 0.09; ctx.strokeStyle = '#b9c3d6'; ctx.stroke();
      sw(ctx, s * 0.1); ctx.fillStyle = '#f5c531'; ctx.beginPath(); RR.UI.rrect(ctx, -s * 0.32, -s * 0.04, s * 0.64, s * 0.46, s * 0.08); ctx.stroke(); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, s * 0.14, s * 0.07, 0, 6.283); ctx.fill(); ctx.fillRect(-s * 0.025, s * 0.15, s * 0.05, s * 0.14);
    },
    dice(ctx, s) {
      sw(ctx, s * 0.1); ctx.save(); ctx.rotate(-0.18); ctx.fillStyle = '#fffaf0'; ctx.beginPath(); RR.UI.rrect(ctx, -s * 0.34, -s * 0.34, s * 0.68, s * 0.68, s * 0.14); ctx.stroke(); ctx.fill();
      ctx.fillStyle = '#e2413a'; for (const [px, py] of [[-0.17, -0.17], [0.17, -0.17], [0, 0], [-0.17, 0.17], [0.17, 0.17]]) { ctx.beginPath(); ctx.arc(px * s, py * s, s * 0.065, 0, 6.283); ctx.fill(); }
      ctx.restore();
    },
    thumb(ctx, s) { sw(ctx, s * 0.1); ctx.fillStyle = '#b9c3d6'; ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.26, s * 0.22, 0, 0, 6.283); ctx.stroke(); ctx.fill(); ctx.beginPath(); ctx.ellipse(-s * 0.06, -s * 0.22, s * 0.08, s * 0.16, 0, 0, 6.283); ctx.stroke(); ctx.fill(); },
  };
  function draw(ctx, id, x, y, s) { const f = D[id]; if (!f) return; ctx.save(); ctx.translate(x, y); f(ctx, s); ctx.restore(); }
  /** pictogram speech bubble with up to 3 icons */
  function bubble(ctx, x, y, icons, o = {}) {
    const s = o.size || 54, n = icons.length, w = n * s * 0.95 + 30, h = s + 26, pop = o.pop ?? 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop);
    const bx = -w / 2, by = -h - 26;
    ctx.beginPath(); RR.UI.rrect(ctx, bx, by, w, h, 26);
    ctx.moveTo(-12, by + h - 2); ctx.lineTo(o.tail ?? 4, -4); ctx.lineTo(14, by + h - 2);
    ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.beginPath(); RR.UI.rrect(ctx, bx, by, w, h, 26); ctx.fillStyle = '#fffaf0'; ctx.fill();
    for (let i = 0; i < n; i++) draw(ctx, icons[i], bx + 15 + s * 0.95 * (i + 0.5), by + h / 2, s * (1 + 0.06 * Math.sin(RR.Time.real * 8 + i)));
    ctx.restore();
  }
  return { draw, bubble, D };
})();
