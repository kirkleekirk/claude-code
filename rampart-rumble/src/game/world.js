/* Rampart Rumble — world: actors on the 2.5D lane, projection, hit-stop, camera, FX,
   z-sorted drawing. World coords: x (px along the stage), z (0 = back of lane … 280 = front),
   h (height above ground). Screen y = LANE.top + z − h; depth scale 0.93 → 1.04. */
'use strict';

RR.LANE = { top: 740, depth: 280, sMin: 0.93, sMax: 1.04 };

/* ------------------------------------------------------------------ Actor */
RR.Actor = class {
  constructor(o) {
    Object.assign(this, {
      x: 0, z: 140, h: 0, vx: 0, vz: 0, vh: 0, face: 1, scale: 1, grav: 0.9,
      team: 'enemy', kind: '', pup: null, hp: 100, maxHp: 100, stop: 0, shakeT: 0, dead: false, gone: false,
      grounded: true, hurt: { w: 30, h: 150, zr: 24 }, atk: null, state: 'idle', st: 0, world: null,
      friction: 0.78, trail: null, flash: 0, invuln: 0,
    }, o);
    this.px = this.x; this.pz = this.z; this.ph = this.h;
  }
  /** depth scale × own scale */
  get s() { return (RR.LANE.sMin + (this.z / RR.LANE.depth) * (RR.LANE.sMax - RR.LANE.sMin)) * this.scale; }
  get sy() { return RR.LANE.top + this.z - this.h; }
  /** interpolated screen position for rendering */
  view(alpha) {
    const a = this.stop > 0 || (this.world && this.world.stop > 0) ? 0 : alpha;
    const x = this.px + (this.x - this.px) * a, z = this.pz + (this.z - this.pz) * a, h = this.ph + (this.h - this.ph) * a;
    const wig = this.shakeT > 0 ? (this.shakeT % 2 ? 3.5 : -3.5) : 0;
    return { x: x + wig, y: RR.LANE.top + z - h, gy: RR.LANE.top + z, s: (RR.LANE.sMin + (z / RR.LANE.depth) * (RR.LANE.sMax - RR.LANE.sMin)) * this.scale, a, h };
  }
  /** integrate velocity, gravity, lane clamps, landing */
  physics(W) {
    this.x += this.vx; this.z += this.vz;
    if (!this.grounded || this.vh > 0) {
      this.vh -= this.grav; this.h += this.vh;
      if (this.h <= 0) { const sp = -this.vh; this.h = 0; this.vh = 0; this.grounded = true; this.onLand && this.onLand(W, sp); }
      else this.grounded = false;
    }
    if (this.grounded) { this.vx *= this.friction; this.vz *= this.friction; if (Math.abs(this.vx) < 0.05) this.vx = 0; if (Math.abs(this.vz) < 0.05) this.vz = 0; }
    this.z = RR.M.clamp(this.z, 0, RR.LANE.depth);
    this.x = RR.M.clamp(this.x, W.minX + 40, W.maxX - 40);
  }
  /** animate: advance clip, consume root motion, then solve + springs at the sim pose */
  animate(W, env) {
    const p = this.pup;
    p.update(1, env);
    if (p.rootDX) this.x += p.rootDX * this.face * this.s;
    p.evaluate(0);
    p.solve(this.x, this.sy, this.face, this.s);
    p.stepSoft();
  }
  drawShadow(ctx, alpha) {
    const v = this.view(alpha);
    const k = 1 / (1 + v.h / 160);
    RR.Art.groundShadow(ctx, v.x, v.gy, 58 * v.s * k * (this.shadowW || 1), 0.26 * k);
  }
  draw(ctx, alpha, DL) {
    const v = this.view(alpha), p = this.pup;
    if (this.trail) this.trail.draw(ctx);
    p.evaluate(v.a);
    p.solve(v.x, v.y, this.face, v.s);
    DL.reset(); p.draw(DL, {});
    DL.render(ctx, { flash: this.flash > 0 ? 1 : 0 });
  }
  /** blade sub-frame samples for the weapon trail (grip + tip in world-screen space) */
  sampleTrail(t0, t1, bladeLen) {
    const c = this.pup.anim.clip;
    if (!this.trail || !c || !c.trail || t1 < c.trail[0] || t0 > c.trail[1]) return;
    const g = this._ghost || (this._ghost = RR.Rig.create(this.pup.art.dims));
    const tmp = RR.Actor._tmp;
    for (let k = 1; k <= 6; k++) {
      const tt = t0 + (t1 - t0) * k / 6;
      if (tt < c.trail[0] || tt > c.trail[1]) continue;
      RR.Anim.sample(c, tt, tmp); tmp[RR.Rig.I.x] = 0;
      const x = this.px + (this.x - this.px) * k / 6;
      RR.Rig.solve(g, x, this.sy, this.face, this.s, tmp);
      const m = g.M.weapon;
      this.trail.add(m[4], m[5], RR.Mat.tx(m, bladeLen, 0), RR.Mat.ty(m, bladeLen, 0));
    }
  }
};
RR.Actor._tmp = RR.Rig.newPose();

/* ------------------------------------------------------------------ World */
RR.World = function (o = {}) {
  const DL = RR.Pen.List(200);
  const W = {
    ents: [], players: [], enemies: [], cam: RR.Camera(), scene: o.scene || null,
    minX: o.minX || 0, maxX: o.maxX || (o.scene ? o.scene.width : 4000),
    stop: 0, time: 0,
    add(e) { e.world = W; W.ents.push(e); (e.team === 'player' ? W.players : W.enemies).push(e); return e; },
    /** freeze: global (heavy/crit/parry/kill) or just the two actors (light hits) */
    hitStop(n, att, vic) {
      if (!att) { W.stop = Math.max(W.stop, n); return; }
      att.stop = Math.max(att.stop, n); vic.stop = Math.max(vic.stop, n + 1); vic.shakeT = Math.max(vic.shakeT, n + 1);
    },
    update() {
      W.time++;
      if (W.scene) RR.BG.update(W.scene);
      if (W.stop > 0) {
        W.stop--;
        for (const e of W.ents) if (e.shakeT > 0) e.shakeT--;
        RR.FX.update(true); W.cam.update();
        return;
      }
      for (const e of W.ents) { e.px = e.x; e.pz = e.z; e.ph = e.h; }
      for (const e of W.ents) {
        if (e.shakeT > 0) e.shakeT--;
        if (e.flash > 0) e.flash--;
        if (e.stop > 0) { e.stop--; continue; }
        e.tick(W);
      }
      RR.Combat.resolve(W);
      if (W.ents.some(e => e.gone)) {
        W.ents = W.ents.filter(e => !e.gone); W.players = W.players.filter(e => !e.gone); W.enemies = W.enemies.filter(e => !e.gone);
      }
      RR.FX.update(false);
      const pts = W.players.map(p => ({ x: p.x, w: 1 }));
      const lead = W.players.length === 1 ? W.players[0].face * 90 : 0;
      W.cam.frame(pts, lead);
      W.cam.update();
    },
    render(ctx, alpha) {
      const cam = W.cam, a = W.stop > 0 ? 0 : alpha;
      if (W.scene) RR.BG.drawBack(ctx, W.scene, cam, a);
      ctx.save(); cam.apply(ctx, a, 1);
      RR.FX.draw(ctx, 0, cam);
      for (const e of W.ents) e.drawShadow(ctx, a);
      const list = W.ents.slice().sort((p, q) => p.z - q.z);
      for (const e of list) e.draw(ctx, a, DL);
      RR.FX.draw(ctx, 1, cam); RR.FX.draw(ctx, 2, cam);
      ctx.restore();
      if (W.scene) RR.BG.drawFront(ctx, W.scene, cam, a);
      ctx.save(); cam.apply(ctx, a, 1); RR.FX.draw(ctx, 3, cam); ctx.restore();
    },
  };
  W.cam.tx = o.camX || RR.W / 2; W.cam.snap();
  return W;
};
