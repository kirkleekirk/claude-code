import { Vector3 } from 'three';
import { STRAINS, type BaseStrainId } from '@/content/strains';
import type { PlantId, PotId, Sim } from '@/sim';
import type { UiApi } from '@/ui/api';
import { OFELIAS } from '@/world/landmarks/Ofelias';
import type { GameContext } from './Game';
import type { PlayStage } from './PlayStage';
import { PropertyView, type GridFrame } from './property/PropertyView';

/** Ofelia's grid in the world: grid x runs north (−Z), grid y east (+X). */
export const OFELIAS_FRAME: GridFrame = { x0: OFELIAS.grid.x0, z0: OFELIAS.grid.z0, y: OFELIAS.floor, yaw: Math.PI / 2, w: OFELIAS.grid.w, h: OFELIAS.grid.h };

const _p = new Vector3();

/**
 * The player's grow-op at home: draws Ofelia's layout and plants from the sim and turns presses
 * into sim commands with feedback: harvest, sweep-tend, plant, and the bench and shelf.
 */
export class PropertyController {
  readonly view: PropertyView;

  constructor(private readonly ctx: GameContext, private readonly play: PlayStage, private readonly sim: Sim, private readonly ui: UiApi | null) {
    this.view = new PropertyView(ctx.kit, ctx.physics, 'ofelias', OFELIAS_FRAME, play.interactions, {
      harvest: (plant) => this.harvest(plant),
      plantPot: (pot) => this.plantPot(pot),
      tend: (plant) => this.tend(plant),
      workbench: () => this.ui?.openPhone('notebook'),
      shelf: () => this.ui?.openPhone('stash'),
    });
    ctx.gfx.scene.add(this.view.group);
    this.view.sync(sim);
  }

  update(dt: number): void {
    this.view.sync(this.sim);
    const play = this.play;
    const held = play.mode === 'foot' && this.ctx.input.down('interact');
    this.view.update(dt, this.sim, play.player.position, held);
  }

  private where(plant: PlantId): Vector3 {
    const st = this.sim.state.plants[plant];
    const at = st ? this.view.potPosition(st.pot) : null;
    return at ? _p.copy(at) : _p.copy(this.play.player.position);
  }

  private harvest(plant: PlantId): void {
    const st = this.sim.state.plants[plant];
    const name = st ? STRAINS[st.strain as BaseStrainId]?.name ?? 'the plant' : 'the plant';
    const at = this.where(plant);
    // Hold-to-harvest grading: every snip counts as good (the snip chain earns Perfects).
    const res = this.sim.cmd.harvest(plant, []);
    if (!res.ok) {
      this.ui?.toast({ kind: 'warning', icon: 'scissors', title: res.detail ?? `Could not harvest ${name}` });
      return;
    }
    const r = res.value;
    const audio = this.ctx.audio;
    audio.sfx('snip', { x: at.x, y: at.y, z: at.z });
    audio.sfx('bagIt', { x: at.x, y: at.y, z: at.z });
    const stars = '★'.repeat(Math.max(1, Math.round(r.stars)));
    const product = this.sim.state.products[r.product]?.name ?? name;
    this.ui?.toast({
      kind: 'success', icon: 'scissors', key: 'harvest',
      title: `+${r.units} ${product}`,
      body: `${stars}  ·  ${r.timing === 'peak' ? 'Picked at peak' : r.timing === 'early' ? 'A little early' : 'A little late'}  ·  to your ${r.to}`,
      deltas: r.xp > 0 ? [{ label: 'XP', value: r.xp, format: 'int' }] : undefined,
    });
  }

  private tend(plant: PlantId): boolean {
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
    this.ctx.audio.sfx('plantSeed', { x: at.x, y: at.y, z: at.z });
  }

  dispose(): void {
    this.view.dispose();
  }
}
