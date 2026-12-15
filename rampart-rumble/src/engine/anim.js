/* Rampart Rumble — keyframe animation: compile, sample, blend, events (Animation Bible §2.3).
   Clip source format:
     { len, loop, next, blend, drag, wdrag, base:'otherClip'|poseObj,
       keys: [[t, ease, {ch:v…}, {ch:'easeOverride'…}?], …],
       ev: [[t, type, arg], …], cancel: [[from, to, [tags…]], …], trail: [from, to] }
   `ease` names how the pose ARRIVES at that key. Missing channels inherit from the previous key. */
'use strict';

RR.Anim = (function () {
  const R = RR.Rig, I = R.I, N = R.N;
  const clips = {};          // compiled clips by name
  const sources = {};        // raw sources (for the Lab)
  const lintLog = [];

  /* merge channels into a pose. Pseudo-channel `bl` = blade angle (arm convention, torso
     space): solved into the wrist so authors think in "where does the sword point". */
  function poseFrom(obj, base) {
    const p = base ? Float32Array.from(base) : R.newPose();
    if (obj) for (const k in obj) {
      if (k === 'bl') continue;
      if (I[k] === undefined) throw new Error('unknown channel ' + k);
      p[I[k]] = obj[k];
    }
    if (obj && obj.bl !== undefined) p[I.fa3] = obj.bl - 90 - p[I.fa1] - p[I.fa2] - p[I.wr];
    else if (obj && (obj.fa1 !== undefined || obj.fa2 !== undefined) && base && obj.fa3 === undefined && base._bl !== undefined) {
      // keep the previous blade angle when only the arm moves
      p[I.fa3] = base._bl - 90 - p[I.fa1] - p[I.fa2] - p[I.wr];
    }
    p._bl = 90 + p[I.fa1] + p[I.fa2] + p[I.fa3] + p[I.wr];
    return p;
  }

  function compile(name, src) {
    sources[name] = src;
    let start = R.newPose();
    if (src.base) start = typeof src.base === 'string' ? Float32Array.from(clips[src.base].vals.subarray(0, N)) : poseFrom(src.base);
    const keys = src.keys;
    const nk = keys.length;
    const times = new Float32Array(nk), eases = [], over = [];
    const vals = new Float32Array(nk * N);
    let cur = start;
    for (let i = 0; i < nk; i++) {
      const [t, ease, ch, ovr] = keys[i];
      times[i] = t;
      eases.push(RR.Ease.get(ease));
      if (ease === 'linear' && i > 0 && !src.gen) lintLog.push(`${name}: key ${i} uses linear easing`);
      cur = poseFrom(ch, cur);
      vals.set(cur, i * N);
      if (ovr) { const o = {}; for (const k in ovr) o[I[k]] = RR.Ease.get(ovr[k]); over.push(o); } else over.push(null);
    }
    if (nk > 1 && times[0] !== 0) lintLog.push(`${name}: first key not at 0`);
    const c = {
      name, len: src.len || (times[nk - 1] + 1), loop: !!src.loop, next: src.next || null,
      blend: src.blend === undefined ? 4 : src.blend, drag: src.drag === undefined ? 1 : src.drag,
      wdrag: src.wdrag === undefined ? null : src.wdrag,
      times, eases, over, vals, nk,
      ev: (src.ev || []).slice().sort((a, b) => a[0] - b[0]),
      cancel: src.cancel || [], trail: src.trail || null, tags: src.tags || {}, src,
    };
    clips[name] = c;
    return c;
  }
  function define(table) { for (const k in table) compile(k, table[k]); }

  /* sample channel range [chs] of clip at time t into out */
  function sampleInto(c, t, out, chs) {
    const nk = c.nk, times = c.times;
    if (nk === 1) { for (const ch of chs) out[ch] = c.vals[ch]; return; }
    let i0, i1, u;
    if (c.loop) {
      t = ((t % c.len) + c.len) % c.len;
      if (t >= times[nk - 1]) { i0 = nk - 1; i1 = 0; u = (t - times[i0]) / Math.max(1e-6, c.len - times[i0]); }
      else { i0 = 0; while (i0 < nk - 2 && t >= times[i0 + 1]) i0++; i1 = i0 + 1; u = (t - times[i0]) / Math.max(1e-6, times[i1] - times[i0]); }
    } else {
      if (t <= times[0]) { for (const ch of chs) out[ch] = c.vals[ch]; return; }
      if (t >= times[nk - 1]) { const o = (nk - 1) * N; for (const ch of chs) out[ch] = c.vals[o + ch]; return; }
      i0 = 0; while (i0 < nk - 2 && t >= times[i0 + 1]) i0++; i1 = i0 + 1;
      u = (t - times[i0]) / Math.max(1e-6, times[i1] - times[i0]);
    }
    u = u < 0 ? 0 : u > 1 ? 1 : u;
    const ease = c.eases[i1], ov = c.over[i1];
    const e = ease(u), a = i0 * N, b = i1 * N;
    for (let k = 0; k < chs.length; k++) {
      const ch = chs[k];
      if (R.STEPPED[ch]) { out[ch] = u >= 1 ? c.vals[b + ch] : c.vals[a + ch]; continue; }
      const ee = ov && ov[ch] ? ov[ch](u) : e;
      out[ch] = c.vals[a + ch] + (c.vals[b + ch] - c.vals[a + ch]) * ee;
    }
  }
  const ALL = Array.from({ length: N }, (_, i) => i);
  const HEAD = R.GROUP.head, BACK = R.GROUP.backArm, WRIST = R.GROUP.wrist;
  // rotation channels only ever used through sin/cos (a whole turn either way is the same
  // pose); the arm angles are left alone: pauldrons and the shield read them linearly
  const ANG = ['r', 'hr', 'tr', 'nr', 'fa3', 'wr', 'flr', 'blr'].map(n => I[n]);
  /** full sample with overlap drag: head lags 1.5f, back arm 2f, wrist 1f (× clip.drag; the
      wrist × clip.wdrag when given: strikes keep the blade nearly locked to the arm so the
      contact pose lands on its frame) */
  function sample(c, t, out) {
    sampleInto(c, t, out, ALL);
    const d = c.drag, wd = c.wdrag === null ? d : c.wdrag;
    if (d > 0) {
      sampleInto(c, t - 1.5 * d, out, HEAD);
      sampleInto(c, t - 2 * d, out, BACK);
    }
    if (wd > 0) sampleInto(c, t - wd, out, WRIST);
    return out;
  }

  /* ------------------------------------------------------------ player */
  function Player() {
    const P = {
      clip: null, name: '', t: 0, prevT: 0, speed: 1, done: false,
      from: R.newPose(), blendT: 0, blendLen: 0, out: R.newPose(), tmp: R.newPose(),
      onEvent: null, frozen: 0,
      play(name, o) {
        const c = clips[name];
        if (!c) { console.warn('missing clip', name); return; }
        if (o && o.restart === false && P.name === name) return;
        const bl = o && o.blend !== undefined ? o.blend : c.blend;
        if (P.clip && bl > 0) {
          P.from.set(P.out); P.blendT = 0; P.blendLen = bl;
          // a clip may end a whole turn round (a blade swung over the top back onto the
          // shoulder): take the short way to the new clip's first pose instead of unwinding it
          for (const i of ANG) { const d = P.from[i] - c.vals[i]; if (d > 180 || d < -180) P.from[i] -= 360 * Math.round(d / 360); }
        } else P.blendLen = 0;
        P.clip = c; P.name = name; P.t = (o && o.t) || 0; P.prevT = P.t; P.speed = (o && o.speed) || 1; P.done = false;
        // fire frame-0 events immediately
        fire(P, -1, P.t);
      },
      /** advance by `frames` sim frames; returns true when a non-looping clip finished */
      update(frames) {
        if (!P.clip) return false;
        const c = P.clip;
        P.prevT = P.t;
        P.t += frames * P.speed;
        if (P.blendLen) P.blendT += frames;
        if (c.loop) {
          if (P.t >= c.len) { fire(P, P.prevT, c.len); P.t -= c.len; fire(P, -1, P.t); return false; }
          fire(P, P.prevT, P.t);
        } else {
          fire(P, P.prevT, Math.min(P.t, c.len));
          if (P.t >= c.len && !P.done) { P.done = true; return true; }
        }
        return false;
      },
      /** evaluate pose at render time (alpha: 0..1 fraction of the next tick) */
      evaluate(alpha = 0) {
        const c = P.clip; if (!c) return P.out;
        let t = P.t + alpha * P.speed;
        if (!c.loop) t = Math.min(t, c.len);
        sample(c, t, P.out);
        if (P.blendLen && P.blendT + alpha < P.blendLen) {
          const u = RR.Ease.outQuad((P.blendT + alpha) / P.blendLen);
          const o = P.out, f = P.from;
          for (let i = 0; i < N; i++) o[i] = R.STEPPED[i] ? o[i] : f[i] + (o[i] - f[i]) * u;
        }
        return P.out;
      },
      inWindow(tag) {
        const c = P.clip; if (!c) return false;
        for (const w of c.cancel) if (P.t >= w[0] && P.t <= w[1] && w[2].includes(tag)) return true;
        return false;
      },
      progress() { return P.clip ? P.t / P.clip.len : 0; },
    };
    return P;
  }
  function fire(P, from, to) {
    if (!P.onEvent) return;
    const ev = P.clip.ev;
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i];
      if (e[0] > from && e[0] <= to) P.onEvent(e[1], e[2], e);
    }
  }

  return { clips, sources, define, compile, sample, sampleInto, Player, lintLog, poseFrom };
})();
