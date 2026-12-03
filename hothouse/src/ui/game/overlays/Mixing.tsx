import { useRef, useState } from 'preact/hooks';
import type { AdditiveId } from '@/content/additives';
import type { PropertyId } from '@/content/ids';
import { defineStrings, fmt } from '@/core/i18n';
import type { MixPreview, Sim, StackId } from '@/sim';
import { Button } from '../../components/Button';
import { ActionHint } from '../../components/Glyph';
import { Field, StepperView } from '../../components/controls';
import { Chip, EmptyState, Stars } from '../../components/display';
import { useFocusScope, useSound, useUi } from '../../core/context';
import { Icon } from '../../icons/Icon';
import type { LayerEntry } from '../../runtime';
import { useSim } from '../context';
import { contentIcon, effectView, stackView } from '../content';
import { NotebookPage } from '../NotebookPage';

export const tMix = defineStrings('ui.game.mix', {
  title: 'Workbench',
  base: 'Base',
  additive: 'Additive {n}',
  none: 'None',
  qty: 'Batch',
  preview: 'What you’ll get',
  exact: 'Ofelia knows this one: exact.',
  guess: 'Some of this is a guess. Try it.',
  known: 'You’ve made this: {name}',
  fresh: 'New product!',
  fused: 'Fusion',
  harmony: 'Harmony: {name}',
  value: '{price} each',
  mix: 'Mix {n}',
  cancel: 'Step away',
  units: '{n} available',
  have: '{n} left',
  noBase: 'Nothing to mix.',
  noBaseBody: 'Harvest something first; bases come from your bag and this property’s stash.',
  noAdd: 'No additives.',
  noAddBody: 'Mama Yoli’s sells most of them. Sod Almighty has honey.',
  pickOne: 'Pick at least one additive.',
  cap: 'Room for {n} effects',
  // reveal
  revealNew: 'New product',
  revealAgain: 'Made again',
  made: '{n} × {name}',
  xp: '+{n} XP',
  nice: 'Nice',
  rule: 'Rule learned',
  effect: 'New effect',
  harmonyFound: 'Harmony',
  apex: 'Apex!',
  product: 'New page',
});

const MAX_ADDITIVES = 3;

interface Base {
  stack: StackId;
  units: number;
}

function basesFor(sim: Sim, prop: PropertyId): Base[] {
  const units = new Map<StackId, number>();
  const add = (src: Readonly<Record<StackId, number>>) => {
    for (const [s, n] of Object.entries(src)) if (n > 0) units.set(s, (units.get(s) ?? 0) + n);
  };
  add(sim.state.bag);
  add(sim.state.properties[prop]?.stash ?? {});
  return [...units.entries()]
    .filter(([s]) => {
      const st = sim.query.parseStack(s);
      return st && sim.state.products[st.product]?.tier === 'bloom';
    })
    .map(([stack, n]) => ({ stack, units: n }))
    .sort((a, b) => b.units - a.units);
}

/** The workbench's batch size: five, or more with the bowl upgrades. */
function batchCap(sim: Sim): number {
  let cap = 5;
  for (const id of sim.state.upgrades) cap = Math.max(cap, sim.content.upgrades[id]?.effects.batch ?? 0);
  return cap;
}

function PreviewCard({ sim, preview }: { sim: Sim; preview: MixPreview }) {
  const known = preview.known ? sim.state.products[preview.known] : null;
  return (
    <div class={`hh-mix-preview${preview.exact ? ' is-exact' : ''}`} aria-live="polite">
      <span class="hh-label">{tMix('preview')}</span>
      <div class="hh-mix-effects">
        {preview.effects.map((e, i) => {
          if (!e.effect) return <span key={i} class="hh-mix-unknown" title={e.from ? effectView(sim, e.from).name : undefined}>?</span>;
          const v = effectView(sim, e.effect);
          return (
            <Chip key={`${e.effect}-${i}`} icon={v.icon} class={`hh-effect-chip hh-mix-${e.source}`} tone={e.source === 'fused' ? 'gold' : 'neutral'}>
              <i class="hh-effect-dot" style={{ background: v.color }} aria-hidden="true" />{v.name}
              {e.source === 'transformed' && e.from && <span class="hh-mix-from"> ← {effectView(sim, e.from).name}</span>}
              {e.source === 'added' && <span class="hh-mix-from"> +</span>}
            </Chip>
          );
        })}
      </div>
      <div class="hh-mix-meta">
        {preview.fused && <Chip tone="gold" icon="crown">{tMix('fused')}</Chip>}
        {preview.harmony && <Chip tone="pink" icon="sparkles">{tMix('harmony', { name: sim.content.harmonies[preview.harmony].name })}</Chip>}
        <span class="hh-small">{preview.exact ? (known ? tMix('known', { name: known.name }) : tMix('fresh')) : tMix('guess')}</span>
        {preview.value > 0 && <strong class="hh-num hh-money">{tMix('value', { price: fmt.money(preview.value) })}</strong>}
      </div>
    </div>
  );
}

/** Pick a base and up to three additives with a live preview; the game shakes and reveals. */
export function MixingOverlay({ entry }: { entry: Extract<LayerEntry, { kind: 'mixing' }> }) {
  const { ui } = useUi();
  const play = useSound();
  const sim = useSim('inventory', 'supplies', 'products', 'notebook');
  const ref = useRef<HTMLDivElement>(null);
  const prop = entry.spec.property;
  const bases = sim ? basesFor(sim, prop) : [];
  // Additives in hand, in the content's flavour order (citrus, sweet, spicy, buzz, briny, glow).
  const owned = sim ? sim.content.additiveIds.filter((a) => (sim.state.supplies[`add:${a}`] ?? 0) > 0) : [];
  const [base, setBase] = useState<StackId | null>(bases[0]?.stack ?? null);
  const [slots, setSlots] = useState<Array<AdditiveId | null>>(() => [owned[0] ?? null, null, null]);
  const [qty, setQty] = useState(1);
  const cancel = () => ui.resolveLayer(entry.id, { kind: 'cancel' });
  useFocusScope(ref, { name: 'mixing', context: 'menu', onBack: cancel });
  if (!sim) return null;

  const chosen = slots.filter((a): a is AdditiveId => !!a);
  const baseUnits = bases.find((b) => b.stack === base)?.units ?? 0;
  const supplyLimit = chosen.length
    ? Math.min(...chosen.map((a) => Math.floor((sim.state.supplies[`add:${a}`] ?? 0) / chosen.filter((x) => x === a).length)))
    : 0;
  const maxQty = Math.max(1, Math.min(batchCap(sim), baseUnits, supplyLimit || 1));
  const n = Math.min(qty, maxQty);
  const preview = base && chosen.length ? sim.query.mixPreview(base, chosen, prop) : null;
  const view = base ? stackView(sim, base) : null;
  const mix = () => {
    if (!base || chosen.length === 0) {
      play('error');
      return;
    }
    ui.resolveLayer(entry.id, { kind: 'mix', base, additives: chosen, qty: n });
  };
  const cycleSlot = (i: number, d: -1 | 1) => {
    const options: Array<AdditiveId | null> = [null, ...owned];
    const cur = options.indexOf(slots[i] ?? null);
    const next = options[(cur + d + options.length) % options.length] ?? null;
    play('tab');
    setSlots((s) => s.map((x, j) => (j === i ? next : x)));
  };

  const empty = bases.length === 0 ? 'base' : owned.length === 0 ? 'add' : null;
  return (
    <div class="hh-overlay hh-mixing hh-interactive">
      <div class="hh-scrim" onClick={cancel} />
      <div ref={ref} class="hh-mix-panel hh-glass hh-enter" role="dialog" aria-modal="true" aria-label={tMix('title')}>
        <header class="hh-mix-head">
          <span class="hh-mix-head-icon"><Icon name="bowl" /></span>
          <h1 class="hh-title">{tMix('title')}</h1>
          <span class="hh-small">{tMix('cap', { n: sim.query.mixCap(prop) })}</span>
        </header>
        {empty ? (
          <EmptyState icon={empty === 'base' ? 'leaf' : 'flask'} title={empty === 'base' ? tMix('noBase') : tMix('noAdd')} body={empty === 'base' ? tMix('noBaseBody') : tMix('noAddBody')} action={<Button variant="secondary" autofocus onPress={cancel}>{tMix('cancel')}</Button>} />
        ) : (
          <div class="hh-mix-body">
            <div class="hh-mix-fields">
              <Field
                label={tMix('base')}
                desc={tMix('units', { n: baseUnits })}
                autofocus
                onAdjust={(d) => {
                  const i = bases.findIndex((b) => b.stack === base);
                  play('tab');
                  setBase(bases[(i + d + bases.length) % bases.length]!.stack);
                }}
              >
                {view && <span class="hh-mix-base"><span class="hh-stash-swatch" style={{ background: view.color }} /> {view.name} <Stars value={view.stars} size="0.8em" /></span>}
              </Field>
              {Array.from({ length: MAX_ADDITIVES }, (_, i) => {
                const a = slots[i] ?? null;
                const def = a ? sim.content.additives[a] : null;
                return (
                  <Field key={i} label={tMix('additive', { n: i + 1 })} desc={a ? tMix('have', { n: sim.state.supplies[`add:${a}`] ?? 0 }) : undefined} onAdjust={(d) => cycleSlot(i, d)} onActivate={() => cycleSlot(i, 1)}>
                    <span class="hh-ctl hh-picker">
                      <button type="button" tabIndex={-1} class="hh-picker-btn" aria-label="Previous" onClick={() => cycleSlot(i, -1)}><Icon name="chevronLeft" /></button>
                      <span class="hh-picker-value hh-mix-add">
                        {def ? <><Icon name={contentIcon(def.icon, 'flask')} style={{ color: def.color }} /> {def.name}</> : <em>{tMix('none')}</em>}
                      </span>
                      <button type="button" tabIndex={-1} class="hh-picker-btn" aria-label="Next" onClick={() => cycleSlot(i, 1)}><Icon name="chevronRight" /></button>
                    </span>
                  </Field>
                );
              })}
              <Field label={tMix('qty')} onAdjust={(d) => setQty(Math.max(1, Math.min(maxQty, n + d)))}>
                <StepperView value={n} min={1} max={maxQty} onChange={setQty} />
              </Field>
            </div>
            {preview ? <PreviewCard sim={sim} preview={preview} /> : <p class="hh-small hh-mix-pick">{tMix('pickOne')}</p>}
          </div>
        )}
        {!empty && (
          <footer class="hh-mix-foot">
            <ActionHint action="uiX" size="sm">{tMix('additive', { n: '' }).trim()}</ActionHint>
            <span class="hh-spacer" />
            <Button variant="ghost" onPress={cancel}>{tMix('cancel')}</Button>
            <Button variant="primary" icon="bowl" disabled={chosen.length === 0 ? tMix('pickOne') : false} onPress={mix}>{tMix('mix', { n })}</Button>
          </footer>
        )}
      </div>
    </div>
  );
}

/** After the shake: what came out, what was learned, and a Notebook page on a discovery. */
export function MixRevealCard({ entry }: { entry: Extract<LayerEntry, { kind: 'mixReveal' }> }) {
  const { ui } = useUi();
  const sim = useSim('notebook', 'products');
  const ref = useRef<HTMLDivElement>(null);
  const close = () => ui.resolveLayer(entry.id);
  useFocusScope(ref, { name: 'mix-reveal', context: 'menu', onBack: close });
  if (!sim) return null;
  const r = entry.result;
  const product = sim.state.products[r.product];
  const DISCOVERY_ICON = { product: 'sparkles', rule: 'beaker', effect: 'star', harmony: 'sparkles', apex: 'crown' } as const;
  return (
    <div class="hh-overlay hh-reveal hh-interactive">
      <div class="hh-scrim" onClick={close} />
      <div ref={ref} class={`hh-reveal-layout${r.page ? ' has-page' : ''}`} role="dialog" aria-modal="true" aria-label={product?.name}>
        <div class="hh-reveal-card hh-glass hh-enter">
          <span class={`hh-reveal-kicker${r.isNew ? ' is-new' : ''}`}>{r.isNew ? tMix('revealNew') : tMix('revealAgain')}</span>
          <h1 class="hh-reveal-name hh-title-italic">{product?.name ?? r.product}</h1>
          <div class="hh-mix-effects hh-stagger">
            {r.effects.map((e) => {
              const v = effectView(sim, e);
              return <Chip key={e} icon={v.icon} class="hh-effect-chip" tone={e === r.fused ? 'gold' : 'neutral'}><i class="hh-effect-dot" style={{ background: v.color }} aria-hidden="true" />{v.name}</Chip>;
            })}
          </div>
          {r.discoveries.length > 0 && (
            <ul class="hh-reveal-found">
              {r.discoveries.map((d) => (
                <li key={`${d.kind}-${d.id}`}><Icon name={DISCOVERY_ICON[d.kind]} /> <span class="hh-label">{tMix(d.kind === 'harmony' ? 'harmonyFound' : d.kind)}</span> {d.label}</li>
              ))}
            </ul>
          )}
          <div class="hh-reveal-stats">
            <span class="hh-num">{tMix('made', { n: r.units, name: product?.name ?? '' })}</span>
            <strong class="hh-num hh-money">{tMix('value', { price: fmt.money(r.value) })}</strong>
            {r.xp > 0 && <span class="hh-num hh-reveal-xp">{tMix('xp', { n: r.xp })}</span>}
          </div>
          <Button variant="primary" icon="check" autofocus onPress={close}>{tMix('nice')}</Button>
        </div>
        {r.page && (
          <div class="hh-reveal-page">
            <NotebookPage sim={sim} page={r.page} />
          </div>
        )}
      </div>
    </div>
  );
}
