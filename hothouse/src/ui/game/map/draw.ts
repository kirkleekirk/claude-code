import type { PatrolMark, PlayerPose } from '@/game/bridge';
import type { MapData, MapRoad } from '@/game/mapData';
import { ICON_PATHS } from '../../icons/paths';
import type { IconName } from '../../icons/names';
import { headingAngle, toScreen, type MapView } from './view';

/**
 * Canvas drawing for the phone's Map and the HUD minimap: one look, Sunset Glass at night. Land and
 * roads are built once per MapData as world-space Path2Ds and stroked through a view transform.
 */

export const MAP_COLORS = {
  water: '#0E2A4F',
  waterGlow: 'rgba(23, 224, 200, 0.22)',
  land: '#2E2160',
  landEdge: '#4A3A8C',
  road: 'rgba(255, 244, 227, 0.5)',
  roadMinor: 'rgba(255, 244, 227, 0.28)',
  route: '#17E0C8',
  ink: '#140B33',
  cream: '#FFF4E3',
  label: 'rgba(255, 244, 227, 0.78)',
} as const;

export interface MapPin {
  id: string;
  x: number;
  z: number;
  color: string;
  icon: IconName;
  label?: string;
}

export interface MapMarks {
  player?: PlayerPose | null;
  route?: ReadonlyArray<readonly [number, number]> | null;
  pins?: readonly MapPin[];
  /** Patrol cars with their view cones. */
  police?: readonly PatrolMark[];
  /** Pin or place id drawn larger with its name. */
  selected?: string | null;
  /** `map` adds place icons, district labels and names; `minimap` keeps it to roads and marks. */
  detail: 'map' | 'minimap';
}

interface Paths {
  land: Path2D;
  major: Path2D;
  minor: Path2D;
  alley: Path2D;
  majorWidth: number;
  minorWidth: number;
  alleyWidth: number;
}

const cache = new WeakMap<MapData, Paths>();

function roadClass(r: MapRoad): 'major' | 'minor' | 'alley' {
  if (r.kind === 'alley' || r.kind === 'rural') return 'alley';
  if (r.kind === 'street') return 'minor';
  return 'major';
}

function pathsFor(data: MapData): Paths {
  let p = cache.get(data);
  if (p) return p;
  const land = new Path2D();
  for (const poly of data.land) {
    poly.forEach(([x, z], i) => (i ? land.lineTo(x, z) : land.moveTo(x, z)));
    land.closePath();
  }
  const groups = { major: new Path2D(), minor: new Path2D(), alley: new Path2D() };
  const widths = { major: 0, minor: 0, alley: 0 };
  for (const r of data.roads) {
    const g = roadClass(r);
    r.points.forEach(([x, z], i) => (i ? groups[g].lineTo(x, z) : groups[g].moveTo(x, z)));
    widths[g] = Math.max(widths[g], r.width);
  }
  p = {
    land, major: groups.major, minor: groups.minor, alley: groups.alley,
    majorWidth: widths.major || 12, minorWidth: widths.minor || 8, alleyWidth: widths.alley || 5,
  };
  cache.set(data, p);
  return p;
}

const icons = new Map<string, HTMLImageElement>();

/** An icon as an image for canvas use (loads once, then draws from cache). */
export function iconImage(name: IconName, color: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const key = `${name}|${color}`;
  let img = icons.get(key);
  if (!img) {
    img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="${color}" color="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]}</svg>`,
    )}`;
    icons.set(key, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function drawPin(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, icon: IconName, dpr: number): void {
  const r = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-r * 0.4, -r * 0.7, -r, -r * 1.15, -r, -r * 1.75);
  ctx.arc(0, -r * 1.75, r, Math.PI, 0);
  ctx.bezierCurveTo(r, -r * 1.15, r * 0.4, -r * 0.7, 0, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(7, 4, 20, 0.55)';
  ctx.shadowBlur = 6 * dpr;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5 * dpr;
  ctx.strokeStyle = MAP_COLORS.ink;
  ctx.stroke();
  const img = iconImage(icon, MAP_COLORS.ink);
  if (img) ctx.drawImage(img, -r * 0.62, -r * 2.37, r * 1.24, r * 1.24);
  ctx.restore();
}

/** A patrol: its view cone (blue when idle, warming to red as it grows curious) and the car. */
function drawPatrol(ctx: CanvasRenderingContext2D, x: number, y: number, p: PatrolMark, pxPerM: number, dpr: number, blink: boolean): void {
  const r = p.range * pxPerM;
  const k = Math.max(0, Math.min(1, p.interest));
  const rgb = `${Math.round(110 + 145 * k)}, ${Math.round(160 - 90 * k)}, ${Math.round(255 - 165 * k)}`;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(headingAngle(p.yaw));
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${rgb}, ${0.38 + 0.2 * k})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r, -Math.PI / 2 - p.fov, -Math.PI / 2 + p.fov);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  // The car: a small rounded body with a lightbar that blinks red/blue once curious.
  const L = 9 * dpr, W = 5.2 * dpr;
  ctx.beginPath();
  ctx.roundRect(-W / 2, -L / 2, W, L, 1.8 * dpr);
  ctx.fillStyle = '#F4F0EA';
  ctx.fill();
  ctx.lineWidth = 1.5 * dpr;
  ctx.strokeStyle = MAP_COLORS.ink;
  ctx.stroke();
  ctx.fillStyle = k > 0.3 ? (blink ? '#FF3B4E' : '#3B7BFF') : '#2B3F78';
  ctx.fillRect(-W / 2 + 0.8 * dpr, -1.2 * dpr, W - 1.6 * dpr, 2.4 * dpr);
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number, yaw: number, size: number, dpr: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.25, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 244, 227, 0.16)';
  ctx.fill();
  ctx.rotate(headingAngle(yaw));
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.72, size * 0.78);
  ctx.lineTo(0, size * 0.42);
  ctx.lineTo(-size * 0.72, size * 0.78);
  ctx.closePath();
  ctx.fillStyle = MAP_COLORS.cream;
  ctx.fill();
  ctx.lineWidth = 2 * dpr;
  ctx.strokeStyle = MAP_COLORS.ink;
  ctx.stroke();
  ctx.restore();
}

/** Draw the map into a canvas of `w` × `h` device pixels; `view.scale` is device pixels per metre. */
export function drawMap(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, data: MapData, view: MapView, marks: MapMarks): void {
  const p = pathsFor(data);
  const s = view.scale;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = MAP_COLORS.water;
  ctx.fillRect(0, 0, w, h);

  // World-space layers through one transform.
  ctx.setTransform(s, 0, 0, s, w / 2 - view.cx * s, h / 2 - view.cz * s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = MAP_COLORS.waterGlow;
  ctx.lineWidth = (10 * dpr) / s;
  ctx.stroke(p.land);
  ctx.fillStyle = MAP_COLORS.land;
  ctx.fill(p.land);
  ctx.strokeStyle = MAP_COLORS.landEdge;
  ctx.lineWidth = (1.5 * dpr) / s;
  ctx.stroke(p.land);
  if (marks.detail === 'map' || s > 0.6) {
    ctx.strokeStyle = MAP_COLORS.roadMinor;
    ctx.lineWidth = Math.max((0.8 * dpr) / s, p.alleyWidth * 0.45);
    ctx.stroke(p.alley);
  }
  ctx.strokeStyle = MAP_COLORS.roadMinor;
  ctx.lineWidth = Math.max((1.1 * dpr) / s, p.minorWidth * 0.45);
  ctx.stroke(p.minor);
  ctx.strokeStyle = MAP_COLORS.road;
  ctx.lineWidth = Math.max((1.8 * dpr) / s, p.majorWidth * 0.5);
  ctx.stroke(p.major);

  const route = marks.route;
  if (route && route.length > 1) {
    const line = new Path2D();
    route.forEach(([x, z], i) => (i ? line.lineTo(x, z) : line.moveTo(x, z)));
    ctx.strokeStyle = MAP_COLORS.ink;
    ctx.lineWidth = (7 * dpr) / s;
    ctx.stroke(line);
    ctx.strokeStyle = MAP_COLORS.route;
    ctx.lineWidth = (4 * dpr) / s;
    ctx.stroke(line);
  }

  // Screen-space marks.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const at = (x: number, z: number) => toScreen(view, w, h, x, z);
  if (marks.detail === 'map') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${Math.round(11 * dpr)}px Figtree, system-ui, sans-serif`;
    for (const d of data.districts) {
      const [x, y] = at(d.x, d.z);
      if (x < -60 * dpr || y < -20 * dpr || x > w + 60 * dpr || y > h + 20 * dpr) continue;
      const text = d.name.toUpperCase().split('').join(' ');
      ctx.lineWidth = 3 * dpr;
      ctx.strokeStyle = 'rgba(20, 11, 51, 0.85)';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = MAP_COLORS.label;
      ctx.fillText(text, x, y);
      ctx.fillStyle = d.color;
      ctx.fillRect(x - 10 * dpr, y + 8 * dpr, 20 * dpr, 2 * dpr);
    }
    if (s > 0.45 * dpr) {
      ctx.font = `700 ${Math.round(10.5 * dpr)}px Figtree, system-ui, sans-serif`;
      for (const pl of data.places) {
        const [x, y] = at(pl.x, pl.z);
        if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue;
        ctx.beginPath();
        ctx.arc(x, y, 3.2 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = MAP_COLORS.cream;
        ctx.fill();
        ctx.lineWidth = 1.5 * dpr;
        ctx.strokeStyle = MAP_COLORS.ink;
        ctx.stroke();
        if (s > 1.1 * dpr || marks.selected === pl.id) {
          ctx.lineWidth = 3 * dpr;
          ctx.strokeStyle = 'rgba(20, 11, 51, 0.9)';
          ctx.strokeText(pl.name, x, y + 12 * dpr);
          ctx.fillStyle = MAP_COLORS.cream;
          ctx.fillText(pl.name, x, y + 12 * dpr);
        }
      }
    }
  }
  for (const pin of marks.pins ?? []) {
    const [x, y] = at(pin.x, pin.z);
    const sel = marks.selected === pin.id;
    const size = (marks.detail === 'map' ? (sel ? 30 : 24) : 18) * dpr;
    drawPin(ctx, x, y, size, pin.color, pin.icon, dpr);
    if (sel && pin.label && marks.detail === 'map') {
      ctx.font = `800 ${Math.round(12 * dpr)}px Figtree, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5 * dpr;
      ctx.strokeStyle = 'rgba(20, 11, 51, 0.92)';
      ctx.strokeText(pin.label, x, y + 12 * dpr);
      ctx.fillStyle = MAP_COLORS.cream;
      ctx.fillText(pin.label, x, y + 12 * dpr);
    }
  }
  if (marks.police?.length) {
    const blink = Math.floor(performance.now() / 380) % 2 === 0;
    for (const p of marks.police) {
      const [x, y] = at(p.x, p.z);
      const reach = p.range * s + 12 * dpr;
      if (x < -reach || y < -reach || x > w + reach || y > h + reach) continue;
      drawPatrol(ctx, x, y, p, s, dpr, blink);
    }
  }
  const pl = marks.player;
  if (pl) {
    const [x, y] = at(pl.x, pl.z);
    drawPlayer(ctx, x, y, pl.yaw, (marks.detail === 'map' ? 9 : 7.5) * dpr, dpr);
  }
}
