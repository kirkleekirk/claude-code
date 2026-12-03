import { Vector3 } from 'three';
import type { CustomerId } from '@/content/ids';
import { HINTS } from '@/content/notes';
import type { PlaceId } from '@/content/places';
import { fmt } from '@/core/i18n';
import type { DealId, DealKind, DealOutcome, RequestId, Sim, SimResult } from '@/sim';
import type { UiApi } from '@/ui/api';
import { personView } from '@/ui/game/content';
import { showCallout } from '@/ui/hud/model';
import type { Vehicle } from '@/vehicles/Vehicle';
import { PLACE_SPOTS } from '@/world/places';
import type { GameContext } from './Game';
import type { Npcs } from './Npcs';
import { doorLocal, seatLocal, type PlayStage } from './PlayStage';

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
/** A window deal: honk within this distance (m) while rolling slower than CALL_SPEED (m/s). */
const CALL_RADIUS = 7;
const CALL_SPEED = 3;
/** A customer walking to the window gives up if the car pulls away past this distance (m). */
const CALL_GIVE_UP = 11;

interface Meet {
  readonly request: RequestId;
  readonly customer: CustomerId;
  readonly place: PlaceId;
  readonly kind: DealKind;
  readonly npc: string;
  readonly name: string;
  /** Where they wait, and go back to after a window deal falls through. */
  readonly home: { x: number; z: number; yaw: number };
  noticed: boolean;
  busy: boolean;
  /** The car they are walking over to after a honk, or null. */
  calling: Vehicle | null;
  /** Seconds until the departing customer is removed, or null while they wait. */
  leaving: number | null;
  removeItems: () => void;
}

const _head = new Vector3();
const _door = new Vector3();
const _door2 = new Vector3();

/**
 * Customer meetups: for every accepted request, the customer waits at the place they asked for
 * once the player is near. They wave when they spot the player; Hand off opens the deal and the
 * haggle (a counter re-opens it with their line); a sale plays the handoff, pays out and sends
 * them on their way. Drive-by customers also take a window deal: honk beside them and they walk
 * over to the car. A story request walked away from stays open, and the customer keeps waiting.
 */
export class Meetups {
  private readonly meets = new Map<RequestId, Meet>();
  private haggled: boolean;
  private clock = 0;
  private cues: Array<{ at: number; run: () => void }> = [];
  /** Is a patrol watching this spot right now? Wired by the session to the police. */
  witness: (x: number, y: number, z: number) => boolean = () => false;
  /** A witnessed sale: the police take note at this spot. */
  onStreetHeat: ((amount: number, x: number, y: number, z: number) => void) | null = null;

  constructor(
    private readonly ctx: GameContext,
    private readonly play: PlayStage,
    private readonly sim: Sim,
    private readonly ui: UiApi | null,
    private readonly npcs: Npcs,
  ) {
    this.haggled = sim.state.progression.stats.deals > 0;
  }

  /** A handoff is under way (a customer walking to the car, or the haggle open). */
  get dealing(): boolean {
    for (const m of this.meets.values()) if (m.busy) return true;
    return false;
  }

  /** The player's position: the car while driving. */
  private get at(): Vector3 {
    const play = this.play;
    return play.mode === 'vehicle' && play.vehicle ? play.vehicle.position : play.player.position;
  }

  /** Where a customer looks: the player's face, or the driver's window. */
  private viewer(out: Vector3): Vector3 {
    const play = this.play;
    const v = play.mode === 'vehicle' ? play.vehicle : null;
    if (v) {
      v.toWorld(seatLocal(v.def, -1, out), out);
      out.y += 0.62;
      return out;
    }
    return out.copy(play.player.position).setY(play.player.position.y + 1.6);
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
      if (spot && Math.hypot(p.x - spot.x, p.z - spot.z) < SPAWN) this.spawn(r.id, r.customer, r.place, r.kind);
    }
    for (const m of [...this.meets.values()]) this.tick(m, dt, p);
  }

  private spawn(request: RequestId, customer: CustomerId, place: PlaceId, kind: DealKind): void {
    const spot = PLACE_SPOTS[place];
    const who = personView(this.sim, customer);
    const y = this.ctx.physics.groundHeight(spot.x, spot.z, 40, 0);
    const id = `customer-${request}`;
    const npc = this.npcs.spawn(id, who.appearance, spot.x, y, spot.z, spot.yaw);
    if (!npc) return;
    npc.actor.play('phoneText', { loop: true });
    const m: Meet = {
      request, customer, place, kind, npc: id, name: who.short, home: { x: spot.x, z: spot.z, yaw: spot.yaw },
      noticed: false, busy: false, calling: null, leaving: null, removeItems: () => undefined,
    };
    const bagEmpty = (): string | null => (Object.values(this.sim.state.bag).some((n) => (n ?? 0) > 0) ? null : 'Your Go-Bag is empty');
    const removers = [
      this.play.interactions.add({
        id: `meet-${request}`, x: spot.x, y, z: spot.z, radius: 2.4, action: 'interact', verb: 'Hand off', object: who.short, priority: 0.8,
        when: () => !m.busy && m.leaving === null,
        blocked: bagEmpty,
        run: () => void this.handoff(m),
      }),
    ];
    if (kind === 'driveBy') {
      removers.push(
        this.play.interactions.add({
          id: `meet-${request}-car`, mode: 'vehicle', x: spot.x, y, z: spot.z, radius: CALL_RADIUS, action: 'horn', verb: 'Honk', object: `${who.short} over`, priority: 0.8,
          when: () => !m.busy && m.leaving === null && Math.abs(this.play.vehicle?.speed ?? 99) < CALL_SPEED,
          blocked: bagEmpty,
          run: () => this.callOver(m),
        }),
      );
    }
    m.removeItems = () => {
      for (const r of removers) r();
    };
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
    for (const id of [`meet-${m.request}`, `meet-${m.request}-car`]) {
      const item = this.play.interactions.get(id);
      if (!item) continue;
      item.x = npc.pos.x;
      item.y = npc.pos.y;
      item.z = npc.pos.z;
    }
    if (m.calling) this.walkOver(m);
    const near = d < NOTICE;
    npc.look = near ? this.viewer(_head) : null;
    if (near && !m.busy) npc.face = this.at;
    if (near && !m.noticed) {
      m.noticed = true;
      npc.actor.stop('phoneText', 0.2);
      npc.actor.play('wave', { fadeIn: 0.15 });
      npc.actor.setExpression('happy', 2.5);
      if (m.place === 'boardwalk' && this.sim.state.story.beats.boardwalkArrived === undefined) this.sim.cmd.worldBeat('boardwalkArrived');
    }
  }

  // ── window deals ───────────────────────────────────────────────────────────

  /** A honk from a car beside them: they walk over to the nearer window. */
  private callOver(m: Meet): void {
    const v = this.play.vehicle;
    const npc = this.npcs.get(m.npc);
    if (!v || !npc || m.busy || this.play.mode !== 'vehicle') return;
    m.busy = true;
    m.calling = v;
    npc.actor.stop('phoneText', 0.2);
    npc.actor.play('nod', { fadeIn: 0.12 });
    npc.actor.setExpression('happy', 2);
    this.walkOver(m);
  }

  /** Keep heading for the window; give up if the car leaves, start the deal on arrival. */
  private walkOver(m: Meet): void {
    const v = m.calling!;
    const npc = this.npcs.get(m.npc)!;
    if (this.play.mode !== 'vehicle' || this.play.vehicle !== v || Math.abs(v.speed) > CALL_SPEED + 1 || npc.pos.distanceTo(v.position) > CALL_GIVE_UP) {
      m.calling = null;
      m.busy = false;
      npc.actor.play('shrug', { fadeIn: 0.12 });
      npc.actor.setExpression('annoyed', 2);
      this.npcs.walkTo(m.npc, m.home.x, m.home.z, 1.3);
      return;
    }
    // The nearer side of the car, so they never walk through it.
    v.toWorld(doorLocal(v.def, -1, _door), _door);
    v.toWorld(doorLocal(v.def, 1, _door2), _door2);
    const w = _door.distanceToSquared(npc.pos) <= _door2.distanceToSquared(npc.pos) ? _door : _door2;
    // Stand a little closer than a person getting in would.
    const pos = v.position;
    const tx = w.x + (pos.x - w.x) * 0.18, tz = w.z + (pos.z - w.z) * 0.18;
    if (Math.hypot(tx - npc.pos.x, tz - npc.pos.z) > 0.35) {
      this.npcs.walkTo(m.npc, tx, tz, 1.5);
      return;
    }
    if (Math.abs(v.speed) > 0.6) return;
    m.calling = null;
    npc.face = this.viewer(new Vector3());
    void this.deal(m);
  }

  // ── the deal ───────────────────────────────────────────────────────────────

  /** On foot: face each other and open the deal. */
  private async handoff(m: Meet): Promise<void> {
    const npc = this.npcs.get(m.npc);
    if (!this.ui || !npc || m.busy) return;
    m.busy = true;
    const player = this.play.player;
    const dx = npc.pos.x - player.position.x, dz = npc.pos.z - player.position.z;
    if (dx * dx + dz * dz > 1e-4) player.yaw = Math.atan2(-dx, -dz);
    npc.face = player.position;
    await this.deal(m);
  }

  /** Open the deal and run the haggle until a sale, a walk-away or the rounds run out. */
  private async deal(m: Meet): Promise<void> {
    const ui = this.ui;
    const npc = this.npcs.get(m.npc);
    if (!ui || !npc) {
      m.busy = false;
      return;
    }
    const opened = this.sim.cmd.openDeal({ request: m.request });
    if (!opened.ok) {
      ui.toast({ kind: 'warning', icon: 'handshake', title: opened.detail ?? `${m.name} is not ready` });
      m.busy = false;
      return;
    }
    const deal = opened.value.id;
    npc.actor.play('talk', { fadeIn: 0.15 });
    if (!this.haggled) ui.hint({ id: 'haggle', text: HINTS.haggle!, priority: 3, duration: 16 });
    let line: string | undefined;
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const choice = await ui.openHaggle({ deal, line });
      const extras = { flow: this.play.flow.value, witnessed: this.witness(npc.pos.x, npc.pos.y, npc.pos.z) };
      let res: SimResult<DealOutcome>;
      if (choice.kind === 'walkAway') {
        this.sim.cmd.walkAway(deal);
        npc.actor.play('shrug', { fadeIn: 0.1 });
        npc.actor.setExpression('annoyed', 2);
        this.backOff(m);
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
    this.backOff(m);
  }

  /** No sale this time: a window customer steps back to their spot; either way they wait on. */
  private backOff(m: Meet): void {
    m.busy = false;
    if (m.kind === 'driveBy' && this.play.mode === 'vehicle') this.npcs.walkTo(m.npc, m.home.x, m.home.z, 1.3);
  }

  /** The handoff itself: product one way, cash the other, a line, and they head off. */
  private complete(m: Meet, _deal: DealId, o: DealOutcome): void {
    const ui = this.ui!;
    const npc = this.npcs.get(m.npc);
    const audio = this.ctx.audio;
    this.haggled = true;
    ui.learnHint('haggle');
    if (this.play.mode === 'foot') this.play.actor?.play('handoff', { fadeIn: 0.1 });
    if (npc) {
      const at = { x: npc.pos.x, y: npc.pos.y + 1.1, z: npc.pos.z };
      npc.actor.stop('talk', 0.15);
      npc.actor.play('receive', { fadeIn: 0.1, onDone: () => npc.actor.play('count', { fadeIn: 0.1 }) });
      npc.actor.setExpression(o.perfect ? 'happy' : 'smug', 3);
      audio.sfx('handoff', at);
      audio.sfx('cashFlick', { ...at, volume: 0.9 });
      if (o.perfect) audio.sfx('perfectDeal', at);
    }
    if (o.streetHeat > 0 && npc) {
      this.onStreetHeat?.(o.streetHeat, npc.pos.x, npc.pos.y, npc.pos.z);
      showCallout(ui.hud, 'They saw that', 'heat');
    } else if (o.perfect) showCallout(ui.hud, o.streak > 1 ? `Perfect deal ×${o.streak}` : 'Perfect deal', 'money');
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
    m.calling = null;
    m.removeItems();
    m.removeItems = () => undefined;
    const npc = this.npcs.get(m.npc);
    if (!npc) return;
    const go = (): void => {
      const p = this.at;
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
    m.removeItems();
    this.npcs.remove(m.npc);
    this.meets.delete(m.request);
  }

  /** Accepted requests whose customer is standing in the world (for QA). */
  debugState(): Array<{ request: string; customer: string; place: string; kind: string; busy: boolean; calling: boolean; leaving: boolean; at: number[] | null }> {
    return [...this.meets.values()].map((m) => {
      const n = this.npcs.get(m.npc);
      return { request: m.request, customer: m.customer, place: m.place, kind: m.kind, busy: m.busy, calling: !!m.calling, leaving: m.leaving !== null, at: n ? [n.pos.x, n.pos.y, n.pos.z] : null };
    });
  }

  dispose(): void {
    this.cues = [];
    for (const m of [...this.meets.values()]) this.drop(m);
  }
}
