import { useState } from 'preact/hooks';
import type { AdditiveId } from '@/content/additives';
import type { EffectId } from '@/content/effects';
import { defineStrings } from '@/core/i18n';
import type { ProductState, Sim } from '@/sim';
import type { PhoneAppProps, PhoneSearchResult } from '../../api';
import { Button, IconButton } from '../../components/Button';
import { Card, Chip, EmptyState, ScrollArea } from '../../components/display';
import { cycleTab, Tabs, type TabDef } from '../../components/Tabs';
import { useUi } from '../../core/context';
import { useTabHost } from '../../core/tabhost';
import { Icon } from '../../icons/Icon';
import { useRev, useSim } from '../context';
import { contentIcon, effectView } from '../content';
import { doodleIcon, NotebookPage, tPage } from '../NotebookPage';

export const tNote = defineStrings('ui.game.notebook', {
  title: 'Notebook',
  offline: 'Ofelia’s Notebook opens once the season starts.',
  pages: 'Pages',
  products: 'Products',
  rules: 'Rules',
  noPages: 'No pages yet.',
  noPagesBody: 'Mix something at the workbench. Every new product earns a page.',
  noProducts: 'Nothing made yet.',
  noRules: 'No rules learned yet.',
  noRulesBody: 'Drop an additive into a product and see what it does. The Notebook remembers.',
  favorite: 'Favorite',
  unfavorite: 'Remove favorite',
  cookAgain: 'Cook again',
  queued: 'Queued {n} × {name}',
  made: 'Made {made} · sold {sold}',
  nothing: 'no change',
  removes: 'removes it',
  raw: 'Raw harvest',
});

type Tab = 'pages' | 'products' | 'rules';
const TABS: readonly TabDef<Tab>[] = [
  { id: 'pages', label: tNote('pages'), icon: 'notebook' },
  { id: 'products', label: tNote('products'), icon: 'jar' },
  { id: 'rules', label: tNote('rules'), icon: 'beaker' },
];

const COOK_QTY = 5;

function EffectDots({ sim, effects }: { sim: Sim; effects: readonly EffectId[] }) {
  return (
    <span class="hh-effect-dots">
      {effects.map((e) => {
        const v = effectView(sim, e);
        return <Chip key={e} class="hh-effect-chip" icon={v.icon}><i class="hh-effect-dot" style={{ background: v.color }} aria-hidden="true" />{v.name}</Chip>;
      })}
    </span>
  );
}

function PagesTab({ sim, open }: { sim: Sim; open: (index: number) => void }) {
  useRev(sim, 'notebook');
  const pages = [...sim.state.notebook].reverse();
  if (pages.length === 0) return <EmptyState icon="notebook" title={tNote('noPages')} body={tNote('noPagesBody')} />;
  return (
    <div class="hh-page-grid">
      {pages.map((p, i) => {
        const product = p.product ? sim.state.products[p.product] : null;
        return (
          <Card key={p.index} onPress={() => open(p.index)} autofocus={i === 0} class="hh-page-thumb" label={product?.name}>
            <span class="hh-page-thumb-doodle"><Icon name={doodleIcon(p.doodle)} /></span>
            <span class="hh-page-thumb-name">{product?.name ?? ''}</span>
            <span class="hh-small">{tPage(p.kind)}</span>
          </Card>
        );
      })}
    </div>
  );
}

function ProductRow({ sim, p, autofocus }: { sim: Sim; p: ProductState; autofocus: boolean }) {
  useRev(sim, 'products');
  const { ui } = useUi();
  const cook = () => {
    const res = sim.cmd.cookAgain(p.id, COOK_QTY);
    if (res.ok) ui.toast({ kind: 'success', icon: 'beaker', title: tNote('queued', { n: COOK_QTY, name: p.name }) });
    else ui.toast({ kind: 'warning', title: res.detail ?? p.name });
  };
  return (
    <Card class={`hh-product${p.favorite ? ' is-favorite' : ''}`}>
      <div class="hh-product-head">
        <strong>{p.name}</strong>
        <IconButton
          icon="heart"
          size="sm"
          variant={p.favorite ? 'primary' : 'ghost'}
          label={p.favorite ? tNote('unfavorite') : tNote('favorite')}
          autofocus={autofocus}
          onPress={() => void sim.cmd.favorite(p.id, !p.favorite)}
        />
      </div>
      <EffectDots sim={sim} effects={p.effects} />
      <div class="hh-product-foot">
        <span class="hh-small">{p.base ? tNote('made', { made: p.made, sold: p.sold }) : tNote('raw')}</span>
        {p.base && <Button size="sm" variant="secondary" icon="refresh" onPress={cook}>{tNote('cookAgain')}</Button>}
      </div>
    </Card>
  );
}

function ProductsTab({ sim }: { sim: Sim }) {
  useRev(sim, 'products');
  const list = Object.values(sim.state.products).filter((p): p is ProductState => !!p)
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.discoveredAt - a.discoveredAt);
  if (list.length === 0) return <EmptyState icon="jar" title={tNote('noProducts')} body={tNote('noPagesBody')} />;
  return <div class="hh-emp-stack">{list.map((p, i) => <ProductRow key={p.id} sim={sim} p={p} autofocus={i === 0} />)}</div>;
}

function RulesTab({ sim }: { sim: Sim }) {
  useRev(sim, 'notebook');
  const byAdditive = new Map<AdditiveId, EffectId[]>();
  for (const pair of sim.state.knowledge.rules) {
    const [a, e] = pair.split(':') as [AdditiveId, EffectId];
    if (!sim.content.additives[a] || !sim.content.effects[e]) continue;
    byAdditive.set(a, [...(byAdditive.get(a) ?? []), e]);
  }
  if (byAdditive.size === 0) return <EmptyState icon="beaker" title={tNote('noRules')} body={tNote('noRulesBody')} />;
  return (
    <div class="hh-emp-stack">
      {[...byAdditive.entries()].map(([a, effects]) => {
        const add = sim.content.additives[a];
        return (
          <Card key={a} class="hh-rule-card">
            <div class="hh-rule-head">
              <span class="hh-rule-icon" style={{ color: add.color }}><Icon name={contentIcon(add.icon, 'flask')} /></span>
              <strong>{add.name}</strong>
            </div>
            <ul class="hh-rule-list">
              {effects.map((e) => {
                const rule = sim.content.rules.find((r) => r.id === `${a}:${e}`);
                const from = effectView(sim, e);
                const to = rule?.to ? effectView(sim, rule.to) : null;
                return (
                  <li key={e}>
                    <i class="hh-effect-dot" style={{ background: from.color }} aria-hidden="true" />{from.name}
                    <Icon name="chevronRight" class="hh-rule-arrow" />
                    {rule ? (to ? <><i class="hh-effect-dot" style={{ background: to.color }} aria-hidden="true" />{to.name}</> : <em>{tNote('removes')}</em>) : <em>{tNote('nothing')}</em>}
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}

export function NotebookApp({ params, open }: PhoneAppProps) {
  const sim = useSim('notebook', 'products', 'jobs');
  const [tab, setTab] = useState<Tab>((typeof params.tab === 'string' ? params.tab : 'pages') as Tab);
  useTabHost((d) => setTab((t) => cycleTab(TABS, t, d)));
  if (!sim) return <EmptyState icon="notebook" title={tNote('offline')} />;
  const pageIndex = typeof params.page === 'number' ? params.page : null;
  const page = pageIndex === null ? null : sim.state.notebook[pageIndex] ?? null;
  if (page) {
    return (
      <ScrollArea class="hh-app-scroll">
        <div class="hh-page-wrap" data-focusable="" tabIndex={-1} data-autofocus="">
          <NotebookPage sim={sim} page={page} />
        </div>
      </ScrollArea>
    );
  }
  return (
    <div class="hh-app-tabs">
      <Tabs tabs={TABS} value={tab} onChange={setTab} compact />
      <ScrollArea class="hh-app-scroll" key={tab}>
        {tab === 'pages' && <PagesTab sim={sim} open={(i) => open('notebook', { page: i })} />}
        {tab === 'products' && <ProductsTab sim={sim} />}
        {tab === 'rules' && <RulesTab sim={sim} />}
      </ScrollArea>
    </div>
  );
}

export function notebookSearch(sim: Sim | null, query: string): PhoneSearchResult[] {
  if (!sim) return [];
  const q = query.toLowerCase();
  return Object.values(sim.state.products)
    .filter((p): p is ProductState => !!p && p.name.toLowerCase().includes(q))
    .slice(0, 6)
    .map((p) => ({ id: `prod-${p.id}`, title: p.name, detail: p.effects.map((e) => sim.content.effects[e].name).join(' · '), icon: 'jar' as const, appId: 'notebook', params: p.page !== null ? { page: p.page } : { tab: 'products' } }));
}
