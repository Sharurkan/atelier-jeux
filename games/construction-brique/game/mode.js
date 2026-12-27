export const MODE_STORAGE_KEY = 'construction-brique:mode';
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // l'accès même à localStorage peut lever une exception
  }
}
/** Mode mémorisé ; « calme » si rien n'est mémorisé, valeur inconnue ou stockage indisponible. */
export function loadMode(storage = defaultStorage()) {
  try {
    return storage?.getItem(MODE_STORAGE_KEY) === 'monsters' ? 'monsters' : 'calm';
  } catch {
    return 'calm';
  }
}
/** Mémorise le mode ; renvoie false si le stockage a échoué (le jeu continue normalement). */
export function saveMode(mode, storage = defaultStorage()) {
  try {
    if (!storage) return false;
    storage.setItem(MODE_STORAGE_KEY, mode);
    return true;
  } catch {
    return false;
  }
}
