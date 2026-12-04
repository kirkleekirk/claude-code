// Game content: survivors, zombies, gear weapons, upgrade cards and bunker perks.

export const RARITY = {
  common:    { name: 'Common',    w: 60, k: 1.0 },
  rare:      { name: 'Rare',      w: 27, k: 1.5 },
  epic:      { name: 'Epic',      w: 10, k: 2.2 },
  legendary: { name: 'Legendary', w: 3,  k: 3.2 },
};
export const RARITIES = ['common', 'rare', 'epic', 'legendary'];

// ---------------------------------------------------------------------------
// Survivors. Each has a primary that auto-fires at the closest zombie in range,
// an ability on the round button, and six signature cards only they can roll.
// ---------------------------------------------------------------------------
export const HEROES = [
  {
    id: 'sarge', name: 'SARGE', title: 'Ex-Marine', cost: 0,
    look: { skin: 0xc69c7b, jacket: 0x46523a, pants: 0x343a2b, accent: 0x6e6a45, hat: 0x4b593a, pack: 0x3b3326, head: 'helmet', weapon: 'rifle' },
    stats: { hp: 110, speed: 5.1, armor: 0.05 },
    primary: { name: 'M4 Carbine', desc: 'Fast, accurate rifle fire.', kind: 'bullet', dmg: 11, rate: 7, range: 11.5, speed: 46, spread: 0.06, pellets: 1, knock: 0.5, color: [4.5, 3.0, 1.4], width: 0.11, sound: 'rifle' },
    ability: { id: 'grenade', name: 'Frag Grenade', icon: 'grenade', cd: 7, dmg: 75, radius: 3.6, desc: 'Lob a grenade into the thickest crowd.' },
    cards: [
      { id: 'ap', name: 'Armor-Piercing Rounds', icon: 'pierce', max: 3, desc: 'Bullets pierce <b>+1</b> zombie.', apply: (p) => { p.mods.pierce += 1; } },
      { id: 'mags', name: 'Extended Mags', icon: 'bullet', max: 2, desc: '<b>+25%</b> rifle fire rate.', apply: (p) => { p.mods.rate *= 1.25; } },
      { id: 'cluster', name: 'Cluster Bomb', icon: 'grenade', max: 1, desc: 'Grenades burst into <b>4 bomblets</b>.', apply: (p) => { p.mods.cluster = 4; } },
      { id: 'incendiary', name: 'Incendiary Rounds', icon: 'flame', max: 2, desc: '<b>+15%</b> chance for bullets to set zombies ablaze.', apply: (p) => { p.mods.ignite += 0.15; } },
      { id: 'bandolier', name: 'Bandolier', icon: 'grenade', max: 2, desc: 'Throw <b>+1</b> grenade per use.', apply: (p) => { p.mods.abilityCount += 1; } },
      { id: 'doubletap', name: 'Double Tap', icon: 'multishot', max: 1, desc: 'Every 4th shot fires a <b>3-round fan</b>.', apply: (p) => { p.mods.doubleTap = 4; } },
    ],
  },
  {
    id: 'viper', name: 'VIPER', title: 'Bounty Hunter', cost: 300,
    look: { skin: 0x9c6b4a, jacket: 0x5a2622, pants: 0x29251f, accent: 0x3b332d, hat: 0x8f1b1b, hair: 0x120c08, pack: 0x2b221b, head: 'bandana', weapon: 'shotgun' },
    stats: { hp: 100, speed: 5.5, armor: 0 },
    primary: { name: 'Pump Shotgun', desc: 'Close-range spread with heavy knockback.', kind: 'bullet', dmg: 9, rate: 1.5, range: 7.4, speed: 36, spread: 0.46, pellets: 6, knock: 2.2, color: [4.5, 2.4, 1.0], width: 0.09, sound: 'shotgun' },
    ability: { id: 'dash', name: 'Shock Dash', icon: 'dash', cd: 5, dmg: 55, radius: 3, desc: 'Dash through the horde, then blast them back.' },
    cards: [
      { id: 'dragon', name: "Dragon's Breath", icon: 'flame', max: 1, desc: 'Pellets <b>ignite</b> every zombie they hit.', apply: (p) => { p.mods.ignite += 1; } },
      { id: 'buckshot', name: 'Buckshot', icon: 'multishot', max: 2, desc: '<b>+2</b> pellets per shot.', apply: (p) => { p.mods.pellets += 2; } },
      { id: 'slugs', name: 'Slug Rounds', icon: 'pierce', max: 2, desc: 'Pellets pierce <b>+1</b>, <b>+15%</b> range.', apply: (p) => { p.mods.pierce += 1; p.mods.range *= 1.15; } },
      { id: 'pointblank', name: 'Point Blank', icon: 'crosshair', max: 2, desc: '<b>+40%</b> damage to zombies within 4m.', apply: (p) => { p.mods.pointBlank += 0.4; } },
      { id: 'afterburn', name: 'Afterburn', icon: 'flame', max: 1, desc: 'Your dash leaves a <b>trail of fire</b>.', apply: (p) => { p.mods.dashFire = true; } },
      { id: 'secondwind', name: 'Second Wind', icon: 'dash', max: 1, desc: '<b>+1</b> dash charge.', apply: (p) => { p.mods.charges += 1; } },
    ],
  },
  {
    id: 'sparks', name: 'SPARKS', title: 'Engineer', cost: 650,
    look: { skin: 0x6b4630, jacket: 0x2b3c4f, pants: 0x2a2e33, accent: 0xc07a1a, hat: 0xb5651e, hair: 0x0e0a08, pack: 0x30353a, head: 'cap', weapon: 'arc', glow: 0x55d8ff },
    stats: { hp: 95, speed: 5.2, armor: 0 },
    primary: { name: 'Arc Caster', desc: 'Lightning that chains between zombies.', kind: 'arc', dmg: 14, rate: 3.0, range: 10, chain: 2, chainRange: 4.2, knock: 0.4, color: [1.4, 3.6, 6.5], sound: 'zap' },
    ability: { id: 'turret', name: 'Sentry Turret', icon: 'turret', cd: 13, dmg: 9, duration: 10, desc: 'Deploy an auto-turret that shreds anything close.' },
    cards: [
      { id: 'overcharge', name: 'Overcharge', icon: 'bolt', max: 2, desc: 'Arcs chain to <b>+2</b> more zombies.', apply: (p) => { p.mods.chain += 2; } },
      { id: 'twin', name: 'Twin Sentries', icon: 'turret', max: 1, desc: 'Deploy <b>2 turrets</b> at once.', apply: (p) => { p.mods.abilityCount += 1; } },
      { id: 'teslaturret', name: 'Tesla Sentry', icon: 'bolt', max: 1, desc: 'Turrets fire <b>chain lightning</b>.', apply: (p) => { p.mods.teslaTurret = true; } },
      { id: 'static', name: 'Static Field', icon: 'snow', max: 1, desc: 'Arcs <b>slow</b> zombies by 40%.', apply: (p) => { p.mods.slowOnHit = 0.4; } },
      { id: 'capacitor', name: 'Capacitor', icon: 'burst', max: 1, desc: 'Every 6th arc is a <b>mega bolt</b> that explodes.', apply: (p) => { p.mods.capacitor = 6; } },
      { id: 'hardened', name: 'Hardened Frames', icon: 'shield', max: 2, desc: 'Turrets last <b>+5s</b> and fire <b>30%</b> faster.', apply: (p) => { p.mods.turretTime += 5; p.mods.turretRate *= 1.3; } },
    ],
  },
  {
    id: 'reaper', name: 'REAPER', title: 'Marksman', cost: 1000,
    look: { skin: 0xd9b08c, jacket: 0x2e2a33, pants: 0x26232a, accent: 0x4a4452, hat: 0x2a2730, pack: 0x1f1d22, head: 'hood', weapon: 'sniper', glow: 0xff3030 },
    stats: { hp: 90, speed: 5.3, armor: 0, crit: 0.12 },
    primary: { name: 'Rail Rifle', desc: 'Slow, devastating beam that pierces every zombie in line.', kind: 'rail', dmg: 52, rate: 1.15, range: 19, knock: 1.6, color: [6, 1.2, 1.0], sound: 'sniper' },
    ability: { id: 'airstrike', name: 'Airstrike', icon: 'airstrike', cd: 12, dmg: 65, radius: 2.8, count: 6, desc: 'Call in a bombing run on the biggest crowd.' },
    cards: [
      { id: 'hollow', name: 'Hollow Points', icon: 'crosshair', max: 2, desc: '<b>+60%</b> critical damage.', apply: (p) => { p.st.critDmg += 0.6; } },
      { id: 'ricochet', name: 'Ricochet', icon: 'pierce', max: 2, desc: 'Beams bounce to <b>+1</b> extra zombie.', apply: (p) => { p.mods.ricochet += 1; } },
      { id: 'chamber', name: 'Rapid Chamber', icon: 'clock', max: 2, desc: '<b>+30%</b> fire rate.', apply: (p) => { p.mods.rate *= 1.3; } },
      { id: 'carpet', name: 'Carpet Bombing', icon: 'airstrike', max: 2, desc: '<b>+4</b> airstrike explosions.', apply: (p) => { p.mods.strikeExtra += 4; } },
      { id: 'execute', name: 'Executioner', icon: 'skull', max: 1, desc: 'Hits <b>execute</b> zombies under 15% health.', apply: (p) => { p.mods.execute = 0.15; } },
      { id: 'twinrail', name: 'Twin Rails', icon: 'multishot', max: 1, desc: 'Fire a <b>second beam</b> at another target.', apply: (p) => { p.mods.extraTargets += 1; } },
    ],
  },
  {
    id: 'pyro', name: 'PYRO', title: 'Firestarter', cost: 1500,
    look: { skin: 0xc89a7a, jacket: 0x5b4a2a, pants: 0x3a3020, accent: 0x7a5d27, hat: 0x2f2a22, pack: 0x3a2f20, head: 'gasmask', weapon: 'flamer' },
    stats: { hp: 125, speed: 4.9, armor: 0.1 },
    primary: { name: 'Flamethrower', desc: 'A roaring cone of fire that sets the horde alight.', kind: 'flame', dmg: 6, rate: 10, range: 5.4, cone: 0.5, knock: 0.15, color: [4, 1.6, 0.3], sound: 'flame' },
    ability: { id: 'napalm', name: 'Napalm Ring', icon: 'flame', cd: 10, dmg: 60, radius: 6, desc: 'Erupt in a ring of fire that scorches everything.' },
    cards: [
      { id: 'blueflame', name: 'Blue Flame', icon: 'flame', max: 2, desc: '<b>+35%</b> flame damage.', apply: (p) => { p.mods.dmg *= 1.35; } },
      { id: 'nozzle', name: 'Long Nozzle', icon: 'crosshair', max: 2, desc: '<b>+30%</b> flame range.', apply: (p) => { p.mods.range *= 1.3; } },
      { id: 'spray', name: 'Wide Spray', icon: 'burst', max: 1, desc: '<b>+40%</b> wider flame cone.', apply: (p) => { p.mods.cone *= 1.4; } },
      { id: 'inferno', name: 'Inferno', icon: 'skull', max: 1, desc: 'Burn damage <b>doubled</b>; burning zombies spread fire on death.', apply: (p) => { p.mods.burnMult *= 2; p.mods.burnSpread = true; } },
      { id: 'firewall', name: 'Firewall', icon: 'flame', max: 1, desc: 'Napalm leaves <b>burning ground</b> for 5s.', apply: (p) => { p.mods.firewall = true; } },
      { id: 'heatshield', name: 'Heat Shield', icon: 'shield', max: 1, desc: '<b>+15%</b> damage resistance.', apply: (p) => { p.st.armor += 0.15; } },
    ],
  },
];

// ---------------------------------------------------------------------------
// Zombies. Colours are sRGB hex. Speeds are units / second.
// ---------------------------------------------------------------------------
const SKINS = [0x8a9a7c, 0x7c8c70, 0x9aa088, 0x6f7f68, 0xa0a890, 0x7a8670, 0x8d8f74];
const SHIRTS = [0x3a4452, 0x5a2c2a, 0x4a4a42, 0x6a5a48, 0x2c3a2e, 0x52463a, 0x6b6b70, 0x2a2f3a, 0x7a6a50, 0x433a4f];
const PANTS = [0x2a2c33, 0x3a3328, 0x30343a, 0x463c2c, 0x222428, 0x3f4a5a];
export const ZTYPES = {
  walker:  { hp: 24, speed: [1.6, 2.3], dmg: 8, xp: 1, scale: [0.95, 1.1], radius: 0.42, mass: 1, eye: 0xff4a1a, skins: SKINS, shirts: SHIRTS, pants: PANTS, gait: 1 },
  runner:  { hp: 15, speed: [3.9, 4.5], dmg: 6, xp: 1, scale: [0.9, 1.0], radius: 0.38, mass: 0.8, eye: 0xffcf1a, skins: [0x9aa48a, 0x8a9a80, 0xa8ac96], shirts: [0x2a2a2e, 0x5a2222, 0x3a3a3a], pants: PANTS, gait: 2, lean: 0.38 },
  brute:   { hp: 160, speed: [1.45, 1.7], dmg: 18, xp: 5, scale: [1.5, 1.62], radius: 0.78, mass: 5, eye: 0xff1a0a, skins: [0x6a7460, 0x5f6a58, 0x74786a], shirts: [0x2a2a26, 0x3a2a22], pants: [0x1f2024, 0x2a2622], gait: 3, spikes: 1 },
  spitter: { hp: 30, speed: [1.8, 2.1], dmg: 10, xp: 2, scale: [1.0, 1.06], radius: 0.42, mass: 1, eye: 0x7aff2a, skins: [0x7a9a5c, 0x6c8c50], shirts: [0x34402a, 0x3a3a2a], pants: PANTS, gait: 1, sac: 1, ranged: { range: 8.5, cd: 2.8 } },
  bloater: { hp: 55, speed: [1.25, 1.45], dmg: 26, xp: 3, scale: [1.18, 1.28], radius: 0.62, mass: 3, eye: 0xffa01a, skins: [0xb0a888, 0xa89c7c], shirts: [0x4a3a2a, 0x3a3a34], pants: PANTS, gait: 3, belly: 1, explode: { r: 3.2, dmg: 26 } },
};
export const BOSS = { hp: 1200, speed: 1.9, dmg: 26, radius: 1.5, xp: 60 };

// Which zombies appear, by wave.
export function waveMix(w) {
  const m = { walker: 10 };
  if (w >= 2) m.runner = Math.min(6, 1 + (w - 2) * 0.8);
  if (w >= 3) m.brute = Math.min(2.4, 0.4 + (w - 3) * 0.22);
  if (w >= 4) m.spitter = Math.min(2.5, 0.6 + (w - 4) * 0.25);
  if (w >= 6) m.bloater = Math.min(2.2, 0.5 + (w - 6) * 0.2);
  return m;
}

// ---------------------------------------------------------------------------
// Gear: secondary weapons that fire on their own. Max 4 equipped, level 1-5.
// ---------------------------------------------------------------------------
export const WEAPONS = {
  drone: {
    name: 'Combat Drone', icon: 'drone', desc: 'A drone circles you and shoots the nearest zombie.',
    lv: [
      { n: 1, dmg: 10, cd: 0.55, text: 'Deploys 1 drone.' },
      { n: 1, dmg: 15, cd: 0.5, text: '+50% drone damage.' },
      { n: 2, dmg: 15, cd: 0.5, text: '+1 drone.' },
      { n: 2, dmg: 20, cd: 0.4, text: '+33% damage, faster fire.' },
      { n: 3, dmg: 26, cd: 0.36, text: '+1 drone, +30% damage.' },
    ],
  },
  molotov: {
    name: 'Molotov', icon: 'molotov', desc: 'Hurls fire bottles that leave burning pools.',
    lv: [
      { n: 1, dps: 14, r: 2.2, cd: 3.6, dur: 3, text: 'Throws 1 molotov.' },
      { n: 2, dps: 14, r: 2.2, cd: 3.6, dur: 3, text: '+1 bottle.' },
      { n: 2, dps: 18, r: 2.8, cd: 3.4, dur: 3.5, text: 'Bigger, hotter pools.' },
      { n: 3, dps: 18, r: 2.8, cd: 3.0, dur: 3.5, text: '+1 bottle, faster.' },
      { n: 4, dps: 26, r: 3.2, cd: 2.8, dur: 4.5, text: '+1 bottle, +45% burn.' },
    ],
  },
  tesla: {
    name: 'Tesla Coil', icon: 'bolt', desc: 'Lightning strikes nearby zombies.',
    lv: [
      { n: 2, dmg: 28, cd: 2.2, range: 8, text: 'Zaps 2 zombies.' },
      { n: 3, dmg: 32, cd: 2.1, range: 8.5, text: '+1 target.' },
      { n: 3, dmg: 44, cd: 1.9, range: 9, stun: 0.4, text: '+40% damage, stuns.' },
      { n: 5, dmg: 44, cd: 1.8, range: 9.5, stun: 0.4, text: '+2 targets.' },
      { n: 6, dmg: 62, cd: 1.5, range: 10, stun: 0.6, text: '+1 target, +40% damage.' },
    ],
  },
  saws: {
    name: 'Buzzsaws', icon: 'saw', desc: 'Spinning blades orbit you, carving through flesh.',
    lv: [
      { n: 2, dmg: 13, r: 2.5, spd: 3.0, text: '2 orbiting saws.' },
      { n: 3, dmg: 13, r: 2.6, spd: 3.2, text: '+1 saw.' },
      { n: 3, dmg: 19, r: 3.0, spd: 3.4, text: '+45% damage, wider orbit.' },
      { n: 4, dmg: 19, r: 3.1, spd: 3.8, text: '+1 saw, faster.' },
      { n: 5, dmg: 26, r: 3.4, spd: 4.2, text: '+1 saw, +35% damage.' },
    ],
  },
  mines: {
    name: 'Proximity Mines', icon: 'mine', desc: 'Drops mines behind you that blow up on contact.',
    lv: [
      { dmg: 60, r: 2.6, cd: 2.6, max: 6, text: 'Drops a mine every 2.6s.' },
      { dmg: 80, r: 2.8, cd: 2.4, max: 7, text: '+33% damage.' },
      { dmg: 80, r: 2.8, cd: 1.7, max: 9, text: 'Drops mines much faster.' },
      { dmg: 100, r: 3.4, cd: 1.6, max: 10, text: 'Bigger blasts.' },
      { dmg: 140, r: 3.6, cd: 1.3, max: 12, text: '+40% damage, faster.' },
    ],
  },
  aura: {
    name: 'Toxic Aura', icon: 'radiation', desc: 'A radioactive cloud burns and slows zombies around you.',
    lv: [
      { dps: 10, r: 2.4, slow: 0.2, text: 'Damages nearby zombies.' },
      { dps: 12, r: 3.0, slow: 0.2, text: 'Larger cloud.' },
      { dps: 18, r: 3.1, slow: 0.25, text: '+50% damage.' },
      { dps: 18, r: 3.7, slow: 0.3, text: 'Larger cloud, stronger slow.' },
      { dps: 28, r: 4.2, slow: 0.35, text: '+55% damage, largest cloud.' },
    ],
  },
  rockets: {
    name: 'Rocket Pod', icon: 'rocket', desc: 'Fires homing rockets at the horde.',
    lv: [
      { n: 1, dmg: 45, r: 2.3, cd: 2.8, text: 'Fires 1 homing rocket.' },
      { n: 2, dmg: 45, r: 2.3, cd: 2.8, text: '+1 rocket.' },
      { n: 2, dmg: 62, r: 2.6, cd: 2.6, text: '+38% damage, bigger blasts.' },
      { n: 3, dmg: 62, r: 2.6, cd: 2.4, text: '+1 rocket.' },
      { n: 4, dmg: 80, r: 3.0, cd: 2.2, text: '+1 rocket, +30% damage.' },
    ],
  },
};
export const MAX_WEAPONS = 4;

// ---------------------------------------------------------------------------
// Universal stat cards. vals are by rarity [common, rare, epic, legendary].
// ---------------------------------------------------------------------------
const pct = (v) => `${Math.round(v * 100)}%`;
export const STAT_CARDS = [
  { id: 'pdmg', name: 'Primary Damage', icon: 'bullet', vals: [0.12, 0.18, 0.26, 0.4], desc: (v) => `<b>+${pct(v)}</b> damage for your primary weapon.`, apply: (p, v) => { p.st.pDmg += v; } },
  { id: 'admg', name: 'Ability Damage', icon: 'burst', vals: [0.15, 0.22, 0.32, 0.5], desc: (v) => `<b>+${pct(v)}</b> damage for your ability and gear.`, apply: (p, v) => { p.st.aDmg += v; } },
  { id: 'hp', name: 'Max Health', icon: 'heart', vals: [15, 25, 40, 60], desc: (v) => `<b>+${v}</b> max health and heal ${v}.`, apply: (p, v) => { p.st.maxHp += v; p.heal(v); } },
  { id: 'armor', name: 'Damage Resistance', icon: 'shield', vals: [0.05, 0.08, 0.12, 0.18], desc: (v) => `Take <b>${pct(v)}</b> less damage.`, apply: (p, v) => { p.st.armor += v; } },
  { id: 'rate', name: 'Fire Rate', icon: 'clock', vals: [0.08, 0.12, 0.18, 0.26], desc: (v) => `<b>+${pct(v)}</b> primary fire rate.`, apply: (p, v) => { p.st.fireRate += v; } },
  { id: 'speed', name: 'Move Speed', icon: 'boot', vals: [0.06, 0.09, 0.13, 0.18], desc: (v) => `<b>+${pct(v)}</b> movement speed.`, apply: (p, v) => { p.st.speed += v; } },
  { id: 'crit', name: 'Critical Chance', icon: 'crosshair', vals: [0.05, 0.08, 0.12, 0.18], desc: (v) => `<b>+${pct(v)}</b> chance to deal critical hits.`, apply: (p, v) => { p.st.crit += v; } },
  { id: 'critdmg', name: 'Critical Damage', icon: 'skull', vals: [0.25, 0.4, 0.6, 0.9], desc: (v) => `Critical hits deal <b>+${pct(v)}</b> damage.`, apply: (p, v) => { p.st.critDmg += v; } },
  { id: 'regen', name: 'Regeneration', icon: 'plus', vals: [0.6, 1.0, 1.6, 2.6], desc: (v) => `Regenerate <b>${v}</b> health per second.`, apply: (p, v) => { p.st.regen += v; } },
  { id: 'magnet', name: 'Magnet', icon: 'magnet', vals: [0.3, 0.45, 0.65, 1.0], desc: (v) => `<b>+${pct(v)}</b> pickup range.`, apply: (p, v) => { p.st.magnet *= 1 + v; } },
  { id: 'xp', name: 'Fast Learner', icon: 'star', vals: [0.1, 0.15, 0.22, 0.32], desc: (v) => `<b>+${pct(v)}</b> experience gained.`, apply: (p, v) => { p.st.xpGain += v; } },
  { id: 'cdr', name: 'Cooldown', icon: 'clock', vals: [0.08, 0.12, 0.16, 0.22], desc: (v) => `Ability recharges <b>${pct(v)}</b> faster.`, apply: (p, v) => { p.st.cdr += v; } },
  { id: 'area', name: 'Blast Radius', icon: 'burst', vals: [0.1, 0.15, 0.22, 0.32], desc: (v) => `<b>+${pct(v)}</b> area for explosions, fire and auras.`, apply: (p, v) => { p.st.area += v; } },
  { id: 'vamp', name: 'Bloodthirst', icon: 'drop', vals: [0.4, 0.7, 1.1, 1.8], desc: (v) => `Heal <b>${v}</b> health per kill.`, apply: (p, v) => { p.st.lifesteal += v; } },
  { id: 'multi', name: 'Multishot', icon: 'multishot', vals: [0, 0, 1, 1], minRarity: 2, desc: () => `Primary fires <b>+1</b> extra projectile.`, apply: (p) => { p.st.multishot += 1; } },
];

export const HEAL_CARD = { id: 'heal', name: 'Field Medkit', icon: 'plus', desc: () => 'Restore <b>50%</b> of your health.', apply: (p) => { p.heal(p.st.maxHp * 0.5); } };

// ---------------------------------------------------------------------------
// Bunker perks (permanent, bought with scrap).
// ---------------------------------------------------------------------------
export const PERKS = [
  { id: 'tough', name: 'Toughness', icon: 'heart', per: 0.08, max: 5, desc: (l) => `+${l * 8}% max health` },
  { id: 'fire', name: 'Firepower', icon: 'bullet', per: 0.06, max: 5, desc: (l) => `+${l * 6}% all damage` },
  { id: 'agile', name: 'Agility', icon: 'boot', per: 0.03, max: 5, desc: (l) => `+${l * 3}% move speed` },
  { id: 'scav', name: 'Scavenger', icon: 'star', per: 0.08, max: 5, desc: (l) => `+${l * 8}% experience` },
  { id: 'plate', name: 'Plating', icon: 'shield', per: 0.025, max: 5, desc: (l) => `+${(l * 2.5).toFixed(1)}% damage resistance` },
  { id: 'luck', name: 'Fortune', icon: 'dice', per: 1, max: 3, desc: (l) => `${l + 1} rerolls per run` },
];
export const perkCost = (lvl) => [120, 260, 450, 700, 1000][lvl] ?? Infinity;
