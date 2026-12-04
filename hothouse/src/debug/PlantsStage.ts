import { Mesh, PlaneGeometry, Vector3, type Material } from 'three';
import { STRAIN_IDS as BASE_STRAIN_IDS, STRAINS } from '@/content/strains';
import { extendHarness } from '@/debug/harness';
import type { GameContext, Stage } from '@/game/Game';
import { PLANT_STAGES, plantGeometry } from '@/game/property/plantMesh';
import type { World } from '@/world/World';

/** Where the plant line-up stands: open mainland far from the city. */
const ORIGIN = new Vector3(1250, 0, -960);
const COL = 0.9;
const ROW = 1.1;

/**
 * Look-dev for plants: every strain (rows) at every stage (columns) on a neutral floor, for the
 * contact sheet in `qa/plants.mjs`. Harness: `plantsShot(name)` returns a camera for `setCamera`.
 */
export class PlantsStage implements Stage {
  private readonly meshes: Mesh[] = [];
  private readonly mat: Material;
  private readonly floorMat: Material;

  constructor(private readonly ctx: GameContext, private readonly world: World) {
    const y = ctx.physics.groundHeight(ORIGIN.x, ORIGIN.z, 80, 0.6);
    ORIGIN.y = y + 0.02;
    this.mat = ctx.kit.standard({ vertexColors: true, surfAttr: true, wind: 'foliage', rim: 0.2, translucency: 0.55, roughness: 1, metalness: 1 });
    this.floorMat = ctx.kit.standard({ color: '#CDBFAE', roughness: 0.95 });
    const floor = new Mesh(new PlaneGeometry(PLANT_STAGES.length * COL + 4, BASE_STRAIN_IDS.length * ROW + 4).rotateX(-Math.PI / 2), this.floorMat);
    floor.position.set(ORIGIN.x + (PLANT_STAGES.length * COL) / 2, ORIGIN.y - 0.01, ORIGIN.z + (BASE_STRAIN_IDS.length * ROW) / 2);
    floor.receiveShadow = true;
    ctx.gfx.scene.add(floor);
    this.meshes.push(floor);
    BASE_STRAIN_IDS.forEach((id, r) => {
      PLANT_STAGES.forEach((stage, c) => {
        const m = new Mesh(plantGeometry(STRAINS[id].look, stage, (r + c) % 3), this.mat);
        m.position.set(ORIGIN.x + c * COL + COL / 2, ORIGIN.y, ORIGIN.z + r * ROW + ROW / 2);
        m.castShadow = true;
        m.receiveShadow = true;
        ctx.gfx.scene.add(m);
        this.meshes.push(m);
      });
    });
    extendHarness({
      plantsShot: (name: 'all' | 'stages' | 'ripe' | 'closeup') => {
        const cx = ORIGIN.x + (PLANT_STAGES.length * COL) / 2;
        const shots = {
          all: { pos: [cx + 9, ORIGIN.y + 7, ORIGIN.z - 3], look: [cx, ORIGIN.y, ORIGIN.z + 6.5], fov: 42 },
          stages: { pos: [cx, ORIGIN.y + 1.4, ORIGIN.z - 2.6], look: [cx, ORIGIN.y + 0.4, ORIGIN.z + 1.6], fov: 46 },
          ripe: { pos: [ORIGIN.x + 4.6 * COL - 2.6, ORIGIN.y + 1.6, ORIGIN.z + 6.6], look: [ORIGIN.x + 4.5 * COL, ORIGIN.y + 0.5, ORIGIN.z + 6.6], fov: 50 },
          closeup: { pos: [ORIGIN.x + 4.5 * COL - 1.0, ORIGIN.y + 0.9, ORIGIN.z + 0.55 - 0.6], look: [ORIGIN.x + 4.5 * COL, ORIGIN.y + 0.45, ORIGIN.z + 0.55], fov: 45 },
        } as const;
        return shots[name];
      },
    });
  }

  fixed(): void {}

  update(dt: number): void {
    this.world.update(dt);
  }

  dispose(): void {
    for (const m of this.meshes) {
      m.geometry.dispose();
      m.removeFromParent();
    }
    this.ctx.kit.release(this.mat);
    this.ctx.kit.release(this.floorMat);
  }
}
