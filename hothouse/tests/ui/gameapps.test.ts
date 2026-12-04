import { describe, expect, it, vi } from 'vitest';
import type { GameActions } from '@/game/actions';
import type { UiApi } from '@/ui/api';
import { unreadCount } from '@/ui/game/apps/Messages';
import { contentIcon, levelProgress } from '@/ui/game/content';
import { mapPins, PIN_COLORS } from '@/ui/game/map/pins';
import { nextBest } from '@/ui/game/register';
import { createLabGame, playStage } from '@/ui/lab/game';

function fakeUi() {
  return {
    openBrandEditor: vi.fn(async () => true),
    openPhone: vi.fn(),
    closePhone: vi.fn(),
    toast: vi.fn(),
  };
}

function fakeActions() {
  return { setWaypoint: vi.fn() } as unknown as GameActions & { setWaypoint: ReturnType<typeof vi.fn> };
}

describe('content helpers', () => {
  it('maps content icon names onto the UI set', () => {
    expect(contentIcon('scissors')).toBe('scissors');
    expect(contentIcon('seed')).toBe('seedling');
    expect(contentIcon('watering-can')).toBe('wateringCan');
    expect(contentIcon('no-such-icon', 'leaf')).toBe('leaf');
    expect(contentIcon(null)).toBe('star');
  });

  it('measures progress toward the next relationship level', () => {
    expect(levelProgress('stranger', 6)).toBeCloseTo(0.5);
    expect(levelProgress('regular', 12)).toBe(0);
    expect(levelProgress('superfan', 300)).toBe(1);
  });
});

describe('Next Best Action', () => {
  it('opens the request thread when a text is waiting', () => {
    const { sim } = playStage('kikiText');
    const ui = fakeUi();
    const nba = nextBest(ui as unknown as UiApi, sim, sim.query.nextActions(1)[0]!, fakeActions());
    expect(nba.cta).toBe('Open Messages');
    nba.run!();
    expect(ui.openPhone).toHaveBeenCalledWith('messages', { thread: 'kiki' });
    expect(unreadCount(sim)).toBeGreaterThan(0);
  });

  it('offers the brand editor when the prologue asks for a name', () => {
    const { sim } = playStage('workbench');
    const raw = Object.keys(sim.state.bag).find((k) => k.startsWith('b.abuelasBlush.sunkissed*'))!;
    expect(sim.cmd.mix('ofelias', raw, ['honey'], 1).ok).toBe(true);
    expect(sim.query.prologue().beat).toBe('brandNamed');
    const ui = fakeUi();
    const nba = nextBest(ui as unknown as UiApi, sim, sim.query.nextActions(1)[0]!, fakeActions());
    expect(nba.cta).toBe('Name it');
    nba.run!();
    expect(ui.openBrandEditor).toHaveBeenCalled();
  });

  it('points at Empire → Upgrades for Drip Irrigation', () => {
    const { sim } = playStage('rank2');
    expect(sim.query.prologue().beat).toBe('dripBought');
    const ui = fakeUi();
    const nba = nextBest(ui as unknown as UiApi, sim, sim.query.nextActions(1)[0]!, fakeActions());
    expect(nba.cta).toBe('Open Upgrades');
    nba.run!();
    expect(ui.openPhone).toHaveBeenCalledWith('empire', { tab: 'upgrades' });
  });

  it('sets a route for actions with a place', () => {
    const { sim } = playStage('fresh');
    const top = sim.query.nextActions(1)[0]!;
    // The prologue's first step (harvest at Ofelia's) gives the place even when the mission has none.
    expect(top.place ?? sim.query.prologue().place).toBe('ofelias');
    const ui = fakeUi();
    const actions = fakeActions();
    const nba = nextBest(ui as unknown as UiApi, sim, top, actions);
    expect(nba.cta).toBe('Set route');
    nba.run!();
    expect(actions.setWaypoint).toHaveBeenCalledWith('ofelias');
    expect(ui.closePhone).toHaveBeenCalled();
  });
});

describe('map pins', () => {
  it('marks owned property, customers asking and the route target', () => {
    const game = createLabGame();
    const { sim } = game.load('named');
    const data = game.bridge.map.peek()!;
    game.setWaypoint('sodAlmighty');
    const pins = mapPins(sim, data, game.bridge.route.peek());
    expect(pins.find((p) => p.id === 'ofelias')).toBeDefined();
    expect(pins.some((p) => p.color === PIN_COLORS.pending)).toBe(true);
    expect(pins.find((p) => p.id === 'sodAlmighty')?.color).toBe(PIN_COLORS.waypoint);
    // Every pin sits inside the map.
    for (const p of pins) {
      expect(Math.abs(p.x)).toBeLessThanOrEqual(data.half);
      expect(Math.abs(p.z)).toBeLessThanOrEqual(data.half);
    }
  });
});
