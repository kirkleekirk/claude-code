import type { RouteView } from '@/game/bridge';
import type { MapData, MapPlace } from '@/game/mapData';
import type { Sim } from '@/sim';
import type { MapPin } from './draw';

/** Pin colours: what each kind of mark means, shared by the map, the minimap and the legend. */
export const PIN_COLORS = {
  objective: '#B8F54A',
  customer: '#FF3D8B',
  pending: '#FFD166',
  property: '#FF9A3C',
  waypoint: '#FFF4E3',
} as const;

function placeIndex(data: MapData): Map<string, MapPlace> {
  return new Map(data.places.map((p) => [p.id, p]));
}

const indexCache = new WeakMap<MapData, Map<string, MapPlace>>();

export function placeById(data: MapData, id: string): MapPlace | null {
  let idx = indexCache.get(data);
  if (!idx) {
    idx = placeIndex(data);
    indexCache.set(data, idx);
  }
  return idx.get(id) ?? null;
}

/**
 * The marks worth a pin right now: the objective, customers waiting (accepted requests) and asking
 * (pending), owned properties, and a hand-set waypoint the other pins do not already cover.
 */
export function mapPins(sim: Sim | null, data: MapData, route: RouteView | null): MapPin[] {
  const pins: MapPin[] = [];
  const taken = new Set<string>();
  const add = (id: string, color: string, icon: MapPin['icon'], label?: string) => {
    if (taken.has(id)) return;
    const p = placeById(data, id);
    if (!p) return;
    taken.add(id);
    pins.push({ id, x: p.x, z: p.z, color, icon, label: label ?? p.name });
  };
  if (sim) {
    const obj = sim.query.objective();
    if (obj?.place) add(obj.place, PIN_COLORS.objective, 'star');
    for (const r of sim.state.requests) {
      if (r.status === 'accepted') add(r.place, PIN_COLORS.customer, 'handshake');
    }
    for (const r of sim.state.requests) {
      if (r.status === 'pending') add(r.place, PIN_COLORS.pending, 'messages');
    }
    for (const [id, st] of Object.entries(sim.state.properties)) if (st.owned) add(id, PIN_COLORS.property, 'house');
  }
  if (route) {
    if (typeof route.target === 'string') add(route.target, PIN_COLORS.waypoint, 'flag', route.label);
    else pins.push({ id: 'waypoint', x: route.target.x, z: route.target.z, color: PIN_COLORS.waypoint, icon: 'flag', label: route.label });
  }
  return pins;
}
