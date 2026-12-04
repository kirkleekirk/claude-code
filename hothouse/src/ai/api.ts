import type { Vector3 } from 'three';
import type { CombatantId, Faction } from '@/combat/api';

/**
 * The reactive street (DESIGN §15.8): what people notice, how crimes become Street Heat, and how
 * the police answer. Pedestrians, witnesses, clerks, cops and gang members live here as agents;
 * they move through the world, react to `Stimulus`es and fight through `combat/`.
 *
 * Dependency rule: `ai/` may import core, input, physics, render, characters, vehicles, world,
 * content and combat. It never imports sim, ui, game, save or audio; the game wires those up
 * (crimes to the sim's Notoriety, events to audio and the HUD).
 */

/** Something the street can notice. */
export type StimulusKind =
  | 'gunshot' | 'brandish' | 'assault' | 'robbery' | 'carTheft' | 'breakIn' | 'down' | 'siren' | 'crash';

export interface Stimulus {
  readonly kind: StimulusKind;
  readonly at: Vector3;
  /** Heard within this radius (m) without line of sight; 0 means sight only. */
  readonly radius: number;
  readonly by: CombatantId | null;
  readonly byFaction: Faction | null;
  /** 0–1: how alarming. Drives the choice between watching, fleeing, cowering and calling. */
  readonly severity: number;
}

/** Crimes the law cares about: each raises Street Heat and, when the player is unmasked, Notoriety. */
export type CrimeKind =
  | 'brandish' | 'shots' | 'assault' | 'robbery' | 'carTheft' | 'breakIn' | 'assaultOfficer' | 'resistArrest' | 'evade';

export interface CrimeReport {
  readonly kind: CrimeKind;
  readonly at: { readonly x: number; readonly z: number };
  /** A cop saw it (immediate), a civilian phoned it in (after the call), or a camera caught it. */
  readonly via: 'police' | 'civilian' | 'camera';
  /** The player wore a mask: no identification, so no Notoriety (DESIGN A20). */
  readonly masked: boolean;
}

export type HeatLevel = 0 | 1 | 2 | 3 | 4 | 5;

/**
 * Street Heat at runtime (DESIGN §8): 1 a patrol takes interest · 2 pursuit units · 3 roadblocks
 * and spike strips · 4 helicopter · 5 SWAT. Losing line of sight starts a search around the last
 * known position; the circle shrinks and, if the player stays out of it, the heat is escaped.
 */
export interface StreetHeat {
  readonly level: HeatLevel;
  /** Police currently have eyes on the player. */
  readonly seen: boolean;
  /** Where they last saw the player, and the search radius (m) while unseen. */
  readonly lastKnown: { readonly x: number; readonly z: number } | null;
  readonly searchRadius: number;
  /** 0–1 progress toward escaping while unseen. */
  readonly escape: number;
  report(c: CrimeReport): void;
  /** Missions and the debug harness. */
  set(level: HeatLevel): void;
  clear(): void;
  on(fn: (e: HeatEvent) => void): () => void;
}

export type HeatEvent =
  | { type: 'level'; level: HeatLevel; prev: HeatLevel }
  | { type: 'crime'; report: CrimeReport }
  | { type: 'spotted' }
  | { type: 'lost' }
  | { type: 'escaped'; level: HeatLevel }
  | { type: 'busted' };

/** What a civilian is doing about trouble (HUD icons over heads, QA). */
export type Reaction = 'calm' | 'curious' | 'flee' | 'cower' | 'calling' | 'filming' | 'handsUp' | 'fight';

/** A person the street simulates, for the minimap, the HUD and QA. */
export interface AgentView {
  readonly id: string;
  readonly role: 'pedestrian' | 'clerk' | 'officer' | 'gang' | 'guard';
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly reaction: Reaction;
  /** 0–1 progress of a 911 call in flight (calling only). */
  readonly call: number;
}

/** A police unit for the minimap and QA. */
export interface UnitView {
  readonly id: string;
  readonly kind: 'patrol' | 'pursuit' | 'foot' | 'roadblock' | 'heli' | 'swat';
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  /** Behaviour state, e.g. `respond`, `pursue`, `arrest`, `cover`, `flank`, `search`, `return`. */
  readonly state: string;
}
