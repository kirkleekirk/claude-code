/**
 * Weapons of the come-up (DESIGN §15.9). One table serves both sides: the sim reads price, ammo
 * price and unlock rank; the combat runtime reads the handling numbers. Everything is stylized:
 * hits stagger and knock people down, nothing bleeds.
 */

export const WEAPON_IDS = ['fists', 'slugger', 'ofelias38', 'palmNine', 'buzzsaw', 'gulfPump', 'marshCarbine'] as const;
export type WeaponId = (typeof WEAPON_IDS)[number];

export type WeaponClass = 'unarmed' | 'melee' | 'revolver' | 'pistol' | 'smg' | 'shotgun' | 'rifle';

/** Which hand pose and holster a weapon uses. */
export type WeaponHold = 'none' | 'oneHand' | 'twoHand' | 'swing';

export interface WeaponDef {
  readonly id: WeaponId;
  readonly name: string;
  readonly cls: WeaponClass;
  readonly hold: WeaponHold;
  /** Damage per bullet, pellet or swing (a person has 100 health). */
  readonly damage: number;
  /** Bullets per trigger pull (shotgun pellets). */
  readonly pellets: number;
  /** Shots per minute at the fastest the weapon allows. */
  readonly rpm: number;
  /** Holds the trigger to keep firing. */
  readonly auto: boolean;
  /** Rounds per magazine (0 for melee). */
  readonly mag: number;
  /** Seconds to reload a full magazine. */
  readonly reload: number;
  /** Cone half-angle in radians when aimed and still; doubles hip-fire, grows while moving. */
  readonly spread: number;
  /** Camera kick per shot in radians (pitch), recovered over ~0.25 s. */
  readonly recoil: number;
  /** Effective range in metres: damage falls to 40 % by twice this. Melee reach for melee. */
  readonly range: number;
  /** How far the shot is heard (m); quieter weapons draw fewer witnesses. */
  readonly noise: number;
  /** Chance a hit knocks the target down outright (stagger otherwise). */
  readonly knockdown: number;
  /** Shop price (dirty or clean) and price per magazine of ammo. */
  readonly price: number;
  readonly ammoPrice: number;
  /** Empire rank at which Juno sells it (0: story-given). */
  readonly rank: number;
  readonly line: string;
}

export const WEAPONS: Readonly<Record<WeaponId, WeaponDef>> = {
  fists: {
    id: 'fists', name: 'Fists', cls: 'unarmed', hold: 'none', damage: 18, pellets: 1, rpm: 110, auto: false, mag: 0, reload: 0,
    spread: 0, recoil: 0, range: 1.3, noise: 6, knockdown: 0.12, price: 0, ammoPrice: 0, rank: 0,
    line: 'Free, honest and a little embarrassing.',
  },
  slugger: {
    id: 'slugger', name: 'Slugger', cls: 'melee', hold: 'swing', damage: 38, pellets: 1, rpm: 70, auto: false, mag: 0, reload: 0,
    spread: 0, recoil: 0, range: 1.9, noise: 8, knockdown: 0.45, price: 180, ammoPrice: 0, rank: 2,
    line: 'A souvenir bat from a minor-league team that folded in a hurricane.',
  },
  ofelias38: {
    id: 'ofelias38', name: 'Ofelia’s .38', cls: 'revolver', hold: 'oneHand', damage: 46, pellets: 1, rpm: 120, auto: false, mag: 6, reload: 2.1,
    spread: 0.012, recoil: 0.05, range: 32, noise: 95, knockdown: 0.25, price: 0, ammoPrice: 40, rank: 0,
    line: 'Found wrapped in a bait-freezer towel with a note: “For emergencies. Not for showing off.”',
  },
  palmNine: {
    id: 'palmNine', name: 'Palm Nine', cls: 'pistol', hold: 'oneHand', damage: 30, pellets: 1, rpm: 300, auto: false, mag: 15, reload: 1.4,
    spread: 0.016, recoil: 0.03, range: 30, noise: 85, knockdown: 0.1, price: 650, ammoPrice: 30, rank: 2,
    line: 'Reliable, forgettable, sold with a free popsicle.',
  },
  buzzsaw: {
    id: 'buzzsaw', name: 'Buzzsaw', cls: 'smg', hold: 'twoHand', damage: 19, pellets: 1, rpm: 780, auto: true, mag: 30, reload: 1.9,
    spread: 0.032, recoil: 0.02, range: 22, noise: 90, knockdown: 0.05, price: 2400, ammoPrice: 70, rank: 4,
    line: 'Empties a magazine faster than a tourist empties a minibar.',
  },
  gulfPump: {
    id: 'gulfPump', name: 'Gulf Pump', cls: 'shotgun', hold: 'twoHand', damage: 14, pellets: 8, rpm: 70, auto: false, mag: 6, reload: 2.6,
    spread: 0.07, recoil: 0.11, range: 11, noise: 110, knockdown: 0.55, price: 1800, ammoPrice: 60, rank: 3,
    line: 'Pelican hunters swear by it. Pelicans swear at it.',
  },
  marshCarbine: {
    id: 'marshCarbine', name: 'Marsh Carbine', cls: 'rifle', hold: 'twoHand', damage: 34, pellets: 1, rpm: 600, auto: true, mag: 30, reload: 2.2,
    spread: 0.009, recoil: 0.035, range: 60, noise: 120, knockdown: 0.18, price: 5200, ammoPrice: 110, rank: 6,
    line: 'Built for gators that file complaints. Accurate past the end of the boardwalk.',
  },
};

/** Body armor from Juno: absorbs this share of bullet damage until it runs out. */
export const ARMOR = { points: 100, absorb: 0.65, price: 900, rank: 2 } as const;
