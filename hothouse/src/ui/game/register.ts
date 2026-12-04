import { computed, type ReadonlySignal } from '@preact/signals-core';
import { h, type ComponentType } from 'preact';
import { defineStrings } from '@/core/i18n';
import type { GameActions } from '@/game/actions';
import type { GameBridge } from '@/game/bridge';
import type { NextAction, Sim } from '@/sim';
import type { NextBestAction, PhoneAppProps, UiApi } from '../api';
import { ContactsApp, contactsSearch } from './apps/Contacts';
import { EmpireApp } from './apps/Empire';
import { MapApp, mapSearch } from './apps/MapApp';
import { MessagesApp, messagesSearch, unreadCount } from './apps/Messages';
import { NotebookApp, notebookSearch } from './apps/Notebook';
import { StashApp } from './apps/Stash';
import { BridgeContext } from './context';
import { contentIcon } from './content';
import { createMinimap } from './map/minimap';

export const tApps = defineStrings('ui.game.apps', {
  messages: 'Messages',
  map: 'Map',
  empire: 'Empire',
  notebook: 'Notebook',
  contacts: 'Contacts',
  stash: 'Stash',
  setRoute: 'Set route',
  routeSet: 'Route set to {place}',
  openMessages: 'Open Messages',
  openUpgrades: 'Open Upgrades',
  nameBrand: 'Name it',
});

/** Rev channels that can change the Next Best Action. */
const NBA_CHANNELS = ['story', 'requests', 'messages', 'plants', 'upgrades', 'cash', 'missions', 'supplies', 'progression'] as const;

/**
 * Turn the sim's top suggestion into the phone's Next Best Action card. During the prologue the
 * active mission mirrors the prologue step, so story suggestions use the step's beat and place:
 * name the brand, buy Drip Irrigation, answer a text, or route to where the step happens.
 */
export function nextBest(ui: UiApi, sim: Sim, top: NextAction, actions: GameActions | null): NextBestAction {
  const base = { icon: contentIcon(top.icon, 'star'), title: top.label, detail: top.detail || undefined };
  const pro = sim.query.prologue();
  const story = top.id === 'prologue' || top.id === 'mission';
  const beat = story && !pro.done ? pro.beat : null;
  if (beat === 'brandNamed') return { ...base, cta: tApps('nameBrand'), run: () => void ui.openBrandEditor() };
  if (beat === 'dripBought' || top.id.startsWith('upgrade-')) return { ...base, cta: tApps('openUpgrades'), run: () => ui.openPhone('empire', { tab: 'upgrades' }) };
  if (top.id.startsWith('reply-') || beat === 'kikiAccepted' || beat === 'secondAccepted' || beat === 'valeText') {
    const req = top.id.startsWith('reply-') ? sim.state.requests.find((r) => r.id === top.id.slice(6)) : sim.state.requests.find((r) => r.status === 'pending');
    const thread = req?.customer ?? (beat === 'valeText' ? 'vale' : null);
    return { ...base, cta: tApps('openMessages'), run: () => ui.openPhone('messages', thread ? { thread } : {}) };
  }
  let place: string | null = top.place ?? (beat ? pro.place : null);
  // Objectives without a place (a mission's "meet Marisol"): follow the customer's request.
  if (!place && story) {
    const pending = sim.state.requests.find((r) => r.status === 'pending');
    if (pending) return { ...base, cta: tApps('openMessages'), run: () => ui.openPhone('messages', { thread: pending.customer }) };
    place = sim.state.requests.find((r) => r.status === 'accepted')?.place ?? null;
  }
  if (place && actions) {
    const target = place;
    const name = sim.content.places[target as keyof typeof sim.content.places]?.name ?? target;
    return {
      ...base,
      cta: tApps('setRoute'),
      run: () => {
        actions.setWaypoint(target);
        ui.toast({ kind: 'info', icon: 'route', title: tApps('routeSet', { place: name }) });
        ui.closePhone();
      },
    };
  }
  return base;
}

function withBridge(bridge: GameBridge, C: ComponentType<PhoneAppProps>): ComponentType<PhoneAppProps> {
  return (props: PhoneAppProps) => h(BridgeContext.Provider, { value: bridge }, h(C, props));
}

/**
 * Register the game's phone apps (Messages, Map, Empire, Notebook, Contacts, Stash), the Next Best
 * Action card and the HUD minimap. Call once when the game starts; returns an undo for teardown.
 * Apps read the sim through `bridge` and call `sim.cmd` for menu actions; routes go through
 * `GameActions.setWaypoint`.
 */
export function registerGameApps(ui: UiApi, bridge: GameBridge): () => void {
  const actions = 'deps' in ui ? ((ui as unknown as { deps: { actions: GameActions } }).deps.actions ?? null) : null;
  const unread: ReadonlySignal<number> = computed(() => {
    const sim = bridge.sim.value;
    if (!sim) return 0;
    void sim.rev.messages.value;
    return unreadCount(sim);
  });
  const empireBadge: ReadonlySignal<number> = computed(() => {
    const sim = bridge.sim.value;
    if (!sim) return 0;
    void sim.rev.story.value;
    void sim.rev.upgrades.value;
    const beat = sim.query.prologue().beat;
    return beat === 'dripBought' || beat === 'brandNamed' ? 1 : 0;
  });
  const nba: ReadonlySignal<NextBestAction | null> = computed(() => {
    const sim = bridge.sim.value;
    if (!sim) return null;
    for (const c of NBA_CHANNELS) void sim.rev[c].value;
    const top = sim.query.nextActions(1)[0];
    return top ? nextBest(ui, sim, top, actions) : null;
  });

  const undo = [
    ui.registerPhoneApp({
      id: 'messages', title: tApps('messages'), icon: 'messages', color: '#17E0C8', order: 10, nav: true, badge: unread,
      component: withBridge(bridge, MessagesApp), search: (q) => messagesSearch(bridge.sim.peek(), q),
    }),
    ui.registerPhoneApp({
      id: 'map', title: tApps('map'), icon: 'map', color: '#FFD166', order: 20, nav: true, layout: 'landscape',
      component: withBridge(bridge, MapApp), search: (q) => mapSearch(bridge.map.peek()?.places ?? null, q),
    }),
    ui.registerPhoneApp({
      id: 'empire', title: tApps('empire'), icon: 'crown', color: '#B8F54A', order: 30, nav: true, badge: empireBadge,
      component: withBridge(bridge, EmpireApp),
    }),
    ui.registerPhoneApp({
      id: 'notebook', title: tApps('notebook'), icon: 'notebook', color: '#FF9A3C', order: 40, nav: true,
      component: withBridge(bridge, NotebookApp), search: (q) => notebookSearch(bridge.sim.peek(), q),
    }),
    ui.registerPhoneApp({
      id: 'contacts', title: tApps('contacts'), icon: 'users', color: '#C9A7FF', order: 50,
      component: withBridge(bridge, ContactsApp), search: (q) => contactsSearch(bridge.sim.peek(), q),
    }),
    ui.registerPhoneApp({ id: 'stash', title: tApps('stash'), icon: 'bag', color: '#FF6B5E', order: 60, component: withBridge(bridge, StashApp) }),
  ];
  ui.setNextBestAction(nba);
  ui.setMinimap(createMinimap(bridge));
  return () => {
    for (const u of undo) u();
    ui.setNextBestAction(null);
    ui.setMinimap(null);
  };
}
