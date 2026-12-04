import { Vector3 } from 'three';
import { STRAINS, type BaseStrainId } from '@/content/strains';
import type { MixResult, PlantId, PlantState, PotId, Sim, SnipGrade } from '@/sim';
import type { SnipPlantSpec, UiApi } from '@/ui/api';
import { OFELIAS } from '@/world/landmarks/Ofelias';
import type { GameContext } from './Game';
import type { PlayStage } from './PlayStage';
import type { SimFeedback } from './SimFeedback';
import { PropertyView, type GridFrame } from './property/PropertyView';

/** Ofelia's grid in the world: grid x runs north (−Z), grid y east (+X). */
export const OFELIAS_FRAME: GridFrame = { x0: OFELIAS.grid.x0, z0: OFELIAS.grid.z0, y: OFELIAS.floor, yaw: Math.PI / 2, w: OFELIAS.grid.w, h: OFELIAS.grid.h };

/** Most plants one snip chain takes, and how far from the first plant it reaches (m). */
const CHAIN_MAX = 6;
const CHAIN_REACH = 7;
/** Seconds of shaking at the bench before the reveal card. */
const SHAKE_SECONDS = 1.35;

const _p = new Vector3();

interface Cue {
  at: number;
  run: () => void;
}

/**
 * The player's grow-op at home: draws Ofelia's layout and plants from the sim and turns presses
 * into sim commands with feedback. Harvest opens the snip chain over every ripe plant in reach;
 * the workbench opens mixing, plays the shake and the reveal, and hands over to the brand editor
 * when the story asks for a name.
 */
export class PropertyController {
  readonly view: PropertyView;
  /** A snip chain or a mix is under way: the pots and the bench ignore presses. */
  private busy = false;
  private clock = 0;
  private cues: Cue[] = [];
  private release: (() => void) | null = null;

  constructor(
    private readonly ctx: GameContext,
    private readonly play: PlayStage,
    private readonly sim: Sim,
    private readonly ui: UiApi | null,
    private readonly feedback: SimFeedback | null = null,
  ) {
    this.view = new PropertyView(ctx.kit, ctx.physics, 'ofelias', OFELIAS_FRAME, play.interactions, {
      harvest: (plant) => this.harvest(plant),
      plantPot: (pot) => this.plantPot(pot),
      tend: (plant) => this.tend(plant),
      workbench: () => this.workbench(),
      shelf: () => this.ui?.openPhone('stash'),
    });
    ctx.gfx.scene.add(this.view.group);
    this.view.sync(sim);
  }

  update(dt: number): void {
    this.clock += dt;
    if (this.cues.length) {
      const due = this.cues.filter((c) => c.at <= this.clock);
      this.cues = this.cues.filter((c) => c.at > this.clock);
      for (const c of due) c.run();
    }
    this.view.sync(this.sim);
    const play = this.play;
    const held = !this.busy && play.mode === 'foot' && this.ctx.input.down('interact');
    this.view.update(dt, this.sim, play.player.position, held);
  }

  /** True while a harvest or a mix holds the player at the bench or the pots. */
  get isBusy(): boolean {
    return this.busy;
  }

  private after(seconds: number, run: () => void): void {
    this.cues.push({ at: this.clock + seconds, run });
  }

  private where(plant: PlantId): Vector3 {
    const st = this.sim.state.plants[plant];
    const at = st ? this.view.potPosition(st.pot) : null;
    return at ? _p.copy(at) : _p.copy(this.play.player.position);
  }

  /** Turn the player toward a point (the plant, the bench). */
  private face(x: number, z: number): void {
    const p = this.play.player.position;
    const dx = x - p.x, dz = z - p.z;
    if (dx * dx + dz * dz < 1e-4) return;
    this.play.player.yaw = Math.atan2(-dx, -dz);
  }

  /** Hold the player still (no walking, no phone) until `free`. */
  private hold(): void {
    this.release?.();
    this.release = this.ctx.input.pushContext('none');
  }

  private free(): void {
    this.release?.();
    this.release = null;
  }

  // ── harvest ────────────────────────────────────────────────────────────────

  /** The chosen plant first, then the nearest other ripe plants within reach. */
  private ripeChain(first: PlantId): PlantState[] {
    const head = this.sim.state.plants[first];
    if (!head || head.growth < 1) return [];
    const a = this.view.potPosition(head.pot);
    const rest: Array<{ st: PlantState; d: number }> = [];
    for (const st of Object.values(this.sim.state.plants) as PlantState[]) {
      if (st.id === first || st.property !== head.property || st.growth < 1) continue;
      const b = this.view.potPosition(st.pot);
      const d = a && b ? a.distanceTo(b) : Infinity;
      if (d <= CHAIN_REACH) rest.push({ st, d });
    }
    rest.sort((x, y) => x.d - y.d);
    return [head, ...rest.slice(0, CHAIN_MAX - 1).map((r) => r.st)];
  }

  private harvest(plant: PlantId): void {
    if (this.busy) return;
    const chain = this.ripeChain(plant);
    if (!chain.length) return;
    const ui = this.ui;
    if (!ui) {
      // No interface (automated runs): hold-to-harvest grading.
      this.reap(chain.map((st) => ({ id: st.id, grades: [] })));
      return;
    }
    const specs: SnipPlantSpec[] = chain.map((st) => {
      const def = this.sim.query.strainDef(st.strain);
      return { id: st.id, name: def?.name ?? 'Plant', color: def?.look.petal ?? '#FF3D8B', beats: 3 + Math.round((def?.look.bushiness ?? 0.5) * 2) };
    });
    this.busy = true;
    const at = this.where(chain[0]!.id);
    this.face(at.x, at.z);
    const actor = this.play.actor;
    actor?.lookAt(at.clone().setY(at.y + 0.4));
    actor?.play('kneelWork', { loop: true, fadeIn: 0.25 });
    void ui.openSnipChain({ plants: specs, combo: this.sim.state.progression.snipStreak }).then((res) => {
      actor?.stop('kneelWork', 0.3);
      actor?.lookAt(null);
      this.busy = false;
      if (res.plants.length) this.reap(res.plants);
    });
  }

  /** Harvest each plant with its grades; one toast sums the chain. */
  private reap(plants: ReadonlyArray<{ id: PlantId; grades: readonly SnipGrade[] }>): void {
    const audio = this.ctx.audio;
    const got = new Map<string, number>();
    let xp = 0, stars = 0, n = 0, perfect = 0, peak = 0;
    let to: 'bag' | 'stash' = 'bag';
    let failure: string | null = null;
    plants.forEach((p, i) => {
      const at = this.where(p.id).clone();
      const res = this.sim.cmd.harvest(p.id, p.grades);
      if (!res.ok) {
        failure = res.detail ?? 'Could not harvest that plant';
        return;
      }
      const r = res.value;
      const name = this.sim.state.products[r.product]?.name ?? 'Harvest';
      got.set(name, (got.get(name) ?? 0) + r.units);
      xp += r.xp;
      stars += r.stars;
      n += 1;
      to = r.to;
      if (r.timing === 'peak') peak += 1;
      if (p.grades.includes('perfect')) perfect += 1;
      this.after(i * 0.12, () => {
        audio.sfx(p.grades.every((g) => g === 'perfect') && p.grades.length ? 'snipPerfect' : 'snip', { x: at.x, y: at.y + 0.4, z: at.z });
        audio.sfx('bagIt', { x: at.x, y: at.y, z: at.z, volume: 0.8 });
      });
    });
    const ui = this.ui;
    if (!ui) return;
    if (!n) {
      if (failure) ui.toast({ kind: 'warning', icon: 'scissors', title: failure });
      return;
    }
    const lines = [...got].map(([name, units]) => `+${units} ${name}`);
    const avg = Math.max(1, Math.round(stars / n));
    const timing = n === 1 ? (peak ? 'Picked at peak' : 'Off the peak') : `${peak} of ${n} at peak`;
    const extra = perfect ? `  ·  ${perfect === n ? 'Perfect snips' : `${perfect} perfect`}` : '';
    ui.toast({
      kind: 'success', icon: 'scissors', key: 'harvest',
      title: lines.join(' · '),
      body: `${'★'.repeat(avg)}  ·  ${timing}${extra}  ·  to your ${to === 'bag' ? 'Go-Bag' : 'stash'}`,
      deltas: xp > 0 ? [{ label: 'XP', value: xp, format: 'int' }] : undefined,
    });
  }

  // ── tend and plant ─────────────────────────────────────────────────────────

  private tend(plant: PlantId): boolean {
    if (this.busy) return false;
    const res = this.sim.cmd.tend(plant);
    if (!res.ok) return false;
    const r = res.value;
    if (!r.watered && !r.fed && !r.pruned) return false;
    const at = this.where(plant);
    const audio = this.ctx.audio;
    if (r.watered) audio.sfx('water', { x: at.x, y: at.y, z: at.z });
    audio.sfx('leafPerk', { x: at.x, y: at.y, z: at.z, intensity: 0.7 });
    for (let i = 0; i < r.cleared; i++) audio.sfx('needPop', { x: at.x, y: at.y + 0.5, z: at.z, intensity: 0.5 + i * 0.15 });
    return true;
  }

  /** Plant the pot with the best seeds on hand (one press; Plant All lives on the phone). */
  private plantPot(pot: PotId): void {
    if (this.busy) return;
    const seeds = Object.entries(this.sim.state.supplies)
      .filter(([k, n]) => k.startsWith('seed:') && (n ?? 0) > 0)
      .map(([k]) => k.slice(5) as BaseStrainId)
      .filter((id) => !!STRAINS[id])
      .sort((a, b) => STRAINS[b]!.value - STRAINS[a]!.value);
    const strain = seeds[0];
    if (!strain) {
      this.ui?.toast({ kind: 'info', icon: 'seedling', key: 'noSeeds', title: 'No seeds', body: 'Sod Almighty on Palmetto Parkway sells them.' });
      return;
    }
    const res = this.sim.cmd.plant('ofelias', pot, strain);
    if (!res.ok) {
      this.ui?.toast({ kind: 'warning', icon: 'seedling', title: res.detail ?? 'Could not plant here' });
      return;
    }
    const at = this.view.potPosition(pot) ?? this.play.player.position;
    this.face(at.x, at.z);
    this.play.actor?.play('putdown', { fadeIn: 0.12 });
    this.ctx.audio.sfx('plantSeed', { x: at.x, y: at.y, z: at.z });
  }

  // ── the workbench ──────────────────────────────────────────────────────────

  private workbench(): void {
    if (this.busy) return;
    const ui = this.ui;
    if (!ui) return;
    this.busy = true;
    const bench = this.view.benchPosition();
    if (bench) this.face(bench.x, bench.z);
    void ui.openMixing({ property: 'ofelias' }).then((choice) => {
      if (choice.kind !== 'mix') {
        this.busy = false;
        return;
      }
      // The reveal card shows any discovery: no toast on top of it.
      this.feedback?.hush('book');
      const res = this.sim.cmd.mix('ofelias', choice.base, choice.additives, choice.qty);
      if (!res.ok) {
        this.busy = false;
        ui.toast({ kind: 'warning', icon: 'beaker', title: res.detail ?? 'That mix did not take' });
        return;
      }
      this.shake(choice.additives.length, res.value);
    });
  }

  /** Additives drop in one by one, the jar shakes, then the reveal card (and the brand, once). */
  private shake(additives: number, result: MixResult): void {
    const ui = this.ui!;
    const audio = this.ctx.audio;
    const actor = this.play.actor;
    const bench = this.view.benchPosition() ?? this.play.player.position;
    const at = { x: bench.x, y: bench.y + 1, z: bench.z };
    this.hold();
    actor?.lookAt(new Vector3(at.x, at.y, at.z));
    actor?.play('benchWork', { loop: true, fadeIn: 0.2 });
    for (let i = 0; i < additives; i++) this.after(0.1 + i * 0.22, () => audio.sfx('dropAdditive', { ...at, pitch: 1 + i * 0.08 }));
    const shakeAt = 0.15 + additives * 0.22;
    this.after(shakeAt, () => audio.sfx('shake', at));
    this.after(shakeAt + SHAKE_SECONDS, () => {
      actor?.stop('benchWork', 0.25);
      actor?.lookAt(null);
      audio.sfx('reveal', at);
      this.free();
      void ui.mixReveal(result).then(() => {
        this.busy = false;
        // The story's next step is the brand: hand straight over while the moment is warm.
        if (this.sim.query.prologue().beat === 'brandNamed' && !this.sim.state.brand) void ui.openBrandEditor();
      });
    });
  }

  /** Plants (with pot positions) and the bench, for the test harness. */
  debugState(): {
    busy: boolean; bench: number[] | null; pots: Array<{ id: string; at: number[]; plant: string | null }>; plants: Array<{ id: string; growth: number; at: number[] | null }>;
  } {
    const bench = this.view.benchPosition();
    const planted = new Map<string, string>();
    for (const st of Object.values(this.sim.state.plants) as PlantState[]) planted.set(st.pot, st.id);
    return {
      busy: this.busy,
      bench: bench ? [bench.x, bench.y, bench.z] : null,
      pots: this.view.potEntries().map(([id, at]) => ({ id, at: [at.x, at.y, at.z], plant: planted.get(id) ?? null })),
      plants: (Object.values(this.sim.state.plants) as PlantState[]).map((st) => {
        const at = this.view.potPosition(st.pot);
        return { id: st.id, growth: Math.round(st.growth * 100) / 100, at: at ? [at.x, at.y, at.z] : null };
      }),
    };
  }

  dispose(): void {
    this.free();
    this.cues = [];
    this.view.dispose();
  }
}
