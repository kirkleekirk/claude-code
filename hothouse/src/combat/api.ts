import type { Vector3 } from 'three';
import type { Actor } from '@/characters/api';
import type { WeaponId } from '@/content/weapons';

/**
 * The combat contract (DESIGN §15.8–15.9). Combat is crisp, readable and stylized: hits stagger and
 * knock people down, nobody bleeds, and every attack aimed at the player is telegraphed. The
 * player, cops, gang members, guards, clerks and pedestrians are all `Combatant`s registered in one
 * `CombatWorld`, which resolves shots and swings and announces what happened as `CombatEvent`s for
 * audio, effects, the HUD and the street's perception (`ai/`).
 *
 * Dependency rule: `combat/` may import core, input, physics, render, characters, vehicles, world
 * and content. It never imports ai, sim, ui, game, save or audio; the game wires those up.
 */

/** Who a combatant fights for. Police never fight civilians; civilians never fight anyone. */
export type Faction = 'player' | 'crew' | 'police' | 'civilian' | 'guard' | 'vale' | 'mudflaps' | 'zenith';

export type CombatantId = string;

export type DamageKind = 'bullet' | 'pellet' | 'melee' | 'impact';

export interface DamageEvent {
  readonly amount: number;
  readonly kind: DamageKind;
  readonly weapon: WeaponId | null;
  readonly from: CombatantId | null;
  readonly fromFaction: Faction | null;
  /** World-space hit point and the shot's travel direction (unit length). */
  readonly point: Vector3;
  readonly dir: Vector3;
  /** Struck above the waist: a harder stagger. There are no instant kills. */
  readonly upper: boolean;
  /** Extra knockdown chance carried by the weapon (0–1). */
  readonly knockdown: number;
}

/**
 * ok → staggered (brief flinch) → ok, or → down (knocked out of the fight; gets up or is carried
 * off-screen later). `surrendered` and `cuffed` belong to arrests (police AI).
 */
export type CombatantState = 'ok' | 'staggered' | 'down' | 'surrendered' | 'cuffed';

/**
 * Anything that can be hurt. Hit tests use an upright capsule (feet at `position`), so no physics
 * body is needed for people; the static world, buildings and vehicles occlude through physics rays.
 */
export interface Combatant {
  readonly id: CombatantId;
  readonly faction: Faction;
  readonly position: Vector3;
  readonly height: number;
  readonly radius: number;
  health: number;
  readonly maxHealth: number;
  armor: number;
  state: CombatantState;
  /** The visible actor for hit reactions and the weapon socket; null when culled. */
  readonly actor: Actor | null;
  /** Apply a hit. The combatant picks its own reaction and may change `state`. */
  hit(e: DamageEvent): void;
}

export interface ShotResult {
  /** The first thing struck within range. */
  readonly hit: 'combatant' | 'world' | 'vehicle' | 'none';
  readonly target: Combatant | null;
  readonly point: Vector3;
  readonly normal: Vector3;
  readonly distance: number;
}

/** What the combat layer announces. Positions are copies the listener may keep. */
export type CombatEvent =
  | { type: 'shot'; by: CombatantId; faction: Faction; weapon: WeaponId; origin: Vector3; dir: Vector3; noise: number }
  | { type: 'hit'; target: CombatantId; faction: Faction; by: CombatantId | null; amount: number; point: Vector3; upper: boolean }
  | { type: 'down'; target: CombatantId; faction: Faction; by: CombatantId | null }
  | { type: 'swing'; by: CombatantId; weapon: WeaponId; at: Vector3 }
  | { type: 'reload'; by: CombatantId; weapon: WeaponId }
  | { type: 'dry'; by: CombatantId; weapon: WeaponId }
  | { type: 'impact'; point: Vector3; normal: Vector3; surface: 'world' | 'vehicle' };

/** The registry of combatants and the shot resolver. One per play session, owned by the game. */
export interface CombatWorld {
  add(c: Combatant): void;
  remove(id: CombatantId): void;
  get(id: CombatantId): Combatant | null;
  /** Combatants within `radius` of (x, z), written into `out` (cleared first). */
  near(x: number, z: number, radius: number, out: Combatant[]): Combatant[];
  /** First hit along a ray among the static world, vehicles and capsules, skipping `ignore`. */
  ray(origin: Vector3, dir: Vector3, range: number, ignore: CombatantId | null): ShotResult;
  /** Clear line of sight between two points (eye to eye), ignoring people. */
  sees(from: Vector3, to: Vector3): boolean;
  /**
   * Fire one trigger pull of `weapon` held by `by` along `dir`: spread (× `spreadScale`), pellets,
   * damage falloff, hits applied, events emitted. Ammo is the holder's business.
   */
  fire(by: Combatant, weapon: WeaponId, origin: Vector3, dir: Vector3, spreadScale: number): readonly ShotResult[];
  /** A melee swing: the best target in a short cone ahead of `by`, hit and returned. */
  swing(by: Combatant, weapon: WeaponId, dir: Vector3): Combatant | null;
  on(fn: (e: CombatEvent) => void): () => void;
  /** Fixed step: stagger and down timers, out-of-combat regeneration. */
  fixed(dt: number): void;
}

/** What a holder carries: the player, or an armed NPC. */
export interface Loadout {
  /** Owned weapons in wheel order; `fists` is always first. */
  readonly weapons: WeaponId[];
  current: WeaponId;
  /** Rounds in each weapon's magazine and spare rounds. */
  readonly mag: Partial<Record<WeaponId, number>>;
  readonly reserve: Partial<Record<WeaponId, number>>;
}

/** The player's armed state, published every frame for the HUD. */
export interface PlayerCombatView {
  readonly drawn: boolean;
  readonly aiming: boolean;
  readonly weapon: WeaponId;
  readonly mag: number;
  readonly reserve: number;
  /** Reload progress 0–1; 0 when not reloading. */
  readonly reloading: number;
  /** 0–1 of max. */
  readonly health: number;
  readonly armor: number;
  /** Seconds since the last hit marker, and whether that hit put someone down. */
  readonly hitMarker: number;
  readonly hitMarkerDown: boolean;
  /** Screen bearings (radians, 0 = up, clockwise) of damage taken in the last two seconds. */
  readonly damageFrom: readonly number[];
  /** Crosshair bloom 0–1. */
  readonly spread: number;
}
