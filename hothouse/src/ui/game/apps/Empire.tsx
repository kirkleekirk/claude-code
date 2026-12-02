import { useState } from 'preact/hooks';
import type { PropertyId, UpgradeId } from '@/content/ids';
import { defineStrings, fmt } from '@/core/i18n';
import type { Sim, UpgradeListing } from '@/sim';
import type { PhoneAppProps } from '../../api';
import { Button } from '../../components/Button';
import { Card, Chip, EmptyState, ListRow, Meter, ScrollArea } from '../../components/display';
import { MoneyText } from '../../components/MoneyText';
import { cycleTab, Tabs, type TabDef } from '../../components/Tabs';
import { useUi } from '../../core/context';
import { useTabHost } from '../../core/tabhost';
import { Icon } from '../../icons/Icon';
import { useRev, useSim } from '../context';
import { contentIcon } from '../content';
import { Logo } from '../Logo';

export const tEmp = defineStrings('ui.game.empire', {
  title: 'Empire',
  offline: 'Start a season to see your empire.',
  today: 'Today',
  upgrades: 'Upgrades',
  operations: 'Operations',
  forecast: 'Forecast',
  dirty: 'Cash',
  clean: 'Clean',
  owed: 'Owed to Don Vale',
  nextCheck: '{amount} expected by Day {day}',
  rank: 'Rank {n} · {title}',
  xp: '{xp} / {next} XP',
  maxRank: 'Top rank',
  nextUnlock: 'Next: {what}',
  earned: 'Earned',
  spent: 'Spent',
  deals: 'Deals',
  perfect: 'Perfect',
  units: 'Units sold',
  harvested: 'Harvested',
  discoveries: 'Discoveries',
  brand: 'Brand',
  hype: 'Hype',
  noBrand: 'No name yet',
  noBrandBody: 'A name and a logo turn a bag of flowers into a brand.',
  nameBrand: 'Name your brand',
  editBrand: 'Edit brand',
  buy: 'Buy · {cost}',
  owned: 'Installed',
  bought: '{name} installed',
  ripe: '{n} ripe',
  thirsty: '{n} thirsty',
  growing: '{n} growing',
  jobs: '{n} jobs',
  stash: '{n} in stash',
  notOwned: 'Not yours yet',
  visibility: 'Visibility',
  security: 'Security',
  demand: 'Demand',
  noProps: 'No properties yet.',
  dripTip: 'Ofelia says: buy this one first.',
});

type Tab = 'today' | 'upgrades' | 'operations' | 'forecast';
const TABS: readonly TabDef<Tab>[] = [
  { id: 'today', label: tEmp('today'), icon: 'calendar' },
  { id: 'upgrades', label: tEmp('upgrades'), icon: 'wrench' },
  { id: 'operations', label: tEmp('operations'), icon: 'house' },
  { id: 'forecast', label: tEmp('forecast'), icon: 'trendUp' },
];

function BrandCard({ sim }: { sim: Sim }) {
  useRev(sim, 'brand');
  const { ui } = useUi();
  const b = sim.state.brand;
  return (
    <Card class="hh-emp-brand">
      {b ? <Logo logo={b.logo} name={b.name} size="3.6rem" /> : <span class="hh-emp-brand-empty"><Icon name="tag" /></span>}
      <span class="hh-emp-brand-text">
        <span class="hh-label">{tEmp('brand')}</span>
        <strong>{b ? b.name : tEmp('noBrand')}</strong>
        {b ? <Meter value={b.hype} max={100} tone="pink" label={tEmp('hype')} valueLabel={`${Math.round(b.hype)}`} /> : <span class="hh-small">{tEmp('noBrandBody')}</span>}
      </span>
      <Button size="sm" variant={b ? 'secondary' : 'primary'} icon={b ? 'edit' : 'tag'} onPress={() => void ui.openBrandEditor()}>
        {b ? tEmp('editBrand') : tEmp('nameBrand')}
      </Button>
    </Card>
  );
}

function TodayTab({ sim }: { sim: Sim }) {
  useRev(sim, 'cash', 'progression', 'brand');
  const m = sim.state.money;
  const rank = sim.query.rank();
  const day = sim.query.today();
  const debtLeft = Math.max(0, m.debt.principal - m.debt.paid);
  const stats: Array<[string, string]> = [
    [tEmp('earned'), fmt.money(day.earned)], [tEmp('spent'), fmt.money(day.spent)], [tEmp('deals'), fmt.int(day.deals)],
    [tEmp('perfect'), fmt.int(day.perfect)], [tEmp('units'), fmt.int(day.units)], [tEmp('harvested'), fmt.int(day.harvested)],
    [tEmp('discoveries'), fmt.int(day.discoveries)],
  ];
  return (
    <div class="hh-emp-stack">
      <Card class="hh-emp-cash">
        <span class="hh-label">{tEmp('dirty')}</span>
        <MoneyText value={Math.round(m.dirty)} class="hh-emp-cash-big" />
        <span class="hh-small">{tEmp('clean')} <strong class="hh-num hh-emp-clean">{fmt.money(m.clean)}</strong></span>
        {debtLeft > 0 && !m.debt.settled && (
          <span class="hh-small hh-emp-debt">
            <Icon name="bank" /> {tEmp('owed')} <strong class="hh-num">{fmt.money(debtLeft)}</strong>
            {m.debt.nextCheckDay > 0 && <> · {tEmp('nextCheck', { amount: fmt.money(Math.max(0, m.debt.expectedByCheck - m.debt.paid)), day: m.debt.nextCheckDay })}</>}
          </span>
        )}
      </Card>
      <BrandCard sim={sim} />
      <Card class="hh-emp-rank">
        <strong>{tEmp('rank', { n: rank.rank, title: rank.title })}</strong>
        <Meter value={rank.progress} max={1} tone="lime" valueLabel={rank.xpNext === null ? tEmp('maxRank') : tEmp('xp', { xp: fmt.int(rank.xpThis), next: fmt.int(rank.xpNext) })} />
        {rank.nextUnlocks[0] && <span class="hh-small">{tEmp('nextUnlock', { what: rank.nextUnlocks.slice(0, 2).map((u) => u.label).join(' · ') })}</span>}
      </Card>
      <div class="hh-emp-stats">
        {stats.map(([k, v]) => (
          <div key={k} class="hh-emp-stat"><span class="hh-label">{k}</span><strong class="hh-num">{v}</strong></div>
        ))}
      </div>
    </div>
  );
}

function UpgradeRow({ sim, u, autofocus, tip }: { sim: Sim; u: UpgradeListing; autofocus: boolean; tip: boolean }) {
  useRev(sim, 'upgrades', 'cash');
  const { ui } = useUi();
  const buy = () => {
    const res = sim.cmd.buyUpgrade(u.id as UpgradeId);
    if (res.ok) ui.toast({ kind: 'success', icon: contentIcon(u.icon, 'wrench'), title: tEmp('bought', { name: u.name }), deltas: [{ label: u.name, value: -res.value.cost, format: 'money' }] });
    else ui.toast({ kind: 'warning', title: res.detail ?? u.name });
  };
  const disabled = u.owned ? true : u.locked ? (u.reason ?? true) : !u.affordable ? tEmp('buy', { cost: fmt.money(u.cost) }) : false;
  return (
    <div class={`hh-upgrade${u.owned ? ' is-owned' : ''}${u.locked ? ' is-locked' : ''}${tip ? ' is-tip' : ''}`}>
      <span class="hh-upgrade-icon"><Icon name={u.locked ? 'lock' : contentIcon(u.icon, 'wrench')} /></span>
      <span class="hh-upgrade-text">
        <strong>{u.name}</strong>
        <span class="hh-small">{u.locked ? u.reason : u.line}</span>
        {tip && <span class="hh-hand hh-upgrade-tip">{tEmp('dripTip')}</span>}
      </span>
      {u.owned ? (
        <Chip tone="lime" icon="check">{tEmp('owned')}</Chip>
      ) : (
        <Button size="sm" variant={u.affordable && !u.locked ? 'primary' : 'secondary'} disabled={disabled} autofocus={autofocus} onPress={buy}>
          {tEmp('buy', { cost: fmt.money(u.cost) })}
        </Button>
      )}
    </div>
  );
}

function UpgradesTab({ sim }: { sim: Sim }) {
  useRev(sim, 'upgrades', 'cash', 'story', 'progression');
  const list = sim.query.upgrades();
  const pro = sim.query.prologue();
  const dripStep = !pro.done && pro.beat === 'dripBought';
  const first = dripStep ? 'dripIrrigation' : list.find((u) => !u.owned && !u.locked)?.id;
  return (
    <div class="hh-emp-stack">
      {list.map((u) => <UpgradeRow key={u.id} sim={sim} u={u} autofocus={u.id === first} tip={dripStep && u.id === 'dripIrrigation'} />)}
    </div>
  );
}

function OperationsTab({ sim }: { sim: Sim }) {
  useRev(sim, 'properties', 'plants', 'jobs', 'inventory');
  const ops = sim.query.operations().sort((a, b) => Number(b.owned) - Number(a.owned));
  if (!ops.some((o) => o.owned)) return <EmptyState icon="house" title={tEmp('noProps')} />;
  return (
    <div class="hh-emp-stack">
      {ops.map((o) => {
        const name = sim.content.properties[o.id as PropertyId]?.name ?? o.id;
        if (!o.owned) return <ListRow key={o.id} icon="lock" title={name} subtitle={tEmp('notOwned')} class="is-dim" />;
        return (
          <Card key={o.id} class="hh-emp-prop">
            <strong>{name}</strong>
            <div class="hh-emp-chips">
              {o.ripe > 0 && <Chip tone="lime" icon="scissors">{tEmp('ripe', { n: o.ripe })}</Chip>}
              {o.thirsty > 0 && <Chip tone="lagoon" icon="drop">{tEmp('thirsty', { n: o.thirsty })}</Chip>}
              {o.growing > 0 && <Chip icon="seedling">{tEmp('growing', { n: o.growing })}</Chip>}
              {o.jobs > 0 && <Chip icon="beaker">{tEmp('jobs', { n: o.jobs })}</Chip>}
              <Chip icon="jar">{tEmp('stash', { n: o.stashUnits })}</Chip>
            </div>
            <Meter value={o.visibility} max={100} tone="coral" label={tEmp('visibility')} valueLabel={`${Math.round(o.visibility)}`} />
            <Meter value={o.security} max={100} tone="lagoon" label={tEmp('security')} valueLabel={`${Math.round(o.security)}`} />
            {o.alerts.length > 0 && <div class="hh-emp-alerts">{o.alerts.map((a) => <span key={a} class="hh-small"><Icon name="warning" /> {a}</span>)}</div>}
          </Card>
        );
      })}
    </div>
  );
}

function ForecastTab({ sim }: { sim: Sim }) {
  const rows = sim.query.forecast().sort((a, b) => b.demand - a.demand);
  return (
    <div class="hh-emp-stack">
      {rows.map((f) => {
        const d = sim.content.districts[f.district];
        return (
          <div key={f.district} class="hh-forecast">
            <span class="hh-forecast-dot" style={{ background: d.color }} aria-hidden="true" />
            <span class="hh-forecast-text">
              <strong>{d.name}</strong>
              <span class="hh-small">{f.wants.join(' · ')}</span>
            </span>
            <span class="hh-forecast-demand">
              <Meter value={f.demand - 0.5} max={1.5} tone={f.trend > 0 ? 'lime' : f.trend < 0 ? 'coral' : 'gold'} label={tEmp('demand')} />
              <Icon name={f.trend > 0 ? 'trendUp' : f.trend < 0 ? 'trendDown' : 'minus'} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function EmpireApp({ params }: PhoneAppProps) {
  const sim = useSim('cash', 'upgrades', 'progression', 'brand', 'properties', 'plants', 'jobs', 'story');
  const initial = (typeof params.tab === 'string' && TABS.some((t) => t.id === params.tab) ? params.tab : 'today') as Tab;
  const [tab, setTab] = useState<Tab>(initial);
  useTabHost((d) => setTab((t) => cycleTab(TABS, t, d)));
  if (!sim) return <EmptyState icon="crown" title={tEmp('offline')} />;
  return (
    <div class="hh-app-tabs">
      <Tabs tabs={TABS} value={tab} onChange={setTab} compact />
      <ScrollArea class="hh-app-scroll" key={tab}>
        {tab === 'today' && <TodayTab sim={sim} />}
        {tab === 'upgrades' && <UpgradesTab sim={sim} />}
        {tab === 'operations' && <OperationsTab sim={sim} />}
        {tab === 'forecast' && <ForecastTab sim={sim} />}
      </ScrollArea>
    </div>
  );
}
