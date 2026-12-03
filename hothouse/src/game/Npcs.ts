import { Vector3 } from 'three';
import type { Actor, CharacterFactory } from '@/characters/api';
import type { Appearance } from '@/content/appearance';
import { damp, wrapAngle } from '@/core/math';
import type { PhysicsWorld } from '@/physics/PhysicsWorld';

/** Beyond this camera distance an NPC is hidden and its animation skipped (m). */
const CULL = 70;
const TURN_RATE = 7;
const ARRIVE = 0.25;

/** One person the game placed in the world: a shop clerk, a customer at a meetup. */
export interface Npc {
  readonly id: string;
  readonly actor: Actor;
  readonly pos: Vector3;
  yaw: number;
  /** While standing, turn to face this point (null keeps the yaw). */
  face: Vector3 | null;
  /** Head and eyes follow this point when near (null looks ahead). */
  look: Vector3 | null;
}

interface Walk {
  x: number;
  z: number;
  speed: number;
  then: (() => void) | null;
}

interface Entry {
  npc: Npc;
  walk: Walk | null;
  speed: number;
  turn: number;
  looking: boolean;
}

const _v = new Vector3();

/**
 * The game's scripted people. Each NPC stands where it was put, walks straight to a point when
 * asked (following the ground, stairs and ramps), turns to face what it should and is culled when
 * far from the camera. Crowds and traffic belong to the city systems; this is for the few people
 * a scene needs.
 */
export class Npcs {
  private readonly list = new Map<string, Entry>();

  constructor(private readonly scene: { add(o: Actor['root']): void }, private readonly physics: PhysicsWorld, private readonly characters: CharacterFactory | null) {}

  get count(): number {
    return this.list.size;
  }

  get(id: string): Npc | null {
    return this.list.get(id)?.npc ?? null;
  }

  /** Put a person in the world; replaces any NPC with the same id. Null without characters. */
  spawn(id: string, appearance: Appearance, x: number, y: number, z: number, yaw: number): Npc | null {
    if (!this.characters) return null;
    this.remove(id);
    const actor = this.characters.create(appearance, { name: `npc-${id}`, castShadow: true });
    const npc: Npc = { id, actor, pos: new Vector3(x, y, z), yaw, face: null, look: null };
    actor.root.position.copy(npc.pos);
    actor.root.rotation.set(0, yaw, 0);
    this.scene.add(actor.root);
    this.list.set(id, { npc, walk: null, speed: 0, turn: 0, looking: false });
    return npc;
  }

  remove(id: string): void {
    const e = this.list.get(id);
    if (!e) return;
    e.npc.actor.root.removeFromParent();
    e.npc.actor.dispose();
    this.list.delete(id);
  }

  /** Walk straight to (x, z); `then` runs on arrival. */
  walkTo(id: string, x: number, z: number, speed = 1.4, then: (() => void) | null = null): void {
    const e = this.list.get(id);
    if (e) e.walk = { x, z, speed, then };
  }

  isWalking(id: string): boolean {
    return !!this.list.get(id)?.walk;
  }

  update(dt: number, camera: Vector3): void {
    for (const e of [...this.list.values()]) this.step(e, dt, camera);
  }

  private step(e: Entry, dt: number, camera: Vector3): void {
    const { npc, walk } = e;
    const a = npc.actor;
    let wantSpeed = 0;
    let goalYaw = npc.yaw;
    if (walk) {
      const dx = walk.x - npc.pos.x, dz = walk.z - npc.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < ARRIVE) {
        e.walk = null;
        walk.then?.();
      } else {
        goalYaw = Math.atan2(-dx, -dz);
        // Ease into the stop over the last metre.
        wantSpeed = walk.speed * Math.min(1, d / 0.8 + 0.25);
      }
    } else if (npc.face) {
      const dx = npc.face.x - npc.pos.x, dz = npc.face.z - npc.pos.z;
      if (dx * dx + dz * dz > 0.04) goalYaw = Math.atan2(-dx, -dz);
    }
    const dyaw = wrapAngle(goalYaw - npc.yaw);
    const turn = Math.max(-TURN_RATE * dt, Math.min(TURN_RATE * dt, dyaw));
    npc.yaw = wrapAngle(npc.yaw + turn);
    e.turn = dt > 0 ? turn / dt : 0;
    e.speed = damp(e.speed, wantSpeed, 8, dt);
    if (e.speed > 0.01 && walk) {
      // Walk along the facing, and only once roughly facing the goal.
      const k = Math.max(0, Math.cos(dyaw));
      npc.pos.x -= Math.sin(npc.yaw) * e.speed * k * dt;
      npc.pos.z -= Math.cos(npc.yaw) * e.speed * k * dt;
      npc.pos.y = this.physics.groundHeight(npc.pos.x, npc.pos.z, npc.pos.y + 0.6, npc.pos.y);
    }
    const dist = _v.copy(npc.pos).distanceTo(camera);
    const visible = dist < CULL;
    a.root.visible = visible;
    a.root.position.copy(npc.pos);
    a.root.rotation.set(0, npc.yaw, 0);
    const l = a.loco;
    l.speed = e.speed;
    l.turnRate = e.turn;
    l.moveAngle = 0;
    l.grounded = true;
    l.vy = 0;
    l.crouch = 0;
    const wantLook = !!npc.look && dist < 25;
    if (wantLook) a.lookAt(npc.look);
    else if (e.looking) a.lookAt(null);
    e.looking = wantLook;
    if (visible) a.update(dt, dist);
  }

  dispose(): void {
    for (const id of [...this.list.keys()]) this.remove(id);
  }
}
