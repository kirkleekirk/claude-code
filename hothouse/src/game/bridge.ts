import type { ReadonlySignal } from '@preact/signals-core';
import type { PlaceId } from '@/content/places';
import type { Vec2 } from '@/core/types';
import type { Sim } from '@/sim';
import type { RoutePoint } from '@/world/roads/router';
import type { MapData } from './mapData';

/** The player as the maps show them. */
export interface PlayerPose {
  x: number;
  z: number;
  /** Facing (radians, 0 faces −Z / north). */
  yaw: number;
  inVehicle: boolean;
}

/** A patrol car as the maps show it: where it is, where it looks and how curious it is. */
export interface PatrolMark {
  x: number;
  z: number;
  yaw: number;
  /** 0–1 interest in the player (the cone warms from blue to red). */
  interest: number;
  /** Sight range (m) and half-angle of the view cone (radians). */
  range: number;
  fov: number;
}

/** The active GPS route. */
export interface RouteView {
  readonly target: PlaceId | Vec2;
  /** Display name of the destination. */
  readonly label: string;
  readonly points: readonly RoutePoint[];
  /** Per point: offset to the inner travel lane, right of the direction of travel (m). */
  readonly lanes: readonly number[];
  /** Metres remaining along the route. */
  readonly remaining: number;
}

/**
 * What the interface's game apps (Messages, Map, Empire, Notebook, Contacts, Shop…) read from the
 * running game. Signals update while playing; in menus `sim` and `player` are null.
 * Menu-style actions (buy, upgrade, accept a text, name the brand) go straight to `sim.cmd`;
 * world actions go through `GameActions` (`setWaypoint`, `fastTravel`…).
 */
export interface GameBridge {
  readonly sim: ReadonlySignal<Sim | null>;
  /** Available once the city is built (from the loading screen on). */
  readonly map: ReadonlySignal<MapData | null>;
  /** About ten updates a second during play. */
  readonly player: ReadonlySignal<PlayerPose | null>;
  readonly route: ReadonlySignal<RouteView | null>;
  /** Patrol cars on the road (about five updates a second). */
  readonly police: ReadonlySignal<readonly PatrolMark[]>;
}
