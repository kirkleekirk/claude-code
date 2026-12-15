/* Rampart Rumble — enemy controllers. Shared reaction handling (hurt, knockback, face the
   attacker, expressions, voice) lives in RR.Enemy; each kind adds its behaviour. */
'use strict';

RR.Enemy = class extends RR.Actor {
  constructor(o) {
    super(Object.assign({ team: 'enemy', mvx: 0, mvz: 0, face: -1, bleeds: true }, o));
    this.pup = RR.EnemyArt.puppet(this.kind, o.variant);
    this.pup.anim.onEvent = (t, a) => this.onEvent(t, a);
    this.home = { x: this.x, z: this.z };
    this.pup.play(this.P + 'idle', { blend: 0 });
  }
  get P() { return { grunt: 'g_' }[this.kind]; }
  onEvent(type, arg) {
    const W = this.world;
    if (type === 'step') RR.FX.X.dust((arg === 'B' ? this.pup.R.M.bootB : this.pup.R.M.bootF)[4], this.sy + 2, 1, 10, 12 * this.s);
    if (type === 'sfx') RR.Audio.sfx(arg, { x: this.x - W.cam.x + RR.W / 2 });
  }
  onHit(W, att, mv, dir, fromFront) {
    this.state = 'hurt'; this.st = 0; this.stun = mv.stun; this.mvx = 0; this.mvz = 0;
    this.face = -dir;
    this.vx = dir * mv.kb;
    this.pup.play(this.P + 'hurt', { blend: 0 });
    this.pup.hit(true, mv.power + 0.4);
    this.pup.setExpr(RR.Art.EXPR.hurt, 20);
    if (Math.random() < 0.6) RR.Audio.sfx('gruntHurt', { x: this.x - W.cam.x + RR.W / 2, gap: 0.12 });
  }
  /** walk toward a point; returns true when arrived */
  walkTo(x, z, sp) {
    const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz);
    if (d < 8) { this.mvx = 0; this.mvz = 0; return true; }
    this.mvx = (dx / d) * sp; this.mvz = (dz / d) * sp * 0.7;
    if (Math.abs(dx) > 4) this.face = dx > 0 ? 1 : -1;
    const nat = (this.pup.anim.clip.src.speed || 3) * (this.pup.R.d.poseK || 1) * this.s;
    this.pup.anim.speed = RR.M.clamp(Math.hypot(this.mvx, this.mvz) / nat, 0.5, 1.8);
    return false;
  }
};

/* Mask Grunt. In the style-proof slice it is a training post: it never dies (hp refills),
   shrugs off hits and trudges back to its spot. Full AI arrives with the Horde (M4). */
RR.Grunt = class extends RR.Enemy {
  constructor(o) { super(Object.assign({ kind: 'grunt', hp: 60, maxHp: 60, hurt: RR.DATA.hurt.grunt }, o)); }
  tick(W) {
    this.st++;
    const foe = W.players[0];
    switch (this.state) {
      case 'idle':
        if (foe && this.st > 24) { const f = foe.x > this.x ? 1 : -1; if (f !== this.face) { this.face = f; this.st = 0; } }
        if (Math.hypot(this.home.x - this.x, this.home.z - this.z) > 70 && this.st > 50) { this.state = 'walk'; this.st = 0; this.pup.play('g_walk', { blend: 6 }); }
        break;
      case 'walk':
        if (this.walkTo(this.home.x, this.home.z, 2.4)) { this.state = 'idle'; this.st = 0; this.pup.play('g_idle', { blend: 8 }); }
        break;
      case 'hurt':
        if (this.st >= this.stun) { this.state = 'idle'; this.st = 0; this.pup.play('g_idle', { blend: 8 }); if (this.hp <= 0) this.hp = this.maxHp; }
        break;
    }
    this.animate(W, { vx: this.mvx + this.vx, lookX: foe ? foe.x : null, lookY: foe ? foe.sy - 150 : null });
    this.x += this.mvx; this.z += this.mvz;
    this.physics(W);
  }
};
