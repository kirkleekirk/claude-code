// Strains: the infection in the survivor's blood, the run's big power spikes. One is chosen in
// the prepare phase before wave STRAIN_WAVE, when it awakens; before wave MUTATE_WAVE it mutates
// into a stronger form. Hooks are installed once at awakening and read s.stage, so a mutation
// only has to raise the stage (and add any flat stats).
import { G, later } from './state.js';
import { rand, TAU, chance } from './util.js';

export const STRAIN_WAVE = 4, MUTATE_WAVE = 7;

const C = () => G.combat;
// strain damage grows with the horde, like special cards
const sd = (p, base) => base * p.st.aDmg * p.st.dmgAll * (G.waves ? Math.sqrt(G.waves.scale.hp) : 1);
const qTmp = [];
const around = (x, z, r) => G.zombies.query(x, z, r, qTmp).filter((e) => e.alive && e.y > -0.9);

export const STRAINS = [
  {
    id: 'rage', name: 'Rage Strain', mut: 'Frenzy', icon: 'skull', color: '#ff5a3c',
    awake: 'Kills in quick succession stack <b>Rage</b>: <b>+2%</b> damage per stack, up to 15. Rage fades 3s after your last kill.',
    mutate: 'Rage stacks up to <b>30</b>, and every stack also adds <b>+1%</b> fire rate and move speed.',
    hud: (s) => (s.st ? String(s.st) : ''),
    awaken(p, s) {
      s.st = 0; s.t = 0; s.k = 1;
      p.on('kill', () => { s.st = Math.min(s.stage > 1 ? 30 : 15, s.st + 1); s.t = 3; });
      p.on('tick', (dt) => {
        if (s.t > 0 && (s.t -= dt) <= 0) s.st = 0;
        // Frenzy: fire rate and speed follow the stacks (every other modifier multiplies, so
        // swapping our own factor in and out is safe)
        const k = s.stage > 1 ? 1 + s.st * 0.01 : 1;
        if (k !== s.k) { p.mods.rate *= k / s.k; p.st.speed *= k / s.k; s.k = k; }
      });
      p.on('dmg', () => 1 + s.st * 0.02);
    },
  },
  {
    id: 'iron', name: 'Iron Strain', mut: 'Ironhide', icon: 'shield', color: '#b9c4cc',
    awake: '<b>+30%</b> max health and <b>+8%</b> damage resistance.',
    mutate: '<b>+15%</b> more max health, and every 8s an <b>iron shell</b> soaks damage equal to 20% of your max health.',
    awaken(p, s) {
      grow(p, 1.3); p.st.armor += 0.08; s.t = 2;
      p.on('tick', (dt) => {
        if (s.stage < 2 || (s.t -= dt) > 0) return;
        s.t = 8;
        const cap = p.st.maxHp * 0.2;
        if (p.tempShield >= cap) return;
        p.tempShield = cap;
        G.fx.ring(p.x, p.z, 0.4, 2.2, 0.4, 2.4, 2.6, 2.8);
        G.fx.text(p.x, 2.8, p.z, 'IRON SHELL', '#d0dae2', 15, 0.8);
        if (G.audio) G.audio.play('clang');
      });
    },
    mutated(p) { grow(p, 1.15); },
  },
  {
    id: 'blood', name: 'Blood Strain', mut: 'Hemophage', icon: 'drop', color: '#e0283a',
    awake: 'Every kill heals <b>1.5%</b> of your max health.',
    mutate: 'Kills heal <b>2.5%</b>, and healing past full health becomes an <b>overshield</b> (up to 30% of max health).',
    awaken(p, s) {
      p.on('kill', () => {
        if (!p.alive) return;
        const h = p.st.maxHp * (s.stage > 1 ? 0.025 : 0.015), room = p.st.maxHp - p.hp;
        p.heal(h, true);
        if (s.stage > 1 && h > room) p.tempShield = Math.min(p.st.maxHp * 0.3, p.tempShield + h - room);
      });
    },
  },
  {
    id: 'volt', name: 'Volt Strain', mut: 'Stormcaller', icon: 'bolt', color: '#5ab8ff',
    awake: 'Every <b>3s</b>, lightning strikes the toughest zombie near you and arcs to <b>3</b> more.',
    mutate: 'Lightning strikes every <b>1.5s</b>, arcs to <b>5</b> zombies and stuns them.',
    awaken(p, s) {
      s.t = 1.5;
      p.on('tick', (dt) => {
        if ((s.t -= dt) > 0) return;
        let t = null;
        for (const e of around(p.x, p.z, 11)) if (!t || e.hp > t.hp) t = e;
        if (!t) { s.t = 0.4; return; }
        s.t = s.stage > 1 ? 1.5 : 3;
        later(0, () => strike(p, s, t));
      });
    },
  },
  {
    id: 'void', name: 'Void Strain', mut: 'Abyss', icon: 'vortex', color: '#a46aff',
    awake: 'Every <b>20</b> kills tear open a <b>rift</b> where the last zombie fell: it drags the horde in, then collapses.',
    mutate: 'A rift opens every <b>10</b> kills, and rifts are bigger.',
    hud: (s) => String((s.stage > 1 ? 10 : 20) - s.n),
    awaken(p, s) {
      s.n = 0;
      p.on('kill', (z) => {
        if (++s.n < (s.stage > 1 ? 10 : 20)) return;
        s.n = 0;
        const x = z.x, zz = z.z, big = s.stage > 1 ? 1.35 : 1;
        later(0, () => {
          if (G.mode !== 'play') return;
          C().singularity(x, zz, { R: 3.6 * big * p.st.area, pull: 3, dur: 1.3, dmg: sd(p, 55) * big, blastR: 2.4 * big, dps: sd(p, 16), mark: 0 });
        });
      });
    },
  },
  {
    id: 'ash', name: 'Ash Strain', mut: 'Pyre', icon: 'flame', color: '#ff8a2a',
    awake: 'Hits have a <b>12%</b> chance to set zombies <b>ablaze</b>, and burning zombies take <b>+15%</b> damage.',
    mutate: 'Burning zombies <b>explode</b> in flames when they die, setting others alight.',
    awaken(p, s) {
      s.tok = 4;
      p.on('hit', (z) => { if (z.alive && chance(0.12)) C().ignite(z, sd(p, 8)); });
      p.on('dmg', (z) => (z && z.burnT > 0 ? 1.15 : 1));
      // a budget keeps chains of exploding corpses from snowballing in a packed horde
      p.on('tick', (dt) => { s.tok = Math.min(6, s.tok + dt * 6); });
      p.on('kill', (z) => {
        if (s.stage < 2 || !(z.burnT > 0) || s.tok < 1) return;
        s.tok--;
        const x = z.x, zz = z.z;
        later(0, () => {
          if (G.mode !== 'play') return;
          const R = 2.2 * p.st.area;
          C().explode(x, zz, R, sd(p, 30), { src: 'special', knock: 3, color: [4, 1.6, 0.4], quiet: true });
          for (const e of around(x, zz, R + 0.6)) C().ignite(e, sd(p, 8));
        });
      });
    },
  },
];
export const STRAIN = Object.fromEntries(STRAINS.map((s) => [s.id, s]));

function grow(p, k) { p.st.maxHp *= k; p.hp = Math.min(p.st.maxHp, p.hp * k); }

function strike(p, s, t) {
  if (G.mode !== 'play' || !t.alive) return;
  const big = s.stage > 1, hit = new Set([t]);
  G.fx.bolt([t.x + rand(-1, 1), 14, t.z + rand(-1, 1), t.x, 0.4, t.z], 0.16, 1.4, 2.8, 6, 0.16);
  G.fx.ring(t.x, t.z, 0.3, 2.2, 0.35, 1.4, 2.8, 6);
  if (G.audio) G.audio.play('thunderZap', t.x, t.z);
  C().damageZombie(t, sd(p, 70), { src: 'special', stun: big ? 0.7 : 0, color: '#9ad8ff', noKnock: true });
  let from = t;
  for (let i = 0; i < (big ? 5 : 3); i++) {
    let n = null, nd = 36;
    for (const e of around(from.x, from.z, 6)) {
      if (hit.has(e)) continue;
      const d = (e.x - from.x) ** 2 + (e.z - from.z) ** 2;
      if (d < nd) { nd = d; n = e; }
    }
    if (!n) break;
    hit.add(n);
    G.fx.zap(from.x, 1.1, from.z, n.x, 1.1, n.z, 0.07, [1.6, 3, 6], 0.14);
    C().damageZombie(n, sd(p, 35), { src: 'special', stun: big ? 0.7 : 0, color: '#9ad8ff', noKnock: true });
    from = n;
  }
}

// ---------------------------------------------------------- the draft ----
// cards for the prepare phase: three strains to choose from, and the mutation of the one taken
export function strainCards(p, n = 3, not = []) {
  const pool = STRAINS.filter((s) => !not.includes(s.id));
  const out = [];
  while (out.length < n && pool.length) {
    const s = pool.splice((Math.random() * pool.length) | 0, 1)[0];
    out.push({ key: 'st:' + s.id, kind: 'strain', rarity: 'strain', label: `Strain  ·  Awakens now`, name: s.name, icon: s.icon, color: s.color,
      desc: `${s.awake}<span class="evo-hint">Mutates before wave ${MUTATE_WAVE}: ${s.mut}</span>`,
      apply: () => awaken(p, s.id) });
  }
  return out;
}
export function mutateCard(p) {
  const s = STRAIN[p.strain.id];
  return { key: 'mu:' + s.id, kind: 'mutate', rarity: 'strain', label: `${s.name}  ·  Mutation`, name: s.mut.toUpperCase(), icon: s.icon, color: s.color,
    desc: s.mutate, apply: () => mutate(p) };
}

export function awaken(p, id) {
  const def = STRAIN[id], s = { id, stage: 1 };
  p.strain = s;
  def.awaken(p, s);
  if (G.ui) G.ui.updateSlots();
}
export function mutate(p) {
  const s = p.strain;
  if (!s || s.stage > 1) return;
  s.stage = 2;
  if (STRAIN[s.id].mutated) STRAIN[s.id].mutated(p, s);
  if (G.ui) G.ui.updateSlots();
}
