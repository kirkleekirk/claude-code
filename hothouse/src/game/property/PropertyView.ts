import { Group, Mesh, Quaternion, Vector3, type BufferGeometry, type Material } from 'three';
import type { PlaceableId, PropertyId } from '@/content/ids';
import { PLACEABLES } from '@/content/placeables';
import { STRAINS } from '@/content/strains';
import { damp } from '@/core/math';
import { log } from '@/core/log';
import { RAPIER, type PhysicsWorld } from '@/physics';
import type { MaterialKit } from '@/render/materials/MaterialKit';
import { LAYER_REFLECTED } from '@/render/layers';
import type { PlantId, PlantState, PotId, Sim } from '@/sim';
import type { Interactable, Interactions } from '../Interactions';
import { hasModel, placeableModel, type PlaceableModel } from './placeableMesh';
import { plantGeometry, stageFor, type PlantStage } from './plantMesh';

/** Where a property's Build Mode grid sits in the world. */
export interface GridFrame {
  /** World position of cell (0, 0)'s corner and the floor height. */
  x0: number;
  z0: number;
  y: number;
  /** Rotation of grid space into the world (grid x maps to (cos, −sin) of this yaw). */
  yaw: number;
  w: number;
  h: number;
}

/** What the game does when the player acts on the property. */
export interface PropertyHooks {
  harvest(plant: PlantId): void;
  plantPot(pot: PotId): void;
  /** Tend one plant during a sweep; returns true if anything was done. */
  tend(plant: PlantId): boolean;
  workbench(): void;
  shelf(): void;
}

interface Placed {
  item: PlaceableId;
  key: string;
  root: Group;
  model: PlaceableModel;
  spinner: Mesh | null;
  collider: RAPIER.Collider | null;
  potWorld: Vector3[];
}

interface PlantVisual {
  mesh: Mesh;
  stage: PlantStage;
  strain: string;
  /** Spring for perk/droop: 1 upright, lower when thirsty. */
  perk: number;
  perkV: number;
  bob: number;
}

const _v = new Vector3();
const _q = new Quaternion();
const UP = new Vector3(0, 1, 0);
const REACH = 1.55;

/**
 * Draws one property's Build Mode layout (placeables, pots, plants) from the sim and turns it into
 * things to do: harvest a ripe plant, plant an empty pot, sweep-tend a row, mix at the bench.
 */
export class PropertyView {
  readonly group = new Group();
  private readonly placed = new Map<string, Placed>();
  private readonly plants = new Map<PlantId, PlantVisual>();
  private readonly potAt = new Map<PotId, Vector3>();
  private readonly plantGeo = new Map<string, BufferGeometry>();
  private readonly potItems = new Map<PotId, Interactable>();
  private readonly removers: Array<() => void> = [];
  private readonly propMat: Material;
  private readonly plantMat: Material;
  private propRev = -1;
  private plantRev = -1;
  private sweepCooldown = 0;
  private sweeping = false;

  constructor(
    private readonly kit: MaterialKit,
    private readonly physics: PhysicsWorld,
    private readonly property: PropertyId,
    private readonly frame: GridFrame,
    private readonly interactions: Interactions,
    private readonly hooks: PropertyHooks,
  ) {
    this.group.name = `property-${property}`;
    this.propMat = kit.standard({ vertexColors: true, surfAttr: true, wet: true, roughness: 1, metalness: 1, rim: 0.12 });
    this.plantMat = kit.standard({ vertexColors: true, surfAttr: true, wind: 'foliage', rim: 0.2, translucency: 0.55, roughness: 1, metalness: 1 });
  }

  /** Grid point (cells, may be fractional) to world space. */
  gridToWorld(gx: number, gy: number, y: number, out: Vector3): Vector3 {
    const c = Math.cos(this.frame.yaw), s = Math.sin(this.frame.yaw);
    return out.set(this.frame.x0 + gx * c + gy * s, this.frame.y + y, this.frame.z0 - gx * s + gy * c);
  }

  /** World position of a pot's soil surface. */
  potPosition(pot: PotId): Vector3 | null {
    return this.potAt.get(pot) ?? null;
  }

  /** Every pot in the layout with its soil position. */
  potEntries(): Array<[PotId, Vector3]> {
    return [...this.potAt.entries()];
  }

  /** Floor-level centre of the first workbench in the layout, if there is one. */
  benchPosition(): Vector3 | null {
    for (const p of this.placed.values()) if (p.item === 'workbench') return p.root.position;
    return null;
  }

  /** Refresh from the sim when its layout or plants changed. Cheap when nothing did. */
  sync(sim: Sim): void {
    const pr = sim.rev.properties.peek();
    if (pr !== this.propRev) {
      this.propRev = pr;
      this.rebuildLayout(sim);
      this.plantRev = -1;
    }
    const pl = sim.rev.plants.peek();
    if (pl !== this.plantRev) {
      this.plantRev = pl;
      this.rebuildPlants(sim);
    }
  }

  /**
   * Per-frame: spin fans, spring plants upright or let them droop, and run the tend sweep while
   * Interact is held near plants that need care.
   */
  update(dt: number, sim: Sim, player: Vector3, sweepHeld: boolean): void {
    for (const p of this.placed.values()) if (p.spinner) p.spinner.rotateZ(p.model.spinner!.rate * dt);
    for (const [id, v] of this.plants) {
      const st = sim.state.plants[id];
      if (!st) continue;
      const thirsty = st.water < 0.3 ? 1 - st.water / 0.3 : 0;
      const target = 1 - thirsty * 0.22;
      // Underdamped spring: a tended plant perks up with a little overshoot.
      const k = 60, c = 9;
      v.perkV += (k * (target - v.perk) - c * v.perkV) * dt;
      v.perk += v.perkV * dt;
      v.bob = damp(v.bob, 0, 6, dt);
      v.mesh.scale.set(1 + v.bob * 0.4, v.perk + v.bob, 1 + v.bob * 0.4);
    }
    // Sweep: tend one needy plant in reach at a time while the button is held.
    this.sweepCooldown = Math.max(0, this.sweepCooldown - dt);
    this.sweeping = sweepHeld && this.anyNeedy(sim, player);
    if (this.sweeping && this.sweepCooldown === 0) {
      let best: PlantId | null = null;
      let bestD = REACH;
      for (const [id] of this.plants) {
        const st = sim.state.plants[id];
        const pos = st ? this.potAt.get(st.pot) : null;
        if (!st || !pos || !this.needsCare(sim, id)) continue;
        const d = Math.hypot(pos.x - player.x, pos.z - player.z);
        if (d < bestD) {
          bestD = d;
          best = id;
        }
      }
      if (best && this.hooks.tend(best)) {
        const v = this.plants.get(best);
        if (v) v.bob = 0.12;
        this.sweepCooldown = 0.28;
      }
    }
  }

  /** True while a sweep is tending plants (the HUD shows the hold ring; audio plays the chime run). */
  get isSweeping(): boolean {
    return this.sweeping;
  }

  private anyNeedy(sim: Sim, player: Vector3): boolean {
    for (const [id] of this.plants) {
      const st = sim.state.plants[id];
      const pos = st ? this.potAt.get(st.pot) : null;
      if (pos && Math.hypot(pos.x - player.x, pos.z - player.z) < REACH && this.needsCare(sim, id)) return true;
    }
    return false;
  }

  private needsCare(sim: Sim, id: PlantId): boolean {
    const needs = sim.query.plantNeeds(id);
    return needs.includes('water') || needs.includes('food') || needs.includes('prune');
  }

  // ── layout ───────────────────────────────────────────────────────────────

  private rebuildLayout(sim: Sim): void {
    const layout = sim.state.properties[this.property].layout;
    const seen = new Set<string>();
    for (const pl of layout) {
      const key = `${pl.id}|${pl.item}|${pl.x}|${pl.y}|${pl.rot}`;
      seen.add(pl.id);
      const cur = this.placed.get(pl.id);
      if (cur && cur.key === key) continue;
      if (cur) this.removePlaced(pl.id);
      if (!hasModel(pl.item)) {
        log.error('property', `no model for ${pl.item}`);
        continue;
      }
      this.placed.set(pl.id, this.place(pl.id, pl.item, pl.x, pl.y, pl.rot, key));
    }
    for (const id of [...this.placed.keys()]) if (!seen.has(id)) this.removePlaced(id);
    // Pots, by the sim's naming: `${placementId}:${index}`.
    this.potAt.clear();
    for (const [id, p] of this.placed) p.potWorld.forEach((w, i) => this.potAt.set(`${id}:${i}`, w));
    this.refreshPotItems(sim);
  }

  private place(id: string, item: PlaceableId, x: number, y: number, rot: number, key: string): Placed {
    const def = PLACEABLES[item];
    const w = def.w, h = def.h;
    const model = placeableModel(item, w, h);
    const fw = rot % 2 === 0 ? w : h, fh = rot % 2 === 0 ? h : w;
    // Facing: rotation r turns the working face (model +Z, grid +y at r = 0) by r quarter turns.
    // Square items face away from the wall they touch; long ones keep their footprint and flip
    // if their face would press into a wall.
    let alpha = rot * (Math.PI / 2);
    const touch = { gx0: x === 0, gx1: x + fw >= this.frame.w, gy0: y === 0, gy1: y + fh >= this.frame.h };
    if (w === h) {
      if (touch.gx1) alpha = -Math.PI / 2;
      else if (touch.gx0) alpha = Math.PI / 2;
      else if (touch.gy1) alpha = Math.PI;
      else if (touch.gy0) alpha = 0;
    } else {
      const face = ((rot % 4) + 4) % 4;
      const intoWall = (face === 0 && touch.gy1) || (face === 1 && touch.gx1) || (face === 2 && touch.gy0) || (face === 3 && touch.gx0);
      if (intoWall) alpha += Math.PI;
    }
    const root = new Group();
    root.name = `placeable-${item}`;
    // Model space: +X along the item's width, +Z its depth, working face +Z. Centre it, turn it,
    // then map grid (x along grid x, z along grid y) into the world.
    const body = new Mesh(model.geometry, this.propMat);
    body.castShadow = true;
    body.receiveShadow = true;
    body.layers.set(LAYER_REFLECTED);
    const inner = new Group();
    inner.position.set(-w / 2, 0, -h / 2);
    inner.add(body);
    let spinner: Mesh | null = null;
    if (model.spinner) {
      spinner = new Mesh(model.spinner.geometry, this.propMat);
      spinner.position.copy(model.spinner.hub);
      inner.add(spinner);
    }
    const turnG = new Group();
    turnG.rotation.y = alpha;
    turnG.add(inner);
    root.add(turnG);
    // Footprint centre in grid space, then into the world with the frame's yaw.
    const cx = x + fw / 2, cy = y + fh / 2;
    this.gridToWorld(cx, cy, 0, root.position);
    // Grid space (x = grid x, z = grid y) into the world: a rotation by the frame's yaw.
    root.rotation.y = this.frame.yaw;
    this.group.add(root);
    root.updateMatrixWorld(true);
    const potWorld = model.pots.map((p) => body.localToWorld(p.clone()));
    let collider: RAPIER.Collider | null = null;
    if (model.collider) {
      const c = body.localToWorld(model.collider.centre.clone());
      turnG.getWorldQuaternion(_q);
      const hx = model.collider.half.x, hy = model.collider.half.y, hz = model.collider.half.z;
      const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(c.x, c.y, c.z).setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w });
      collider = this.physics.world.createCollider(desc);
    }
    // Stations become things to do.
    if (item === 'workbench') this.addItem({ id: `bench-${id}`, ...this.itemAt(cx, cy), radius: 1.6, action: 'interact', verb: 'Mix', object: 'Workbench', run: () => this.hooks.workbench() });
    if (item === 'shelf') this.addItem({ id: `shelf-${id}`, ...this.itemAt(cx, cy), radius: 1.5, action: 'interact', verb: 'Open', object: 'Stash', run: () => this.hooks.shelf() });
    return { item, key, root, model, spinner, collider, potWorld };
  }

  private itemAt(cx: number, cy: number): { x: number; y: number; z: number } {
    this.gridToWorld(cx, cy, 0, _v);
    return { x: _v.x, y: _v.y, z: _v.z };
  }

  private addItem(it: Interactable): void {
    this.removers.push(this.interactions.add(it));
  }

  private removePlaced(id: string): void {
    const p = this.placed.get(id);
    if (!p) return;
    this.group.remove(p.root);
    p.model.geometry.dispose();
    p.model.spinner?.geometry.dispose();
    if (p.collider) this.physics.world.removeCollider(p.collider, false);
    this.interactions.remove(`bench-${id}`);
    this.interactions.remove(`shelf-${id}`);
    this.placed.delete(id);
  }

  // ── plants ───────────────────────────────────────────────────────────────

  private rebuildPlants(sim: Sim): void {
    const alive = new Set<PlantId>();
    for (const st of Object.values(sim.state.plants) as PlantState[]) {
      if (st.property !== this.property) continue;
      const pos = this.potAt.get(st.pot);
      if (!pos) continue;
      alive.add(st.id);
      const strain = STRAINS[st.strain as keyof typeof STRAINS];
      if (!strain) continue;
      const stage = stageFor(st.growth, st.ripeFor, strain.peakWindow);
      let v = this.plants.get(st.id);
      if (!v || v.stage !== stage || v.strain !== st.strain) {
        if (v) this.group.remove(v.mesh);
        const variant = hashId(st.id) % 3;
        const key = `${st.strain}|${stage}|${variant}`;
        let geo = this.plantGeo.get(key);
        if (!geo) {
          geo = plantGeometry(strain.look, stage, variant);
          this.plantGeo.set(key, geo);
        }
        const mesh = new Mesh(geo, this.plantMat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.layers.set(LAYER_REFLECTED);
        mesh.position.copy(pos);
        mesh.quaternion.setFromAxisAngle(UP, (hashId(st.id) % 628) / 100);
        mesh.name = `plant-${st.id}`;
        this.group.add(mesh);
        v = { mesh, stage, strain: st.strain, perk: v?.perk ?? 1, perkV: 0, bob: v ? 0.15 : 0 };
        this.plants.set(st.id, v);
      }
    }
    for (const [id, v] of [...this.plants]) {
      if (alive.has(id)) continue;
      this.group.remove(v.mesh);
      this.plants.delete(id);
    }
    this.refreshPotItems(sim);
  }

  /** One interactable per pot whose verb follows the pot's state. */
  private refreshPotItems(sim: Sim): void {
    const plantByPot = new Map<PotId, PlantState>();
    for (const st of Object.values(sim.state.plants) as PlantState[]) if (st.property === this.property) plantByPot.set(st.pot, st);
    for (const [pot, pos] of this.potAt) {
      let it = this.potItems.get(pot);
      if (!it) {
        it = {
          id: `pot-${pot}`, x: pos.x, y: pos.y - 0.3, z: pos.z, radius: 1.35, action: 'interact', verb: 'Plant', priority: 0.1,
          run: () => this.actOnPot(sim, pot),
          when: () => this.verbFor(sim, pot) !== null,
        };
        this.potItems.set(pot, it);
        this.addItem(it);
      }
      it.x = pos.x;
      it.y = pos.y - 0.3;
      it.z = pos.z;
      const st = plantByPot.get(pot);
      const verb = this.verbFor(sim, pot);
      it.verb = verb ?? 'Plant';
      const strain = st ? STRAINS[st.strain as keyof typeof STRAINS] : null;
      it.object = st ? strain?.name ?? 'Plant' : 'Empty pot';
      it.hold = verb === 'Tend' ? 0.3 : undefined;
      it.priority = verb === 'Harvest' ? 0.6 : 0.1;
    }
    for (const pot of [...this.potItems.keys()]) {
      if (this.potAt.has(pot)) continue;
      this.interactions.remove(`pot-${pot}`);
      this.potItems.delete(pot);
    }
  }

  private verbFor(sim: Sim, pot: PotId): 'Harvest' | 'Plant' | 'Tend' | null {
    let st: PlantState | null = null;
    for (const p of Object.values(sim.state.plants) as PlantState[]) if (p.pot === pot && p.property === this.property) st = p;
    if (!st) return 'Plant';
    if (st.growth >= 1) return 'Harvest';
    return this.needsCare(sim, st.id) ? 'Tend' : null;
  }

  private actOnPot(sim: Sim, pot: PotId): void {
    let st: PlantState | null = null;
    for (const p of Object.values(sim.state.plants) as PlantState[]) if (p.pot === pot && p.property === this.property) st = p;
    if (!st) this.hooks.plantPot(pot);
    else if (st.growth >= 1) this.hooks.harvest(st.id);
    else if (this.hooks.tend(st.id)) {
      const v = this.plants.get(st.id);
      if (v) v.bob = 0.12;
    }
  }

  dispose(): void {
    for (const r of this.removers) r();
    for (const id of [...this.placed.keys()]) this.removePlaced(id);
    for (const g of this.plantGeo.values()) g.dispose();
    this.plants.clear();
    this.kit.release(this.propMat);
    this.kit.release(this.plantMat);
    this.group.removeFromParent();
  }
}

function hashId(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
