import type { GameBridge } from '@/game/bridge';
import type { MinimapSource } from '../../api';
import { drawMap, MAP_COLORS, type MapPin } from './draw';
import { mapPins } from './pins';

/**
 * The HUD minimap: north up, centred on the player, wider in a vehicle. The 10 Hz player pose is
 * smoothed per frame so the map glides instead of stepping; pins refresh twice a second.
 */
export function createMinimap(bridge: GameBridge): MinimapSource {
  const shown = { x: 0, z: 0, yaw: 0, span: 260, ready: false };
  let last = 0;
  let pins: MapPin[] = [];
  let pinsAt = -1;
  return {
    draw(ctx, w, h, dpr) {
      const now = performance.now();
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const data = bridge.map.peek();
      if (!data) {
        ctx.fillStyle = MAP_COLORS.water;
        ctx.fillRect(0, 0, w, h);
        return;
      }
      const p = bridge.player.peek();
      if (p) {
        const k = 1 - Math.exp(-dt * 10);
        const jump = Math.hypot(p.x - shown.x, p.z - shown.z) > 80;
        if (!shown.ready || jump) {
          shown.x = p.x;
          shown.z = p.z;
          shown.yaw = p.yaw;
          shown.ready = true;
        } else {
          shown.x += (p.x - shown.x) * k;
          shown.z += (p.z - shown.z) * k;
          let dy = p.yaw - shown.yaw;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          shown.yaw += dy * k;
        }
        shown.span += ((p.inVehicle ? 440 : 260) - shown.span) * (1 - Math.exp(-dt * 2));
      }
      const route = bridge.route.peek();
      if (now - pinsAt > 500) {
        pinsAt = now;
        pins = mapPins(bridge.sim.peek(), data, route);
      }
      drawMap(ctx, w, h, dpr, data, { cx: shown.x, cz: shown.z, scale: w / shown.span }, {
        detail: 'minimap',
        player: p ? { ...p, x: shown.x, z: shown.z, yaw: shown.yaw } : null,
        route: route?.points ?? null,
        pins,
        police: bridge.police.peek(),
      });
    },
  };
}
