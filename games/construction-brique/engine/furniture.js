/**
 * Meubles et portes : définitions et géométrie des cases (logique pure, sans Three ni DOM).
 *
 * Un meuble occupe une ou plusieurs CASES du monde, qui portent toutes l'id du meuble. Le
 * tableau d'états parallèle aux blocs (World.states, un octet par case) dit :
 *   bits 0-1 : orientation r (r × 90° autour de Y ; 0 → l'avant regarde +Z, 1 → +X, 2 → −Z, 3 → −X)
 *   bit 2    : ouvert (porte, trappe, portillon, armoire, coffre)
 *   bits 3-5 : index de la case dans l'emprise (0 = case MAÎTRE, celle où l'on a posé)
 *   bit 6    : variante (porte : gonds à droite, pour faire une porte double ;
 *              trappe : en HAUT de la case, au ras d'un plancher, au lieu d'être posée au sol)
 *
 * Repère LOCAL d'un meuble (celui des recettes, voir game/furniture/recipes.ts) : origine au
 * centre de l'emprise, au sol ; avant = +Z. Emprise w × d × h cases : la case maître est la
 * case AVANT-GAUCHE du bas ; les cases suivantes s'étendent vers +X local (la droite du joueur
 * qui regarde l'avant du meuble), vers −Z local (en s'éloignant du joueur) et vers le haut.
 */
import { BlockId } from '../core/types';
function def(id, kind, w, d, h, o = {}) {
  return { id, kind, w, d, h, solid: o.solid ?? 'always', openable: o.openable ?? false, material: o.material ?? 'wood', color: o.color };
}
const LIST = [
  def(BlockId.BedRed, 'bed', 1, 2, 1, { color: 'red', material: 'soft' }),
  def(BlockId.BedBlue, 'bed', 1, 2, 1, { color: 'blue', material: 'soft' }),
  def(BlockId.Wardrobe, 'wardrobe', 1, 1, 2, { openable: true }),
  def(BlockId.Table, 'table', 1, 1, 1),
  def(BlockId.ChairRed, 'chair', 1, 1, 1, { color: 'red' }),
  def(BlockId.ChairYellow, 'chair', 1, 1, 1, { color: 'yellow' }),
  def(BlockId.ChairGreen, 'chair', 1, 1, 1, { color: 'green' }),
  def(BlockId.ChairBlue, 'chair', 1, 1, 1, { color: 'blue' }),
  def(BlockId.Bookshelf, 'bookshelf', 1, 1, 2),
  def(BlockId.SofaRed, 'sofa', 2, 1, 1, { color: 'red', material: 'soft' }),
  def(BlockId.SofaBlue, 'sofa', 2, 1, 1, { color: 'blue', material: 'soft' }),
  def(BlockId.Lamp, 'lamp', 1, 1, 2),
  def(BlockId.Chest, 'chest', 1, 1, 1, { openable: true }),
  def(BlockId.Plant, 'plant', 1, 1, 1, { material: 'soft' }),
  def(BlockId.Rug, 'rug', 2, 2, 1, { solid: 'never', material: 'soft' }),
  def(BlockId.DoorWood, 'door', 1, 1, 2, { solid: 'closed', openable: true }),
  def(BlockId.DoorGlass, 'doorGlass', 1, 1, 2, { solid: 'closed', openable: true }),
  def(BlockId.Trapdoor, 'trapdoor', 1, 1, 1, { solid: 'closed', openable: true }),
  def(BlockId.Gate, 'gate', 1, 1, 1, { solid: 'closed', openable: true }),
  def(BlockId.Fence, 'fence', 1, 1, 1),
  def(BlockId.Stool, 'stool', 1, 1, 1),
  // Échelle : on la traverse (on grimpe dedans), barreaux contre le mur au fond de la case.
  def(BlockId.Ladder, 'ladder', 1, 1, 1, { solid: 'never' }),
  // Drapeaux : 2 cases de haut (mât), traversables, repérés sur la carte.
  def(BlockId.FlagRed, 'flag', 1, 1, 2, { solid: 'never', color: 'red', material: 'soft' }),
  def(BlockId.FlagBlue, 'flag', 1, 1, 2, { solid: 'never', color: 'blue', material: 'soft' }),
  def(BlockId.FlagYellow, 'flag', 1, 1, 2, { solid: 'never', color: 'yellow', material: 'soft' }),
  def(BlockId.FlagGreen, 'flag', 1, 1, 2, { solid: 'never', color: 'green', material: 'soft' }),
  // Potager : cultures traversables qui poussent (étape dans l'état, voir cropStage).
  def(BlockId.Wheat, 'crop', 1, 1, 1, { solid: 'never', color: 'yellow', material: 'soft' }),
  def(BlockId.Carrot, 'crop', 1, 1, 1, { solid: 'never', color: 'red', material: 'soft' }),
  def(BlockId.Flowers, 'crop', 1, 1, 1, { solid: 'never', color: 'blue', material: 'soft' }),
];
/** Cultures du potager (ordre de la palette). */
export const CROPS = [BlockId.Wheat, BlockId.Carrot, BlockId.Flowers];
/** Dernière étape de pousse (mûr). */
export const CROP_RIPE = 3;
export function isCrop(id) {
  return id >= BlockId.Wheat && id <= BlockId.Flowers;
}
/**
 * Étape de pousse d'une culture, 0 (semis) à 3 (mûr), rangée dans les bits « ouvert » et
 * « variante » de l'état (une culture ne s'ouvre pas et n'a pas de variante).
 */
export function cropStage(state) {
  return (state & STATE_OPEN ? 2 : 0) + (state & STATE_VARIANT ? 1 : 0);
}
/** État d'une culture à l'étape `stage` (orientation `rot` conservée). */
export function cropState(rot, stage) {
  return makeState(rot, 0, (stage & 2) !== 0, (stage & 1) !== 0);
}
/** Drapeaux (ordre de la palette), repérés sur la carte. */
export const FLAGS = [BlockId.FlagRed, BlockId.FlagBlue, BlockId.FlagYellow, BlockId.FlagGreen];
export function isFlag(id) {
  return id >= BlockId.FlagRed && id <= BlockId.FlagGreen;
}
/** Définition par id (undefined pour un bloc normal). */
export const FURNITURE = Object.fromEntries(LIST.map((f) => [f.id, f]));
/** Ordre de l'onglet « meubles » de la palette : chambre, salon, cuisine, déco, portes. */
export const FURNITURE_PALETTE = [
  BlockId.BedRed,
  BlockId.BedBlue,
  BlockId.Wardrobe,
  BlockId.Chest,
  BlockId.Lamp,
  BlockId.Bookshelf,
  BlockId.SofaRed,
  BlockId.SofaBlue,
  BlockId.Table,
  BlockId.ChairRed,
  BlockId.ChairYellow,
  BlockId.ChairGreen,
  BlockId.ChairBlue,
  BlockId.Stool,
  BlockId.Plant,
  BlockId.Rug,
  BlockId.DoorWood,
  BlockId.DoorGlass,
  BlockId.Trapdoor,
  BlockId.Gate,
  BlockId.Fence,
  BlockId.Ladder,
  BlockId.FlagRed,
  BlockId.FlagBlue,
  BlockId.FlagYellow,
  BlockId.FlagGreen,
];
export function isFurniture(id) {
  return FURNITURE[id] !== undefined;
}
export function furnitureDef(id) {
  return FURNITURE[id];
}
export function isOpenable(id) {
  return FURNITURE[id]?.openable === true;
}
/**
 * POSER en visant le DESSUS de ce meuble pose le bloc choisi par-dessus (au lieu de l'ouvrir) :
 * armoire, coffre, portes, portillon. Pas la trappe (son dessus est le plancher qu'on ouvre),
 * ni les sièges et lits (le dessus est justement là où l'on s'assoit / se couche).
 */
export function placesOnTop(id, normalY) {
  if (normalY !== 1) return false;
  const k = FURNITURE[id]?.kind;
  return k === 'wardrobe' || k === 'chest' || k === 'door' || k === 'doorGlass' || k === 'gate';
}
// ---------- Octet d'état ----------
export const STATE_ROT_MASK = 0b11;
export const STATE_OPEN = 1 << 2;
export const STATE_PART_SHIFT = 3;
export const STATE_PART_MASK = 0b111 << STATE_PART_SHIFT;
export const STATE_VARIANT = 1 << 6;
export function stateRot(s) {
  return s & STATE_ROT_MASK;
}
export function stateOpen(s) {
  return (s & STATE_OPEN) !== 0;
}
export function statePart(s) {
  return (s & STATE_PART_MASK) >> STATE_PART_SHIFT;
}
export function stateVariant(s) {
  return (s & STATE_VARIANT) !== 0;
}
export function makeState(rot, part, open = false, variant = false) {
  return (rot & STATE_ROT_MASK) | (open ? STATE_OPEN : 0) | ((part & 7) << STATE_PART_SHIFT) | (variant ? STATE_VARIANT : 0);
}
/**
 * La case est-elle solide pour le joueur ? (`id` doit être un meuble.)
 * Trappe : solide seulement fermée ET en haut de la case (plancher) ; posée au sol, c'est un
 * simple « tapis » qu'on ne heurte pas.
 */
export function furnitureSolid(f, state) {
  if (f.solid === 'always') return true;
  if (f.solid === 'never') return false;
  if (stateOpen(state)) return false;
  return f.kind === 'trapdoor' ? stateVariant(state) : true;
}
// ---------- Orientation et cases ----------
/**
 * Orientation d'un meuble posé par un joueur au regard `yaw` (yaw 0 = regarde −Z) : l'AVANT du
 * meuble fait face au joueur.
 */
export function rotFromYaw(yaw) {
  const r = Math.round(yaw / (Math.PI / 2));
  return ((r % 4) + 4) % 4;
}
/** Rotation entière d'un vecteur local (x, z) de r × 90° autour de Y (même sens que Three). */
export function rotateXZ(x, z, rot) {
  // `0 - v` plutôt que `-v` : jamais de −0 dans les coordonnées de cases.
  switch (rot & 3) {
    case 0:
      return [x, z];
    case 1:
      return [z, 0 - x];
    case 2:
      return [0 - x, 0 - z];
    default:
      return [0 - z, x];
  }
}
/** Décalage MONDE (dx, dy, dz) de la case d'index `part` par rapport à la case maître. */
export function partOffset(f, part, rot) {
  const i = part % f.w;
  const k = Math.floor(part / f.w) % f.d;
  const j = Math.floor(part / (f.w * f.d));
  const [dx, dz] = rotateXZ(i, 0 - k, rot);
  return [dx, j, dz];
}
export function partCount(f) {
  return f.w * f.d * f.h;
}
/** Cases monde d'un meuble dont la case maître est (x, y, z), dans l'ordre des index de case. */
export function furnitureCells(f, x, y, z, rot) {
  const out = [];
  const n = partCount(f);
  for (let p = 0; p < n; p++) {
    const [dx, dy, dz] = partOffset(f, p, rot);
    out.push([x + dx, y + dy, z + dz]);
  }
  return out;
}
/** Case voisine à gauche (−X local) d'une case, pour l'appariement des portes doubles. */
export function leftNeighbor(x, z, rot) {
  const [dx, dz] = rotateXZ(-1, 0, rot);
  return [x + dx, z + dz];
}
export function rightNeighbor(x, z, rot) {
  const [dx, dz] = rotateXZ(1, 0, rot);
  return [x + dx, z + dz];
}
