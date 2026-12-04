import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { LOGO_ICONS, LOGO_PALETTES, LOGO_SHAPES, LOGO_TYPES, PACKAGING } from '@/content/brand';
import { defineStrings } from '@/core/i18n';
import type { BrandLogo } from '@/sim';
import { Button, IconButton } from '../../components/Button';
import { Field } from '../../components/controls';
import { Chip } from '../../components/display';
import { useFocusScope, useSound, useUi } from '../../core/context';
import { Icon } from '../../icons/Icon';
import type { LayerEntry } from '../../runtime';
import { useSim } from '../context';
import { contentIcon } from '../content';
import { Logo } from '../Logo';
import { brandSuggestions, validBrandName } from './logic';

export const tBrand = defineStrings('ui.game.brand', {
  title: 'Your brand',
  titleNew: 'Name your brand',
  lead: 'A name, a mark, a bag. You can change all of it later.',
  name: 'Name',
  namePlaceholder: 'Abuela Gold',
  suggestions: 'Ideas',
  shuffle: 'More ideas',
  shape: 'Shape',
  icon: 'Mark',
  palette: 'Colours',
  type: 'Lettering',
  packaging: 'Packaging',
  save: 'Save brand',
  saveNew: 'Launch the brand',
  cancel: 'Not now',
  saved: '{name} is open for business',
  invalid: 'Two to twenty-four letters, please.',
  prev: 'Previous',
  next: 'Next',
});

function Picker({ label, desc, children, onStep, autofocus }: { label: string; desc?: string; children: ComponentChildren; onStep: (d: -1 | 1) => void; autofocus?: boolean }) {
  return (
    <Field label={label} desc={desc} onAdjust={onStep} onActivate={() => onStep(1)} autofocus={autofocus} class="hh-picker-field">
      <span class="hh-ctl hh-picker">
        <button type="button" tabIndex={-1} class="hh-picker-btn" aria-label={tBrand('prev')} onClick={() => onStep(-1)}><Icon name="chevronLeft" /></button>
        <span class="hh-picker-value">{children}</span>
        <button type="button" tabIndex={-1} class="hh-picker-btn" aria-label={tBrand('next')} onClick={() => onStep(1)}><Icon name="chevronRight" /></button>
      </span>
    </Field>
  );
}

const wrap = (i: number, d: number, n: number) => (i + d + n) % n;

/** Name the brand and build its logo in under a minute; saves through `sim.cmd.createBrand`. */
export function BrandEditor({ entry }: { entry: Extract<LayerEntry, { kind: 'brandEditor' }> }) {
  const { ui, focus } = useUi();
  const play = useSound();
  const sim = useSim('brand');
  const ref = useRef<HTMLDivElement>(null);
  const existing = sim?.state.brand ?? null;
  const [seed, setSeed] = useState(() => 7 + (sim?.state.seq ?? 0));
  const ideas = brandSuggestions(seed, 4);
  const [name, setName] = useState(existing?.name ?? ideas[0] ?? '');
  const [logo, setLogo] = useState<BrandLogo>(existing?.logo ?? { shape: 0, icon: 1, palette: 0, type: 0 });
  const [pack, setPack] = useState(existing?.packaging ?? 0);
  const [error, setError] = useState<string | null>(null);
  const close = (saved: boolean) => ui.resolveLayer(entry.id, saved);
  // A pad cannot type: start on the first picker and let the ideas fill the name.
  const [pad] = useState(() => ui.focus.mode.peek() === 'gamepad');
  useFocusScope(ref, { name: 'brand', context: 'menu', onBack: () => close(false), onSecondary: () => setSeed((s) => s + 1) });
  if (!sim) return null;

  const step = (key: keyof BrandLogo, n: number) => (d: -1 | 1) => {
    play('tab');
    setLogo((l) => ({ ...l, [key]: wrap(l[key], d, n) }));
  };
  const save = () => {
    if (!validBrandName(name)) {
      play('error');
      setError(tBrand('invalid'));
      return;
    }
    const res = existing ? sim.cmd.updateBrand({ name, logo, packaging: pack }) : sim.cmd.createBrand(name, logo, pack);
    if (!res.ok) {
      play('error');
      setError(res.detail ?? tBrand('invalid'));
      return;
    }
    play('stamp');
    ui.toast({ kind: 'success', icon: 'tag', title: tBrand('saved', { name: name.trim() }) });
    close(true);
  };
  const palette = LOGO_PALETTES[logo.palette]!;
  const type = LOGO_TYPES[logo.type]!;
  const packDef = PACKAGING[pack]!;
  return (
    <div class="hh-overlay hh-brand hh-interactive">
      <div class="hh-scrim" onClick={() => close(false)} />
      <div ref={ref} class="hh-brand-panel hh-glass hh-enter" role="dialog" aria-modal="true" aria-label={existing ? tBrand('title') : tBrand('titleNew')}>
        <div class="hh-brand-preview">
          <Logo logo={logo} name={name || tBrand('namePlaceholder')} size="11rem" />
          <span class="hh-brand-pack"><Icon name="box" /> {packDef.name}</span>
          <span class="hh-small hh-brand-pack-line">{packDef.line}</span>
        </div>
        <div class="hh-brand-form">
          <header class="hh-brand-head">
            <h1 class="hh-title">{existing ? tBrand('title') : tBrand('titleNew')}</h1>
            <p class="hh-small">{tBrand('lead')}</p>
          </header>
          <label class="hh-brand-name">
            <span class="hh-label">{tBrand('name')}</span>
            <input
              type="text"
              class="hh-input"
              data-focusable=""
              data-autofocus={pad ? undefined : ''}
              value={name}
              maxLength={24}
              placeholder={tBrand('namePlaceholder')}
              spellcheck={false}
              autocomplete="off"
              onInput={(e) => {
                setName((e.currentTarget as HTMLInputElement).value);
                setError(null);
              }}
              onKeyDown={(e) => {
                const el = e.currentTarget as HTMLInputElement;
                if (e.key === 'Escape' || e.key === 'Enter' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  el.blur();
                  focus.moveBy(0, 1);
                }
              }}
            />
          </label>
          <div class="hh-brand-ideas">
            <span class="hh-label">{tBrand('suggestions')}</span>
            {ideas.map((n) => (
              <Chip key={n} onPress={() => {
                setName(n);
                setError(null);
              }} selected={n === name}>{n}</Chip>
            ))}
            <IconButton icon="refresh" size="sm" label={tBrand('shuffle')} onPress={() => setSeed((s) => s + 1)} />
          </div>
          <Picker label={tBrand('shape')} autofocus={pad} onStep={step('shape', LOGO_SHAPES.length)}>{LOGO_SHAPES[logo.shape]!.name}</Picker>
          <Picker label={tBrand('icon')} onStep={step('icon', LOGO_ICONS.length)}>
            <Icon name={contentIcon(LOGO_ICONS[logo.icon], 'leaf')} size="1.4rem" />
          </Picker>
          <Picker label={tBrand('palette')} desc={palette.name} onStep={step('palette', LOGO_PALETTES.length)}>
            <span class="hh-brand-swatches">{palette.colors.map((c) => <i key={c} style={{ background: c }} />)}</span>
          </Picker>
          <Picker label={tBrand('type')} desc={type.name} onStep={step('type', LOGO_TYPES.length)}>
            <span class="hh-brand-type" style={{ fontFamily: `'${type.font}', var(--font-display)` }}>{type.uppercase ? 'AA' : 'Aa'}</span>
          </Picker>
          <Picker label={tBrand('packaging')} onStep={(d) => {
            play('tab');
            setPack((p) => wrap(p, d, PACKAGING.length));
          }}>{packDef.name}</Picker>
          {error && <p class="hh-brand-error" role="alert"><Icon name="warning" /> {error}</p>}
          <footer class="hh-brand-foot">
            <Button variant="ghost" onPress={() => close(false)}>{tBrand('cancel')}</Button>
            <Button variant="primary" icon="tag" onPress={save}>{existing ? tBrand('save') : tBrand('saveNew')}</Button>
          </footer>
        </div>
      </div>
    </div>
  );
}
