import { Vector3 } from 'three';
import type { ShopId } from '@/content/ids';
import type { Sim } from '@/sim';
import type { UiApi } from '@/ui/api';
import { appearanceOf, personView } from '@/ui/game/content';
import { MAMA_YOLIS_SPOTS, SOD_ALMIGHTY_SPOTS, type ShopSpots } from '@/world/landmarks/FlatsSites';
import type { GameContext } from './Game';
import type { Interactions } from './Interactions';
import type { Npcs } from './Npcs';

/** The walk-in shops with a counter and a clerk behind it. */
const COUNTERS: ReadonlyArray<{ shop: ShopId; spots: ShopSpots }> = [
  { shop: 'sodAlmighty', spots: SOD_ALMIGHTY_SPOTS },
  { shop: 'mamaYolis', spots: MAMA_YOLIS_SPOTS },
];
/** The clerk notices the player inside this distance (m). */
const NOTICE = 5;

interface Counter {
  shop: ShopId;
  clerk: string;
  at: Vector3;
  noticed: boolean;
}

/**
 * Shop counters in the Flats: a clerk behind each counter who waves when the player walks in and
 * a "Shop" interaction at the counter that opens the shop menu. Buying happens in the menu through
 * the sim; the first visit records the `storeEntered` beat.
 */
export class ShopCounters {
  private readonly counters: Counter[] = [];
  private readonly removers: Array<() => void> = [];
  private open = false;

  constructor(private readonly ctx: GameContext, private readonly sim: Sim, private readonly ui: UiApi | null, interactions: Interactions, private readonly npcs: Npcs) {
    for (const { shop, spots } of COUNTERS) {
      const def = sim.content.shops[shop];
      if (!def) continue;
      const clerk = `clerk-${shop}`;
      const appearance = def.keeper ? personView(sim, def.keeper).appearance : appearanceOf(def.keeperName);
      const npc = npcs.spawn(clerk, appearance, spots.clerk.x, spots.clerk.y, spots.clerk.z, spots.clerk.yaw);
      if (npc) npc.face = new Vector3(spots.counter.x, spots.counter.y, spots.counter.z);
      const at = new Vector3(spots.counter.x, spots.counter.y, spots.counter.z);
      this.counters.push({ shop, clerk, at, noticed: false });
      this.removers.push(
        interactions.add({
          id: `shop-${shop}`, x: at.x, y: at.y, z: at.z, radius: 1.8, action: 'interact', verb: 'Shop', object: def.name, priority: 0.5,
          when: () => !this.open,
          run: () => this.openShop(shop),
        }),
      );
    }
  }

  update(player: Vector3): void {
    for (const c of this.counters) {
      const npc = this.npcs.get(c.clerk);
      if (!npc) continue;
      const near = player.distanceTo(npc.pos) < NOTICE && Math.abs(player.y - npc.pos.y) < 2;
      npc.look = near ? player : null;
      if (near && !c.noticed) {
        c.noticed = true;
        npc.actor.play('wave', { fadeIn: 0.15 });
        npc.actor.setExpression('happy', 2.5);
        this.ctx.audio.sfx('bell', { x: npc.pos.x, y: npc.pos.y + 2.2, z: npc.pos.z, volume: 0.6 });
        if (this.sim.state.story.beats.storeEntered === undefined) this.sim.cmd.worldBeat('storeEntered');
      } else if (!near && c.noticed && player.distanceTo(npc.pos) > NOTICE * 3) {
        c.noticed = false;
      }
    }
  }

  private openShop(shop: ShopId): void {
    const ui = this.ui;
    if (!ui || this.open) return;
    this.open = true;
    const c = this.counters.find((k) => k.shop === shop);
    const npc = c ? this.npcs.get(c.clerk) : null;
    npc?.actor.play('talk', { fadeIn: 0.15 });
    void ui.openShop(shop).then(() => {
      this.open = false;
      npc?.actor.stop('talk', 0.3);
      npc?.actor.play('nod', { fadeIn: 0.1 });
    });
  }

  dispose(): void {
    for (const r of this.removers) r();
    for (const c of this.counters) this.npcs.remove(c.clerk);
  }
}
