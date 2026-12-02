import type { CustomerDef } from '@/content/customers/types';
import type { CustomerId } from '@/content/ids';
import { defineStrings, fmt } from '@/core/i18n';
import type { CustomerState, Sim } from '@/sim';
import type { PhoneAppProps, PhoneSearchResult } from '../../api';
import { Button } from '../../components/Button';
import { Chip, EmptyState, ListRow, Meter, ScrollArea } from '../../components/display';
import { useUi } from '../../core/context';
import { Portrait } from '../../portrait/Portrait';
import { useRev, useSim } from '../context';
import { appearanceOf, effectView, LEVEL_TONE, levelProgress } from '../content';

export const tCon = defineStrings('ui.game.contacts', {
  title: 'Contacts',
  offline: 'Your contacts load with the season.',
  empty: 'No customers yet.',
  emptyBody: 'Answer a text or hand out a free sample to meet people.',
  more: '{n} more people to meet around town.',
  stranger: 'Stranger',
  regular: 'Regular',
  loyal: 'Loyal',
  superfan: 'Superfan',
  loves: 'Loves',
  dislikes: 'Can’t stand',
  hangouts: 'Hangs out',
  favorites: 'Loved products',
  deals: '{n} deals · {spent} spent',
  haggle: 'Haggles: {style}',
  easygoing: 'easygoing',
  fair: 'fair',
  shrewd: 'shrewd',
  generous: 'generous',
  flaky: 'flaky',
  route: 'Set route',
  routeSet: 'Route set to {place}',
  message: 'Message thread',
  ageRole: '{age} · {role}',
});

function customers(sim: Sim): Array<{ def: CustomerDef; st: CustomerState }> {
  const out: Array<{ def: CustomerDef; st: CustomerState }> = [];
  for (const def of sim.content.customerList) {
    const st = sim.state.customers[def.id];
    if (st?.unlocked) out.push({ def, st });
  }
  const rank = { superfan: 3, loyal: 2, regular: 1, stranger: 0 } as const;
  return out.sort((a, b) => rank[b.st.level] - rank[a.st.level] || b.st.affinity - a.st.affinity || a.def.name.localeCompare(b.def.name));
}

function hours(from: number, to: number, clock24: boolean): string {
  return `${fmt.clock(from, clock24)}–${fmt.clock(to, clock24)}`;
}

function Detail({ sim, id }: { sim: Sim; id: CustomerId }) {
  useRev(sim, 'customers', 'messages');
  const { deps, ui } = useUi();
  const def = sim.content.customers[id];
  const st = sim.state.customers[id];
  if (!def || !st) return <EmptyState icon="user" title={tCon('empty')} />;
  const clock24 = deps.settings.get('game.clock24');
  const route = (place: string) => {
    deps.actions.setWaypoint(place);
    ui.toast({ kind: 'info', icon: 'route', title: tCon('routeSet', { place: sim.content.places[place as keyof typeof sim.content.places]?.name ?? place }) });
    ui.closePhone();
  };
  return (
    <ScrollArea class="hh-app-scroll">
      <div class="hh-contact">
        <div class="hh-contact-head">
          <Portrait appearance={appearanceOf(def.appearance)} framing="bust" shape="rounded" size="5rem" blink={false} />
          <span class="hh-contact-who">
            <strong>{def.name}</strong>
            <span class="hh-small">{tCon('ageRole', { age: def.age, role: def.archetype })}</span>
            <Chip tone={LEVEL_TONE[st.level]}>{tCon(st.level)}</Chip>
          </span>
        </div>
        <Meter value={levelProgress(st.level, st.affinity)} max={1} tone="lime" valueLabel={tCon('deals', { n: st.deals, spent: fmt.money(st.spent) })} />
        <p class="hh-contact-bio">{def.bio}</p>
        <span class="hh-small">{tCon('haggle', { style: tCon(def.haggle) })}</span>
        <h3 class="hh-label">{tCon('loves')}</h3>
        <div class="hh-emp-chips">
          {def.loves.map((e) => {
            const v = effectView(sim, e);
            return <Chip key={e} icon={v.icon} class="hh-effect-chip"><i class="hh-effect-dot" style={{ background: v.color }} aria-hidden="true" />{v.name}</Chip>;
          })}
        </div>
        <h3 class="hh-label">{tCon('dislikes')}</h3>
        <div class="hh-emp-chips">
          {def.dislikes.map((e) => {
            const v = effectView(sim, e);
            return <Chip key={e} icon={v.icon} tone="coral" class="hh-effect-chip">{v.name}</Chip>;
          })}
        </div>
        <h3 class="hh-label">{tCon('hangouts')}</h3>
        {def.hangouts.map((h, i) => (
          <ListRow
            key={`${h.place}-${i}`}
            icon="pin"
            title={sim.content.places[h.place]?.name ?? h.place}
            subtitle={hours(h.from, h.to, clock24)}
            trailing={<span class="hh-small">{tCon('route')}</span>}
            autofocus={i === 0}
            onPress={() => route(h.place)}
          />
        ))}
        {st.favorites.length > 0 && (
          <>
            <h3 class="hh-label">{tCon('favorites')}</h3>
            <ul class="hh-contact-favs">{st.favorites.map((p) => <li key={p}>{sim.state.products[p]?.name ?? p}</li>)}</ul>
          </>
        )}
        {sim.state.threads[id] && <Button variant="secondary" icon="messages" onPress={() => ui.navigatePhone('messages', { thread: id })}>{tCon('message')}</Button>}
      </div>
    </ScrollArea>
  );
}

export function ContactsApp({ params, open }: PhoneAppProps) {
  const sim = useSim('customers', 'messages');
  if (!sim) return <EmptyState icon="users" title={tCon('offline')} />;
  if (typeof params.customer === 'string') return <Detail sim={sim} id={params.customer as CustomerId} />;
  const list = customers(sim);
  const hidden = sim.content.customerList.length - list.length;
  if (list.length === 0) return <EmptyState icon="users" title={tCon('empty')} body={tCon('emptyBody')} />;
  return (
    <ScrollArea class="hh-app-scroll">
      {list.map(({ def, st }, i) => (
        <ListRow
          key={def.id}
          autofocus={i === 0}
          leading={<Portrait appearance={appearanceOf(def.appearance)} framing="head" shape="circle" size="2.6rem" blink={false} />}
          title={def.name}
          subtitle={def.loves.map((e) => sim.content.effects[e].name).join(' · ')}
          trailing={<Chip tone={LEVEL_TONE[st.level]}>{tCon(st.level)}</Chip>}
          onPress={() => open('contacts', { customer: def.id })}
        />
      ))}
      {hidden > 0 && <p class="hh-small hh-contacts-more">{tCon('more', { n: hidden })}</p>}
    </ScrollArea>
  );
}

export function contactsSearch(sim: Sim | null, query: string): PhoneSearchResult[] {
  if (!sim) return [];
  const q = query.toLowerCase();
  return customers(sim)
    .filter(({ def }) => def.name.toLowerCase().includes(q))
    .slice(0, 6)
    .map(({ def, st }) => ({ id: `con-${def.id}`, title: def.name, detail: tCon(st.level), icon: 'user' as const, appId: 'contacts', params: { customer: def.id } }));
}
