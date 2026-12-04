import { signal } from '@preact/signals-core';
import type { AdditiveId } from '@/content/additives';
import type { PlaceId } from '@/content/places';
import type { Vec2 } from '@/core/types';
import type { GameBridge, PatrolMark, PlayerPose, RouteView } from '@/game/bridge';
import { buildMapData, type MapData } from '@/game/mapData';
import { createSim, type DealId, type MixResult, type Sim, type SimWorldInput } from '@/sim';
import { buildCityGraph } from '@/world/plan/cityPlan';
import { PLACE_SPOTS } from '@/world/places';
import { Router } from '@/world/roads/router';

/**
 * A real sim for the lab, scripted to the moments the game apps and overlays need: the first ten
 * minutes step by step, plus a "late" empire with pages, rules and regulars. The bridge mirrors
 * `Session.bridge` (sim, map, player pose, GPS route).
 */

export type LabStage = 'fresh' | 'kikiText' | 'kikiDeal' | 'store' | 'workbench' | 'named' | 'rank2' | 'late';

let mapData: MapData | null = null;
let router: Router | null = null;

function city(): { data: MapData; router: Router } {
  if (!mapData || !router) {
    const graph = buildCityGraph();
    mapData = buildMapData(graph);
    router = new Router(graph);
  }
  return { data: mapData, router };
}

function world(sim: Sim, place: PlaceId | null): SimWorldInput {
  return {
    day: sim.state.clock.day, hours: sim.state.clock.hours, weather: 'clear', district: 'flats', place,
    insideProperty: place === 'ofelias' ? 'ofelias' : null, streetHeat: 0, inVehicle: false, busy: false,
  };
}

function run(sim: Sim, seconds: number, place: PlaceId | null): void {
  for (let i = 0; i < seconds * 2; i++) sim.tick(0.5, world(sim, place));
}

function freePots(sim: Sim): string[] {
  const prop = sim.state.properties.ofelias;
  const pots = prop.layout.filter((p) => p.item === 'planterBox').flatMap((p) => [`${p.id}:0`, `${p.id}:1`]);
  return pots.filter((pot) => !Object.values(sim.state.plants).some((pl) => pl.pot === pot));
}

function harvestRipe(sim: Sim): void {
  for (const p of Object.values(sim.state.plants)) if (p.growth >= 1) sim.cmd.harvest(p.id, ['good', 'perfect', 'good']);
}

interface Played {
  sim: Sim;
  place: PlaceId;
  deal: DealId | null;
  lastMix: MixResult | null;
}

export function playStage(stage: LabStage): Played {
  const sim = createSim({ seed: 42, difficulty: 'classic' });
  const done = (place: PlaceId, deal: DealId | null = null, lastMix: MixResult | null = null): Played => {
    sim.tick(0.01, world(sim, place));
    return { sim, place, deal, lastMix };
  };
  run(sim, 4, 'ofelias');
  if (stage === 'fresh') return done('ofelias');
  harvestRipe(sim);
  run(sim, 10, 'ofelias');
  const kiki = sim.state.requests.find((r) => r.customer === 'kiki');
  if (stage === 'kikiText' || !kiki) return done('ofelias');
  sim.cmd.replyChip(kiki.message!, 'accept');
  run(sim, 30, 'boardwalk');
  const deal = sim.cmd.openDeal({ request: kiki.id });
  if (stage === 'kikiDeal' || !deal.ok) return done('boardwalk', deal.ok ? deal.value.id : null);
  const stack = sim.query.bestStack(deal.value.id)!;
  const band = sim.query.haggle(deal.value.id, stack, 2)!;
  sim.cmd.offer(deal.value.id, { stack, qty: 2, unitPrice: band.safe });
  run(sim, 20, 'sodAlmighty');
  if (stage === 'store') return done('sodAlmighty');
  sim.cmd.buy('sodAlmighty', 'seed:abuelasBlush', 2);
  sim.cmd.buy('sodAlmighty', 'add:honey', 4);
  run(sim, 30, 'ofelias');
  sim.cmd.plant('ofelias', freePots(sim)[0]!, 'abuelasBlush');
  sim.cmd.tendAll('ofelias');
  if (stage === 'workbench') return done('ofelias');
  const raw = Object.keys(sim.state.bag).find((k) => k.startsWith('b.abuelasBlush.sunkissed*'));
  const mixed = raw ? sim.cmd.mix('ofelias', raw, ['honey'], Math.min(2, sim.state.bag[raw]!)) : null;
  sim.cmd.createBrand('Abuela Gold', { shape: 0, icon: 1, palette: 0, type: 0 }, 1);
  run(sim, 15, 'ofelias');
  if (stage === 'named') return done('ofelias', null, mixed?.ok ? mixed.value : null);
  const marisol = sim.state.requests.find((r) => r.customer === 'marisol');
  if (marisol) {
    sim.cmd.replyChip(marisol.message!, 'accept');
    harvestRipe(sim);
    run(sim, 20, 'palmettoPlaza');
    const d2 = sim.cmd.openDeal({ request: marisol.id });
    if (d2.ok) {
      const s2 = sim.query.bestStack(d2.value.id);
      if (s2) sim.cmd.autoPrice(d2.value.id, s2, Math.min(3, sim.state.bag[s2] ?? 0));
    }
  }
  if (stage === 'rank2') return done('palmettoPlaza');
  // Late: a few in-game hours of work so every app has something to show.
  sim.cmd.buyUpgrade('dripIrrigation');
  sim.dev.grantCash(6000);
  sim.dev.grantXp(2500);
  for (const c of ['gus', 'tiffani', 'raul', 'dot', 'hector'] as const) sim.dev.unlockCustomer(c);
  run(sim, 30, 'mamaYolis');
  const adds: AdditiveId[] = ['guava', 'keyLime', 'taffy', 'cafecito', 'pickleBrine', 'seaSalt', 'gatorTears'];
  for (const a of adds) sim.cmd.buy('mamaYolis', `add:${a}`, 6);
  run(sim, 20, 'sodAlmighty');
  sim.cmd.buy('sodAlmighty', 'seed:abuelasBlush', 4);
  sim.cmd.buy('sodAlmighty', 'add:honey', 6);
  run(sim, 10, 'ofelias');
  for (const pot of freePots(sim)) sim.cmd.plant('ofelias', pot, 'abuelasBlush');
  sim.dev.ripenAll('ofelias');
  harvestRipe(sim);
  let last: MixResult | null = null;
  for (const a of adds) {
    const base = Object.keys(sim.state.bag).find((k) => k.startsWith('b.abuelasBlush.sunkissed*'));
    if (!base) break;
    const r = sim.cmd.mix('ofelias', base, [a], 1);
    if (r.ok) last = r.value;
  }
  run(sim, 240, 'ofelias');
  return done('ofelias', null, last);
}

export interface LabGame {
  readonly bridge: GameBridge;
  /** Rebuild the sim at a stage of the first ten minutes (or the late empire). */
  load(stage: LabStage): Played;
  /** The `GameActions.setWaypoint` the lab wires in. */
  setWaypoint(target: Vec2 | string | null): void;
  /** Overlay results land here (and in the lab log) for QA to read. */
  log(entry: string): void;
  readonly results: string[];
  readonly current: Played | null;
}

export function createLabGame(): LabGame {
  const sim = signal<Sim | null>(null);
  const map = signal<MapData | null>(null);
  const player = signal<PlayerPose | null>(null);
  const route = signal<RouteView | null>(null);
  const police = signal<readonly PatrolMark[]>([]);
  const bridge: GameBridge = { sim, map, player, route, police };
  let current: Played | null = null;
  const results: string[] = [];

  const routeTo = (target: PlaceId | Vec2 | null) => {
    const p = player.peek();
    if (!target || !p) {
      route.value = null;
      return;
    }
    const { router: r } = city();
    const goal = typeof target === 'string' ? PLACE_SPOTS[target] : target;
    const res = goal ? r.route(p.x, p.z, goal.x, goal.z) : null;
    const label = typeof target === 'string' ? (sim.peek()?.content.places[target]?.name ?? target) : 'Waypoint';
    route.value = res ? { target, label, points: res.points, lanes: res.lanes, remaining: res.length } : null;
  };

  return {
    bridge,
    get current() {
      return current;
    },
    load(stage) {
      const { data } = city();
      map.value = data;
      current = playStage(stage);
      const spot = PLACE_SPOTS[current.place];
      player.value = { x: spot.x + 6, z: spot.z + 4, yaw: 0.7, inVehicle: false };
      sim.value = current.sim;
      routeTo(current.sim.query.objective()?.place ?? null);
      return current;
    },
    results,
    log(entry) {
      results.push(entry);
    },
    setWaypoint(target) {
      if (typeof target === 'string' && !(target in PLACE_SPOTS)) return;
      routeTo(target as PlaceId | Vec2 | null);
    },
  };
}
