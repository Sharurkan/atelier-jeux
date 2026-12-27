// API publique du moteur (Agent C).
export { BLOCKS, PALETTE, ALL_TILE_KEYS, isCutout, isGem, isLava, isValidBlockId, isWater } from './blocks';
export { World } from './world';
export { loadSavedInto, shiftSaved } from './resize';
export * from './furniture';
export { raycastVoxels, createRaycastHit } from './raycast';
export {
  generateWorld,
  findSpawn,
  pondLayout,
  CORE_SIZE,
  lakeLayout,
  mulberry32,
  valueNoise2,
  TERRAIN_MIN,
  TERRAIN_MAX,
  WATER_LEVEL,
} from './worldgen';
export { createPlaceholderAtlas, createAtlasFromImages, MISSING_TILE } from './atlas';
export { meshChunk } from './mesher';
export { createChunkMaterials } from './materials';
export { WorldRenderer, buildGeometry } from './renderer';
