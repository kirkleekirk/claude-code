import { defineStrings } from '@/core/i18n';
import type { NotebookPage as PageState, Sim } from '@/sim';
import { Stars } from '../components/display';
import { Icon } from '../icons/Icon';
import type { IconName } from '../icons/names';
import { contentIcon, effectView } from './content';

export const tPage = defineStrings('ui.game.page', {
  discovery: 'New discovery',
  harmony: 'Harmony!',
  apex: 'Apex!',
  strain: 'New strain',
  tier: 'New tier',
  page: 'Page {n}',
  signed: '— O.',
});

const STICKERS: Readonly<Record<string, IconName>> = {
  'sticker-skate': 'skate', 'sticker-owl': 'moon', 'sticker-rocker': 'couch', 'sticker-frame': 'image', 'sticker-gator-eye': 'eye',
  'sticker-disco': 'disco', 'sticker-dolphin': 'dolphin', 'sticker-cassette': 'cassette', 'sticker-lightning': 'bolt', 'sticker-apex': 'crown',
};

export function stickerIcon(id: string | null): IconName | null {
  if (!id) return null;
  return STICKERS[id] ?? 'star';
}

/** `doodle-<icon>` → the icon drawn as Ofelia's doodle. */
export function doodleIcon(doodle: string): IconName {
  return contentIcon(doodle.replace(/^doodle-/, ''), 'leaf');
}

/** A hand-drawn Notebook page: doodle, product, effects, stars, sticker and Ofelia's margin note. */
export function NotebookPage({ sim, page, compact }: { sim: Sim; page: PageState; compact?: boolean }) {
  const product = page.product ? sim.state.products[page.product] : null;
  const strain = page.strain ? sim.query.strainDef(page.strain) : null;
  const sticker = stickerIcon(page.sticker);
  const ink = strain?.look.petal ?? '#FF3D8B';
  return (
    <article class={`hh-page hh-page-${page.kind}${compact ? ' is-compact' : ''}`} aria-label={product?.name ?? strain?.name ?? tPage('discovery')}>
      <svg class="hh-page-filters" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="hh-wobble">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="2.2" />
        </filter>
      </svg>
      <header class="hh-page-head">
        <span class="hh-page-kind">{tPage(page.kind)}</span>
        <span class="hh-page-num">{tPage('page', { n: page.index + 1 })}</span>
      </header>
      <div class="hh-page-doodle" style={{ color: '#2B1D5E' }}>
        <span class="hh-page-splash" style={{ background: ink }} aria-hidden="true" />
        <Icon name={doodleIcon(page.doodle)} size="100%" strokeWidth={1.6} class="hh-page-doodle-icon" />
      </div>
      <h3 class="hh-page-title">{product?.name ?? strain?.name ?? ''}</h3>
      <div class="hh-page-stars"><Stars value={page.stars} /></div>
      {product && (
        <ul class="hh-page-effects">
          {product.effects.map((e) => {
            const v = effectView(sim, e);
            return (
              <li key={e}>
                <span class="hh-page-dot" style={{ background: v.color }} aria-hidden="true" />
                {v.name}
              </li>
            );
          })}
        </ul>
      )}
      {!compact && (
        <p class="hh-page-note">
          {page.note} <span class="hh-page-sign">{tPage('signed')}</span>
        </p>
      )}
      {sticker && (
        <span class="hh-page-sticker" aria-hidden="true">
          <Icon name={sticker} />
        </span>
      )}
    </article>
  );
}
