import { HINTS } from '@/content/notes';
import { clockHours } from '@/core/clock';
import type { ActionId } from '@/input';
import type { Sim, StoryBeat } from '@/sim';
import type { UiApi } from '@/ui/api';
import { showCallout } from '@/ui/hud/model';
import type { FlowEvent } from '@/vehicles/FlowMeter';
import { PLACE_SPOTS } from '@/world/places';
import type { Game } from './Game';
import type { PlayStage } from './PlayStage';

/** The live glyph shown beside each step's hint. */
const HINT_ACTION: Partial<Record<StoryBeat, ActionId>> = {
  firstHarvest: 'interact', firstPlant: 'interact', firstTend: 'interact', firstMix: 'interact', dripBought: 'phone',
};
/** Steps whose hint belongs to a later moment: the haggle hint shows when the haggle opens. */
const DEFERRED: ReadonlySet<StoryBeat> = new Set<StoryBeat>(['kikiDelivered']);
/** Clock hour by which dusk has fallen and the neon is lit. */
const NEON_HOURS = 19.75;
/** Clock speed while dusk falls after the brand is named. */
const DUSK_RATE = 2.2;

/**
 * Stages the first ten minutes around the sim's prologue: holds the clock at golden hour until
 * the brand has a name and then lets dusk fall, shows Ofelia's hint for each step once the player
 * is where it applies, introduces the Flow meter in the Gator and records the first drift.
 */
export class PrologueDirector {
  private step = -1;
  private hintShown = -1;
  private hintId: string | null = null;
  private drifted: boolean;
  private flowHinted = false;
  private duskSeen: boolean;

  constructor(private readonly game: Game, private readonly play: PlayStage, private readonly sim: Sim, private readonly ui: UiApi | null) {
    const beats = sim.state.story.beats;
    this.drifted = beats.firstDrift !== undefined;
    // A save made after dusk fell keeps the normal clock.
    this.duskSeen = beats.duskFalls !== undefined;
    const prev = play.onFlowEvent;
    play.onFlowEvent = (e) => {
      prev?.(e);
      this.onFlow(e);
    };
  }

  update(): void {
    const sim = this.sim;
    const pro = sim.query.prologue();
    const game = this.game;
    game.clockRunning = !pro.clockPinned;
    if (!this.duskSeen && sim.state.story.beats.duskFalls !== undefined) {
      this.duskSeen = true;
      if (clockHours(game.clock) < NEON_HOURS) game.clock.rate = DUSK_RATE;
    }
    if (game.clock.rate !== 1 && clockHours(game.clock) >= NEON_HOURS) game.clock.rate = 1;
    // The first time behind the wheel, Ofelia explains the Flow meter before the first slide.
    if (!this.flowHinted && !this.drifted && this.play.mode === 'vehicle') {
      this.flowHinted = true;
      this.ui?.hint({ id: 'flow', text: HINTS.flow!, action: 'handbrake', priority: 1 });
    }

    if (pro.step !== this.step) {
      // The step finished: its hint has been learned by doing.
      if (this.hintId) this.ui?.learnHint(this.hintId);
      this.hintId = null;
      this.step = pro.step;
    }
    if (pro.done || !pro.hint || !pro.beat || this.hintShown === pro.step || DEFERRED.has(pro.beat)) return;
    if (!this.here(pro.place)) return;
    this.hintShown = pro.step;
    this.hintId = `prologue-${pro.beat}`;
    this.ui?.hint({ id: this.hintId, text: pro.hint, action: HINT_ACTION[pro.beat], priority: 2, duration: 18 });
  }

  /** The player is at the step's place (or the step has none). */
  private here(place: string | null): boolean {
    if (!place) return true;
    const spot = PLACE_SPOTS[place as keyof typeof PLACE_SPOTS];
    if (!spot) return true;
    const p = this.play.mode === 'vehicle' && this.play.vehicle ? this.play.vehicle.position : this.play.player.position;
    return Math.hypot(p.x - spot.x, p.z - spot.z) < spot.radius + 25;
  }

  private onFlow(e: FlowEvent): void {
    if (e !== 'drift' || this.drifted) return;
    this.drifted = true;
    this.sim.cmd.worldBeat('firstDrift');
    this.ui?.learnHint('flow');
    if (this.ui) showCallout(this.ui.hud, 'First drift', 'flow');
  }

  dispose(): void {
    this.game.clockRunning = true;
    this.game.clock.rate = 1;
  }
}
