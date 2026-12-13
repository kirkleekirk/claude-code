/* Rampart Rumble — FX: pooled particles (no per-frame allocation), impact stars, sparks,
   dust puffs, debris, goo, rings, smoke, embers, leaves, twinkles, floating numbers,
   and sub-frame weapon trails. World-2D space: (x, y) = projected lane position. */
'use strict';

RR.FX = (function () {
  const INK = RR.INK;
  const pool = RR.Pool(() => ({
    type: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 1, life: 0, max: 1, size: 1, rot: 0, vr: 0,
    col: '#fff', col2: '#fff', ground: 1e9, bounce: 0, layer: 1, ambient: false, text: '', shape: 0, scale: 1, data: 0,
  }), 900);
  const T = { SPARK: 1, STAR: 2, RING: 3, DUST: 4, DEBRIS: 5, GOO: 6, SMOKE: 7, EMBER: 8, LEAF: 9, TWINKLE: 10, TEXT: 11, FLASH: 12, STREAK: 13, PUFF: 14, SHARD: 15, NOTE: 16, ICON: 17 };
  let frozen = false;

  function spawn(type, x, y, o) {
    const p = pool.spawn();
    p.type = type; p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.g = 0; p.drag = 1; p.life = 0; p.max = 20; p.size = 10;
    p.rot = 0; p.vr = 0; p.col = '#ffffff'; p.col2 = '#ffd25a'; p.ground = 1e9; p.bounce = 0; p.layer = 1;
    p.ambient = false; p.text = ''; p.shape = 0; p.scale = 1; p.data = 0;
    if (o) Object.assign(p, o);
    return p;
  }

  /* ---------------------------------------------------------------- recipes */
  const X = {
    /** the five-layer impact burst; power 0..2; dir = attacker facing */
    impact(x, y, power, dir, col = '#ffffff', col2 = '#ffd25a') {
      spawn(T.STAR, x, y, { max: 9 + power * 3, size: 46 + power * 26, rot: RR.R(-0.5, 0.5), col, col2, layer: 2 });
      spawn(T.FLASH, x, y, { max: 5, size: 70 + power * 40, layer: 2 });
      const n = 6 + Math.round(power * 6);
      for (let i = 0; i < n; i++) {
        const a = (dir > 0 ? 0 : Math.PI) + RR.R(-1.1, 1.1) - 0.25;
        const sp = RR.R(9, 20) * (0.8 + power * 0.4);
        spawn(T.SPARK, x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, drag: 0.84, g: 0.25, max: RR.R(8, 14) | 0, size: RR.R(3, 5.5), col: i % 3 ? col2 : '#fff6d0', layer: 2 });
      }
      if (power > 0.9) spawn(T.RING, x, y, { max: 12, size: 30 + power * 30, col: '#fff6d0', layer: 2 });
    },
    spark(x, y, n, col = '#ffe27a', speed = 12) {
      for (let i = 0; i < n; i++) {
        const a = RR.R(0, Math.PI * 2), sp = RR.R(0.4, 1) * speed;
        spawn(T.SPARK, x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.86, g: 0.2, max: RR.R(8, 16) | 0, size: RR.R(2.5, 4.5), col, layer: 2 });
      }
    },
    blockSpark(x, y, dir) {
      for (let i = 0; i < 10; i++) {
        const a = (dir > 0 ? Math.PI : 0) + RR.R(-1, 1);
        spawn(T.SPARK, x, y, { vx: Math.cos(a) * RR.R(6, 16), vy: Math.sin(a) * RR.R(6, 16) - 3, drag: 0.85, g: 0.35, max: RR.R(10, 18) | 0, size: RR.R(2.5, 4), col: i % 2 ? '#bfe9ff' : '#ffffff', layer: 2 });
      }
      spawn(T.STAR, x, y, { max: 8, size: 40, col: '#e9f8ff', col2: '#7fd0ff', layer: 2, rot: RR.R(0, 1) });
    },
    dust(x, y, n = 3, spread = 30, size = 16, col = '#efe2c4') {
      for (let i = 0; i < n; i++) {
        spawn(T.DUST, x + RR.R(-spread, spread), y + RR.R(-4, 3), { vx: RR.R(-1.6, 1.6), vy: RR.R(-1.4, -0.2), drag: 0.92, max: RR.R(22, 34) | 0, size: RR.R(0.7, 1.2) * size, col, layer: 0 });
      }
    },
    /** directional dust (landing / skid / footstep) */
    dustBurst(x, y, power = 1, col = '#efe2c4') {
      for (let i = 0; i < 4 + power * 4; i++) {
        const s = i % 2 ? 1 : -1;
        spawn(T.DUST, x + s * RR.R(8, 26), y + RR.R(-3, 2), { vx: s * RR.R(1.5, 4.5) * power, vy: RR.R(-1.8, -0.4), drag: 0.9, max: RR.R(20, 30) | 0, size: RR.R(12, 20) * (0.7 + power * 0.3), col, layer: 0 });
      }
    },
    debris(x, y, n, col, ground, power = 1) {
      for (let i = 0; i < n; i++) {
        spawn(T.DEBRIS, x + RR.R(-12, 12), y + RR.R(-12, 12), {
          vx: RR.R(-7, 7) * power, vy: RR.R(-13, -5) * power, g: 0.6, drag: 0.99, max: RR.R(50, 80) | 0,
          size: RR.R(6, 13), rot: RR.R(0, 6), vr: RR.R(-0.4, 0.4), col, ground: ground + RR.R(-10, 10), bounce: 0.4, layer: 1, shape: (Math.random() * 3) | 0,
        });
      }
    },
    goo(x, y, n, col, ground, dir = 0) {
      for (let i = 0; i < n; i++) {
        spawn(T.GOO, x, y, { vx: RR.R(-5, 5) + dir * 4, vy: RR.R(-10, -3), g: 0.55, max: RR.R(40, 60) | 0, size: RR.R(5, 11), col, ground: ground + RR.R(-8, 8), layer: 1 });
      }
    },
    smoke(x, y, n = 1, size = 30, col = 'rgba(94,79,90,0.5)') {
      for (let i = 0; i < n; i++) spawn(T.SMOKE, x + RR.R(-8, 8), y, { vx: RR.R(-0.4, 0.6), vy: RR.R(-1.6, -0.8), drag: 0.99, max: RR.R(70, 110) | 0, size: size * RR.R(0.7, 1.2), col, layer: 1, rot: RR.R(0, 6) });
    },
    puff(x, y, size = 60, col = '#ffffff', n = 8) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        spawn(T.PUFF, x + Math.cos(a) * size * 0.3, y + Math.sin(a) * size * 0.2, { vx: Math.cos(a) * 3, vy: Math.sin(a) * 2 - 1, drag: 0.88, max: 26, size: size * RR.R(0.35, 0.5), col, layer: 2 });
      }
    },
    ring(x, y, size, col = '#fff6d0', max = 14, width = 10) { spawn(T.RING, x, y, { max, size, col, layer: 2, data: width }); },
    twinkle(x, y) { spawn(T.TWINKLE, x, y, { max: 40, size: 34, layer: 2 }); },
    shards(x, y, n, col = '#cfefff', ground = 1e9) {
      for (let i = 0; i < n; i++) spawn(T.SHARD, x, y, { vx: RR.R(-9, 9), vy: RR.R(-12, -2), g: 0.5, max: RR.R(30, 50) | 0, size: RR.R(6, 12), rot: RR.R(0, 6), vr: RR.R(-0.3, 0.3), col, ground, bounce: 0.3, layer: 2 });
    },
    /** floating combat text: kind 'dmg' | 'crit' | 'hurt' | 'heal' | 'mana' | 'info' | 'big' */
    number(x, y, text, kind = 'dmg') {
      const cfg = {
        dmg: ['#ffffff', 34], crit: ['#ffd23a', 50], hurt: ['#ff5a4a', 36], heal: ['#7dff7a', 34],
        mana: ['#7fd8ff', 32], info: ['#ffe9b0', 34], big: ['#ffb02e', 64], gold: ['#ffd23a', 30], xp: ['#c9a2ff', 30],
      }[kind] || ['#fff', 34];
      if (RR.Settings && RR.Settings.data.dmgNumbers === false && (kind === 'dmg' || kind === 'crit' || kind === 'hurt')) return;
      spawn(T.TEXT, x + RR.R(-16, 16), y + RR.R(-8, 8), { vx: RR.R(-0.8, 0.8), vy: -4.2, drag: 0.88, max: kind === 'big' ? 70 : 40, size: cfg[1], col: cfg[0], text: String(text), layer: 3, data: kind === 'crit' ? 1 : 0 });
    },
    note(x, y, icon, max = 60) { spawn(T.ICON, x, y, { vy: -0.9, drag: 0.98, max, size: 40, text: icon, layer: 3 }); },
    ember(x, y, o) { return spawn(T.EMBER, x, y, Object.assign({ vx: RR.R(-0.4, 0.4), vy: RR.R(-1.6, -0.6), max: RR.R(60, 120) | 0, size: RR.R(1.5, 3.2), col: '#ffb43a', ambient: true, layer: 2 }, o)); },
    leaf(x, y, o) { return spawn(T.LEAF, x, y, Object.assign({ vx: RR.R(-1.5, -0.3), vy: RR.R(0.6, 1.4), max: 400, size: RR.R(7, 11), rot: RR.R(0, 6), vr: RR.R(-0.08, 0.08), col: '#d9a23a', ambient: true, layer: 2 }, o)); },
  };

  /* ---------------------------------------------------------------- update */
  function update(ambientOnly) {
    pool.each(p => {
      if (ambientOnly && !p.ambient && p.type !== T.TEXT) return;
      p.life++;
      if (p.life >= p.max) { p.alive = false; return; }
      p.vx *= p.drag; p.vy *= p.drag; p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (p.y > p.ground && p.vy > 0) {
        p.y = p.ground;
        if (p.type === T.GOO) { p.vy = 0; p.vx = 0; p.g = 0; p.data = 1; }
        else { p.vy *= -p.bounce; p.vx *= 0.7; p.vr *= 0.6; if (Math.abs(p.vy) < 1) { p.vy = 0; p.g = 0; } }
      }
      if (p.type === T.LEAF) { p.vx += Math.sin((p.life + p.data) * 0.05) * 0.03; }
      if (p.type === T.EMBER) { p.vx += Math.sin((p.life + p.x) * 0.08) * 0.04; }
    });
  }

  /* ------------------------------------------------------------------ draw */
  function starPath(ctx, x, y, r, rot, n = 8, inner = 0.42) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r * inner * (0.85 + 0.3 * ((i * 7) % 3) / 3) : r * (0.8 + 0.4 * ((i * 5) % 4) / 4);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  /* puff clouds: one shared ink silhouette, then a dusty shadow tone and the lit tone, so a ring
     of puffs reads as a single matte cel-shaded cloud rather than a pile of glossy bubbles. The
     cloud never goes translucent (that would show every circle again): it swells, then shrinks away. */
  function puffR(p) {
    const u = p.life / p.max, r = p.size * (0.6 + RR.Ease.outCubic(Math.min(u, 0.6) / 0.6) * 0.75);
    return u < 0.6 ? r : r * (1 - RR.Ease.inQuad((u - 0.6) / 0.4));
  }
  const PUFF_SH = new Map();
  const puffShadow = col => { let s = PUFF_SH.get(col); if (!s) PUFF_SH.set(col, s = RR.Color.mix(col, '#7d6f62', 0.38)); return s; };
  function drawPuffs(ctx, layer, x0, x1) {
    const list = [];
    pool.each(p => { if (p.type === T.PUFF && p.layer === layer && p.x >= x0 && p.x <= x1) list.push(p); });
    if (!list.length) return;
    ctx.fillStyle = INK;
    for (const p of list) { const r = puffR(p); if (r > 0.5) { ctx.beginPath(); ctx.arc(p.x, p.y, r + 3, 0, 6.283); ctx.fill(); } }
    for (const p of list) { const r = puffR(p); if (r > 0.5) { ctx.fillStyle = puffShadow(p.col); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill(); } }
    for (const p of list) {
      const r = puffR(p);
      if (r > 0.5) { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x - r * 0.14, p.y - r * 0.18, r * 0.8, 0, 6.283); ctx.fill(); }
    }
  }
  function draw(ctx, layer, cam) {
    const x0 = cam ? cam.left - 200 : -1e9, x1 = cam ? cam.right + 200 : 1e9;
    drawPuffs(ctx, layer, x0, x1);
    pool.each(p => {
      if (p.layer !== layer || p.x < x0 || p.x > x1) return;
      const u = p.life / p.max;
      switch (p.type) {
        case T.SPARK: {
          const len = Math.hypot(p.vx, p.vy) * 1.6 + p.size;
          const a = Math.atan2(p.vy, p.vx);
          ctx.lineCap = 'round';
          ctx.strokeStyle = p.col; ctx.lineWidth = p.size * (1 - u * 0.7);
          ctx.beginPath(); ctx.moveTo(p.x - Math.cos(a) * len, p.y - Math.sin(a) * len); ctx.lineTo(p.x, p.y); ctx.stroke();
          break;
        }
        case T.STAR: {
          const s = u < 0.3 ? RR.Ease.outBackBig(u / 0.3) : 1 - RR.Ease.inQuad((u - 0.3) / 0.7) * 0.6;
          const r = p.size * s;
          ctx.lineJoin = 'round';
          starPath(ctx, p.x, p.y, r, p.rot, 7, 0.45); ctx.fillStyle = INK; ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); ctx.fill();
          starPath(ctx, p.x, p.y, r, p.rot, 7, 0.45); ctx.fillStyle = p.col2; ctx.fill();
          starPath(ctx, p.x, p.y, r * 0.62, p.rot + 0.2, 7, 0.5); ctx.fillStyle = p.col; ctx.fill();
          break;
        }
        case T.FLASH: {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - u) * 0.55;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(1, 'rgba(255,200,120,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill(); ctx.restore();
          break;
        }
        case T.RING: {
          const r = p.size * (0.3 + RR.Ease.outCubic(u) * 1.4);
          ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = p.col; ctx.lineWidth = (p.data || 10) * (1 - u) + 1;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.45, 0, 0, 6.283); ctx.stroke(); ctx.restore();
          break;
        }
        case T.DUST: {
          // soft cartoon dust: a little cluster of puffs, shadow tone under a lit tone, no line
          const r = p.size * (0.45 + RR.Ease.outCubic(u) * 0.85);
          const a = (u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88) * 0.8;
          ctx.save(); ctx.globalAlpha = a;
          ctx.fillStyle = RR.Color.shade(p.col).shadow;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.arc(p.x + r * 0.8, p.y + r * 0.15, r * 0.7, 0, 6.283); ctx.arc(p.x - r * 0.75, p.y + r * 0.2, r * 0.6, 0, 6.283); ctx.fill();
          ctx.fillStyle = p.col;
          ctx.beginPath(); ctx.arc(p.x - r * 0.12, p.y - r * 0.16, r * 0.82, 0, 6.283); ctx.arc(p.x + r * 0.66, p.y, r * 0.52, 0, 6.283); ctx.arc(p.x - r * 0.85, p.y + r * 0.08, r * 0.42, 0, 6.283); ctx.fill();
          ctx.restore();
          break;
        }
        case T.PUFF: break; // drawn together in drawPuffs so overlapping puffs merge into one cloud
        case T.DEBRIS: case T.SHARD: {
          const a = u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1;
          ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          const s = p.size;
          ctx.beginPath();
          if (p.type === T.SHARD) { ctx.moveTo(0, -s); ctx.lineTo(s * 0.5, 0); ctx.lineTo(0, s * 0.7); ctx.lineTo(-s * 0.4, 0); }
          else if (p.shape === 0) ctx.rect(-s / 2, -s / 3, s, s * 0.66);
          else if (p.shape === 1) { ctx.moveTo(-s / 2, s / 2); ctx.lineTo(0, -s / 2); ctx.lineTo(s / 2, s / 3); }
          else { ctx.moveTo(-s / 2, -s / 4); ctx.lineTo(s / 3, -s / 2); ctx.lineTo(s / 2, s / 4); ctx.lineTo(-s / 4, s / 2); }
          ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = p.col; ctx.fill();
          ctx.restore();
          break;
        }
        case T.GOO: {
          const a = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1;
          ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.strokeStyle = INK; ctx.lineWidth = 3;
          ctx.beginPath();
          if (p.data) ctx.ellipse(p.x, p.y, p.size * 1.3, p.size * 0.45, 0, 0, 6.283);
          else ctx.arc(p.x, p.y, p.size * 0.6, 0, 6.283);
          ctx.stroke(); ctx.fill(); ctx.restore();
          break;
        }
        case T.SMOKE: {
          const r = p.size * (0.6 + u * 1.2);
          ctx.save(); ctx.globalAlpha = (u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8) * 0.8; ctx.fillStyle = p.col;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill(); ctx.restore();
          break;
        }
        case T.EMBER: {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(u * Math.PI);
          ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill();
          ctx.globalAlpha *= 0.35; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 3, 0, 6.283); ctx.fill(); ctx.restore();
          break;
        }
        case T.LEAF: {
          const a = Math.min(1, (p.max - p.life) / 30);
          ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.55 + 0.45 * Math.sin(p.life * 0.1 + p.data));
          ctx.beginPath(); ctx.moveTo(-p.size, 0); ctx.quadraticCurveTo(0, -p.size * 0.7, p.size, 0); ctx.quadraticCurveTo(0, p.size * 0.7, -p.size, 0);
          ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = p.col; ctx.fill(); ctx.restore();
          break;
        }
        case T.TWINKLE: {
          const s = Math.sin(u * Math.PI) * p.size;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(u * 3);
          RR.Pen.glint(ctx, 0, 0, s + 4, INK); RR.Pen.glint(ctx, 0, 0, s, '#fffbe0');
          ctx.restore();
          break;
        }
        case T.TEXT: {
          const pop = u < 0.18 ? RR.Ease.outBackBig(u / 0.18) : 1;
          const a = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
          const shake = p.data && u < 0.4 ? Math.sin(p.life * 2.2) * 3 * (1 - u / 0.4) : 0;
          ctx.save(); ctx.translate(p.x + shake, p.y); ctx.scale(pop, pop);
          RR.Letter.draw(ctx, p.text, 0, 0, p.size, { fill: p.col, alpha: a, rotate: p.data ? -0.08 : 0, weight: 0.2 });
          ctx.restore();
          break;
        }
        case T.ICON: {
          const a = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
          const pop = u < 0.15 ? RR.Ease.outBackBig(u / 0.15) : 1;
          ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.scale(pop, pop);
          RR.Icons && RR.Icons.draw(ctx, p.text, 0, 0, p.size);
          ctx.restore();
          break;
        }
      }
    });
  }

  /* --------------------------------------------------------------- trails
     A trail stores blade samples (grip + tip) recorded at sub-frame times, so the wedge
     follows the real arc of the swing. Drawn as a tapered additive wedge. */
  function Trail(n = 40) {
    const tr = { n, gx: new Float32Array(n), gy: new Float32Array(n), tx: new Float32Array(n), ty: new Float32Array(n), age: new Float32Array(n), count: 0, head: 0, col: '#9fd8ff', active: false };
    tr.add = (gx, gy, tx, ty) => {
      const i = tr.head; tr.gx[i] = gx; tr.gy[i] = gy; tr.tx[i] = tx; tr.ty[i] = ty; tr.age[i] = 0;
      tr.head = (tr.head + 1) % n; tr.count = Math.min(n, tr.count + 1);
    };
    tr.tick = () => { for (let i = 0; i < n; i++) tr.age[i] += 1; while (tr.count > 0 && tr.age[(tr.head - tr.count + n) % n] > 7) tr.count--; };
    tr.clear = () => { tr.count = 0; };
    /* a thin crescent hugging the tip arc: fresh samples span the outer ~30% of the blade,
       older ones shrink toward the tip, so the smear tapers into its tail */
    tr.draw = (ctx, inner = 0.7) => {
      if (tr.count < 2) return;
      const pts = [];
      for (let k = tr.count - 1; k >= 0; k--) {
        const i = (tr.head - 1 - k + n * 2) % n;
        const w = 1 - tr.age[i] / 8;
        if (w <= 0) continue;
        const f = 1 - (1 - inner) * w;
        pts.push([tr.tx[i], tr.ty[i], tr.gx[i] + (tr.tx[i] - tr.gx[i]) * f, tr.gy[i] + (tr.ty[i] - tr.gy[i]) * f]);
      }
      if (pts.length < 2) return;
      ctx.save(); ctx.lineJoin = 'round';
      const band = (k, col, alpha) => {
        ctx.beginPath();
        for (let j = 0; j < pts.length; j++) { const p = pts[j]; j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
        for (let j = pts.length - 1; j >= 0; j--) { const p = pts[j]; ctx.lineTo(p[0] + (p[2] - p[0]) * k, p[1] + (p[3] - p[1]) * k); }
        ctx.closePath(); ctx.globalAlpha = alpha; ctx.fillStyle = col; ctx.fill();
      };
      band(1, tr.col, 0.5);
      band(0.55, '#ffffff', 0.9);
      ctx.restore();
    };
    return tr;
  }

  return { T, spawn, X, update, draw, pool, Trail, starPath, clear: () => pool.clear(), set frozen(v) { frozen = v; } };
})();
