import { appearanceFromSeed, type Appearance } from '@/content/appearance';
import type { EffectId } from '@/content/effects';
import type { ContactId, CustomerId } from '@/content/ids';
import { fmt } from '@/core/i18n';
import type { Tier } from '@/content/ids';
import type { ProductId, RelationshipLevel, Sim, StackId } from '@/sim';
import { ICON_NAMES, type IconName } from '../icons/names';

/** Display helpers over the sim's content and state, shared by the game apps and overlays. */

const ICONS = new Set<string>(ICON_NAMES);

/** Content icon names that differ from the UI set. */
const ALIASES: Readonly<Record<string, IconName>> = {
  seed: 'seedling', water: 'drop', chat: 'messages', book: 'notebook', page: 'notebook', repeat: 'refresh', thermo: 'thermometer',
  still: 'flask', feed: 'pot', sparkle: 'sparkles', 'watering-can': 'wateringCan', party: 'disco', taco: 'store', fish: 'boat',
  basket: 'cart', coffee: 'coffee', portrait: 'image', tower: 'building', crate: 'box', boxes: 'box', safe: 'lock', desk: 'briefcase',
};

export function contentIcon(name: string | null | undefined, fallback: IconName = 'star'): IconName {
  if (!name) return fallback;
  if (ICONS.has(name)) return name as IconName;
  return ALIASES[name] ?? fallback;
}

export interface EffectView {
  id: EffectId;
  name: string;
  color: string;
  icon: IconName;
  line: string;
  kind: 'base' | 'apex' | 'dud';
}

export function effectView(sim: Sim, id: EffectId): EffectView {
  const e = sim.content.effects[id];
  return { id, name: e.name, color: e.color, icon: contentIcon(e.icon, 'sparkles'), line: e.line, kind: e.kind };
}

export interface StackView {
  stack: StackId;
  product: ProductId;
  name: string;
  stars: number;
  tier: Tier;
  effects: EffectId[];
  /** Strain petal colour. */
  color: string;
  favorite: boolean;
}

export function productView(sim: Sim, product: ProductId, stars = 0, stack: StackId = product): StackView {
  const p = sim.state.products[product];
  const strain = p ? sim.query.strainDef(p.strain) : null;
  return {
    stack, product, name: p?.name ?? product, stars, tier: p?.tier ?? 'bloom', effects: p ? [...p.effects] : [],
    color: strain?.look.petal ?? '#FF3D8B', favorite: p?.favorite ?? false,
  };
}

export function stackView(sim: Sim, stack: StackId): StackView | null {
  const st = sim.query.parseStack(stack);
  return st ? productView(sim, st.product, st.stars, stack) : null;
}

/** A thread or contact: story characters and customers alike. */
export interface PersonView {
  id: ContactId;
  name: string;
  short: string;
  /** Role for story contacts, archetype for customers. */
  role: string;
  appearance: Appearance;
  customer: CustomerId | null;
}

const appearanceCache = new Map<string, Appearance>();

export function appearanceOf(seed: string): Appearance {
  let a = appearanceCache.get(seed);
  if (!a) {
    a = appearanceFromSeed(seed);
    appearanceCache.set(seed, a);
  }
  return a;
}

export function personView(sim: Sim, id: ContactId): PersonView {
  const story = (sim.content.contacts as Readonly<Record<string, { name: string; short: string; role: string; appearance: string } | undefined>>)[id];
  if (story) return { id, name: story.name, short: story.short, role: story.role, appearance: appearanceOf(story.appearance), customer: null };
  const c = (sim.content.customers as Readonly<Record<string, { name: string; short: string; archetype: string; appearance: string } | undefined>>)[id];
  if (c) return { id, name: c.name, short: c.short, role: c.archetype, appearance: appearanceOf(c.appearance), customer: id as CustomerId };
  return { id, name: String(id), short: String(id), role: '', appearance: appearanceOf(String(id)), customer: null };
}

export const LEVEL_TONE: Readonly<Record<RelationshipLevel, 'neutral' | 'lagoon' | 'lime' | 'gold'>> = {
  stranger: 'neutral', regular: 'lagoon', loyal: 'lime', superfan: 'gold',
};

/** Affinity thresholds (`CustomerState.affinity`): regular 12, loyal 40, superfan 75. */
export const LEVEL_AT: Readonly<Record<RelationshipLevel, number>> = { stranger: 0, regular: 12, loyal: 40, superfan: 75 };

/** 0–1 progress toward the next relationship level. */
export function levelProgress(level: RelationshipLevel, affinity: number): number {
  const order: RelationshipLevel[] = ['stranger', 'regular', 'loyal', 'superfan'];
  const i = order.indexOf(level);
  if (i >= order.length - 1) return 1;
  const lo = LEVEL_AT[level];
  const hi = LEVEL_AT[order[i + 1]!];
  return Math.max(0, Math.min(1, (affinity - lo) / (hi - lo)));
}

/** "6:40 PM" today, "Day 2 · 9:05 AM" otherwise. */
export function whenText(day: number, hours: number, today: number, clock24: boolean): string {
  const t = fmt.clock(hours, clock24);
  return day === today ? t : `Day ${day} · ${t}`;
}
