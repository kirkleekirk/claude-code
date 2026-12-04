import {
  AdditiveBlending, BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3, type Camera,
} from 'three';
import { Rng } from '@/core/rng';
import type { EnvState } from '../api';
import { LAYER_MAIN_ONLY } from '../layers';
import type { SharedUniforms } from '../shared';

/** Streaks at full effects density; scaled by the quality profile. */
const MAX_STREAKS = 7000;
/** The box of rain kept around the camera (m). */
const BOX = new Vector3(44, 22, 44);

const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uRain;
uniform vec3 uCam;
uniform vec3 uBox;
uniform vec2 uWind;
attribute vec3 aOffset;
attribute float aSpeed;
attribute vec2 corner;
varying float vAlong;
varying float vFade;
void main() {
  // Fall and wrap inside a box that travels with the camera.
  float fall = uTime * aSpeed;
  vec3 p = aOffset - vec3(uWind.x * fall * 0.12, fall, uWind.y * fall * 0.12);
  p = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
  // A thin streak stretched along the fall direction, turned to face the camera about that axis.
  vec3 axis = normalize(vec3(-uWind.x * 0.12, -1.0, -uWind.y * 0.12));
  vec3 toCam = normalize(uCam - p);
  vec3 side = normalize(cross(axis, toCam));
  float len = 0.45 + aSpeed * 0.035;
  vec3 world = p + side * corner.x * 0.011 + axis * corner.y * len;
  vAlong = corner.y;
  float d = length(uCam - p);
  vFade = smoothstep(1.0, 3.0, d) * (1.0 - smoothstep(14.0, 22.0, d));
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}`;

const fragmentShader = /* glsl */ `
uniform float uRain;
uniform vec3 uColor;
varying float vAlong;
varying float vFade;
void main() {
  // Bright at the leading drop, fading up the streak.
  float a = (1.0 - vAlong) * vFade * uRain;
  if (a < 0.002) discard;
  gl_FragColor = vec4(uColor * a, a);
}`;

/**
 * Falling rain: thin camera-facing streaks in a box that follows the camera, slanted by the wind.
 * One instanced draw; the density follows the environment's rain amount and the quality profile.
 */
export class Rain {
  readonly mesh: Mesh;
  private readonly material: ShaderMaterial;
  private readonly geometry: InstancedBufferGeometry;
  private readonly max = MAX_STREAKS;
  /** Effects density from the quality profile (0–1): scales the streak count. */
  density = 1;
  /** The camera is under a roof: no rain falls around it. */
  occluded = false;

  constructor(shared: SharedUniforms) {
    const g = new InstancedBufferGeometry();
    // One quad: corner.x across (−1…1), corner.y along (0 = leading drop … 1 = tail).
    g.setAttribute('position', new BufferAttribute(new Float32Array(12), 3));
    g.setAttribute('corner', new BufferAttribute(new Float32Array([-1, 0, 1, 0, 1, 1, -1, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const rng = new Rng('rain');
    const offsets = new Float32Array(this.max * 3);
    const speeds = new Float32Array(this.max);
    for (let i = 0; i < this.max; i++) {
      offsets[i * 3] = rng.range(0, BOX.x);
      offsets[i * 3 + 1] = rng.range(0, BOX.y);
      offsets[i * 3 + 2] = rng.range(0, BOX.z);
      speeds[i] = rng.range(8.5, 12.5);
    }
    g.setAttribute('aOffset', new InstancedBufferAttribute(offsets, 3));
    g.setAttribute('aSpeed', new InstancedBufferAttribute(speeds, 1));
    g.instanceCount = 0;
    this.geometry = g;
    this.material = new ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: {
        uTime: shared.uTime,
        uRain: { value: 0 },
        uCam: { value: new Vector3() },
        uBox: { value: BOX.clone() },
        uWind: { value: new Vector2() },
        uColor: { value: new Vector3(0.62, 0.68, 0.76) },
      },
      transparent: true, depthWrite: false, blending: AdditiveBlending,
    });
    this.mesh = new Mesh(g, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.layers.set(LAYER_MAIN_ONLY);
    this.mesh.name = 'rain';
    this.mesh.visible = false;
  }

  /** Follow the camera and the weather. */
  update(env: EnvState, camera: Camera): void {
    const rain = env.rain;
    this.mesh.visible = rain > 0.01 && !this.occluded;
    if (!this.mesh.visible) return;
    const u = this.material.uniforms;
    u.uRain!.value = Math.min(1, rain * 1.1) * 0.55;
    (u.uCam!.value as Vector3).copy(camera.position);
    (u.uWind!.value as Vector2).set(env.windX * (0.4 + env.windStrength), env.windZ * (0.4 + env.windStrength));
    // Lit streaks by day, dimmer under the night sky (street light still catches them).
    const night = env.night;
    (u.uColor!.value as Vector3).set(0.62 - night * 0.22, 0.68 - night * 0.2, 0.76 - night * 0.14);
    this.geometry.instanceCount = Math.round(this.max * Math.min(1, this.density) * Math.min(1, 0.25 + rain * 0.9));
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
