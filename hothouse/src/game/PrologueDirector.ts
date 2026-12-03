import type { Vector3 } from 'three';
import { HINTS } from '@/content/notes';
import { clockHours } from '@/core/clock';
import type { ActionId } from '@/input';
import type { Sim, StoryBeat } from '@/sim';
import type { UiApi } from '@/ui/api';
import { showCallout } from '@/ui/hud/model';
import type { FlowEvent } from '@/vehicles/FlowMeter';
import { PLACE_SPOTS } from '@/world/places';
import type { Router, RoutePoint } from '@/world/roads/router';
import type { RouteView } from './bridge';
import type { Game } from './Game';
import type { PlayStage } from './PlayStage';
import type { Patrol, PatrolEvent, Patrols } from './police/Patrols';
import { lanePath, type PathPoint } from './traffic/Driver';
import { PassingShower } from './weather/PassingShower';

/** The live glyph shown beside each step's hint. */
const HINT_ACTION: Partial<Record<StoryBeat, ActionId>> = {
  firstHarvest: 'interact', firstPlant: 'interact', firstTend: 'interact', firstMix: 'interact', brandNamed: 'phone', dripBought: 'phone',
};
/** Steps whose hint belongs to a later moment: the haggle hint shows when the haggle opens. */
const DEFERRED: ReadonlySet<StoryBeat> = new Set<StoryBeat>(['kikiDelivered']);
/** Clock hour by which dusk has fallen and the neon is lit. */
const NEON_HOURS = 19.75;
/** Clock speed while dusk falls after the brand is named. */
const DUSK_RATE = 2.2;
/** The boardwalk patrol starts its pass once the player is this close to the boardwalk (m). */
const PASS_TRIGGER = 120;
/** The Lot's asphalt with Sawgrass Trail in front of it (world x0, z0, x1, z1): Ofelia points it out here. */
const LOT_NUDGE: readonly [number, number, number, number] = [325, 360, 552, 482];

export interface DirectorDeps {
  readonly patrols: Patrols | null;
  readonly router: Router | null;
  /** The GPS route the player is following. */
  readonly route: () => RouteView | null;
  /** The camera is under a roof (no rain there). */
  readonly indoors: () => boolean;
}

/** The point `d` metres along a polyline. */
function along(points: readonly RoutePoint[], d: number): RoutePoint {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l) return [a[0] + (b[0] - a[0]) * (d / l), a[1] + (b[1] - a[1]) * (d / l)];
    d -= l;
  }
  return points[points.length - 1]!;
}

/**
 * Stages the first ten minutes around the sim's prologue: holds the clock at golden hour until
 * the brand has a name, then lets dusk fall with a passing shower that leaves the streets wet;
 * shows Ofelia's hint for each step once the player is where it applies; introduces the Flow meter
 * and records the first drift; sends a patrol cruising past the boardwalk, and at dusk the first
 * police near-miss on the way to Marisol; and deep-links the phone to the drip upgrade at Rank 2.
 */
export class PrologueDirector {
  private step = -1;
  private hintShown = -1;
  private hintId: string | null = null;
  private drifted: boolean;
  private flowHinted = false;
  private lotHinted = false;
  private duskSeen: boolean;
  private shower: PassingShower | null = null;
  private showerDue = false;
  private passTried = false;
  private passPatrol: Patrol | null = null;
  private passHinted = false;
  private missPatrol: Patrol | null = null;
  private missNoticed = false;
  private missWait = 0;
  private dripLinked = false;
  private phoneWasOpen = false;
  /** Seconds the screen has been free of menus and cards (hints wait for a clear screen). */
  private clear = 0;

  constructor(
    private readonly game: Game,
    private readonly play: PlayStage,
    private readonly sim: Sim,
    private readonly ui: UiApi | null,
    private readonly deps: DirectorDeps,
  ) {
    const beats = sim.state.story.beats;
    this.drifted = beats.firstDrift !== undefined;
    // A save made after dusk fell keeps the normal clock and dry streets.
    this.duskSeen = beats.duskFalls !== undefined;
    const prev = play.onFlowEvent;
    play.onFlowEvent = (e) => {
      prev?.(e);
      this.onFlow(e);
    };
    const patrols = deps.patrols;
    if (patrols) {
      const before = patrols.onEvent;
      patrols.onEvent = (e, p) => {
        before?.(e, p);
        this.onPatrol(e, p);
      };
    }
  }

  private get at(): Vector3 {
    const play = this.play;
    return play.mode === 'vehicle' && play.vehicle ? play.vehicle.position : play.player.position;
  }

  update(dt: number): void {
    const sim = this.sim;
    const pro = sim.query.prologue();
    const game = this.game;
    game.clockRunning = !pro.clockPinned;
    if (!this.duskSeen && sim.state.story.beats.duskFalls !== undefined) {
      this.duskSeen = true;
      this.showerDue = true;
      if (clockHours(game.clock) < NEON_HOURS) game.clock.rate = DUSK_RATE;
    }
    if (game.clock.rate !== 1 && clockHours(game.clock) >= NEON_HOURS) game.clock.rate = 1;
    this.updateShower(dt);
    // The first time behind the wheel, Ofelia explains the Flow meter before the first slide.
    if (!this.flowHinted && !this.drifted && this.play.mode === 'vehicle') {
      this.flowHinted = true;
      this.ui?.hint({ id: 'flow', text: HINTS.flow!, action: 'handbrake', priority: 1 });
    }
    // Driving up to the Lot without a slide yet: the empty asphalt is the invitation.
    if (!this.lotHinted && !this.drifted && this.play.mode === 'vehicle') {
      const p = this.at;
      const [x0, z0, x1, z1] = LOT_NUDGE;
      if (p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1) {
        this.lotHinted = true;
        this.ui?.hint({ id: 'lot', text: HINTS.lot!, action: 'handbrake', priority: 2, duration: 12 });
      }
    }
    this.updatePass(pro.beat);
    this.updateNearMiss(dt, pro.beat);
    this.updateDrip(pro.beat);
    this.clear = this.ui && this.ui.top.value !== null ? 0 : this.clear + dt;

    if (pro.step !== this.step) {
      // The step finished: its hint has been learned by doing.
      if (this.hintId) this.ui?.learnHint(this.hintId);
      this.hintId = null;
      this.step = pro.step;
    }
    if (pro.done || !pro.hint || !pro.beat || this.hintShown === pro.step || DEFERRED.has(pro.beat)) return;
    // Never over a menu or a card: the step's own screen (the reveal, the brand editor) comes first.
    if (this.clear < 1.2 || !this.here(pro.place)) return;
    this.hintShown = pro.step;
    this.hintId = `prologue-${pro.beat}`;
    this.ui?.hint({ id: this.hintId, text: pro.hint, action: HINT_ACTION[pro.beat], priority: 2, duration: 18 });
  }

  /** The player is at the step's place (or the step has none). */
  private here(place: string | null): boolean {
    if (!place) return true;
    const spot = PLACE_SPOTS[place as keyof typeof PLACE_SPOTS];
    if (!spot) return true;
    const p = this.at;
    return Math.hypot(p.x - spot.x, p.z - spot.z) < spot.radius + 25;
  }

  // ── 8:00 dusk: a passing shower leaves the streets wet ──────────────────────

  private updateShower(dt: number): void {
    const indoors = this.deps.indoors();
    this.game.ctx.gfx.rain.occluded = indoors;
    // It starts once the player is out under the sky to see it.
    if (this.showerDue && !indoors) {
      this.showerDue = false;
      this.shower = new PassingShower(this.game.ctx.gfx.environment.weather);
    }
    if (this.shower) {
      this.shower.update(dt);
      if (this.shower.done) this.shower = null;
    }
  }

  // ── 3:00 a patrol cruises past the boardwalk (no heat: it teaches awareness) ──

  private updatePass(beat: StoryBeat | null): void {
    const patrols = this.deps.patrols;
    if (!patrols) return;
    if (!this.passTried && beat === 'kikiDelivered') {
      const spot = PLACE_SPOTS.boardwalk;
      const p = this.at;
      if (Math.hypot(p.x - spot.x, p.z - spot.z) < PASS_TRIGGER) {
        this.passTried = true;
        const path = this.pathPast(spot.x, spot.z, 150, p);
        if (path) this.passPatrol = patrols.spawn({ path, speed: 9, lenient: true });
      }
    }
    const pass = this.passPatrol;
    if (pass && !this.passHinted && pass.vehicle.position.distanceTo(this.at) < 55) {
      this.passHinted = true;
      this.ui?.hint({ id: 'patrol', text: HINTS.patrol!, priority: 2, duration: 12 });
    }
  }

  /**
   * A lane path along the road nearest (x, z), `half` metres either side of it, starting from the
   * end farther from `from` so the car drives toward the player and on past.
   */
  private pathPast(x: number, z: number, half: number, from: Vector3): PathPoint[] | null {
    const router = this.deps.router;
    const road = router?.snapHeading(x, z);
    if (!router || !road) return null;
    const ax = road.x - road.dx * half, az = road.z - road.dz * half;
    const bx = road.x + road.dx * half, bz = road.z + road.dz * half;
    const aFar = Math.hypot(ax - from.x, az - from.z) >= Math.hypot(bx - from.x, bz - from.z);
    const r = aFar ? router.route(ax, az, bx, bz) : router.route(bx, bz, ax, az);
    // A detour means the ends snapped onto other streets: no clean pass here.
    if (!r || r.length < half || r.length > half * 2.6) return null;
    return lanePath(r.points, r.lanes);
  }

  // ── 8:00 the first police near-miss, on the way to Marisol ──────────────────

  private carrying(): boolean {
    return Object.values(this.sim.state.bag).some((n) => (n ?? 0) > 0);
  }

  private updateNearMiss(dt: number, beat: StoryBeat | null): void {
    const patrols = this.deps.patrols, router = this.deps.router;
    const beats = this.sim.state.story.beats;
    if (!patrols || !router || beats.policeNearMiss !== undefined) return;
    const miss = this.missPatrol;
    if (miss) {
      // Eyes on the player at close range: they slow, light up once and look the car over.
      if (!this.missNoticed && miss.sees && miss.vehicle.position.distanceTo(this.at) < 30) {
        this.missNoticed = true;
        patrols.notice(miss, 0.62);
        this.ui?.hint({ id: 'heat', text: HINTS.heat!, priority: 3, duration: 14 });
        if (this.ui) showCallout(this.ui.hud, 'Act natural', 'heat');
      }
      return;
    }
    this.missWait = Math.max(0, this.missWait - dt);
    if (this.missWait > 0 || beat !== 'secondDelivered' || beats.duskFalls === undefined) return;
    const v = this.play.mode === 'vehicle' ? this.play.vehicle : null;
    const route = this.deps.route();
    if (!v || Math.abs(v.speed) < 6 || !route || route.remaining < 260 || route.points.length < 2 || !this.carrying()) return;
    // Oncoming: from well up the player's route back past them, in the other lane.
    this.missWait = 12;
    const [ax, az] = along(route.points, 170);
    const yaw = v.yaw, pos = v.position;
    const r = router.route(ax, az, pos.x + Math.sin(yaw) * 110, pos.z + Math.cos(yaw) * 110);
    if (!r || r.length < 200 || r.length > 560) return;
    this.missPatrol = patrols.spawn({ path: lanePath(r.points, r.lanes), speed: 12.5 });
    this.missNoticed = false;
  }

  private onPatrol(e: PatrolEvent, p: Patrol): void {
    if (p === this.passPatrol && e === 'gone') this.passPatrol = null;
    if (p !== this.missPatrol) return;
    const pending = this.sim.state.story.beats.policeNearMiss === undefined;
    if ((e === 'calm' || e === 'gone') && this.missNoticed && pending) {
      this.sim.cmd.worldBeat('policeNearMiss');
      this.ui?.learnHint('heat');
      if (this.ui) showCallout(this.ui.hud, 'Close one', 'heat');
    }
    if (e === 'gone') {
      this.missPatrol = null;
      // It never got a look at them: another patrol tries a little later.
      if (!this.missNoticed) this.missWait = 20;
    }
  }

  // ── 10:00 Rank 2: the phone opens straight to the drip upgrade ──────────────

  private updateDrip(beat: StoryBeat | null): void {
    const ui = this.ui;
    if (!ui) return;
    const open = ui.top.value === 'phone';
    if (beat === 'dripBought' && !this.dripLinked && open && !this.phoneWasOpen) {
      this.dripLinked = true;
      ui.openPhone('empire', { tab: 'upgrades' });
    }
    this.phoneWasOpen = open;
  }

  private onFlow(e: FlowEvent): void {
    if (e !== 'drift' || this.drifted) return;
    this.drifted = true;
    this.sim.cmd.worldBeat('firstDrift');
    this.ui?.learnHint('flow');
    this.ui?.learnHint('lot');
    if (this.ui) showCallout(this.ui.hud, 'First drift', 'flow');
  }

  /** For QA. */
  debugState(): { shower: number | null; pass: number | null; miss: number | null; missNoticed: boolean } {
    return { shower: this.shower ? Math.round(this.shower.raining * 100) / 100 : null, pass: this.passPatrol?.id ?? null, miss: this.missPatrol?.id ?? null, missNoticed: this.missNoticed };
  }

  dispose(): void {
    this.game.clockRunning = true;
    this.game.clock.rate = 1;
    this.shower?.finish();
    this.shower = null;
    this.game.ctx.gfx.rain.occluded = false;
  }
}
