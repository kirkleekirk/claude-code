import type { Signal } from '@preact/signals-core';
import { appearanceFromSeed } from '@/content/appearance';
import type { Input } from '@/input';
import type { SaveManager, SettingCategory } from '@/save';
import type { PhotoStore } from '@/save/photos';
import { createMinimap } from '../game/map/minimap';
import { registerGameApps } from '../game/register';
import type { UiRuntime } from '../runtime';
import type { LabGame, LabStage } from './game';
import { createLabPhotoControls, labMinimap, seedPhotos, seedSaves } from './mocks';

/** Every screen and state the lab can open, for QA and screenshots. */
export const SCREENS = [
  'clickToStart', 'clickToStart-ready', 'loading', 'mainMenu', 'mainMenu-empty', 'newGame', 'titleCard', 'goodbye',
  'pause', 'settings-graphics', 'settings-audio', 'settings-controls', 'settings-gameplay', 'settings-accessibility',
  'saveLoad-save', 'saveLoad-load', 'gallery', 'gallery-empty', 'credits', 'confirm', 'confirm-danger',
  'rankUp', 'shiftReport', 'busted', 'wasted', 'dialogue', 'dialogue-choices', 'subtitles',
  'hud', 'hud-vehicle', 'hud-hint', 'toasts', 'quickWheel',
  'phone', 'phone-settings', 'phone-help', 'phone-photos', 'phone-messages', 'phone-map',
  'photoMode', 'photoMode-camera', 'components', 'portraits',
  // game apps (a real sim at a moment of the first ten minutes)
  'hud-minimap', 'app-thread', 'app-thread-accepted', 'app-empire', 'app-upgrades', 'app-operations', 'app-forecast',
  'app-notebook', 'app-page', 'app-products', 'app-rules', 'app-contacts', 'app-contact', 'app-stash', 'app-map', 'app-home',
  // gameplay overlays
  'ov-snip', 'ov-haggle', 'ov-haggle-counter', 'ov-mixing', 'ov-reveal', 'ov-shop', 'ov-shop-yoli', 'ov-brand', 'ov-brand-edit',
] as const;

export type ScreenId = (typeof SCREENS)[number];

export interface LabContext {
  ui: UiRuntime;
  input: Input;
  saves: SaveManager;
  photos: PhotoStore;
  showcase: Signal<'components' | 'portraits' | null>;
  game: LabGame;
}

const KIKI = appearanceFromSeed('kiki-valdes');
const VALE = appearanceFromSeed('don-ignacio-vale');

let appsRegistered = false;

function registerApps(c: LabContext): void {
  if (appsRegistered) return;
  appsRegistered = true;
  registerGameApps(c.ui, c.game.bridge);
}

/** Load the lab sim at a stage, unless it is already there. */
let loadedStage: LabStage | null = null;
function stage(c: LabContext, s: LabStage, fresh = false): void {
  if (loadedStage === s && !fresh) return;
  loadedStage = s;
  c.game.load(s);
}

function reset(c: LabContext): void {
  const { ui, input } = c;
  ui.closeAll();
  ui.showFrontend('none');
  const hud = ui.hud;
  hud.visible.value = false;
  hud.objective.value = null;
  hud.prompt.value = null;
  hud.vehicle.value = null;
  hud.heat.value = 0;
  hud.heatSearching.value = false;
  hud.bag.value = [];
  hud.area.value = null;
  hud.callout.value = null;
  ui.setMinimap(null);
  ui.wheelOpen.value = false;
  ui.toasts.value = [];
  ui.currentHint.value = null;
  ui.nowPlaying.value = null;
  c.showcase.value = null;
  input.clearInjected();
  input.setBaseContext('none');
}

function playing(c: LabContext): void {
  if (c.game.current) c.ui.setMinimap(createMinimap(c.game.bridge));
  const hud = c.ui.hud;
  hud.visible.value = true;
  hud.clockHours.value = 18 + 40 / 60;
  hud.weather.value = 'clear';
  hud.cash.value = 1240;
  hud.cleanCash.value = 380;
  c.input.setBaseContext('foot');
}

export async function openScreen(c: LabContext, id: ScreenId): Promise<void> {
  const { ui } = c;
  reset(c);
  registerApps(c);
  switch (id) {
    case 'clickToStart':
      ui.started.value = false;
      ui.setLoading(0.42, 'Paving the Causeway');
      ui.showFrontend('clickToStart');
      break;
    case 'clickToStart-ready':
      ui.started.value = false;
      ui.setLoading(1, 'Ready');
      ui.showFrontend('clickToStart');
      break;
    case 'loading':
      ui.setLoading(0.67, 'Planting palms');
      ui.showFrontend('loading');
      break;
    case 'mainMenu':
      await seedSaves(c.saves, 3);
      ui.showFrontend('mainMenu');
      break;
    case 'mainMenu-empty':
      for (const s of ['auto', 1, 2, 3] as const) c.saves.remove(s);
      ui.showFrontend('mainMenu');
      break;
    case 'newGame':
      ui.showFrontend('newGame');
      break;
    case 'titleCard':
      void ui.titleCard({ title: 'Halcyon Bay', subtitle: '6:40 PM', duration: 60 });
      break;
    case 'goodbye':
      ui.showFrontend('goodbye');
      break;
    case 'pause':
      playing(c);
      ui.openPause();
      break;
    case 'settings-graphics':
    case 'settings-audio':
    case 'settings-controls':
    case 'settings-gameplay':
    case 'settings-accessibility':
      ui.openSettings(id.slice(9) as SettingCategory);
      break;
    case 'saveLoad-save':
    case 'saveLoad-load':
      await seedSaves(c.saves, 3);
      ui.openSaveLoad(id === 'saveLoad-save' ? 'save' : 'load');
      break;
    case 'gallery':
      if ((await c.photos.list()).length === 0) await seedPhotos(c.photos, 7);
      ui.openGallery();
      break;
    case 'gallery-empty':
      for (const p of await c.photos.list()) await c.photos.remove(p.id);
      ui.openGallery();
      break;
    case 'credits':
      ui.openCredits();
      break;
    case 'confirm':
      void ui.confirm({ title: 'Head back to the main menu?', body: 'Anything since your last save stays behind. The autosave has you covered up to 6:12 PM.', confirm: 'Quit to menu', cancel: 'Stay' });
      break;
    case 'confirm-danger':
      void ui.confirm({ title: 'Delete · Slot 1', body: 'This can’t be undone.', confirm: 'Delete', danger: true });
      break;
    case 'rankUp':
      playing(c);
      void ui.rankUp({
        rank: 2, title: 'Greenthumb',
        unlocks: [
          { icon: 'drop', title: 'Drip irrigation', detail: 'Never refill again. Plants water themselves.' },
          { icon: 'cart', title: 'Market app', detail: 'Order seeds and additives to your Drop Box.' },
          { icon: 'seedling', title: 'Gatorgrass Gold', detail: 'A hardy second strain with a mellow tide.' },
        ],
        note: 'Water twice, worry never. You did both. — O.',
      });
      break;
    case 'shiftReport':
      playing(c);
      void ui.shiftReport({
        title: 'Overnight', span: '11:40 PM → 7:10 AM', earnings: 3240, deals: 14, closeCalls: 1,
        lines: [
          { icon: 'dealer', text: 'Pilar’s turf moved 9 bags of Boardwalk Special', amount: 2160 },
          { icon: 'grower', text: 'The greenhouse finished two cycles' },
          { icon: 'siren', text: 'A patrol slowed down outside the shop. Nobody panicked.' },
          { icon: 'cash', text: 'Crew wages', amount: -420 },
        ],
      });
      break;
    case 'busted':
    case 'wasted':
      playing(c);
      void ui.busted({
        kind: id === 'busted' ? 'busted' : 'wasted',
        costs: [{ label: 'Legal fees', amount: 640 }, { label: 'Confiscated from your Go-Bag', amount: 380 }],
        quip: id === 'busted' ? 'Relax. I’ve gotten people out of worse. One guy was holding a live alligator.' : 'You look great for someone who just did that.',
        respawn: id === 'busted' ? 'Outside Pinkerton Law' : 'Halcyon General, Crown Point',
      });
      break;
    case 'dialogue':
    case 'dialogue-choices':
      playing(c);
      void ui.dialogue({
        lines: id === 'dialogue'
          ? [
              { speaker: 'Kiki Valdés', appearance: KIKI, expression: 'happy', text: 'You came! Okay, so the skate party is at nine and everybody is going to ask me where I got it.' },
              { speaker: 'Kiki Valdés', appearance: KIKI, expression: 'smug', text: 'Make it something that makes people want to dance. Badly.' },
            ]
          : [{ speaker: 'Don Ignacio Vale', appearance: VALE, expression: 'smug', text: 'Your grandmother paid on time for twenty years. Will you?', choices: ['I’ll pay early', 'Give me a month', 'Who’s asking?'] }],
      });
      break;
    case 'subtitles':
      playing(c);
      void ui.dialogue({ blocking: false, lines: [{ speaker: 'Radio', text: 'Busted? Don’t panic. Call Sy Pinkerton. Operators are standing by, mostly.' }] });
      break;
    case 'hud':
      playing(c);
      ui.hud.objective.value = { icon: 'pin', text: 'Meet Kiki at the Boardwalk', distance: 1280 };
      ui.hud.prompt.value = { action: 'interact', verb: 'Harvest', object: 'Abuela’s Blush', holdable: true, hold: 0.35 };
      ui.hud.heat.value = 2;
      ui.hud.bag.value = [
        { id: 'a', label: 'Abuela’s Blush', count: 4, color: '#FF7AAE' },
        { id: 'b', label: 'Boardwalk Special', count: 2, color: '#B8F54A' },
      ];
      ui.setMinimap(labMinimap);
      ui.hud.area.value = 'Palmetto Flats';
      break;
    case 'hud-vehicle':
      playing(c);
      ui.hud.weather.value = 'rain';
      ui.hud.clockHours.value = 21.5;
      ui.hud.objective.value = { icon: 'route', text: 'Lose the cops', distance: null };
      ui.hud.vehicle.value = { speed: 31.3, flow: 0.78, boosting: false, boostReady: true };
      ui.hud.heat.value = 5;
      ui.setMinimap(labMinimap);
      ui.showNowPlaying({ station: 'sunset', title: 'Neon on Wet Asphalt', artist: 'The Velvet Manatees', isAd: false, caption: null });
      ui.hud.callout.value = { text: 'Near miss!', tone: 'flow', id: 1 };
      c.input.setBaseContext('vehicle');
      break;
    case 'hud-hint':
      playing(c);
      ui.hud.prompt.value = { action: 'interact', verb: 'Tend', object: 'the greenhouse row', holdable: true };
      ui.replayHint({ id: 'lab-tend', text: 'Hold it and walk the row. Plants love a drive-by.', action: 'interact' });
      break;
    case 'toasts':
      playing(c);
      ui.toast({ kind: 'event', icon: 'calendar', title: 'Beach party surge tonight', body: 'The Strand wants Party effects after 8 PM.' });
      ui.toast({ kind: 'message', title: 'Kiki Valdés', body: 'skate party tonight!! bring the good stuff', portrait: KIKI });
      ui.toast({ kind: 'money', title: 'Sold to Kiki', deltas: [{ label: '', value: 420, format: 'money' }, { label: 'Heat', value: 1, format: 'int' }] });
      break;
    case 'quickWheel':
      playing(c);
      ui.setQuickWheel([
        { id: 'car', label: 'Call car', icon: 'car', run: () => undefined },
        { id: 'radio', label: 'Radio', icon: 'radio', run: () => undefined },
        { id: 'bag', label: 'Go-Bag', icon: 'bag', run: () => undefined },
        { id: 'wait', label: 'Wait', icon: 'hourglass', run: () => undefined },
        { id: 'photo', label: 'Photo', icon: 'camera', run: () => undefined },
        { id: 'map', label: 'Map', icon: 'map', disabledReason: 'Not during a chase', run: () => undefined },
      ]);
      // Hold the wheel button like a player would; the runtime opens it after a short hold.
      c.input.inject('quickWheel', 1);
      c.input.inject('lookX', 1);
      break;
    case 'phone':
    case 'phone-settings':
    case 'phone-help':
    case 'phone-photos':
    case 'phone-messages':
    case 'phone-map': {
      stage(c, 'named');
      playing(c);
      if (id === 'phone-photos' && (await c.photos.list()).length === 0) await seedPhotos(c.photos, 5);
      ui.phoneRoute.value = { app: 'home', params: {} };
      ui.openPhone();
      if (id !== 'phone') ui.navigatePhone(id.slice(6));
      break;
    }
    case 'hud-minimap':
      stage(c, 'kikiText');
      playing(c);
      ui.hud.objective.value = { icon: 'messages', text: 'Answer Kiki’s text', distance: null };
      ui.setMinimap(createMinimap(c.game.bridge));
      break;
    case 'app-home':
    case 'app-thread':
    case 'app-thread-accepted':
    case 'app-empire':
    case 'app-upgrades':
    case 'app-operations':
    case 'app-forecast':
    case 'app-notebook':
    case 'app-page':
    case 'app-products':
    case 'app-rules':
    case 'app-contacts':
    case 'app-contact':
    case 'app-stash':
    case 'app-map': {
      const want: LabStage = id === 'app-thread' ? 'kikiText' : id === 'app-thread-accepted' ? 'store' : id === 'app-upgrades' || id === 'app-empire' ? 'rank2'
        : id === 'app-home' || id === 'app-map' ? 'named' : 'late';
      stage(c, want);
      playing(c);
      ui.phoneRoute.value = { app: 'home', params: {} };
      ui.openPhone();
      const app = id.slice(4);
      if (app === 'thread' || app === 'thread-accepted') ui.navigatePhone('messages', { thread: 'kiki' });
      else if (app === 'upgrades' || app === 'operations' || app === 'forecast') ui.navigatePhone('empire', { tab: app });
      else if (app === 'page') ui.navigatePhone('notebook', { page: 0 });
      else if (app === 'products' || app === 'rules') ui.navigatePhone('notebook', { tab: app });
      else if (app === 'contact') ui.navigatePhone('contacts', { customer: 'kiki' });
      else if (app !== 'home') ui.navigatePhone(app);
      break;
    }
    case 'photoMode':
    case 'photoMode-camera': {
      playing(c);
      const controls = createLabPhotoControls(() => ui.closePhotoMode());
      if (id === 'photoMode-camera') controls.setMode('camera');
      ui.openPhotoMode(controls);
      if (id === 'photoMode-camera') c.input.setBaseContext('photo');
      break;
    }
    case 'components':
    case 'portraits':
      c.showcase.value = id;
      break;
    case 'ov-snip': {
      stage(c, 'fresh', true);
      playing(c);
      const sim = c.game.current!.sim;
      const ripe = Object.values(sim.state.plants).filter((p) => p.growth >= 1);
      const plants = (ripe.length ? ripe : Object.values(sim.state.plants).slice(0, 1)).map((p) => ({
        id: p.id, name: sim.query.strainDef(p.strain)?.name ?? p.strain, color: sim.query.strainDef(p.strain)?.look.petal ?? '#FF7AAE', beats: 4,
      }));
      void ui.openSnipChain({ plants: [...plants, ...plants.map((p) => ({ ...p, beats: 3 }))], combo: 2 }).then((r) => c.game.log(`snip:${r.cancelled ? 'cancelled' : r.method}:${r.plants.map((p) => p.grades.join('+')).join('|')}`));
      break;
    }
    case 'ov-haggle':
    case 'ov-haggle-counter': {
      stage(c, 'kikiDeal', true);
      playing(c);
      const { sim, deal } = c.game.current!;
      if (!deal) break;
      let line: string | undefined;
      if (id === 'ov-haggle-counter') {
        const stack = sim.query.bestStack(deal)!;
        const band = sim.query.haggle(deal, stack, 2)!;
        const out = sim.cmd.offer(deal, { stack, qty: 2, unitPrice: band.max });
        if (out.ok) line = out.value.line;
      }
      void ui.openHaggle({ deal, line }).then((r) => c.game.log(`haggle:${JSON.stringify(r)}`));
      break;
    }
    case 'ov-mixing':
      stage(c, 'workbench', true);
      playing(c);
      void ui.openMixing({ property: 'ofelias' }).then((r) => c.game.log(`mix:${JSON.stringify(r)}`));
      break;
    case 'ov-reveal': {
      stage(c, 'named');
      playing(c);
      const mix = c.game.current!.lastMix;
      if (mix) void ui.mixReveal(mix).then(() => c.game.log('reveal:closed'));
      break;
    }
    case 'ov-shop':
    case 'ov-shop-yoli':
      stage(c, id === 'ov-shop' ? 'store' : 'late', true);
      playing(c);
      void ui.openShop(id === 'ov-shop' ? 'sodAlmighty' : 'mamaYolis').then(() => c.game.log('shop:closed'));
      break;
    case 'ov-brand':
    case 'ov-brand-edit':
      stage(c, id === 'ov-brand' ? 'workbench' : 'named', true);
      playing(c);
      void ui.openBrandEditor().then((saved) => c.game.log(`brand:${saved}`));
      break;
  }
}

