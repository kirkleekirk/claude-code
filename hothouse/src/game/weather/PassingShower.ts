import { lerp, smoothstep } from '@/core/math';
import type { WeatherInput } from '@/render/api';

/** Peak rain of the shower (0–1) and its timeline in game seconds. */
const PEAK = 0.55;
const RAIN_IN = 6;
const RAIN_OUT_START = 30;
const RAIN_OUT_END = 40;
/** Seconds for soaked streets to dry back out. */
const DRY_SECONDS = 240;

/**
 * A Halcyon Bay sunset shower: clouds roll in, it rains hard for half a minute, then the clouds
 * break and the streets stay wet, mirroring the neon, for a few minutes while they dry. Writes the
 * environment's weather input directly and hands it back exactly as it found it.
 */
export class PassingShower {
  private t = 0;
  private readonly base: WeatherInput;
  done = false;

  constructor(private readonly w: WeatherInput) {
    this.base = { ...w };
  }

  update(dt: number): void {
    if (this.done || dt <= 0) return;
    this.t += dt;
    const t = this.t, w = this.w, base = this.base;
    const rain = PEAK * smoothstep(0, RAIN_IN, t) * (1 - smoothstep(RAIN_OUT_START, RAIN_OUT_END, t));
    w.rain = rain;
    w.cloud = lerp(base.cloud, Math.max(base.cloud, 0.72), smoothstep(0, 8, t) * (1 - smoothstep(RAIN_OUT_START, RAIN_OUT_END + 20, t)));
    w.storm = base.storm + rain * 0.25;
    w.haze = base.haze + rain * 0.3;
    // Streets soak quickly and dry slowly.
    if (rain > 0.05) w.wetness = Math.min(1, w.wetness + dt * 0.1);
    else if (t > RAIN_OUT_END) w.wetness = Math.max(base.wetness, w.wetness - dt / DRY_SECONDS);
    if (t > RAIN_OUT_END + 20 && w.wetness <= base.wetness + 1e-3) this.finish();
  }

  /** Put the weather back as it was. */
  finish(): void {
    Object.assign(this.w, this.base);
    this.done = true;
  }

  get raining(): number {
    return this.w.rain;
  }
}
