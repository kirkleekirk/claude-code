import { describe, expect, it } from 'vitest';
import { playStage } from '@/ui/lab/game';

/** The lab's scripted sim reaches every moment the game apps and overlays are shown at. */
describe('lab game stages', () => {
  it('kikiText: Kiki’s request is waiting for an answer', () => {
    const { sim } = playStage('kikiText');
    const r = sim.state.requests.find((x) => x.customer === 'kiki');
    expect(r?.status).toBe('pending');
    expect(sim.state.threads.kiki?.unread).toBeGreaterThan(0);
  });

  it('kikiDeal: an open deal with a haggle band at the Boardwalk', () => {
    const { sim, deal } = playStage('kikiDeal');
    expect(deal).not.toBeNull();
    const stack = sim.query.bestStack(deal!);
    expect(stack).not.toBeNull();
    const band = sim.query.haggle(deal!, stack!, 2)!;
    expect(band.bandHigh).toBeGreaterThan(band.bandLow);
    expect(band.safe).toBeGreaterThan(0);
  });

  it('store: standing in Sod Almighty with cash from the first sale', () => {
    const { sim, place } = playStage('store');
    expect(place).toBe('sodAlmighty');
    expect(sim.state.money.dirty).toBeGreaterThan(0);
    expect(sim.query.shop('sodAlmighty').some((l) => !l.locked)).toBe(true);
  });

  it('workbench: seeds planted, honey in hand, no brand yet', () => {
    const { sim } = playStage('workbench');
    expect(sim.state.supplies['add:honey']).toBeGreaterThan(0);
    expect(sim.state.brand).toBeNull();
    expect(Object.keys(sim.state.bag).some((k) => k.startsWith('b.abuelasBlush'))).toBe(true);
  });

  it('named: a brand, a Notebook page and Marisol texting', () => {
    const { sim, lastMix } = playStage('named');
    expect(sim.state.brand?.name).toBe('Abuela Gold');
    expect(sim.state.notebook.length).toBeGreaterThan(0);
    expect(lastMix).not.toBeNull();
    expect(sim.state.requests.some((r) => r.customer === 'marisol' && r.status === 'pending')).toBe(true);
  });

  it('rank2: Drip Irrigation is the prologue step and can be bought', () => {
    const { sim } = playStage('rank2');
    expect(sim.state.progression.rank).toBeGreaterThanOrEqual(2);
    const drip = sim.query.upgrades().find((u) => u.id === 'dripIrrigation')!;
    expect(drip.locked).toBe(false);
    expect(drip.owned).toBe(false);
  });

  it('late: pages, rules, regulars and a reveal to show', () => {
    const { sim, lastMix } = playStage('late');
    expect(sim.state.notebook.length).toBeGreaterThanOrEqual(3);
    expect(sim.state.knowledge.rules.length).toBeGreaterThan(3);
    expect(Object.values(sim.state.customers).filter((c) => c.unlocked).length).toBeGreaterThanOrEqual(5);
    expect(lastMix).not.toBeNull();
  });
});
