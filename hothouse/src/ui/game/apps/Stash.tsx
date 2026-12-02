import type { AdditiveId } from '@/content/additives';
import type { PropertyId } from '@/content/ids';
import type { StrainId } from '@/content/strains';
import { defineStrings, fmt } from '@/core/i18n';
import type { Sim, StackId } from '@/sim';
import type { PhoneAppProps } from '../../api';
import { Card, EmptyState, ScrollArea, Stars } from '../../components/display';
import { Icon } from '../../icons/Icon';
import { useRev, useSim } from '../context';
import { contentIcon, stackView } from '../content';

export const tStash = defineStrings('ui.game.stash', {
  title: 'Stash',
  offline: 'Your stash opens with the season.',
  bag: 'Go-Bag',
  bagEmpty: 'Nothing packed. Harvest something or pack from a stash.',
  units: '{n} units',
  each: '{price} each',
  supplies: 'Seeds and additives',
  noSupplies: 'No seeds or additives. Sod Almighty and Mama Yoli’s sell both.',
  seeds: 'Seeds',
  additives: 'Additives',
  empty: 'Empty',
});

function StackRows({ sim, stacks }: { sim: Sim; stacks: Readonly<Record<StackId, number>> }) {
  useRev(sim, 'inventory', 'properties');
  const rows = Object.entries(stacks).filter(([, n]) => n > 0);
  return (
    <>
      {rows.map(([stack, n]) => {
        const v = stackView(sim, stack);
        if (!v) return null;
        return (
          <div key={stack} class="hh-stash-row">
            <span class="hh-stash-swatch" style={{ background: v.color }} aria-hidden="true" />
            <span class="hh-stash-text">
              <strong>{v.name}</strong>
              <span class="hh-small"><Stars value={v.stars} size="0.8em" /> · {tStash('each', { price: fmt.money(sim.query.unitValue(stack)) })}</span>
            </span>
            <strong class="hh-num hh-stash-units">{n}</strong>
          </div>
        );
      })}
    </>
  );
}

export function StashApp(_: PhoneAppProps) {
  const sim = useSim('inventory', 'supplies', 'properties');
  if (!sim) return <EmptyState icon="bag" title={tStash('offline')} />;
  const bagUnits = sim.query.bagUnits();
  const props = (Object.keys(sim.state.properties) as PropertyId[]).filter((id) => sim.state.properties[id].owned);
  const seeds: Array<[StrainId, number]> = [];
  const adds: Array<[AdditiveId, number]> = [];
  for (const [k, n] of Object.entries(sim.state.supplies)) {
    if (!n) continue;
    if (k.startsWith('seed:')) seeds.push([k.slice(5) as StrainId, n]);
    else if (k.startsWith('add:')) adds.push([k.slice(4) as AdditiveId, n]);
  }
  return (
    <ScrollArea class="hh-app-scroll">
      <div class="hh-emp-stack">
        <Card class="hh-stash-card">
          <div class="hh-stash-head"><Icon name="bag" /><strong>{tStash('bag')}</strong><span class="hh-small hh-num">{tStash('units', { n: bagUnits })}</span></div>
          {bagUnits === 0 ? <p class="hh-small">{tStash('bagEmpty')}</p> : <StackRows sim={sim} stacks={sim.state.bag} />}
        </Card>
        {props.map((id) => {
          const p = sim.state.properties[id];
          const units = Object.values(p.stash).reduce((a, b) => a + b, 0);
          return (
            <Card key={id} class="hh-stash-card">
              <div class="hh-stash-head"><Icon name="house" /><strong>{sim.content.properties[id].name}</strong><span class="hh-small hh-num">{tStash('units', { n: units })}</span></div>
              {units === 0 ? <p class="hh-small">{tStash('empty')}</p> : <StackRows sim={sim} stacks={p.stash} />}
            </Card>
          );
        })}
        <Card class="hh-stash-card">
          <div class="hh-stash-head"><Icon name="seedling" /><strong>{tStash('supplies')}</strong></div>
          {seeds.length + adds.length === 0 && <p class="hh-small">{tStash('noSupplies')}</p>}
          {seeds.length > 0 && <h3 class="hh-label">{tStash('seeds')}</h3>}
          {seeds.map(([s, n]) => {
            const def = sim.query.strainDef(s);
            return (
              <div key={s} class="hh-stash-row">
                <span class="hh-stash-swatch" style={{ background: def?.look.petal ?? '#B8F54A' }} aria-hidden="true" />
                <span class="hh-stash-text"><strong>{def?.name ?? s}</strong></span>
                <strong class="hh-num hh-stash-units">{n}</strong>
              </div>
            );
          })}
          {adds.length > 0 && <h3 class="hh-label">{tStash('additives')}</h3>}
          {adds.map(([a, n]) => {
            const def = sim.content.additives[a];
            return (
              <div key={a} class="hh-stash-row">
                <span class="hh-stash-icon" style={{ color: def.color }}><Icon name={contentIcon(def.icon, 'flask')} /></span>
                <span class="hh-stash-text"><strong>{def.name}</strong></span>
                <strong class="hh-num hh-stash-units">{n}</strong>
              </div>
            );
          })}
        </Card>
      </div>
    </ScrollArea>
  );
}
