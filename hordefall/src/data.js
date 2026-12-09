// Game content: survivors, zombies, weapons, upgrade cards, skill trees, special cards and the
// gear economy (shop prices, deck power, run payout).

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
// Their skill tree (see heroTree) upgrades two of those cards to the `up` version and
// adds the four `extra` cards to the pool; `tree` names the card each tree node works on.
// ---------------------------------------------------------------------------
export const HEROES = [
  {
    id: 'sarge', name: 'SARGE', title: 'Ex-Marine', cost: 0,
    look: { skin: 0xc69c7b, jacket: 0x46523a, pants: 0x343a2b, accent: 0x6e6a45, hat: 0x4b593a, pack: 0x3b3326, head: 'helmet', weapon: 'rifle' },
    stats: { hp: 110, speed: 5.1, armor: 0.05 },
    primary: { name: 'M4 Carbine', desc: 'Fast, accurate rifle fire.', kind: 'bullet', dmg: 11, rate: 7, range: 11.5, speed: 46, spread: 0.06, pellets: 1, knock: 0.5, color: [4.5, 3.0, 1.4], width: 0.11, sound: 'rifle' },
    ability: { id: 'grenade', name: 'Frag Grenade', icon: 'grenade', cd: 7, dmg: 75, radius: 3.6, desc: 'Lob a grenade into the thickest crowd.' },
    skill: { p1: 'Marksmanship', p4: 'Trigger Discipline', a1: 'Demolitions', a4: 'Quick Hands', rate: 'fire rate' },
    tree: { p2: 'mags', p3: 'fragrounds', p5: 'leadstorm', a2: 'cluster', a3: 'concussion', a5: 'shrapnel' },
    cards: [
      { id: 'ap', name: 'Armor-Piercing Rounds', icon: 'pierce', max: 3, desc: 'Bullets pierce <b>+1</b> zombie.', apply: (p) => { p.mods.pierce += 1; } },
      { id: 'mags', name: 'Extended Mags', icon: 'bullet', max: 2, desc: '<b>+25%</b> rifle fire rate.', apply: (p) => { p.mods.rate *= 1.25; },
        up: { name: 'Drum Mags', max: 3, desc: '<b>+30%</b> rifle fire rate.', apply: (p) => { p.mods.rate *= 1.3; } } },
      { id: 'cluster', name: 'Cluster Bomb', icon: 'grenade', max: 1, desc: 'Grenades burst into <b>4 bomblets</b>.', apply: (p) => { p.mods.cluster = 4; },
        up: { name: 'Cluster Bomb Mk II', desc: 'Grenades burst into <b>7 bomblets</b>.', apply: (p) => { p.mods.cluster = 7; } } },
      { id: 'incendiary', name: 'Incendiary Rounds', icon: 'flame', max: 2, desc: '<b>+15%</b> chance for bullets to set zombies ablaze.', apply: (p) => { p.mods.ignite += 0.15; } },
      { id: 'bandolier', name: 'Bandolier', icon: 'grenade', max: 2, desc: 'Throw <b>+1</b> grenade per use.', apply: (p) => { p.mods.abilityCount += 1; } },
      { id: 'doubletap', name: 'Double Tap', icon: 'multishot', max: 1, desc: 'Every 4th shot fires a <b>3-round fan</b>.', apply: (p) => { p.mods.doubleTap = 4; } },
    ],
    extra: [
      { id: 'fragrounds', name: 'Frag Rounds', icon: 'burst', max: 2, desc: 'Bullets <b>explode</b> on impact for 30% damage.', apply: (p) => { p.mods.fragRounds += 0.3; } },
      { id: 'leadstorm', name: 'Lead Storm', icon: 'multishot', max: 1, mastery: true, desc: '<b>+1</b> bullet per shot, and every 6th shot fires a <b>grenade round</b>.', apply: (p) => { p.st.multishot += 1; p.mods.grenadeRound = 6; } },
      { id: 'concussion', name: 'Concussion Charge', icon: 'grenade', max: 1, desc: 'Grenades <b>stun</b> zombies for 1.5s and deal <b>+25%</b> damage.', apply: (p) => { p.mods.grenadeStun = 1.5; p.mods.grenadeDmg *= 1.25; } },
      { id: 'shrapnel', name: 'Shrapnel Storm', icon: 'burst', max: 1, mastery: true, desc: 'Grenade blasts spray <b>10 shrapnel</b> rounds that pierce.', apply: (p) => { p.mods.shrapnel = 10; } },
    ],
  },
  {
    id: 'viper', name: 'VIPER', title: 'Bounty Hunter', cost: 300,
    look: { skin: 0x9c6b4a, jacket: 0x5a2622, pants: 0x29251f, accent: 0x3b332d, hat: 0x8f1b1b, hair: 0x120c08, pack: 0x2b221b, head: 'bandana', weapon: 'shotgun' },
    stats: { hp: 100, speed: 5.5, armor: 0 },
    primary: { name: 'Pump Shotgun', desc: 'Close-range spread with heavy knockback.', kind: 'bullet', dmg: 9, rate: 1.5, range: 7.4, speed: 36, spread: 0.46, pellets: 6, knock: 2.2, color: [4.5, 2.4, 1.0], width: 0.09, sound: 'shotgun' },
    ability: { id: 'dash', name: 'Shock Dash', icon: 'dash', cd: 5, dmg: 55, radius: 3, desc: 'Dash through the horde, then blast them back.' },
    skill: { p1: 'Close Quarters', p4: 'Slam Fire', a1: 'Shock Coils', a4: 'Light Feet', rate: 'fire rate' },
    tree: { p2: 'buckshot', p3: 'frag12', p5: 'doublebarrel', a2: 'secondwind', a3: 'dashzap', a5: 'blink' },
    cards: [
      { id: 'dragon', name: "Dragon's Breath", icon: 'flame', max: 1, desc: 'Pellets <b>ignite</b> every zombie they hit.', apply: (p) => { p.mods.ignite += 1; } },
      { id: 'buckshot', name: 'Buckshot', icon: 'multishot', max: 2, desc: '<b>+2</b> pellets per shot.', apply: (p) => { p.mods.pellets += 2; },
        up: { name: 'Magnum Buckshot', desc: '<b>+3</b> pellets per shot.', apply: (p) => { p.mods.pellets += 3; } } },
      { id: 'slugs', name: 'Slug Rounds', icon: 'pierce', max: 2, desc: 'Pellets pierce <b>+1</b>, <b>+15%</b> range.', apply: (p) => { p.mods.pierce += 1; p.mods.range *= 1.15; } },
      { id: 'pointblank', name: 'Point Blank', icon: 'crosshair', max: 2, desc: '<b>+40%</b> damage to zombies within 4m.', apply: (p) => { p.mods.pointBlank += 0.4; } },
      { id: 'afterburn', name: 'Afterburn', icon: 'flame', max: 1, desc: 'Your dash leaves a <b>trail of fire</b>.', apply: (p) => { p.mods.dashFire = true; } },
      { id: 'secondwind', name: 'Second Wind', icon: 'dash', max: 1, desc: '<b>+1</b> dash charge.', apply: (p) => { p.mods.charges += 1; },
        up: { name: 'Second Wind Mk II', max: 2, desc: '<b>+1</b> dash charge.', apply: (p) => { p.mods.charges += 1; } } },
    ],
    extra: [
      { id: 'frag12', name: 'FRAG-12 Slugs', icon: 'grenade', max: 1, desc: 'Every 3rd shot also fires an <b>explosive slug</b>.', apply: (p) => { p.mods.fragSlug = 3; } },
      { id: 'doublebarrel', name: 'Double Barrel', icon: 'multishot', max: 1, mastery: true, desc: 'Every shot is followed by a <b>second blast</b>.', apply: (p) => { p.mods.doubleBarrel = true; } },
      { id: 'dashzap', name: 'Static Discharge', icon: 'bolt', max: 2, desc: 'Ending a dash arcs <b>lightning</b> through 4 more zombies.', apply: (p) => { p.mods.dashZap += 4; } },
      { id: 'blink', name: 'Blink Strike', icon: 'dash', max: 1, mastery: true, desc: 'After a dash, your next <b>3 shots</b> deal double damage with +2 pellets.', apply: (p) => { p.mods.blink = 3; } },
    ],
  },
  {
    id: 'sparks', name: 'SPARKS', title: 'Engineer', cost: 650,
    look: { skin: 0x6b4630, jacket: 0x2b3c4f, pants: 0x2a2e33, accent: 0xc07a1a, hat: 0xb5651e, hair: 0x0e0a08, pack: 0x30353a, head: 'cap', weapon: 'arc', glow: 0x55d8ff },
    stats: { hp: 95, speed: 5.2, armor: 0 },
    primary: { name: 'Arc Caster', desc: 'Lightning that chains between zombies.', kind: 'arc', dmg: 14, rate: 3.0, range: 10, chain: 2, chainRange: 4.2, knock: 0.4, color: [1.4, 3.6, 6.5], sound: 'zap' },
    ability: { id: 'turret', name: 'Sentry Turret', icon: 'turret', cd: 13, dmg: 9, duration: 10, desc: 'Deploy an auto-turret that shreds anything close.' },
    skill: { p1: 'Amplifier', p4: 'Capacitor Banks', a1: 'Field Engineering', a4: 'Rapid Assembly', rate: 'fire rate' },
    tree: { p2: 'overcharge', p3: 'paralysis', p5: 'stormcaller', a2: 'twin', a3: 'overload', a5: 'rocketsentry' },
    cards: [
      { id: 'overcharge', name: 'Overcharge', icon: 'bolt', max: 2, desc: 'Arcs chain to <b>+2</b> more zombies.', apply: (p) => { p.mods.chain += 2; },
        up: { name: 'Overcharge Mk II', desc: 'Arcs chain to <b>+3</b> more zombies.', apply: (p) => { p.mods.chain += 3; } } },
      { id: 'twin', name: 'Twin Sentries', icon: 'turret', max: 1, desc: 'Deploy <b>2 turrets</b> at once.', apply: (p) => { p.mods.abilityCount += 1; },
        up: { name: 'Sentry Squad', desc: 'Deploy <b>3 turrets</b> at once.', apply: (p) => { p.mods.abilityCount += 2; } } },
      { id: 'teslaturret', name: 'Tesla Sentry', icon: 'bolt', max: 1, desc: 'Turrets fire <b>chain lightning</b>.', apply: (p) => { p.mods.teslaTurret = true; } },
      { id: 'static', name: 'Static Field', icon: 'snow', max: 1, desc: 'Arcs <b>slow</b> zombies by 40%.', apply: (p) => { p.mods.slowOnHit = 0.4; } },
      { id: 'capacitor', name: 'Capacitor', icon: 'burst', max: 1, desc: 'Every 6th arc is a <b>mega bolt</b> that explodes.', apply: (p) => { p.mods.capacitor = 6; } },
      { id: 'hardened', name: 'Hardened Frames', icon: 'shield', max: 2, desc: 'Turrets last <b>+5s</b> and fire <b>30%</b> faster.', apply: (p) => { p.mods.turretTime += 5; p.mods.turretRate *= 1.3; } },
    ],
    extra: [
      { id: 'paralysis', name: 'Paralysis', icon: 'snow', max: 1, desc: 'Arcs <b>stun</b> every zombie they hit for 0.35s.', apply: (p) => { p.mods.arcStun = 0.35; } },
      { id: 'stormcaller', name: 'Storm Caller', icon: 'bolt', max: 1, mastery: true, desc: 'Every 1.5s, <b>lightning strikes</b> a nearby zombie for 300% damage.', apply: (p) => { p.mods.storm = 1.5; } },
      { id: 'overload', name: 'Overload Protocol', icon: 'burst', max: 1, desc: 'Turrets <b>explode</b> when they shut down.', apply: (p) => { p.mods.turretBoom = true; } },
      { id: 'rocketsentry', name: 'Rocket Sentry', icon: 'rocket', max: 1, mastery: true, desc: 'Turrets also fire <b>homing rockets</b>.', apply: (p) => { p.mods.turretRockets = true; } },
    ],
  },
  {
    id: 'reaper', name: 'REAPER', title: 'Marksman', cost: 1000,
    look: { skin: 0xd9b08c, jacket: 0x2e2a33, pants: 0x26232a, accent: 0x4a4452, hat: 0x2a2730, pack: 0x1f1d22, head: 'hood', weapon: 'sniper', glow: 0xff3030 },
    stats: { hp: 90, speed: 5.3, armor: 0, crit: 0.12 },
    primary: { name: 'Rail Rifle', desc: 'Slow, devastating beam that pierces every zombie in line.', kind: 'rail', dmg: 52, rate: 1.15, range: 19, knock: 1.6, color: [6, 1.2, 1.0], sound: 'sniper' },
    ability: { id: 'airstrike', name: 'Airstrike', icon: 'airstrike', cd: 12, dmg: 65, radius: 2.8, count: 6, desc: 'Call in a bombing run on the biggest crowd.' },
    skill: { p1: 'Deadeye', p4: 'Bolt Action', a1: 'Forward Observer', a4: 'Priority Target', rate: 'fire rate' },
    tree: { p2: 'execute', p3: 'marked', p5: 'hyperbeam', a2: 'carpet', a3: 'payload', a5: 'sortie' },
    cards: [
      { id: 'hollow', name: 'Hollow Points', icon: 'crosshair', max: 2, desc: '<b>+60%</b> critical damage.', apply: (p) => { p.st.critDmg += 0.6; } },
      { id: 'ricochet', name: 'Ricochet', icon: 'pierce', max: 2, desc: 'Beams bounce to <b>+1</b> extra zombie.', apply: (p) => { p.mods.ricochet += 1; } },
      { id: 'chamber', name: 'Rapid Chamber', icon: 'clock', max: 2, desc: '<b>+30%</b> fire rate.', apply: (p) => { p.mods.rate *= 1.3; } },
      { id: 'carpet', name: 'Carpet Bombing', icon: 'airstrike', max: 2, desc: '<b>+4</b> airstrike explosions.', apply: (p) => { p.mods.strikeExtra += 4; },
        up: { name: 'Saturation Bombing', desc: '<b>+6</b> airstrike explosions.', apply: (p) => { p.mods.strikeExtra += 6; } } },
      { id: 'execute', name: 'Executioner', icon: 'skull', max: 1, desc: 'Hits <b>execute</b> zombies under 15% health.', apply: (p) => { p.mods.execute = 0.15; },
        up: { name: 'Executioner Mk II', desc: 'Hits <b>execute</b> zombies under 25% health.', apply: (p) => { p.mods.execute = 0.25; } } },
      { id: 'twinrail', name: 'Twin Rails', icon: 'multishot', max: 1, desc: 'Fire a <b>second beam</b> at another target.', apply: (p) => { p.mods.extraTargets += 1; } },
    ],
    extra: [
      { id: 'marked', name: 'Marked for Death', icon: 'crosshair', max: 1, desc: 'Beams <b>mark</b> zombies: they take +30% damage from everything for 4s.', apply: (p) => { p.mods.mark = 0.3; } },
      { id: 'hyperbeam', name: 'Hyperbeam', icon: 'beam', max: 1, mastery: true, desc: 'Every 4th shot is a <b>wide hyperbeam</b> that deals 300% damage.', apply: (p) => { p.mods.hyper = 4; } },
      { id: 'payload', name: 'Napalm Payload', icon: 'flame', max: 1, desc: 'Airstrike blasts leave <b>burning ground</b>.', apply: (p) => { p.mods.strikeFire = true; } },
      { id: 'sortie', name: 'Second Sortie', icon: 'airstrike', max: 1, mastery: true, desc: 'A <b>second bombing run</b> follows every airstrike.', apply: (p) => { p.mods.sortie = true; } },
    ],
  },
  {
    id: 'pyro', name: 'PYRO', title: 'Firestarter', cost: 1500,
    look: { skin: 0xc89a7a, jacket: 0x5b4a2a, pants: 0x3a3020, accent: 0x7a5d27, hat: 0x2f2a22, pack: 0x3a2f20, head: 'gasmask', weapon: 'flamer' },
    stats: { hp: 125, speed: 4.9, armor: 0.1 },
    primary: { name: 'Flamethrower', desc: 'A roaring cone of fire that sets the horde alight.', kind: 'flame', dmg: 6, rate: 10, range: 5.4, cone: 0.5, knock: 0.15, color: [4, 1.6, 0.3], sound: 'flame' },
    ability: { id: 'napalm', name: 'Napalm Ring', icon: 'flame', cd: 10, dmg: 60, radius: 6, desc: 'Erupt in a ring of fire that scorches everything.' },
    skill: { p1: 'Accelerant', p4: 'Pressure Valve', a1: 'Thermite', a4: 'Hot Restart', rate: 'output' },
    tree: { p2: 'blueflame', p3: 'scorched', p5: 'backdraft', a2: 'firewall', a3: 'aftershock', a5: 'sacred' },
    cards: [
      { id: 'blueflame', name: 'Blue Flame', icon: 'flame', max: 2, desc: '<b>+35%</b> flame damage.', apply: (p) => { p.mods.dmg *= 1.35; },
        up: { name: 'White Phosphorus', max: 3, desc: '<b>+40%</b> flame damage.', apply: (p) => { p.mods.dmg *= 1.4; } } },
      { id: 'nozzle', name: 'Long Nozzle', icon: 'crosshair', max: 2, desc: '<b>+30%</b> flame range.', apply: (p) => { p.mods.range *= 1.3; } },
      { id: 'spray', name: 'Wide Spray', icon: 'burst', max: 1, desc: '<b>+40%</b> wider flame cone.', apply: (p) => { p.mods.cone *= 1.4; } },
      { id: 'inferno', name: 'Inferno', icon: 'skull', max: 1, desc: 'Burn damage <b>doubled</b>; burning zombies spread fire on death.', apply: (p) => { p.mods.burnMult *= 2; p.mods.burnSpread = true; } },
      { id: 'firewall', name: 'Firewall', icon: 'flame', max: 1, desc: 'Napalm leaves <b>burning ground</b> for 5s.', apply: (p) => { p.mods.firewall = true; },
        up: { name: 'Firewall Mk II', desc: 'Napalm leaves ground that burns <b>twice as hot</b> for 8s.', apply: (p) => { p.mods.firewall = true; p.mods.firewallMul = 2; p.mods.firewallTime = 8; } } },
      { id: 'heatshield', name: 'Heat Shield', icon: 'shield', max: 1, desc: '<b>+15%</b> damage resistance.', apply: (p) => { p.st.armor += 0.15; } },
    ],
    extra: [
      { id: 'scorched', name: 'Scorched Earth', icon: 'flame', max: 1, desc: 'Your flames leave <b>burning patches</b> on the ground.', apply: (p) => { p.mods.scorched = true; } },
      { id: 'backdraft', name: 'Backdraft', icon: 'flame', max: 1, mastery: true, desc: 'A <b>second flame stream</b> roars out behind you.', apply: (p) => { p.mods.backdraft = true; } },
      { id: 'aftershock', name: 'Aftershock', icon: 'burst', max: 1, desc: 'Napalm Ring <b>erupts again</b> a second later, 30% wider.', apply: (p) => { p.mods.aftershock = true; } },
      { id: 'sacred', name: 'Sacred Flame', icon: 'heart', max: 1, mastery: true, desc: 'Napalm Ring <b>heals 3</b> health for every zombie it hits.', apply: (p) => { p.mods.napalmHeal = 3; } },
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
// Weapons: secondary weapons that fire on their own. Max 4 equipped (5 with Arsenal), level 1-5.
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
  { id: 'admg', name: 'Ability Damage', icon: 'burst', vals: [0.15, 0.22, 0.32, 0.5], desc: (v) => `<b>+${pct(v)}</b> damage for your ability and weapons.`, apply: (p, v) => { p.st.aDmg += v; } },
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
// Bunker perks (permanent, for every survivor, bought with gears).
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

// ---------------------------------------------------------------------------
// Skill trees: one per survivor, three lanes of five nodes, bought with gears.
// A node needs the node above it in its lane. Card nodes either upgrade a signature
// card to its Mk II version or add a new card to the survivor's level-up pool; the
// bottom node of the PRIMARY and ABILITY lanes is a mastery card.
// ---------------------------------------------------------------------------
export const LANES = ['SURVIVAL', 'PRIMARY', 'ABILITY'];
const C5 = [40, 70, 110, 160, 230], C4 = [90, 140, 200, 280], C3 = [120, 190, 280], C3B = [180, 280, 400], C4B = [160, 240, 340, 460];
const treeCache = {};
export function heroTree(h) {
  if (treeCache[h.id]) return treeCache[h.id];
  const k = h.skill, t = h.tree;
  const card = (id) => h.cards.find((c) => c.id === id) || h.extra.find((c) => c.id === id);
  const nodes = [
    { id: 's1', name: 'Conditioning', icon: 'heart', cost: C5, desc: (r) => `+${5 * r}% max health`, apply: (p, r) => { p.st.maxHp *= 1 + 0.05 * r; } },
    { id: 's2', name: 'Body Armor', icon: 'shield', cost: C4, desc: (r) => `+${2 * r}% damage resistance`, apply: (p, r) => { p.st.armor += 0.02 * r; } },
    { id: 's3', name: 'Fleet Foot', icon: 'boot', cost: C3, desc: (r) => `+${3 * r}% move speed`, apply: (p, r) => { p.st.speed += 0.03 * r; } },
    { id: 's4', name: 'Field Medicine', icon: 'plus', cost: C3B, desc: (r) => `Regenerate ${(0.3 * r).toFixed(1)} health per second`, apply: (p, r) => { p.st.regen += 0.3 * r; } },
    { id: 's5', name: 'Veteran', icon: 'star', cost: [900], desc: () => 'Start every run with a free level-up and +1 reroll', apply: (p) => { p.veteran = true; } },
    { id: 'p1', name: k.p1, icon: 'crosshair', cost: C5, desc: (r) => `+${4 * r}% ${h.primary.name} damage`, apply: (p, r) => { p.st.pDmg += 0.04 * r; } },
    { id: 'p2', kind: 'upgrade', card: card(t.p2), cost: [350] },
    { id: 'p3', kind: 'unlock', card: card(t.p3), cost: [500] },
    { id: 'p4', name: k.p4, icon: 'clock', cost: C4B, desc: (r) => `+${4 * r}% ${h.primary.name} ${k.rate}`, apply: (p, r) => { p.st.fireRate += 0.04 * r; } },
    { id: 'p5', kind: 'unlock', card: card(t.p5), cost: [900] },
    { id: 'a1', name: k.a1, icon: 'burst', cost: C5, desc: (r) => `+${6 * r}% ability and weapon damage`, apply: (p, r) => { p.st.aDmg += 0.06 * r; } },
    { id: 'a2', kind: 'upgrade', card: card(t.a2), cost: [350] },
    { id: 'a3', kind: 'unlock', card: card(t.a3), cost: [500] },
    { id: 'a4', name: k.a4, icon: 'bolt', cost: C4B, desc: (r) => `${h.ability.name} recharges ${4 * r}% faster`, apply: (p, r) => { p.st.cdr += 0.04 * r; } },
    { id: 'a5', kind: 'unlock', card: card(t.a5), cost: [900] },
  ];
  nodes.forEach((n, i) => {
    n.lane = Math.floor(i / 5); n.tier = i % 5; n.kind = n.kind || 'stat'; n.max = n.cost.length;
    n.req = n.tier > 0 ? nodes[i - 1] : null;
    if (n.card) { n.name = n.kind === 'upgrade' ? n.card.up.name : n.card.name; n.icon = n.card.icon; }
  });
  return (treeCache[h.id] = nodes);
}
export const treeCost = (n, rank) => n.cost[rank] ?? Infinity;

// The signature cards a survivor can roll, given their skill tree.
export function heroCards(h, tree = {}) {
  const nodes = heroTree(h), out = [];
  const upgraded = new Set(nodes.filter((n) => n.kind === 'upgrade' && tree[n.id]).map((n) => n.card.id));
  for (const c of h.cards) out.push(upgraded.has(c.id) ? { ...c, ...c.up, upgraded: true } : c);
  for (const n of nodes) if (n.kind === 'unlock' && tree[n.id]) out.push(n.card);
  return out;
}

// ---------------------------------------------------------------------------
// Special cards: bought in the Black Market, levelled up with gears, and put in a deck.
// Deck cards join the level-up pool; every 3rd level-up and every supply crate deals one.
// pts is the deck power a card takes up. vals are by card level [1, 2, 3].
// apply(player, value, run) runs once, when the card is picked during a run.
// ---------------------------------------------------------------------------
const nth = (v) => (v === 2 ? '2nd' : v === 3 ? '3rd' : `${v}th`);
export const SPECIALS = [
  { id: 'phoenix', name: 'Phoenix Protocol', icon: 'flame', rarity: 'legendary', pts: 3, price: 1400, vals: [0.4, 0.55, 0.7],
    desc: (v) => `Once per run, cheat death: rise again with <b>${pct(v)}</b> health in a blast of fire.`, apply: (p, v) => { p.sp.phoenix = v; } },
  { id: 'arsenal', name: 'Arsenal', icon: 'rocket', rarity: 'legendary', pts: 3, price: 1500, vals: [0, 0.12, 0.25],
    desc: (v) => `Carry a <b>5th weapon</b>.${v ? ` Weapons deal <b>+${pct(v)}</b> damage.` : ''}`, apply: (p, v) => { p.maxWeapons += 1; p.gearMul += v; } },
  { id: 'orbital', name: 'Orbital Laser', icon: 'beam', rarity: 'legendary', pts: 3, price: 1300, vals: [12, 10, 8],
    desc: (v) => `Every <b>${v}s</b>, an orbital laser scorches the biggest crowd.`, apply: (p, v) => { p.sp.orbital = v; p.sp.orbitalT = 1.5; } },
  { id: 'chain', name: 'Chain Reaction', icon: 'link', rarity: 'epic', pts: 2, price: 850, vals: [0.1, 0.15, 0.2],
    desc: (v) => `Kills have a <b>${pct(v)}</b> chance to make the corpse explode.`, apply: (p, v) => { p.sp.chain = v; } },
  { id: 'shield', name: 'Energy Shield', icon: 'shield', rarity: 'epic', pts: 2, price: 800, vals: [14, 11, 8],
    desc: (v) => `A shield blocks one hit, then recharges in <b>${v}s</b>.`, apply: (p, v) => { p.sp.shield = v; p.sp.shieldT = 0; } },
  { id: 'cryo', name: 'Cryo Nova', icon: 'snow', rarity: 'epic', pts: 2, price: 850, vals: [10, 8.5, 7],
    desc: (v) => `Every <b>${v}s</b>, freeze nearby zombies solid for 2 seconds.`, apply: (p, v) => { p.sp.cryo = v; p.sp.cryoT = 1; } },
  { id: 'supply', name: 'Supply Line', icon: 'crate', rarity: 'epic', pts: 2, price: 950, vals: [4, 3, 2],
    desc: (v) => `A supply crate drops after every <b>${nth(v)}</b> wave you clear.`, apply: (p, v) => { p.sp.supply = v; } },
  { id: 'berserk', name: 'Berserker', icon: 'skull', rarity: 'epic', pts: 2, price: 700, vals: [0.3, 0.45, 0.6],
    desc: (v) => `Below half health: <b>+${pct(v)}</b> damage and <b>+15%</b> move speed.`, apply: (p, v) => { p.sp.berserk = v; } },
  { id: 'glass', name: 'Glass Cannon', icon: 'burst', rarity: 'epic', pts: 2, price: 700, vals: [0.3, 0.4, 0.5],
    desc: (v) => `<b>+${pct(v)}</b> damage from every source, but <b>-25%</b> max health.`, apply: (p, v) => { p.st.dmgAll *= 1 + v; p.st.maxHp *= 0.75; p.hp = Math.min(p.hp, p.st.maxHp); } },
  { id: 'surge', name: 'Adrenal Surge', icon: 'bolt', rarity: 'epic', pts: 2, price: 750, vals: [0.4, 0.55, 0.7],
    desc: (v) => `Using your ability gives <b>+${pct(v)}</b> fire rate for 4 seconds.`, apply: (p, v) => { p.sp.surge = v; } },
  { id: 'salvage', name: 'Salvager', icon: 'scrap', rarity: 'rare', pts: 1, price: 500, vals: [0.2, 0.3, 0.4],
    desc: (v) => `Earn <b>+${pct(v)}</b> gears from this run.`, apply: (p, v, run) => { run.gearBonus += v; } },
  { id: 'windfall', name: 'Windfall', icon: 'star', rarity: 'rare', pts: 1, price: 450, vals: [2, 3, 4],
    desc: (v) => `Instantly gain <b>${v}</b> level-ups.`, apply: (p, v, run) => { run.level += v; run.pendingLevels += v; } },
  { id: 'thorns', name: 'Barbed Plating', icon: 'spikes', rarity: 'rare', pts: 1, price: 400, vals: [0.4, 0.6, 0.8],
    desc: (v) => `Zombies that hit you take damage equal to <b>${pct(v)}</b> of your max health.`, apply: (p, v) => { p.sp.thorns = v; } },
  { id: 'medic', name: 'Field Surgeon', icon: 'plus', rarity: 'rare', pts: 1, price: 400, vals: [0.15, 0.22, 0.3],
    desc: (v) => `Clearing a wave heals <b>${pct(v)}</b> of your health. Medkits heal 50% more.`, apply: (p, v) => { p.sp.medic = v; } },
  { id: 'lucky', name: 'Lucky Coin', icon: 'dice', rarity: 'rare', pts: 1, price: 450, vals: [2, 3, 4],
    desc: (v) => `<b>+${v}</b> rerolls, and rarer cards for the rest of the run.`, apply: (p, v, run) => { run.rerolls += v; run.luck += 0.1 * v; } },
  { id: 'momentum', name: 'Momentum', icon: 'boot', rarity: 'rare', pts: 1, price: 450, vals: [0.12, 0.18, 0.25],
    desc: (v) => `<b>+${pct(v)}</b> damage while you are moving.`, apply: (p, v) => { p.sp.momentum = v; } },
  { id: 'hunter', name: 'Big Game Hunter', icon: 'crosshair', rarity: 'rare', pts: 1, price: 500, vals: [0.3, 0.45, 0.6],
    desc: (v) => `<b>+${pct(v)}</b> damage to elites and bosses.`, apply: (p, v) => { p.sp.hunter = v; } },
];
export const SPECIAL = Object.fromEntries(SPECIALS.map((c) => [c.id, c]));
export const SPECIAL_MAX_LV = 3;
// gears to raise a special card from level lv to lv + 1
export const specialUpCost = (c, lv) => (lv >= SPECIAL_MAX_LV ? Infinity : Math.round((c.price * (lv === 1 ? 0.75 : 1.5)) / 10) * 10);

// Deck power: the most the cards in a deck may add up to. Expanding it costs gears.
export const DECK_BASE = 5, DECK_MAX = 12;
export const deckCapCost = (cap) => [250, 400, 600, 850, 1150, 1500, 1900][cap - DECK_BASE] ?? Infinity;
export const deckPts = (ids) => ids.reduce((a, id) => a + (SPECIAL[id] ? SPECIAL[id].pts : 0), 0);
// The Black Market discounts one card (buy or upgrade) per run.
export const DEAL_OFF = 0.35;

// Gears a run pays: mostly for how far you got, plus bosses, kills, and a bonus for every wave
// past the survivor's best (r.rec, their record when the run started). Roughly 70 at wave 5,
// 225 at wave 10, 410 at wave 15 and 640 at wave 20, so a good run buys one solid upgrade.
// The HUD shows the running total, so the same function is called every frame.
export const GEARS = { boss: 60, killsPer: 20, record: 20 };
export function gearPayout(r) {
  const waves = Math.round(10 * r.wave + 0.4 * r.wave * r.wave);
  const bosses = GEARS.boss * r.bossesKilled;
  const kills = Math.floor(r.kills / GEARS.killsPer);
  const record = r.rec == null ? 0 : GEARS.record * Math.max(0, r.wave - r.rec);
  const bonus = Math.round((waves + bosses + kills) * (r.gearBonus || 0));
  return { waves, bosses, kills, record, bonus, total: waves + bosses + kills + record + bonus };
}
