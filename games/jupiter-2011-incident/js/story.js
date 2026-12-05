/* THE JUPITER 2011 INCIDENT — the story: five chapters and a post-credits scene, written as
   cancellable async scripts on top of the engine. All dialogue is original; the black-box lines
   on the transcript screens follow the meme's beats. */
(function () {
  'use strict';
  const JI = window.JI;
  const U = JI.util;
  const { EAST, NORTH, WEST } = JI.ANG;
  const CANCEL = { cancelled: true };

  const G = (JI.game = {
    mode: 'boot', runId: 0, time: 0, waiters: [], flags: {}, ch: 1, cp: 0, target: null, eng: null, fx: null,
    wallUses: {}, doorHandler: null, helmets: false, dying: false, inScene: false, lastHurt: 0,
    god: JI.params.has('god'),
  });
  const S = (JI.story = { CANCEL });
  const ui = () => JI.ui;
  const au = () => JI.audio;
  const P = () => G.eng.player;
  const W_ = () => G.eng.world;

  // =====================================================================
  //                           RUN CONTROL
  // =====================================================================
  function guard(p) {
    const id = G.runId;
    return Promise.resolve(p).then((v) => {
      if (id !== G.runId) throw CANCEL;
      return v;
    });
  }
  G.guard = guard;
  G.until = function (cond) {
    const id = G.runId;
    return new Promise((res, rej) => G.waiters.push({ cond, res, rej, id }));
  };
  G.wait = function (s) {
    const t = G.time + (JI.FAST ? Math.min(s, 0.03) : s);
    return G.until(() => G.time >= t);
  };
  G.tickWaiters = function () {
    if (!G.waiters.length) return;
    const list = G.waiters;
    G.waiters = [];
    for (const w of list) {
      if (w.id !== G.runId) {
        w.rej(CANCEL);
        continue;
      }
      let ok = false;
      try {
        ok = w.cond();
      } catch (e) {
        console.error(e);
        ok = true;
      }
      if (ok) w.res();
      else G.waiters.push(w);
    }
  };
  let sceneChain = Promise.resolve();
  G.cancelRun = function () {
    G.runId++;
    const list = G.waiters;
    G.waiters = [];
    for (const w of list) w.rej(CANCEL);
    sceneChain = Promise.resolve();
    G.inScene = false;
    if (ui()) ui().reset();
  };
  // run a story fragment, swallowing cancellation
  G.run = function (fn) {
    return Promise.resolve()
      .then(fn)
      .catch((e) => {
        if (e !== CANCEL) console.error(e);
      });
  };
  G.setMode = function (m) {
    G.mode = m;
    const e = G.eng;
    if (e) {
      e.player.lockMove = m !== 'play';
      e.player.lockLook = m !== 'play';
      e.aiPaused = m !== 'play';
      if (m === 'play') e.lookTarget = null; // the camera always goes back to the player
    }
    if (G.onMode) G.onMode(m);
  };
  // cutscenes queue up and lock the player while they run
  G.scene = function (fn) {
    const id = G.runId;
    const run = async () => {
      if (id !== G.runId) throw CANCEL;
      G.inScene = true;
      G.setMode('cutscene');
      try {
        await fn();
      } finally {
        if (id === G.runId) {
          G.inScene = false;
          G.eng.lookTarget = null;
          if (G.mode === 'cutscene') G.setMode('play');
        }
      }
    };
    const p = sceneChain.then(run, run);
    sceneChain = p.catch(() => {});
    return p;
  };

  // =====================================================================
  //                           STORY HELPERS
  // =====================================================================
  const CREWS = { caseoh: 1, speed: 1, kreek: 1, joe: 1, mateo: 1 };
  G.say = async function (who, text, o = {}) {
    if (JI.main && JI.main.paused) await G.until(() => !JI.main.paused);
    const opts = Object.assign({}, o);
    if (opts.helmet === undefined) opts.helmet = !!(G.helmets && CREWS[who]);
    if (opts.name === undefined && who === 'note') opts.name = "Joe's notebook";
    return guard(ui().say(who, text, opts));
  };
  G.bark = (who, text, o = {}) => ui().radio(who, text, o.dur, o);
  G.radio = async function (who, text, o = {}) {
    const d = G.bark(who, text, o);
    await G.wait(o.wait !== undefined ? o.wait : d + 0.2);
  };
  G.look = (x, y, o = {}) => (G.eng.lookTarget = { x, y, speed: o.speed || 4, pitch: o.pitch || 0 });
  G.lookAt = (e, o = {}) =>
    (G.eng.lookTarget = {
      get x() {
        return e.x;
      },
      get y() {
        return e.y;
      },
      speed: o.speed || 4,
      pitch: o.pitch || 0,
    });
  // crouch the camera (to look at something on the floor) or stand back up
  G.kneel = async function (down) {
    const p = P(), from = p.camZBase, to = down ? 0.3 : 0.6;
    for (let i = 1; i <= 8; i++) {
      p.camZBase = from + (to - from) * (i / 8);
      await G.wait(0.03);
    }
  };
  // aim at a floor-level object so it sits above the dialogue box
  G.lookDown = function (x, y, camZ) {
    const d = Math.max(0.6, Math.hypot(x - P().x, y - P().y));
    G.look(x, y, { pitch: U.clamp(16 - ((camZ || 0.3) * JI.FOCAL) / d, -80, 0), speed: 3 });
  };
  G.place = function (m, a) {
    const p = P();
    p.x = m.x;
    p.y = m.y;
    p.a = a !== undefined ? a : m.a || 0;
    p.vx = p.vy = 0;
    p.pitch = 0;
  };
  G.objective = (t, target) => {
    ui().objective(t);
    G.target = target || null;
  };
  G.fade = (to, s) => guard(ui().fade(to, s));
  G.card = async function (num, title, sub, dur) {
    G.setMode('card');
    await guard(ui().card(num, title, sub, dur));
  };
  G.transcript = async function (steps, o) {
    const prev = G.mode;
    G.setMode('transcript');
    await guard(ui().transcript(steps, o));
    G.setMode(prev === 'play' ? 'play' : 'cutscene');
  };
  G.flashback = async function () {
    const prev = G.mode;
    G.setMode('flashback');
    await guard(ui().flashback({ date: 'SEP 14 1998' }));
    JI.save.flashbackSeen = true;
    JI.saveProgress();
    G.setMode(prev === 'play' ? 'play' : 'cutscene');
  };
  G.choice = async function (q, opts) {
    const prev = G.mode;
    G.setMode('choice');
    const r = await guard(ui().choice(q, opts));
    G.setMode(prev === 'play' ? 'play' : 'cutscene');
    return r;
  };
  G.checkpoint = function (cp) {
    G.cp = cp;
    JI.save.lastCh = G.ch;
    JI.save.lastCp = cp;
    JI.saveProgress();
    ui().toast('TAPE SAVED', 1.4);
  };
  function inR(r) {
    const p = P(), w = W_();
    if (typeof r === 'string') return w.inRegion(r, p.x, p.y);
    if (Array.isArray(r)) return p.x >= r[0] && p.x < r[2] + 1 && p.y >= r[1] && p.y < r[3] + 1;
    return Math.hypot(p.x - r.x, p.y - r.y) < (r.r || 1.2);
  }
  G.inR = inR;
  G.reach = (r) => G.until(() => inR(r));
  G.on = function (r, fn, o = {}) {
    G.eng.triggers.push(Object.assign({ r, fn: () => G.run(fn) }, o));
  };
  G.walk = function (e, pts, speed) {
    let done = false;
    e.walkTo(pts, speed).then(() => (done = true));
    return G.until(() => done || e.dead);
  };
  // wait for the player to use an entity once
  G.useOnce = function (e, label) {
    let used = false;
    e.use = {
      label,
      fn: () => {
        used = true;
        e.use = null;
      },
    };
    return G.until(() => used);
  };
  // wait for the player to use a wall feature (map "use" key)
  G.useWall = function (key, label, cells) {
    let used = false;
    if (label && cells) for (const c of cells) W_().useLabels[c] = label;
    G.wallUses[key] = () => {
      used = true;
      delete G.wallUses[key];
    };
    return G.until(() => used);
  };

  // ---------- entities ----------
  const SC = 0.0138; // world units per sprite pixel (crew scale)
  function sz(spr, scale) {
    const s = JI.art.spr[spr];
    return { w: s.w * scale, h: s.h * scale };
  }
  G.prop = (spr, x, y, o = {}) => W_().add(Object.assign({ kind: 'prop', spr, x, y }, sz(spr, o.scale || SC), o));
  G.crew = function (id, base, m, o = {}) {
    const helmet = !!o.helmet;
    return W_().add(
      Object.assign(
        { id, kind: 'npc', base, helmet, x: m.x, y: m.y, w: 0.55, h: 0.88, spr: o.pose || base + (helmet ? '_h' : ''), solid: true, radius: 0.26, useRange: 2.1 },
        o
      )
    );
  };
  G.kies = function (m, o = {}) {
    const k = W_().add(Object.assign({ kind: 'kies', x: m.x, y: m.y, w: 0.66, h: 1.1, spr: 'kies_idle1', active: false, mode: 'angel', speed: 1.9, lairs: [] }, o));
    if (o.state) k.state = o.state;
    return k;
  };
  G.pickup = (spr, x, y, fn, o = {}) =>
    W_().add(Object.assign({ kind: 'pickup', auto: true, spr, x, y, onPickup: fn, baseZ: 0.06, pickR: 0.6, bright: 0.2 }, sz(spr, o.scale || 0.02), o));
  function throwProp(spr, from, to, dur) {
    const fx = from.x, fy = from.y, tx = to.x, ty = to.y;
    let t = 0;
    W_().add(
      Object.assign({ kind: 'prop', spr, x: fx, y: fy, z: 0.5, bright: 0.4 }, sz(spr, 0.02), {
        update(dt) {
          t += dt;
          const k = Math.min(1, t / dur);
          this.x = fx + (tx - fx) * k;
          this.y = fy + (ty - fy) * k;
          this.z = 0.45 + Math.sin(k * Math.PI) * 0.9 - k * 0.35;
          if (k >= 1) this.dead = true;
        },
      })
    );
    au().whoosh();
    return G.wait(dur);
  }

  // ---------- collectibles ----------
  const SNACKS = {
    ship: [['bunkSnack', 'cookie'], ['messSnack', 'alfredo'], ['labSnack', 'icecream'], ['storageSnack', 'alfredo'], ['engineSnack', 'cookie']],
    west: [['snack1', 'alfredo'], ['snack2', 'cookie'], ['snack3', 'icecream']],
    east: [['snack1', 'icecream'], ['snack2', 'alfredo'], ['snack3', 'cookie']],
    pad: [['snack1', 'alfredo'], ['snack2', 'icecream'], ['snack3', 'cookie']],
  };
  const SNACK_TOTAL = (S.SNACK_TOTAL = 14);
  const QUIPS = [
    'Chicken Alfredo. In space. Best day of my life.',
    "A cookie. Don't tell Speed.",
    'Ice cream. Still frozen. Jupiter has great freezers.',
    'Emergency calories. This is an emergency.',
    "I'm not eating it. I'm keeping it safe. Inside me.",
    'Five stars. Would crash-land again.',
    'Who leaves chicken Alfredo on a death planet? ...Thank you, whoever you are.',
    "That's not a snack. That's morale.",
    'Tastes a little like keys. Still good.',
    'Okay. One more. For the crew.',
    'Bravest thing I have done all day.',
    'Snack secured. Heart rate: lowered.',
    'If I go down, I go down full.',
    'All of them. Every single one. I am the Snack King of Jupiter.',
  ];
  function spawnSnacks(mapName) {
    const list = SNACKS[mapName];
    if (!list) return;
    const w = W_();
    for (const [mark, kind] of list) {
      const id = mapName + ':' + mark;
      if (JI.save.snacks.includes(id)) continue;
      const m = w.marks[mark];
      if (!m) continue;
      G.pickup(
        kind,
        m.x,
        m.y,
        () => {
          if (!JI.save.snacks.includes(id)) JI.save.snacks.push(id);
          JI.saveProgress();
          au().snack();
          const n = JI.save.snacks.length;
          ui().toast('SNACK ' + n + '/' + SNACK_TOTAL + ' — "' + QUIPS[Math.min(n, QUIPS.length) - 1] + '"', 3.4);
        },
        { scale: 0.022, bright: 0.3 }
      );
    }
  }
  function batteries(w, list) {
    for (const it of list) {
      const m = typeof it === 'string' ? w.marks[it] : it;
      if (!m) continue;
      G.pickup(
        'battery',
        m.x,
        m.y,
        () => {
          const p = P();
          p.battery = Math.min(100, p.battery + 40);
          au().battery();
          ui().toast('BATTERY +40%', 1.6);
        },
        { scale: 0.018 }
      );
    }
  }
  function flareBoxes(w, list) {
    for (const it of list) {
      const m = typeof it === 'string' ? w.marks[it] : it;
      if (!m) continue;
      G.pickup(
        'ammo',
        m.x,
        m.y,
        () => {
          P().reserve += 6;
          au().pickup();
          ui().toast('FLARES +6', 1.6);
        },
        { scale: 0.02, bright: 0.3 }
      );
    }
  }

  // ---------- level setup ----------
  function setup(name, spawn, o = {}) {
    const def = JI.maps[name]();
    if (o.doors) for (const d of def.doors) Object.assign(d, o.doors['*'] || {}, o.doors[d.id] || {});
    const s = typeof spawn === 'string' ? def.marks[spawn] : spawn;
    const e = G.eng;
    const w = e.load(def, s);
    e.triggers = [];
    e.viewModel = o.vm || null;
    e.forceDark = false;
    e.flashFlicker = 0;
    e.lookTarget = null;
    e.muzzle = 0;
    e.shake = 0;
    const p = e.player;
    const maxHp = JI.settings.story ? 5 : 3;
    Object.assign(p, {
      hasGun: !!o.gun, ammo: 6, reserve: o.reserve !== undefined ? o.reserve : 18, reloadT: 0, fireT: 0, recoil: 0,
      hasFlash: o.hasFlash !== false, flashOn: !!o.flash, battery: 100, stamina: 1, hp: maxHp, maxHp,
      camZBase: 0.6, speedMul: o.speedMul || 1, god: G.god, noclip: false,
    });
    e.flashPower = p.flashOn ? 1 : 0;
    G.helmets = !!o.helmets;
    G.target = null;
    G.fx = null;
    G.doorHandler = null;
    G.wallUses = {};
    G.lastHurt = 0;
    w.useLabels = {};
    au().ambient(o.amb || 'ship');
    spawnSnacks(name);
    return w;
  }
  function furnishShip(w, dark) {
    G.prop('table', 16.0, 11.7, { scale: 0.022, solid: true, radius: 0.45 });
    G.prop('chair', 15.1, 11.7, { scale: 0.02 });
    G.prop('chair', 16.9, 11.7, { scale: 0.02 });
    G.prop('table', 16.0, 13.4, { scale: 0.022, solid: true, radius: 0.45 });
    G.prop('seat', 33.9, 4.6, { scale: 0.022 });
    G.prop('seat', 33.9, 10.4, { scale: 0.022 });
    G.prop('crate', 23.7, 13.5, { scale: 0.025, solid: true, radius: 0.35 });
    G.prop('crate', 27.6, 13.75, { scale: 0.022 });
    G.prop('crate', 28.4, 2.0, { scale: 0.025 });
    if (dark) {
      G.prop('debris', 12.5, 7.7, { scale: 0.02 });
      G.prop('debris', 22.4, 8.3, { scale: 0.02 });
      G.prop('keyScatter', 30.4, 7.6, { scale: 0.02 });
      G.prop('keyScatter', 18.2, 7.2, { scale: 0.02 });
    }
  }
  function alarmPulse(w) {
    const base = w.baseAmbient.slice();
    return () => {
      const k = 0.5 + 0.5 * Math.sin(G.time * 6);
      w.baseAmbient[0] = base[0] + 0.3 * k;
      w.baseAmbient[1] = base[1] * (1 - 0.5 * k);
      w.baseAmbient[2] = base[2] * (1 - 0.5 * k);
      G.eng.shake = Math.max(G.eng.shake, 0.25);
    };
  }
  const alive = (arr) => arr.filter((k) => !k.dead).length;

  // =====================================================================
  //                     COMBAT, DAMAGE, DEATH, PER-FRAME
  // =====================================================================
  G.fire = function () {
    const e = G.eng, p = e.player, w = e.world;
    if (!p.hasGun || G.mode !== 'play' || p.reloadT > 0 || p.fireT > 0) return;
    if (p.ammo <= 0) {
      au().empty();
      p.fireT = 0.25;
      if (p.reserve > 0) G.reload();
      else ui().toast('Out of flares!', 1.4);
      return;
    }
    const dx = Math.cos(p.a), dy = Math.sin(p.a);
    const inSights = (k, pad) => {
      const pr = e.project(k);
      if (pr.depth < 0.15 || pr.depth > 16) return 0;
      if (Math.abs(pr.sx - JI.W / 2) > (k.w * JI.FOCAL) / pr.depth / 2 + pad) return 0;
      return w.los(p.x, p.y, k.x, k.y, true) ? pr.depth : 0;
    };
    let best = null, bd = 1e9;
    for (const k of w.entities) {
      if (k.dead || k.kind !== 'kies' || !k.visible || k.alpha < 0.3 || k.state === 'dormant') continue;
      const d = inSights(k, 3);
      if (d && d < bd) {
        bd = d;
        best = k;
      }
    }
    // the flares are for the Kies: CaseOh never fires with a crewmate in the way
    for (const n of w.entities) {
      if (n.dead || n.kind !== 'npc' || n.visible === false) continue;
      const d = inSights(n, 0);
      if (d && d < bd) {
        p.fireT = 0.5;
        ui().toast((n.base === 'joe' ? 'Not at Joe!' : 'Not at the crew!') + ' Flares are for the Kies.', 1.6);
        return;
      }
    }
    p.ammo--;
    p.fireT = 0.3;
    p.recoil = 1;
    e.muzzle = 1;
    e.shake = Math.max(e.shake, 0.12);
    au().gunshot();
    const reach = best ? bd : 9;
    w.add({ kind: 'particle', spr: 'flare', x: p.x + dx * 0.4, y: p.y + dy * 0.4, z: 0.42, vx: dx * 24, vy: dy * 24, vz: 0.8, w: 0.16, h: 0.16, life: Math.min(0.5, reach / 24), t: 0 });
    if (best) G.hitKies(best, dx, dy);
    if (p.ammo === 0 && p.reserve > 0) setTimeout(() => G.reload(), 260);
  };
  G.hitKies = function (k, dx, dy) {
    const e = G.eng, w = e.world;
    k.hitT = 0.15;
    k.hp = (k.hp || 2) - 1;
    au().screech(e.panOf(k), 0.55);
    if (k.mode !== 'hunter') {
      if (k.retreat && k.state !== 'retreating') k.retreat(e);
      return;
    }
    k.stun = 0.6;
    const nx = k.x + dx * 0.45, ny = k.y + dy * 0.45;
    if (w.walkable(Math.floor(nx), Math.floor(ny))) {
      k.x = nx;
      k.y = ny;
    }
    if (k.hp <= 0) G.shatter(k);
  };
  G.shatter = function (k) {
    const e = G.eng, w = e.world;
    au().shatter(e.panOf(k), 1);
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 2.5;
      w.add({ kind: 'particle', spr: 'pkey' + (i % 3), x: k.x, y: k.y, z: 0.3 + Math.random() * 0.6, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: 1 + Math.random() * 2, w: 0.14, h: 0.14, life: 1.4 + Math.random(), t: 0 });
    }
    w.remove(k);
  };
  G.reload = function () {
    const p = P();
    if (!p.hasGun || p.reloadT > 0 || p.ammo >= 6 || p.reserve <= 0) return;
    p.reloadT = 1.15;
    au().reload();
    ui().shout('RELOADING!', 0.9, true);
  };
  G.hurt = function (k) {
    const p = P();
    if (G.dying || G.mode !== 'play') return;
    p.hp -= 1;
    G.lastHurt = G.time;
    au().hurt();
    G.eng.shake = 0.7;
    ui().red(0.85);
    setTimeout(() => ui().red(0), 420);
    const dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy) || 1;
    G.eng.moveBody(p, (dx / d) * 0.5, (dy / d) * 0.5);
    if (p.hp <= 0) G.die('hurt');
  };
  const TIPS = [
    'They only move in the dark. Keep your flashlight ON them.',
    'Stare one down long enough and it gives up and fades away.',
    'Your battery recharges slowly while the flashlight is off.',
    'Lightning freezes them too. Use the storm.',
    'Sprint (Shift) to break away, but watch your stamina.',
    'Story Mode in Settings makes the Kies slower and your battery last longer.',
  ];
  const TIPS_GUN = [
    'Flares stun the Kies. Two hits and they shatter into keys.',
    'Reload early (R) instead of in the middle of a crowd.',
    'Keep moving. Kies in a group are slower than you think, until they are not.',
    'Story Mode in Settings gives you more health and slower Kies.',
  ];
  G.die = async function () {
    if (G.dying || G.mode !== 'play') return;
    G.dying = true;
    G.cancelRun();
    G.setMode('dead');
    au().setHeartbeat(0);
    au().stopMusic(0.3);
    await ui().jumpscare(0.9);
    const r = await ui().death(U.pick(G.eng.player.hasGun ? TIPS_GUN : TIPS));
    G.dying = false;
    if (r === 'retry') S.start(G.ch, G.cp);
    else JI.main.toTitle();
  };
  S.tick = G.tick = function (dt) {
    const e = G.eng, p = e.player;
    if (p.fireT > 0) p.fireT -= dt;
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 6);
    if (p.reloadT > 0) {
      p.reloadT -= dt;
      if (p.reloadT <= 0) {
        const n = Math.min(6 - p.ammo, p.reserve);
        p.ammo += n;
        p.reserve -= n;
      }
    }
    if (p.hp < p.maxHp && G.time - G.lastHurt > 7) {
      p.hp++;
      G.lastHurt = G.time;
    }
    let nd = 99;
    for (const k of e.world.entities) if (k.kind === 'kies' && k.active && !k.dead && k.visible && k.state !== 'dormant') nd = Math.min(nd, e.distTo(k));
    au().setHeartbeat(G.mode === 'play' ? U.clamp(1 - (nd - 1.5) / 7, 0, 1) : 0);
    if (G.fx) G.fx(dt);
    G.tickWaiters();
  };

  // =====================================================================
  //                 CHAPTER 1 — THE KEYSTONE
  // =====================================================================
  async function ch1() {
    const w = setup('ship', 'bunk', { amb: 'ship', flash: false });
    const M = w.marks;
    furnishShip(w, false);
    G.prop('treadmill', 19.6, 13.5, { scale: 0.022 });
    const speed = G.crew('speed', 'speed', { x: 19.6, y: 13.32 }, { anim: ['speed_w1', 'speed_w2'], animFps: 9 });
    const mateo = G.crew('mateo', 'mateo', M.mateo);
    const joe = G.crew('joe', 'joe', M.joe, { pose: 'joe_sit' });
    const kreek = G.crew('kreek', 'kreek', { x: 33.8, y: 7.0 });
    G.prop('alfredoStack', M.alfredo.x, M.alfredo.y, { scale: 0.022 });
    w.doorById.cargo.label = 'Open door (NO ENTRY)';
    w.doorById.locker.lockedLabel = 'Emergency locker';
    w.doorById.airlock.label = 'Airlock';
    w.useLabels['16,0'] = 'Airlock hatch';
    G.wallUses.hatch = () => ui().toast('Sealed. There is a whole lot of nothing out there.');
    G.doorHandler = (d) => {
      if (d.id === 'locker') {
        au().locked();
        if (!G.flags.lockerTalk) {
          G.flags.lockerTalk = true;
          G.run(() =>
            G.scene(async () => {
              await G.say('caseoh', "Emergency locker. There's a flare gun in there. Only Kreek has the keycard.", { expr: 'n' });
              await G.say('caseoh', 'Hopefully we never need it.', { expr: 'w' });
            })
          );
        } else ui().toast("EMERGENCY LOCKER — captain's keycard required");
        return true;
      }
      if (d.id === 'airlock') {
        au().locked();
        ui().toast('AIRLOCK — sealed while in orbit');
        return true;
      }
      return false;
    };

    const met = { speed: false, mateo: false, joe: false };
    const nMet = () => (met.speed ? 1 : 0) + (met.mateo ? 1 : 0) + (met.joe ? 1 : 0);
    const refresh = () => {
      const n = nMet();
      if (n < 3) G.objective('Round up the crew (' + n + '/3): {Speed}, {Mateo}, {Joe}');
      else G.objective('Everyone is up. Head to the {BRIDGE}.', { x: 32.4, y: 7.5 });
    };

    speed.use = {
      label: 'Talk to Speed',
      fn: () =>
        G.run(() =>
          G.scene(async () => {
            G.lookAt(speed);
            if (!met.speed) {
              await G.say('speed', 'CASE! Yo, look at this! Treadmill on max. In {SPACE}, bro!', { expr: 'h' });
              await G.say('speed', 'Fastest man in the solar system. Nobody is catching me. {NOBODY.}', { expr: 'l' });
              await G.say('caseoh', 'Kreek wants everybody on the bridge.', { expr: 'n' });
              await G.say('speed', 'Say less. One more mile. SIUUU!', { expr: 'h' });
              met.speed = true;
              refresh();
            } else await G.say('speed', U.pick(['Bro, Jupiter got NOTHING on me.', "I'm warming up. For what? I don't know yet.", 'You ever seen a man outrun a planet? You about to.']), { expr: 'h' });
          })
        ),
    };
    mateo.use = {
      label: 'Talk to Mateo',
      fn: () =>
        G.run(() =>
          G.scene(async () => {
            G.lookAt(mateo);
            if (!met.mateo) {
              await G.say('mateo', "Case! Come look at this. The scanner's going crazy.", { expr: 'h' });
              await G.say('mateo', "There's metal floating in the clouds down there. Thousands of little pieces, all the same shape.", { expr: 't' });
              await G.say('caseoh', 'Same shape like what?', { expr: 'n' });
              await G.say('mateo', 'Like... keys. O algo.', { expr: 'w' });
              await G.say('mateo', "And they're moving. Together. Like they're {alive}.", { expr: 's' });
              await G.say('caseoh', "I'm sure that's fine.", { expr: 'w' });
              await G.say('mateo', "I'm calling them the {Kies}. K-I-E-S. I found them, so I get to name them.", { expr: 'h' });
              met.mateo = true;
              refresh();
            } else await G.say('mateo', U.pick(["Kies. Remember the name. It's going in the textbooks.", "You think they're friendly? They're probably friendly.", 'The signal gets stronger the lower we go. Just saying.']), { expr: 'h' });
          })
        ),
    };
    joe.use = {
      label: 'Talk to Joe',
      fn: () =>
        G.run(() =>
          G.scene(async () => {
            G.lookAt(joe);
            await G.say('joe', U.pick(['Door. Closed. Please.', "It's not YOUR chicken Alfredo. It's communal chicken Alfredo.", "Don't read my notebook.", "I'm almost done. It's gonna be {fire}."]), { expr: 'w' });
          })
        ),
    };
    G.on('cargo', () =>
      G.scene(async () => {
        G.lookAt(joe);
        await G.say('joe', 'Yo! Can you read? It says NO ENTRY.', { expr: 'a' });
        await G.say('caseoh', 'Kreek wants everybody on the bridge. ...What are you writing?', { expr: 'n' });
        await G.say('joe', 'Bars.', { expr: 'w' });
        await G.say('joe', "You'll hear 'em when they're ready.", { expr: 'n' });
        G.look(M.alfredo.x, M.alfredo.y, { pitch: -16 });
        await G.wait(0.9);
        await G.say('caseoh', 'Joe. Is that {my} chicken Alfredo?', { expr: 's' });
        G.lookAt(joe);
        await G.say('joe', '...What chicken Alfredo?', { expr: 'w' });
        await G.say('joe', "I'll be up in a sec. Close the door on your way out.", { expr: 'n' });
        met.joe = true;
        refresh();
      })
    );
    kreek.use = {
      label: 'Talk to KreekCraft',
      fn: () =>
        G.run(async () => {
          if (nMet() >= 3) return bridgeScene();
          await G.scene(async () => {
            G.lookAt(kreek);
            await G.say('kreek', "Case! Where's everybody? Speed's on the treadmill, Mateo's in the lab, and Joe is... somewhere in the back.", { expr: 't' });
            await G.say('kreek', "Go round 'em up. I'll keep us from crashing into Jupiter.", { expr: 'h' });
          });
        }),
    };
    G.on('bridge', () => bridgeScene(), { cond: () => nMet() >= 3 });

    async function bridgeScene() {
      if (G.flags.bridge) return;
      G.flags.bridge = true;
      await G.scene(async () => {
        await G.fade(1, 0.5);
        speed.anim = null;
        Object.assign(speed, { x: M.bridgeSpeed.x, y: M.bridgeSpeed.y, spr: 'speed' });
        Object.assign(mateo, { x: M.bridgeMateo.x, y: M.bridgeMateo.y });
        Object.assign(joe, { x: M.bridgeJoe.x, y: M.bridgeJoe.y, pose: null, spr: 'joe' });
        G.place({ x: 31.2, y: 7.8 }, EAST);
        await G.fade(0, 0.8);
        G.look(40, 7.6, { pitch: 6, speed: 2 });
        await G.say('kreek', 'Alright, crew. Look at that.', { expr: 'h' });
        await G.say('kreek', "Jupiter. Nobody's ever been this close. We're making history, boys.", { expr: 'h' });
        G.lookAt(speed);
        await G.say('speed', "Bro, it's so BIG. It's bigger than... it's bigger than {everything!}", { expr: 's' });
        G.lookAt(mateo);
        await G.say('mateo', 'The Kies signal is right below us. Kreek, if we dropped just a little lower—', { expr: 't' });
        G.lookAt(kreek);
        await G.say('kreek', 'Negative. We scan from orbit, we go home, we become legends. That is the plan.', { expr: 'n' });
        G.lookAt(joe);
        await G.say('joe', '...What if we went down there.', { expr: 'w' });
        await G.wait(0.9);
        await G.say('joe', 'Kidding. Obviously.', { expr: 'h' });
        for (let i = 0; i < 3; i++) {
          au().impact();
          G.eng.shake = 0.25;
          await G.wait(0.5);
        }
        G.lookAt(kreek);
        await G.say('kreek', '...Did the hull just {knock?}', { expr: 's' });
        au().jingle(0.5, 1, 10);
        await G.wait(0.8);
        w.sky = JI.art.sky.atmos;
        au().rumble(7, 0.7);
        au().alarm(6);
        G.fx = alarmPulse(w);
        G.eng.shake = 1;
        await G.say('kreek', 'Something grabbed the hull. Something is pulling us {DOWN!}', { expr: 's' });
        G.lookAt(speed);
        await G.say('speed', 'WHAT IS HAPPENING?!', { expr: 's' });
        G.lookAt(mateo);
        await G.say('mateo', "It's them! It's the Kies!", { expr: 's' });
        G.lookAt(kreek);
        await G.say('kreek', 'Everybody grab something! {BRACE! BRACE!}', { expr: 'a' });
        au().impact();
        ui().flash('#fff', 1.2);
        G.eng.shake = 2;
        await G.fade(1, 0.12);
        G.fx = null;
        au().ambient('none');
        await G.wait(1.2);
      });
      await G.transcript(
        [
          { who: 'kreek', line: 'Brace! BRACE!' },
          { who: 'speed', line: 'What is happening?!' },
          { who: 'mateo', line: 'Kies!' },
          { wait: 0.5 },
          { who: 'kreek', line: 'Inaudible' },
        ],
        { pre: 0.6 }
      );
      S.complete(1);
    }

    // ---- intro ----
    G.setMode('cutscene');
    ui().fadeNow(1);
    await G.card(1, 'The Keystone', 'Jupiter orbit. Day 412 of the mission.');
    G.setMode('cutscene');
    au().alarm(2);
    await G.fade(0, 1.4);
    await G.say('kreek', 'Gooood morning, Keystone! This is your captain speaking.', { radio: true, expr: 'h' });
    await G.say('kreek', 'We hit Jupiter orbit in twenty minutes. Round up the crew and meet me on the {bridge}.', { radio: true, expr: 't' });
    await G.say('caseoh', 'Five more minutes...', { expr: 'w' });
    await G.say('kreek', "There's chicken Alfredo in the mess.", { radio: true, expr: 'n' });
    await G.say('caseoh', "I'm up. I'm up!", { expr: 'h' });
    G.setMode('play');
    refresh();
    ui().toast(ui().touch ? 'Stick — move · Drag — look · USE — interact' : 'WASD — move · Mouse — look · E — use · F — flashlight', 6);
  }

  // =====================================================================
  //                 CHAPTER 2 — KIES KIES KIES (Mateo)
  // =====================================================================
  async function ch2(cp) {
    const spawn = cp === 0 ? 'start' : cp === 1 ? { x: 11.5, y: 12.4, a: NORTH } : { x: 14.6, y: 2.5, a: EAST };
    const w = setup('west', spawn, { amb: 'jupiter', helmets: true, flash: true });
    const M = w.marks;
    const L = [M.lair1, M.lair2, { x: 20.5, y: 2.5 }, { x: 27.5, y: 2.5 }, { x: 11.5, y: 8.5 }, { x: 22, y: 14.5 }];
    batteries(w, ['battery1', 'battery2', 'battery3', 'battery4']);
    G.prop('keyPile', M.pile.x, M.pile.y, { scale: 0.025 });
    G.prop('keyScatter', 7.2, 3.2, { scale: 0.02 });
    G.prop('keyScatter', 4.2, 5.4, { scale: 0.02 });
    G.prop('radioProp', 8.4, 5.6, { scale: 0.016 });
    G.prop('debris', 31.5, 11.0, { scale: 0.02 });
    G.prop('debris', 34.0, 18.2, { scale: 0.02 });
    const sitters = [M.nestKies1, M.nestKies2, M.nestKies3].map((m) => G.kies(m, { pose: 'kies_sit', lairs: L }));
    const ikey = cp < 2 ? G.prop('ignitionKey', M.keyOnPile.x + 0.06, M.keyOnPile.y, { scale: 0.016, z: 0.48, bright: 0.6 }) : null;
    w.useLabels['36,14'] = 'Keystone hatch';
    w.useLabels['1,14'] = w.useLabels['1,15'] = 'Look through the keyhole';
    G.wallUses.shipHatch = () => ui().toast('Not without the ignition key.');
    G.wallUses.keyhole = () => ui().toast('Something in there is looking back.');

    if (cp < 1) {
      const mateo = G.crew('mateo', 'mateo', M.mateoStart, { helmet: true });
      G.setMode('cutscene');
      ui().fadeNow(1);
      await G.card(2, 'Kies Kies Kies', 'The Keyring, west side.');
      G.setMode('cutscene');
      G.eng.shake = 0.5;
      await G.fade(0, 1.6);
      await G.say('caseoh', '...Ow. Everybody okay?', { expr: 's' });
      await G.say('kreek', 'Define okay. We crashed on some kind of giant ring. Made of metal. Floating {inside} Jupiter.', { radio: true, expr: 't' });
      await G.say('kreek', 'Worse news. Something ripped the {ignition key} right out of the dash. No key, no engine, no home.', { radio: true, expr: 's' });
      G.lookAt(mateo);
      await G.say('mateo', 'Something TOOK our key? ...Oh, that is so cool.', { expr: 'h' });
      await G.say('caseoh', 'That is the opposite of cool.', { expr: 'a' });
      await G.say('mateo', "The biggest metal readings are west of here. If the Kies took it, it's that way. O algo.", { expr: 't' });
      await G.say('mateo', 'Come on, Case! First contact!', { expr: 'h' });
      G.setMode('play');
      mateo.follow = true;
      G.objective('Head {WEST} along the walkway. Find the ignition key.', M.junction);
      ui().toast(ui().touch ? 'LIGHT — flashlight. Watch the battery.' : 'F — flashlight. Watch the battery.', 5);
      G.on([20, 13, 21, 16], () => G.bark('mateo', 'These walls look like teeth. Like the teeth on a key. Case, this whole place is a {key}!'));
      await G.reach('junction');
      await G.scene(async () => {
        mateo.follow = false;
        if (Math.hypot(mateo.x - P().x, mateo.y - P().y) > 3) {
          const b = G.eng.findBehindPlayer();
          if (b) Object.assign(mateo, b);
        }
        G.lookAt(mateo);
        await G.say('mateo', "A path going up! I'll check it out. You check out that big door thing.", { expr: 'h' });
        G.look(M.lock.x, M.lock.y, { speed: 3 });
        await G.wait(0.7);
        G.lookAt(mateo);
        await G.say('caseoh', 'We should stick together.', { expr: 't' });
        await G.say('mateo', "Two minutes! I'll be right back.", { expr: 'h' });
        w.setWall(11, 11, null);
        w.setWall(12, 11, null);
        au().door();
        mateo.solid = false;
        G.run(async () => {
          await G.walk(mateo, [{ x: 11.5, y: 12.2 }, M.mateoGate, M.mateoGone, { x: 11.5, y: 4.5 }, { x: 9.0, y: 4.5 }], 2.2);
          W_().remove(mateo);
        });
        G.lookAt(mateo, { speed: 3 });
        await G.until(() => mateo.y < 10.2 || mateo.dead);
        await G.wait(0.4);
        w.setWall(11, 11, 'gate');
        w.setWall(12, 11, 'gate');
        au().impact();
        G.eng.shake = 0.5;
        await G.wait(0.6);
        await G.say('caseoh', 'Mateo?!', { expr: 's' });
        await G.say('mateo', "Uh... the gate closed behind me. That's fine! It's fine. I'll find another way around.", { radio: true, expr: 't' });
        await G.say('mateo', 'Go check out the door thing!', { radio: true, expr: 'h' });
      });
      G.objective('Investigate the chamber to the {WEST}.', M.lockStand);
      await G.useWall('keyhole');
      await G.scene(async () => {
        W_().remove(mateo); // he is in the nest by now, even if the player rushed here
        G.look(0.5, 14.5, { speed: 5 });
        await G.say('caseoh', 'A keyhole. A {giant} keyhole. Who has a key this big?', { expr: 't' });
        await G.say('caseoh', "Let's see what's in there...", { expr: 'n' });
        await G.fade(0.8, 0.6);
        await guard(ui().jumpscare(0.5));
        ui().fadeNow(0);
        G.eng.shake = 0.6;
        await G.say('caseoh', 'NOPE. Nope nope nope nope.', { expr: 's' });
        au().rumble(3, 0.7);
        G.eng.shake = 0.8;
        await G.wait(1.4);
        await G.say('caseoh', '...Did the keyhole just turn by itself?', { expr: 's' });
        w.setWall(11, 11, null);
        w.setWall(12, 11, null);
        au().door();
        await G.wait(0.8);
        await G.say('mateo', "Case! The gate's open again! Did you do that?", { radio: true, expr: 't' });
        await G.say('mateo', "Never mind. There's a room up here. It is {full} of keys. A whole mountain of keys.", { radio: true, expr: 'h' });
        await G.say('mateo', "Our ignition key is right on top. And there's... things. Sitting around it.", { radio: true, expr: 's' });
        await G.say('mateo', "They look like keys too. Big ones. With legs. I think they're asleep.", { radio: true, expr: 's' });
        await G.say('mateo', "I'm just gonna grab it real quick—", { radio: true, expr: 't' });
        au().jingle(-0.4, 1, 12);
        au().staticBurst(0.4, 0.3);
        await G.say('mateo', 'Kies. Kies Kies Kies!', { radio: true, expr: 's', auto: 0.5 });
        await G.say('mateo', 'O ALGO! O ALGO!', { radio: true, expr: 's', auto: 0.5 });
        au().staticBurst(1.6, 0.5);
        await G.say('sys', '[ Inaudible ]', { auto: 1.2 });
        await G.say('caseoh', 'MATEO!', { expr: 's' });
      });
      await G.transcript([
        { who: 'mateo', line: 'Kies Kies Kies!' },
        { who: 'mateo', line: 'O Algo! O Algo!' },
        { who: 'mateo', line: 'Inaudible' },
        { who: 'mateo', status: 'dead', hold: 2.4 },
      ]);
      G.checkpoint(1);
    }

    if (cp < 2) {
      w.setWall(11, 11, null);
      w.setWall(12, 11, null);
      if (cp === 1) {
        G.setMode('cutscene');
        ui().fadeNow(1);
        await G.fade(0, 1);
      }
      G.setMode('play');
      G.objective('Find Mateo. Go {NORTH}.', M.helmet);
      const helm = G.prop('helmetProp', M.helmet.x, M.helmet.y, { scale: 0.017 });
      await G.reach({ x: M.helmet.x, y: M.helmet.y, r: 2.2 });
      await G.scene(async () => {
        G.lookDown(helm.x, helm.y);
        await G.kneel(true);
        await G.say('caseoh', "That's Mateo's helmet.", { expr: 's' });
        await G.say('caseoh', '...Mateo?', { expr: 's' });
        au().staticBurst(0.6, 0.2);
        await G.say('kreek', "Case, I lost Mateo's signal. Do you see him?", { radio: true, expr: 's' });
        await G.say('caseoh', '...Just his helmet.', { expr: 'w' });
        await G.say('kreek', 'Get the key and get back here. Please.', { radio: true, expr: 'w' });
        await G.kneel(false);
      });
      // the first one you actually see
      const k = G.kies(M.kiesScare, {});
      G.objective('Keep going {NORTH}.', M.nestDoor);
      await G.until(() => P().y < 5.9);
      await G.scene(async () => {
        P().flashOn = true;
        G.lookAt(k, { speed: 6 });
        au().stinger(0.6);
        await G.wait(1.3);
        G.eng.flashFlicker = 0.35;
        au().jingle(0, 1, 6);
        await G.wait(0.18);
        k.x = M.kiesScareClose.x;
        k.y = M.kiesScareClose.y;
        await G.wait(1.0);
        G.eng.flashFlicker = 0.35;
        await G.wait(0.18);
        W_().remove(k);
        au().screech(0, 0.9);
        await G.wait(0.9);
        await G.say('kreek', 'Case, your camera feed just glitched. What was THAT?!', { radio: true, expr: 's' });
        await G.say('caseoh', 'A key. A big key. With {legs}.', { expr: 's' });
        await G.say('sys', 'They only move when it is dark. Keep your light ON them.');
        await G.say('sys', 'Stare one down long enough and it backs off. For a while.');
      });
      G.objective('Enter the nest to the {WEST}. Take the ignition key.', M.pile);
      await G.useOnce(ikey, 'Take the ignition key');
      W_().remove(ikey);
      G.flags.key = true;
      au().pickup();
      ui().toast('Got: IGNITION KEY');
      await G.scene(async () => {
        await G.say('caseoh', 'Got it. Okay. Quietly. {Very} quietly...', { expr: 't' });
        au().jingle(0, 1, 14);
        for (const s of sitters) s.pose = null;
        G.lookAt(sitters[0], { speed: 3 });
        await G.wait(1.0);
        await G.say('caseoh', "...They're awake.", { expr: 's' });
        w.setWall(13, 2, null);
        w.setWall(13, 3, null);
        au().rumble(2, 0.6);
        await G.say('kreek', 'Case! A gate just opened on the high walk, east of you. {GO GO GO!}', { radio: true, expr: 's' });
      });
      // they scatter into the dark... and come back from somewhere else a few seconds later
      for (const s of sitters) {
        s.active = true;
        s.state = 'stalk';
        s.retreat(G.eng);
      }
      G.checkpoint(2);
    } else {
      w.setWall(11, 11, null);
      w.setWall(12, 11, null);
      w.setWall(13, 2, null);
      w.setWall(13, 3, null);
      G.flags.key = true;
      for (const s of sitters) {
        s.pose = null;
        s.active = true;
        s.state = 'stalk';
        s.retreat(G.eng); // same head start as the first attempt
      }
      G.setMode('cutscene');
      ui().fadeNow(1);
      await G.fade(0, 0.8);
    }

    G.setMode('play');
    au().playMusic('chase');
    G.objective('{RUN.} Get back to the Keystone.', M.hatch);
    G.kies(M.walkKies, { active: true, lairs: L, state: 'stalk' });
    await G.useWall('shipHatch', 'Enter the Keystone', ['36,14']);
    G.setMode('cutscene');
    au().door();
    au().stopMusic(1);
    await G.fade(1, 0.6);
    await G.say('kreek', "Case! You made it! ...Where's Mateo?", { radio: true, expr: 't' });
    await G.say('caseoh', "...He didn't make it, Kreek.", { expr: 'w' });
    await G.wait(0.8);
    await G.say('kreek', '...Okay. Okay. Key goes in the dash. Then we figure out the rest.', { radio: true, expr: 'w' });
    S.complete(2);
  }

  // =====================================================================
  //                 CHAPTER 3 — WHAT IS THAT (Speed, Kreek's mayday)
  // =====================================================================
  async function ch3(cp) {
    const spawn = cp === 0 ? 'start' : { x: 26.5, y: 10.2, a: NORTH };
    const w = setup('east', spawn, { amb: 'storm', helmets: true, flash: true });
    const M = w.marks;
    const L = [M.lair1, M.lair2, { x: 16.5, y: 11.5 }, { x: 22.5, y: 5.5 }, { x: 30, y: 16.5 }, { x: 11, y: 9.5 }];
    batteries(w, ['battery1', 'battery2', 'battery3']);
    G.prop('debris', 11.2, 10.0, { scale: 0.02 });
    G.prop('debris', 9.6, 17.6, { scale: 0.02 });
    w.useLabels['7,13'] = 'Keystone hatch';
    G.wallUses.shipHatch = () => ui().toast('Not without Speed and the fuel cell.');
    G.wallUses.keyhole = () => ui().toast('It hums. Something deep inside answers.');
    let radioP = null, fuel = null;
    const dropAtCorner = () => {
      radioP = G.prop('radioProp', M.radio.x, M.radio.y, { scale: 0.016 });
      fuel = G.prop('fuelCell', M.fuel.x, M.fuel.y, { scale: 0.02, bright: 0.35 });
    };

    if (cp < 1) {
      const speed = G.crew('speed', 'speed', M.speed, { helmet: true });
      // shapes that are only there when the lightning hits
      for (const g of [{ x: 21.8, y: 10.4 }, { x: 24.5, y: 12.6 }, { x: 31.2, y: 13.2 }, { x: 29.0, y: 19.5 }]) {
        G.prop('kies_idle1', g.x, g.y, {
          update(dt, e) {
            this.visible = e.world.lightning > 0.3;
            if (Math.hypot(e.player.x - this.x, e.player.y - this.y) < 4.5) this.dead = true;
          },
        });
      }
      G.setMode('cutscene');
      ui().fadeNow(1);
      await G.card(3, 'What Is That', 'The Keyring, east side. A storm is rolling in.');
      G.setMode('cutscene');
      await G.fade(0, 1.4);
      await G.say('kreek', "Key's in the dash. Engine still won't start, though. The crash knocked the {fuel cell} loose.", { radio: true, expr: 't' });
      await G.say('kreek', "Speed went out looking for it an hour ago. Now he's not answering. Can you go find him?", { radio: true, expr: 's' });
      await G.say('caseoh', 'Of course he went out alone.', { expr: 'w' });
      await G.say('kreek', "His tracker says he's out on the big round platform. Follow the walkway.", { radio: true, expr: 'n' });
      G.setMode('play');
      G.objective('Find Speed. Follow the walkway to the {BOW}.', M.speed);
      G.on([16, 6, 17, 8], () => G.bark('kreek', "Careful. That walkway's got no railings, and Jupiter's got no bottom."));
      await G.reach({ x: M.speed.x, y: M.speed.y, r: 4.6 });
      await G.scene(async () => {
        G.lookAt(speed);
        await G.say('speed', 'Case. Case, come here. Come look at this.', { expr: 's' });
        const ship = G.prop('kiesShip', 45.5, 14.0, {
          scale: 0.05,
          z: -0.6,
          update(dt, e) {
            this.visible = e.world.lightning > 0.12;
          },
        });
        G.look(M.speedLook.x, M.speedLook.y, { pitch: 10, speed: 2 });
        await G.wait(1.0);
        G.eng.lightningStrike();
        G.fx = () => (w.lightning = Math.max(w.lightning, 0.3 + 0.3 * Math.abs(Math.sin(G.time * 17) * Math.sin(G.time * 5.3))));
        await G.wait(0.5);
        await G.say('speed', 'What the [bleep] is that.', { expr: 's' });
        G.eng.lightningStrike();
        await G.wait(0.7);
        G.fx = null;
        G.lookAt(speed);
        await G.say('caseoh', 'Speed. Back away from the edge.', { expr: 's' });
        await G.say('speed', 'Yo, I just seen a—', { expr: 's', auto: 0.35 });
        W_().remove(ship);
        G.eng.forceDark = true;
        const amb = w.baseAmbient.slice();
        w.baseAmbient = [0.01, 0.01, 0.012];
        w.def.storm = false;
        w.lightning = 0;
        au().jingle(-0.8, 1, 10);
        au().jingle(0.8, 1, 10);
        au().staticBurst(1.6, 0.45);
        G.bark('speed', '[ Inaudible ]', { dur: 2, static: true });
        await G.wait(2.0);
        w.baseAmbient = amb;
        w.def.storm = true;
        G.eng.forceDark = false;
        speed.solid = false;
        G.run(async () => {
          await G.walk(speed, [{ x: 33.2, y: 16.4 }, M.speedRun1, M.speedRun2, M.speedRun3, M.speedGone], 5.0);
          W_().remove(speed);
          dropAtCorner();
        });
        G.lookAt(speed, { speed: 5 });
        await G.say('speed', "THEY'RE EVERYWHERE, BRO! {RUN!}", { expr: 's', auto: 0.9 });
        await G.wait(0.6);
      });
      G.objective('Follow Speed!', M.speedRun3);
      await G.until(() => radioP && Math.hypot(P().x - radioP.x, P().y - radioP.y) < 2.3);
      await G.scene(async () => {
        G.lookDown(radioP.x, radioP.y);
        await G.kneel(true);
        au().staticBurst(0.8, 0.3);
        await G.say('caseoh', "Speed's radio...", { expr: 's' });
        await G.say('caseoh', 'Speed? ...{SPEED!}', { expr: 's' });
        G.bark('speed', '[ Inaudible ]', { dur: 2.4, static: true });
        au().staticBurst(2.2, 0.3);
        await G.wait(2.6);
        await G.say('kreek', 'Case... his tracker just went dark.', { radio: true, expr: 'w' });
        await G.kneel(false);
      });
      await G.transcript([
        { who: 'speed', line: 'What the [bleep] is that' },
        { who: 'speed', line: 'Yo I just seen a-' },
        { who: 'speed', line: 'Inaudible' },
        { who: 'speed', status: 'dead', hold: 2.4 },
      ]);
      G.checkpoint(1);
    } else dropAtCorner();

    if (cp < 2) {
      if (cp === 1) {
        G.setMode('cutscene');
        ui().fadeNow(1);
        await G.fade(0, 1);
      }
      G.setMode('play');
      G.objective('Take the {FUEL CELL}.', M.fuel);
      await G.useOnce(fuel, 'Take the fuel cell');
      W_().remove(fuel);
      au().pickup();
      ui().toast('Got: FUEL CELL');
      await G.scene(async () => {
        au().staticBurst(0.5, 0.3);
        await G.say('kreek', "Case! {CASE!} Something's in the ship! They came in through the vents!", { radio: true, expr: 's' });
        await G.say('kreek', "They're grabbing everything! The keys, the consoles— NO! That's MINE! Put it {BACK!}", { radio: true, expr: 'a' });
        await G.say('kreek', 'NO NO NO NO! Somebody help me! {MAYDAY! MAYDAY!}', { radio: true, expr: 's', auto: 0.7 });
        au().staticBurst(1.8, 0.5);
        await G.say('sys', '[ Signal lost ]', { auto: 1.2 });
        await G.say('caseoh', '{KREEK!}', { expr: 's' });
      });
      G.checkpoint(2);
    } else {
      if (fuel) W_().remove(fuel);
      G.setMode('cutscene');
      ui().fadeNow(1);
      await G.fade(0, 0.8);
    }

    for (const m of [M.kies1, M.kies2, M.kies3, M.kies4]) G.kies(m, { active: true, lairs: L, state: 'stalk' });
    G.setMode('play');
    au().playMusic('chase');
    G.objective('Get back to the {KEYSTONE}. Lightning freezes them too.', M.hatch);
    await G.useWall('shipHatch', 'Enter the Keystone', ['7,13']);
    G.setMode('cutscene');
    au().door();
    au().stopMusic(1);
    await G.fade(1, 0.6);
    await G.transcript([
      { who: 'kreek', line: 'MAYDAY! MAYDAY!' },
      { who: 'kreek', line: 'Inaudible' },
      { who: 'kreek', status: 'missing', hold: 2.2 },
    ]);
    S.complete(3);
  }

  // =====================================================================
  //                 CHAPTER 4 — LAUGHING* (Joe's bars, the flashback)
  // =====================================================================
  const BARS = [
    ["Ahem. This one's called {Seat Saved}.", 'h'],
    ["Five on the ship, but I'm always the fifth,", 'x'],
    ["every crew photo, I'm cropped out the pic.", 'x'],
    ["Y'all played space volleyball, I sat on the bench,", 'a'],
    ["y'all ate in the mess while I ate by the vents.", 'a'],
    ["Then the hull started knockin', three knocks every night,", 'x'],
    ['little jingle-jangle voices sayin\' "you\'re alright."', 'h'],
    ["They don't call me weird and they don't pick me last,", 'x'],
    ['all they ever wanted was a key from the dash.', 'l'],
    ['Kies on the left. Kies on the right.', 'l'],
    ['First time in my life somebody saved me a seat tonight.', 'h'],
    ['So peace to the Keystone, peace to the crew,', 'x'],
    ["I'm out with my friends. They're shiny and new.", 'l'],
  ];
  async function ch4(cp) {
    const spawn = cp === 0 ? 'airlockIn' : cp === 1 ? { x: 31.6, y: 7.5, a: WEST } : { x: 26.5, y: 10.0, a: NORTH };
    const w = setup('shipDark', spawn, { amb: 'shipDark', flash: true, doors: { '*': { startOpen: true }, locker: { startOpen: false, locked: true } } });
    const M = w.marks;
    furnishShip(w, true);
    G.prop('alfredoStack', M.alfredo.x, M.alfredo.y, { scale: 0.022 });
    batteries(w, [{ x: 11.4, y: 13.6 }, { x: 20.6, y: 13.6 }, { x: 3.0, y: 12.6 }, { x: 28.6, y: 2.4 }, { x: 12.6, y: 1.6 }]);
    const L = [{ x: 3, y: 7.5 }, { x: 10.5, y: 12.5 }, { x: 18, y: 12.5 }, { x: 10.5, y: 3.5 }, { x: 26.5, y: 3.5 }, { x: 33, y: 4 }, { x: 33, y: 11 }, { x: 24.5, y: 12.2 }];
    const gunCase = G.prop('gunCase', M.locker.x, M.locker.y, { scale: 0.02, bright: 0.3 });
    w.doorById.locker.lockedLabel = 'Emergency locker';
    w.useLabels['16,0'] = 'Airlock hatch';
    G.wallUses.hatch = () => ui().toast('Not without the crew.');
    G.doorHandler = (d) => {
      if (d.id !== 'locker') return false;
      if (!G.flags.keycard) {
        au().locked();
        ui().toast("EMERGENCY LOCKER — captain's keycard required");
        return true;
      }
      d.locked = false;
      d.target = 1;
      au().door();
      ui().toast('Keycard accepted.');
      return true;
    };
    const roamers = () =>
      [0, 1].map((i) => {
        const k = G.kies(L[i * 3 + 1], { active: true, lairs: L, visible: false, state: 'dormant' });
        k.wake = 10 + i * 9;
        return k;
      });

    if (cp < 1) {
      G.setMode('cutscene');
      ui().fadeNow(1);
      await G.card(4, 'Laughing*', 'The Keystone. Main power offline.');
      G.setMode('cutscene');
      await G.fade(0, 1.6);
      await G.say('caseoh', 'Kreek? I got the fuel cell. ...Kreek?', { expr: 't' });
      await G.say('caseoh', 'Why is it so dark in here?', { expr: 's' });
      G.setMode('play');
      roamers();
      G.objective('Find KreekCraft. Check the {BRIDGE}.', { x: 33, y: 7.5 });
      const headset = G.prop('headsetProp', M.headset.x, M.headset.y, { scale: 0.016, bright: 0.2 });
      await G.useOnce(headset, 'Pick up the headset');
      W_().remove(headset);
      await G.scene(async () => {
        await G.say('caseoh', "Kreek's headset...", { expr: 's' });
        await G.say('caseoh', "His captain's keycard is still clipped to it.", { expr: 'n' });
        G.flags.keycard = true;
        ui().toast("Got: CAPTAIN'S KEYCARD");
        await G.wait(1.0);
        au().laugh();
        await G.say('joe', '[ Laughing ]', { radio: true, expr: 'l', name: 'Joe — on the headset' });
        await G.say('caseoh', 'Joe?! Joe, where are you? Are you okay?', { expr: 's' });
        await G.say('joe', 'Never better, big man.', { radio: true, expr: 'h' });
        await G.say('joe', 'Come to the back room. I left you something.', { radio: true, expr: 'x' });
      });
      await G.transcript([{ who: 'joe', line: 'Laughing*', hold: 2.2 }]);
      G.checkpoint(1);
    } else G.flags.keycard = true;

    if (cp < 2) {
      if (cp === 1) {
        roamers();
        G.setMode('cutscene');
        ui().fadeNow(1);
        await G.fade(0, 1);
      }
      G.setMode('play');
      G.objective('Go to the {CARGO} room.', { x: 26.5, y: 11.5 });
      const nb = G.prop('notebook', 27.6, 13.45, { scale: 0.018, z: 0.56, bright: 0.3 });
      await G.useOnce(nb, "Read Joe's notebook");
      G.objective('');
      await G.scene(async () => {
        G.look(nb.x, nb.y, { pitch: -24 });
        await G.say('note', 'DAY 3 — Space volleyball. Picked last. Again.');
        await G.say('note', 'DAY 58 — They ate lunch in the mess without me. I was literally in the next room.');
        await G.say('note', 'DAY 300 — Something keeps knocking on the hull at night. Three knocks. Like a question.');
        await G.say('note', 'DAY 301 — I knocked back.');
        await G.say('note', "DAY 411 — They want a key. Any key. If I give them one, they'll take me with them. They said they'd save me a seat.");
        await G.say('note', 'DAY 412 — Sorry, Case.');
        await G.say('caseoh', '...Joe. What did you do?', { expr: 's' });
        await G.say('note', 'The last page just says: BARS (DO NOT READ, CASE)');
        await G.say('caseoh', 'Oh no. He wrote {bars}.', { expr: 'w' });
      });
      await barsScene();
      G.checkpoint(2);
    } else {
      G.setMode('cutscene');
      ui().fadeNow(1);
      for (let i = 0; i < 3; i++) {
        const k = G.kies(L[i * 2 + 1], { active: true, lairs: L, visible: false, state: 'dormant' });
        k.wake = 3 + i * 3;
      }
      await G.fade(0, 1);
    }

    G.setMode('play');
    au().playMusic('tension');
    G.objective('Get the {FLARE GUN} from the EMERGENCY LOCKER.', { x: 20.5, y: 6.5 });
    await G.useOnce(gunCase, 'Take the flare gun');
    W_().remove(gunCase);
    const p = P();
    p.hasGun = true;
    p.ammo = 6;
    p.reserve = 18;
    G.eng.viewModel = 'gun';
    au().reload();
    G.setMode('cutscene');
    for (const e of W_().entities) if (e.kind === 'kies' && e.active && e.state !== 'dormant' && e.retreat) e.retreat(G.eng);
    await guard(ui().shout('I GOT A GUN!', 2.4));
    await G.fade(1, 0.6);
    au().stopMusic(0.8);
    await G.transcript([
      { who: 'joe', line: 'I gave them the key.' },
      { who: 'caseoh', line: 'I GOT A GUN!', hold: 2.4 },
    ]);
    S.complete(4);

    async function barsScene() {
      G.setMode('cutscene');
      G.objective('');
      au().playMusic('bars', 0.3);
      await G.say('joe', 'Turn around, big man.', { radio: true, expr: 'x' });
      await G.fade(1, 0.35);
      for (const e of W_().entities.slice()) if (e.kind === 'kies') W_().remove(e);
      const joe = G.crew('joe', 'joe', { x: 26.5, y: 7.6 }, { helmet: true, pose: 'joe_hgrin', solid: false });
      const crew = [{ x: 25.4, y: 7.25 }, { x: 27.6, y: 7.25 }, { x: 26.5, y: 6.5 }].map((m) => G.kies(m, { lairs: L }));
      G.place({ x: 26.5, y: 9.9 }, NORTH);
      G.lookAt(joe, { pitch: 2 });
      await G.fade(0, 0.35);
      for (let i = 0; i < BARS.length; i++) {
        const [line, expr] = BARS[i];
        if (i === 9) {
          au().jingle(-0.9, 0.9, 5);
          setTimeout(() => au().jingle(0.9, 0.9, 5), 700);
        }
        await G.say('joe', line, { expr, auto: Math.max(0.5, 2.72 - line.length / 46), cps: 46 });
      }
      au().stopMusic(0.4);
      await G.say('joe', '...Bars.', { expr: 'h' });
      await G.wait(0.6);
      await G.say('caseoh', 'Joe. Give me the key.', { expr: 'a' });
      await G.say('joe', "Y'all never saved me a seat.", { expr: 'w' });
      await G.fade(1, 0.8);
      await G.flashback();
      await G.wait(0.5);
      await G.fade(0, 1.2);
      au().jingle(0, 0.5, 4);
      await G.say('joe', '...They did.', { expr: 'w' });
      await G.say('joe', 'Bye, Case.', { expr: 'n' });
      G.run(async () => {
        joe.pose = null;
        await G.walk(joe, [{ x: 24.5, y: 7.6 }, { x: 16.5, y: 7.6 }, { x: 16.5, y: 5.5 }, { x: 16.5, y: 3.2 }], 1.8);
        W_().remove(joe);
        const d = W_().doorById.airlock;
        if (d) d.target = 0;
        au().door();
      });
      await G.wait(1.4);
      // the Kies melt back into the dark; they'll come looking soon
      au().jingle(0, 1, 10);
      for (const k of crew) {
        k.active = true;
        k.retreat(G.eng);
      }
      await G.wait(1.0);
    }
  }

  // =====================================================================
  //                 CHAPTER 5 — I GOT A GUN!
  // =====================================================================
  async function ch5(cp) {
    const spawn = cp === 0 ? 'start' : { x: 19.5, y: 15.4, a: NORTH };
    const w = setup('pad', spawn, { amb: 'jupiter', helmets: true, flash: true, gun: true, vm: 'gun' });
    const M = w.marks;
    flareBoxes(w, ['ammo1', 'ammo2', 'ammo3', 'ammo4', 'ammo5']);
    G.prop('debris', 16.4, 31.0, { scale: 0.02 });
    G.prop('debris', 23.0, 30.4, { scale: 0.02 });
    const hunter = (m, o = {}) => G.kies(m, Object.assign({ active: true, mode: 'hunter', hp: 2, speed: 2.05, state: 'stalk' }, o));

    if (cp < 1) {
      G.setMode('cutscene');
      ui().fadeNow(1);
      await G.card(5, 'I GOT A GUN!', 'The landing pad. Joe is getting away.');
      G.setMode('cutscene');
      await G.fade(0, 1.4);
      await G.say('caseoh', 'Six flares. Those things hate light.', { expr: 'a' });
      await G.say('caseoh', "Joe's got our key. I'm getting it {back}.", { expr: 'a' });
      G.setMode('play');
      ui().toast(ui().touch ? 'FIRE — flare · RELOAD — reload' : 'Click — fire a flare · R — reload', 6);
      G.objective('Head {NORTH}. Catch Joe.', M.arenaIn);
      await G.reach([11, 18, 28, 25]);
      au().playMusic('chase');
      G.objective('Survive.');
      const wave1 = ['k0', 'k1', 'k2', 'k3'].map((n) => hunter(M[n]));
      await G.until(() => alive(wave1) === 0);
      G.bark('caseoh', 'They shatter into... keys. Of course they do.');
      await G.wait(1.4);
      const wave2 = ['k4', 'k5', 'k6', 'k7'].map((n) => hunter(M[n]));
      await G.until(() => alive(wave2) === 0);
      au().stopMusic(2);
      G.objective('Up the shaft. {NORTH}.', M.shaftTop);
      await G.reach('shaftNorth');
      G.checkpoint(1);
    } else {
      G.setMode('cutscene');
      ui().fadeNow(1);
      await G.fade(0, 1);
    }

    G.setMode('play');
    G.objective('Get to the {LANDING PAD}.', M.padIn);
    const ship = G.prop('kiesShip', 20, 2.2, { scale: 0.035, bright: 0.4 });
    const joe = G.crew('joe', 'joe', { x: 20, y: 9.2 }, { helmet: true, solid: false });
    await G.reach([13, 1, 27, 12]);
    await G.scene(async () => {
      G.lookAt(joe);
      await G.say('caseoh', '{JOE!}', { expr: 'a' });
      await G.say('joe', 'Go home, Case!', { expr: 's' });
    });
    let joeAtShip = false;
    G.run(async () => {
      await G.walk(joe, [{ x: 20, y: 4.6 }], 0.55);
      joeAtShip = true;
    });
    G.bark('sys', '[ Joe running to the Kies ship ]', { dur: 3 });
    au().playMusic('chase');
    const wave3 = ['k8', 'k9', 'k10', 'k11', 'k12', 'k13'].map((n) => hunter(M[n], { speed: 1.9 }));
    G.objective('Hold them off!');
    const t0 = G.time;
    await G.until(() => joeAtShip && (alive(wave3) <= 2 || G.time > t0 + 25));

    // RELOADING!
    G.setMode('cutscene');
    G.objective('');
    const p = P();
    p.ammo = 0;
    p.reloadT = 1.15;
    au().reload();
    ui().shout('RELOADING!', 1.6);
    au().stopMusic(1.5);
    au().liftoff(9);
    ship.bright = 1;
    for (const k of W_().entities) if (k.kind === 'kies' && !k.dead) k.active = false;
    au().screech(0, 0.8);
    G.fx = (dt) => {
      G.eng.shake = Math.max(G.eng.shake, 0.22);
      for (const k of W_().entities) {
        if (k.kind !== 'kies' || k.dead) continue;
        k.alpha = Math.max(0, k.alpha - dt * 1.4);
        if (k.alpha <= 0) W_().remove(k);
      }
    };
    G.lookAt(joe);
    await G.wait(1.6);
    const alfredo = (await G.choice('Joe is getting away.', ['Toss him your chicken Alfredo', 'Let him go'])) === 0;
    if (alfredo) {
      await G.say('caseoh', 'JOE! {Catch!}', { expr: 'a' });
      await throwProp('alfredo', P(), joe, 0.8);
      await G.say('joe', '...You saved me some?', { expr: 's' });
      await G.wait(0.7);
      await G.say('joe', '...Here. Go home, Case.', { expr: 'h' });
    } else {
      await G.say('caseoh', '...Go, Joe.', { expr: 'w' });
      await G.wait(0.8);
      await G.say('joe', '...', { expr: 'w' });
    }
    await throwProp('ignitionKey', joe, M.keyDrop, 0.85);
    G.pickup('ignitionKey', M.keyDrop.x, M.keyDrop.y, () => {
      G.flags.gotKey = true;
      au().pickup();
      ui().toast('Got: IGNITION KEY');
    }, { scale: 0.016, bright: 0.6 });
    JI.save.endings = Array.from(new Set((JI.save.endings || []).map((x) => (x === 'pudding' ? 'alfredo' : x)).concat(alfredo ? 'alfredo' : 'letgo')));
    JI.save.lastEnding = alfredo ? 'alfredo' : 'letgo';
    JI.saveProgress();
    W_().remove(joe);
    au().door();
    let up = 0;
    G.fx = (dt) => {
      up += dt;
      ship.z += dt * (0.3 + up * 0.9);
      G.eng.shake = Math.max(G.eng.shake, 0.3 * Math.max(0, 1 - up / 5));
      for (const k of W_().entities) {
        if (k.kind !== 'kies' || k.dead) continue;
        k.alpha = Math.max(0, k.alpha - dt * 0.6);
        if (k.alpha <= 0) W_().remove(k);
      }
      if (up > 3) ship.alpha = Math.max(0, 1 - (up - 3) / 2);
    };
    G.look(ship.x, ship.y, { pitch: 40, speed: 1.5 });
    await G.wait(5.5);
    G.fx = null;
    W_().remove(ship);
    if (!alfredo) await G.say('caseoh', '...He left it.', { expr: 'w' });
    G.setMode('play');
    G.objective('Pick up the {IGNITION KEY}.', M.keyDrop);
    await G.until(() => G.flags.gotKey);
    G.setMode('cutscene');
    await G.say('caseoh', "...Let's go home.", { expr: 'w' });
    await G.fade(1, 1.6);
    await G.transcript(
      [
        { who: 'caseoh', line: 'Shooting*' },
        { who: 'joe', line: 'Joe running to the Kies ship*' },
        { who: 'caseoh', line: 'RELOADING!' },
        { who: 'joe', line: "Kies ship starting up and Joe's escape*", hold: 2.4 },
        { who: 'joe', status: 'escaped' },
        { who: 'caseoh', status: 'survivor', hold: 2.6 },
      ],
      { post: 2 }
    );
    await ending();
  }
  async function ending() {
    G.setMode('card');
    await guard(ui().card('', 'The Keystone left Jupiter eleven hours later.', 'One crew member was aboard.', 4.4));
    await guard(ui().card('', 'Its flight recorder was sealed and never released.', 'Officially, none of this ever happened.', 4.4));
    const n = JI.save.snacks.length;
    const rank = n >= SNACK_TOTAL ? 'Snack King of Jupiter' : n >= 10 ? 'Big Man' : n >= 5 ? 'Certified Snacker' : 'Still Hungry';
    await guard(ui().card('', 'Snacks recovered: ' + n + ' / ' + SNACK_TOTAL, 'Rank: ' + rank, 3.8));
    JI.save.finished = true;
    JI.save.unlocked = Math.max(JI.save.unlocked || 1, 6);
    JI.save.lastCh = 0;
    JI.save.lastCp = 0;
    JI.saveProgress();
    G.setMode('credits');
    await guard(S.rollCredits());
    S.start(6, 0);
  }

  // =====================================================================
  //                 POST-CREDITS — SEAT'S SAVED
  // =====================================================================
  async function ch6() {
    const w = setup('hall', 'start', { amb: 'hall', hasFlash: false, flash: false, vm: 'tray', speedMul: 0.55 });
    const M = w.marks;
    const alfredo = JI.save.lastEnding === 'alfredo' || JI.save.lastEnding === 'pudding'; // 'pudding' = saves from before the Alfredo swap
    G.prop('longTable', 11.6, 4.0, { w: 3.1, h: 0.5, solid: true, radius: 0.7 });
    for (const y of [3.0, 4.0, 5.0]) G.kies({ x: 12.45, y }, { pose: 'kies_sit' });
    for (const y of [3.0, 5.0]) G.kies({ x: 10.75, y }, { pose: 'kies_sit' });
    const chair = G.prop('chair', 10.75, 4.0, { scale: 0.02 });
    const saved = G.prop('keyScatter', 10.75, 4.0, { scale: 0.016, z: 0.3 });
    // the table card's top edge is at z 0.41: things just behind it at z 0.38 read as sitting on it
    G.prop('trayProp', 11.75, 3.2, { scale: 0.014, z: 0.38 });
    G.prop('trayProp', 11.75, 4.8, { scale: 0.014, z: 0.38 });
    G.setMode('cutscene');
    ui().fadeNow(1);
    await G.card('', "Seat's Saved", 'Somewhere above Jupiter.', 3.4);
    G.setMode('cutscene');
    await G.fade(0, 1.6);
    G.setMode('play');
    G.objective('Find a seat.', M.stop);
    await G.reach({ x: M.stop.x, y: M.stop.y, r: 0.9 });
    G.objective('');
    await G.scene(async () => {
      G.look(11.6, 4.0, { pitch: -6 });
      au().ambient('none');
      await G.wait(1.4);
      await G.say('joe', '...Is this seat taken?', { expr: 'w' });
      await G.wait(1.2);
      au().jingle(0, 0.6, 5);
      W_().remove(saved);
      await G.wait(0.7);
      await G.say('kies', 'Kies. Kies.');
      await G.say('sys', '[ It was saved. For you. ]');
      await G.say('joe', '...Thanks.', { expr: 'h' });
      await G.fade(1, 0.6);
      W_().remove(chair);
      G.place({ x: 10.6, y: 4.0 }, EAST);
      P().camZBase = 0.46;
      G.eng.viewModel = null;
      if (alfredo) G.prop('alfredo', 11.45, 3.85, { scale: 0.008, z: 0.4, bright: 0.3 }); // on the near edge, in front of Joe
      au().ambient('hall');
      await G.fade(0, 0.8);
      if (alfredo) {
        await G.say('joe', 'Oh! I brought chicken Alfredo. Somebody... saved me some.', { expr: 'h' });
        for (let i = 0; i < 5; i++) {
          au().jingle(U.rand(-0.8, 0.8), 0.6, 4);
          await G.wait(0.18);
        }
        await G.say('kies', 'KIES!');
      }
      await G.say('joe', 'So... do any of you guys play volleyball?', { expr: 'h' });
      for (let i = 0; i < 8; i++) {
        au().jingle(U.rand(-1, 1), 0.7, 3);
        await G.wait(0.12);
      }
      await G.wait(0.6);
      await G.fade(1, 2.0);
    });
    G.setMode('card');
    await guard(ui().card('', 'THE END', 'CaseOh will return.', 4));
    JI.main.toTitle();
  }

  // =====================================================================
  //                      CHAPTER FLOW / MENUS / CREDITS
  // =====================================================================
  const CHAPTERS = [null, ch1, ch2, ch3, ch4, ch5, ch6];
  const CH_TITLES = ['The Keystone', 'Kies Kies Kies', 'What Is That', 'Laughing*', 'I GOT A GUN!', "Post-credits: Seat's Saved"];
  function statusFor(ch, cp) {
    const s = {};
    if (ch > 2 || (ch === 2 && cp >= 1)) s.mateo = 'dead';
    if (ch > 3 || (ch === 3 && cp >= 1)) s.speed = 'dead';
    if (ch > 3) s.kreek = 'missing';
    if (ch > 5) {
      s.caseoh = 'survivor';
      s.joe = 'escaped';
    }
    return s;
  }
  S.start = function (ch, cp = 0) {
    G.cancelRun();
    G.ch = ch;
    G.cp = cp;
    G.flags = {};
    G.dying = false;
    G.fx = null;
    G.target = null;
    ui().closeMenu();
    ui().showHud(false);
    au().stopMusic(0.5);
    au().setHeartbeat(0);
    if (ch <= 5) {
      JI.save.lastCh = ch;
      JI.save.lastCp = cp;
      JI.saveProgress();
    }
    ui().resetStatus(statusFor(ch, cp));
    G.setMode('cutscene');
    G.run(() => CHAPTERS[ch](cp));
  };
  S.newGame = function () {
    S.start(1, 0);
  };
  S.complete = function (ch) {
    JI.save.unlocked = Math.max(JI.save.unlocked || 1, ch + 1);
    JI.saveProgress();
    S.start(ch + 1, 0);
  };
  S.chapterList = function () {
    return CH_TITLES.map((t, i) => ({
      label: i < 5 ? i + 1 + '. ' + t : t,
      disabled: i + 1 > (JI.save.unlocked || 1),
      fn: () => {
        ui().closeMenu();
        S.start(i + 1, 0);
      },
    }));
  };
  const CREDITS = [
    { cls: 'big', p: 'The Jupiter 2011 Incident' },
    { p: 'a fan-made horror parody' },
    { gap: 2 },
    { h: 'THE CREW' },
    { p: 'CaseOh' },
    { p: 'Darren "IShowSpeed" Watkins Jr.' },
    { p: 'KreekCraft' },
    { p: 'Joe Bartolozzi' },
    { p: 'Mateo O. Algo' },
    { cls: 'small', p: 'Parody versions of real creators, written as affectionate fan fiction. Nobody here actually went to Jupiter.' },
    { h: 'THE KIES' },
    { p: 'Themselves' },
    { h: 'BASED ON THE MEME' },
    { p: '"Jupiter Incident 2011" (TikTok, November 2026)' },
    { p: 'Earliest known "black box" video: @twxx5' },
    { p: 'Transcript-style edit: @ifunnyyoufunnywefunny' },
    { h: "JOE'S BACKSTORY FOOTAGE" },
    { p: '@frostt044' },
    { cls: 'small', p: "The cafeteria flashback is a clip from @frostt044's backstory video, shown with the creator's watermark intact. All credit for that footage goes to them." },
    { h: 'GAME, CODE, ART, MUSIC & SOUND' },
    { p: 'Built from scratch in code' },
    { cls: 'small', p: 'Raycasting engine, procedural pixel art and synthesized audio. No stream audio, samples or licensed music are used.' },
    { h: 'DISCLAIMER' },
    { cls: 'small', p: 'Unofficial, non-commercial fan work. Not affiliated with or endorsed by any creator named above. All events are fictional.' },
    { gap: 3 },
    { cls: 'big', p: 'Thanks for playing.' },
    { p: 'Stay for the post-credits scene.' },
  ];
  S.rollCredits = () => ui().credits(CREDITS, 60);
  S.bindEngine = function (e) {
    G.eng = e;
    e.on('caught', () => G.die());
    e.on('hurt', (k) => G.hurt(k));
    e.on('useDoor', (d) => {
      if (G.doorHandler && G.doorHandler(d)) return;
      if (d.locked) {
        au().locked();
        ui().toast(d.lockedLabel || 'Locked.');
        return;
      }
      d.target = d.target > 0.5 ? 0 : 1;
      au().door();
    });
    e.on('useWall', (key, x, y) => {
      const f = G.wallUses[key];
      if (f) f(x, y);
      else ui().toast('Nothing happens.');
    });
  };
})();
