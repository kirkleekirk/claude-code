// The arenas. Crossroads is the original rainy city. Whiteout is the hard map: a snowed-in
// outpost in a blizzard where the undead are tougher, hit harder, come in bigger waves with more
// elites, and their blows chill you. In return every run there pays far more gears and levels
// come quicker.
//
// hp / dmg / spd: zombie and boss stats. count: zombies per wave (and the spawn cap).
// elite: elite chance multiplier; eliteFrom: the first wave elites appear.
// gears: payout multiplier. xp: experience multiplier. chill: seconds a zombie hit slows you.
export const MAPS = [
  {
    id: 'city', name: 'CROSSROADS', sub: 'A ruined crossroads in the rain',
    hp: 1, dmg: 1, spd: 1, count: 1, elite: 1, eliteFrom: 5, gears: 1, xp: 1, chill: 0,
  },
  {
    id: 'frost', name: 'WHITEOUT', sub: 'A frozen outpost in a blizzard', hard: true,
    hp: 1.5, dmg: 1.35, spd: 1.08, count: 1.2, elite: 2, eliteFrom: 3, gears: 1.75, xp: 1.4, chill: 1.3,
  },
];
export const MAP = Object.fromEntries(MAPS.map((m) => [m.id, m]));
export const mapOf = (id) => MAP[id] || MAPS[0];

// Records are kept per map. The city uses the save's original fields (best, heroBest, heroRec);
// every other map has the same fields under save.maps[id].
export function mapRec(save, id) {
  if (id === 'city' || !MAP[id]) return save;
  if (!save.maps) save.maps = {};
  return save.maps[id] || (save.maps[id] = { best: { wave: 0, kills: 0, time: 0, level: 0 }, heroBest: {}, heroRec: {} });
}
