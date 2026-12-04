import { useRef, useState } from 'preact/hooks';
import { defineStrings, fmt } from '@/core/i18n';
import type { HaggleInfo, Sim, StackId } from '@/sim';
import type { HaggleResult } from '../../api';
import { Button } from '../../components/Button';
import { ActionHint } from '../../components/Glyph';
import { adjustSlider, Field, SliderView, StepperView } from '../../components/controls';
import { Chip, Stars } from '../../components/display';
import { useFocusScope, useSound, useUi } from '../../core/context';
import { Icon } from '../../icons/Icon';
import { Portrait } from '../../portrait/Portrait';
import type { LayerEntry } from '../../runtime';
import type { Expression } from '../../api';
import { useSim } from '../context';
import { appearanceOf, effectView, stackView } from '../content';
import { moodFor, priceStep, sliderT, type Mood } from './logic';

export const tHag = defineStrings('ui.game.haggle', {
  wants: 'Wants {n} ×',
  anything: 'anything good',
  product: 'Product',
  qty: 'Quantity',
  price: 'Price each',
  total: '{total} total',
  offer: 'Offer {price}',
  auto: 'Auto-price {price}',
  walk: 'Walk away',
  counter: 'They’ll do {price} each',
  take: 'Take {price}',
  loves: 'Loves it',
  fits: 'Good fit',
  misses: 'Not what they asked for',
  noStock: 'Nothing in your bag for this one.',
  happy: 'Happy',
  tense: 'Getting tense',
  gone: 'Walks',
  perfect: 'Perfect deals land just under their limit.',
  units: '{n} in bag',
});

const EXPRESSION: Readonly<Record<Mood, Expression>> = { happy: 'happy', neutral: 'neutral', tense: 'worried', walks: 'annoyed' };

function MoodMeter({ info, price }: { info: HaggleInfo; price: number }) {
  const lo = sliderT(info.bandLow, info.min, info.max);
  const hi = sliderT(info.bandHigh, info.min, info.max);
  const at = sliderT(price, info.min, info.max);
  const mood = moodFor(price, info);
  return (
    <div class={`hh-mood hh-mood-${mood}`} role="img" aria-label={mood === 'happy' ? tHag('happy') : mood === 'walks' ? tHag('gone') : tHag('tense')}>
      <div class="hh-mood-track">
        <span class="hh-mood-safe" style={{ width: `${lo * 100}%` }} />
        <span class="hh-mood-band" style={{ left: `${lo * 100}%`, width: `${Math.max(1, (hi - lo) * 100)}%` }} />
        <span class="hh-mood-gone" style={{ left: `${hi * 100}%` }} />
        <span class="hh-mood-marker" style={{ left: `${at * 100}%` }} />
      </div>
      <div class="hh-mood-labels hh-small">
        <span>{tHag('happy')}</span>
        <span>{tHag('tense')}</span>
        <span>{tHag('gone')}</span>
      </div>
    </div>
  );
}

function bagStacks(sim: Sim): StackId[] {
  return Object.entries(sim.state.bag).filter(([, n]) => n > 0).map(([s]) => s);
}

/** The handoff: product, quantity and one price slider against the customer's mood. */
export function HaggleOverlay({ entry }: { entry: Extract<LayerEntry, { kind: 'haggle' }> }) {
  const { ui } = useUi();
  const play = useSound();
  const sim = useSim('deals', 'inventory');
  const ref = useRef<HTMLDivElement>(null);
  const deal = sim?.state.deals.find((d) => d.id === entry.spec.deal) ?? null;
  const stacks = sim ? bagStacks(sim) : [];
  const best = sim && deal ? sim.query.bestStack(deal.id) : null;
  const [stack, setStack] = useState<StackId | null>(() => best ?? stacks[0] ?? null);
  const units = sim && stack ? sim.state.bag[stack] ?? 0 : 0;
  const maxQty = deal ? Math.max(1, Math.min(units, deal.wants.qty + 1)) : 1;
  const [qty, setQty] = useState(() => Math.max(1, Math.min(deal?.wants.qty ?? 1, units || 1)));
  const info = sim && deal && stack ? sim.query.haggle(deal.id, stack, Math.min(qty, maxQty)) : null;
  const [price, setPrice] = useState<number | null>(null);
  const done = (r: HaggleResult) => ui.resolveLayer(entry.id, r);
  const auto = () => {
    if (stack && info) done({ kind: 'auto', stack, qty: Math.min(qty, maxQty) });
    else play('error');
  };
  useFocusScope(ref, { name: 'haggle', context: 'menu', onBack: () => done({ kind: 'walkAway' }), onSecondary: auto });
  if (!sim || !deal) return null;

  const def = sim.content.customers[deal.customer];
  const p = info ? Math.min(info.max, Math.max(info.min, price ?? info.safe)) : 0;
  const mood = info ? moodFor(p, info) : 'neutral';
  const counter = deal.counterUnit;
  const step = info ? priceStep(info.fair) : 1;
  const offer = () => {
    if (!stack || !info) return;
    done({ kind: 'offer', stack, qty: Math.min(qty, maxQty), unitPrice: p });
  };
  const view = stack ? stackView(sim, stack) : null;
  const fit = info ? (info.match >= 0.7 ? 'loves' : info.match >= 0.4 ? 'fits' : 'misses') : null;
  const line = entry.spec.line ?? info?.line ?? '';
  return (
    <div class="hh-overlay hh-haggle hh-interactive">
      <div ref={ref} class="hh-haggle-panel hh-glass hh-enter" role="dialog" aria-modal="true" aria-label={def?.name}>
        <div class="hh-haggle-who">
          <Portrait appearance={appearanceOf(def?.appearance ?? deal.customer)} framing="bust" shape="rounded" size="8rem" expression={counter !== null && !price ? 'smug' : EXPRESSION[mood]} />
          <strong>{def?.short ?? deal.customer}</strong>
          {line && <div class="hh-speech" aria-live="polite">{line}</div>}
        </div>
        <div class="hh-haggle-main">
          <div class="hh-haggle-wants">
            <span class="hh-label">{tHag('wants', { n: deal.wants.qty })}</span>
            {deal.wants.effects.length === 0 ? <span class="hh-small">{tHag('anything')}</span> : deal.wants.effects.map((e) => {
              const v = effectView(sim, e);
              return <Chip key={e} icon={v.icon} class="hh-effect-chip"><i class="hh-effect-dot" style={{ background: v.color }} aria-hidden="true" />{v.name}</Chip>;
            })}
            {fit && <Chip tone={fit === 'loves' ? 'lime' : fit === 'fits' ? 'lagoon' : 'coral'}>{tHag(fit)}</Chip>}
          </div>
          {!info || !view ? (
            <p class="hh-haggle-empty"><Icon name="bag" /> {tHag('noStock')}</p>
          ) : (
            <>
              {stacks.length > 1 && (
                <Field
                  label={tHag('product')}
                  desc={tHag('units', { n: units })}
                  onAdjust={(d) => {
                    const i = stacks.indexOf(stack!);
                    const next = stacks[(i + d + stacks.length) % stacks.length]!;
                    play('tab');
                    setStack(next);
                    setPrice(null);
                  }}
                >
                  <span class="hh-haggle-product"><span class="hh-stash-swatch" style={{ background: view.color }} /> {view.name} <Stars value={view.stars} size="0.8em" /></span>
                </Field>
              )}
              <Field label={tHag('qty')} onAdjust={(d) => {
                const n = Math.min(maxQty, Math.max(1, qty + d));
                if (n === qty) play('error');
                else {
                  play('slider');
                  setQty(n);
                  setPrice(null);
                }
              }}>
                <StepperView value={Math.min(qty, maxQty)} min={1} max={maxQty} onChange={(n) => {
                  setQty(n);
                  setPrice(null);
                }} />
              </Field>
              <Field
                label={tHag('price')}
                desc={tHag('total', { total: fmt.money(p * Math.min(qty, maxQty)) })}
                stacked
                autofocus
                onAdjust={(d) => setPrice(adjustSlider(p, d, info.min, info.max, step))}
                onActivate={offer}
              >
                <SliderView value={p} min={info.min} max={info.max} step={step} onChange={setPrice} format={(v) => fmt.money(v)} />
              </Field>
              <MoodMeter info={info} price={p} />
              <p class="hh-small hh-haggle-tip">{tHag('perfect')}</p>
            </>
          )}
          {counter !== null && (
            <div class="hh-haggle-counter">
              <Chip tone="gold" icon="handshake">{tHag('counter', { price: fmt.money(counter) })}</Chip>
              <Button size="sm" variant="secondary" onPress={() => done({ kind: 'acceptCounter' })}>{tHag('take', { price: fmt.money(counter) })}</Button>
            </div>
          )}
          <footer class="hh-haggle-foot">
            <Button variant="ghost" onPress={() => done({ kind: 'walkAway' })}>{tHag('walk')}</Button>
            {info && <Button variant="secondary" glyph="uiSecondary" onPress={auto}>{tHag('auto', { price: fmt.money(info.safe) })}</Button>}
            {info && <Button variant="primary" icon="handshake" onPress={offer}>{tHag('offer', { price: fmt.money(p) })}</Button>}
          </footer>
          <div class="hh-overlay-hints">
            <ActionHint action="uiX" size="sm">{tHag('price')}</ActionHint>
            <ActionHint action="uiBack" size="sm">{tHag('walk')}</ActionHint>
          </div>
        </div>
      </div>
    </div>
  );
}
