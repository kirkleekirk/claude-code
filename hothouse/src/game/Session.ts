import type { CharacterFactory } from '@/characters/api';
import { PLAYER_LOOKS, type Appearance } from '@/content/appearance';
import { DISTRICTS, PLACES, type PlaceId } from '@/content/places';
import { signal } from '@preact/signals-core';
import { PLACE_SPOTS } from '@/world/places';
import { Router, type RoutePoint } from '@/world/roads/router';
import type { GameBridge, PatrolMark, PlayerPose, RouteView } from './bridge';
import { buildMapData, type MapData } from './mapData';
import { clockHours, dayTFromHours } from '@/core/clock';
import { damp } from '@/core/math';
import { log } from '@/core/log';
import { done, fail, type Result, type Vec2 } from '@/core/types';
import { applyPreset, profileForTier, type QualityTier } from '@/render';
import type { SaveMeta, SlotId } from '@/save';
import { createSim, loadSim, simSaveMeta, type Sim, type SimState, type SimWorldInput } from '@/sim';
import { extendHarness } from '@/debug/harness';
import type { PhotoModeState, UiApi } from '@/ui/api';
import type { VehicleId } from '@/vehicles/defs';
import { districtAt } from '@/world/plan/districts';
import type { World } from '@/world/World';
import type { GameActions, NewGameOptions, TravelError } from './actions';
import type { Game, GameSystem } from './Game';
import { HudBridge } from './HudBridge';
import { MenuStage } from './MenuStage';
import { PhotoMode } from './PhotoMode';
import { PlayStage, type PlayStart } from './PlayStage';
import { GpsLine } from './GpsLine';
import { PropertyController } from './PropertyController';
import { Meetups } from './Meetups';
import { Npcs } from './Npcs';
import { PATROL_FOV, PATROL_SIGHT, Patrols } from './police/Patrols';
import { Driver, lanePath } from './traffic/Driver';
import { PrologueDirector } from './PrologueDirector';
import { ShopCounters } from './ShopCounters';
import { SimFeedback } from './SimFeedback';
import { OFELIAS } from '@/world/landmarks/Ofelias';
import { MAMA_YOLIS_SPOTS, SOD_ALMIGHTY_SPOTS } from '@/world/landmarks/FlatsSites';
import { placeAt } from '@/world/places';
import { PROPERTY_IDS, type PropertyId } from '@/content/ids';

/** World-side state that goes into a save next to the sim. */
interface WorldSave {
  appearance: Appearance;
  player: { x: number; y: number; z: number; yaw: number };
  vehicle: { id: VehicleId; x: number; z: number; yaw: number } | null;
  flow: number;
  weather: string;
  day: number;
  hours: number;
}

/** Sim ticks are batched: the economy does not need 60 Hz. */
const SIM_STEP = 0.5;
const AUTOSAVE_SECONDS = 180;

/**
 * The game session: the front end, starting, saving and loading games, the sim tick, the HUD
 * bridge, and every `GameActions` call the interface makes. One instance lives for the page.
 */
export class Session implements GameActions, GameSystem {
  play: PlayStage | null = null;
  /** Seconds of play in this save. */
  playtime = 0;
  private readonly simSig = signal<Sim | null>(null);
  private readonly mapSig = signal<MapData | null>(null);
  private readonly playerSig = signal<PlayerPose | null>(null);
  private readonly routeSig = signal<RouteView | null>(null);
  private readonly policeSig = signal<readonly PatrolMark[]>([]);
  /** What the interface's game apps read (see `bridge.ts`). */
  readonly bridge: GameBridge = { sim: this.simSig, map: this.mapSig, player: this.playerSig, route: this.routeSig, police: this.policeSig };
  /** A waypoint the player set by hand; it wins over the objective's place until cleared. */
  private manualTarget: PlaceId | Vec2 | null = null;
  /** The target the GPS currently routes to (manual, or the objective's place). */
  private routeTarget: PlaceId | Vec2 | null = null;
  private router: Router | null = null;
  private poseAcc = 0;
  private rerouteAcc = 0;
  /**
   * Show the title card when play starts. Automated runs turn it off: the card holds a cutscene
   * input context and the UI caps its timers at 0.1 s per update, so large manual steps barely
   * advance it.
   */
  titleCards = true;
  private ui: UiApi | null = null;
  private hud: HudBridge | null = null;
  private photo: PhotoMode | null = null;
  private property: PropertyController | null = null;
  private feedback: SimFeedback | null = null;
  private director: PrologueDirector | null = null;
  private npcs: Npcs | null = null;
  private shops: ShopCounters | null = null;
  private meetups: Meetups | null = null;
  private patrols: Patrols | null = null;
  private policeAcc = 0;
  private gps: GpsLine | null = null;
  /** The player is thumbing the phone (the actor plays the texting loop). */
  private texting = false;
  private simAcc = 0;
  private autosaveAcc = 0;
  private readonly simWorld: SimWorldInput = {
    day: 1, hours: 18.7, weather: 'clear', district: null, place: null, insideProperty: null, streetHeat: 0, inVehicle: false, busy: false,
  };

  private world: World | null = null;

  constructor(private readonly game: Game, private readonly characters: CharacterFactory | null) {}

  /** The city, once it has been built behind the loading screen. */
  attachWorld(world: World): void {
    this.world = world;
    this.router = new Router(world.graph);
    this.mapSig.value = buildMapData(world.graph);
  }

  get sim(): Sim | null {
    return this.simSig.peek();
  }

  set sim(s: Sim | null) {
    this.simSig.value = s;
  }

  private requireWorld(): World {
    if (!this.world) throw new Error('session used before the world was built');
    return this.world;
  }

  attachUi(ui: UiApi): void {
    this.ui = ui;
    this.hud = new HudBridge(ui, this.game);
    this.photo = new PhotoMode(this.game, ui, {
      characters: () => (this.play?.actor ? [this.play.actor.root] : []),
    });
    this.game.systems.push(this.photo);
    const photo = this.photo;
    extendHarness({
      photoMode: () => {
        this.enterPhotoMode();
        return photo.isActive;
      },
      photoSet: (key: keyof PhotoModeState, value: never) => photo.controls.set(key, value),
      photoCapture: async () => (await photo.controls.capture())?.size ?? 0,
      photoExit: () => photo.controls.exit(),
      session: () => ({ playing: !!this.play, photo: photo.isActive, playtime: Math.round(this.playtime), hasSim: !!this.sim }),
      save: (slot: SlotId) => {
        const r = this.saveSlot(slot);
        return r.ok ? { ok: true, location: r.value.location, thumb: (r.value.thumb ?? '').length } : { ok: false, error: r.error };
      },
      load: (slot: SlotId) => this.loadSlot(slot),
      simPeek: () => {
        const sim = this.sim;
        if (!sim) return null;
        const st = sim.state;
        return {
          cash: st.money.dirty, clean: st.money.clean, rank: st.progression.rank, xp: st.progression.xp,
          plants: Object.values(st.plants).map((p) => ({ id: p.id, pot: p.pot, strain: p.strain, growth: Math.round(p.growth * 100) / 100, water: Math.round(p.water * 100) / 100, food: Math.round(p.food * 100) / 100 })),
          supplies: st.supplies, stash: st.properties.ofelias.stash, bag: st.bag, prologue: sim.query.prologue(), objective: sim.query.objective(),
        };
      },
      simCmd: (name: string, ...args: unknown[]) => (this.sim?.cmd as unknown as Record<string, (...a: unknown[]) => unknown>)[name]?.(...args),
      simDev: (name: string, ...args: unknown[]) => (this.sim?.dev as unknown as Record<string, (...a: unknown[]) => unknown>)[name]?.(...args),
      setWaypoint: (t: Vec2 | string | null) => this.setWaypoint(t),
      /** A JSON copy of part of the sim state, e.g. simGet('requests') or simGet('story', 'beats'). */
      simGet: (...path: string[]) => {
        let v: unknown = this.sim?.state;
        for (const k of path) v = (v as Record<string, unknown> | undefined)?.[k];
        return v === undefined ? null : JSON.parse(JSON.stringify(v));
      },
      /** Customers waiting at meetups. */
      meetups: () => this.meetups?.debugState() ?? [],
      /** Patrol cars on the road, and the prologue's scripted scenes. */
      patrols: () => this.patrols?.debugState() ?? [],
      director: () => this.director?.debugState() ?? null,
      /** QA: let an AI drive the player's car along the GPS route at `speed` m/s (0 hands back). */
      autopilot: (speed: number) => {
        const play = this.play, route = this.routeSig.peek();
        if (!play) return false;
        play.autopilot = null;
        if (speed <= 0 || play.mode !== 'vehicle' || !play.vehicle || !route) return false;
        play.autopilot = new Driver(play.vehicle, lanePath(route.points, route.lanes), speed);
        return true;
      },
      autopilotState: () => {
        const d = this.play?.autopilot;
        return d ? { progress: Math.round(d.progress), length: Math.round(d.length), done: d.done } : null;
      },
      /** A place's meeting spot. */
      placeSpot: (id: PlaceId) => PLACE_SPOTS[id] ?? null,
      /** Shop counter, clerk and door spots in the Flats. */
      shopSpots: () => ({ sodAlmighty: SOD_ALMIGHTY_SPOTS, mamaYolis: MAMA_YOLIS_SPOTS }),
      /** Where Ofelia's pots and bench are, for QA to walk up to them. */
      property: () => this.property?.debugState() ?? null,
      gps: () => {
        const r = this.routeSig.peek();
        const a = r?.points[0], b = r?.points[Math.min(1, (r?.points.length ?? 1) - 1)];
        return {
          route: r && a && b ? { label: r.label, remaining: Math.round(r.remaining), points: r.points.length, start: { x: a[0], z: a[1], yaw: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) } } : null,
          visible: this.gps?.mesh.visible ?? false,
          revealing: this.gps?.isRevealing ?? false,
        };
      },
    });
  }

  /** Show the attract camera behind the main menu. */
  enterMenu(): void {
    this.endPlay();
    this.play = null;
    this.sim = null;
    this.game.setStage(new MenuStage(this.game.ctx, this.requireWorld()));
    this.game.ctx.input.setBaseContext('menu');
    if (this.ui) {
      this.ui.hud.visible.value = false;
      this.ui.showFrontend('mainMenu');
    }
  }

  // ── GameSystem ─────────────────────────────────────────────────────────────

  fixed(dt: number): void {
    const sim = this.sim, play = this.play;
    if (!sim || !play) return;
    this.simAcc += dt;
    if (this.simAcc < SIM_STEP) return;
    const step = this.simAcc;
    this.simAcc = 0;
    const w = this.simWorld;
    const game = this.game;
    w.day = game.clock.day;
    w.hours = clockHours(game.clock);
    w.weather = game.weather;
    const p = play.mode === 'vehicle' && play.vehicle ? play.vehicle.position : play.player.position;
    w.district = districtAt(p.x, p.z);
    const inside = this.world?.interiors.at(p.x, p.y + 0.5, p.z) ?? null;
    w.insideProperty = inside && (PROPERTY_IDS as readonly string[]).includes(inside.place) ? (inside.place as PropertyId) : null;
    w.place = inside?.place ?? placeAt(p.x, p.z);
    w.inVehicle = play.mode === 'vehicle';
    w.busy = play.mode === 'entering' || play.mode === 'exiting';
    try {
      sim.tick(step, w);
    } catch (err) {
      log.error('sim', 'tick failed', err);
    }
  }

  update(dt: number, _alpha: number, dtReal: number): void {
    const ui = this.ui;
    if (!ui) return;
    // Menus and Photo Mode stop the clock; the phone slows it.
    const loop = this.game.loop;
    const photo = this.photo?.isActive ?? false;
    if (loop) loop.timeScale = ui.pausesWorld.value || photo ? 0 : ui.top.value === 'phone' ? 0.2 : 1;
    if (this.play && !photo && ui.top.value === null && ui.hud.visible.value && this.game.ctx.input.pressed('photoMode')) this.enterPhotoMode();
    if (this.play && dt > 0) {
      this.playtime += dt;
      this.autosaveAcc += dt;
      if (this.autosaveAcc > AUTOSAVE_SECONDS && this.play.mode !== 'entering' && this.play.mode !== 'exiting') {
        this.autosaveAcc = 0;
        const res = this.saveSlot('auto');
        if (!res.ok) log.warn('save', `autosave skipped: ${res.error}`);
      }
    }
    this.feedback?.update(dtReal);
    if (this.property && this.sim) this.property.update(dt);
    this.director?.update(dt);
    if (this.play) this.shops?.update(this.play.player.position);
    this.meetups?.update(dt);
    this.npcs?.update(dt, this.game.ctx.gfx.camera.position);
    this.updatePolice(dt, dtReal);
    this.updateTexting();
    this.updateNavigation(dtReal);
    const gps = this.gps, play = this.play;
    if (gps && play) {
      const route = this.routeSig.peek();
      const at = play.mode === 'vehicle' && play.vehicle ? play.vehicle.position : play.player.position;
      gps.setRoute(route?.points ?? null, route?.lanes ?? null, route ? targetKey(route.target) : '', at);
      gps.suppressed = photo;
      gps.holdReveal = ui.top.value === 'phone';
      gps.update(dtReal, at);
    }
    const world = this.world, post = this.game.ctx.gfx.post;
    if (world) {
      const c = this.game.ctx.gfx.camera.position;
      post.indoor = damp(post.indoor, world.interiors.at(c.x, c.y, c.z) ? 1 : 0, 5, dtReal);
    }
    this.hud?.update(dtReal, this.play, this.sim, this.routeSig.peek());
  }

  /** Patrol cars: drive them, show them on the maps (5 Hz) and their curiosity on the heat dial. */
  private updatePolice(dt: number, dtReal: number): void {
    const patrols = this.patrols;
    if (!patrols) {
      if (this.policeSig.peek().length) this.policeSig.value = [];
      return;
    }
    patrols.update(dt, this.game.ctx.gfx.camera.position);
    this.policeAcc += dtReal;
    if (this.policeAcc >= 0.2 || (patrols.all.length === 0) !== (this.policeSig.peek().length === 0)) {
      this.policeAcc = 0;
      this.policeSig.value = patrols.poses().map((p) => ({ ...p, range: PATROL_SIGHT, fov: PATROL_FOV }));
    }
    const hud = this.ui?.hud;
    const heat = Math.round(patrols.curiosity * 20) / 20;
    if (hud && hud.heat.peek() !== heat) hud.heat.value = heat;
  }

  /** Player pose for the maps (10 Hz) and the GPS: follow the objective, re-route when strayed. */
  private updateNavigation(dtReal: number): void {
    const play = this.play;
    if (!play) {
      if (this.playerSig.peek()) this.playerSig.value = null;
      if (this.routeSig.peek()) this.routeSig.value = null;
      return;
    }
    const inVehicle = play.mode === 'vehicle' && !!play.vehicle;
    const p = inVehicle ? play.vehicle!.position : play.player.position;
    const yaw = inVehicle ? play.vehicle!.yaw : play.player.yaw;
    this.poseAcc += dtReal;
    if (this.poseAcc >= 0.1) {
      this.poseAcc = 0;
      this.playerSig.value = { x: p.x, z: p.z, yaw, inVehicle };
    }
    // The objective's place routes the GPS unless the player set their own waypoint.
    const objectivePlace = this.sim?.query.objective()?.place ?? null;
    const target = this.manualTarget ?? objectivePlace;
    const changed = !sameTarget(target, this.routeTarget);
    this.rerouteAcc += dtReal;
    const route = this.routeSig.peek();
    if (!target) {
      this.routeTarget = null;
      if (route) this.routeSig.value = null;
      return;
    }
    const goal = typeof target === 'string' ? PLACE_SPOTS[target] : target;
    const goalX = goal.x, goalZ = goal.z;
    // Arrived: the line has done its job.
    const radius = typeof target === 'string' ? PLACE_SPOTS[target as PlaceId].radius : 12;
    if (Math.hypot(p.x - goalX, p.z - goalZ) < radius) {
      if (route) this.routeSig.value = null;
      this.routeTarget = target;
      if (this.manualTarget && sameTarget(this.manualTarget, target)) this.manualTarget = null;
      return;
    }
    const strayed = route ? distanceToPolyline(p.x, p.z, route.points) > 30 : true;
    if (changed || (strayed && this.rerouteAcc > 1.5) || this.rerouteAcc > 4) {
      this.rerouteAcc = 0;
      this.routeTarget = target;
      const r = this.router?.route(p.x, p.z, goalX, goalZ) ?? null;
      const label = typeof target === 'string' ? PLACES[target as PlaceId]?.name ?? 'Waypoint' : 'Waypoint';
      this.routeSig.value = r ? { target, label, points: r.points, lanes: r.lanes, remaining: r.length } : null;
    } else if (route) {
      const remaining = remainingAlong(p.x, p.z, route.points);
      if (Math.abs(remaining - route.remaining) > 5) this.routeSig.value = { ...route, remaining };
    }
  }

  // ── session ────────────────────────────────────────────────────────────────

  newGame(options: NewGameOptions): void {
    const look = PLAYER_LOOKS[options.look] ?? PLAYER_LOOKS[0]!;
    const appearance: Appearance = { ...look.base, outfit: look.outfits[options.palette] ?? look.outfits[0] };
    const seed = (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0;
    this.sim = createSim({ seed, difficulty: options.difficulty, bus: this.game.ctx.bus });
    // The story opens at 6:40 PM; the `time` URL flag overrides it for look reviews.
    this.game.setTime(this.game.ctx.flags.time ?? 18 + 40 / 60);
    this.game.clock.day = 1;
    this.game.setWeather('clear');
    this.playtime = 0;
    this.startPlay(appearance, null);
  }

  continueGame(): void {
    const latest = this.game.ctx.saves.latest();
    if (latest) this.loadSlot(latest.slot);
  }

  loadSlot(slot: SlotId): void {
    const res = this.game.ctx.saves.read<SimState, WorldSave>(slot);
    if (!res.ok) {
      this.ui?.toast({ kind: 'danger', title: 'That save could not be read', body: res.error === 'newer' ? 'It was made by a newer version.' : 'The file is damaged.' });
      return;
    }
    const { data, recovered } = res.value;
    this.sim = loadSim(data.sim, this.game.ctx.bus);
    const w = data.world;
    this.game.clock.day = w.day;
    this.game.setTime(w.hours);
    this.game.setWeather(isWeather(w.weather) ? w.weather : 'clear');
    this.playtime = data.meta.playtime;
    this.startPlay(w.appearance, w);
    if (recovered) this.ui?.toast({ kind: 'warning', title: 'Loaded the backup copy', body: 'The newest save was damaged.' });
  }

  saveSlot(slot: SlotId): Result<SaveMeta, 'quota' | 'verify' | 'unsafe'> {
    const sim = this.sim, play = this.play;
    if (!sim || !play || play.mode === 'entering' || play.mode === 'exiting') return fail('unsafe');
    const v = play.mode === 'vehicle' ? play.vehicle : null;
    const p = play.player.position;
    const world: WorldSave = {
      appearance: play.appearance,
      player: { x: p.x, y: p.y, z: p.z, yaw: play.player.yaw },
      vehicle: v ? { id: v.def.id as VehicleId, x: v.position.x, z: v.position.z, yaw: v.yaw } : null,
      flow: play.flow.value,
      weather: this.game.weather,
      day: this.game.clock.day,
      hours: clockHours(this.game.clock),
    };
    const at = v ? v.position : p;
    const meta = {
      ...simSaveMeta(sim, Math.round(this.playtime)),
      day: this.game.clock.day,
      clockHours: clockHours(this.game.clock),
      location: DISTRICTS[districtAt(at.x, at.z)].name,
      thumb: this.game.ctx.gfx.thumbnail(192, 108),
      savedAt: Date.now(),
    };
    return this.game.ctx.saves.write(slot, meta, sim.serialize(), world);
  }

  deleteSlot(slot: SlotId): void {
    this.game.ctx.saves.remove(slot);
  }

  exportSlot(slot: SlotId): void {
    const res = this.game.ctx.saves.exportText(slot);
    if (!res.ok) {
      this.ui?.toast({ kind: 'danger', title: 'Nothing to export in that slot' });
      return;
    }
    const blob = new Blob([res.value], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hothouse-${slot === 'auto' ? 'autosave' : `slot-${slot}`}.hothouse`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  importSave(text: string, slot: SlotId): Result<SaveMeta, string> {
    return this.game.ctx.saves.importText(text, slot);
  }

  quitToMenu(): void {
    if (this.play) {
      const res = this.saveSlot('auto');
      if (!res.ok) log.warn('save', `autosave on quit skipped: ${res.error}`);
    }
    this.enterMenu();
  }

  quitGame(): void {
    if (this.play) this.saveSlot('auto');
    this.setFullscreen(false);
    this.ui?.showFrontend('goodbye');
  }

  // ── flow ───────────────────────────────────────────────────────────────────

  pause(): void {
    this.ui?.openPause();
  }

  resume(): void {
    this.ui?.closePause();
  }

  retry(): void {
    // Respawn on foot at the last safe spot: beside the car if there is one.
    const play = this.play;
    if (!play) return;
    play.respawn();
  }

  skipCutscene(): void {
    this.ui?.closeAll();
  }

  setFullscreen(on: boolean): void {
    const doc = document;
    if (on && !doc.fullscreenElement) void doc.documentElement.requestFullscreen?.().catch(() => undefined);
    if (!on && doc.fullscreenElement) void doc.exitFullscreen?.().catch(() => undefined);
  }

  // ── navigation and time ────────────────────────────────────────────────────

  setWaypoint(target: Vec2 | string | null): void {
    if (typeof target === 'string' && !(target in PLACE_SPOTS)) return;
    this.manualTarget = target as PlaceId | Vec2 | null;
    this.rerouteAcc = 10;
  }

  fastTravel(propertyId: string): Result<void, TravelError> {
    const sim = this.sim;
    if (!sim || !this.play) return fail('unavailable');
    const owned = (sim.state.properties as Record<string, { owned?: boolean } | undefined>)[propertyId];
    if (!owned?.owned) return fail('locked');
    return fail('unavailable');
  }

  callVehicle(_vehicleId: string): Result<void, TravelError> {
    return this.sim && this.play ? fail('locked') : fail('unavailable');
  }

  chauffeurTo(_target: string): Result<void, TravelError> {
    return this.sim && this.play ? fail('locked') : fail('unavailable');
  }

  waitUntil(hours: number): Result<void, TravelError> {
    const sim = this.sim;
    if (!sim || !this.play) return fail('unavailable');
    if (this.play.mode !== 'foot') return fail('unavailable');
    const report = sim.waitUntil(hours);
    if (report.seconds <= 0) return fail('mission');
    this.game.clock.day = sim.state.clock.day;
    this.game.clock.t = dayTFromHours(sim.state.clock.hours);
    this.game.setTime(sim.state.clock.hours);
    return done;
  }

  // ── modes ──────────────────────────────────────────────────────────────────

  enterPhotoMode(): void {
    if (this.play && this.play.mode !== 'entering' && this.play.mode !== 'exiting') this.photo?.open();
  }

  enterBuildMode(): Result<void, 'notInProperty'> {
    return fail('notInProperty');
  }

  /** Time a short run of frames and apply the preset the hardware can hold at 60 fps. */
  async runBenchmark(): Promise<string> {
    const gfx = this.game.ctx.gfx;
    const tiers: QualityTier[] = ['ultra', 'high', 'medium', 'low'];
    const original = gfx.quality;
    let chosen: QualityTier = 'low';
    for (const tier of tiers) {
      gfx.applyQuality(profileForTier(tier));
      const ms = await timeFrames(gfx, 24);
      if (ms < 14.5) {
        chosen = tier;
        break;
      }
    }
    gfx.applyQuality(original);
    if (chosen !== 'potato') applyPreset(this.game.ctx.settings, chosen);
    return chosen;
  }

  // ── internals ──────────────────────────────────────────────────────────────

  /** The actor thumbs the phone while it is open on foot. */
  private updateTexting(): void {
    const play = this.play, actor = play?.actor;
    const want = !!actor && play!.mode === 'foot' && this.ui?.top.value === 'phone';
    if (want === this.texting) return;
    this.texting = want;
    if (want) actor!.play('phoneText', { loop: true, fadeIn: 0.2 });
    else actor?.stop('phoneText', 0.25);
  }

  /** Tear down everything that belongs to one game in play. */
  private endPlay(): void {
    this.director?.dispose();
    this.director = null;
    this.meetups?.dispose();
    this.meetups = null;
    this.patrols?.dispose();
    this.patrols = null;
    this.policeSig.value = [];
    if (this.ui) this.ui.hud.heat.value = 0;
    this.shops?.dispose();
    this.shops = null;
    this.npcs?.dispose();
    this.npcs = null;
    this.property?.dispose();
    this.property = null;
    this.feedback?.dispose();
    this.feedback = null;
    this.gps?.dispose();
    this.gps = null;
    this.texting = false;
  }

  private startPlay(appearance: Appearance, restore: WorldSave | null): void {
    this.endPlay();
    // New games begin in Ofelia's greenhouse beside the ripe plant, the Gator out front; loads
    // resume where the save left off (the Gator waits at home unless it is the car in use).
    const gator = { id: 'gator' as VehicleId, ...OFELIAS.gator };
    const start: PlayStart = restore
      ? restore.vehicle
        ? { kind: 'vehicle', id: restore.vehicle.id, x: restore.vehicle.x, z: restore.vehicle.z, yaw: restore.vehicle.yaw, parked: restore.vehicle.id === 'gator' ? [] : [gator] }
        : { kind: 'foot', x: restore.player.x, z: restore.player.z, yaw: restore.player.yaw, parked: [gator] }
      : { kind: 'foot', x: OFELIAS.spawn.x, z: OFELIAS.spawn.z, yaw: OFELIAS.spawn.yaw, parked: [gator] };
    const play = new PlayStage(this.game.ctx, this.requireWorld(), this.characters, appearance, start);
    this.game.setStage(play);
    this.play = play;
    this.simAcc = 0;
    this.autosaveAcc = 0;
    if (restore) play.flow.value = Math.min(1, Math.max(0, restore.flow));
    const sim = this.sim;
    if (sim && this.ui) this.feedback = new SimFeedback(this.game.ctx.bus, sim, this.ui);
    if (sim) this.property = new PropertyController(this.game.ctx, play, sim, this.ui, this.feedback);
    this.npcs = new Npcs(this.game.ctx.gfx.scene, this.game.ctx.physics, this.characters);
    if (sim) this.shops = new ShopCounters(this.game.ctx, sim, this.ui, play.interactions, this.npcs);
    const patrols = new Patrols(this.game.ctx, play, this.characters);
    this.patrols = patrols;
    if (sim) {
      const meetups = new Meetups(this.game.ctx, play, sim, this.ui, this.npcs);
      // Patrols care about deals in sight; a witnessed sale makes the witness curious outright.
      meetups.witness = (x, y, z) => !!patrols.witnesses(x, y, z);
      meetups.onStreetHeat = (_amount, x, y, z) => {
        const w = patrols.witnesses(x, y, z);
        if (w) patrols.notice(w, 1, 1);
      };
      patrols.dealing = () => meetups.dealing;
      this.meetups = meetups;
    }
    this.gps = new GpsLine(this.game.ctx.physics, this.game.ctx.gfx.shared);
    this.game.ctx.gfx.scene.add(this.gps.mesh);
    this.hud?.bind(play);
    // After the HUD binds: the director chains onto its Flow callouts.
    const world = this.requireWorld();
    if (sim) {
      this.director = new PrologueDirector(this.game, play, sim, this.ui, {
        patrols, router: this.router, route: () => this.routeSig.peek(),
        indoors: () => {
          const c = this.game.ctx.gfx.camera.position;
          return world.interiors.at(c.x, c.y, c.z) !== null;
        },
      });
    }
    const ui = this.ui;
    if (ui) {
      ui.showFrontend('none');
      ui.hud.visible.value = true;
      const hours = clockHours(this.game.clock);
      const h12 = ((Math.floor(hours) + 11) % 12) + 1;
      const mins = String(Math.floor((hours % 1) * 60)).padStart(2, '0');
      if (this.titleCards) void ui.titleCard({ title: 'Halcyon Bay', subtitle: `Day ${this.game.clock.day} · ${h12}:${mins} ${hours < 12 ? 'AM' : 'PM'}` });
    }
  }
}

function isWeather(w: string): w is 'clear' | 'hazy' | 'overcast' | 'rain' | 'storm' | 'hurricane' {
  return ['clear', 'hazy', 'overcast', 'rain', 'storm', 'hurricane'].includes(w);
}

/** Mean frame time (ms) of `n` synchronous renders. */
async function timeFrames(gfx: { render(dt: number): void }, n: number): Promise<number> {
  gfx.render(0);
  await new Promise((r) => requestAnimationFrame(r));
  const t0 = performance.now();
  for (let i = 0; i < n; i++) gfx.render(1 / 60);
  return (performance.now() - t0) / n;
}

/** A stable key for a GPS destination (a place id, or a waypoint rounded to the metre). */
function targetKey(t: PlaceId | Vec2): string {
  return typeof t === 'string' ? t : `${Math.round(t.x)},${Math.round(t.z)}`;
}

function sameTarget(a: PlaceId | Vec2 | null, b: PlaceId | Vec2 | null): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a === 'string' || typeof b === 'string') return false;
  return a.x === b.x && a.z === b.z;
}

/** Shortest distance from a point to a polyline. */
function distanceToPolyline(x: number, z: number, pts: readonly RoutePoint[]): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1]!, [bx, bz] = pts[i]!;
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
}

/** Metres from the point's projection onto the polyline to its end. */
function remainingAlong(x: number, z: number, pts: readonly RoutePoint[]): number {
  let best = Infinity, bestSeg = 0, bestT = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1]!, [bx, bz] = pts[i]!;
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) {
      best = d;
      bestSeg = i;
      bestT = t;
    }
  }
  let rem = 0;
  for (let i = bestSeg; i < pts.length; i++) {
    const seg = Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
    rem += i === bestSeg ? seg * (1 - bestT) : seg;
  }
  return rem;
}
