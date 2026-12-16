// Uniform grid for fast "who is near this point" queries on moving entities.
import { WORLD } from './state.js';

export class SpatialHash {
  constructor(cell = 2.5) {
    this.cell = cell;
    this.off = WORLD + 10;
    this.n = Math.ceil((this.off * 2) / cell);
    this.cells = Array.from({ length: this.n * this.n }, () => []);
    this.used = [];
  }
  clear() {
    for (const c of this.used) c.length = 0;
    this.used.length = 0;
  }
  idx(x, z) {
    let cx = Math.floor((x + this.off) / this.cell), cz = Math.floor((z + this.off) / this.cell);
    if (cx < 0) cx = 0; else if (cx >= this.n) cx = this.n - 1;
    if (cz < 0) cz = 0; else if (cz >= this.n) cz = this.n - 1;
    return cz * this.n + cx;
  }
  insert(o) {
    const c = this.cells[this.idx(o.x, o.z)];
    if (c.length === 0) this.used.push(c);
    c.push(o);
  }
  // Collect objects whose centre is within r (+ their own radius) of (x,z).
  query(x, z, r, out, pad = 1) {
    out.length = 0;
    const c = this.cell, o = this.off, n = this.n;
    const R = r + pad;
    const x0 = Math.max(0, Math.floor((x - R + o) / c)), x1 = Math.min(n - 1, Math.floor((x + R + o) / c));
    const z0 = Math.max(0, Math.floor((z - R + o) / c)), z1 = Math.min(n - 1, Math.floor((z + R + o) / c));
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const list = this.cells[cz * n + cx];
      for (let i = 0; i < list.length; i++) {
        const e = list[i], dx = e.x - x, dz = e.z - z, rr = r + e.r;
        if (dx * dx + dz * dz <= rr * rr) out.push(e);
      }
    }
    return out;
  }
  nearest(x, z, maxR, filter) {
    let best = null, bd = maxR * maxR;
    const c = this.cell, o = this.off, n = this.n;
    const x0 = Math.max(0, Math.floor((x - maxR + o) / c)), x1 = Math.min(n - 1, Math.floor((x + maxR + o) / c));
    const z0 = Math.max(0, Math.floor((z - maxR + o) / c)), z1 = Math.min(n - 1, Math.floor((z + maxR + o) / c));
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const list = this.cells[cz * n + cx];
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (filter && !filter(e)) continue;
        const dx = e.x - x, dz = e.z - z, d = dx * dx + dz * dz;
        if (d < bd) { bd = d; best = e; }
      }
    }
    return best;
  }
}
