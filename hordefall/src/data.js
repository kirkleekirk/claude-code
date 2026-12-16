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
  {
    id: 'nova', name: 'NOVA', title: 'Rogue Physicist', cost: 2200,
    look: { skin: 0xb88a6a, jacket: 0x23262e, pants: 0x1e2026, accent: 0x4a3d70, hat: 0x17191e, hair: 0xd9d6e3, pack: 0x2b2d35, head: 'visor', weapon: 'plasma', glow: 0xa86bff },
    stats: { hp: 95, speed: 5.3, armor: 0 },
    primary: { name: 'Plasma Caster', desc: 'Slow plasma orbs that burn through every zombie in their path.', kind: 'orb', dmg: 21, rate: 1.8, range: 10.5, speed: 14, pierce: 2, rad: 0.32, knock: 0.9, color: [3.0, 1.3, 6.5], sound: 'plasma' },
    ability: { id: 'singularity', name: 'Singularity', icon: 'vortex', cd: 12, dmg: 100, radius: 6, duration: 2.6, desc: 'Tear open a black hole that drags the horde in, then implodes.' },
    skill: { p1: 'Particle Physics', p4: 'Fusion Cycling', a1: 'Gravitics', a4: 'Quick Collapse', rate: 'fire rate' },
    tree: { p2: 'overdrive', p3: 'gravrounds', p5: 'supernova', a2: 'horizon', a3: 'darkmatter', a5: 'hawking' },
    cards: [
      { id: 'overdrive', name: 'Plasma Overdrive', icon: 'pierce', max: 2, desc: 'Orbs pass through <b>+2</b> more zombies.', apply: (p) => { p.mods.pierce += 2; },
        up: { name: 'Plasma Overdrive Mk II', desc: 'Orbs pass through <b>+3</b> more zombies.', apply: (p) => { p.mods.pierce += 3; } } },
      { id: 'heavyplasma', name: 'Heavy Plasma', icon: 'orb', max: 2, desc: 'Orbs are <b>40% bigger</b> and deal <b>+20%</b> damage.', apply: (p) => { p.mods.orbSize *= 1.4; p.mods.dmg *= 1.2; } },
      { id: 'unstable', name: 'Unstable Core', icon: 'burst', max: 1, desc: 'Orbs <b>detonate</b> at the end of their flight.', apply: (p) => { p.mods.orbBlast = true; } },
      { id: 'fission', name: 'Fission', icon: 'multishot', max: 1, desc: 'The first zombie an orb hits <b>splits</b> it into 2 more orbs.', apply: (p) => { p.mods.fission = 2; } },
      { id: 'horizon', name: 'Event Horizon', icon: 'vortex', max: 2, desc: 'Singularity is <b>25% wider</b> and pulls <b>30% harder</b>.', apply: (p) => { p.mods.holeR *= 1.25; p.mods.holePull *= 1.3; },
        up: { name: 'Event Horizon Mk II', desc: 'Singularity is <b>40% wider</b> and pulls <b>50% harder</b>.', apply: (p) => { p.mods.holeR *= 1.4; p.mods.holePull *= 1.5; } } },
      { id: 'collapse', name: 'Total Collapse', icon: 'skull', max: 2, desc: 'Singularity implodes for <b>+50%</b> damage.', apply: (p) => { p.mods.holeDmg *= 1.5; } },
    ],
    extra: [
      { id: 'gravrounds', name: 'Gravity Rounds', icon: 'vortex', max: 1, desc: 'Orbs <b>drag</b> zombies along their path and slow them by 35%.', apply: (p) => { p.mods.orbPull = true; } },
      { id: 'supernova', name: 'Supernova', icon: 'orb', max: 1, mastery: true, desc: 'Every 5th shot is a <b>giant orb</b> that pierces everything and explodes for 300% damage.', apply: (p) => { p.mods.supernova = 5; } },
      { id: 'darkmatter', name: 'Dark Matter', icon: 'skull', max: 1, desc: 'Zombies caught in a singularity take <b>+30%</b> damage from everything for 5s.', apply: (p) => { p.mods.holeMark = 0.3; } },
      { id: 'hawking', name: 'Hawking Radiation', icon: 'burst', max: 1, mastery: true, desc: 'An open singularity <b>fires plasma orbs</b> at every zombie near it.', apply: (p) => { p.mods.hawking = true; } },
    ],
  },
  {
    // A prototype exosuit bolted together from scrap. Each arm carries an autocannon that picks its
    // own zombie, so the two guns fire two different ways at once. The ability is held, not tapped:
    // the shoulder pods fire micro-missiles for as long as the button is down, then reload.
    id: 'rivet', name: 'RIVET', title: 'Scrap-Built Exosuit', cost: 2800,
    look: { skin: 0x7d8288, jacket: 0x9aa1a8, pants: 0x646a71, accent: 0xb08a50, hat: 0x5a6066, pack: 0x2c2f33, head: 'bucket', weapon: 'twinarms', suit: true, glow: 0xffa64a },
    stats: { hp: 150, speed: 4.6, armor: 0.12 },
    primary: { name: 'Twin Autocannons', desc: 'A cannon on each arm, each locked onto its own zombie. The barrels spin up the longer they fire.', kind: 'twin', dmg: 7, rate: 5, range: 9.5, speed: 40, spread: 0.06, knock: 0.6, color: [5, 2.7, 0.9], width: 0.1, sound: 'autocannon' },
    ability: { id: 'missiles', hold: true, name: 'Micro Missiles', hud: 'Missiles', icon: 'missiles', cd: 9, ammo: 20, rate: 9, dmg: 26, radius: 1.5, desc: 'HOLD the button: the shoulder pods fire homing micro-missiles for as long as you hold it. They reload when you let go.' },
    skill: { p1: 'Machinist', p4: 'Servo Motors', a1: 'Warhead Tuning', a4: 'Rapid Reload', rate: 'fire rate' },
    tree: { p2: 'tungsten', p3: 'shoulder', p5: 'redline', a2: 'pods', a3: 'clusterpods', a5: 'autoloader' },
    cards: [
      { id: 'tungsten', name: 'Tungsten Rounds', icon: 'pierce', max: 2, desc: 'Cannon rounds pass through <b>+1</b> more zombie.', apply: (p) => { p.mods.pierce += 1; },
        up: { name: 'Tungsten Rounds Mk II', desc: 'Cannon rounds pass through <b>+1</b> more zombie and hit <b>15%</b> harder.', apply: (p) => { p.mods.pierce += 1; p.mods.dmg *= 1.15; } } },
      { id: 'servos', name: 'Overclocked Servos', icon: 'clock', max: 2, desc: 'The barrels spin up <b>twice as fast</b> and top out <b>15%</b> faster.', apply: (p) => { p.mods.spinRate *= 2; p.mods.spinTop += 0.15; } },
      { id: 'calibre', name: 'Heavy Calibre', icon: 'bullet', max: 2, desc: '<b>+30%</b> cannon damage.', apply: (p) => { p.mods.dmg *= 1.3; } },
      { id: 'heshells', name: 'HE Shells', icon: 'burst', max: 1, desc: 'Every <b>5th</b> round from each arm is an <b>explosive shell</b>.', apply: (p) => { p.mods.heShell = 5; } },
      { id: 'pods', name: 'Extended Pods', icon: 'missiles', max: 2, desc: 'The pods hold <b>+8</b> missiles.', apply: (p) => { p.mods.ammo += 8; },
        up: { name: 'Extended Pods Mk II', desc: 'The pods hold <b>+12</b> missiles and reload <b>15%</b> faster.', apply: (p) => { p.mods.ammo += 12; p.mods.reload *= 1.15; } } },
      { id: 'warheads', name: 'Shaped Charges', icon: 'warhead', max: 2, desc: 'Missiles hit <b>35%</b> harder with <b>20%</b> bigger blasts.', apply: (p) => { p.mods.mslDmg *= 1.35; p.mods.mslR *= 1.2; } },
    ],
    extra: [
      { id: 'shoulder', name: 'Shoulder Mount', icon: 'turret', max: 1, desc: 'A third gun on your back joins in, firing at a <b>third zombie</b>.', apply: (p) => { p.mods.shoulder = true; } },
      { id: 'redline', name: 'Redline', icon: 'flame', max: 1, mastery: true, desc: 'Once the barrels are fully spun up, every round <b>bursts into flame</b> where it hits.', apply: (p) => { p.mods.redline = true; } },
      { id: 'clusterpods', name: 'Cluster Warheads', icon: 'grenade', max: 1, desc: 'Every missile scatters <b>3 bomblets</b> when it hits.', apply: (p) => { p.mods.mslCluster = 3; } },
      { id: 'autoloader', name: 'Autoloader', icon: 'recharge', max: 1, mastery: true, desc: 'Every zombie your missiles kill <b>loads a missile</b> back into the pods.', apply: (p) => { p.mods.autoloader = true; } },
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
  // Riot: a shield that soaks frontal bullets, blades and beams (shield hp = shield x health).
  // Explosions, fire, lightning and hits from the side or back go around it. Turns slowly.
  riot:     { hp: 70, speed: [1.5, 1.75], dmg: 14, xp: 4, scale: [1.1, 1.18], radius: 0.56, mass: 3, eye: 0xff5a1a, skins: SKINS, shirts: [0x1c2430, 0x222a36, 0x2a2e34], pants: [0x1a1e26, 0x22262c], gait: 4, shield: 1.1, turn: 2.2 },
  // Screamer: keeps its distance; its shriek heals nearby zombies and sends them into a frenzy.
  screamer: { hp: 36, speed: [2.1, 2.4], dmg: 6, xp: 4, scale: [1.0, 1.06], shape: [0.84, 1.14], radius: 0.4, mass: 0.9, eye: 0x9a5aff, skins: [0x9a9aa0, 0x8c8a94, 0xa4a0a8], shirts: [0x3a2a3e, 0x2a2430, 0x4a3a44], pants: PANTS, gait: 1, maw: 1, cap: 3, scream: { r: 7.5, cd: 7, dur: 5, heal: 0.2, keep: [5.5, 9.5] } },
  // Burrower: tunnels underground (untouchable), then erupts under the survivor after a warning ring.
  burrower: { hp: 60, speed: [2.2, 2.6], dmg: 15, xp: 4, scale: [1.02, 1.1], radius: 0.45, mass: 1.5, eye: 0xffb03a, skins: [0xa09080, 0x948878, 0xa8987c], shirts: [0x4a3a2a, 0x3a3024, 0x52402c], pants: [0x3a3024, 0x2e2820], gait: 5, claws: 1, burrow: { speed: 5.2, erupt: 1.7, warn: 0.7, dmg: 1.3 } },
};
// A frenzied zombie (screamed at) moves faster and hits harder; its eyes burn violet.
export const FRENZY = { haste: 0.35, dmg: 0.25, eye: 0x9a5aff };
// Bosses: one every 5th wave, in this order, then round again (each one tougher than the last).
// glow: colour of the ground glow under it. armor: damage resistance by plating stage (Juggernaut).
export const BOSSES = {
  abomination: { id: 'abomination', name: 'ABOMINATION', hp: 1200, speed: 1.9, dmg: 26, radius: 1.5, xp: 60, scale: 1.15, glow: [1.4, 0.08, 0.04], enrage: 'The abomination is furious' },
  hive: { id: 'hive', name: 'HIVE MOTHER', hp: 1050, speed: 1.7, dmg: 22, radius: 1.75, xp: 60, scale: 1.0, glow: [0.2, 0.62, 0.03], enrage: 'The brood is hatching' },
  juggernaut: { id: 'juggernaut', name: 'JUGGERNAUT', hp: 950, speed: 1.75, dmg: 30, radius: 1.5, xp: 60, scale: 1.08, glow: [1.2, 0.38, 0.03], armor: [0.45, 0.2, 0] },
};
export const BOSS_ORDER = ['abomination', 'hive', 'juggernaut'];
export const bossFor = (wave) => BOSS_ORDER[(Math.max(1, Math.floor(wave / 5)) - 1) % BOSS_ORDER.length];

// Which zombies appear, by wave.
export function waveMix(w) {
  const m = { walker: 10 };
  if (w >= 2) m.runner = Math.min(6, 1 + (w - 2) * 0.8);
  if (w >= 3) m.brute = Math.min(2.4, 0.4 + (w - 3) * 0.22);
  if (w >= 4) m.spitter = Math.min(2.5, 0.6 + (w - 4) * 0.25);
  if (w >= 6) m.bloater = Math.min(2.2, 0.5 + (w - 6) * 0.2);
  if (w >= 8) m.riot = Math.min(1.8, 0.5 + (w - 8) * 0.15);
  if (w >= 11) m.screamer = Math.min(1.1, 0.35 + (w - 11) * 0.1);
  if (w >= 13) m.burrower = Math.min(1.6, 0.45 + (w - 13) * 0.12);
  return m;
}

// ---------------------------------------------------------------------------
// Weapons: secondary weapons that fire on their own. Max 4 equipped (5 with Arsenal), level 1-5.
// lv[5] is the evolution: a level 5 weapon evolves once you also hold its evo.needs stat card.
// deck: true marks a Black Market weapon. It only joins a run from a deck card, and has its own slot.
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
      { n: 5, dmg: 24, cd: 0.3, pierce: 1, text: 'Five drones fire piercing rounds.' },
    ],
    evo: { name: 'Drone Swarm', needs: 'rate' },
  },
  molotov: {
    name: 'Molotov', icon: 'molotov', desc: 'Hurls fire bottles that leave burning pools.',
    lv: [
      { n: 1, dps: 14, r: 2.2, cd: 3.6, dur: 3, text: 'Throws 1 molotov.' },
      { n: 2, dps: 14, r: 2.2, cd: 3.6, dur: 3, text: '+1 bottle.' },
      { n: 2, dps: 18, r: 2.8, cd: 3.4, dur: 3.5, text: 'Bigger, hotter pools.' },
      { n: 3, dps: 18, r: 2.8, cd: 3.0, dur: 3.5, text: '+1 bottle, faster.' },
      { n: 4, dps: 26, r: 3.2, cd: 2.8, dur: 4.5, text: '+1 bottle, +45% burn.' },
      { n: 7, dps: 40, r: 2.6, cd: 2.4, dur: 4.5, rain: true, text: 'Fire rains from the sky on 7 zombies at once.' },
    ],
    evo: { name: 'Napalm Rain', needs: 'area' },
  },
  tesla: {
    name: 'Tesla Coil', icon: 'bolt', desc: 'Lightning strikes nearby zombies.',
    lv: [
      { n: 2, dmg: 28, cd: 2.2, range: 8, text: 'Zaps 2 zombies.' },
      { n: 3, dmg: 32, cd: 2.1, range: 8.5, text: '+1 target.' },
      { n: 3, dmg: 44, cd: 1.9, range: 9, stun: 0.4, text: '+40% damage, stuns.' },
      { n: 5, dmg: 44, cd: 1.8, range: 9.5, stun: 0.4, text: '+2 targets.' },
      { n: 6, dmg: 62, cd: 1.5, range: 10, stun: 0.6, text: '+1 target, +40% damage.' },
      { n: 6, dmg: 70, cd: 1.4, range: 11, stun: 0.6, chain: 2, text: 'Every strike forks into 2 more zombies.' },
    ],
    evo: { name: 'Storm Spire', needs: 'crit' },
  },
  saws: {
    name: 'Buzzsaws', icon: 'saw', desc: 'Spinning blades orbit you, carving through flesh.',
    lv: [
      { n: 2, dmg: 13, r: 2.5, spd: 3.0, text: '2 orbiting saws.' },
      { n: 3, dmg: 13, r: 2.6, spd: 3.2, text: '+1 saw.' },
      { n: 3, dmg: 19, r: 3.0, spd: 3.4, text: '+45% damage, wider orbit.' },
      { n: 4, dmg: 19, r: 3.1, spd: 3.8, text: '+1 saw, faster.' },
      { n: 5, dmg: 26, r: 3.4, spd: 4.2, text: '+1 saw, +35% damage.' },
      { n: 8, dmg: 32, r: 3.6, spd: 4.6, halo: true, text: 'Eight saws on two counter-spinning rings.' },
    ],
    evo: { name: 'Ripper Halo', needs: 'speed' },
  },
  mines: {
    name: 'Proximity Mines', icon: 'mine', desc: 'Drops mines behind you that blow up on contact.',
    lv: [
      { dmg: 60, r: 2.6, cd: 2.6, max: 6, text: 'Drops a mine every 2.6s.' },
      { dmg: 80, r: 2.8, cd: 2.4, max: 7, text: '+33% damage.' },
      { dmg: 80, r: 2.8, cd: 1.7, max: 9, text: 'Drops mines much faster.' },
      { dmg: 100, r: 3.4, cd: 1.6, max: 10, text: 'Bigger blasts.' },
      { dmg: 140, r: 3.6, cd: 1.3, max: 12, text: '+40% damage, faster.' },
      { dmg: 160, r: 3.8, cd: 1.0, max: 14, cluster: 4, text: 'Mines scatter 4 bomblets when they blow.' },
    ],
    evo: { name: 'Cluster Field', needs: 'admg' },
  },
  aura: {
    name: 'Toxic Aura', icon: 'radiation', desc: 'A radioactive cloud burns and slows zombies around you.',
    lv: [
      { dps: 10, r: 2.4, slow: 0.2, text: 'Damages nearby zombies.' },
      { dps: 12, r: 3.0, slow: 0.2, text: 'Larger cloud.' },
      { dps: 18, r: 3.1, slow: 0.25, text: '+50% damage.' },
      { dps: 18, r: 3.7, slow: 0.3, text: 'Larger cloud, stronger slow.' },
      { dps: 28, r: 4.2, slow: 0.35, text: '+55% damage, largest cloud.' },
      { dps: 40, r: 5.0, slow: 0.4, plague: 0.25, text: 'Zombies in the cloud take +25% damage from everything.' },
    ],
    evo: { name: 'Plague Cloud', needs: 'regen' },
  },
  rockets: {
    name: 'Rocket Pod', icon: 'rocket', desc: 'Fires homing rockets at the horde.',
    lv: [
      { n: 1, dmg: 45, r: 2.3, cd: 2.8, text: 'Fires 1 homing rocket.' },
      { n: 2, dmg: 45, r: 2.3, cd: 2.8, text: '+1 rocket.' },
      { n: 2, dmg: 62, r: 2.6, cd: 2.6, text: '+38% damage, bigger blasts.' },
      { n: 3, dmg: 62, r: 2.6, cd: 2.4, text: '+1 rocket.' },
      { n: 4, dmg: 80, r: 3.0, cd: 2.2, text: '+1 rocket, +30% damage.' },
      { n: 6, dmg: 90, r: 3.3, cd: 2.0, fire: true, text: 'Six rockets that leave the ground burning.' },
    ],
    evo: { name: 'Hellfire', needs: 'critdmg' },
  },
  cleaver: {
    name: 'Cleaver', icon: 'cleaver', desc: 'Hurls spinning cleavers that carve out and fly back to you.',
    lv: [
      { n: 1, dmg: 22, cd: 2.0, range: 7, text: 'Throws 1 cleaver.' },
      { n: 1, dmg: 30, cd: 1.8, range: 7.5, text: '+35% damage, faster.' },
      { n: 2, dmg: 30, cd: 1.8, range: 7.5, text: '+1 cleaver.' },
      { n: 2, dmg: 40, cd: 1.6, range: 8, text: '+33% damage, longer throws.' },
      { n: 3, dmg: 48, cd: 1.4, range: 8.5, text: '+1 cleaver, +20% damage.' },
      { n: 4, dmg: 62, cd: 1.15, range: 9.5, size: 1.6, heal: 0.6, text: 'Four huge cleavers. Every hit heals you.' },
    ],
    evo: { name: "Butcher's Wheel", needs: 'vamp' },
  },
  flak: {
    name: 'Flak Cannon', icon: 'flak', desc: 'Lobs shells that burst into a ring of shrapnel.',
    lv: [
      { n: 1, shards: 8, dmg: 10, burst: 30, r: 2.0, cd: 2.6, text: 'Fires 1 flak shell.' },
      { n: 1, shards: 12, dmg: 10, burst: 30, r: 2.0, cd: 2.4, text: '+4 shrapnel.' },
      { n: 1, shards: 12, dmg: 15, burst: 45, r: 2.3, cd: 2.2, text: '+50% damage.' },
      { n: 2, shards: 12, dmg: 15, burst: 45, r: 2.3, cd: 2.2, text: '+1 shell.' },
      { n: 2, shards: 16, dmg: 19, burst: 60, r: 2.6, cd: 1.9, text: '+4 shrapnel, +25% damage.' },
      { n: 4, shards: 18, dmg: 20, burst: 66, r: 2.8, cd: 1.8, text: 'Four shells at once.' },
    ],
    evo: { name: 'Flak Storm', needs: 'cdr' },
  },
  prism: {
    name: 'Prism Beam', icon: 'prism', desc: 'Sweeps a searing laser across the horde.',
    lv: [
      { beams: 1, dmg: 22, range: 8, arc: 1.6, dur: 0.9, cd: 3.4, text: 'Sweeps 1 laser.' },
      { beams: 1, dmg: 28, range: 9, arc: 1.9, dur: 1.0, cd: 3.2, text: '+30% damage, wider sweep.' },
      { beams: 2, dmg: 28, range: 9, arc: 1.9, dur: 1.0, cd: 3.2, text: 'A second beam sweeps behind you.' },
      { beams: 2, dmg: 36, range: 10, arc: 2.3, dur: 1.1, cd: 2.9, text: '+30% damage, longer beams.' },
      { beams: 2, dmg: 46, range: 11, arc: 2.6, dur: 1.2, cd: 2.5, text: '+25% damage, faster.' },
      { beams: 3, dmg: 50, range: 13, arc: 4.2, dur: 1.4, cd: 2.1, text: 'Three long beams sweep all around you.' },
    ],
    evo: { name: 'Death Ray', needs: 'pdmg' },
  },

  // ---- Black Market weapons: they only come from a deck card, and ride in their own slot ----
  mortar: {
    name: 'Mortar Team', icon: 'mortar', deck: true, desc: 'Shells rain down on the biggest crowds.',
    lv: [
      { n: 1, dmg: 70, r: 2.8, cd: 3.4, text: 'Fires 1 shell.' },
      { n: 1, dmg: 95, r: 3.0, cd: 3.2, text: '+35% damage, bigger blasts.' },
      { n: 2, dmg: 95, r: 3.0, cd: 3.2, text: '+1 shell.' },
      { n: 2, dmg: 125, r: 3.3, cd: 2.9, text: '+30% damage, faster.' },
      { n: 3, dmg: 150, r: 3.5, cd: 2.6, text: '+1 shell, +20% damage.' },
      { n: 7, dmg: 160, r: 3.4, cd: 2.3, walk: true, text: 'A barrage of 7 shells walks straight through the thickest crowd.' },
    ],
    evo: { name: 'Creeping Barrage', needs: 'area' },
  },
  sentry: {
    name: 'Sentry Drop', icon: 'turret', deck: true, desc: 'Drops an auto-sentry that guards the spot.',
    lv: [
      { n: 1, dmg: 12, rate: 5, dur: 7, cd: 10, text: 'Drops a sentry every 10s.' },
      { n: 1, dmg: 16, rate: 5.5, dur: 8, cd: 9.5, text: '+33% damage, lasts longer.' },
      { n: 1, dmg: 16, rate: 6.5, dur: 9, cd: 8, text: 'Fires faster, drops more often.' },
      { n: 1, dmg: 21, rate: 6.5, dur: 10, cd: 7.5, text: '+30% damage.' },
      { n: 2, dmg: 24, rate: 6.5, dur: 10, cd: 7, text: 'Drops 2 sentries.' },
      { n: 2, dmg: 28, rate: 7.5, dur: 12, cd: 6.5, rockets: 40, text: 'Sentries also fire homing rockets.' },
    ],
    evo: { name: 'Sentry Nest', needs: 'armor' },
  },
  knives: {
    name: 'Throwing Knives', icon: 'knife', deck: true, desc: 'Flings fans of knives that slice through zombies and crit often.',
    lv: [
      { n: 3, dmg: 11, cd: 1.1, pierce: 1, text: 'Throws 3 knives.' },
      { n: 4, dmg: 11, cd: 1.0, pierce: 1, text: '+1 knife.' },
      { n: 4, dmg: 16, cd: 1.0, pierce: 2, text: '+45% damage, knives pierce further.' },
      { n: 5, dmg: 16, cd: 0.85, pierce: 2, text: '+1 knife, faster.' },
      { n: 6, dmg: 21, cd: 0.75, pierce: 2, text: '+1 knife, +30% damage.' },
      { n: 6, dmg: 22, cd: 0.7, pierce: 3, ring: 14, text: 'Every throw also bursts 14 knives in a ring.' },
    ],
    evo: { name: 'Death Blossom', needs: 'crit' },
  },
  disc: {
    name: 'Ricochet Disc', icon: 'disc', deck: true, desc: 'A razor disc that bounces from zombie to zombie, harder each time.',
    lv: [
      { n: 1, dmg: 18, bounce: 3, cd: 1.6, text: 'Bounces 3 times.' },
      { n: 1, dmg: 22, bounce: 4, cd: 1.5, text: '+20% damage, +1 bounce.' },
      { n: 2, dmg: 22, bounce: 4, cd: 1.5, text: '+1 disc.' },
      { n: 2, dmg: 28, bounce: 5, cd: 1.3, text: '+25% damage, +1 bounce.' },
      { n: 3, dmg: 32, bounce: 5, cd: 1.2, text: '+1 disc, +15% damage.' },
      { n: 4, dmg: 32, bounce: 7, cd: 1.1, grow: 0.15, text: 'Four discs, 7 bounces, +15% damage on every bounce.' },
    ],
    evo: { name: 'Razor Storm', needs: 'multi' },
  },
  frost: {
    name: 'Cryo Cannon', icon: 'frost', deck: true, desc: 'Ice bolts chill zombies. Three hits freeze them solid.',
    lv: [
      { n: 1, dmg: 16, cd: 1.2, pierce: 1, freeze: 1.0, text: 'Fires 1 ice bolt.' },
      { n: 1, dmg: 22, cd: 1.1, pierce: 1, freeze: 1.0, text: '+40% damage.' },
      { n: 2, dmg: 22, cd: 1.1, pierce: 2, freeze: 1.2, text: '+1 bolt, pierces further.' },
      { n: 2, dmg: 28, cd: 0.95, pierce: 2, freeze: 1.3, text: '+25% damage, faster.' },
      { n: 3, dmg: 34, cd: 0.85, pierce: 3, freeze: 1.5, text: '+1 bolt, longer freeze.' },
      { n: 4, dmg: 44, cd: 0.8, pierce: 4, freeze: 1.8, shatter: true, text: '+1 bolt. Frozen zombies shatter into ice shards when they die.' },
    ],
    evo: { name: 'Absolute Zero', needs: 'cdr' },
  },
  thumper: {
    name: 'Thumper', icon: 'thumper', deck: true, desc: 'Pounds the ground, stunning and hurling back zombies around you.',
    lv: [
      { dmg: 40, r: 3.2, cd: 3.0, stun: 0.4, text: 'Slams every 3s.' },
      { dmg: 55, r: 3.4, cd: 2.8, stun: 0.4, text: '+35% damage.' },
      { dmg: 55, r: 3.8, cd: 2.5, stun: 0.6, text: 'Wider slams, longer stun, faster.' },
      { dmg: 75, r: 4.0, cd: 2.3, stun: 0.6, text: '+35% damage.' },
      { dmg: 95, r: 4.4, cd: 2.0, stun: 0.8, text: '+25% damage, widest slam.' },
      { dmg: 110, r: 4.6, cd: 1.9, stun: 1.0, quake: 2, text: 'Every slam sends 2 aftershocks rolling outward.' },
    ],
    evo: { name: 'Earthshaker', needs: 'hp' },
  },
  ball: {
    name: 'Ball Lightning', icon: 'ball', deck: true, desc: 'A crackling orb drifts into the horde, zapping everything near it.',
    lv: [
      { n: 1, dmg: 10, zaps: 2, r: 2.8, dur: 4, cd: 5.0, text: 'Releases 1 orb.' },
      { n: 1, dmg: 13, zaps: 3, r: 3.0, dur: 4.5, cd: 4.8, text: '+30% damage, +1 zap.' },
      { n: 1, dmg: 13, zaps: 4, r: 3.2, dur: 5, cd: 4.2, text: '+1 zap, lasts longer.' },
      { n: 2, dmg: 16, zaps: 4, r: 3.3, dur: 5, cd: 4.2, text: '+1 orb.' },
      { n: 2, dmg: 20, zaps: 5, r: 3.5, dur: 5.5, cd: 3.8, text: '+25% damage, +1 zap.' },
      { n: 3, dmg: 22, zaps: 6, r: 4.0, dur: 6, cd: 3.6, pull: true, text: 'Three orbs that drag zombies into the storm.' },
    ],
    evo: { name: 'Storm Front', needs: 'magnet' },
  },
  harpoon: {
    name: 'Harpoon Gun', icon: 'harpoon', deck: true, desc: 'Skewers the toughest zombie in range and pins everything in its path.',
    lv: [
      { n: 1, dmg: 60, cd: 2.6, pierce: 3, pin: 0.8, text: 'Fires 1 harpoon.' },
      { n: 1, dmg: 80, cd: 2.4, pierce: 3, pin: 0.8, text: '+35% damage.' },
      { n: 1, dmg: 80, cd: 2.1, pierce: 5, pin: 1.0, text: 'Pierces further, pins longer.' },
      { n: 2, dmg: 100, cd: 2.0, pierce: 5, pin: 1.0, text: '+1 harpoon, +25% damage.' },
      { n: 2, dmg: 125, cd: 1.8, pierce: 6, pin: 1.2, text: '+25% damage, faster.' },
      { n: 3, dmg: 140, cd: 1.6, pierce: 8, pin: 1.4, big: 3, text: 'Three harpoons that drag their catch and deal triple damage to elites and bosses.' },
    ],
    evo: { name: 'Leviathan', needs: 'critdmg' },
  },
  bio: {
    name: 'Bio Launcher', icon: 'bio', deck: true, desc: 'Lobs acid that pools on the ground and corrodes the zombies in it.',
    lv: [
      { n: 1, dps: 10, r: 2.0, dur: 4, cd: 3.2, corrode: 0.15, text: 'Zombies in the acid take +15% damage.' },
      { n: 1, dps: 14, r: 2.2, dur: 4.5, cd: 3.0, corrode: 0.15, text: '+40% damage, bigger pools.' },
      { n: 2, dps: 14, r: 2.2, dur: 4.5, cd: 3.0, corrode: 0.2, text: '+1 glob, stronger corrosion.' },
      { n: 2, dps: 19, r: 2.5, dur: 5, cd: 2.7, corrode: 0.2, text: '+35% damage, bigger pools.' },
      { n: 3, dps: 24, r: 2.7, dur: 5.5, cd: 2.5, corrode: 0.25, text: '+1 glob, +25% damage.' },
      { n: 4, dps: 30, r: 3.0, dur: 6, cd: 2.3, corrode: 0.3, slow: 0.35, poison: 8, text: 'Pools slow zombies and poison everything inside.' },
    ],
    evo: { name: 'Blight', needs: 'regen' },
  },
  locust: {
    name: 'Locust Swarm', icon: 'locust', deck: true, desc: 'Swarms hunt down zombies and strip them to the bone.',
    lv: [
      { n: 1, dps: 18, r: 1.5, dur: 6, cd: 7, text: 'Releases 1 swarm.' },
      { n: 1, dps: 24, r: 1.6, dur: 7, cd: 7, text: '+35% damage, lasts longer.' },
      { n: 2, dps: 24, r: 1.6, dur: 7, cd: 6.5, text: '+1 swarm.' },
      { n: 2, dps: 32, r: 1.8, dur: 8, cd: 6.5, text: '+35% damage, bigger swarms.' },
      { n: 3, dps: 40, r: 2.0, dur: 8, cd: 6, text: '+1 swarm, +25% damage.' },
      { n: 3, dps: 46, r: 2.1, dur: 9, cd: 5.5, split: 8, text: 'Every kill breeds a new swarm, up to 8.' },
    ],
    evo: { name: 'Plague of Locusts', needs: 'xp' },
  },
  machete: {
    name: 'Machete', icon: 'machete', deck: true, desc: 'Hacks at everything in front of you.',
    lv: [
      { dmg: 30, r: 2.6, arc: 2.2, cd: 1.0, text: 'Slashes every second.' },
      { dmg: 40, r: 2.7, arc: 2.2, cd: 0.95, text: '+33% damage.' },
      { dmg: 40, r: 3.0, arc: 2.6, cd: 0.85, text: 'Wider, longer slashes.' },
      { dmg: 55, r: 3.1, arc: 2.6, cd: 0.8, text: '+35% damage.' },
      { dmg: 70, r: 3.4, arc: 3.0, cd: 0.7, text: '+25% damage, faster.' },
      { dmg: 78, r: 3.8, arc: 6.3, cd: 0.65, spin: true, text: 'Spinning slashes cut all the way around you, twice.' },
    ],
    evo: { name: 'Whirlwind', needs: 'speed' },
  },
  leech: {
    name: 'Leech Beam', icon: 'leech', deck: true, desc: 'Blood beams latch onto zombies and drain them into you.',
    lv: [
      { beams: 1, dps: 26, range: 6, heal: 0.03, text: 'Drains 1 zombie.' },
      { beams: 1, dps: 34, range: 6.5, heal: 0.03, text: '+30% damage.' },
      { beams: 2, dps: 34, range: 6.5, heal: 0.035, text: '+1 beam.' },
      { beams: 2, dps: 44, range: 7, heal: 0.035, text: '+30% damage, longer reach.' },
      { beams: 3, dps: 54, range: 7.5, heal: 0.04, text: '+1 beam, +20% damage.' },
      { beams: 3, dps: 62, range: 8, heal: 0.05, chain: 2, text: 'Every beam forks into 2 more zombies.' },
    ],
    evo: { name: 'Soul Siphon', needs: 'vamp' },
  },
};
// weapon slots for regular weapons; Black Market (deck) weapons do not use them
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
    { id: 's5', name: 'Veteran', icon: 'star', cost: [900], desc: () => 'Start every run with an extra pick and +1 reroll', apply: (p) => { p.veteran = true; } },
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

// Special cards (the Black Market and the deck) live in specials.js.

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
  const extra = r.gearExtra || 0;  // bounties
  const base = waves + bosses + kills + record + bonus + extra;
  const map = Math.round(base * ((r.gearMul || 1) - 1));  // hard maps pay more (Whiteout x1.75)
  return { waves, bosses, kills, record, bonus, extra, map, total: base + map };
}
