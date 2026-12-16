// Special cards: bought in the Black Market, levelled up with gears and carried in the deck.
// Deck cards are dealt in Black Market sets during a run's prepare phases, and from supply crates.
// START cards are equipped as the run begins instead. Weapon cards bring Black Market weapons
// (see WEAPONS in data.js), which ride in their own slot.
//
// Card fields: cat (shop filter), rarity, pts (deck power), price, vals by card level [1, 2, 3],
// desc(value), apply(player, value, run), plus optional hero (only dealt to that survivor),
// start (applied when the run starts) and weapon / kit (the weapon it brings).
//
// Most cards hook into run events with p.on(event, fn); player.js lists the events. A hook that
// hurts zombies defers itself with later() so it never runs inside another system's loop.
import { G, later } from './state.js';
import { WEAPONS } from './data.js';
import { xpFor } from './player.js';
import { rand, chance, TAU, segPointDist2 } from './util.js';

const C = () => G.combat;
const pct = (v) => `${Math.round(v * 100)}%`;
const nth = (v) => (v === 2 ? '2nd' : v === 3 ? '3rd' : `${v}th`);
// damage of a card effect: it grows with ability damage, and with the waves so it stays useful late
const ad = (p, base) => base * p.st.aDmg * p.st.dmgAll;
const pd = (p, base) => ad(p, base) * (G.waves ? Math.sqrt(G.waves.scale.hp) : 1);
// live zombies near a point (a fresh array, so callers can damage while they iterate)
const qTmp = [];
const around = (x, z, r) => G.zombies.query(x, z, r, qTmp).filter((e) => e.y > -0.9);
function toughest(x, z, r, not) {
  let best = null;
  for (const e of around(x, z, r)) if (e !== not && (!best || e.hp > best.hp)) best = e;
  return best;
}
function shockwave(x, z, R, dmg, knock, col) {
  G.fx.ring(x, z, 0.4, R, 0.4, col[0], col[1], col[2]);
  G.fx.ring(x, z, 0.3, R * 0.6, 0.3, col[0] * 0.8, col[1] * 0.8, col[2] * 0.8);
  G.fx.dirt(x, z, 10); G.fx.shake(0.2);
  for (const e of around(x, z, R)) {
    const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1;
    C().damageZombie(e, dmg, { src: 'special', kx: dx / d, kz: dz / d, knock, aoe: true, color: '#ffb08a' });
  }
  if (G.audio) G.audio.play('slam', x, z);
}
function freezeNova(x, z, R, t) {
  G.fx.ring(x, z, 0.4, R, 0.5, 1.2, 2.6, 5);
  G.fx.ring(x, z, 0.3, R * 0.6, 0.4, 2, 3.5, 6);
  G.fx.sparks(x, 0.6, z, 26 * G.q.parts, 1.5, 3, 5, R * 1.6);
  for (const e of around(x, z, R)) C().freeze(e, t);
  if (G.audio) G.audio.play('freeze', x, z);
}
function repulse(x, z, R, force) {
  G.fx.ring(x, z, 0.4, R, 0.35, 2.4, 2.4, 3.2);
  G.fx.ring(x, z, 0.3, R * 0.7, 0.3, 3, 3, 4);
  for (const e of around(x, z, R)) {
    if (e.boss) continue;
    const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1, k = force * (1 - 0.5 * d / R) / Math.sqrt(e.mass);
    e.kx += dx / d * k * 4; e.kz += dz / d * k * 4; e.stunT = Math.max(e.stunT, 0.3);
  }
  if (G.audio) G.audio.play('whoosh');
}

const R = 'rare', E = 'epic', L = 'legendary';
const card = (cat, rarity, o) => ({ cat, rarity, pts: rarity === R ? 1 : rarity === E ? 2 : 3, ...o });
// a Black Market weapon: dealt from the deck, arrives at the card's level, has its own slot
const dweapon = (id, rarity, price) => card('weapon', rarity, {
  id: 'w_' + id, weapon: id, name: WEAPONS[id].name, icon: WEAPONS[id].icon, price, vals: [1, 2, 3],
  desc: (v) => `${WEAPONS[id].desc} Joins your run at <b>level ${v}</b>, in its own slot.`,
  apply: (p, v) => { G.weapons.add(id, v); },
});
// a field kit: a regular weapon you start the run with
const kit = (id, name) => card('weapon', R, {
  id: 'k_' + id, kit: id, start: true, name, icon: WEAPONS[id].icon, price: 400, vals: [1, 2, 3],
  desc: (v) => `Start every run with a <b>${WEAPONS[id].name}</b> at <b>level ${v}</b>.`,
  apply: (p, v) => { G.weapons.add(id, v); },
});

export const CATS = [
  { id: 'weapon', name: 'WEAPONS' }, { id: 'attack', name: 'ATTACK' }, { id: 'defense', name: 'DEFENSE' },
  { id: 'ability', name: 'ABILITY' }, { id: 'utility', name: 'UTILITY' }, { id: 'hero', name: 'SURVIVOR' },
];

export const SPECIALS = [
  // ------------------------------------------------------------ weapons ----
  card('weapon', L, { id: 'arsenal', name: 'Arsenal', icon: 'rocket', price: 1500, vals: [0, 0.12, 0.25],
    desc: (v) => `Carry a <b>5th weapon</b>.${v ? ` Weapons deal <b>+${pct(v)}</b> damage.` : ''}`, apply: (p, v) => { p.maxWeapons += 1; p.gearMul += v; } }),
  dweapon('mortar', E, 1000),
  dweapon('sentry', E, 950),
  dweapon('knives', E, 900),
  dweapon('disc', E, 1000),
  dweapon('frost', E, 1000),
  dweapon('thumper', E, 950),
  dweapon('harpoon', E, 950),
  dweapon('bio', E, 1000),
  dweapon('machete', E, 900),
  dweapon('ball', L, 1300),
  dweapon('locust', L, 1300),
  dweapon('leech', L, 1400),
  kit('drone', 'Drone Bay'), kit('molotov', 'Firebug Kit'), kit('tesla', 'Coil Pack'), kit('saws', 'Saw Rig'), kit('mines', 'Sapper Kit'),
  kit('aura', 'Rad Canister'), kit('rockets', 'Rocket Crate'), kit('cleaver', "Butcher's Roll"), kit('flak', 'Flak Crate'), kit('prism', 'Prism Core'),

  // ------------------------------------------------------------- attack ----
  card('attack', L, { id: 'orbital', name: 'Orbital Laser', icon: 'beam', price: 1300, vals: [12, 10, 8],
    desc: (v) => `Every <b>${v}s</b>, an orbital laser scorches the biggest crowd.`, apply: (p, v) => { p.sp.orbital = v; p.sp.orbitalT = 1.5; } }),
  card('attack', E, { id: 'chain', name: 'Chain Reaction', icon: 'link', price: 850, vals: [0.1, 0.15, 0.2],
    desc: (v) => `Kills have a <b>${pct(v)}</b> chance to make the corpse explode.`, apply: (p, v) => { p.sp.chain = v; } }),
  card('attack', E, { id: 'berserk', name: 'Berserker', icon: 'skull', price: 700, vals: [0.3, 0.45, 0.6],
    desc: (v) => `Below half health: <b>+${pct(v)}</b> damage and <b>+15%</b> move speed.`, apply: (p, v) => { p.sp.berserk = v; } }),
  card('attack', E, { id: 'glass', name: 'Glass Cannon', icon: 'burst', price: 700, vals: [0.3, 0.4, 0.5],
    desc: (v) => `<b>+${pct(v)}</b> damage from every source, but <b>-25%</b> max health.`, apply: (p, v) => { p.st.dmgAll *= 1 + v; p.st.maxHp *= 0.75; p.hp = Math.min(p.hp, p.st.maxHp); } }),
  card('attack', E, { id: 'cull', name: 'Cull the Herd', icon: 'axe', price: 850, vals: [0.08, 0.11, 0.14],
    desc: (v) => `Any hit finishes off a zombie left below <b>${pct(v)}</b> health. Bosses are immune.`, apply: (p, v) => { p.sp.cull = v; } }),
  card('attack', E, { id: 'soul', name: 'Soul Harvest', icon: 'ghost', price: 800, vals: [15, 12, 9],
    desc: (v) => `Every <b>${v}</b> kills, a soul tears loose and slams into the toughest zombie nearby.`,
    apply: (p, v) => {
      let n = 0;
      p.on('kill', (z) => {
        if (++n < v) return;
        n = 0;
        const tg = toughest(z.x, z.z, 12, z);
        if (!tg) return;
        const dmg = pd(p, 55) + tg.maxHp * (tg.boss ? 0.02 : 0.22);
        const dx = tg.x - z.x, dz = tg.z - z.z, d = Math.hypot(dx, dz) || 1;
        C().bullet(z.x, 1.3, z.z, dx / d, dz / d, { speed: 12, dmg, range: 40, knock: 3, color: [1.6, 4.2, 3.2], src: 'special', orb: true, rad: 0.3, home: tg,
          end: { r: 1.6, dmg: dmg * 0.3, color: [1.2, 3.6, 2.6], heavy: 0.4, quiet: true } });
        if (G.audio) G.audio.play('soul', z.x, z.z);
      });
    } }),
  card('attack', E, { id: 'bloodrush', name: 'Bloodrush', icon: 'rush', price: 750, vals: [0.25, 0.4, 0.6],
    desc: (v) => `<b>+1%</b> damage for every kill in your current streak, up to <b>+${pct(v)}</b>.`,
    apply: (p, v) => { p.on('dmg', () => 1 + Math.min(v, (G.run ? G.run.combo : 0) * 0.01)); } }),
  card('attack', E, { id: 'thunder', name: 'Thunderstruck', icon: 'storm', price: 800, vals: [1.6, 1.3, 1.0],
    desc: (v) => `Your hits call down <b>lightning</b> on the zombie struck, at most once every <b>${v}s</b>.`,
    apply: (p, v) => {
      let cd = 0;
      p.on('tick', (dt) => { cd -= dt; });
      p.on('hit', (z) => {
        if (cd > 0) return;
        cd = v;
        const x = z.x, zz = z.z;
        later(0, () => {
          G.fx.zap(x + rand(-1, 1), 15, zz + rand(-1, 1), x, 0.3, zz, 0.22, [1.8, 3.4, 7], 0.2);
          C().explode(x, zz, 1.8, pd(p, 70), { src: 'special', knock: 4, color: [1.6, 3.2, 6], heavy: 0.5, quiet: true });
          if (G.audio) G.audio.play('thunderZap', x, zz);
        });
      });
    } }),
  card('attack', E, { id: 'detonator', name: 'Detonator', icon: 'bomb', price: 850, vals: [0.35, 0.5, 0.65],
    desc: (v) => `Critical hits <b>explode</b> for ${pct(v)} of the hit.`,
    apply: (p, v) => {
      let budget = 6;
      p.on('tick', (dt) => { budget = Math.min(6, budget + dt * 8); });
      p.on('hit', (z, amount, o) => {
        if (!o.crit || budget < 1) return;
        budget--;
        const x = z.x, zz = z.z, d = amount * v;
        later(0, () => C().explode(x, zz, 1.6, d, { src: 'special', knock: 3, color: [4.5, 2.2, 0.6], heavy: 0.35, quiet: true }));
      });
    } }),
  card('attack', R, { id: 'momentum', name: 'Momentum', icon: 'boot', price: 450, vals: [0.12, 0.18, 0.25],
    desc: (v) => `<b>+${pct(v)}</b> damage while you are moving.`, apply: (p, v) => { p.sp.momentum = v; } }),
  card('attack', R, { id: 'hunter', name: 'Big Game Hunter', icon: 'crosshair', price: 500, vals: [0.3, 0.45, 0.6],
    desc: (v) => `<b>+${pct(v)}</b> damage to elites and bosses.`, apply: (p, v) => { p.sp.hunter = v; } }),
  card('attack', R, { id: 'venom', name: 'Venom Rounds', icon: 'venom', price: 450, vals: [{ c: 0.2, d: 5 }, { c: 0.3, d: 7 }, { c: 0.4, d: 9 }],
    desc: (v) => `Hits have a <b>${pct(v.c)}</b> chance to <b>poison</b> for ${v.d} damage a second, stacking 5 times.`,
    apply: (p, v) => { p.on('hit', (z) => { if (z.alive && chance(v.c)) C().poison(z, pd(p, v.d), 4); }); } }),
  card('attack', R, { id: 'overkill', name: 'Overkill', icon: 'overkill', price: 450, vals: [0.6, 0.8, 1.0],
    desc: (v) => `Damage past a killing blow carries into the nearest zombie at <b>${pct(v)}</b>.`,
    apply: (p, v) => {
      p.on('kill', (z, o, over) => {
        const ok = (o.ok || 0) + 1;
        if (over < 1 || ok > 3 || o.src === 'nuke') return;
        const n = G.zombies.nearest(z.x, z.z, 4.5, (e) => e !== z);
        if (!n) return;
        const x0 = z.x, z0 = z.z, amt = over * v;
        later(0.04, () => {
          if (!n.alive) return;
          G.fx.zap(x0, 1.1, z0, n.x, 1.1, n.z, 0.07, [4.5, 1.1, 0.8], 0.12);
          const dx = n.x - x0, dz = n.z - z0, d = Math.hypot(dx, dz) || 1;
          C().damageZombie(n, amt, { src: 'special', ok, kx: dx / d, kz: dz / d, knock: 2, color: '#ff8a6a' });
        });
      });
    } }),
  card('attack', R, { id: 'bones', name: 'Bone Shrapnel', icon: 'bone', price: 400, vals: [0.15, 0.22, 0.3],
    desc: (v) => `Kills have a <b>${pct(v)}</b> chance to burst into <b>5 bone shards</b> that pierce.`,
    apply: (p, v) => {
      p.on('kill', (z, o) => {
        if (o.src === 'special' || o.src === 'nuke' || !chance(v)) return;
        const dmg = pd(p, 8) + z.maxHp * 0.08, a0 = rand(0, TAU);
        for (let i = 0; i < 5; i++) {
          const a = a0 + (i / 5) * TAU;
          C().bullet(z.x, 1.0, z.z, Math.cos(a), Math.sin(a), { speed: 22, dmg, pierce: 2, range: 6, knock: 0.8, color: [3.2, 3.0, 2.4], width: 0.08, len: 0.7, src: 'special', skip: [z] });
        }
      });
    } }),
  card('attack', R, { id: 'kindling', name: 'Kindling', icon: 'ember', price: 400, vals: [0.1, 0.15, 0.2],
    desc: (v) => `Hits have a <b>${pct(v)}</b> chance to set zombies on fire.`,
    apply: (p, v) => { p.on('hit', (z) => { if (z.alive && chance(v)) C().ignite(z, ad(p, 7)); }); } }),
  card('attack', R, { id: 'frostrounds', name: 'Frost Rounds', icon: 'snow', price: 400, vals: [0.15, 0.22, 0.3],
    desc: (v) => `Hits have a <b>${pct(v)}</b> chance to chill zombies, slowing them by 45% for 2s.`,
    apply: (p, v) => { p.on('hit', (z) => { if (z.alive && chance(v)) { z.slowT = Math.max(z.slowT, 2); z.slowK = Math.max(z.slowK, 0.45); } }); } }),
  card('attack', R, { id: 'sunder', name: 'Sunder', icon: 'crack', price: 450, vals: [0.12, 0.18, 0.25],
    desc: (v) => `Your first hit on a zombie <b>exposes</b> it: it takes <b>+${pct(v)}</b> damage from everything for 4s.`,
    apply: (p, v) => { p.on('hit', (z) => { if (z.alive && !z.sund) { z.sund = 1; C().mark(z, v, 4); } }); } }),
  card('attack', R, { id: 'opportunist', name: 'Opportunist', icon: 'eye', price: 450, vals: [0.25, 0.35, 0.45],
    desc: (v) => `<b>+${pct(v)}</b> damage to zombies that are slowed, stunned, frozen or burning.`,
    apply: (p, v) => { p.on('dmg', (z) => (z.slowT > 0 || z.stunT > 0 || z.burnT > 0 ? 1 + v : 1)); } }),
  card('attack', R, { id: 'brawler', name: 'Brawler', icon: 'fist', price: 400, vals: [0.2, 0.3, 0.4],
    desc: (v) => `<b>+${pct(v)}</b> damage to zombies within 3.5m of you.`,
    apply: (p, v) => { p.on('dmg', (z) => ((z.x - p.x) ** 2 + (z.z - p.z) ** 2 < 12.25 ? 1 + v : 1)); } }),
  card('attack', R, { id: 'sharpshooter', name: 'Sharpshooter', icon: 'scope', price: 400, vals: [0.2, 0.3, 0.4],
    desc: (v) => `<b>+${pct(v)}</b> damage to zombies more than 7m away.`,
    apply: (p, v) => { p.on('dmg', (z) => ((z.x - p.x) ** 2 + (z.z - p.z) ** 2 > 49 ? 1 + v : 1)); } }),
  card('attack', R, { id: 'wildfire', name: 'Wildfire', icon: 'wildfire', price: 450, vals: [0.2, 0.35, 0.5],
    desc: (v) => `Burning zombies spread fire when they die, and burns deal <b>+${pct(v)}</b> damage.`,
    apply: (p, v) => { p.mods.burnSpread = true; p.mods.burnMult *= 1 + v; } }),

  // ------------------------------------------------------------ defense ----
  card('defense', L, { id: 'phoenix', name: 'Phoenix Protocol', icon: 'flame', price: 1400, vals: [0.4, 0.55, 0.7],
    desc: (v) => `Once per run, cheat death: rise again with <b>${pct(v)}</b> health in a blast of fire.`, apply: (p, v) => { p.sp.phoenix = v; } }),
  card('defense', E, { id: 'shield', name: 'Energy Shield', icon: 'shield', price: 800, vals: [14, 11, 8],
    desc: (v) => `A shield blocks one hit, then recharges in <b>${v}s</b>.`, apply: (p, v) => { p.sp.shield = v; p.sp.shieldT = 0; } }),
  card('defense', E, { id: 'cryo', name: 'Cryo Nova', icon: 'snowburst', price: 850, vals: [10, 8.5, 7],
    desc: (v) => `Every <b>${v}s</b>, freeze nearby zombies solid for 2 seconds.`, apply: (p, v) => { p.sp.cryo = v; p.sp.cryoT = 1; } }),
  card('defense', E, { id: 'evasion', name: 'Evasion', icon: 'wind', price: 750, vals: [0.08, 0.12, 0.16],
    desc: (v) => `<b>${pct(v)}</b> chance to dodge a hit completely.`, apply: (p, v) => { p.sp.dodge = v; } }),
  card('defense', E, { id: 'siphon', name: 'Siphon', icon: 'fang', price: 850, vals: [{ f: 0.015, c: 4 }, { f: 0.02, c: 6 }, { f: 0.025, c: 8 }],
    desc: (v) => `Heal <b>${+(v.f * 100).toFixed(1)}%</b> of the damage you deal, up to <b>${v.c}</b> health a second.`,
    apply: (p, v) => {
      let bank = 0;
      p.on('tick', (dt) => { bank = Math.min(v.c, bank + v.c * dt); });
      p.on('hit', (z, amount) => { const h = Math.min(bank, amount * v.f); if (h > 0) { bank -= h; p.heal(h, true); } });
    } }),
  card('defense', E, { id: 'frostarmor', name: 'Frost Armor', icon: 'iceshield', price: 700, vals: [1.5, 2, 2.5],
    desc: (v) => `Zombies that hit you are <b>frozen solid</b> for ${v}s.`,
    apply: (p, v) => { p.on('hurt', (amt, src, dot) => { if (!dot && src && src.maxHp) later(0, () => { if (src.alive) C().freeze(src, v); }); }); } }),
  card('defense', E, { id: 'overshield', name: 'Overshield', icon: 'shieldplus', price: 800, vals: [0.2, 0.3, 0.4],
    desc: (v) => `Every wave starts with a shield worth <b>${pct(v)}</b> of your max health that soaks up damage.`,
    apply: (p, v) => { p.tempShield = p.st.maxHp * v; p.on('wave', () => { p.tempShield = Math.max(p.tempShield, p.st.maxHp * v); }); } }),
  card('defense', E, { id: 'guardian', name: 'Guardian Angel', icon: 'wings', price: 800, vals: [0.2, 0.16, 0.12],
    desc: (v) => `No single hit can take more than <b>${pct(v)}</b> of your max health.`, apply: (p, v) => { p.sp.guard = v; } }),
  card('defense', R, { id: 'thorns', name: 'Barbed Plating', icon: 'spikes', price: 400, vals: [0.4, 0.6, 0.8],
    desc: (v) => `Zombies that hit you take damage equal to <b>${pct(v)}</b> of your max health.`, apply: (p, v) => { p.sp.thorns = v; } }),
  card('defense', R, { id: 'medic', name: 'Field Surgeon', icon: 'plus', price: 400, vals: [0.15, 0.22, 0.3],
    desc: (v) => `Clearing a wave heals <b>${pct(v)}</b> of your health. Medkits heal 50% more.`, apply: (p, v) => { p.sp.medic = v; } }),
  card('defense', R, { id: 'laststand', name: 'Last Stand', icon: 'flag', price: 400, vals: [0.25, 0.35, 0.45],
    desc: (v) => `Below 30% health, take <b>${pct(v)}</b> less damage.`, apply: (p, v) => { p.sp.lastStand = v; } }),
  card('defense', R, { id: 'adrenaline', name: 'Adrenaline Shot', icon: 'syringe', price: 450, vals: [0.25, 0.35, 0.45],
    desc: (v) => `Dropping below 30% health heals <b>${pct(v)}</b> of it at once. Once per wave.`,
    apply: (p, v) => {
      let used = false;
      p.on('wave', () => { used = false; });
      p.on('hurt', () => {
        if (used || !p.alive || p.hp >= p.st.maxHp * 0.3) return;
        used = true; p.heal(p.st.maxHp * v);
        G.fx.text(p.x, 2.9, p.z, 'ADRENALINE', '#7dff7a', 20, 1.3);
        G.fx.ring(p.x, p.z, 0.4, 3, 0.45, 0.6, 3, 0.8);
      });
    } }),
  card('defense', R, { id: 'battlehard', name: 'Battle Hardened', icon: 'anvil', price: 450, vals: [4, 6, 8],
    desc: (v) => `<b>+${v}</b> max health for every wave you clear.`,
    apply: (p, v) => { p.on('clear', () => { p.st.maxHp += v; p.heal(v, true); }); } }),
  card('defense', R, { id: 'spite', name: 'Spite', icon: 'spite', price: 450, vals: [40, 60, 80],
    desc: (v) => `Taking a hit releases a shockwave that hurls zombies back for <b>${v}</b> damage. Every 2s at most.`,
    apply: (p, v) => {
      let cd = 0;
      p.on('tick', (dt) => { cd -= dt; });
      p.on('hurt', (amt, src, dot) => {
        if (dot || cd > 0) return;
        cd = 2;
        later(0, () => { if (p.alive) shockwave(p.x, p.z, 4.2 * p.st.area, pd(p, v), 11, [4, 1, 0.6]); });
      });
    } }),
  card('defense', R, { id: 'entrench', name: 'Entrench', icon: 'sandbag', price: 400, vals: [{ r: 0.2, d: 0.1 }, { r: 0.3, d: 0.15 }, { r: 0.4, d: 0.2 }],
    desc: (v) => `Stand still for a moment to dig in: take <b>${pct(v.r)}</b> less damage and deal <b>+${pct(v.d)}</b> damage.`,
    apply: (p, v) => {
      p.sp.entrench = v.r;
      let on = false;
      p.on('tick', () => { const now = p.stillT > 0.6; if (now && !on) { G.fx.ring(p.x, p.z, 0.4, 1.7, 0.45, 2.6, 2, 0.9); G.fx.dirt(p.x, p.z, 6); } on = now; });
      p.on('dmg', () => (p.stillT > 0.6 ? 1 + v.d : 1));
    } }),
  card('defense', R, { id: 'recovery', name: 'Recovery', icon: 'pulse', price: 450, vals: [0.02, 0.03, 0.04],
    desc: (v) => `After 3s without taking damage, regenerate <b>${pct(v)}</b> of your max health a second.`,
    apply: (p, v) => { p.on('tick', (dt) => { if (p.calmT > 3 && p.hp < p.st.maxHp) p.hp = Math.min(p.st.maxHp, p.hp + p.st.maxHp * v * dt); }); } }),
  card('defense', R, { id: 'hazmat', name: 'Hazmat Suit', icon: 'gasmask', price: 350, vals: [0.4, 0.6, 0.8],
    desc: (v) => `Take <b>${pct(v)}</b> less damage from acid, spit, explosions and shockwaves.`, apply: (p, v) => { p.sp.hazmat = v; } }),
  card('defense', R, { id: 'stoic', name: 'Stoic', icon: 'stone', price: 400, vals: [6, 5, 4],
    desc: (v) => `Every <b>${nth(v)}</b> hit you take is shrugged off.`, apply: (p, v) => { p.sp.stoic = v; } }),

  // ------------------------------------------------------------ ability ----
  card('ability', L, { id: 'echo', name: 'Echo', icon: 'echo', price: 1300, vals: [0.25, 0.35, 0.45],
    desc: (v) => `<b>${pct(v)}</b> chance your ability fires a second time, for free.`,
    apply: (p, v) => {
      p.on('ability', (free) => {
        if (free || !chance(v)) return;
        later(0.6, () => { if (p.alive && G.mode === 'play') { p.castFree(); G.fx.text(p.x, 2.9, p.z, 'ECHO', '#c9a0ff', 20, 1.1); } });
      });
    } }),
  card('ability', E, { id: 'surge', name: 'Adrenal Surge', icon: 'bolt', price: 750, vals: [0.4, 0.55, 0.7],
    desc: (v) => `Using your ability gives <b>+${pct(v)}</b> fire rate for 4 seconds.`, apply: (p, v) => { p.sp.surge = v; } }),
  card('ability', E, { id: 'battery', name: 'Spare Battery', icon: 'battery', price: 900, vals: [{ c: 1, r: 0 }, { c: 1, r: 0.1 }, { c: 2, r: 0.1 }],
    desc: (v) => `<b>+${v.c}</b> ability ${v.c > 1 ? 'charges' : 'charge'}${v.r ? ` and <b>${pct(v.r)}</b> faster recharge` : ''}.`,
    apply: (p, v) => { p.mods.charges += v.c; p.charges += v.c; p.st.cdr += v.r; } }),
  card('ability', E, { id: 'coldsnap', name: 'Cold Snap', icon: 'snowburst', price: 700, vals: [1.2, 1.6, 2],
    desc: (v) => `Using your ability freezes zombies within 5m for <b>${v}s</b>.`,
    apply: (p, v) => { p.on('ability', () => freezeNova(p.x, p.z, 5 * p.st.area, v)); } }),
  card('ability', E, { id: 'heavy', name: 'Heavy Payload', icon: 'warhead', price: 750, vals: [0.4, 0.6, 0.8],
    desc: (v) => `Your ability deals <b>+${pct(v)}</b> damage, but recharges 20% slower.`,
    apply: (p, v) => { p.mods.abMul *= 1 + v; p.mods.cdMul *= 1.2; } }),
  card('ability', E, { id: 'arcdischarge', name: 'Arc Discharge', icon: 'arcs', price: 750, vals: [4, 6, 8],
    desc: (v) => `Using your ability zaps <b>${v}</b> zombies around you with lightning.`,
    apply: (p, v) => {
      p.on('ability', () => {
        const list = around(p.x, p.z, 8).sort((a, b) => ((a.x - p.x) ** 2 + (a.z - p.z) ** 2) - ((b.x - p.x) ** 2 + (b.z - p.z) ** 2)).slice(0, v);
        for (const z of list) {
          G.fx.zap(p.x, 1.4, p.z, z.x, 1.1 * z.scale, z.z, 0.12, [1.6, 3.6, 7], 0.18);
          C().damageZombie(z, pd(p, 60), { src: 'special', arc: true, stun: 0.3, knock: 0, color: '#9fe6ff' });
        }
        if (list.length && G.audio) G.audio.play('zap');
      });
    } }),
  card('ability', E, { id: 'battlecry', name: 'Battle Cry', icon: 'horn', price: 800, vals: [0.2, 0.3, 0.4],
    desc: (v) => `Using your ability gives <b>+${pct(v)}</b> damage for 5s.`,
    apply: (p, v) => {
      let t = 0;
      p.on('tick', (dt) => { if (t > 0) { t -= dt; if (Math.random() < dt * 10) G.fx.add.spawn(p.x + rand(-0.4, 0.4), rand(0.5, 1.8), p.z + rand(-0.4, 0.4), 0, 1.2, 0, 0.5, 0.25, 0.05, 4, 0.8, 0.3, 0.7, 0); } });
      p.on('ability', () => { t = 5; G.fx.ring(p.x, p.z, 0.4, 3.2, 0.4, 4, 0.9, 0.3); G.fx.text(p.x, 2.9, p.z, 'BATTLE CRY', '#ff6a4a', 20, 1.1); });
      p.on('dmg', () => (t > 0 ? 1 + v : 1));
    } }),
  card('ability', R, { id: 'killswitch', name: 'Kill Switch', icon: 'recharge', price: 450, vals: [0.08, 0.12, 0.16],
    desc: (v) => `Every kill cuts <b>${v}s</b> off your ability's recharge.`,
    apply: (p, v) => { p.on('kill', () => p.cutRecharge(v)); } }),
  card('ability', R, { id: 'stim', name: 'Combat Stim', icon: 'pill', price: 400, vals: [0.05, 0.07, 0.09],
    desc: (v) => `Using your ability heals <b>${pct(v)}</b> of your health.`, apply: (p, v) => { p.on('ability', () => p.heal(p.st.maxHp * v)); } }),
  card('ability', R, { id: 'smoke', name: 'Smoke Screen', icon: 'smoke', price: 450, vals: [0.8, 1.1, 1.4],
    desc: (v) => `Using your ability makes you untouchable for <b>${v}s</b> and 25% faster.`,
    apply: (p, v) => {
      p.on('ability', () => {
        p.invuln = Math.max(p.invuln, v); p.sp.hasteT = Math.max(p.sp.hasteT, v + 1);
        for (let i = 0; i < 16 * G.q.parts; i++) {
          const a = rand(0, TAU);
          G.fx.smk.spawn(p.x + Math.cos(a) * 0.6, 0.6, p.z + Math.sin(a) * 0.6, Math.cos(a) * 2.2, rand(0.4, 1.2), Math.sin(a) * 2.2, rand(1, 1.6), 1.0, 3.2, 0.5, 0.52, 0.55, 0.55, 0, 0, 1.2);
        }
      });
    } }),
  card('ability', R, { id: 'repulsor', name: 'Repulsor', icon: 'repulse', price: 400, vals: [4, 5, 6],
    desc: (v) => `Using your ability blasts every zombie within <b>${v}m</b> away from you.`,
    apply: (p, v) => { p.on('ability', () => repulse(p.x, p.z, v * p.st.area, 18)); } }),
  card('ability', R, { id: 'painengine', name: 'Pain Engine', icon: 'heartbolt', price: 400, vals: [0.5, 0.8, 1.1],
    desc: (v) => `Taking a hit cuts <b>${v}s</b> off your ability's recharge.`,
    apply: (p, v) => { p.on('hurt', (a, s, dot) => { if (!dot) p.cutRecharge(v); }); } }),

  // ------------------------------------------------------------ utility ----
  card('utility', E, { id: 'supply', name: 'Supply Line', icon: 'crate', price: 950, vals: [4, 3, 2],
    desc: (v) => `A supply crate drops after every <b>${nth(v)}</b> wave you clear.`, apply: (p, v) => { p.sp.supply = v; } }),
  card('utility', E, { id: 'bounty', name: 'Bounty Board', icon: 'wanted', price: 850, vals: [10, 20, 30],
    desc: (v) => `Each wave, one zombie is marked <b>WANTED</b>. Kill it for a supply crate and <b>+${v}</b> gears.`,
    apply: (p, v, run) => {
      let left = 1, cur = null;
      p.on('wave', () => { left = 1; cur = null; });
      p.on('tick', () => {
        if (cur && cur.alive) { G.fx.marker(cur.x, 2.5 * cur.scale, cur.z, '#ffd23a'); G.fx.arrow(cur.x, cur.z, '#ffd23a'); return; }
        if (left <= 0 || !G.waves || G.waves.state !== 'active') return;
        const c = around(p.x, p.z, 15).filter((z) => !z.boss && z.state !== 'rise');
        if (!c.length) return;
        cur = c[(Math.random() * c.length) | 0]; cur.wanted = true; left--;
        G.fx.text(cur.x, 2.9, cur.z, 'WANTED', '#ffd23a', 22, 1.6);
      });
      p.on('kill', (z) => {
        if (!z.wanted) return;
        z.wanted = false;
        G.pickups.drop('crate', z.x, z.z, true);
        run.gearExtra += v;
        if (G.ui) G.ui.banner('BOUNTY CLAIMED', `Supply crate  ·  +${v} gears`, 2.2);
        if (G.audio) G.audio.play('bounty');
      });
    } }),
  card('utility', E, { id: 'treasure', name: 'Treasure Hunter', icon: 'chest', price: 800, vals: [0.2, 0.3, 0.4],
    desc: (v) => `Elites have a <b>${pct(v)}</b> chance to drop a supply crate.`,
    apply: (p, v) => { p.on('kill', (z) => { if (z.elite && chance(v)) G.pickups.drop('crate', z.x + 0.7, z.z); }); } }),
  card('utility', E, { id: 'quartermaster', name: 'Quartermaster', icon: 'crates', price: 900, vals: [{ n: 2, m: 1 }, { n: 2, m: 2 }, { n: 3, m: 2 }],
    desc: (v) => `Supply crates let you take <b>${v.n} cards</b>${v.m >= 2 ? ', and their upgrades are Epic or better' : ''}.`,
    apply: (p, v) => { p.sp.crateN = v.n; p.sp.crateMin = v.m; } }),
  card('utility', E, { id: 'widehand', name: 'Wide Hand', icon: 'fan', price: 1000, vals: [0.3, 0.6, 1],
    desc: (v) => (v >= 1 ? 'Card sets always offer a <b>4th card</b>.' : `Card sets have a <b>${pct(v)}</b> chance to offer a <b>4th card</b>.`),
    apply: (p, v) => { p.sp.wide = v; } }),
  card('utility', E, { id: 'promotion', name: 'Field Promotion', icon: 'medal', price: 700, vals: [1, 2, 3],
    desc: (v) => `Killing a boss grants <b>${v}</b> free level-up${v > 1 ? 's' : ''}.`,
    apply: (p, v, run) => { p.on('kill', (z) => { if (z.boss) { run.level += v; run.pendingLevels += v; } }); } }),
  card('utility', R, { id: 'salvage', name: 'Salvager', icon: 'scrap', price: 500, vals: [0.2, 0.3, 0.4],
    desc: (v) => `Earn <b>+${pct(v)}</b> gears from this run.`, apply: (p, v, run) => { run.gearBonus += v; } }),
  card('utility', R, { id: 'windfall', name: 'Windfall', icon: 'star', price: 450, vals: [2, 3, 4],
    desc: (v) => `Instantly gain <b>${v}</b> level-ups.`, apply: (p, v, run) => { run.level += v; run.pendingLevels += v; } }),
  card('utility', R, { id: 'lucky', name: 'Lucky Coin', icon: 'coin', price: 450, vals: [2, 3, 4],
    desc: (v) => `<b>+${v}</b> rerolls, and rarer cards for the rest of the run.`, apply: (p, v, run) => { run.rerolls += v; run.luck += 0.1 * v; } }),
  card('utility', R, { id: 'headstart', name: 'Head Start', icon: 'chevrons', start: true, price: 450, vals: [1, 2, 3],
    desc: (v) => `Start every run with <b>${v}</b> free level-up${v > 1 ? 's' : ''}.`,
    apply: (p, v, run) => { run.level += v; run.pendingLevels += v; run.xpNext = xpFor(run.level); } }),
  card('utility', R, { id: 'cardshark', name: 'Card Shark', icon: 'cards', start: true, price: 500, vals: [{ n: 1, r: 0 }, { n: 1, r: 2 }, { n: 2, r: 2 }],
    desc: (v) => `Start every run with <b>${v.n}</b> Black Market pick${v.n > 1 ? 's' : ''} from your deck${v.r ? `, and <b>+${v.r}</b> rerolls` : ''}.`,
    apply: (p, v, run) => { p.sp.openMarket = v.n; run.rerolls += v.r; } }),
  card('utility', R, { id: 'gambler', name: 'Gambler', icon: 'dice', price: 350, vals: [3, 2, 1],
    desc: (v) => `Gain a <b>reroll</b> for every ${v === 1 ? '' : nth(v) + ' '}wave you clear.`,
    apply: (p, v, run) => { let n = 0; p.on('clear', () => { if (++n >= v) { n = 0; run.rerolls++; G.fx.text(p.x, 2.9, p.z, '+1 REROLL', '#ffd23a', 20, 1.4); } }); } }),
  card('utility', R, { id: 'scavenger', name: 'Scavenger', icon: 'bag', price: 400, vals: [0.5, 0.75, 1],
    desc: (v) => `Medkits, magnets and nukes drop <b>${pct(v)}</b> more often.`, apply: (p, v) => { p.sp.scav = v; } }),
  card('utility', R, { id: 'loaded', name: 'Loaded Dice', icon: 'dice2', price: 450, vals: [0, 0.25, 0.5],
    desc: (v) => `Upgrade cards are never Common${v ? `, and the rarest ones turn up <b>${pct(v)}</b> more` : ''}.`,
    apply: (p, v, run) => { run.minRarity = 1; run.luck += v; } }),

  // ------------------------------------------------- survivor specials ----
  card('hero', E, { id: 'firesupport', hero: 'sarge', name: 'Fire Support', icon: 'mortar', price: 900, vals: [2, 3, 4],
    desc: (v) => `Every grenade throw calls in <b>${v} mortar shells</b> on the same spot.`, apply: (p, v) => { p.mods.fireSupport = v; } }),
  card('hero', R, { id: 'suppress', hero: 'sarge', name: 'Suppressing Fire', icon: 'suppress', price: 450, vals: [0.25, 0.35, 0.45],
    desc: (v) => `Rifle hits slow zombies by <b>${pct(v)}</b>.`, apply: (p, v) => { p.mods.suppress = v; } }),
  card('hero', E, { id: 'thunderclap', hero: 'viper', name: 'Thunderclap', icon: 'clap', price: 850, vals: [{ s: 0.8, d: 0.3 }, { s: 1.1, d: 0.45 }, { s: 1.4, d: 0.6 }],
    desc: (v) => `Your dash ends in a thunderclap: <b>+${pct(v.d)}</b> blast damage and a <b>${v.s}s</b> stun.`,
    apply: (p, v) => { p.mods.dashStun = v.s; p.mods.dashMul *= 1 + v.d; } }),
  card('hero', R, { id: 'deadoralive', hero: 'viper', name: 'Dead or Alive', icon: 'badge', price: 450, vals: [0.1, 0.15, 0.2],
    desc: (v) => `Killing an elite refunds a dash and heals <b>${pct(v)}</b> of your health.`,
    apply: (p, v) => { p.on('kill', (z) => { if (z.elite) { p.refundCharge(); p.heal(p.st.maxHp * v); } }); } }),
  card('hero', L, { id: 'gridlink', hero: 'sparks', name: 'Grid Link', icon: 'grid', price: 1200, vals: [30, 45, 60],
    desc: (v) => `Live wires link you to your turrets and burn zombies that cross them for <b>${v}</b> damage a second.`,
    apply: (p, v) => {
      let t = 0;
      p.on('tick', (dt) => {
        const T = G.weapons.turrets;
        if (!T.length) return;
        t -= dt;
        const hit = t <= 0;
        if (hit) t = 0.2;
        for (const tu of T) {
          const len = Math.hypot(tu.x - p.x, tu.z - p.z);
          if (len > 20) continue;
          const mx = (tu.x + p.x) / 2 + rand(-0.5, 0.5), mz = (tu.z + p.z) / 2 + rand(-0.5, 0.5);
          G.fx.bolt([tu.x, 1.0, tu.z, mx, 1.15, mz, p.x, 1.25, p.z], 0.07, 1.4, 3.2, 6.5, 0.05);
          if (!hit) continue;
          for (const z of around((tu.x + p.x) / 2, (tu.z + p.z) / 2, len / 2 + 1)) {
            if (segPointDist2(tu.x, tu.z, p.x, p.z, z.x, z.z) > (z.r + 0.35) ** 2) continue;
            C().damageZombie(z, pd(p, v) * 0.2, { src: 'special', arc: true, noKnock: true, silent: true, color: '#9fe6ff' });
          }
        }
      });
    } }),
  card('hero', R, { id: 'emp', hero: 'sparks', name: 'EMP Deploy', icon: 'emp', price: 450, vals: [1.0, 1.4, 1.8],
    desc: (v) => `Deploying turrets releases an EMP that stuns zombies within 5m for <b>${v}s</b>.`,
    apply: (p, v) => {
      p.on('ability', () => {
        const R2 = 5 * p.st.area;
        G.fx.ring(p.x, p.z, 0.4, R2, 0.4, 1.2, 3, 6.5); G.fx.ring(p.x, p.z, 0.3, R2 * 0.6, 0.3, 2, 3.5, 7);
        G.fx.sparks(p.x, 1, p.z, 20, 1.4, 3.6, 6.5, 7);
        for (const z of around(p.x, p.z, R2)) C().damageZombie(z, pd(p, 18), { src: 'special', arc: true, stun: v, noKnock: true, color: '#9fe6ff' });
        if (G.audio) G.audio.play('zap');
      });
    } }),
  card('hero', E, { id: 'deadeye', hero: 'reaper', name: 'Dead Eye', icon: 'scope', price: 850, vals: [0.3, 0.45, 0.6],
    desc: (v) => `Every kill your rail makes adds <b>+${pct(v)}</b> damage to your next shot, stacking 3 times.`,
    apply: (p, v) => {
      let stacks = 0, now = 0;
      p.on('shot', () => { now = stacks; stacks = 0; });
      p.on('kill', (z, o) => { if (o.src === 'primary' && o.rail && stacks < 3) { stacks++; G.fx.text(p.x, 2.9, p.z, `DEAD EYE ${stacks}`, '#ff6a4a', 18, 0.8); } });
      p.on('dmg', (z, o) => (now && o.src === 'primary' && o.rail ? 1 + v * now : 1));
    } }),
  card('hero', L, { id: 'gunship', hero: 'reaper', name: 'Gunship', icon: 'heli', price: 1300, vals: [8, 12, 16],
    desc: (v) => `After each airstrike, a gunship strafes the crowd with <b>${v}</b> cannon rounds.`,
    apply: (p, v) => {
      p.on('ability', () => {
        const t = p.densest(18) || G.zombies.nearest(p.x, p.z, 18);
        if (!t) return;
        const cx = t.x, cz = t.z, a = rand(0, TAU), dx = Math.cos(a), dz = Math.sin(a);
        later(1.8, () => {
          if (G.mode !== 'play') return;
          if (G.audio) G.audio.play('jet');
          for (let i = 0; i < v; i++) later(i * 0.07, () => {
            if (G.mode !== 'play') return;
            const k = (i / (v - 1) - 0.5) * 10, x = cx + dx * k + rand(-0.7, 0.7), z = cz + dz * k + rand(-0.7, 0.7);
            G.fx.bolt([x - dx * 3, 12, z - dz * 3, x, 0.3, z], 0.08, 5, 3, 1.2, 0.08);
            C().explode(x, z, 1.5, pd(p, 34), { src: 'ability', knock: 4, color: [4, 2.2, 0.7], heavy: 0.4, quiet: i % 3 !== 0 });
          });
        });
      });
    } }),
  card('hero', E, { id: 'flashover', hero: 'pyro', name: 'Flashover', icon: 'flashover', price: 850, vals: [4, 3.2, 2.5],
    desc: (v) => `Every <b>${v}s</b> of flaming, the heat bursts out of you in a <b>fire nova</b>.`,
    apply: (p, v) => {
      let heat = 0;
      p.on('tick', (dt) => {
        if (!p.flameOn) { heat = Math.max(0, heat - dt); return; }
        heat += dt;
        if (heat < v) return;
        heat = 0;
        const R2 = 4.5 * p.st.area;
        G.fx.ring(p.x, p.z, 0.5, R2, 0.45, 4, 1.4, 0.2); G.fx.ring(p.x, p.z, 0.3, R2 * 0.65, 0.35, 4, 2, 0.4);
        for (let i = 0; i < 40 * G.q.parts; i++) { const a = rand(0, TAU), d = rand(0.5, R2); G.fx.fire(p.x + Math.cos(a) * d, 0.2, p.z + Math.sin(a) * d, 1.1); }
        for (const z of around(p.x, p.z, R2)) {
          const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz) || 1;
          C().damageZombie(z, pd(p, 45), { src: 'special', kx: dx / d, kz: dz / d, knock: 7, ignite: 1, burnDps: ad(p, 10), aoe: true });
        }
        G.fx.shake(0.25);
        if (G.audio) G.audio.play('whoosh');
      });
    } }),
  card('hero', R, { id: 'meltdown', hero: 'pyro', name: 'Meltdown', icon: 'meltdown', price: 450, vals: [0.35, 0.45, 0.55],
    desc: (v) => `Dropping below <b>${pct(v)}</b> health unleashes a free Napalm Ring. Once per wave.`,
    apply: (p, v) => {
      let used = false;
      p.on('wave', () => { used = false; });
      p.on('hurt', () => {
        if (used || !p.alive || p.hp >= p.st.maxHp * v) return;
        used = true;
        later(0, () => { if (p.alive && G.mode === 'play') { p.castFree(); G.fx.text(p.x, 2.9, p.z, 'MELTDOWN', '#ff8a3a', 22, 1.3); } });
      });
    } }),
  card('hero', E, { id: 'discharge', hero: 'rivet', name: 'Core Discharge', icon: 'core', price: 850, vals: [80, 110, 140],
    desc: (v) => `When the missile pods run dry, your reactor vents: <b>${v}</b> damage to every zombie within 4.5m, and they are thrown back.`,
    apply: (p, v) => {
      p.on('empty', () => later(0, () => {
        if (!p.alive || G.mode !== 'play') return;
        const R2 = 4.5 * p.st.area;
        G.fx.ring(p.x, p.z, 0.4, R2, 0.45, 4, 2.2, 0.6); G.fx.ring(p.x, p.z, 0.3, R2 * 0.6, 0.35, 4, 3, 1.2);
        G.fx.sparks(p.x, 1.3, p.z, 24, 4, 2.4, 0.8, 8);
        for (const z of around(p.x, p.z, R2)) {
          const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz) || 1;
          C().damageZombie(z, pd(p, v), { src: 'special', kx: dx / d, kz: dz / d, knock: 12, aoe: true, color: '#ffc27a' });
        }
        G.fx.shake(0.3);
        if (G.audio) G.audio.play('boomSmall');
      }));
    } }),
  card('hero', R, { id: 'painter', hero: 'rivet', name: 'Target Painter', icon: 'lockon', price: 450, vals: [0.2, 0.3, 0.4],
    desc: (v) => `Missiles <b>mark</b> what they hit: marked zombies take <b>+${pct(v)}</b> damage from everything for 4s.`,
    apply: (p, v) => { p.on('hit', (z, a, o) => { if (o.tag === 'msl') C().mark(z, v, 4); }); } }),
  card('hero', L, { id: 'twinhole', hero: 'nova', name: 'Twin Singularity', icon: 'vortex', price: 1300, vals: [0.5, 0.65, 0.8],
    desc: (v) => `Your singularity tears open a <b>second black hole</b> at ${pct(v)} strength.`, apply: (p, v) => { p.mods.twinHole = v; } }),
  card('hero', E, { id: 'antimatter', hero: 'nova', name: 'Antimatter', icon: 'atom', price: 800, vals: [0.15, 0.22, 0.3],
    desc: (v) => `Plasma orb kills have a <b>${pct(v)}</b> chance to collapse into a tiny black hole.`,
    apply: (p, v) => {
      p.on('kill', (z, o) => {
        if (o.src !== 'primary' || !chance(v) || C().holes.length >= 4) return;
        const x = z.x, zz = z.z;
        later(0, () => { if (G.mode === 'play') C().singularity(x, zz, { R: 3.2, pull: 2.6, dur: 1.1, dmg: pd(p, 40), blastR: 2.0, dps: pd(p, 14), mark: 0 }); });
      });
    } }),
];
export const SPECIAL = Object.fromEntries(SPECIALS.map((c) => [c.id, c]));
export const SPECIAL_MAX_LV = 3;
// gears to raise a special card from level lv to lv + 1
export const specialUpCost = (c, lv) => (lv >= SPECIAL_MAX_LV ? Infinity : Math.round((c.price * (lv === 1 ? 0.75 : 1.5)) / 10) * 10);

// Deck power: the most the cards in a deck may add up to. Expanding it costs gears.
export const DECK_BASE = 5, DECK_MAX = 20;
const CAP_COST = [250, 400, 600, 850, 1150, 1500, 1900, 2300, 2700, 3100, 3500, 3900, 4300, 4700, 5200];
export const deckCapCost = (cap) => CAP_COST[cap - DECK_BASE] ?? Infinity;
export const deckPts = (ids) => ids.reduce((a, id) => a + (SPECIAL[id] ? SPECIAL[id].pts : 0), 0);
// The Black Market stocks SHOP_SIZE cards at a time and DEALS of them are on sale, DEAL_OFF off.
// New stock arrives after every run; one restock between runs is free, then each costs more.
export const SHOP_SIZE = 9, DEALS = 3, DEAL_OFF = 0.35;
export const restockCost = (paid) => 75 * (paid + 1);
// saved deck loadouts
export const PRESETS = 3;
