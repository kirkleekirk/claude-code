import { Vector3 } from 'three';
import type { EngineFrame, EngineVoice } from '@/audio/api';
import type { Actor, CharacterFactory } from '@/characters/api';
import { appearanceFromSeed, OUTFITS, type Appearance } from '@/content/appearance';
import { clamp, smoothstep } from '@/core/math';
import { Query } from '@/physics';
import type { Vehicle } from '@/vehicles/Vehicle';
import type { GameContext } from '../Game';
import { seatLocal, type PlayStage } from '../PlayStage';
import { Driver, type Obstacle, type PathPoint } from '../traffic/Driver';

/** A patrol sees this far ahead (m) inside this half-angle (radians), and all round inside AWARE. */
export const PATROL_SIGHT = 38;
export const PATROL_FOV = 1.1;
export const PATROL_AWARE = 9;
/** Curiosity never reaches a full ray from looking alone: only a witnessed crime does. */
const LOOK_CAP = 0.92;
/** Driving this fast in a patrol's sight makes them curious (m/s, about 50 mph). */
const RECKLESS = 22;
/** Patrols that are done and this far from the player are taken off the road (m). */
const CLEAR = 70;

export interface PatrolOptions {
  /** Lane path to drive (see `lanePath`). */
  readonly path: readonly PathPoint[];
  /** Cruising speed (m/s). */
  readonly speed: number;
  /** A teaching patrol: it looks, but nothing it sees raises heat. */
  readonly lenient?: boolean;
}

/** A patrol car as the maps show it. */
export interface PatrolPose {
  x: number;
  z: number;
  yaw: number;
  /** 0–1 how interested it is in the player. */
  interest: number;
}

export type PatrolEvent = 'noticed' | 'calm' | 'gone';

export interface Patrol {
  readonly id: number;
  readonly vehicle: Vehicle;
  readonly driver: Driver;
  readonly lenient: boolean;
  /** 0–1: how interested this car is in the player. 1 is a full ray of heat ("curious"). */
  interest: number;
  /** Has eyes on the player this frame. */
  sees: boolean;
}

interface Entry extends Patrol {
  readonly officer: Actor | null;
  readonly engine: EngineVoice;
  readonly cruise: number;
  /** Seconds left slowed down to look the player over, and of the lightbar flashing. */
  look: number;
  flash: number;
  /** Interest peaked above the notice line since it was last calm. */
  alerted: boolean;
  /** Seconds since the player was last in its sight. */
  unseen: number;
}

/** A uniformed officer: navy shirt, short hair, aviators, from a seed. */
export function officerLook(seed: string): Appearance {
  const base = appearanceFromSeed(seed);
  const navy = OUTFITS.findIndex((o) => o.top === 'buttonDown' && o.colors[0] === '#1F2937');
  const shirt = navy >= 0 ? navy : OUTFITS.findIndex((o) => o.top === 'buttonDown');
  return { ...base, outfit: Math.max(0, shirt), hair: base.hair % 3, glasses: 1, jewelry: 0, phone: false, bag: 0 };
}

const _head = new Vector3();
const _seat = new Vector3();

/**
 * Patrol cars: a Corsair Marshal with an officer at the wheel, driving a lane path. Each one looks
 * ahead through a cone (and all round at close range) with line of sight, and grows curious about
 * a player it sees speeding or dealing: it slows to look, flashes its lights once and radios in.
 * Curiosity fills the first ray of the heat dial and cools once the player is out of sight or
 * plainly boring; a witnessed handoff fills the ray outright.
 */
export class Patrols {
  private readonly list: Entry[] = [];
  private nextId = 1;
  private readonly obstacles: Obstacle[] = [];
  private readonly frame: EngineFrame = { rpm: 800, throttle: 0, load: 0, speed: 0, slip: 0, surface: 'asphalt', interior: false, x: 0, y: 0, z: 0 };
  /** The player is in a handoff right now (dealing in sight is what patrols care about most). */
  dealing: () => boolean = () => false;
  onEvent: ((e: PatrolEvent, p: Patrol) => void) | null = null;

  constructor(private readonly ctx: GameContext, private readonly play: PlayStage, private readonly characters: CharacterFactory | null) {}

  get all(): readonly Patrol[] {
    return this.list;
  }

  /** The most interested patrol's interest, 0–1: the heat dial's first ray. */
  get curiosity(): number {
    let c = 0;
    for (const p of this.list) c = Math.max(c, p.interest);
    return c;
  }

  spawn(opts: PatrolOptions): Patrol | null {
    const path = opts.path;
    if (path.length < 2) return null;
    const [x0, z0] = path[0]!, [x1, z1] = path[1]!;
    const yaw = Math.atan2(-(x1 - x0), -(z1 - z0));
    const holder: { entry: Entry | null } = { entry: null };
    const vehicle = this.play.addDriven('marshal', x0, z0, yaw, (dt) => {
      const e = holder.entry;
      if (e) e.driver.fixed(dt, this.obstaclesFor(e));
    });
    const officer = this.characters?.create(officerLook(`officer-${this.nextId}`), { name: `npc-officer-${this.nextId}`, castShadow: false }) ?? null;
    if (officer) {
      officer.posture = 'drive';
      vehicle.group.add(officer.root);
      officer.root.position.copy(seatLocal(vehicle.def, -1, _seat));
    }
    const engine = this.ctx.audio.engine(vehicle.def.engine);
    engine.setPriority(false);
    const entry: Entry = {
      id: this.nextId++, vehicle, driver: new Driver(vehicle, path, opts.speed), lenient: !!opts.lenient,
      interest: 0, sees: false, officer, engine, cruise: opts.speed, look: 0, flash: 0, alerted: false, unseen: 0,
    };
    holder.entry = entry;
    this.list.push(entry);
    return entry;
  }

  /** Is (x, y, z) in any patrol's sight right now? Lenient patrols do not count as witnesses. */
  witnesses(x: number, y: number, z: number): Patrol | null {
    for (const p of this.list) if (!p.lenient && this.canSee(p.vehicle, x, y, z)) return p;
    return null;
  }

  /** Make a patrol take an interest: slow down, flash once, radio it in. */
  notice(p: Patrol, interest: number, cap = LOOK_CAP): void {
    const e = p as Entry;
    const was = e.interest;
    e.interest = Math.max(e.interest, Math.min(cap, interest));
    e.look = Math.max(e.look, 4.5);
    if (was < 0.3 && e.interest >= 0.3) this.alert(e);
  }

  update(dt: number, camera: Vector3): void {
    const play = this.play;
    const inCar = play.mode === 'vehicle' && play.vehicle;
    const target = inCar ? play.vehicle!.position : play.player.position;
    const speed = inCar ? Math.abs(play.vehicle!.speed) : 0;
    for (const e of [...this.list]) {
      const v = e.vehicle;
      const pos = v.position;
      e.sees = this.canSee(v, target.x, target.y, target.z);
      e.unseen = e.sees ? 0 : e.unseen + dt;
      // Interest: rises with reckless driving or a deal in sight, cools when the player is boring.
      let rate = e.sees ? -0.06 : -0.16;
      if (e.sees && !e.lenient) {
        if (speed > RECKLESS) rate = 0.32 * smoothstep(RECKLESS, RECKLESS + 10, speed) + 0.1;
        if (this.dealing()) rate = 0.6;
      }
      const was = e.interest;
      if (e.look > 0 && rate < 0) rate *= 0.35;
      e.interest = clamp(e.interest + rate * dt, 0, Math.max(LOOK_CAP, e.interest));
      if (was < 0.3 && e.interest >= 0.3) this.alert(e);
      if (e.alerted && e.interest <= 0.001) {
        e.alerted = false;
        this.onEvent?.('calm', e);
      }
      e.look = Math.max(0, e.look - dt);
      e.driver.cruise = e.look > 0 ? Math.min(e.cruise, 3.2) : e.cruise;
      e.flash = Math.max(0, e.flash - dt);
      v.uLights.value.z = e.flash > 0 ? 1 : 0;
      // Engine voice.
      const f = this.frame;
      f.rpm = v.rpm;
      f.throttle = v.controls.throttle;
      f.load = clamp(v.controls.throttle * (1 - Math.abs(v.speed) / v.def.handling.topSpeed), 0, 1);
      f.speed = Math.abs(v.speed);
      f.slip = v.slip;
      f.x = pos.x;
      f.y = pos.y;
      f.z = pos.z;
      e.engine.update(f);
      // The officer: hands on the wheel, eyes on the player once interested.
      const o = e.officer;
      const camDist = camera.distanceTo(pos);
      if (o) {
        o.steer = v.controls.steer * 0.45;
        o.lookAt(e.interest > 0.15 && camDist < 40 ? _head.copy(target).setY(target.y + 1.4) : null);
        if (camDist < 60) o.update(dt, camDist);
      }
      if (e.driver.done && pos.distanceTo(target) > CLEAR) this.remove(e);
    }
  }

  private alert(e: Entry): void {
    e.alerted = true;
    e.flash = 0.9;
    const p = e.vehicle.position;
    this.ctx.audio.sfx('sirenChirp', { x: p.x, y: p.y + 1.5, z: p.z });
    this.ctx.audio.sfx('radioSquelch', { x: p.x, y: p.y + 1.2, z: p.z, volume: 0.7 });
    this.onEvent?.('noticed', e);
  }

  private canSee(v: Vehicle, x: number, y: number, z: number): boolean {
    const pos = v.position;
    const dx = x - pos.x, dz = z - pos.z;
    const d = Math.hypot(dx, dz);
    if (d > PATROL_SIGHT) return false;
    if (d > PATROL_AWARE) {
      const yaw = v.yaw;
      const ahead = (dx * -Math.sin(yaw) + dz * -Math.cos(yaw)) / d;
      if (ahead < Math.cos(PATROL_FOV)) return false;
    }
    return this.ctx.physics.lineOfSight(pos.x, pos.y + 1.7, pos.z, x, y + 1.3, z, Query.camera);
  }

  /** The player and the other patrols, for the driver's lane check (no allocation per step). */
  private obstaclesFor(self: Entry): Obstacle[] {
    const out = this.obstacles;
    let n = 0;
    const put = (x: number, z: number, radius: number): void => {
      const o = out[n] ?? (out[n] = { x: 0, z: 0, radius: 0 });
      o.x = x;
      o.z = z;
      o.radius = radius;
      n++;
    };
    const play = this.play;
    if (play.mode === 'vehicle' && play.vehicle) put(play.vehicle.position.x, play.vehicle.position.z, 2.2);
    else put(play.player.position.x, play.player.position.z, 0.6);
    for (const p of this.list) if (p !== self) put(p.vehicle.position.x, p.vehicle.position.z, 2.4);
    out.length = n;
    return out;
  }

  remove(p: Patrol): void {
    const i = this.list.indexOf(p as Entry);
    if (i < 0) return;
    const e = this.list[i]!;
    this.list.splice(i, 1);
    e.engine.dispose();
    if (e.officer) {
      e.officer.root.removeFromParent();
      e.officer.dispose();
    }
    this.play.removeDriven(e.vehicle);
    this.onEvent?.('gone', e);
  }

  /** For the minimap. */
  poses(): PatrolPose[] {
    return this.list.map((p) => ({ x: p.vehicle.position.x, z: p.vehicle.position.z, yaw: p.vehicle.yaw, interest: p.interest }));
  }

  debugState(): Array<{ id: number; at: number[]; speed: number; progress: number; length: number; interest: number; sees: boolean; done: boolean }> {
    return this.list.map((p) => ({
      id: p.id, at: p.vehicle.position.toArray().map((n) => Math.round(n * 10) / 10), speed: Math.round(p.vehicle.speed * 10) / 10,
      progress: Math.round(p.driver.progress), length: Math.round(p.driver.length), interest: Math.round(p.interest * 100) / 100, sees: p.sees, done: p.driver.done,
    }));
  }

  dispose(): void {
    this.onEvent = null;
    for (const p of [...this.list]) this.remove(p);
  }
}
