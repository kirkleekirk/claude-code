import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, type IUniform, type Vector3 } from 'three';
import type { PhysicsWorld } from '@/physics/PhysicsWorld';
import { LAYER_MAIN_ONLY } from '@/render/layers';
import { ATMOSPHERE_GLSL, SHARED_PARS, type SharedUniforms } from '@/render/shared';
import type { RoutePoint } from '@/world/roads/router';

/** Resample spacing along the route (m). */
const STEP = 2;
/** How far ahead of the route's start the ribbon is built (m); re-routing extends it. */
const MAX_LEN = 900;
const WIDTH = 1.1;
/** Height above the road surface (m). */
const LIFT = 0.06;
/** Draw-on speed when a new destination is set (m/s). */
const REVEAL_SPEED = 260;
/** Where the line has faded out ahead of the player (m); matches the shader's far fade. */
const FAR_FADE = 340;
/** The GPS colour: Sunset Glass lagoon, the same as the map routes. */
export const GPS_COLOR = '#17E0C8';

const VERT = /* glsl */ `
attribute vec3 aLine;
varying vec3 vLine;
varying vec3 vWorld;
void main() {
  vLine = aLine;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const FRAG = /* glsl */ `
${SHARED_PARS}
${ATMOSPHERE_GLSL}
uniform float uStart;
uniform float uReveal;
uniform float uOpacity;
uniform vec3 uColor;
uniform vec3 uTint;
// x: metres from the line's start, y: metres to the goal, z: across (-1 … 1)
varying vec3 vLine;
varying vec3 vWorld;
void main() {
  float ahead = vLine.x - uStart;
  if (ahead < 0.0 || vLine.x > uReveal) discard;
  float across = abs(vLine.z);
  float band = 1.0 - smoothstep(0.55, 1.0, across);
  float core = 1.0 - smoothstep(0.0, 0.32, across);
  // Chevrons pointing at the goal, flowing toward it.
  float p = fract((vLine.y - 0.9 * across + uTime * 7.0) / 4.5);
  float chev = smoothstep(0.0, 0.05, p) * (1.0 - smoothstep(0.2, 0.3, p));
  float glow = band * 0.32 + core * 0.22 + chev * band * 0.95;
  float near = smoothstep(1.5, 8.0, ahead);
  float far = 1.0 - smoothstep(200.0, 340.0, ahead);
  float goal = smoothstep(0.0, 8.0, vLine.y);
  // A bright leading edge while the line draws itself on.
  float lead = 1.0 + 2.5 * (1.0 - smoothstep(0.0, 10.0, uReveal - vLine.x));
  vec3 col = mix(uColor, uTint, smoothstep(0.0, 260.0, ahead)) * glow * near * far * goal * lead * uOpacity;
  // Daylight needs more punch than night.
  col *= mix(1.5, 1.0, smoothstep(0.1, 0.8, uWeather.z));
  col *= 1.0 - hhFogAmount(cameraPosition, vWorld);
  gl_FragColor = vec4(col, 1.0);
}
`;

interface LineUniforms {
  uStart: IUniform<number>;
  uReveal: IUniform<number>;
  uOpacity: IUniform<number>;
}

/**
 * The GPS ground line: a glowing ribbon on the road from the player to the destination, with
 * chevrons flowing toward the goal. It draws itself out when a new destination is set, follows
 * ramps and bridges, trims away behind the player and fades with distance and fog.
 */
export class GpsLine {
  readonly mesh: Mesh;
  private readonly mat: ShaderMaterial;
  private readonly u: LineUniforms;
  private xs = new Float32Array(0);
  private zs = new Float32Array(0);
  private al = new Float32Array(0);
  private n = 0;
  private cursor = 0;
  private points: readonly RoutePoint[] | null = null;
  private targetKey = '';
  private revealing = false;
  private opacity = 0;
  private wanted = false;
  /** Hidden by the caller (Photo Mode, cutscenes) without losing the route. */
  suppressed = false;
  /**
   * Hold a pending draw-on (while the phone covers the view): the line waits at the player and
   * draws itself out once released, so a route set from the phone is seen landing on the road.
   */
  holdReveal = false;

  constructor(private readonly physics: PhysicsWorld, shared: SharedUniforms) {
    const uniforms: Record<string, IUniform> = {
      uStart: { value: 0 },
      uReveal: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new Color(GPS_COLOR).multiplyScalar(1.4) },
      uTint: { value: new Color('#7FF5E6') },
    };
    shared.attach(uniforms);
    this.u = uniforms as unknown as LineUniforms;
    this.mat = new ShaderMaterial({
      name: 'hh-gps-line', uniforms, vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide,
      blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
    });
    this.mesh = new Mesh(new BufferGeometry(), this.mat);
    this.mesh.name = 'gps-line';
    this.mesh.renderOrder = 5;
    this.mesh.layers.set(LAYER_MAIN_ONLY);
    this.mesh.matrixAutoUpdate = false;
    this.mesh.visible = false;
  }

  /**
   * Follow the GPS. Rebuilds when the route's points change; draws on from the player when the
   * destination (`targetKey`) changes. `null` fades the line out.
   */
  setRoute(points: readonly RoutePoint[] | null, lanes: readonly number[] | null, targetKey: string, from: Vector3): void {
    if (points === this.points) return;
    this.points = points;
    if (!points || points.length < 2) {
      this.wanted = false;
      this.targetKey = '';
      return;
    }
    this.wanted = true;
    this.build(points, lanes, from.y);
    this.cursor = 0;
    if (targetKey !== this.targetKey) {
      this.targetKey = targetKey;
      this.revealing = true;
      this.u.uReveal.value = this.project(from.x, from.z);
    }
  }

  update(dt: number, at: Vector3): void {
    const goal = this.wanted && !this.suppressed ? 1 : 0;
    const step = dt / 0.35;
    this.opacity = goal > this.opacity ? Math.min(goal, this.opacity + step) : Math.max(goal, this.opacity - step);
    this.mesh.visible = this.opacity > 0.001 && this.n >= 2;
    if (!this.mesh.visible) return;
    this.u.uOpacity.value = this.opacity;
    this.u.uStart.value = this.project(at.x, at.z);
    if (this.revealing && this.holdReveal) {
      this.u.uReveal.value = this.u.uStart.value;
    } else if (this.revealing) {
      const r = Math.max(this.u.uReveal.value, this.u.uStart.value) + REVEAL_SPEED * dt;
      // Done once it reaches the far fade: the rest is beyond sight anyway.
      if (r >= Math.min(this.al[this.n - 1]!, this.u.uStart.value + FAR_FADE)) {
        this.revealing = false;
        this.u.uReveal.value = 1e6;
      } else {
        this.u.uReveal.value = r;
      }
    }
  }

  /** Whether the line is currently drawing itself on (for the HUD's "route set" cue). */
  get isRevealing(): boolean {
    return this.revealing;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.mesh.removeFromParent();
  }

  /**
   * Resample the route, shift it into the travel lane and drape it on the road (tracking height
   * so bridges overhead never capture it).
   */
  private build(points: readonly RoutePoint[], lanes: readonly number[] | null, y0: number): void {
    let total = 0;
    for (let i = 1; i < points.length; i++) total += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]);
    const xs: number[] = [points[0]![0]];
    const zs: number[] = [points[0]![1]];
    const lane: number[] = [lanes?.[0] ?? 0];
    const al: number[] = [0];
    let along = 0;
    outer: for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1]!;
      const [bx, bz] = points[i]!;
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-3) continue;
      const steps = Math.max(1, Math.ceil(len / STEP));
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        along += len / steps;
        xs.push(ax + (bx - ax) * t);
        zs.push(az + (bz - az) * t);
        const la = lanes?.[i - 1] ?? 0, lb = lanes?.[i] ?? 0;
        lane.push(la + (lb - la) * t);
        al.push(along);
        if (along >= MAX_LEN) break outer;
      }
    }
    const n = xs.length;
    const geo = new BufferGeometry();
    if (n >= 2) {
      const pos = new Float32Array(n * 6);
      const line = new Float32Array(n * 6);
      const idx = new Uint32Array((n - 1) * 6);
      const half = WIDTH / 2;
      let y = this.physics.groundHeight(xs[0]!, zs[0]!, y0 + 3, y0);
      for (let i = 0; i < n; i++) {
        let tx = xs[Math.min(n - 1, i + 1)]! - xs[Math.max(0, i - 1)]!;
        let tz = zs[Math.min(n - 1, i + 1)]! - zs[Math.max(0, i - 1)]!;
        const tl = Math.hypot(tx, tz) || 1;
        tx /= tl;
        tz /= tl;
        // Right of travel is (−tz, tx) with +X east and −Z north. Tangents come from the centreline.
        const x = xs[i]! - tz * lane[i]!, z = zs[i]! + tx * lane[i]!;
        y = this.physics.groundHeight(x, z, y + 3, y);
        const sx = -tz * half, sz = tx * half;
        const toGoal = total - al[i]!;
        pos.set([x + sx, y + LIFT, z + sz, x - sx, y + LIFT, z - sz], i * 6);
        line.set([al[i]!, toGoal, 1, al[i]!, toGoal, -1], i * 6);
      }
      for (let i = 0; i < n - 1; i++) {
        const a = i * 2;
        idx.set([a, a + 2, a + 1, a + 1, a + 2, a + 3], i * 6);
      }
      geo.setAttribute('position', new BufferAttribute(pos, 3));
      geo.setAttribute('aLine', new BufferAttribute(line, 3));
      geo.setIndex(new BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
    }
    this.mesh.geometry.dispose();
    this.mesh.geometry = geo;
    // The player is projected onto the centreline, which runs alongside the drawn lane.
    this.xs = Float32Array.from(xs);
    this.zs = Float32Array.from(zs);
    this.al = Float32Array.from(al);
    this.n = n;
  }

  /** Distance along the line of the point nearest (x, z), searched near last frame's answer. */
  private project(x: number, z: number): number {
    const { xs, zs, al, n } = this;
    if (n < 2) return 0;
    let best = Infinity;
    let bestAlong = 0;
    let bestI = this.cursor;
    const i0 = Math.max(0, this.cursor - 30);
    const i1 = Math.min(n - 1, this.cursor + 120);
    for (let i = i0; i < i1; i++) {
      const ax = xs[i]!, az = zs[i]!;
      const dx = xs[i + 1]! - ax, dz = zs[i + 1]! - az;
      const l2 = dx * dx + dz * dz || 1e-6;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2));
      const px = ax + dx * t - x, pz = az + dz * t - z;
      const d = px * px + pz * pz;
      if (d < best) {
        best = d;
        bestI = i;
        bestAlong = al[i]! + (al[i + 1]! - al[i]!) * t;
      }
    }
    this.cursor = bestI;
    return bestAlong;
  }
}
