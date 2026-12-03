import { rankDef } from '@/content/ranks';
import type { EventBus } from '@/core/events';
import type { Unsubscribe } from '@/core/types';
import type { Sim } from '@/sim';
import type { ToastKind, UiApi } from '@/ui/api';
import { contentIcon, personView } from '@/ui/game/content';

/** Longest message preview in a notification (characters). */
const PREVIEW = 96;

const TONE: Readonly<Record<'good' | 'info' | 'warn' | 'bad', ToastKind>> = { good: 'success', info: 'info', warn: 'warning', bad: 'danger' };

/**
 * Turns the sim's announcements into interface feedback: texts buzz the phone with a tappable
 * notification, rank-ups get their celebration card, living events and the sim's own toasts show
 * as toasts. Flows that present a result themselves (the mix reveal) hush the matching toast.
 * One instance per sim: the session disposes it when the game ends or another save loads.
 */
export class SimFeedback {
  private readonly offs: Unsubscribe[] = [];
  private readonly hushed = new Map<string, number>();
  private clock = 0;
  /** Set by a rank-up so the sim's duplicate rank toast is skipped. */
  private rankShown = false;

  constructor(bus: EventBus, private readonly sim: Sim, private readonly ui: UiApi) {
    this.offs.push(
      bus.on('sim:message', (e) => {
        if (e.from === 'player') return;
        const who = personView(this.sim, e.thread);
        const msg = this.sim.state.threads[e.thread]?.messages.find((m) => m.id === e.message);
        const asks = !!msg?.chips?.length && !msg.chosen;
        const text = e.text.length > PREVIEW ? `${e.text.slice(0, PREVIEW - 1).trimEnd()}…` : e.text;
        this.ui.toast({
          kind: 'message', icon: 'messages', portrait: who.appearance, title: who.short, body: text, duration: asks ? 9 : 6,
          key: `msg-${e.thread}`,
          action: { label: asks ? 'Reply' : 'Open', run: () => this.ui.openPhone('messages', { thread: e.thread }) },
        });
      }),
      bus.on('sim:rankUp', (e) => {
        this.rankShown = true;
        void this.ui.rankUp({
          rank: e.rank, title: e.title, note: rankDef(e.rank).note,
          unlocks: e.unlocks.slice(0, 3).map((u) => ({ icon: contentIcon(u.icon, 'star'), title: u.label, detail: u.detail })),
        });
      }),
      bus.on('sim:toast', (e) => {
        if (e.icon === 'star' && this.rankShown) {
          this.rankShown = false;
          return;
        }
        if ((this.hushed.get(e.icon) ?? -1) > this.clock) return;
        this.ui.toast({ kind: TONE[e.tone], icon: contentIcon(e.icon, 'info'), title: e.text });
      }),
      bus.on('sim:event', (e) => {
        if (e.status === 'ended') return;
        const def = this.sim.content.events[e.event];
        if (!def) return;
        this.ui.toast({
          kind: 'event', icon: contentIcon(def.icon, 'sparkles'), key: `event-${e.instance}`,
          title: e.status === 'forecast' ? `Coming up: ${def.name}` : def.name,
          body: def.blurb,
        });
      }),
    );
  }

  /** Drop the sim's toasts with this icon for a moment (a flow is showing that result itself). */
  hush(icon: string, seconds = 1): void {
    this.hushed.set(icon, this.clock + seconds);
  }

  update(dtReal: number): void {
    this.clock += dtReal;
  }

  dispose(): void {
    for (const off of this.offs) off();
    this.offs.length = 0;
  }
}
