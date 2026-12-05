/* THE JUPITER 2011 INCIDENT — engine: world, raycaster, lighting, entities, Kies AI, player. */
(function () {
  'use strict';
  const JI = window.JI;
  const U = JI.util;
  const W = JI.W, H = JI.H;
  const PLANE = 0.66;
  const FOCAL = W / (2 * PLANE);
  const LMR = 4; // light samples per cell
  const TS = 64; // texture size
  const MAX_ELEV = Math.PI / 3;
  const SKY_W = 1024, SKY_H = 320;

  // ===================================================================
  //                               WORLD
  // ===================================================================
  class World {
    constructor(def) {
      this.def = def;
      this.name = def.name;
      this.w = def.w;
      this.h = def.h;
      const n = this.w * this.h;
      this.texList = [null];
      this.texIndex = new Map();
      this.wall = new Uint16Array(n);
      this.floor = new Uint16Array(n);
      this.ceil = new Uint16Array(n);
      for (let i = 0; i < n; i++) {
        this.wall[i] = this.ti(def.wall[i]);
        this.floor[i] = this.ti(def.floor[i]);
        this.ceil[i] = this.ti(def.ceil[i]);
      }
      this.doorAt = new Int16Array(n).fill(-1);
      this.doors = def.doors.map((d, k) => {
        const w = this.w;
        const solid = (x, y) => x < 0 || y < 0 || x >= this.w || y >= this.h || this.wall[y * w + x] > 0;
        const door = Object.assign({}, d, {
          open: d.startOpen ? 1 : 0,
          target: d.startOpen ? 1 : 0,
          tex: this.ti(d.tex),
          vertical: solid(d.x, d.y - 1) && solid(d.x, d.y + 1),
          locked: !!d.locked,
        });
        this.doorAt[d.y * w + d.x] = k;
        return door;
      });
      this.doorById = {};
      for (const d of this.doors) this.doorById[d.id] = d;
      this.marks = def.marks;
      this.regions = def.regions;
      this.uses = Object.assign({}, def.uses);
      this.sky = JI.art.sky[def.sky];
      this.ambient = def.ambient.slice();
      this.baseAmbient = def.ambient.slice();
      this.fog = def.fog.map((v) => v * 255);
      this.fogDensity = def.fogDensity;
      this.entities = [];
      this.byId = {};
      this.flow = new Int16Array(n).fill(-1);
      this.queue = new Int32Array(n);
      this.alarm = 0;
      this.flicker = 1;
      this.lightning = 0;
      this.buildLightmaps();
    }
    ti(key) {
      if (!key) return 0;
      let i = this.texIndex.get(key);
      if (i === undefined) {
        const t = JI.art.tex[key];
        if (!t) throw new Error('missing texture ' + key);
        i = this.texList.length;
        this.texList.push(t);
        this.texIndex.set(key, i);
      }
      return i;
    }
    inb(x, y) {
      return x >= 0 && y >= 0 && x < this.w && y < this.h;
    }
    setWall(x, y, key) {
      this.wall[y * this.w + x] = this.ti(key);
    }
    walkable(x, y) {
      if (!this.inb(x, y)) return false;
      const i = y * this.w + x;
      if (this.wall[i] || !this.floor[i]) return false;
      const d = this.doorAt[i];
      if (d >= 0 && this.doors[d].open < 0.9) return false;
      return true;
    }
    // ---------- lighting ----------
    buildLightmaps() {
      const LW = (this.LW = this.w * LMR), LH = (this.LH = this.h * LMR);
      this.groups = {};
      for (const L of this.def.lights) {
        const arr = this.groups[L.group] || (this.groups[L.group] = new Float32Array(LW * LH * 3));
        const r = L.radius;
        const x0 = Math.max(0, Math.floor((L.x - r) * LMR)), x1 = Math.min(LW - 1, Math.ceil((L.x + r) * LMR));
        const y0 = Math.max(0, Math.floor((L.y - r) * LMR)), y1 = Math.min(LH - 1, Math.ceil((L.y + r) * LMR));
        for (let sy = y0; sy <= y1; sy++)
          for (let sx = x0; sx <= x1; sx++) {
            const wx = (sx + 0.5) / LMR, wy = (sy + 0.5) / LMR;
            const d = Math.hypot(wx - L.x, wy - L.y);
            if (d >= r) continue;
            if (this.wall[Math.floor(wy) * this.w + Math.floor(wx)]) continue;
            if (!this.los(L.x, L.y, wx, wy, false)) continue;
            let f = 1 - d / r;
            f = f * f * (L.intensity || 1);
            const k = (sy * LW + sx) * 3;
            arr[k] += L.col[0] * f;
            arr[k + 1] += L.col[1] * f;
            arr[k + 2] += L.col[2] * f;
          }
      }
      this.lm = new Float32Array(LW * LH * 3);
      this.combine(0, 1);
    }
    combine(alarmF, flickerF) {
      const lm = this.lm, b = this.groups.base, a = this.groups.alarm, f = this.groups.flicker;
      for (let i = 0; i < lm.length; i++) lm[i] = (b ? b[i] : 0) + (a ? a[i] * alarmF : 0) + (f ? f[i] * flickerF : 0);
    }
    lmIndex(x, y) {
      let sx = Math.floor(x * LMR), sy = Math.floor(y * LMR);
      if (sx < 0) sx = 0;
      else if (sx >= this.LW) sx = this.LW - 1;
      if (sy < 0) sy = 0;
      else if (sy >= this.LH) sy = this.LH - 1;
      return (sy * this.LW + sx) * 3;
    }
    brightness(x, y) {
      const k = this.lmIndex(x, y);
      return (this.lm[k] + this.lm[k + 1] + this.lm[k + 2]) / 3 + (this.ambient[0] + this.ambient[1] + this.ambient[2]) / 3;
    }
    // line of sight through the grid; walls block, doors optionally
    los(x0, y0, x1, y1, doorsBlock = true) {
      let mx = Math.floor(x0), my = Math.floor(y0);
      const ex = Math.floor(x1), ey = Math.floor(y1);
      const dx = x1 - x0, dy = y1 - y0;
      const sX = dx > 0 ? 1 : -1, sY = dy > 0 ? 1 : -1;
      const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity, tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity;
      let tmx = dx !== 0 ? (dx > 0 ? mx + 1 - x0 : x0 - mx) * tdx : Infinity;
      let tmy = dy !== 0 ? (dy > 0 ? my + 1 - y0 : y0 - my) * tdy : Infinity;
      for (let i = 0; i < 256; i++) {
        if (mx === ex && my === ey) return true;
        if (tmx < tmy) {
          if (tmx > 1) return true;
          tmx += tdx;
          mx += sX;
        } else {
          if (tmy > 1) return true;
          tmy += tdy;
          my += sY;
        }
        if (!this.inb(mx, my)) return false;
        const i2 = my * this.w + mx;
        if (this.wall[i2]) return false;
        if (doorsBlock) {
          const d = this.doorAt[i2];
          if (d >= 0 && this.doors[d].open < 0.6) return false;
        }
      }
      return true;
    }
    // BFS distance field from a cell (used by Kies and followers)
    computeFlow(px, py) {
      const w = this.w, f = this.flow, q = this.queue;
      f.fill(-1);
      const sx = Math.floor(px), sy = Math.floor(py);
      if (!this.inb(sx, sy)) return;
      let head = 0, tail = 0;
      const s = sy * w + sx;
      f[s] = 0;
      q[tail++] = s;
      while (head < tail) {
        const c = q[head++];
        const cx = c % w, cy = (c / w) | 0, d = f[c] + 1;
        if (cx > 0 && f[c - 1] < 0 && this.walkable(cx - 1, cy)) (f[c - 1] = d), (q[tail++] = c - 1);
        if (cx < w - 1 && f[c + 1] < 0 && this.walkable(cx + 1, cy)) (f[c + 1] = d), (q[tail++] = c + 1);
        if (cy > 0 && f[c - w] < 0 && this.walkable(cx, cy - 1)) (f[c - w] = d), (q[tail++] = c - w);
        if (cy < this.h - 1 && f[c + w] < 0 && this.walkable(cx, cy + 1)) (f[c + w] = d), (q[tail++] = c + w);
      }
    }
    flowAt(x, y) {
      return this.inb(x, y) ? this.flow[y * this.w + x] : -1;
    }
    // ---------- entities ----------
    add(e) {
      if (!(e instanceof Entity)) e = new Entity(e);
      this.entities.push(e);
      if (e.id) this.byId[e.id] = e;
      return e;
    }
    get(id) {
      return this.byId[id];
    }
    remove(idOrE) {
      const e = typeof idOrE === 'string' ? this.byId[idOrE] : idOrE;
      if (!e) return;
      e.dead = true;
      if (e.id && this.byId[e.id] === e) delete this.byId[e.id];
    }
    region(name) {
      return this.regions[name];
    }
    inRegion(name, x, y) {
      const r = this.regions[name];
      if (!r) return false;
      return x >= r[0] && x < r[2] + 1 && y >= r[1] && y < r[3] + 1;
    }
    update(dt, eng) {
      for (const d of this.doors) {
        if (d.open !== d.target) {
          const sp = dt * (d.speed || 2.2);
          d.open = d.target > d.open ? Math.min(d.target, d.open + sp) : Math.max(d.target, d.open - sp);
        }
      }
      for (const e of this.entities) if (!e.dead && e.update) e.update(dt, eng);
      if (this.entities.some((e) => e.dead)) this.entities = this.entities.filter((e) => !e.dead);
    }
  }

  // ===================================================================
  //                              ENTITIES
  // ===================================================================
  class Entity {
    constructor(o) {
      Object.assign(
        this,
        { x: 0, y: 0, z: 0, w: 0.4, h: 0.4, spr: null, kind: 'prop', visible: true, alpha: 1, tint: 0, bright: 0, t: 0, solid: false, radius: 0.25 },
        o
      );
      if (this.kind === 'npc') Object.assign(this, npcMixin);
      if (this.kind === 'kies') Object.assign(this, kiesMixin, { state: 'idle', litT: 0, jT: 0, anT: 0, hp: this.hp || 3, cool: 0 });
      if (this.kind === 'particle') this.update = particleUpdate;
      if (this.kind === 'pickup' && !this.update) this.update = pickupUpdate;
    }
    sprite() {
      const s = this.spr;
      return typeof s === 'string' ? JI.art.spr[s] : s;
    }
  }

  function pickupUpdate(dt) {
    this.t += dt;
    this.z = (this.baseZ || 0.06) + Math.sin(this.t * 3) * 0.025;
  }
  function particleUpdate(dt, eng) {
    this.t += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vz -= 6 * dt;
    this.z += this.vz * dt;
    if (this.z < 0) {
      this.z = 0;
      this.vz *= -0.35;
      this.vx *= 0.6;
      this.vy *= 0.6;
    }
    if (!eng.world.walkable(Math.floor(this.x), Math.floor(this.y))) {
      this.vx *= -0.5;
      this.vy *= -0.5;
    }
    if (this.t > this.life) this.dead = true;
  }

  // ---------- crew NPCs ----------
  const npcMixin = {
    walkTo(points, speed = 1.6) {
      this.path = points.map((p) => ({ x: p.x, y: p.y }));
      this.speed = speed;
      return new Promise((res) => (this.onArrive = res));
    },
    update(dt, eng) {
      this.t += dt;
      let moving = false;
      if (this.path && this.path.length) {
        const p = this.path[0];
        const dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy);
        const step = this.speed * dt;
        if (d <= step) {
          this.x = p.x;
          this.y = p.y;
          this.path.shift();
          if (!this.path.length) {
            this.path = null;
            const f = this.onArrive;
            this.onArrive = null;
            if (f) f();
          }
        } else {
          this.x += (dx / d) * step;
          this.y += (dy / d) * step;
        }
        moving = true;
      } else if (this.follow) {
        const pl = eng.player;
        const d = Math.hypot(pl.x - this.x, pl.y - this.y);
        if (d > 1.7) {
          const tgt = eng.nextStep(this, 0.4);
          if (tgt) {
            const sp = Math.min(3.6, 1.2 + d * 0.6) * dt;
            const ddx = tgt.x - this.x, ddy = tgt.y - this.y, dd = Math.hypot(ddx, ddy) || 1;
            this.x += (ddx / dd) * Math.min(sp, dd);
            this.y += (ddy / dd) * Math.min(sp, dd);
            moving = true;
          }
          if (d > 9 && !eng.isVisible(this)) {
            // catch up off-screen
            const back = eng.findBehindPlayer();
            if (back) {
              this.x = back.x;
              this.y = back.y;
            }
          }
        }
      }
      const base = this.base;
      if (this.anim && !moving) {
        this.spr = this.anim[Math.floor(this.t * (this.animFps || 6)) % this.anim.length];
      } else if (base) {
        if (moving) {
          const f = Math.floor(this.t * 6) % 2;
          this.spr = base + (this.helmet ? '_hw' : '_w') + (f + 1);
        } else this.spr = this.pose || base + (this.helmet ? '_h' : '');
      }
    },
  };

  // ---------- the Kies ----------
  const kiesMixin = {
    update(dt, eng) {
      this.t += dt;
      this.anT += dt;
      if (this.fade) {
        this.alpha = Math.max(0, this.alpha - dt * 3);
        if (this.alpha <= 0) {
          this.fade = false;
          if (this.onFaded) this.onFaded();
        }
      }
      if (this.hitT > 0) this.hitT -= dt;
      this.tint = this.hitT > 0 ? 1 : 0;
      // story cutscenes freeze the hunt (scripted Kies still animate below)
      if (eng.aiPaused && this.active) return;
      if (this.state === 'retreating') return; // fading away: harmless until it comes back
      if (this.state === 'dormant') {
        this.wake -= dt;
        if (this.wake <= 0) {
          const spot = eng.pickLair(this);
          if (spot) {
            this.x = spot.x;
            this.y = spot.y;
            this.alpha = 1;
            this.visible = true;
            this.state = 'stalk';
          } else this.wake = 1;
        }
        return;
      }
      if (!this.active || this.state === 'scripted') {
        this.spr = this.pose || 'kies_idle' + ((Math.floor(this.anT * 2) % 2) + 1);
        return;
      }
      if (this.stun > 0) {
        this.stun -= dt;
        this.spr = 'kies_frozen';
        return;
      }
      const pl = eng.player;
      const dx = pl.x - this.x, dy = pl.y - this.y, d = Math.hypot(dx, dy);
      const seen = eng.isVisible(this);
      const diff = JI.settings.story ? 0.62 : 1;
      if (this.mode === 'hunter') {
        this.cool -= dt;
        const tgt = d < 1.4 ? { x: pl.x, y: pl.y } : eng.nextStep(this, 0.3);
        if (tgt && d > 0.7) this.moveToward(tgt, (this.speed || 2.3) * diff * dt, eng);
        this.spr = d < 1.3 ? 'kies_lunge' : 'kies_walk' + ((Math.floor(this.anT * 5) % 2) + 1);
        this.jT -= dt;
        if (this.jT <= 0) {
          this.jT = 0.5 + Math.random() * 0.6;
          eng.emitJingle(this, 0.8);
        }
        if (d < 0.85 && this.cool <= 0) {
          this.cool = 1.1;
          eng.hurtPlayer(this);
        }
        return;
      }
      // "angel" mode: only moves while nobody is looking at it with light
      const lit = seen && eng.isLit(this, d);
      if (lit) {
        if (this.state !== 'frozen') eng.onKiesFrozen(this);
        this.state = 'frozen';
        this.litT += dt;
        this.spr = 'kies_frozen';
        const ra = this.retreatAfter || 1.4;
        // it flickers harder the longer you stare: the cue that staring it down works
        this.alpha = 1 - 0.35 * Math.min(1, this.litT / ra) * (0.5 + 0.5 * Math.sin(this.t * 45));
        if (this.litT > ra && this.canRetreat !== false) this.retreat(eng);
        return;
      }
      this.litT = Math.max(0, this.litT - dt * 0.6);
      if (this.alpha < 1) this.alpha = Math.min(1, this.alpha + dt * 3);
      this.state = 'stalk';
      const sp = (this.speed || 1.9) * diff * (seen ? 1 : 1.15);
      const tgt = d < 1.2 ? { x: pl.x, y: pl.y } : eng.nextStep(this, 0.3);
      if (tgt) this.moveToward(tgt, sp * dt, eng);
      this.spr = 'kies_walk' + ((Math.floor(this.anT * 4) % 2) + 1);
      this.jT -= dt;
      if (this.jT <= 0) {
        this.jT = 0.35 + Math.random() * 0.5;
        eng.emitJingle(this, 1);
      }
      if (d < 0.72) eng.kiesCatch(this);
    },
    moveToward(t, step, eng) {
      const dx = t.x - this.x, dy = t.y - this.y, d = Math.hypot(dx, dy);
      if (d < 1e-4) return;
      const nx = this.x + (dx / d) * Math.min(step, d), ny = this.y + (dy / d) * Math.min(step, d);
      if (eng.world.walkable(Math.floor(nx), Math.floor(ny))) {
        this.x = nx;
        this.y = ny;
      } else if (eng.world.walkable(Math.floor(nx), Math.floor(this.y))) this.x = nx;
      else if (eng.world.walkable(Math.floor(this.x), Math.floor(ny))) this.y = ny;
      // separation from other Kies
      for (const o of eng.world.entities) {
        if (o === this || o.kind !== 'kies' || o.dead || !o.active) continue;
        const ox = this.x - o.x, oy = this.y - o.y, od = Math.hypot(ox, oy);
        if (od > 0 && od < 0.6) {
          this.x += (ox / od) * 0.02;
          this.y += (oy / od) * 0.02;
        }
      }
    },
    retreat(eng) {
      JI.audio && JI.audio.screech(eng.panOf(this), 0.8);
      this.state = 'retreating';
      this.fade = true;
      this.onFaded = () => {
        this.state = 'dormant';
        this.visible = false;
        this.wake = 3 + Math.random() * 4;
        this.litT = 0;
      };
    },
  };

  // ===================================================================
  //                              PLAYER
  // ===================================================================
  class Player {
    constructor() {
      this.reset();
    }
    reset() {
      Object.assign(this, {
        x: 2, y: 2, a: 0, pitch: 0, vx: 0, vy: 0, radius: 0.22, camZ: 0.6, bob: 0, bobAmt: 0,
        stamina: 1, flashOn: true, battery: 100, hasFlash: true, hp: 3, maxHp: 3, hasGun: false, camZBase: 0.6, speedMul: 1,
        ammo: 6, reserve: 18, reloadT: 0, fireT: 0, recoil: 0, stepT: 0, moving: false, sprinting: false,
        lockMove: false, lockLook: false, hurtT: 0,
      });
    }
  }

  // ===================================================================
  //                              ENGINE
  // ===================================================================
  class Engine {
    constructor(canvas) {
      this.canvas = canvas;
      canvas.width = W;
      canvas.height = H;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.img = this.ctx.createImageData(W, H);
      this.buf = new Uint32Array(this.img.data.buffer);
      this.zb = new Float32Array(W);
      this.top = new Int32Array(W);
      this.bot = new Int32Array(W);
      this.colU = new Int32Array(W);
      this.skyV = new Int32Array(H);
      this.mask = new Float32Array(W * H);
      // flashlight radial lookup
      this.radial = new Float32Array(W * H);
      const R1 = W * 0.27;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const t = Math.hypot(x, y * 1.05) / R1;
          this.radial[y * W + x] = t >= 1 ? 0.07 : 0.07 + 0.93 * Math.pow(1 - t * t, 1.5);
        }
      this.player = new Player();
      this.world = null;
      this.time = 0;
      this.flowT = 0;
      this.flashX = W / 2;
      this.flashY = H / 2;
      this.flashPower = 1;
      this.muzzle = 0;
      this.shake = 0;
      this.events = {};
      this.lookTarget = null;
      this.vmCache = {};
    }
    on(ev, fn) {
      this.events[ev] = fn;
    }
    emit(ev, ...a) {
      const f = this.events[ev];
      if (f) return f(...a);
    }
    load(def, spawn) {
      this.world = new World(def);
      const p = this.player;
      const s = spawn || def.marks.start || { x: 2, y: 2, a: 0 };
      p.x = s.x;
      p.y = s.y;
      p.a = s.a || 0;
      p.pitch = 0;
      p.vx = p.vy = 0;
      this.world.computeFlow(p.x, p.y);
      return this.world;
    }

    // ---------------- visibility helpers ----------------
    project(e) {
      const p = this.player;
      const dirX = Math.cos(p.a), dirY = Math.sin(p.a);
      const plX = -dirY * PLANE, plY = dirX * PLANE;
      const sx = e.x - p.x, sy = e.y - p.y;
      const inv = 1 / (plX * dirY - dirX * plY);
      const tX = inv * (dirY * sx - dirX * sy);
      const tY = inv * (-plY * sx + plX * sy);
      return { depth: tY, sx: (W / 2) * (1 + tX / tY) };
    }
    isVisible(e) {
      const pr = this.project(e);
      if (pr.depth < 0.1) return false;
      const half = ((e.w || 0.5) * FOCAL) / pr.depth / 2;
      if (pr.sx + half < 0 || pr.sx - half > W) return false;
      return this.world.los(this.player.x, this.player.y, e.x, e.y, true);
    }
    isLit(e, d) {
      const p = this.player;
      const amb = this.world.brightness(e.x, e.y);
      if (amb > 0.42) return true;
      if (!p.flashOn || p.battery <= 0 || this.flashPower < 0.3 || d > 9.5) return false;
      const pr = this.project(e);
      const half = ((e.w || 0.5) * FOCAL) / pr.depth / 2;
      const dx = Math.max(0, Math.abs(pr.sx - this.flashX) - half);
      return dx < W * 0.13;
    }
    panOf(e) {
      const p = this.player;
      const ang = Math.atan2(e.y - p.y, e.x - p.x);
      return U.clamp(Math.sin(U.angDiff(p.a, ang)), -1, 1);
    }
    distTo(e) {
      return Math.hypot(e.x - this.player.x, e.y - this.player.y);
    }
    emitJingle(e, intensity) {
      const d = this.distTo(e);
      if (d > 16 || !JI.audio) return;
      const occl = this.world.los(this.player.x, this.player.y, e.x, e.y, true) ? 1 : 0.45;
      JI.audio.jingle(this.panOf(e), U.clamp(1.25 / (1 + d * 0.32), 0, 1) * occl * intensity);
    }
    onKiesFrozen(e) {
      if (JI.audio) JI.audio.freezeTick(this.panOf(e), U.clamp(1 / (1 + this.distTo(e) * 0.3), 0, 1));
      this.emit('kiesFrozen', e);
    }
    kiesCatch(e) {
      if (this.player.god) return;
      this.emit('caught', e);
    }
    hurtPlayer(e) {
      if (this.player.god) return;
      this.emit('hurt', e);
    }
    nextStep(e, jitter = 0) {
      const w = this.world;
      const cx = Math.floor(e.x), cy = Math.floor(e.y);
      const here = w.flowAt(cx, cy);
      let best = null, bv = here >= 0 ? here : 1e9;
      for (let oy = -1; oy <= 1; oy++)
        for (let ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          const nx = cx + ox, ny = cy + oy;
          const v = w.flowAt(nx, ny);
          if (v < 0) continue;
          if (ox && oy && (!w.walkable(cx + ox, cy) || !w.walkable(cx, cy + oy))) continue;
          const vv = v + (ox && oy ? 0.4 : 0);
          if (vv < bv) {
            bv = vv;
            best = { x: nx + 0.5, y: ny + 0.5 };
          }
        }
      if (!best && here === 0) return { x: this.player.x, y: this.player.y };
      if (best && jitter) {
        best.x += Math.sin(this.time * 2 + e.x) * jitter * 0.3;
        best.y += Math.cos(this.time * 2.3 + e.y) * jitter * 0.3;
      }
      return best;
    }
    findBehindPlayer() {
      const p = this.player;
      for (const r of [1.2, 1.8, 0.9]) {
        const x = p.x - Math.cos(p.a) * r, y = p.y - Math.sin(p.a) * r;
        if (this.world.walkable(Math.floor(x), Math.floor(y))) return { x, y };
      }
      return null;
    }
    pickLair(e) {
      const lairs = e.lairs || [];
      const p = this.player;
      let best = null, bd = -1;
      for (const l of lairs) {
        const d = Math.hypot(l.x - p.x, l.y - p.y);
        if (d < 4) continue;
        if (this.world.los(p.x, p.y, l.x, l.y, true) && d < 12) continue;
        if (d > bd) {
          bd = d;
          best = l;
        }
      }
      return best;
    }

    // ---------------- interaction target ----------------
    findUse() {
      const p = this.player, w = this.world;
      let best = null, bs = 1e9;
      for (const e of w.entities) {
        if (e.dead || !e.visible || !e.use) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d > (e.useRange || 1.7)) continue;
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        const ad = Math.abs(U.angDiff(p.a, ang));
        if (ad > 0.55 && d > 0.6) continue;
        if (!w.los(p.x, p.y, e.x, e.y, true)) continue;
        const s = d + ad * 2;
        if (s < bs) {
          bs = s;
          best = { label: e.use.label, act: () => e.use.fn(e), ent: e };
        }
      }
      if (best) return best;
      // doors / wall uses along view ray
      const dx = Math.cos(p.a), dy = Math.sin(p.a);
      for (let t = 0.2; t < 1.6; t += 0.1) {
        const x = Math.floor(p.x + dx * t), y = Math.floor(p.y + dy * t);
        if (!w.inb(x, y)) break;
        const di = w.doorAt[y * w.w + x];
        if (di >= 0) {
          const d = w.doors[di];
          if (d.open > 0.9) continue;
          return { label: d.locked ? d.lockedLabel || 'Locked' : d.label || 'Open door', door: d, act: () => this.emit('useDoor', d) };
        }
        const k = x + ',' + y;
        if (w.wall[y * w.w + x]) {
          if (w.uses[k]) return { label: w.useLabels && w.useLabels[k] ? w.useLabels[k] : 'Inspect', act: () => this.emit('useWall', w.uses[k], x, y) };
          break;
        }
      }
      return null;
    }

    // ---------------- per-frame simulation ----------------
    update(dt, input) {
      const p = this.player, w = this.world;
      this.time += dt;
      // look
      if (!p.lockLook) {
        p.a += input.lookX;
        p.pitch = U.clamp(p.pitch + input.lookY, -70, 70);
      }
      if (this.lookTarget) {
        const lt = this.lookTarget;
        const ang = Math.atan2(lt.y - p.y, lt.x - p.x);
        const d = U.angDiff(p.a, ang);
        p.a += d * Math.min(1, dt * (lt.speed || 4));
        p.pitch += ((lt.pitch || 0) - p.pitch) * Math.min(1, dt * 4);
      }
      // move
      let fx = 0, fy = 0;
      if (!p.lockMove) {
        const f = input.moveY, s = input.moveX;
        const ca = Math.cos(p.a), sa = Math.sin(p.a);
        fx = ca * f - sa * s;
        fy = sa * f + ca * s;
        const l = Math.hypot(fx, fy);
        if (l > 1) {
          fx /= l;
          fy /= l;
        }
      }
      const wantSprint = input.sprint && (fx || fy) && p.stamina > 0.05;
      p.sprinting = wantSprint;
      if (wantSprint) p.stamina = Math.max(0, p.stamina - dt * 0.22);
      else p.stamina = Math.min(1, p.stamina + dt * (fx || fy ? 0.12 : 0.2));
      const speed = (wantSprint ? 4.0 : 2.45) * (p.speedMul || 1);
      const ax = fx * speed, ay = fy * speed;
      const k = Math.min(1, dt * 12);
      p.vx += (ax - p.vx) * k;
      p.vy += (ay - p.vy) * k;
      this.moveBody(p, p.vx * dt, p.vy * dt);
      const sp = Math.hypot(p.vx, p.vy);
      p.moving = sp > 0.3;
      if (p.moving) {
        p.bob += dt * sp * 3.1;
        p.stepT -= dt * sp;
        if (p.stepT <= 0) {
          p.stepT = 1.05;
          if (JI.audio) JI.audio.step(w.ceil[Math.floor(p.y) * w.w + Math.floor(p.x)] ? 'ship' : 'grate', wantSprint);
        }
      }
      p.bobAmt += ((p.moving ? 1 : 0) - p.bobAmt) * Math.min(1, dt * 6);
      p.camZ = p.camZBase + Math.sin(p.bob * 2) * 0.012 * p.bobAmt;
      // flashlight
      const drain = JI.settings.story ? 0.6 : 1;
      if (p.flashOn && p.hasFlash && !p.infiniteLight) p.battery = Math.max(0, p.battery - dt * 2.2 * drain);
      else if (!p.flashOn) p.battery = Math.min(100, p.battery + dt * 4.5);
      let power = p.flashOn && p.hasFlash ? 1 : 0;
      if (p.battery <= 0) power = 0;
      else if (p.battery < 20 && power) power *= Math.random() < 0.08 ? 0.15 : 0.75 + Math.random() * 0.25;
      if (this.flashFlicker > 0) {
        this.flashFlicker -= dt;
        power *= Math.random() < 0.5 ? 0.05 : 1;
      }
      if (this.forceDark) power = 0;
      this.flashPower += (power - this.flashPower) * Math.min(1, dt * 20);
      // beam sway lags behind view
      const tx = W / 2 + Math.sin(p.bob) * 6 * p.bobAmt - input.lookX * 140;
      const ty = H / 2 + 6 + Math.abs(Math.cos(p.bob)) * 4 * p.bobAmt;
      this.flashX += (U.clamp(tx, W * 0.3, W * 0.7) - this.flashX) * Math.min(1, dt * 9);
      this.flashY += (ty - this.flashY) * Math.min(1, dt * 9);
      // world fx
      w.alarm = 0.5 + 0.5 * Math.sin(this.time * 3.2);
      w.flicker = Math.random() < 0.06 ? 0.1 : 1;
      w.combine(w.alarm * (w.alarmOn === false ? 0 : 1), w.flicker);
      if (w.def.storm || w.stormOn) {
        if (Math.random() < dt * 0.16) this.lightningStrike();
      }
      if (w.lightning > 0) w.lightning = Math.max(0, w.lightning - dt * 2.6);
      const lf = JI.settings.reduceFlash ? 0.35 : 1;
      for (let i = 0; i < 3; i++) w.ambient[i] = w.baseAmbient[i] + w.lightning * lf * [0.5, 0.38, 0.32][i];
      if (this.muzzle > 0) this.muzzle = Math.max(0, this.muzzle - dt * 9);
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.8);
      // flow field for Kies / followers
      this.flowT -= dt;
      if (this.flowT <= 0) {
        this.flowT = 0.25;
        w.computeFlow(p.x, p.y);
      }
      w.update(dt, this);
      // pickups
      for (const e of w.entities) {
        if (e.dead || e.kind !== 'pickup' || !e.auto) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < (e.pickR || 0.6)) {
          e.dead = true;
          if (e.id) delete w.byId[e.id];
          if (e.onPickup) e.onPickup(e);
        }
      }
      // regional triggers
      if (this.triggers) {
        for (const t of this.triggers) {
          if (t.done) continue;
          const r = typeof t.r === 'string' ? w.regions[t.r] : t.r;
          if (!r) continue;
          if (p.x >= r[0] && p.x < r[2] + 1 && p.y >= r[1] && p.y < r[3] + 1) {
            if (t.cond && !t.cond()) continue;
            t.done = t.once !== false;
            t.fn();
          }
        }
      }
    }
    lightningStrike() {
      const w = this.world;
      w.lightning = 1;
      if (JI.audio) setTimeout(() => JI.audio.thunder(0.5 + Math.random() * 0.5), 200 + Math.random() * 900);
    }
    moveBody(b, dx, dy) {
      const r = b.radius;
      if (b.noclip) {
        b.x += dx;
        b.y += dy;
        return;
      }
      const nx = b.x + dx;
      if (!this.blocked(nx, b.y, r)) b.x = nx;
      else b.vx = 0;
      const ny = b.y + dy;
      if (!this.blocked(b.x, ny, r)) b.y = ny;
      else b.vy = 0;
      // solid entities
      for (const e of this.world.entities) {
        if (!e.solid || e.dead) continue;
        const ox = b.x - e.x, oy = b.y - e.y, od = Math.hypot(ox, oy), min = r + (e.radius || 0.25);
        if (od < min && od > 1e-4) {
          const push = min - od;
          const tx = b.x + (ox / od) * push, ty = b.y + (oy / od) * push;
          if (!this.blocked(tx, ty, r)) {
            b.x = tx;
            b.y = ty;
          }
        }
      }
    }
    blocked(x, y, r) {
      const w = this.world;
      const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (!w.walkable(cx, cy)) return true;
      return false;
    }

    // ===================================================================
    //                             RENDERING
    // ===================================================================
    render() {
      const w = this.world;
      if (!w) return;
      const p = this.player;
      const buf = this.buf, zb = this.zb, top = this.top, bot = this.bot;
      const dirX = Math.cos(p.a), dirY = Math.sin(p.a);
      const plX = -dirY * PLANE, plY = dirX * PLANE;
      const camZ = p.camZ;
      const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 14 : 0;
      const horizon = H / 2 + p.pitch + shakeY;
      const px = p.x, py = p.y;
      const mw = w.w, mh = w.h;
      const wall = w.wall, flo = w.floor, cei = w.ceil, doorAt = w.doorAt, doors = w.doors, texList = w.texList;
      const lm = w.lm, LW = w.LW, LH = w.LH;
      const ambR = w.ambient[0], ambG = w.ambient[1], ambB = w.ambient[2];
      const fogR = w.fog[0], fogG = w.fog[1], fogB = w.fog[2], fogD = w.fogDensity;
      const sky = w.sky.d;
      const skyBright = 1 + w.lightning * (JI.settings.reduceFlash ? 0.25 : 0.7);
      const mask = this.mask, radial = this.radial;
      // flashlight mask for this frame
      const fcx = Math.round(this.flashX), fcy = Math.round(this.flashY + p.pitch * 0.1);
      const fpow = this.flashPower * 1.2;
      for (let y = 0; y < H; y++) {
        const ry = Math.abs(y - fcy) * W;
        const row = y * W;
        for (let x = 0; x < W; x++) mask[row + x] = radial[ry + Math.abs(x - fcx)] * fpow;
      }
      const muz = this.muzzle;
      // per-column sky u
      for (let x = 0; x < W; x++) {
        const camX = (2 * (x + 0.5)) / W - 1;
        const ang = p.a + Math.atan(camX * PLANE);
        let u = Math.floor((ang / (Math.PI * 2)) * SKY_W) % SKY_W;
        if (u < 0) u += SKY_W;
        this.colU[x] = u;
      }
      for (let y = 0; y < H; y++) {
        const elev = Math.atan((horizon - (y + 0.5)) / FOCAL);
        let v = Math.floor((0.5 - elev / (2 * MAX_ELEV)) * SKY_H);
        this.skyV[y] = v < 0 ? 0 : v >= SKY_H ? SKY_H - 1 : v;
      }
      const colU = this.colU, skyV = this.skyV;
      const skyPix = (x, y) => {
        const c = sky[skyV[y] * SKY_W + colU[x]];
        if (skyBright === 1) return c | 0xff000000;
        const r = Math.min(255, (c & 255) * skyBright), g = Math.min(255, ((c >>> 8) & 255) * skyBright), b = Math.min(255, ((c >>> 16) & 255) * skyBright);
        return 0xff000000 | (b << 16) | (g << 8) | r;
      };

      // ---------------- walls ----------------
      for (let x = 0; x < W; x++) {
        const camX = (2 * (x + 0.5)) / W - 1;
        const rdx = dirX + plX * camX, rdy = dirY + plY * camX;
        let mx = Math.floor(px), my = Math.floor(py);
        const ddx = rdx === 0 ? 1e30 : Math.abs(1 / rdx), ddy = rdy === 0 ? 1e30 : Math.abs(1 / rdy);
        let stepX, stepY, sdx, sdy;
        if (rdx < 0) {
          stepX = -1;
          sdx = (px - mx) * ddx;
        } else {
          stepX = 1;
          sdx = (mx + 1 - px) * ddx;
        }
        if (rdy < 0) {
          stepY = -1;
          sdy = (py - my) * ddy;
        } else {
          stepY = 1;
          sdy = (my + 1 - py) * ddy;
        }
        let side = 0, dist = 1e9, tex = null, texU = 0, hit = false, hx = 0, hy = 0;
        for (let i = 0; i < 80; i++) {
          if (sdx < sdy) {
            sdx += ddx;
            mx += stepX;
            side = 0;
          } else {
            sdy += ddy;
            my += stepY;
            side = 1;
          }
          if (mx < 0 || my < 0 || mx >= mw || my >= mh) break;
          const ci = my * mw + mx;
          const di = doorAt[ci];
          if (di >= 0) {
            const d = doors[di];
            if (d.open >= 0.999) continue;
            if (d.vertical) {
              if (rdx === 0) continue;
              const t = (mx + 0.5 - px) / rdx;
              if (t <= 0) continue;
              const hyy = py + t * rdy;
              if (hyy < my || hyy >= my + 1) continue;
              const u = hyy - my;
              if (u < d.open) continue;
              dist = t;
              texU = u - d.open;
              if (rdx < 0) texU = 1 - texU;
              side = 0;
              hx = mx + 0.5 - rdx * 0.02;
              hy = hyy;
            } else {
              if (rdy === 0) continue;
              const t = (my + 0.5 - py) / rdy;
              if (t <= 0) continue;
              const hxx = px + t * rdx;
              if (hxx < mx || hxx >= mx + 1) continue;
              const u = hxx - mx;
              if (u < d.open) continue;
              dist = t;
              texU = u - d.open;
              if (rdy > 0) texU = 1 - texU;
              side = 1;
              hx = hxx;
              hy = my + 0.5 - rdy * 0.02;
            }
            tex = texList[d.tex];
            hit = true;
            break;
          }
          const wt = wall[ci];
          if (!wt) continue;
          dist = side === 0 ? sdx - ddx : sdy - ddy;
          let wx = side === 0 ? py + dist * rdy : px + dist * rdx;
          wx -= Math.floor(wx);
          texU = wx;
          if (side === 0 && rdx < 0) texU = 1 - texU;
          if (side === 1 && rdy > 0) texU = 1 - texU;
          hx = px + rdx * (dist - 0.02);
          hy = py + rdy * (dist - 0.02);
          tex = texList[wt];
          hit = true;
          break;
        }
        if (!hit) {
          zb[x] = 1e9;
          top[x] = Math.floor(horizon);
          bot[x] = Math.floor(horizon) - 1;
          continue;
        }
        if (dist < 0.01) dist = 0.01;
        zb[x] = dist;
        const lineTop = horizon - ((1 - camZ) * FOCAL) / dist;
        const lineBot = horizon + (camZ * FOCAL) / dist;
        const y0 = Math.max(0, Math.ceil(lineTop - 0.5)), y1 = Math.min(H - 1, Math.floor(lineBot - 0.5));
        top[x] = y0;
        bot[x] = y1;
        const tx = Math.min(TS - 1, (texU * TS) | 0);
        const k = w.lmIndex(hx, hy);
        const sideF = side === 1 ? 0.8 : 1;
        const lr = (ambR + lm[k]) * sideF, lg = (ambG + lm[k + 1]) * sideF, lb = (ambB + lm[k + 2]) * sideF;
        const fdist = 1 / (1 + 0.045 * dist * dist);
        const mz = muz > 0 ? (muz * 1.6) / (1 + dist * dist * 0.15) : 0;
        const fog = 1 - Math.exp(-dist * fogD);
        const ifog = 1 - fog, fr = fogR * fog, fg = fogG * fog, fbb = fogB * fog;
        const texStep = TS / (lineBot - lineTop);
        let tyf = (y0 + 0.5 - lineTop) * texStep;
        const td = tex.d;
        for (let y = y0; y <= y1; y++, tyf += texStep) {
          const ty = tyf < 0 ? 0 : tyf >= TS ? TS - 1 : tyf | 0;
          const c = td[ty * TS + tx];
          const a = c >>> 24;
          const o = y * W + x;
          if (a === 0) {
            buf[o] = skyPix(x, y);
            continue;
          }
          let r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
          if (a !== 254) {
            const f = mask[o] * fdist * sideF + mz;
            let L1 = lr + f, L2 = lg + f * 0.94, L3 = lb + f * 0.82;
            if (L1 > 1.6) L1 = 1.6;
            if (L2 > 1.6) L2 = 1.6;
            if (L3 > 1.6) L3 = 1.6;
            r *= L1;
            g *= L2;
            b *= L3;
          }
          r = r * ifog + fr;
          g = g * ifog + fg;
          b = b * ifog + fbb;
          buf[o] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);
        }
      }

      // ---------------- floor & ceiling ----------------
      const rx0 = dirX - plX, ry0 = dirY - plY, rx1 = dirX + plX, ry1 = dirY + plY;
      for (let y = 0; y < H; y++) {
        const dy = y + 0.5 - horizon;
        const isFloor = dy > 0;
        const ady = Math.abs(dy);
        let rowDist = ((isFloor ? camZ : 1 - camZ) * FOCAL) / Math.max(ady, 0.001);
        if (rowDist > 60) rowDist = 60;
        const stx = (rowDist * (rx1 - rx0)) / W, sty = (rowDist * (ry1 - ry0)) / W;
        let wx = px + rowDist * rx0 + stx * 0.5, wy = py + rowDist * ry0 + sty * 0.5;
        const fog = 1 - Math.exp(-rowDist * fogD);
        const ifog = 1 - fog, fr = fogR * fog, fg = fogG * fog, fbb = fogB * fog;
        const fdist = 1 / (1 + 0.045 * rowDist * rowDist);
        const mz = muz > 0 ? (muz * 1.6) / (1 + rowDist * rowDist * 0.15) : 0;
        const shade = isFloor ? 0.92 : 0.8;
        const row = y * W;
        for (let x = 0; x < W; x++, wx += stx, wy += sty) {
          if (isFloor ? y <= bot[x] : y >= top[x]) continue;
          const o = row + x;
          const cx = Math.floor(wx), cy = Math.floor(wy);
          if (cx < 0 || cy < 0 || cx >= mw || cy >= mh) {
            buf[o] = skyPix(x, y);
            continue;
          }
          const ci = cy * mw + cx;
          const t = isFloor ? flo[ci] : cei[ci];
          if (!t) {
            buf[o] = skyPix(x, y);
            continue;
          }
          const td = texList[t].d;
          const c = td[(((wy - cy) * TS) | 0) * TS + (((wx - cx) * TS) | 0)];
          const a = c >>> 24;
          if (a === 0) {
            buf[o] = skyPix(x, y);
            continue;
          }
          let r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
          if (a !== 254) {
            let sx = (wx * LMR) | 0, sy = (wy * LMR) | 0;
            if (sx >= LW) sx = LW - 1;
            if (sy >= LH) sy = LH - 1;
            const k = (sy * LW + sx) * 3;
            const f = mask[o] * fdist + mz;
            let L1 = (ambR + lm[k] + f) * shade, L2 = (ambG + lm[k + 1] + f * 0.94) * shade, L3 = (ambB + lm[k + 2] + f * 0.82) * shade;
            if (L1 > 1.6) L1 = 1.6;
            if (L2 > 1.6) L2 = 1.6;
            if (L3 > 1.6) L3 = 1.6;
            r *= L1;
            g *= L2;
            b *= L3;
          }
          r = r * ifog + fr;
          g = g * ifog + fg;
          b = b * ifog + fbb;
          buf[o] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);
        }
      }

      // ---------------- sprites ----------------
      const inv = 1 / (plX * dirY - dirX * plY);
      const list = [];
      for (const e of w.entities) {
        if (e.dead || !e.visible || !e.spr) continue;
        const sx = e.x - px, sy = e.y - py;
        const tY = inv * (-plY * sx + plX * sy);
        if (tY < 0.06) continue;
        const tX = inv * (dirY * sx - dirX * sy);
        list.push({ e, tX, tY });
      }
      list.sort((a, b) => b.tY - a.tY);
      for (const it of list) {
        const e = it.e, spr = e.sprite();
        if (!spr) continue;
        const tY = it.tY;
        const scrX = (W / 2) * (1 + it.tX / tY);
        const scale = FOCAL / tY;
        const hp = e.h * scale, wp = e.w * scale;
        const sTop = horizon - (e.z + e.h - camZ) * scale;
        const left = scrX - wp / 2;
        const x0 = Math.max(0, Math.ceil(left - 0.5)), x1 = Math.min(W - 1, Math.floor(left + wp - 0.5));
        const y0 = Math.max(0, Math.ceil(sTop - 0.5)), y1 = Math.min(H - 1, Math.floor(sTop + hp - 0.5));
        if (x0 > x1 || y0 > y1) continue;
        const k = w.lmIndex(e.x, e.y);
        const lr = ambR + lm[k] + (e.bright || 0), lg = ambG + lm[k + 1] + (e.bright || 0), lb = ambB + lm[k + 2] + (e.bright || 0);
        const fdist = 1 / (1 + 0.045 * tY * tY);
        const mz = muz > 0 ? (muz * 1.6) / (1 + tY * tY * 0.15) : 0;
        const fog = 1 - Math.exp(-tY * fogD);
        const ifog = 1 - fog, fr = fogR * fog, fg = fogG * fog, fbb = fogB * fog;
        const sw = spr.w, sh = spr.h, sd = spr.d;
        const alpha = e.alpha;
        const tint = e.tint;
        for (let x = x0; x <= x1; x++) {
          if (tY >= zb[x]) continue;
          const u = Math.min(sw - 1, (((x + 0.5 - left) / wp) * sw) | 0);
          for (let y = y0; y <= y1; y++) {
            const v = Math.min(sh - 1, (((y + 0.5 - sTop) / hp) * sh) | 0);
            const c = sd[v * sw + u];
            const a = c >>> 24;
            if (!a) continue;
            if (alpha < 1 && BAYER[(y & 3) * 4 + (x & 3)] >= alpha) continue;
            const o = y * W + x;
            let r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
            if (tint) {
              r = 255;
              g = 255;
              b = 255;
            } else if (a !== 254) {
              const f = mask[o] * fdist + mz;
              let L1 = lr + f, L2 = lg + f * 0.94, L3 = lb + f * 0.82;
              if (L1 > 1.6) L1 = 1.6;
              if (L2 > 1.6) L2 = 1.6;
              if (L3 > 1.6) L3 = 1.6;
              r *= L1;
              g *= L2;
              b *= L3;
            }
            r = r * ifog + fr;
            g = g * ifog + fg;
            b = b * ifog + fbb;
            buf[o] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);
          }
        }
      }
      this.ctx.putImageData(this.img, 0, 0);
      this.drawViewModel();
    }

    drawViewModel() {
      const p = this.player;
      const vm = this.viewModel;
      if (!vm) return;
      const ctx = this.ctx;
      const bx = Math.sin(p.bob) * 4 * p.bobAmt, by = Math.abs(Math.cos(p.bob)) * 4 * p.bobAmt;
      if (vm === 'gun') {
        const key = p.reloadT > 0 ? 'gunReload' : p.recoil > 0.5 ? 'gunRecoil' : 'gun';
        const light = U.clamp(this.world.brightness(p.x, p.y) + this.flashPower * 0.35 + this.muzzle, 0.25, 1);
        const c = this.vmLit(key, light);
        ctx.drawImage(c, W - 165 + bx, H - 108 + by + p.recoil * 6);
        if (this.muzzle > 0.4) {
          ctx.drawImage(JI.art.vmCanvas.flash, W - 171 + bx, H - 114 + by + p.recoil * 6, 64, 64);
        }
      } else if (vm === 'tray') {
        const c = this.vmLit('tray', 0.85);
        ctx.drawImage(c, W / 2 - 110 + bx, H - 86 + by);
      }
    }
    vmLit(key, light) {
      const lv = Math.round(light * 6) / 6;
      const ck = key + lv;
      if (!this.vmCache[ck]) {
        const src = JI.art.vmCanvas[key];
        const c = document.createElement('canvas');
        c.width = src.width;
        c.height = src.height;
        const x = c.getContext('2d');
        x.drawImage(src, 0, 0);
        x.globalCompositeOperation = 'source-atop';
        x.fillStyle = 'rgba(0,0,0,' + (1 - lv).toFixed(3) + ')';
        x.fillRect(0, 0, c.width, c.height);
        this.vmCache[ck] = c;
      }
      return this.vmCache[ck];
    }
  }

  const BAYER = new Float32Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16));

  JI.Engine = Engine;
  JI.World = World;
  JI.Entity = Entity;
  JI.FOCAL = FOCAL;
})();
