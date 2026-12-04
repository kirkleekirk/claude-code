import { useRef, useState } from 'preact/hooks';
import type { MapPlace } from '@/game/mapData';
import { defineStrings } from '@/core/i18n';
import type { PhoneAppProps, PhoneSearchResult } from '../../api';
import { Button, IconButton } from '../../components/Button';
import { ActionHint } from '../../components/Glyph';
import { EmptyState } from '../../components/display';
import { useFocusable, useTick, useUi } from '../../core/context';
import { useTabHost } from '../../core/tabhost';
import { Icon } from '../../icons/Icon';
import { useBridge } from '../context';
import { drawMap, MAP_COLORS, type MapPin } from '../map/draw';
import { mapPins, PIN_COLORS } from '../map/pins';
import { clampView, fitScale, panBy, pickNearest, zoomAt, type MapView, type ViewLimits } from '../map/view';

export const tMap = defineStrings('ui.game.map', {
  title: 'Map',
  loading: 'Drawing the map…',
  you: 'You',
  route: 'Route',
  objective: 'Objective',
  customer: 'Customer',
  asking: 'Asking',
  property: 'Yours',
  setRoute: 'Set route',
  clearRoute: 'Clear route',
  routeSet: 'Route set to {place}',
  cleared: 'Route cleared',
  center: 'Center on me',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  pick: 'Set route',
  clear: 'Clear',
  recenter: 'Center',
  zoom: 'Zoom',
  label: 'City map. Drag or use the stick to pan, zoom with the wheel or the bumpers.',
});

const KIND_LABEL: Readonly<Record<string, string>> = {
  property: 'Property', front: 'Front business', shop: 'Shop', service: 'Service', hangout: 'Hangout', landmark: 'Landmark', meet: 'Meeting spot',
};

/** Remembered between openings, as the phone remembers the last app. */
let lastView: (MapView & { dpr: number }) | null = null;

/** CSS pixels per second the stick pans at full tilt. */
const PAN_SPEED = 520;
const PICK_RADIUS = 26;

export function MapApp({ params }: PhoneAppProps) {
  const { ui, deps } = useUi();
  const bridge = useBridge();
  const data = bridge?.map.value ?? null;
  const route = bridge?.route.value ?? null;
  const sim = bridge?.sim.value ?? null;
  if (sim) void sim.rev.requests.value;
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<MapView | null>(null);
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const drag = useRef<{ x: number; y: number; moved: number; id: number } | null>(null);
  const [selected, setSelected] = useState<MapPin | MapPlace | null>(null);
  const pins = data ? mapPins(sim, data, route) : [];

  const limits = (): ViewLimits => {
    const { w, h, dpr } = size.current;
    const fit = data ? fitScale(data.half, w, h) : 0.1;
    return { half: data?.half ?? 1400, minScale: fit * 0.9, maxScale: 4.5 * dpr };
  };
  const pickables = (): Array<MapPin | MapPlace> => [...pins, ...(data?.places ?? [])];

  const setRoute = (target: MapPin | MapPlace) => {
    const label = 'name' in target ? target.name : target.label ?? '';
    deps.actions.setWaypoint(target.id === 'waypoint' ? { x: target.x, z: target.z } : target.id);
    ui.toast({ kind: 'info', icon: 'route', title: tMap('routeSet', { place: label }) });
  };
  const clearRoute = () => {
    deps.actions.setWaypoint(null);
    setSelected(null);
    ui.toast({ kind: 'info', icon: 'route', title: tMap('cleared') });
  };
  const recenter = () => {
    const p = bridge?.player.peek();
    if (p && view.current) view.current = clampView({ ...view.current, cx: p.x, cz: p.z }, limits());
  };
  const zoom = (factor: number) => {
    const { w, h } = size.current;
    if (view.current) view.current = zoomAt(view.current, w, h, w / 2, h / 2, factor, limits());
  };
  /** Pad and keys: pick what sits under the reticle; a second press sets the route. */
  const confirmAtCenter = () => {
    const { w, h, dpr } = size.current;
    const v = view.current;
    if (!v) return;
    const hit = pickNearest(pickables(), v, w, h, w / 2, h / 2, PICK_RADIUS * 1.6 * dpr);
    if (!hit) return;
    if (selected && selected.id === hit.id) setRoute(hit);
    else setSelected(hit);
  };

  useFocusable(wrap, { captureNav: true, onDetails: recenter, onSecondary: clearRoute });
  useTabHost((d) => zoom(d > 0 ? 1.4 : 1 / 1.4));

  useTick((dt) => {
    const c = canvas.current;
    if (!c || !data) return;
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const w = Math.round(c.clientWidth * dpr);
    const h = Math.round(c.clientHeight * dpr);
    if (w < 2 || h < 2) return;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    size.current = { w, h, dpr };
    if (!view.current) {
      const p = bridge?.player.peek();
      const focus = typeof params.place === 'string' ? data.places.find((pl) => pl.id === params.place) ?? null : null;
      const start = focus
        ? { cx: focus.x, cz: focus.z, scale: w / 500 }
        : lastView && lastView.dpr === dpr ? lastView : { cx: p?.x ?? 0, cz: p?.z ?? 0, scale: w / 1500 };
      view.current = clampView(start, limits());
      if (focus) setSelected(focus);
    }
    // Stick and arrows pan while the map has focus; the right stick and PageUp/PageDown zoom.
    const focused = wrap.current?.hasAttribute('data-focused') ?? false;
    if (focused) {
      const x = deps.input.value('uiX');
      const y = deps.input.value('uiY');
      if (Math.abs(x) > 0.15 || Math.abs(y) > 0.15) view.current = panBy(view.current, -x * PAN_SPEED * dpr * dt, -y * PAN_SPEED * dpr * dt, limits());
      const z = deps.input.value('uiScroll');
      if (Math.abs(z) > 0.15) zoom(Math.exp(-z * dt * 2.2));
    }
    lastView = { ...view.current, dpr };
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawMap(ctx, w, h, dpr, data, view.current, {
      detail: 'map', player: bridge?.player.peek() ?? null, route: route?.points ?? null, pins, selected: selected?.id ?? null,
      police: bridge?.police.peek() ?? [],
    });
  }, !!data);

  if (!data) return <EmptyState icon="map" title={tMap('loading')} />;

  const onPointerDown = (e: PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !view.current) return;
    const { dpr } = size.current;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.moved += Math.hypot(dx, dy);
    d.x = e.clientX;
    d.y = e.clientY;
    view.current = panBy(view.current, dx * dpr, dy * dpr, limits());
  };
  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved > 6 || !view.current || !canvas.current) return;
    const r = canvas.current.getBoundingClientRect();
    const { w, h, dpr } = size.current;
    const hit = pickNearest(pickables(), view.current, w, h, (e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr, PICK_RADIUS * dpr);
    setSelected(hit);
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (!view.current || !canvas.current) return;
    const r = canvas.current.getBoundingClientRect();
    const { w, h, dpr } = size.current;
    view.current = zoomAt(view.current, w, h, (e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr, Math.exp(-e.deltaY * 0.0015), limits());
  };

  const sel = selected;
  const selPlace = sel && 'kind' in sel ? sel : sel ? data.places.find((p) => p.id === sel.id) ?? null : null;
  const district = selPlace ? data.districts.find((d) => d.id === selPlace.district)?.name : null;
  const pad = ui.focus.mode.value !== 'pointer';
  return (
    <div class="hh-map">
      <div
        ref={wrap}
        class="hh-map-canvas-wrap hh-ring-inset"
        data-focusable=""
        data-autofocus=""
        tabIndex={-1}
        role="application"
        aria-label={tMap('label')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onWheel={onWheel}
        onClick={(e) => {
          if ((e as MouseEvent).detail === 0) confirmAtCenter();
        }}
      >
        <canvas ref={canvas} class="hh-map-canvas" />
        {pad && <span class="hh-map-reticle" aria-hidden="true" />}
      </div>
      <div class="hh-map-tools">
        <IconButton icon="plus" size="sm" variant="glass" label={tMap('zoomIn')} onPress={() => zoom(1.4)} />
        <IconButton icon="minus" size="sm" variant="glass" label={tMap('zoomOut')} onPress={() => zoom(1 / 1.4)} />
        <IconButton icon="compass" size="sm" variant="glass" label={tMap('center')} onPress={recenter} />
      </div>
      <ul class="hh-map-legend" aria-label="Legend">
        <li><Icon name="route" style={{ color: MAP_COLORS.route }} /> {tMap('route')}</li>
        <li><span class="hh-map-key" style={{ background: PIN_COLORS.objective }} /> {tMap('objective')}</li>
        <li><span class="hh-map-key" style={{ background: PIN_COLORS.customer }} /> {tMap('customer')}</li>
        <li><span class="hh-map-key" style={{ background: PIN_COLORS.pending }} /> {tMap('asking')}</li>
        <li><span class="hh-map-key" style={{ background: PIN_COLORS.property }} /> {tMap('property')}</li>
      </ul>
      {sel ? (
        <div class="hh-map-card hh-glass">
          <span class="hh-map-card-text">
            <strong>{'name' in sel ? sel.name : sel.label}</strong>
            <span class="hh-small">{[selPlace ? KIND_LABEL[selPlace.kind] : null, district].filter(Boolean).join(' · ')}</span>
          </span>
          {pad ? (
            <span class="hh-map-hints">
              <ActionHint action="uiConfirm" size="sm">{tMap('pick')}</ActionHint>
              <ActionHint action="uiSecondary" size="sm">{tMap('clear')}</ActionHint>
            </span>
          ) : (
            <span class="hh-map-card-actions">
              <Button size="sm" icon="route" onPress={() => setRoute(sel)}>{tMap('setRoute')}</Button>
              {route && <Button size="sm" variant="ghost" onPress={clearRoute}>{tMap('clearRoute')}</Button>}
            </span>
          )}
        </div>
      ) : pad ? (
        <div class="hh-map-card hh-map-card-hints hh-glass">
          <ActionHint action="uiConfirm" size="sm">{tMap('pick')}</ActionHint>
          <ActionHint action="uiDetails" size="sm">{tMap('recenter')}</ActionHint>
          <ActionHint action="uiTabPrev" also="uiTabNext" size="sm">{tMap('zoom')}</ActionHint>
        </div>
      ) : null}
    </div>
  );
}

export function mapSearch(places: readonly MapPlace[] | null, query: string): PhoneSearchResult[] {
  if (!places) return [];
  const q = query.toLowerCase();
  return places.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6).map((p) => ({
    id: `place-${p.id}`, title: p.name, detail: KIND_LABEL[p.kind], icon: 'pin' as const, appId: 'map', params: { place: p.id },
  }));
}

