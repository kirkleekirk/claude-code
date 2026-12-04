import { useMemo, useRef, useState } from 'preact/hooks';
import type { AdditiveId } from '@/content/additives';
import type { StrainId } from '@/content/strains';
import { defineStrings, fmt } from '@/core/i18n';
import type { ShopListing, Sim } from '@/sim';
import { IconButton } from '../../components/Button';
import { ActionHint } from '../../components/Glyph';
import { StepperView } from '../../components/controls';
import { ScrollArea } from '../../components/display';
import { MoneyText } from '../../components/MoneyText';
import { useFocusable, useFocusScope, useSound, useUi } from '../../core/context';
import { Icon } from '../../icons/Icon';
import type { IconName } from '../../icons/names';
import { Portrait } from '../../portrait/Portrait';
import type { LayerEntry } from '../../runtime';
import { tc } from '../../strings/common';
import { useSim } from '../context';
import { appearanceOf, contentIcon, personView } from '../content';

export const tShop = defineStrings('ui.game.shop', {
  cash: 'Cash',
  have: 'You have {n}',
  buy: 'Buy · {total}',
  qty: 'Quantity',
  buyHint: 'Buy',
  leave: 'Leave',
  bought: 'Bought {qty} × {name}',
  seed: 'Seeds',
  additive: 'Additive',
  minQty: 'Bulk only: {n} or more',
});

const MAX_QTY = 99;

interface Row {
  listing: ShopListing;
  icon: IconName;
  color: string;
  kind: string;
}

function rowsFor(sim: Sim, listings: readonly ShopListing[]): Row[] {
  return listings.map((l) => {
    if (l.item.startsWith('seed:')) {
      const strain = sim.query.strainDef(l.item.slice(5) as StrainId);
      return { listing: l, icon: 'seedling', color: strain?.look.petal ?? '#B8F54A', kind: tShop('seed') };
    }
    const add = sim.content.additives[l.item.slice(4) as AdditiveId];
    return { listing: l, icon: contentIcon(add?.icon ?? l.icon, 'flask'), color: add?.color ?? '#FFD166', kind: add ? sim.content.flavors[add.flavor]?.name ?? tShop('additive') : tShop('additive') };
  });
}

function ShopRow({ row, qty, min, onQty, onBuy, autofocus }: { row: Row; qty: number; min: number; onQty: (n: number) => void; onBuy: () => void; autofocus: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const play = useSound();
  const l = row.listing;
  useFocusable(ref, {
    onAdjust: l.locked ? undefined : (d) => {
      const next = Math.min(MAX_QTY, Math.max(min, qty + d));
      if (next !== qty) {
        play('slider');
        onQty(next);
      } else play('error');
    },
  });
  return (
    <div
      ref={ref}
      class={`hh-shop-row${l.locked ? ' is-locked' : ''}`}
      data-focusable=""
      data-autofocus={autofocus ? '' : undefined}
      tabIndex={-1}
      role="group"
      aria-label={`${l.name}, ${fmt.money(l.price)}`}
      onClick={(e) => {
        // Pad and keys activate the row; the pointer buys from the price pill only.
        const viaPad = (e as MouseEvent).detail === 0;
        if (!viaPad && !(e.target as HTMLElement).closest('.hh-shop-buy')) return;
        if (l.locked) {
          play('error');
          return;
        }
        onBuy();
      }}
    >
      <span class="hh-shop-icon" style={{ color: row.color }}><Icon name={l.locked ? 'lock' : row.icon} /></span>
      <span class="hh-shop-text">
        <strong>{l.name}</strong>
        <span class="hh-small">{l.locked ? l.reason : `${row.kind} · ${tShop('have', { n: l.owned })}`}</span>
      </span>
      {!l.locked && (
        <span class="hh-shop-ctl">
          <StepperView value={qty} min={min} max={MAX_QTY} onChange={onQty} />
          <span class="hh-shop-buy" role="button" aria-label={tShop('buy', { total: fmt.money(l.price * qty) })}>
            {tShop('buy', { total: fmt.money(l.price * qty) })}
          </span>
        </span>
      )}
    </div>
  );
}

/** A shop counter: the keeper and a gag line, the stock with quantities, and the till. */
export function ShopOverlay({ entry }: { entry: Extract<LayerEntry, { kind: 'shop' }> }) {
  const { ui } = useUi();
  const play = useSound();
  const sim = useSim('cash', 'supplies', 'progression');
  const ref = useRef<HTMLDivElement>(null);
  const leave = () => ui.resolveLayer(entry.id);
  useFocusScope(ref, { name: 'shop', context: 'menu', onBack: leave });
  const def = sim?.content.shops[entry.shop] ?? null;
  const greeting = useMemo(() => (def ? def.greetings[Math.floor((sim?.state.time ?? 0) / 41) % def.greetings.length]! : ''), [def]);
  const [line, setLine] = useState<{ text: string; tone: 'say' | 'error' }>({ text: greeting, tone: 'say' });
  const [qty, setQty] = useState<Record<string, number>>({});
  if (!sim || !def) return null;
  const keeper = def.keeper ? personView(sim, def.keeper).appearance : appearanceOf(def.keeperName);
  const rows = rowsFor(sim, sim.query.shop(entry.shop));
  const firstOpen = rows.find((r) => !r.listing.locked)?.listing.item;
  const qtyOf = (item: string) => Math.max(def.minQty, qty[item] ?? def.minQty);
  const buy = (r: Row) => {
    const n = qtyOf(r.listing.item);
    const res = sim.cmd.buy(entry.shop, r.listing.item, n);
    if (res.ok) {
      play('buy');
      setLine({ text: def.thanks[(sim.state.seq + n) % def.thanks.length]!, tone: 'say' });
      ui.toast({ kind: 'money', icon: r.icon, title: tShop('bought', { qty: n, name: r.listing.name }), deltas: [{ label: '', value: -res.value.cost, format: 'money' }], key: 'shop-buy' });
    } else {
      play('error');
      setLine({ text: res.detail ?? r.listing.name, tone: 'error' });
    }
  };
  return (
    <div class="hh-overlay hh-shop hh-interactive">
      <div class="hh-scrim" onClick={leave} />
      <div ref={ref} class="hh-shop-panel hh-glass hh-enter" role="dialog" aria-modal="true" aria-label={def.name}>
        <div class="hh-shop-keeper">
          <Portrait appearance={keeper} framing="bust" shape="rounded" size="7.5rem" expression={line.tone === 'error' ? 'worried' : 'happy'} />
          <div class={`hh-speech${line.tone === 'error' ? ' is-error' : ''}`} aria-live="polite">{line.text}</div>
          <span class="hh-shop-keeper-name">{def.keeperName}</span>
        </div>
        <div class="hh-shop-main">
          <header class="hh-shop-head">
            <h1 class="hh-title">{def.name}</h1>
            <span class="hh-shop-cash"><span class="hh-label">{tShop('cash')}</span> <MoneyText value={Math.round(sim.state.money.dirty + sim.state.money.clean)} /></span>
            <IconButton icon="close" label={tc('close')} sound="back" onPress={leave} />
          </header>
          {def.minQty > 1 && <p class="hh-small">{tShop('minQty', { n: def.minQty })}</p>}
          <ScrollArea class="hh-shop-list">
            {rows.map((r) => (
              <ShopRow
                key={r.listing.item}
                row={r}
                qty={qtyOf(r.listing.item)}
                min={def.minQty}
                onQty={(n) => setQty((q) => ({ ...q, [r.listing.item]: n }))}
                onBuy={() => buy(r)}
                autofocus={r.listing.item === firstOpen}
              />
            ))}
          </ScrollArea>
          <footer class="hh-shop-foot">
            <ActionHint action="uiX" size="sm">{tShop('qty')}</ActionHint>
            <ActionHint action="uiConfirm" size="sm">{tShop('buyHint')}</ActionHint>
            <ActionHint action="uiBack" size="sm">{tShop('leave')}</ActionHint>
          </footer>
        </div>
      </div>
    </div>
  );
}
