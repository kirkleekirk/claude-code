import { BRAND_NAME_FIRST, BRAND_NAME_SECOND } from '@/content/brand';
import { Rng } from '@/core/rng';
import type { SnipGrade } from '@/sim';

/** Pure rules behind the gameplay overlays (unit-tested): brand names, the haggle mood, the snip chain. */

// ── brand names ─────────────────────────────────────────────────────────────

/** `count` distinct "First Second" suggestions for a seed ("Pink Bouquet", "Lucky Botanicals"). */
export function brandSuggestions(seed: number, count: number): string[] {
  const rng = new Rng(seed);
  const out: string[] = [];
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const name = `${rng.pick(BRAND_NAME_FIRST)} ${rng.pick(BRAND_NAME_SECOND)}`;
    if (!out.includes(name) && name.length <= 24) out.push(name);
  }
  return out;
}

/** The sim's rule: 2–24 characters after collapsing whitespace. */
export function validBrandName(name: string): boolean {
  const s = name.replace(/\s+/g, ' ').trim();
  return s.length >= 2 && s.length <= 24;
}

// ── haggle ──────────────────────────────────────────────────────────────────

export type Mood = 'happy' | 'neutral' | 'tense' | 'walks';

export interface Band {
  bandLow: number;
  bandHigh: number;
}

/**
 * How the customer feels about a per-unit price: happy at or under the safe edge of the band,
 * tense inside it (the walk-away point hides somewhere in there), gone past it.
 */
export function moodFor(price: number, band: Band): Mood {
  if (price <= band.bandLow) return 'happy';
  if (price > band.bandHigh) return 'walks';
  const t = (price - band.bandLow) / Math.max(1, band.bandHigh - band.bandLow);
  return t < 0.5 ? 'neutral' : 'tense';
}

/** Position 0–1 of a price on the slider. */
export function sliderT(price: number, min: number, max: number): number {
  return max > min ? Math.min(1, Math.max(0, (price - min) / (max - min))) : 0;
}

/** Price step for the slider: about fifty steps across the fair price, at least $1. */
export function priceStep(fair: number): number {
  return Math.max(1, Math.round(fair / 50));
}

// ── snip chain ──────────────────────────────────────────────────────────────

/** Seconds of run-up before the first snip point. */
export const SNIP_LEAD = 0.55;
/** Seconds between snip points, squeezed so a plant takes at most about three seconds. */
export function snipSpacing(beats: number, easy: boolean): number {
  const base = Math.min(0.62, 2.2 / Math.max(1, beats));
  return easy ? base * 1.2 : base;
}

/** Timing windows (seconds either side of a point). Easy timing widens them by 60 %. */
export function snipWindows(easy: boolean): { perfect: number; good: number; ok: number } {
  const k = easy ? 1.6 : 1;
  return { perfect: 0.075 * k, good: 0.15 * k, ok: 0.23 * k };
}

export function gradeFor(error: number, easy: boolean): SnipGrade {
  const w = snipWindows(easy);
  const e = Math.abs(error);
  if (e <= w.perfect) return 'perfect';
  if (e <= w.good) return 'good';
  if (e <= w.ok) return 'ok';
  return 'miss';
}

/** One plant's snips: press near each point as the blade passes it. */
export class SnipRun {
  readonly targets: number[];
  readonly grades: Array<SnipGrade | null>;
  readonly duration: number;
  private readonly easy: boolean;

  constructor(beats: number, easy: boolean) {
    this.easy = easy;
    const gap = snipSpacing(beats, easy);
    this.targets = Array.from({ length: beats }, (_, i) => SNIP_LEAD + i * gap);
    this.grades = this.targets.map(() => null);
    this.duration = SNIP_LEAD + (beats - 1) * gap + snipWindows(easy).ok + 0.25;
  }

  /** Index of the next ungraded point, or -1 when done. */
  get next(): number {
    return this.grades.findIndex((g) => g === null);
  }

  get done(): boolean {
    return this.next < 0;
  }

  /** A press at time `t`: grades the next point if it is within reach; returns the grade or null. */
  press(t: number): SnipGrade | null {
    const i = this.next;
    if (i < 0) return null;
    const err = t - this.targets[i]!;
    // Far too early: ignore the press rather than burn the point.
    if (err < -snipWindows(this.easy).ok) return null;
    const g = gradeFor(err, this.easy);
    this.grades[i] = g;
    return g;
  }

  /** Advance to time `t`: points the blade has passed without a press become misses. */
  tick(t: number): number[] {
    const missed: number[] = [];
    const late = snipWindows(this.easy).ok;
    for (let i = 0; i < this.targets.length; i++) {
      if (this.grades[i] === null && t - this.targets[i]! > late) {
        this.grades[i] = 'miss';
        missed.push(i);
      }
    }
    return missed;
  }

  /** Grade every remaining point at `g` (hold-to-harvest, auto-success). */
  fill(g: SnipGrade): void {
    for (let i = 0; i < this.grades.length; i++) if (this.grades[i] === null) this.grades[i] = g;
  }

  result(): SnipGrade[] {
    return this.grades.map((g) => g ?? 'miss');
  }
}

/** Streak after a grade: Perfect and Good keep it going, OK and misses end it. */
export function nextCombo(combo: number, g: SnipGrade): number {
  return g === 'perfect' || g === 'good' ? combo + 1 : 0;
}
