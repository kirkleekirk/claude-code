/* Rampart Rumble — the knight controller: reads a player slot (or an autopilot), runs the
   state machine, drives the puppet, buffers inputs, spawns footstep dust, swings trails. */
'use strict';

RR.Knight = class extends RR.Actor {
  constructor(o) {
    super(Object.assign({ team: 'player', kind: 'knight', hp: 100, maxHp: 100, hurt: RR.DATA.hurt.knight, friction: 0.72, mvx: 0, mvz: 0 }, o));
    this.lo = o.lo;
    this.pup = RR.KnightArt.puppet(o.lo);
    this.pup.anim.onEvent = (t, a) => this.onEvent(t, a);
    this.trail = RR.FX.Trail(40);
    this.applyGear();
    this.buf = { light: 0 };
    this.combo = 0; // place in the light chain (1-4)
    this.ax = { x: 0, y: 0 };
    this.walkSpd = 4.6; this.depthSpd = 2.9;
    this.auto = o.auto || null;
    this.play('idle', { blend: 0 });
  }
  /** derived gear values: sword class (moveset), reach, trail colour */
  applyGear() {
    const sw = this.pup.art.skin.sw;
    this.cls = sw.cls; this.reach = sw.len; this.trail.col = sw.glow || '#bfe6ff';
  }
  /** swap gear mid-game (camp wardrobe, loot): the current move carries on in the new class */
  setLoadout(lo) {
    const cls = this.cls;
    this.lo = lo; RR.KnightArt.reskin(this.pup, lo); this.applyGear();
    if (this.cls !== cls && this.anim) this.play(this.anim, { blend: 4 });
  }
  clip(base) { const n = 'k_' + base + '_' + this.cls; return RR.Anim.clips[n] ? n : RR.Anim.clips['k_' + base] ? 'k_' + base : 'k_' + base + '_broad'; }
  play(base, o) { this.pup.play(this.clip(base), o); this.anim = base; }
  readInput() {
    if (this.auto) return this.auto(this);
    const P = RR.Input.players[this.slot];
    if (!P) return { x: 0, y: 0, light: false };
    RR.Input.devAxis(P.dev, this.ax);
    return { x: this.ax.x, y: this.ax.y, light: RR.Input.devPressed(P.dev, 'light') };
  }
  attack(name) {
    this.state = 'attack'; this.st = 0; this.buf.light = 0; this.mvx = 0; this.mvz = 0; this.atk = null;
    this.play(name, { blend: 2 });
  }
  /** the light chain: 1, 2, 3, then the finisher, then round again. A held direction turns the
      knight between swings, so a combo can switch sides. */
  lightNext(inp) {
    if (Math.abs(inp.x) > 0.2) this.face = inp.x > 0 ? 1 : -1;
    this.combo = this.combo % 4 + 1;
    this.attack('light' + this.combo);
  }
  tick(W) {
    const inp = this.readInput();
    if (inp.light) this.buf.light = 8; else if (this.buf.light > 0) this.buf.light--;
    this.st++;
    const t0 = this.pup.anim.t;
    switch (this.state) {
      case 'idle': case 'walk': {
        if (this.buf.light) { this.combo = 0; this.lightNext(inp); break; }
        const moving = Math.abs(inp.x) + Math.abs(inp.y) > 0.1;
        const tx = inp.x * this.walkSpd, tz = inp.y * this.depthSpd;
        this.mvx += (tx - this.mvx) * 0.5; this.mvz += (tz - this.mvz) * 0.5;
        if (moving) {
          if (Math.abs(inp.x) > 0.2) this.face = inp.x > 0 ? 1 : -1;
          if (this.state !== 'walk') { this.state = 'walk'; this.st = 0; this.play('walk', { blend: 5 }); }
          // the cycle's planted foot travels speed × poseK (clip offsets are scaled to the body) × s
          const sp = Math.hypot(this.mvx, this.mvz * 1.25), nat = (this.pup.anim.clip.src.speed || 4) * (this.pup.R.d.poseK || 1) * this.s;
          this.pup.anim.speed = RR.M.clamp(sp / nat, 0.55, 2);
        } else if (this.state !== 'idle') { this.state = 'idle'; this.st = 0; this.play('idle', { blend: 8 }); }
        if (!moving && Math.abs(this.mvx) < 0.2) this.mvx = 0;
        break;
      }
      case 'attack': {
        if (this.buf.light && this.pup.anim.inWindow('light')) { this.lightNext(inp); break; }
        if (this.pup.anim.done) { this.state = 'idle'; this.st = 0; this.atk = null; this.play('idle', { blend: 6 }); }
        break;
      }
    }
    const foe = this.nearestFoe(W);
    this.animate(W, { vx: this.mvx + this.vx, lookX: foe ? foe.x : null, lookY: foe ? foe.sy - 120 : null });
    this.x += this.mvx; this.z += this.mvz;
    this.physics(W);
    this.trail.tick();
    this.sampleTrail(t0, this.pup.anim.t, this.reach);
  }
  nearestFoe(W) {
    let best = null, bd = 900;
    for (const e of W.enemies) { if (e.dead) continue; const d = Math.abs(e.x - this.x) + Math.abs(e.z - this.z); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  onEvent(type, arg) {
    const W = this.world;
    switch (type) {
      case 'hit': this.atk = { mv: RR.DATA.moves[arg], id: arg, hitSet: new Set() }; return;
      case 'hitoff': this.atk = null; return;
    }
    RR.KnightFX.event(type, arg, { pup: this.pup, s: this.s, floor: this.sy - this.h, pan: this.x - W.cam.x + RR.W / 2, cam: W.cam });
  }
};
