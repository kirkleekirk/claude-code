import { Vector3 } from 'three';
import type { CustomerId } from '@/content/ids';
import { HINTS } from '@/content/notes';
import type { PlaceId } from '@/content/places';
import { fmt } from '@/core/i18n';
import type { DealId, DealOutcome, RequestId, Sim, SimResult } from '@/sim';
import type { UiApi } from '@/ui/api';
import { personView } from '@/ui/game/content';
import { showCallout } from '@/ui/hud/model';
import { PLACE_SPOTS } from '@/world/places';
import type { GameContext } from './Game';
import type { Npcs } from './Npcs';
import type { PlayStage } from './PlayStage';

/** The customer is waiting once the player is this close to the place (m). */
const SPAWN = 150;
/** Out of sight and out of mind: the customer is put away beyond this (m); they come back. */
const DESPAWN = 220;
/** The customer spots the player and waves inside this distance (m). */
const NOTICE = 24;
/** How long a customer who is done takes to walk off before they are removed (s). */
const LEAVE_SECONDS = 9;
/** The most counters before the haggle gives up asking (the overlay always offers walk away). */
const MAX_ROUNDS = 8;

interface Meet {
  readonly request: RequestId;
  readonly customer: CustomerId;
  readonly place: PlaceId;
  readonly npc: string;
  readonly name: string;
  noticed: boolean;
  busy: boolean;
  /** Seconds until the departing customer is removed, or null while they wait. */
  leaving: number | null;
  removeItem: () => void;
}

const _head = new Vector3();

/**
 * Customer meetups: for every accepted request, the customer waits at the place they asked for
 * once the player is near. They wave when they spot the player; Hand off opens the deal and the
 * haggle (a counter re-opens it with their line); a sale plays the handoff, pays out and sends
 * them on their way. A story request walked away from stays open, and the customer keeps waiting.
 */
export class Meetups {
  private readonly meets = new Map<RequestId, Meet>();
  private haggled: boolean;
  private clock = 0;
  private cues: Array<{ at: number; run: () => void }> = [];

  constructor(
    private readonly ctx: GameContext,
    private readonly play: PlayStage,
    private readonly sim: Sim,
    private readonly ui: UiApi | null,
    private readonly npcs: Npcs,
  ) {
    this.haggled = sim.state.progression.stats.deals > 0;
  }

  private get at(): Vector3 {
    const play = this.play;
    return play.mode === 'vehicle' && play.vehicle ? play.vehicle.position : play.player.position;
  }

  update(dt: number): void {
    this.clock += dt;
    if (this.cues.length) {
      const due = this.cues.filter((c) => c.at <= this.clock);
      this.cues = this.cues.filter((c) => c.at > this.clock);
      for (const c of due) c.run();
    }
    const p = this.at;
    for (const r of this.sim.state.requests) {
      if (r.status !== 'accepted' || this.meets.has(r.id)) continue;
      const spot = PLACE_SPOTS[r.place];
      if (spot && Math.hypot(p.x - spot.x, p.z - spot.z) < SPAWN) this.spawn(r.id, r.customer, r.place);
    }
    for (const m of [...this.meets.values()]) this.tick(m, dt, p);
  }

  private spawn(request: RequestId, customer: CustomerId, place: PlaceId): void {
    const spot = PLACE_SPOTS[place];
    const who = personView(this.sim, customer);
    const y = this.ctx.physics.groundHeight(spot.x, spot.z, 40, 0);
    const id = `customer-${request}`;
    const npc = this.npcs.spawn(id, who.appearance, spot.x, y, spot.z, spot.yaw);
    if (!npc) return;
    npc.actor.play('phoneText', { loop: true });
    const m: Meet = {
      request, customer, place, npc: id, name: who.short, noticed: false, busy: false, leaving: null,
      removeItem: () => undefined,
    };
    m.removeItem = this.play.interactions.add({
      id: `meet-${request}`, x: spot.x, y, z: spot.z, radius: 2.4, action: 'interact', verb: 'Hand off', object: who.short, priority: 0.8,
      when: () => !m.busy && m.leaving === null && this.play.mode === 'foot',
      blocked: () => (Object.values(this.sim.state.bag).some((n) => (n ?? 0) > 0) ? null : 'Your Go-Bag is empty'),
      run: () => void this.handoff(m),
    });
    this.meets.set(request, m);
  }

  private tick(m: Meet, dt: number, p: Vector3): void {
    const npc = this.npcs.get(m.npc);
    if (!npc) {
      this.drop(m);
      return;
    }
    const d = npc.pos.distanceTo(p);
    if (m.leaving !== null) {
      m.leaving -= dt;
      if (m.leaving <= 0 && !this.npcs.isWalking(m.npc)) this.drop(m);
      else if (m.leaving <= -LEAVE_SECONDS) this.drop(m);
      return;
    }
    const r = this.sim.state.requests.find((x) => x.id === m.request);
    if (!r || (r.status !== 'accepted' && !m.busy)) {
      // The request ended some other way (expired, delegated): they head off.
      this.leave(m);
      return;
    }
    if (d > DESPAWN) {
      this.drop(m);
      return;
    }
    const item = this.play.interactions.get(`meet-${m.request}`);
    if (item) {
      item.x = npc.pos.x;
      item.y = npc.pos.y;
      item.z = npc.pos.z;
    }
    const near = d < NOTICE;
    npc.look = near ? _head.copy(this.play.player.position).setY(this.play.player.position.y + 1.6) : null;
    if (near && !m.busy) npc.face = this.play.player.position;
    if (near && !m.noticed) {
      m.noticed = true;
      npc.actor.stop('phoneText', 0.2);
      npc.actor.play('wave', { fadeIn: 0.15 });
      npc.actor.setExpression('happy', 2.5);
      if (m.place === 'boardwalk' && this.sim.state.story.beats.boardwalkArrived === undefined) this.sim.cmd.worldBeat('boardwalkArrived');
    }
  }

  private async handoff(m: Meet): Promise<void> {
    const ui = this.ui;
    const npc = this.npcs.get(m.npc);
    if (!ui || !npc || m.busy) return;
    const opened = this.sim.cmd.openDeal({ request: m.request });
    if (!opened.ok) {
      ui.toast({ kind: 'warning', icon: 'handshake', title: opened.detail ?? `${m.name} is not ready` });
      return;
    }
    m.busy = true;
    const deal = opened.value.id;
    const player = this.play.player;
    const dx = npc.pos.x - player.position.x, dz = npc.pos.z - player.position.z;
    if (dx * dx + dz * dz > 1e-4) player.yaw = Math.atan2(-dx, -dz);
    npc.face = player.position;
    npc.actor.play('talk', { fadeIn: 0.15 });
    if (!this.haggled) ui.hint({ id: 'haggle', text: HINTS.haggle!, priority: 3, duration: 16 });
    let line: string | undefined;
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const choice = await ui.openHaggle({ deal, line });
      const extras = { flow: this.play.flow.value, witnessed: false };
      let res: SimResult<DealOutcome>;
      if (choice.kind === 'walkAway') {
        this.sim.cmd.walkAway(deal);
        npc.actor.play('shrug', { fadeIn: 0.1 });
        npc.actor.setExpression('annoyed', 2);
        m.busy = false;
        return;
      }
      if (choice.kind === 'offer') res = this.sim.cmd.offer(deal, { stack: choice.stack, qty: choice.qty, unitPrice: choice.unitPrice, ...extras });
      else if (choice.kind === 'auto') res = this.sim.cmd.autoPrice(deal, choice.stack, choice.qty, extras);
      else res = this.sim.cmd.acceptCounter(deal, extras);
      if (!res.ok) {
        ui.toast({ kind: 'warning', icon: 'handshake', title: res.detail ?? 'That did not work' });
        line = undefined;
        continue;
      }
      if (res.value.kind === 'counter') {
        npc.actor.play('shake', { fadeIn: 0.1 });
        npc.actor.setExpression('annoyed', 1.8);
        this.ctx.audio.sfx('haggleMiss', { x: npc.pos.x, y: npc.pos.y + 1.5, z: npc.pos.z });
        line = res.value.line;
        continue;
      }
      this.complete(m, deal, res.value);
      return;
    }
    // Out of rounds: the haggle closes and the deal stays open for another go.
    m.busy = false;
  }

  /** The handoff itself: product one way, cash the other, a line, and they head off. */
  private complete(m: Meet, _deal: DealId, o: DealOutcome): void {
    const ui = this.ui!;
    const npc = this.npcs.get(m.npc);
    const audio = this.ctx.audio;
    this.haggled = true;
    ui.learnHint('haggle');
    this.play.actor?.play('handoff', { fadeIn: 0.1 });
    if (npc) {
      const at = { x: npc.pos.x, y: npc.pos.y + 1.1, z: npc.pos.z };
      npc.actor.stop('talk', 0.15);
      npc.actor.play('receive', { fadeIn: 0.1, onDone: () => npc.actor.play('count', { fadeIn: 0.1 }) });
      npc.actor.setExpression(o.perfect ? 'happy' : 'smug', 3);
      audio.sfx('handoff', at);
      audio.sfx('cashFlick', { ...at, volume: 0.9 });
      if (o.perfect) audio.sfx('perfectDeal', at);
    }
    if (o.perfect) showCallout(ui.hud, o.streak > 1 ? `Perfect deal ×${o.streak}` : 'Perfect deal', 'money');
    const who = personView(this.sim, m.customer);
    const deltas: Array<{ label: string; value: number; format?: 'money' | 'int' }> = [];
    if (o.tip > 0) deltas.push({ label: 'Tip', value: o.tip, format: 'money' });
    if (o.xp > 0) deltas.push({ label: 'XP', value: o.xp, format: 'int' });
    if (o.affinity > 0) deltas.push({ label: 'Rapport', value: o.affinity, format: 'int' });
    ui.toast({
      kind: 'money', portrait: who.appearance, key: `deal-${m.request}`, duration: 6,
      title: `+${fmt.money(o.total)} · ${o.qty} to ${who.short}`,
      body: `“${o.line}”`,
      deltas,
    });
    m.busy = false;
    this.leave(m, 1.4);
  }

  /** Say goodbye and walk off, away from the player. */
  private leave(m: Meet, delay = 0): void {
    m.leaving = LEAVE_SECONDS + delay;
    m.removeItem();
    m.removeItem = () => undefined;
    const npc = this.npcs.get(m.npc);
    if (!npc) return;
    const p = this.play.player.position;
    const go = (): void => {
      npc.face = null;
      npc.look = null;
      npc.actor.play('wave', { fadeIn: 0.15 });
      let ax = npc.pos.x - p.x, az = npc.pos.z - p.z;
      const l = Math.hypot(ax, az) || 1;
      ax /= l;
      az /= l;
      this.npcs.walkTo(m.npc, npc.pos.x + ax * 16 - az * 4, npc.pos.z + az * 16 + ax * 4, 1.5);
    };
    if (delay > 0) this.cues.push({ at: this.clock + delay, run: go });
    else go();
  }

  private drop(m: Meet): void {
    m.removeItem();
    this.npcs.remove(m.npc);
    this.meets.delete(m.request);
  }

  /** Accepted requests whose customer is standing in the world (for QA). */
  debugState(): Array<{ request: string; customer: string; place: string; busy: boolean; leaving: boolean; at: number[] | null }> {
    return [...this.meets.values()].map((m) => {
      const n = this.npcs.get(m.npc);
      return { request: m.request, customer: m.customer, place: m.place, busy: m.busy, leaving: m.leaving !== null, at: n ? [n.pos.x, n.pos.y, n.pos.z] : null };
    });
  }

  dispose(): void {
    this.cues = [];
    for (const m of [...this.meets.values()]) this.drop(m);
  }
}
