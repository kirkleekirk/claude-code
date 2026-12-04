import { useEffect, useRef } from 'preact/hooks';
import type { ContactId } from '@/content/ids';
import { defineStrings, fmt } from '@/core/i18n';
import type { Message, RequestState, Sim, ThreadState } from '@/sim';
import type { PhoneAppProps, PhoneSearchResult } from '../../api';
import { Button } from '../../components/Button';
import { Badge, Chip, EmptyState, ListRow, ScrollArea } from '../../components/display';
import { useUi } from '../../core/context';
import { Portrait } from '../../portrait/Portrait';
import { useRev, useSim } from '../context';
import { effectView, personView, whenText } from '../content';

export const tMsg = defineStrings('ui.game.messages', {
  title: 'Messages',
  empty: 'Nobody’s texting yet.',
  emptyBody: 'Hand out a free sample. Somebody out there is your new favorite customer.',
  offline: 'No signal in the menus.',
  you: 'You: ',
  wants: 'Wants',
  anything: 'anything good',
  offer: 'Offer',
  meetAt: 'Meet at',
  by: 'by {time}',
  anyTime: 'any time',
  stars: '{n}★ or better',
  accepted: 'Accepted',
  setRoute: 'Set route',
  routeSet: 'Route set to {place}',
  done: 'Delivered',
  declined: 'Declined',
  expired: 'Expired',
  failed: 'Fell through',
  countered: 'Countered',
  inBag: 'In your bag: {name}',
  notInBag: 'Nothing in your bag fits yet.',
});

const TIER: Readonly<Record<string, string>> = { bloom: 'Bloom', dew: 'Dew', halos: 'Halos' };

function threadsOf(sim: Sim): ThreadState[] {
  return Object.values(sim.state.threads)
    .filter((t): t is ThreadState => !!t && t.messages.length > 0)
    .sort((a, b) => b.lastAt - a.lastAt);
}

/** Unread texts across every thread, for the app badge. */
export function unreadCount(sim: Sim): number {
  let n = 0;
  for (const t of Object.values(sim.state.threads)) n += t?.unread ?? 0;
  return n;
}

function ThreadList({ sim, onOpen }: { sim: Sim; onOpen: (id: ContactId) => void }) {
  useRev(sim, 'messages');
  const { deps } = useUi();
  const threads = threadsOf(sim);
  if (threads.length === 0) return <EmptyState icon="messages" title={tMsg('empty')} body={tMsg('emptyBody')} />;
  const clock24 = deps.settings.get('game.clock24');
  return (
    <ScrollArea class="hh-msg-list">
      {threads.map((t, i) => {
        const who = personView(sim, t.id);
        const last = t.messages[t.messages.length - 1]!;
        return (
          <ListRow
            key={t.id}
            class={t.unread ? 'is-unread' : undefined}
            autofocus={i === 0}
            leading={<Portrait appearance={who.appearance} framing="head" shape="circle" size="2.6rem" blink={false} />}
            title={who.name}
            subtitle={`${last.from === 'player' ? tMsg('you') : ''}${last.text}`}
            trailing={
              <span class="hh-msg-meta">
                <span class="hh-small hh-num">{whenText(last.day, last.hours, sim.state.clock.day, clock24)}</span>
                {t.unread > 0 && <Badge>{t.unread}</Badge>}
              </span>
            }
            onPress={() => onOpen(t.id)}
          />
        );
      })}
    </ScrollArea>
  );
}

function statusLine(r: RequestState): { text: string; tone: 'lime' | 'neutral' | 'danger' | 'gold' } | null {
  switch (r.status) {
    case 'accepted':
      return { text: tMsg('accepted'), tone: 'lime' };
    case 'done':
      return { text: tMsg('done'), tone: 'gold' };
    case 'declined':
      return { text: tMsg('declined'), tone: 'neutral' };
    case 'expired':
      return { text: tMsg('expired'), tone: 'neutral' };
    case 'failed':
      return { text: tMsg('failed'), tone: 'danger' };
    case 'countered':
      return { text: tMsg('countered'), tone: 'gold' };
    default:
      return null;
  }
}

/** The order inside a request text: what they want, the offer, where and by when, and the chips. */
function RequestCard({ sim, message, request }: { sim: Sim; message: Message; request: RequestState }) {
  useRev(sim, 'requests', 'messages', 'inventory');
  const { deps, ui } = useUi();
  const place = sim.content.places[request.place]?.name ?? request.place;
  const by = request.byHours === null ? tMsg('anyTime') : tMsg('by', { time: fmt.clock(request.byHours, deps.settings.get('game.clock24')) });
  const pending = request.status === 'pending' && !message.chosen;
  const status = statusLine(request);
  const best = request.status === 'accepted' ? sim.query.bestStack(request.id) : null;
  const bestName = best ? sim.state.products[sim.query.parseStack(best)?.product ?? '']?.name : null;
  const reply = (chip: string) => {
    const res = sim.cmd.replyChip(message.id, chip);
    if (!res.ok && res.detail) ui.toast({ kind: 'warning', title: res.detail });
  };
  const route = () => {
    deps.actions.setWaypoint(request.place);
    ui.toast({ kind: 'info', icon: 'route', title: tMsg('routeSet', { place }) });
    ui.closePhone();
  };
  return (
    <div class="hh-request">
      <div class="hh-request-wants">
        <span class="hh-label">{tMsg('wants')}</span>
        <span class="hh-request-qty hh-num">{request.wants.qty} ×</span>
        {request.wants.effects.length === 0 ? (
          <span class="hh-small">{tMsg('anything')}</span>
        ) : (
          request.wants.effects.map((e) => {
            const v = effectView(sim, e);
            return <Chip key={e} icon={v.icon} class="hh-effect-chip" tone="neutral"><i class="hh-effect-dot" style={{ background: v.color }} aria-hidden="true" />{v.name}</Chip>;
          })
        )}
        <span class="hh-small">{TIER[request.wants.tier] ?? request.wants.tier}{request.wants.minStars > 1 ? ` · ${tMsg('stars', { n: request.wants.minStars })}` : ''}</span>
      </div>
      <div class="hh-request-terms">
        <span><span class="hh-label">{tMsg('offer')}</span> <strong class="hh-num hh-money">{fmt.money(request.offer)}</strong></span>
        <span><span class="hh-label">{tMsg('meetAt')}</span> {place}, {by}</span>
      </div>
      {pending && message.chips && (
        <div class="hh-request-chips">
          {message.chips.map((c, i) => (
            <Button key={c.id} size="sm" variant={c.tone === 'danger' ? 'ghost' : c.tone === 'secondary' ? 'secondary' : 'primary'} autofocus={i === 0} onPress={() => reply(c.id)}>
              {c.label}
            </Button>
          ))}
        </div>
      )}
      {!pending && status && (
        <div class="hh-request-status">
          <Chip tone={status.tone} icon={request.status === 'accepted' ? 'check' : undefined}>{status.text}</Chip>
          {request.status === 'accepted' && <Button size="sm" icon="route" autofocus onPress={route}>{tMsg('setRoute')}</Button>}
        </div>
      )}
      {request.status === 'accepted' && <p class="hh-small hh-request-bag">{bestName ? tMsg('inBag', { name: bestName }) : tMsg('notInBag')}</p>}
    </div>
  );
}

function ThreadView({ sim, id }: { sim: Sim; id: ContactId }) {
  useRev(sim, 'messages', 'requests', 'deals');
  const { deps, ui } = useUi();
  const thread = sim.state.threads[id];
  const scroller = useRef<HTMLDivElement>(null);
  const count = thread?.messages.length ?? 0;
  useEffect(() => {
    if (thread && thread.unread > 0) sim.cmd.markRead(id);
    const el = scroller.current?.querySelector('.hh-scrollarea');
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, id]);
  if (!thread) return <EmptyState icon="messages" title={tMsg('empty')} />;
  const who = personView(sim, id);
  const clock24 = deps.settings.get('game.clock24');
  return (
    <div class="hh-thread" ref={scroller}>
      <div class="hh-thread-head">
        <Portrait appearance={who.appearance} framing="head" shape="circle" size="2.4rem" blink={false} />
        <span class="hh-thread-who">
          <strong>{who.name}</strong>
          <span class="hh-small">{who.role}</span>
        </span>
      </div>
      <ScrollArea class="hh-thread-scroll">
        {thread.messages.map((m) => {
          const request = m.request ? sim.state.requests.find((r) => r.id === m.request) ?? null : null;
          const mine = m.from === 'player';
          const storyChips = !request && m.chips && !m.chosen ? m.chips : null;
          return (
            <div key={m.id} class={`hh-bubble-row${mine ? ' is-mine' : ''}`}>
              <div class={`hh-bubble${mine ? ' is-mine' : ''}${m.kind === 'news' ? ' is-news' : ''}`}>
                <p>{m.text}</p>
                <span class="hh-bubble-time hh-num">{whenText(m.day, m.hours, sim.state.clock.day, clock24)}</span>
              </div>
              {request && <RequestCard sim={sim} message={m} request={request} />}
              {storyChips && (
                <div class="hh-request-chips">
                  {storyChips.map((c, i) => (
                    <Button
                      key={c.id}
                      size="sm"
                      variant={c.tone === 'primary' ? 'primary' : 'secondary'}
                      autofocus={i === 0}
                      onPress={() => {
                        const res = sim.cmd.replyChip(m.id, c.id);
                        if (!res.ok && res.detail) ui.toast({ kind: 'warning', title: res.detail });
                      }}
                    >
                      {c.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </ScrollArea>
    </div>
  );
}

export function MessagesApp({ params, open }: PhoneAppProps) {
  const sim = useSim('messages', 'requests', 'deals');
  if (!sim) return <EmptyState icon="messages" title={tMsg('offline')} />;
  const thread = typeof params.thread === 'string' ? (params.thread as ContactId) : null;
  if (thread) return <ThreadView sim={sim} id={thread} />;
  return <ThreadList sim={sim} onOpen={(id) => open('messages', { thread: id })} />;
}

export function messagesSearch(sim: Sim | null, query: string): PhoneSearchResult[] {
  if (!sim) return [];
  const q = query.toLowerCase();
  return threadsOf(sim)
    .map((t) => ({ t, who: personView(sim, t.id) }))
    .filter(({ who }) => who.name.toLowerCase().includes(q))
    .map(({ t, who }) => ({ id: `msg-${t.id}`, title: who.name, detail: t.messages[t.messages.length - 1]?.text, icon: 'messages' as const, appId: 'messages', params: { thread: t.id } }));
}

