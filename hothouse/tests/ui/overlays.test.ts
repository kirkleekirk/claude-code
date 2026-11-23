import { describe, expect, it } from 'vitest';
import {
  brandSuggestions, gradeFor, moodFor, nextCombo, priceStep, SNIP_LEAD, SnipRun, sliderT, snipSpacing, snipWindows, validBrandName,
} from '@/ui/game/overlays/logic';

describe('brand names', () => {
  it('suggests distinct, valid names, the same ones for the same seed', () => {
    const a = brandSuggestions(7, 4);
    expect(a).toHaveLength(4);
    expect(new Set(a).size).toBe(4);
    expect(a.every(validBrandName)).toBe(true);
    expect(brandSuggestions(7, 4)).toEqual(a);
    expect(brandSuggestions(8, 4)).not.toEqual(a);
  });

  it('validates like the sim: 2–24 characters after trimming', () => {
    expect(validBrandName('A')).toBe(false);
    expect(validBrandName('  Ab  ')).toBe(true);
    expect(validBrandName('x'.repeat(25))).toBe(false);
    expect(validBrandName('Abuela   Gold')).toBe(true);
  });
});

describe('haggle mood', () => {
  const band = { bandLow: 50, bandHigh: 70 };
  it('is happy up to the safe edge, tense inside the band, gone past it', () => {
    expect(moodFor(40, band)).toBe('happy');
    expect(moodFor(50, band)).toBe('happy');
    expect(moodFor(55, band)).toBe('neutral');
    expect(moodFor(66, band)).toBe('tense');
    expect(moodFor(70, band)).toBe('tense');
    expect(moodFor(71, band)).toBe('walks');
  });

  it('maps prices onto the slider and steps sensibly', () => {
    expect(sliderT(20, 20, 120)).toBe(0);
    expect(sliderT(70, 20, 120)).toBe(0.5);
    expect(sliderT(500, 20, 120)).toBe(1);
    expect(sliderT(5, 5, 5)).toBe(0);
    expect(priceStep(30)).toBe(1);
    expect(priceStep(600)).toBe(12);
  });
});

describe('snip chain', () => {
  it('fits a plant into about three seconds, slower on easy timing', () => {
    for (const beats of [3, 4, 5]) {
      const run = new SnipRun(beats, false);
      expect(run.duration).toBeLessThanOrEqual(3.2);
      expect(run.targets[0]).toBeCloseTo(SNIP_LEAD);
    }
    expect(snipSpacing(4, true)).toBeGreaterThan(snipSpacing(4, false));
    expect(snipWindows(true).ok).toBeGreaterThan(snipWindows(false).ok);
  });

  it('grades by timing error, wider on easy', () => {
    expect(gradeFor(0.02, false)).toBe('perfect');
    expect(gradeFor(-0.12, false)).toBe('good');
    expect(gradeFor(0.2, false)).toBe('ok');
    expect(gradeFor(0.3, false)).toBe('miss');
    expect(gradeFor(0.2, true)).toBe('good');
  });

  it('grades presses in order, ignores presses far too early, and misses points the blade passed', () => {
    const run = new SnipRun(3, false);
    const [a, b, c] = run.targets as [number, number, number];
    expect(run.press(0)).toBeNull();
    expect(run.press(a + 0.01)).toBe('perfect');
    expect(run.next).toBe(1);
    expect(run.tick(b + 0.5)).toEqual([1]);
    expect(run.press(c - 0.12)).toBe('good');
    expect(run.done).toBe(true);
    expect(run.result()).toEqual(['perfect', 'miss', 'good']);
  });

  it('fills the rest for hold-to-harvest and auto-success', () => {
    const run = new SnipRun(4, false);
    run.press(run.targets[0]!);
    run.fill('good');
    expect(run.result()).toEqual(['perfect', 'good', 'good', 'good']);
  });

  it('keeps the streak on Perfect and Good, ends it on OK and misses', () => {
    let c = 0;
    for (const g of ['perfect', 'good', 'perfect'] as const) c = nextCombo(c, g);
    expect(c).toBe(3);
    expect(nextCombo(c, 'ok')).toBe(0);
    expect(nextCombo(5, 'miss')).toBe(0);
  });
});
