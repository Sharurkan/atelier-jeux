/** Animaux de la ferme (palette, sauvegarde : l'index est stocké). */
// Toujours AJOUTER à la fin : l'index est écrit dans les sauvegardes.
export const ANIMAL_KINDS = ['cow', 'chicken', 'sheep', 'pig', 'dog', 'cat', 'horse'];
/** Animaux de compagnie : suivent toujours l'enfant (et le rejoignent s'il est trop loin). */
export const PET_KINDS = ['dog', 'cat'];
export function isPet(kind) {
  return kind === 'dog' || kind === 'cat';
}
export const WILD_KINDS = ['rabbit', 'bird'];
/** Premier numéro virtuel de palette (au-delà de tous les ids de blocs). */
export const ANIMAL_BASE = 200;
export const ANIMAL_IDS = ANIMAL_KINDS.map((_, i) => ANIMAL_BASE + i);
export function isAnimalId(id) {
  return id >= ANIMAL_BASE && id < ANIMAL_BASE + ANIMAL_KINDS.length;
}
export function animalKindOf(id) {
  return isAnimalId(id) ? ANIMAL_KINDS[id - ANIMAL_BASE] : null;
}
export const ANIMALS = {
  cow: { label: 'Vache', radius: 0.45, height: 1.3, speed: 0.8, color: 0xf2f2f2, pitch: 0.5 },
  chicken: { label: 'Poule', radius: 0.25, height: 0.75, speed: 1.1, color: 0xffffff, pitch: 1.7 },
  sheep: { label: 'Mouton', radius: 0.42, height: 1.15, speed: 0.8, color: 0xf4f0e6, pitch: 0.9 },
  pig: { label: 'Cochon', radius: 0.4, height: 0.95, speed: 0.9, color: 0xf5a3b5, pitch: 0.7 },
  dog: { label: 'Chien', radius: 0.28, height: 0.8, speed: 1.3, color: 0xc58a4a, pitch: 1.1 },
  cat: { label: 'Chat', radius: 0.22, height: 0.65, speed: 1.2, color: 0x9a9aa6, pitch: 1.6 },
  horse: { label: 'Cheval', radius: 0.45, height: 1.6, speed: 1.0, color: 0x8a5a36, pitch: 0.6 },
  rabbit: { label: 'Lapin', radius: 0.2, height: 0.5, speed: 1.6, color: 0xc9a27e, pitch: 1.5 },
  bird: { label: 'Oiseau', radius: 0.15, height: 0.35, speed: 1.2, color: 0x3a8dff, pitch: 2 },
};
/** Libellés de la palette, par numéro virtuel. */
export const ANIMAL_LABELS = Object.fromEntries(ANIMAL_KINDS.map((k, i) => [ANIMAL_BASE + i, ANIMALS[k].label]));
/** Nombre maximal d'animaux dans un monde (au-delà, POSER fait juste « pouf »). */
export const MAX_ANIMALS = 48;
/** Valide une liste lue dans une sauvegarde (entrées invalides ignorées, au plus MAX_ANIMALS). */
export function validateAnimals(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const a of raw) {
    if (out.length >= MAX_ANIMALS) break;
    if (!Array.isArray(a) || (a.length !== 5 && a.length !== 6) || !a.every((v) => typeof v === 'number' && Number.isFinite(v))) continue;
    const k = a[0];
    if (!Number.isInteger(k) || k < 0 || k >= ANIMAL_KINDS.length) continue;
    out.push(a.length === 6 ? [k, a[1], a[2], a[3], a[4], a[5]] : [k, a[1], a[2], a[3], a[4]]);
  }
  return out;
}
