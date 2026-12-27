/**
 * Potager : les cultures (blé, carottes, fleurs) poussent toutes seules en 4 étapes. Les cases
 * de culture sont suivies (relues après un changement en bloc, mises à jour à chaque pose /
 * casse) : aucun parcours du monde entier à chaque image. Logique pure (testée sous Node).
 */
import { BlockId } from '../../core/types';
import { CROP_RIPE, cropStage, cropState, isCrop, stateRot } from '../../engine/furniture';
/** Une étape toutes les ~CROP_STAGE_SECONDS en moyenne (≈ 1 min 30 du semis à mûr). */
export const CROP_STAGE_SECONDS = 30;
const TICK = 1;
export class CropGrower {
  world;
  rand;
  /** Index des cases de culture. */
  cells = new Set();
  seenRevision = -1;
  acc = 0;
  unsubscribe;
  constructor(world, rand = Math.random) {
    this.world = world;
    this.rand = rand;
    this.unsubscribe = world.onChange((x, y, z, id) => {
      if (world.bulkRevision !== this.seenRevision) return; // relecture complète à venir
      const i = world.index(x, y, z);
      if (isCrop(id)) this.cells.add(i);
      else this.cells.delete(i);
    });
  }
  /** Fait pousser (à appeler chaque image). Renvoie le nombre de cultures qui ont grandi. */
  update(dt) {
    if (this.world.bulkRevision !== this.seenRevision) this.rescan();
    this.acc += dt;
    let grown = 0;
    while (this.acc >= TICK) {
      this.acc -= TICK;
      const p = TICK / CROP_STAGE_SECONDS;
      for (const i of [...this.cells]) {
        if (this.rand() >= p) continue;
        if (this.advance(i)) grown++;
      }
    }
    return grown;
  }
  /** Culture mûre en (x, y, z) ? */
  isRipe(x, y, z) {
    return isCrop(this.world.getBlock(x, y, z)) && cropStage(this.world.getState(x, y, z)) >= CROP_RIPE;
  }
  /** Récolte : une culture mûre repart du semis. Renvoie false si elle n'était pas mûre. */
  harvest(x, y, z) {
    if (!this.isRipe(x, y, z)) return false;
    return this.world.setCellState(x, y, z, cropState(stateRot(this.world.getState(x, y, z)), 0));
  }
  dispose() {
    this.unsubscribe();
  }
  advance(i) {
    const w = this.world;
    const id = w.data[i];
    if (!isCrop(id)) {
      this.cells.delete(i);
      return false;
    }
    const st = w.states[i];
    const stage = cropStage(st);
    if (stage >= CROP_RIPE) return false;
    const x = i % w.sizeX;
    const z = Math.floor(i / w.sizeX) % w.sizeZ;
    const y = Math.floor(i / (w.sizeX * w.sizeZ));
    return w.setCellState(x, y, z, cropState(stateRot(st), stage + 1));
  }
  rescan() {
    this.seenRevision = this.world.bulkRevision;
    this.cells.clear();
    const d = this.world.data;
    for (let i = 0; i < d.length; i++) if (d[i] >= BlockId.Wheat && d[i] <= BlockId.Flowers) this.cells.add(i);
  }
}
/** Sol où l'on peut semer (il devient de la terre labourée : de la terre). */
export function isPlantable(id) {
  return id === BlockId.Grass || id === BlockId.Dirt;
}
